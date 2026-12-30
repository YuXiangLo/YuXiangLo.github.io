/** Plays the built site in real Chrome. Run `npm run build` first. Name a part (play, cards or pages) to run only that one. Screenshots go to .cache/shots/. */
import assert from 'node:assert/strict';
import { open, shots } from './chrome.mjs';

const part = process.argv[2], want = (name) => !part || part === name;
const { url, browser, close } = await open(part);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
const errors = [];
async function check(name, fn) { try { await fn(); console.log(`ok    ${name}`); } catch (e) { failed++; console.log(`FAIL  ${name}\n      ${e.message.slice(0, 900)}`); } }
async function visit(path, size) {
  const page = await browser.newPage(); await page.setViewport(size);
  await page.evaluateOnNewDocument(() => { localStorage.removeItem('sound'); window.audio = []; const A = AudioContext; window.AudioContext = class extends A { constructor() { super(); audio.push(this); } createBufferSource() { const s = super.createBufferSource(); (this.sources ??= []).push(s); return s; } }; });
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', (r) => { if (/^https?:/.test(r.url()) && !r.url().startsWith(url)) errors.push(`Asked another site for ${r.url()}`); });
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  await page.goto(url + path);
  return page;
}
const ready = (p) => p.waitForFunction('window.island?.game.getState().phase === "play"', { timeout: 60000 });
const state = (p) => p.evaluate(() => { const { set, see, say, ...s } = island.game.getState(); return { ...s, x: island.live.player.x, z: island.live.player.z, rocketY: island.live.rocketY }; });
const shot = (p, name) => p.screenshot({ path: `${shots}/${name}.jpg`, type: 'jpeg', quality: 85 });
const hold = async (p, key, ms) => { await p.keyboard.down(key); await wait(ms); await p.keyboard.up(key); };
const put = (p, x, z) => p.evaluate((x, z) => Object.assign(island.live.player, { x, z }), x, z);

try {
  const desktop = { width: 1440, height: 810 };
  if (want('play') || want('cards')) {
  const p = await visit('?test', desktop);
  await ready(p); await wait(400);
  await shot(p, 't-face-wide');

  if (want('play')) {
  await check('no frame is missing only the land', async () => {
    const lost = await p.evaluate(() => new Promise((done) => {
      const c = document.querySelector('canvas'), k = document.createElement('canvas'); k.width = 144; k.height = 81; const x = k.getContext('2d', { willReadFrequently: true }); let n = 0, lost = 0;
      const tick = () => { x.clearRect(0, 0, 144, 81); x.drawImage(c, 0, 0, 144, 81); const d = x.getImageData(0, 0, 144, 81).data; let grass = 0, drawn = 0; for (let i = 0; i < d.length; i += 4) { if (d[i + 1] > 150 && d[i + 2] < 140) grass++; if (d[i + 3]) drawn++; } if (drawn && grass < 1000) lost++; /* fully blank reads are a separate, open issue */ if (++n < 240) requestAnimationFrame(tick); else done(lost); };
      requestAnimationFrame(tick);
    }));
    assert.equal(lost, 0, `${lost} of 240 frames were missing the island`);
  });
  await check('sound is on, and waits for the first key', async () => { const audio = () => p.evaluate(() => window.audio.map((a) => a.state)); assert.equal((await state(p)).sound, true); assert.deepEqual(await audio(), []); await p.keyboard.press('KeyW'); await wait(500); assert.deepEqual(await audio(), ['running']); });
  await check('the music plays and loops without a jump', async () => {
    await p.waitForFunction(() => audio[0].sources.some((s) => s.loop && s.buffer?.duration > 20), { timeout: 8000 });
    const r = await p.evaluate(() => { const s = audio[0].sources.find((s) => s.loop && s.buffer?.duration > 20), d = s.buffer.getChannelData(0), rate = s.buffer.sampleRate, a = Math.round(s.loopStart * rate), b = Math.round(s.loopEnd * rate); let diff = 0, sum = 0; for (let i = 0; i < 28000; i++) { diff += (d[a + i] - d[b + i]) ** 2; sum += d[a + i] ** 2; } return { off: Math.sqrt(diff / sum), level: Math.sqrt(sum / 28000), length: s.loopEnd - s.loopStart, file: s.buffer.duration }; });
    console.log(`      ${JSON.stringify(r)}`); assert(r.level > 0.0005, 'the seam is in silence, so this check proves nothing'); assert(r.off < 0.2, 'the two ends of the loop differ');
  });
  await check('nothing to reset at first', async () => { assert.equal(await p.$('.sound, .reset'), null, 'the buttons belong in the map'); await p.click('.mini'); await p.waitForSelector('.map'); assert.equal(await p.$eval('.reset', (e) => e.disabled), true); await p.keyboard.press('Escape'); await wait(200); });
  await check('walks with the keyboard', async () => { const a = await state(p); await hold(p, 'w', 900); const b = await state(p); assert(a.z - b.z > 4, `moved ${a.z - b.z}`); assert.equal(b.moved, true); });
  await check('kicking knocks letters over', async () => {
    await put(p, -4.4, 17); await wait(200);
    for (let i = 0; i < 4; i++) { await hold(p, 'w', 350); await p.keyboard.press('Space'); await wait(500); }
    await wait(1800); assert((await state(p)).letters > 0); await shot(p, 't-letters');
  });
  await check('walking alone knocks a letter over', async () => {
    await p.click('.mini'); await p.waitForSelector('.reset:enabled'); await p.click('.reset'); await wait(1000); const s = await state(p); assert.equal(s.letters, 0); assert.equal(s.messy, false); assert.equal(s.map, false);
    await put(p, 8.9, 19); await wait(200); await hold(p, 'w', 1300); await wait(1500); assert((await state(p)).letters > 0);
  });
  }
  if (want('cards')) {
  const spots = { mailbox: [3.2, 26, 'contact'], campus: [-26, 9.8, 'campus'], cmlab: [-16.8, 7, 'cmlab'], sinica: [-26.4, -9.6, 'sinica'], scc: [-21.6, -8.6, 'scc'], ailabs: [-16.6, -10.4, 'ailabs'], toxictone: [-9.8, -9.8, 'toxictone'], yuanta: [4.2, -13.2, 'yuanta'], uccapital: [17.2, -12.9, 'uccapital'], synology: [28.8, -7.4, 'synology'], arcade: [26, 12.4, 'arcade'], nvidia: [52.4, 1.8, 'nvidia'] };
  for (const [id, [x, z, card]] of Object.entries(spots)) await check(`E opens ${card}`, async () => {
    await put(p, x, z); await p.waitForFunction((id) => island.game.getState().near?.id === id, { timeout: 4000 }, id);
    await p.keyboard.press('KeyE'); await p.waitForSelector('.card'); await wait(id === 'nvidia' ? 4600 : 1900);
    assert.equal((await state(p)).card, card);
    const r = await p.$eval('.card', (e) => { const b = e.getBoundingClientRect(), s = document.querySelector('.skip').getBoundingClientRect(); return { inside: b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight, overlap: b.top < s.bottom && b.right > s.left }; });
    assert(r.inside, 'card leaves the screen'); assert(!r.overlap, 'card covers the skip button');
    if (id === 'nvidia') assert((await state(p)).rocketY > 1, 'rocket did not lift off');
    await shot(p, `t-card-${card}`); await p.keyboard.press('Escape'); await wait(150); assert.equal(await p.$('.card'), null);
  });
  await check('the bottle can be fished out again and again', async () => {
    await put(p, 10.4, -32.6);
    for (let i = 0; i < 2; i++) { await p.waitForFunction(() => island.game.getState().near?.id === 'bottle', { timeout: 4000 }); await p.keyboard.press('KeyE'); await p.waitForSelector('.letter'); await wait(1500); if (!i) await shot(p, 't-card-bottle'); assert.equal(await p.$('.letter a, .letter .main'), null); await p.click('.letter .close'); await wait(300); assert.equal(await p.$('.card'), null); }
  });
  await check('Bubblo starts and closes', async () => {
    await put(p, 26, 12.4); await wait(400); await p.evaluate(() => document.activeElement?.blur()); await p.keyboard.press('KeyE'); await p.waitForSelector('.main'); await p.click('.main'); await p.waitForSelector('iframe');
    const f = await (await p.$('iframe')).contentFrame(); await f.waitForFunction(() => document.querySelector('#unity-loading-bar')?.style.display === 'none', { timeout: 90000 }); await wait(3500); await shot(p, 't-bubblo');
    await p.click('.bar button'); await wait(500); assert.equal(await p.$('iframe'), null);
  });
  }
  if (want('play')) {
  const says = (text) => p.waitForFunction((t) => [...document.querySelectorAll('.scan, .bubble')].some((e) => e.textContent.includes(t)), { timeout: 20000 }, text);
  await check('the robot greets a visitor', async () => { await put(p, 20, 6); await says('Dog: 98%'); const at = await p.evaluate(() => ({ ...island.live.robot })); await put(p, at.x + 3.4, at.z + 4); await says('NPC: 99%'); await wait(500); await shot(p, 't-robot-npc'); });
  await check('the robot judges a kicked ball', async () => { await put(p, 1.4, 4.6); await hold(p, 'w', 60); await p.keyboard.press('Space'); await says('Moon: 92%'); await wait(400); await shot(p, 't-robot-ball'); });
  await check('the robot learns on the fifth try', async () => {
    for (let i = 1; i <= 5; i++) {
      const at = await p.evaluate(() => ({ ...island.live.robot })); await put(p, at.x + 1, at.z + 1.6);
      await p.waitForFunction(() => island.game.getState().near?.id === 'robot', { timeout: 5000 });
      await p.keyboard.press('KeyE'); await says(`Training... ${i} / 5`); if (i === 2) { await wait(300); await shot(p, 't-robot-train'); } await says(['Dog: 86%', 'Dog: 74%', 'Dog: 62%', 'Dog: 53%', 'Capybara: 99%'][i - 1]);
      if (i === 5) { await wait(700); await shot(p, 't-robot-5'); }
    }
    // The order depends on where the ball rolled, so collect everything it says for a while.
    const said = await p.evaluate(() => new Promise((done) => { const all = new Set(), id = setInterval(() => document.querySelectorAll('.scan, .bubble').forEach((e) => all.add(e.textContent)), 50); setTimeout(() => { clearInterval(id); done([...all]); }, 12000); }));
    console.log(`      it said: ${said.join(' | ')}`); await shot(p, 't-robot-right');
    assert(said.includes('Yu Xiang: 99%'), 'did not recognise the visitor');
    const right = ['Capybara', 'Yu Xiang', 'Volleyball', 'Parcel', 'Letter', 'Robot', 'Goose', 'Rocket', 'Football', 'Basketball', 'Beach ball', 'Traffic cone', 'Bowling pin', 'Bowling ball'];
    for (const t of said) assert(t === 'I KNEW IT!' || (right.some((r) => t.endsWith(`${r}: 99%`))), `still wrong: ${t}`);
    const at = await p.evaluate(() => ({ ...island.live.robot })); await put(p, at.x + 1, at.z + 1.6); await p.waitForFunction(() => island.game.getState().near?.prompt === 'Quiz the robot', { timeout: 5000 });
  });
  await check('the parcel changes the hoodie', async () => {
    await put(p, 10.4, 23.3); await p.waitForFunction(() => island.game.getState().near?.id === 'delivery', { timeout: 3000 }); await wait(700); await shot(p, 't-hoodie-0');
    for (const [i, line] of ['Size XL', 'It looked darker', 'Buy 3', 'The original'].entries()) { await p.keyboard.press('KeyE'); await says(line); await wait(900); await shot(p, `t-hoodie-${i + 1}`); }
  });
  await check('five kicks blow up Yuanta, and it is rebuilt', async () => {
    const boom = () => p.evaluate(() => island.live.boom), kick = async (n) => { for (let i = 0; i < n; i++) { await p.keyboard.press('Space'); await wait(500); } };
    await put(p, 5, -12.8); await wait(300); await kick(4); await wait(200); assert.equal(await boom(), false, 'four kicks were enough'); await kick(1); assert.equal(await boom(), true);
    await wait(1700); await shot(p, 't-boom'); assert((await state(p)).z > -12, 'the visitor was not blown away'); await p.waitForFunction(() => document.querySelector('.loss')?.textContent.includes('Limit down'), { timeout: 8000 }); await says('Bought the dip.');
    await p.waitForFunction(() => !island.live.boom, { timeout: 5000 });
  });
  await check('the bull kicks back', async () => { await put(p, 14.2, -6.4); await wait(400); const a = await state(p); assert.equal(a.near.id, 'bull'); 
    for (const [drop, line] of [['-10%', 'Just a correction.'], ['-20%', 'Bear with me.']]) {
      await put(p, 14.2, -6.4); await p.waitForFunction(() => island.game.getState().near?.id === 'bull', { timeout: 3000 });
      await p.keyboard.press('KeyE'); await p.waitForFunction((t) => document.querySelector('.loss')?.textContent.includes(t), { timeout: 3000 }, drop); await wait(150); if (drop === '-10%') await shot(p, 't-bull-1');
      await says(line); await wait(300); if (drop === '-10%') await shot(p, 't-bull-2'); assert.equal((await state(p)).toast, null); await wait(3200);
      const b = await state(p); assert(Math.hypot(a.x - b.x, a.z - b.z) > 3); assert.equal(await p.$('.loss'), null);
    }
  });
  await check('the goose gives the resume back', async () => {
    const at = await p.evaluate(() => ({ ...island.live.goose })); await put(p, at.x + 0.8, at.z + 0.8); await p.waitForFunction(() => island.game.getState().near?.id === 'goose', { timeout: 3000 });
    await p.keyboard.press('KeyE'); await p.waitForSelector('.card a[href="resume/"]'); await wait(400); await shot(p, 't-goose'); await p.keyboard.press('Escape');
  });
  await check('the map jumps to a stop', async () => { await p.click('.mini'); await p.waitForSelector('.map'); await wait(300); await shot(p, 't-map'); await p.evaluate(() => [...document.querySelectorAll('.map li button')].find((b) => b.textContent.includes('Synology')).click()); await wait(900); const s = await state(p); assert(Math.hypot(s.x - 28.6, s.z + 6.6) < 1.5); assert.equal(s.map, false); });
  await check('after using the map, Space kicks', async () => {
    await p.evaluate(() => { window.kicks = 0; island.on('kick', () => window.kicks++); });
    for (const closeWith of ['.map .close', 'Escape']) {
      await p.click('.mini'); await p.waitForSelector('.map'); if (closeWith === 'Escape') await p.keyboard.press('Escape'); else await p.click(closeWith); await wait(200);
      const before = await p.evaluate(() => window.kicks); await p.keyboard.press('Space'); await wait(200);
      assert.equal(await p.$('.map'), null, `map opened again after ${closeWith}`); assert.equal(await p.evaluate(() => window.kicks), before + 1);
    }
  });
  await check('Tab and Space still press a button', async () => { await p.evaluate(() => document.activeElement?.blur()); await p.focus('.skip'); await p.keyboard.press('Tab'); await p.focus('.mini'); await p.keyboard.press('Space'); await p.waitForSelector('.map', { timeout: 2000 }); await p.keyboard.press('Escape'); await wait(200); });
  await check('no right-click menu over the game, but links keep theirs', async () => {
    const blocked = (sel) => p.$eval(sel, (e) => !e.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })));
    assert.equal(await blocked('canvas'), true); assert.equal(await blocked('.mini'), true); assert.equal(await blocked('.skip'), false);
  });
  await check('sound switches off and is remembered', async () => { await p.click('.mini'); await p.waitForSelector('.sound'); await wait(300); await shot(p, 't-map-tools'); await p.click('.sound'); await wait(300); assert.equal((await state(p)).sound, false); assert.equal(await p.evaluate(() => localStorage.getItem('sound')), 'off'); });
  }
  await p.close();
  }
  if (want('pages')) {

  const phone = { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, m = await visit('?test', phone);
  await ready(m); await wait(1500); await shot(m, 't-phone');
  await check('phone: joystick walks', async () => {
    const a = await state(m), b = await m.$eval('.stick', (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    const t = await m.touchscreen.touchStart(b[0], b[1]); await t.move(b[0], b[1] - 50); await wait(900); await shot(m, 't-phone-walk'); await t.end(); const c = await state(m); assert(a.z - c.z > 3, `moved ${a.z - c.z}`);
    await wait(300); const d = await state(m); await wait(300); assert(Math.abs((await state(m)).z - d.z) < 0.5, 'did not stop');
  });
  const selectable = (q) => m.$$eval(q, (l) => l.map((e) => getComputedStyle(e).userSelect || getComputedStyle(e).webkitUserSelect));
  await check('phone: a long press on the controls selects nothing', async () => {
    await m.evaluate(() => { const keep = (s) => { if (s.letters !== 3) island.game.setState({ letters: 3 }); }; window.stopKeeping = island.game.subscribe(keep); keep({}); }); // the game counts again all the time await m.waitForSelector('.count');
    const all = await selectable('.stick, .stick *, .buttons *, .corner *, .skip, .skip *'); assert(all.length > 8); assert(all.every((s) => s === 'none'), all.join());
    for (const q of ['.stick', '.mini span', '.count']) {
      const [x, y] = await m.$eval(q, (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }), t = await m.touchscreen.touchStart(x, y); await wait(900); await t.end();
      assert.equal(await m.evaluate(() => String(getSelection())), '', q); await m.keyboard.press('Escape'); await wait(200);
    }
    await m.evaluate(() => { stopKeeping(); island.game.setState({ letters: 0, map: false }); });
  });
  await check('phone: only Look opens a card, and it fits', async () => {
    await put(m, 28.8, -7.4); await m.waitForSelector('.prompt'); await wait(700); await shot(m, 't-phone-prompt'); await m.tap('.prompt'); await wait(500); assert.equal(await m.$('.card'), null, 'the prompt opened the card'); await m.tap('.go'); await m.waitForSelector('.card'); await wait(1800); await shot(m, 't-phone-card');
    const r = await m.$eval('.card', (e) => { const b = e.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight; }); assert(r); assert((await selectable('.card h2, .card li')).every((s) => s === 'text')); await m.tap('.close');
  });
  await check('phone: the map and its buttons fit', async () => { await m.tap('.mini'); await m.waitForSelector('.map'); await wait(400); await shot(m, 't-phone-map'); assert(await m.$$eval('.sound, .reset', (l) => l.length === 2 && l.every((e) => { const b = e.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight; }))); await m.tap('.map .close'); });
  await check('phone: Bubblo shows a note instead', async () => { await put(m, 26, 12.4); await wait(500); await m.tap('.go'); await m.waitForSelector('.note'); assert.equal(await m.$('.main'), null); });
  await m.close();

  const r = await visit('resume/', desktop);
  await check('the resume needs no script', async () => { assert.equal(await r.$('script'), null); await wait(300); await r.screenshot({ path: `${shots}/t-resume.jpg`, type: 'jpeg', quality: 85, fullPage: true }); const t = await r.evaluate(() => document.body.innerText); for (const w of ['NVIDIA', 'UC Capital', 'Synology', 'ToxicTone', 'CMLAB']) assert(t.includes(w), w); });
  await r.setViewport({ width: 360, height: 780 }); await check('the resume fits a phone', async () => assert(await r.evaluate(() => document.documentElement.scrollWidth <= innerWidth)));
  await check('old addresses still work', async () => { await r.goto(`${url}projects/`); await r.waitForFunction(() => location.pathname.endsWith('/resume/'), { timeout: 5000 }); });
  await r.close();

  const n = await browser.newPage(); await n.evaluateOnNewDocument(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return t.startsWith('webgl') ? null : g.call(this, t, ...a); }; });
  await check('without WebGL it opens the resume', async () => { await n.goto(url); await n.waitForFunction(() => location.pathname.endsWith('/resume/'), { timeout: 8000 }); });
  }
  await check('no errors in the console', async () => assert.equal([...new Set(errors)].join(' | ').slice(0, 900), ''));
} finally { await close(); }
console.log(failed ? `\n${failed} failed` : '\nAll passed'); process.exit(failed ? 1 : 0);

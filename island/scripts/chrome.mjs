/** Serves dist/ and opens it in the Chrome that is already installed. Everything Chrome writes stays in .cache/. */
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
import { preview } from 'vite';

const root = path.resolve(import.meta.dirname, '..'), cache = path.join(root, '.cache');
export const shots = path.join(cache, 'shots');
export async function open(name = 'main') {
  process.chdir(root); // Chrome needs a short temp path for its socket, so it gets a relative one
  mkdirSync('.cache/tmp', { recursive: true }); mkdirSync(shots, { recursive: true });
  const server = await preview({ root, logLevel: 'error', preview: { port: 0, host: '127.0.0.1' } });
  const url = server.resolvedUrls.local[0];
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME ?? '/usr/bin/google-chrome-stable', headless: true, userDataDir: path.join(cache, `chrome-${name}`),
    env: { ...process.env, TMPDIR: '.cache/tmp', XDG_CONFIG_HOME: path.join(cache, 'xdg'), XDG_CACHE_HOME: path.join(cache, 'xdg') },
    args: [`--use-angle=${process.env.ANGLE ?? 'gl-egl'}`, '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--window-size=1440,810'], protocolTimeout: 180000,
  });
  return { url, browser, close: async () => { await browser.close(); await server.close(); } };
}

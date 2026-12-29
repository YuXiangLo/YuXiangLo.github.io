#!/usr/bin/env python3
"""Fuller versions of music-day.wav: scripts/music-fuller.py [a|b|c to install in public/audio/]. Needs numpy, scipy and ffmpeg.
a = mastering only, b = a + bass, pad and shaker, c = b + soft drums, bells and off-beat plucks.
The tune is 20 bars of C Am F G at 95 BPM. Every filter and reverb works in a circle, so tails run over the end into the start."""
import os, re, shutil, subprocess, sys
import numpy as np
from scipy import fft, signal
from scipy.io import wavfile

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
OUT, SR, LUFS = '.cache/music', 44100, -20.7  # the loudness of the version that was on the site
os.makedirs(OUT + '/site', exist_ok=True)
subprocess.run(['sh', 'scripts/music.sh', 'music-day', '0'], env={**os.environ, 'MEND_ONLY': '1'}, check=True)
DRY = wavfile.read('.cache/music-day.wav')[1].T / 32768 * 10 ** (16 / 20)
N = DRY.shape[1]; BEAT = N / 80; FREQ = np.arange(N // 2 + 1) * SR / N; rng = np.random.default_rng(7)
CHORDS = [(['E4', 'G4', 'C5'], 'C3', 'E3'), (['E4', 'A4', 'C5'], 'A2', 'C3'), (['F4', 'A4', 'C5'], 'F2', 'A2'), (['G4', 'B4', 'D5'], 'G2', 'B2')]
db = lambda v: 10 ** (v / 20)
rms = lambda x: np.sqrt(np.mean(x ** 2))
hz = lambda n: 440 * 2 ** (({'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}[n[0]] - 9) / 12 + int(n[-1]) - 4)

def circle(x, response): return fft.irfft(fft.rfft(x) * response, N)
def cut(x, f, kind, order=2): return circle(x, signal.sosfreqz(signal.butter(order, f, kind, output='sos', fs=SR), FREQ, fs=SR)[1])
def shelf(f, gain): w = (FREQ / f) ** 2; return (1 + w * db(gain)) / (1 + w)  # gentle, above f
def bell(f, gain, width): return db(gain * np.exp(-0.5 * (np.log2(np.maximum(FREQ, 1) / f) / width) ** 2))
def noise_tail(length, low, high):
    """Impulse response of a small soft room, different left and right."""
    n = int(length * 1.3 * SR); ir = np.zeros((2, N)); ir[:, 500:500 + n] = rng.normal(size=(2, n)) * 10 ** (-3 * np.arange(n) / SR / length) * np.minimum(1, np.arange(n) / 400)
    ir = cut(cut(ir, low, 'high'), high, 'low'); return fft.rfft(ir / np.sqrt((ir ** 2).sum(1, keepdims=True)))
ROOM, SMEAR = noise_tail(1.3, 300, 5000), noise_tail(0.09, 400, 9000)

def add(track, at, sound, pan=0.0):
    i = (int(round(at)) + np.arange(sound.shape[-1])) % N
    for ch, g in enumerate((np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4))): np.add.at(track[ch], i, sound * g)
def clock(seconds): return np.arange(int(seconds * SR)) / SR
def ends(t, attack, release): return np.minimum(1, t / attack) * np.minimum(1, (t[-1] - t) / release)

def pad():
    out = np.zeros((2, N)); t = clock(4 * BEAT / SR + 0.18); shape = np.sin(np.pi / 2 * ends(t, 0.18, 0.18)) ** 2
    for bar in range(20):
        for note in CHORDS[bar % 4][0]:
            for pan, cents in ((-0.8, -3), (0.8, 3), (0, 0)):
                f = hz(note) * 2 ** (cents / 1200); add(out, bar * 4 * BEAT, shape * sum(np.sin(2 * np.pi * (f * h * t + rng.random())) / h ** 1.8 for h in range(1, 8)), pan)
    return out
def bass():
    """The notes that the tune already has, held longer. The phase is copied from the tune, so the two never cancel."""
    out = np.zeros((2, N)); mid = DRY.mean(0)
    for half in range(40):
        f, at = hz(CHORDS[half // 2 % 4][1 + half % 2]), int(round(half * 2 * BEAT)); t = clock(1.85 * BEAT / SR); near = mid[at + 1500:at + 10000]
        phase = np.angle(np.sum(near * np.exp(-2j * np.pi * f * t[1500:10000])))
        add(out, at, sum(a * np.cos(h * (2 * np.pi * f * t + phase)) for h, a in ((1, 1), (2, 0.35), (3, 0.12))) * ends(t, 0.012, 0.12) * np.exp(-t / 0.9))
    return out
def shaker(full=False):
    out = np.zeros((2, N)); t = clock(0.12)
    for i in range(160):
        hit = rng.normal(size=t.size) * np.minimum(1, t / 0.012) * np.exp(-t / 0.028); add(out, i * BEAT / 2 - 0.006 * SR, hit * (1 if i % 2 else 0.5) * rng.uniform(0.85, 1.1), 0.35)
    return cut(cut(out, 3500, 'high'), 8500, 'low')
def drums():
    kick, brush = np.zeros((2, N)), np.zeros((2, N)); t = clock(0.22)
    for beat in range(80):
        if beat % 2 == 0: add(kick, beat * BEAT, np.sin(2 * np.pi * (58 * t + 1.6 * (1 - np.exp(-t / 0.02)))) * np.minimum(1, t / 0.003) * np.exp(-t / 0.07))
        else: add(brush, beat * BEAT, rng.normal(size=t.size) * np.minimum(1, t / 0.004) * np.exp(-t / 0.045), -0.25)
    return kick, cut(cut(brush, 900, 'high'), 5000, 'low')
def pluck(f, length, bright): t = clock(length * 5); return (np.sin(2 * np.pi * f * t) + bright * np.sin(6 * np.pi * f * t) * np.exp(-t / 0.05)) * np.minimum(1, t / 0.004) * np.exp(-t / length)
def melody():
    """The notes on beats 1 and 3, read from the tune itself: the strongest one from G4 to C6 that is not an overtone of the bass."""
    mid, found = DRY.mean(0), []
    for half in range(40):
        at = int(round(half * 2 * BEAT)) + 300; seg = mid[at:at + 9000] * np.hanning(9000); low = hz(CHORDS[half // 2 % 4][1 + half % 2]); t = np.arange(9000) / SR
        level = {n: abs(np.sum(seg * np.exp(-2j * np.pi * hz(n) * t))) for n in 'G4 A4 B4 C5 D5 E5 F5 G5 A5 B5 C6'.split()}; root = abs(np.sum(seg * np.exp(-2j * np.pi * low * t)))
        best = max(level, key=level.get); found.append(best if level[best] > root * 0.35 else None)
    return found
def bells(notes):
    out = np.zeros((2, N))
    for half, note in enumerate(notes):
        if note: add(out, half * 2 * BEAT, pluck(hz(note) * 2, 0.35, 0.08), -0.3)
    return out
def offbeats():
    """Two soft notes a bar, between the beats, only in the middle 8 bars."""
    out = np.zeros((2, N))
    for bar in range(8, 16):
        for beat, voice in ((1.5, 0), (3.5, 1)): add(out, (bar * 4 + beat) * BEAT, pluck(hz(CHORDS[bar % 4][0][voice]), 0.16, 0.15), 0.4)
    return out

def squeeze(x, threshold, ratio):
    """Compressor that works on both channels at once. Runs over the loop twice, so that it starts as it ends."""
    p = np.tile((x ** 2).mean(0), 2); a = np.exp(-1 / 0.03 / SR); env = np.sqrt(signal.lfilter([1 - a], [1, -a], p)[N:]) + 1e-9
    return x * np.minimum(1, (env / db(threshold)) ** (1 / ratio - 1))
def master(dry, layers, wet):
    x = 0.6 * squeeze(dry, -24, 2.5) + 0.7 * squeeze(dry, -38, 6); ref = rms(x)  # the second one lifts the quiet ends of the notes
    x = x + sum((s * ref * db(level) / rms(s) for s, level in layers), np.zeros((2, N)))
    x = circle(x, bell(240, -1.5, 0.5) * shelf(1800, 4.5))
    drive = 5; x = 0.6 * x + 0.4 * (np.tanh(drive * x + 0.15) - np.tanh(0.15)) / drive  # a little warmth: adds overtones
    x = cut(x, 35, 'high')
    mid = x.mean(0); X = fft.rfft(mid); side = fft.irfft(X * SMEAR[0], N); x = x + 0.22 * np.array([side, -side])  # disappears in mono
    room = fft.irfft(X * ROOM, N); x = x + room * rms(x) / rms(room) * db(wet)
    return cut(x, 13000, 'low')

def ff(*args): return subprocess.run(['ffmpeg', '-hide_banner', '-y', *args], capture_output=True, text=True, check=True).stderr
def write(path, x): wavfile.write(path, SR, x.T.astype(np.float32))
def loudness(path): log = ff('-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-').split('Summary:')[1]; return [float(re.search(k + r':\s+(-?[\d.]+)', log)[1]) for k in ('I', 'Peak')]
def deliver(name, x, rate='128k', tries=3):
    """Site file as in music.sh (half a second of the loop at both ends), then a listening file: what the site plays, twice."""
    wav, site = f'.cache/fuller-{name}.wav', f'{OUT}/site/{name}.mp3'; half = SR // 2
    for _ in range(tries):
        write(wav, np.concatenate([x[:, -half:], x, x[:, :half]], 1)); ff('-i', wav, '-c:a', 'libmp3lame', '-b:a', rate, site)
        ff('-i', site, '-c:a', 'pcm_f32le', wav); y = wavfile.read(wav)[1].T; a = int(0.25 * SR); write(wav, np.tile(y[:, a:a + N], 2)); found = loudness(wav)
        x = x * db(LUFS - found[0])
    ff('-i', wav, '-c:a', 'libmp3lame', '-b:a', '192k', f'{OUT}/{name}.mp3')
    print(name, 'LUFS, true peak:', *found, '| site file', os.path.getsize(site))

if __name__ == '__main__':
    kick, brush = drums(); tune = melody(); print('melody on beats 1 and 3:', *(n or '-' for n in tune))
    LAYERS = {'pad': pad(), 'bass': bass(), 'shaker': shaker(), 'kick': kick, 'brush': brush, 'bells': bells(tune), 'offbeats': offbeats()}
    np.savez('.cache/layers.npz', **LAYERS)
    take = lambda **levels: [(LAYERS[k], v) for k, v in levels.items()]
    deliver('original', DRY, '112k', 1)  # what music.sh makes with 16 dB
    deliver('a', master(DRY, [], -11))
    deliver('b', master(DRY, take(pad=-16, bass=-10, shaker=-27), -13))
    deliver('c', master(DRY, take(pad=-16, bass=-10, shaker=-28, kick=-14, brush=-26, bells=-20, offbeats=-20), -13))
    if len(sys.argv) > 1: shutil.copy(f'{OUT}/site/{sys.argv[1]}.mp3', 'public/audio/music-day.mp3')

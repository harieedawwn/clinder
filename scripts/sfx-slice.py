#!/usr/bin/env python3
"""Cuts the user's explosion recording into the variants Xếp khối plays (needs ffmpeg + numpy).

  python3 scripts/sfx-slice.py

Each slice starts on its blast (the recording's fly-in is left out, except for the nuke, whose fly-in is its wind-up),
is trimmed, faded, loudness-matched (K-weighted, loudest 100 ms) and saved as mono 64 kbps MP3: Safari before 18.4
cannot decode Ogg Opus. Prints where the hit lands in each file; src/lib/sfx/blasts.ts uses the nuke's number.
"""
import os, subprocess, sys
import numpy as np

ROOT = os.path.join(os.path.dirname(__file__), '..')
SRC = os.path.join(ROOT, 'assets-src/sfx/explosions-user.mp3')
OUT = os.path.join(ROOT, 'public/sfx')
SR = 44100
# name: (search the hit from, to, end of the tail, loudness target in dB, keep this much before the hit)
CUTS = {
    'boom-1': (12.2, 12.6, 13.16, -15, 0.004),
    'boom-2': (13.7, 14.05, 14.9, -15, 0.004),
    'boom-3': (16.4, 16.7, 17.27, -14, 0.004),
    'boom-4': (23.7, 24.0, 24.98, -14, 0.004),
    'boom-5': (0.6, 1.1, 3.1, -13, 0.02),
    'boom-6': (18.3, 18.7, 20.75, -13, 0.02),
    'boom-7': (27.2, 27.6, 29.45, -12, 0.02),
    'boom-8': (31.5, 31.9, 33.65, -12, 0.02),
    'boom-9': (5.2, 5.6, 11.1, -11, 0.004),
    'nuke': (37.36, 37.56, 43.3, -10, 1.0),
}

def pcm(args):
    raw = subprocess.run(['ffmpeg', '-v', 'error', *args, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()

def loudest(x):
    """K-weighted-ish: high-passed at 60 Hz with a small lift above 2 kHz, loudest 100 ms."""
    f = np.fft.rfft(x)
    hz = np.fft.rfftfreq(len(x), 1 / SR)
    f *= hz / np.sqrt(hz ** 2 + 60 ** 2) * np.where(hz > 2000, 1.5, 1)
    y = np.fft.irfft(f, len(x))
    n = SR // 10
    power = np.convolve(y ** 2, np.ones(n) / n, 'valid')
    return 10 * np.log10(power.max() + 1e-12)

def main():
    os.makedirs(OUT, exist_ok=True)
    x = pcm(['-i', SRC])
    for name, (a, b, end, target, lead) in CUTS.items():
        # the hit = the steepest 10 ms rise inside the window
        n = SR // 100
        seg = x[int(a * SR):int(b * SR)]
        e = np.array([np.sqrt((seg[i:i + n] ** 2).mean()) + 1e-5 for i in range(0, len(seg) - n, n)])
        hit = int(a * SR) + (int(np.argmax(e[1:] - e[:-1])) + 1) * n
        s = x[max(0, hit - int(lead * SR)):int(end * SR)]
        fade_in, fade_out = int((0.12 if lead > 0.5 else 0.002) * SR), int(min(0.35, len(s) / SR * 0.3) * SR)
        s[:fade_in] *= np.linspace(0, 1, fade_in)
        s[-fade_out:] *= np.linspace(1, 0, fade_out) ** 2
        s *= 10 ** ((target - loudest(s)) / 20)
        # soft ceiling: the recording is already dense, so only the last few dB round off
        s = np.where(np.abs(s) > 0.7, np.sign(s) * (0.7 + 0.25 * np.tanh((np.abs(s) - 0.7) / 0.25)), s)
        path = os.path.join(OUT, f'{name}.mp3')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '64k', path], input=s.astype(np.float32).tobytes(), check=True)
        back = pcm(['-i', path])
        print(f'{name:7} hit {hit / SR:6.2f}s  at +{lead * 1000:.0f} ms  {len(s) / SR:.2f}s  {loudest(back):6.1f} dB  peak {np.abs(back).max():.2f}  {os.path.getsize(path) // 1024} KB')

if __name__ == '__main__':
    sys.exit(main())

#!/usr/bin/env python3
"""Generate short, royalty-free placeholder demo loops for Beat Vault Afrika.

Everything is synthesized with the Python standard library, so the repo stays
free of third-party samples. Replace the WAV files in assets/audio with real
beat previews whenever you have them - the catalog points at the same paths.

Usage:  python3 tools/make_demo_audio.py
"""

import math
import os
import random
import struct
import wave

SR = 16000  # 16 kHz mono keeps the repo small; fine for demos
OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "audio")

NOTE = {
    "C": 0, "C#": 1, "D": 2, "D#": 3, "E": 4, "F": 5,
    "F#": 6, "G": 7, "G#": 8, "A": 9, "A#": 10, "B": 11,
}

MAJOR = [0, 2, 4, 5, 7, 9, 11]
MINOR = [0, 2, 3, 5, 7, 8, 10]
PENTA = [0, 3, 5, 7, 10]


def freq(midi):
    return 440.0 * (2.0 ** ((midi - 69) / 12.0))


def env(i, n, attack=0.006, decay=0.35, release=0.02):
    a = max(1, int(SR * attack))
    r = max(1, int(SR * release))
    if i < a:
        return i / a
    if i > n - r:
        return max(0.0, (n - i) / r)
    return math.exp(-((i - a) / max(1.0, SR * decay)))


def tone(f, dur, amp=0.4, decay=0.3, shape="sine"):
    n = int(SR * dur)
    out = [0.0] * n
    for i in range(n):
        t = i / SR
        e = env(i, n, decay=decay)
        if shape == "sine":
            v = math.sin(2 * math.pi * f * t)
        elif shape == "tri":
            v = 2 * abs(2 * ((f * t) % 1) - 1) - 1
        else:
            v = math.sin(2 * math.pi * f * t) + 0.35 * math.sin(4 * math.pi * f * t)
        out[i] = v * e * amp
    return out


def kick(dur=0.28, amp=0.95):
    n = int(SR * dur)
    out = [0.0] * n
    phase = 0.0
    for i in range(n):
        t = i / SR
        f = 42 + 95 * math.exp(-t * 28)
        phase += 2 * math.pi * f / SR
        out[i] = math.sin(phase) * math.exp(-t * 9) * amp
    return out


def snare(dur=0.18, amp=0.55, seed=1):
    rnd = random.Random(seed)
    n = int(SR * dur)
    out = [0.0] * n
    for i in range(n):
        t = i / SR
        noise = rnd.uniform(-1, 1)
        body = math.sin(2 * math.pi * 190 * t) * 0.35
        out[i] = (noise * 0.65 + body) * math.exp(-t * 22) * amp
    return out


def hat(dur=0.07, amp=0.22, seed=2):
    rnd = random.Random(seed)
    n = int(SR * dur)
    out = [0.0] * n
    prev = 0.0
    for i in range(n):
        t = i / SR
        noise = rnd.uniform(-1, 1)
        hp = noise - prev  # crude high-pass
        prev = noise
        out[i] = hp * math.exp(-t * 60) * amp
    return out


def mix(buf, samples, at_seconds, gain=1.0):
    start = int(at_seconds * SR)
    for k, v in enumerate(samples):
        j = start + k
        if 0 <= j < len(buf):
            buf[j] += v * gain


def build(cfg):
    bpm = cfg["bpm"]
    bars = cfg.get("bars", 4)
    beat = 60.0 / bpm
    bar = beat * 4
    total = bar * bars
    buf = [0.0] * int(total * SR) + [0.0] * int(SR * 0.4)
    root = cfg["root"]
    scale = cfg["scale"]
    progression = cfg["progression"]
    rnd = random.Random(cfg["seed"])

    def note(degree, octave=0):
        step = scale[degree % len(scale)]
        return 12 * (octave + 1) + root + step

    # chords
    for b in range(bars):
        deg = progression[b % len(progression)]
        start = b * bar
        for interval in (0, 2, 4):
            midi = note(deg + interval, 3)
            mix(buf, tone(freq(midi), beat * 3.6, amp=0.10, decay=0.9, shape="saw"), start, 0.9)

    # bass
    bass_pattern = cfg["bass"]
    for b in range(bars):
        deg = progression[b % len(progression)]
        for pos, length, octv in bass_pattern:
            midi = note(deg, octv)
            mix(buf, tone(freq(midi), length * beat, amp=0.30, decay=0.45, shape="tri"),
                b * bar + pos * beat, 1.0)

    # melody
    for b in range(bars):
        deg = progression[b % len(progression)]
        for step in range(8):
            if rnd.random() > cfg.get("melody_density", 0.55):
                continue
            offset = step * 0.5
            if rnd.random() < 0.5:
                offset += 0.25 * cfg.get("swing", 0.0)
            d = rnd.choice([0, 1, 2, 4, 5, 6])
            midi = note(deg + d, 4) + (12 if rnd.random() < 0.18 else 0)
            mix(buf, tone(freq(midi), beat * 0.45, amp=0.09, decay=0.18, shape="sine"),
                b * bar + offset * beat, 1.0)

    # drums
    for b in range(bars):
        start = b * bar
        for pos in cfg["kick"]:
            mix(buf, kick(amp=0.9), start + pos * beat, 1.0)
        for pos in cfg["snare"]:
            mix(buf, snare(amp=0.5, seed=cfg["seed"] + b), start + pos * beat, 1.0)
        step = cfg.get("hat_step", 0.5)
        t = 0.0
        while t < 4.0:
            if rnd.random() > 0.08:
                mix(buf, hat(amp=0.16, seed=cfg["seed"] + int(t * 10)), start + t * beat, 1.0)
            t += step

    # gentle normalization + fade out
    peak = max(1e-9, max(abs(v) for v in buf))
    target = 0.92
    fade = int(SR * 0.35)
    n = len(buf)
    for i, v in enumerate(buf):
        g = target / peak
        if i > n - fade:
            g *= max(0.0, (n - i) / fade)
        buf[i] = max(-1.0, min(1.0, v * g))
    return buf


def write_wav(path, buf):
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        frames = bytearray()
        for v in buf:
            frames += struct.pack("<h", int(v * 32767))
        w.writeframes(bytes(frames))


BEATS = [
    {
        "file": "midnight-heat.wav", "bpm": 104, "root": NOTE["A"], "scale": MINOR,
        "progression": [0, 5, 3, 4], "seed": 11,
        "kick": [0, 2.5], "snare": [1, 3], "hat_step": 0.5,
        "bass": [(0, 1.5, 1), (2.5, 1.0, 1)], "melody_density": 0.6, "swing": 0.3,
    },
    {
        "file": "voices-in-the-city.wav", "bpm": 118, "root": NOTE["D"], "scale": MINOR,
        "progression": [0, 4, 5, 3], "seed": 22,
        "kick": [0, 1.75, 2.5], "snare": [1, 3], "hat_step": 0.25,
        "bass": [(0, 0.75, 1), (1.75, 0.75, 1), (2.5, 1.0, 1)], "melody_density": 0.5, "swing": 0.2,
    },
    {
        "file": "sunday-prayer.wav", "bpm": 82, "root": NOTE["F"], "scale": MAJOR,
        "progression": [0, 3, 4, 0], "seed": 33,
        "kick": [0, 2], "snare": [1, 3], "hat_step": 0.5,
        "bass": [(0, 2.0, 1)], "melody_density": 0.45, "swing": 0.15,
    },
    {
        "file": "night-shift.wav", "bpm": 136, "root": NOTE["G"], "scale": MINOR,
        "progression": [0, 5, 3, 4], "seed": 44,
        "kick": [0, 0.75, 2.5], "snare": [1, 3], "hat_step": 0.25,
        "bass": [(0, 1.25, 1), (2.5, 1.25, 1)], "melody_density": 0.4, "swing": 0.0,
    },
    {
        "file": "city-drive.wav", "bpm": 112, "root": NOTE["C"], "scale": MINOR,
        "progression": [0, 3, 4, 5], "seed": 55,
        "kick": [0, 1.5, 2.75], "snare": [1, 3], "hat_step": 0.5,
        "bass": [(0, 1.0, 1), (1.5, 0.75, 1), (2.75, 0.75, 1)], "melody_density": 0.55, "swing": 0.25,
    },
    {
        "file": "night-life.wav", "bpm": 124, "root": NOTE["E"], "scale": MINOR,
        "progression": [0, 5, 4, 3], "seed": 66,
        "kick": [0, 1, 2, 3], "snare": [1, 3], "hat_step": 0.25,
        "bass": [(0, 0.9, 1), (1, 0.9, 1), (2, 0.9, 1), (3, 0.9, 1)], "melody_density": 0.35, "swing": 0.1,
    },
    {
        "file": "traffic.wav", "bpm": 142, "root": NOTE["B"], "scale": MINOR,
        "progression": [0, 4, 5, 2], "seed": 77,
        "kick": [0, 0.75, 2, 2.75], "snare": [1, 3], "hat_step": 0.1667,
        "bass": [(0, 1.5, 1), (2, 1.0, 1), (2.75, 0.75, 1)], "melody_density": 0.3, "swing": 0.0,
    },
    {
        "file": "after-hours.wav", "bpm": 92, "root": NOTE["D#"], "scale": PENTA,
        "progression": [0, 2, 1, 3], "seed": 88,
        "kick": [0, 2.5], "snare": [2], "hat_step": 0.5,
        "bass": [(0, 1.75, 1), (2.5, 1.25, 1)], "melody_density": 0.5, "swing": 0.35,
    },
]


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    for cfg in BEATS:
        buf = build(cfg)
        path = os.path.join(OUT_DIR, cfg["file"])
        write_wav(path, buf)
        seconds = len(buf) / SR
        size = os.path.getsize(path)
        print(f"{cfg['file']:28s} {seconds:5.1f}s  {size/1024:6.0f} KB")


if __name__ == "__main__":
    main()

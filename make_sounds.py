"""Captain Rick's Tricorder — sound set generator (Python).

Renders the tricorder's synthesized sounds to real WAV files in sounds/.
Every sound is synthesized by us in code — the classic scanner warbles,
chirps and sweeps, styled like the real thing. No recordings, nothing
lifted from any show. The panel also synthesizes the same sounds live
in WebAudio; these files are the packaged sound set Rick asked for.

Run: python3 make_sounds.py
AARPOTECH — Captain Rick's Personal Tricorder.
"""
import math
import os
import struct
import wave

SAMPLE_RATE = 22050
OUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "sounds")


def tone(freq, t):
    return math.sin(2 * math.pi * freq * t)


def sweep(f0, f1, t, dur):
    # exponential glide from f0 to f1 across the sound's duration
    frac = t / dur if dur else 0
    freq = f0 * (f1 / f0) ** frac
    phase = 2 * math.pi * f0 * (( (f1 / f0) ** frac - 1) / (math.log(f1 / f0))) * dur if f1 != f0 else 2 * math.pi * f0 * t
    return math.sin(phase)


def render(duration, fn, volume=0.5):
    frames = []
    n = int(SAMPLE_RATE * duration)
    for i in range(n):
        t = i / SAMPLE_RATE
        # gentle fade in/out so nothing clicks
        env = min(1.0, t / 0.02, (duration - t) / 0.03)
        frames.append(int(32767 * volume * max(0.0, env) * fn(t)))
    return frames


def write_wav(name, frames):
    path = os.path.join(OUT_DIR, name)
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SAMPLE_RATE)
        w.writeframes(b"".join(struct.pack("<h", f) for f in frames))
    return path


def scan_warble(t):
    # the rising scanner warble: carrier wobbling faster as it climbs
    wob = 1 + 0.35 * math.sin(2 * math.pi * (6 + 14 * t) * t)
    return tone(720 * wob + 500 * t, t) * 0.8 + tone(1440 * wob + 900 * t, t) * 0.3


SOUNDS = {
    # ON sweep: the scan noise a tool makes before it engages (Rick's spec)
    "sweep_on.wav": (0.9, lambda t: sweep(300, 1900, t, 0.9) * (0.7 + 0.3 * math.sin(2 * math.pi * 22 * t))),
    # OFF sweep: same family, falling — the scan you hear before it stops
    "sweep_off.wav": (0.9, lambda t: sweep(1900, 300, t, 0.9) * (0.7 + 0.3 * math.sin(2 * math.pi * 22 * t))),
    # the working scan warble while a scan runs
    "scan_warble.wav": (2.0, scan_warble),
    # two-tone confirmation chirp when a reading lands
    "chirp.wav": (0.28, lambda t: tone(1560 if t < 0.14 else 2090, t)),
    # plain console button beep
    "beep.wav": (0.09, lambda t: tone(1180, t)),
    # open/close whir of the tricorder lid
    "lid_whir.wav": (0.5, lambda t: sweep(500, 950, t, 0.5) * 0.5 + tone(180 + 60 * math.sin(2 * math.pi * 30 * t), t) * 0.3),
    # short radio static burst when a radio engages
    "radio_static.wav": (0.6, lambda t: (hash(int(t * SAMPLE_RATE)) % 2000 / 1000 - 1) * (1 - t / 0.6) * 0.6),
    # the weed-scan announcement sting
    "weed_sting.wav": (0.7, lambda t: tone(660, t) if t < 0.2 else (tone(550, t) if t < 0.4 else tone(880, t))),
}


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    for name, (dur, fn) in SOUNDS.items():
        path = write_wav(name, render(dur, fn))
        print("wrote %s (%d bytes)" % (path, os.path.getsize(path)))


if __name__ == "__main__":
    main()

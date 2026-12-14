"""Run with the extracted raw_audio directory as the only argument."""
from pathlib import Path
import subprocess
import sys

import numpy as np
from scipy.signal import butter, sosfilt

RATE = 44100
OUT = Path(__file__).resolve().parents[1] / "public/audio"
FF = ["ffmpeg", "-v", "error"]
FOLEY = {
    "page_flip": "book_flip.6",
    "paper_rustle": "book_flip.8",
    "lock_unlock": "lock_open_01",
    "lock_tick": "metal_hit_01",
    "drawer_open": "door_open_01",
    "drawer_close": "wood_close_01",
    "tape_clunk": "metal_close_01",
    "stamp": "wood_slam_01",
    "paperclip_snap": "keys_04",
}


def read(path):
    data = subprocess.check_output(FF + ["-i", str(path), "-ac", "1", "-ar",
                                         str(RATE), "-f", "f32le", "-"])
    return np.frombuffer(data, "<f4").astype(float)


def encode(name, x, peak=.76):
    if not name.startswith(("amb_", "sfx_")):
        raise ValueError(name)
    x = x * (peak / np.max(np.abs(x)))
    channels = 1 if x.ndim == 1 else x.shape[1]
    subprocess.run(FF + ["-y", "-f", "f32le", "-ar", str(RATE), "-ac", str(channels),
                         "-i", "-", "-c:a", "libmp3lame", "-b:a", "96k",
                         str(OUT / (name + ".mp3"))], input=x.astype("<f4").tobytes(), check=True)
    print(name, round(len(x) / RATE, 3), channels)


def foley(x):
    x = sosfilt(butter(2, 65, "highpass", fs=RATE, output="sos"), x)
    active = np.flatnonzero(abs(x) > .018 * max(abs(x)))
    x = x[max(0, active[0] - 220):active[-1] + 1500]
    x[:44] *= np.linspace(0, 1, 44)
    x[-880:] *= np.linspace(1, 0, 880)
    return x


def rain(x):
    # Wrap two seconds of post-roll over the head, leaving the cut inside continuous audio.
    n = 2 * RATE
    theta = np.linspace(0, np.pi / 2, n)
    loop = x[:19 * RATE].copy()
    loop[:n] = x[19 * RATE:21 * RATE] * np.cos(theta) + x[:n] * np.sin(theta)
    return loop


def reward(variant):
    grace = variant == "grace"
    broken = variant == "penance"
    out = np.zeros((int(RATE * (3.3 if grace else 1.85)), 2))
    starts = [0, .115, .344, .423] if broken else [0, .125, .25, .45]
    for i, midi in enumerate([67, 72, 76, 79]):
        dest = out[round(starts[i] * RATE):]
        t = np.arange(len(dest)) / RATE
        f = 440 * 2 ** ((midi - 69) / 12)
        cents = np.zeros_like(t)
        if variant == "s2":
            cents += 3 * np.sin(2 * np.pi * 4.6 * t) * np.exp(-4*t)
            if i == 3:
                cents -= 18 * np.minimum(t / .32, 1)
        if broken:
            cents += [0, -13, 21, -28][i]
        phase = 2 * np.pi * f * np.cumsum(2 ** (cents / 1200)) / RATE
        decay = .061 if broken else .55 if grace else .22
        env = (1 - np.exp(-t / .004)) * np.exp(-t / decay)
        voice = np.sin(phase) + .32*np.sin(phase/2) + .24*np.sin(2.01*phase)*np.exp(-15*t)
        if broken:
            voice += .53 * np.sin(phase * 2 ** (6.17 / 12)) + .17*np.sin(4.7*phase)
        dest += (voice * env)[:, None]
        if grace:
            for channel, drift in enumerate([.997, 1.003]):
                shimmer = .21*np.sin(phase*2*drift) + .28*np.sin(phase*drift)
                dest[:, channel] += shimmer * env * (1 - np.exp(-12*t))
    if grace:
        t = np.arange(len(out)) / RATE
        bloom = (1 - np.exp(-4*t))**2 * np.exp(-1.55*t)
        for midi in [48, 55, 64, 71, 74]:
            angle = 2*np.pi*440*2**((midi-69)/12)*t
            out += .48*bloom[:, None]*np.sin(angle[:, None]*[.998, 1.002])
    out[-2205:] *= np.linspace(1, 0, 2205)[:, None]
    return out if grace else out[:, 0]


def main(raw):
    files = {p.stem: p for p in raw.rglob("*.ogg")}
    for cue, stem in FOLEY.items():
        encode("sfx_" + cue, foley(read(files[stem])))
    x = read(files["rain_against_window"])[35*RATE:56*RATE]
    encode("amb_rain_window", rain(x))
    encode("amb_rain_muffled", rain(sosfilt(butter(4, 450, fs=RATE, output="sos"), x)))
    for variant in ("s1", "s2", "penance", "grace"):
        encode("sfx_reward_" + variant, reward(variant), .64)


if __name__ == "__main__":
    main(Path(sys.argv[1]))

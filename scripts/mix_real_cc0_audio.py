"""Pass raw_audio for legacy assets or --v2 raw_audio_v2 for eight isolated cues."""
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


def cut(x, start, end, highpass=75, brightness=0, fade=.015):
    y = x[round(start*RATE):round(end*RATE)]
    y = sosfilt(butter(2, highpass, "highpass", fs=RATE, output="sos"), y)
    if brightness:
        y += brightness * sosfilt(butter(1, 2600, "highpass", fs=RATE, output="sos"), y)
    y[:88] *= np.linspace(0, 1, 88)
    n = round(fade*RATE)
    y[-n:] *= np.linspace(1, 0, n)
    return y / np.max(abs(y))


def pneumatic(air, latch, returning):
    duration = 1.12 if returning else 1.28
    t = np.arange(round(duration*RATE)) / RATE
    start = .78 if returning else .96
    offset = .65 if returning else .1
    hiss = cut(air, offset, offset+duration)
    shape = ([0, .015, .63, .79, .86, duration], [0, .09, .48, .77, .23, 0]) if returning else (
        [0, .08, .15, .35, .95, duration], [0, 0, .81, .52, .05, 0])
    mix = hiss * np.interp(t, *shape)
    i = round((start if returning else 0)*RATE)
    mix[i:i+len(latch)] += .86*latch
    # Pitch down the catch and filter it as heard through the tube.
    thump = sosfilt(butter(3, 230, fs=RATE, output="sos"), np.repeat(latch, 2))
    j = round(start*RATE)
    n = min(len(t)-j, len(thump))
    mix[j:j+n] += (.68 if returning else .38)*thump[:n]/max(abs(thump))*np.exp(-14*t[:n])
    mix[-882:] *= np.linspace(1, 0, 882)
    return mix


def mix_v2(raw):
    toast = read(raw / "crunch-sounds-burnt-toast.ogg")
    drink = read(raw / "liquid-bottle-drink-set.mp3")
    clicks = read(raw / "equipment-clicks-ii.wav")
    air = read(raw / "compressed-gas-leak-sfx.ogg")
    door = read(raw / "old-elevator-door.mp3")
    bell = read(raw / "elevator-ding.ogg")
    encode("sfx_biscuit_crunch", np.tanh(1.7*cut(toast, .245, .866, 125, .55)), .83)
    encode("sfx_coffee_sip", np.tanh(1.6*cut(drink, 15.64, 16.49, 95, .18)), .81)
    encode("sfx_key_click", cut(clicks, 2.052, 2.22))
    encode("sfx_mint_tin", cut(clicks, 3.745, 4.15, 130, .4))
    encode("sfx_pneumatic_send", pneumatic(air, cut(clicks, 2.37, 2.55), False))
    encode("sfx_pneumatic_return", pneumatic(air, cut(clicks, .093, .365), True))
    encode("sfx_elevator_door", cut(door, .74, 2.73, 48, fade=.16))
    encode("sfx_elevator_ding", cut(bell, 0, .835, fade=.04))


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "--v2":
        mix_v2(Path(sys.argv[2]))
    else:
        main(Path(sys.argv[1]))

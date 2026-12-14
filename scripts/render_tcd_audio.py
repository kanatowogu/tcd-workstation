"""Deterministic TCD renders. Requires numpy, scipy and ffmpeg with libmp3lame."""
from pathlib import Path
import subprocess
import numpy as np
from scipy import signal

OUT = Path(__file__).resolve().parents[1] / "public/audio"
R = 44100
TAU = 2 * np.pi
rng = np.random.default_rng(3173)


def time(seconds):
    return np.arange(round(R * seconds)) / R


def noise(n, lo, hi):
    sos = signal.butter(2, [lo, hi], "bandpass", fs=R, output="sos")
    x = signal.sosfilt(sos, rng.standard_normal(n))
    return x / x.std()


def save(name, x, peak):
    x = x * (peak / np.max(abs(x)))
    path = OUT / (name + ".mp3")
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "f32le",
                    "-ar", str(R), "-ac", str(x.ndim), "-i", "pipe:0",
                    "-c:a", "libmp3lame", "-b:a", "96k", str(path)],
                   input=x.astype("<f4").tobytes(), check=True)
    print(name, path.stat().st_size)


def ambience(mode):
    dark = mode == "penance"
    warm = mode == "grace"
    t = time(22)
    slow = np.sin(TAU * t / 10)
    breath = np.cos(TAU * t / 20)
    dry = (.29 * np.sin(TAU * 32.7 * t) + .21 * np.sin(TAU * 65.4 * t + .4))
    dry *= 1 + .09 * slow
    # Band-limited saw partials through a moving two-pole magnitude response.
    cutoff = 325 + 115 * slow + 42 * breath
    if dark:
        cutoff = 268 + 140 * slow + 64 * breath
    core = np.zeros_like(t)
    for k in range(1, 10):
        ratio = 262 * k / cutoff
        response = 1 / np.hypot(1 - ratio**2, ratio / (2.4 if dark else .72))
        core += .052 * response * np.sin(TAU * 262 * k * t) / k
    field = np.column_stack([core, core])
    for ch, hz in enumerate([291, 387]):
        field[:, ch] += .006 * noise(len(t), 115, 780) * (1 + .3 * slow)
        if mode != "routine":
            phase = TAU * hz * t + 1.6 * np.sin(TAU * t / 5 + ch)
            field[:, ch] += .036 * np.sin(phase) * (.8 + .4 * breath)

    # Fixed pitch contours, with chance gates on intervening clock ticks.
    notes = {"routine": [], "irregular": [7, 3, 13, 6, 0],
             "penance": [1, 6, 7, 1, 0, 6, 13, 6],
             "grace": [0, 7, 15, 12, 7, 3, 7]}[mode]
    previous = 262
    for i, step in enumerate(notes):
        at = .84 + 17 * i / len(notes) + rng.uniform(-.24, .24)
        hz = 261.625565 * 2**(step / 12)
        for echo in range(2):
            if echo and rng.random() > (.42 if dark else .18):
                continue
            u = np.maximum(t - at - echo * .53, 0)
            phase = TAU * (hz*u + (previous-hz)*.018*(1-np.exp(-u/.018)))
            env = (1-np.exp(-u/(.21 if warm else .021))) * np.exp(-u/(1.56 if warm else .52))
            index = (.48 if warm else 2.1) * env
            voice = np.sin(phase + index*np.sin(phase*(2.013 if dark else 3.002)))
            if warm:
                voice += .24*np.sin(phase*2.001) + .09*np.sin(phase*4.003)
            elif dark and step in (1, 6):
                voice += .36*np.sin(phase * 2**(.5 if step == 1 else -.5))
            pan = rng.uniform(.18, .82)
            field += np.outer(.135 * env * voice * (.38 if echo else 1), np.sqrt([pan, 1-pan]))
            previous = hz

    # Overlap the continuation onto the head. Circular IR keeps late tails intact.
    n = 20*R
    fade = np.sin(np.linspace(0, np.pi/2, 2*R))[:, None]**2
    field[:2*R] = field[n:]*(1-fade) + field[:2*R]*fade
    field = field[:n].copy()
    room = time(2.6 if dark else 6)
    send = field.mean(axis=1)
    for ch in range(2):
        ir = noise(len(room), 110, 980 if dark else 4900)
        ir *= (1-np.exp(-room*27))*np.exp(-room*6/room[-1])
        ir[:int(.028*R)] = 0
        ir /= np.linalg.norm(ir)
        wet = signal.fftconvolve(send, ir)
        wet[:len(ir)-1] += wet[n:]
        field[:, ch] += dry[:n] + (.42 if warm else .24)*wet[:n]
    # Keep MP3 boundary error low by cutting near a shared quiet zero crossing.
    head = field[:R//2]
    score = np.sum(head**2 + 5*np.gradient(head, axis=0)**2, axis=1)
    field = np.roll(field, -np.argmin(score), axis=0)
    save("bgm_"+mode, field, .36 if mode == "routine" else .52)


def foley(name, length, hits, textures=(), grains=()):
    x = np.zeros(round(length*R))

    def add(at, y):
        start = round(at*R)
        x[start:start+len(y)] += y[:len(x)-start]

    # Impulse, body, inharmonic flexural modes and a short contact scrape.
    def hit(at, f, decay, amp):
        t = time(decay*6)
        y = .56*noise(len(t), 800, 9200)*np.exp(-t/.0024)
        for j, ratio in enumerate([1, 1.54, 2.73, 4.19, 6.34]):
            phase = TAU*f*ratio*(t+.00075*(1-np.exp(-t/.004)))
            y += np.sin(phase)*np.exp(-t*(1+j*.42)/decay)/(1+j*.66)
        add(at, amp*y*(1-np.exp(-t/.00027)))

    for event in hits:
        hit(*event)
    for at, duration, lo, hi, amp in textures:
        t = time(duration)
        env = np.sin(np.pi*t/duration)**1.4
        flutter = np.interp(t, np.arange(int(duration*100)+2)/100, rng.uniform(.46, 1.2, int(duration*100)+2))
        add(at, amp*env*flutter*noise(len(t), lo, hi))
    for at, span, count, base, amp in grains:
        for _ in range(count):
            hit(at+rng.random()*span, base*rng.uniform(.6, 1.5),
                rng.uniform(.0015, .008), amp*rng.uniform(.12, 1))
    t = time(.16)
    ir = .003*noise(len(t), 140, 4700)*np.exp(-t*35)
    ir[[0, 173, 317, 576, 921]] = [1, .17, -.13, .09, .06]
    y = signal.fftconvolve(x, ir)
    save("sfx_"+name, np.tanh(y*1.3), .78)


def desk():
    foley("paper_rustle", .36, [], [(0,.21,900,5800,.14),(.11,.24,1700,8400,.09)], [(0,.29,42,1550,.16)])
    foley("page_flip", .48, [(.29,212,.025,.41)], [(0,.29,340,1800,.19),(.14,.21,1200,7400,.17),(.28,.16,510,3600,.09)], [(.2,.14,21,940,.21)])
    foley("marker_stroke", .14, [(.003,730,.006,.14)], [(0,.12,520,1320,.19),(.01,.084,2100,5600,.06)], [(0,.1,20,680,.08)])
    foley("stamp", .4, [(0,560,.012,.38),(.024,94,.055,1.4),(.026,236,.029,.64),(.106,460,.018,.19)], [(.018,.067,90,960,.41)])
    foley("pneumatic_send", 1.38, [(0,427,.046,.76),(.046,938,.056,.39),(1.05,81,.071,.52)], [(.04,.64,70,370,.25),(.13,.57,380,1510,.19),(.27,.6,980,4100,.09),(.52,.57,90,420,.12)])
    foley("pneumatic_return", 1.19, [(.65,167,.041,.67),(.76,108,.054,1),(.79,482,.032,.5),(.91,302,.021,.22)], [(0,.96,42,153,.3),(.34,.49,150,630,.21),(.59,.16,800,5300,.29)])
    for opening in (True, False):
        hits = [(0,296,.027,.69),(.45,144,.036,.4)] if opening else [(0,175,.022,.24),(.42,106,.049,1),(.456,316,.023,.47)]
        foley("drawer_open" if opening else "drawer_close", .66, hits, [(.01,.43,80,400,.19),(.14 if opening else 0,.32,460,1050,.08)], [(.04,.36,24,240,.13)])
    foley("lock_tick", .15, [(0,825,.014,.64),(.028,416,.019,.5)])
    foley("lock_unlock", .4, [(0,1104,.022,.4),(.062,704,.03,.46),(.15,183,.036,.82),(.18,476,.02,.29)], [(.04,.14,360,2700,.08)])
    foley("paperclip_snap", .22, [(0,1670,.025,.58),(.012,812,.037,.31),(.072,1240,.016,.11)])
    foley("biscuit_crunch", .53, [(.022,384,.009,.43)], [(0,.19,420,3900,.13),(.17,.26,260,1900,.09)], [(0,.11,32,1360,.58),(.16,.24,42,870,.29)])
    foley("mint_tin", .5, [(0,648,.057,.46),(.12,1090,.042,.38),(.31,715,.052,.39)], [(.01,.17,1200,6400,.07)], [(.11,.25,14,1470,.29)])
    foley("coffee_sip", .69, [(.45,168,.028,.29),(.49,101,.042,.32)], [(0,.41,600,2900,.11),(.17,.3,180,890,.16),(.39,.19,75,310,.12)], [(.12,.28,27,430,.22)])
    foley("key_click", .105, [(0,645,.011,.47),(.019,294,.012,.61),(.064,831,.007,.2)])
    foley("tape_clunk", .41, [(0,348,.018,.5),(.05,698,.014,.27),(.092,161,.03,.81),(.127,409,.012,.28)], [(.08,.31,75,223,.09)])


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for mode in ("routine", "irregular", "penance", "grace"):
        ambience(mode)
    desk()

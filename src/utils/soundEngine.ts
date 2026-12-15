import { withBase } from './withBase';

type Ambience = 'routine' | 'irregular' | 'penance' | 'grace' | 'silent';
const effects = {
  paper_rustle: .095, paper_draw: .078, paper_shift: .118, page_flip: .14,
  wrapper_open: .16, wrapper_lift: .12, marker_stroke: .082, stamp: .31,
  elevator_door: .22, elevator_ding: .14,
  footstep: .15, lamp_switch: .19, organic_wet: .21, wall_knock: .24,
  metal_latch: .16, paper_rip: .20,
  carrier_out: .32, carrier_in: .32, drawer_open: .16, drawer_close: .2,
  lock_tick: .13, lock_unlock: .21, paperclip_snap: .11, biscuit_crunch: .23,
  mint_tin: .11, coffee_sip: .19, key_click: .085, tape_clunk: .17,
};
type Effect = keyof typeof effects;
type RainSpace = 'window' | 'muffled' | 'off';
const rainTrack = { window: 'amb_rain_window', muffled: 'amb_pipe_drips', off: '' };
const paperTakes = ['paper_rustle', 'paper_draw', 'paper_shift'] as const;
const rewards = ['reward_s1', 'reward_s2', 'reward_penance', 'reward_grace'] as const;
type Reward = typeof rewards[number];

class SoundEngine {
  private buffers = new Map<string, AudioBuffer>();
  private requested = new Set<string>();
  private unlocked = false;
  private mode: Ambience = 'silent';
  private level = 0;
  private ending = false;
  private stage = 1;
  private route: 'A' | 'B' | null = null;
  private rainSpace: RainSpace = 'off';
  private rain?: { space: RainSpace; source: AudioBufferSourceNode; gain: GainNode };
  private loop?: { mode: Ambience; source: AudioBufferSourceNode; gain: GainNode };

  constructor() {
    if (typeof window === 'undefined') return;
    const events = ['pointerdown', 'keydown', 'touchend', 'click'];
    const unlock = (event: Event) => {
      if (!event.isTrusted) return;
      this.unlocked = true;
      const ctx = this.getContext();
      if (!ctx) return;
      for (const type of events) window.removeEventListener(type, unlock, true);
      this.syncLoop();
      for (const name of rewards) void this.load(ctx, 'sfx_' + name);
      for (const name of Object.keys(effects)) void this.load(ctx, 'sfx_' + name);
    };
    for (const type of events) window.addEventListener(type, unlock, true);
    if (import.meta.hot) import.meta.hot.dispose(() => {
      for (const type of events) window.removeEventListener(type, unlock, true);
      void this.ctx?.close().catch(() => {});
    });
  }

  private async load(ctx: AudioContext, name: string) {
    if (this.requested.has(name)) return;
    this.requested.add(name);
    try {
      const response = await fetch(withBase('audio/' + name + '.mp3'));
      if (!response.ok) return;
      this.buffers.set(name, await ctx.decodeAudioData(await response.arrayBuffer()));
      if (name === 'bgm_' + this.mode) this.syncLoop();
      if (name === rainTrack[this.rainSpace]) this.syncRain(ctx);
    } catch {
      // Keep the procedural path available offline.
    }
  }

  private sample(name: Effect | Reward, pan = 0, nib?: 'line' | 'tick') {
    const ctx = this.ctx;
    const buffer = this.buffers.get('sfx_' + name);
    if (!ctx || ctx.state !== 'running' || !buffer) return false;
    try {
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      source.buffer = buffer;
      if (name === 'elevator_door') {
        this.liftDoor = {source,gain};
        source.onended = () => {
          if (this.liftDoor?.source === source) this.liftDoor = undefined;
        };
      }
      if (name in effects) {
        source.playbackRate.value = .96 + Math.random() * .08;
        gain.gain.value = effects[name as Effect] * (.92 + Math.random() * .16);
      } else {
        gain.gain.value = .15;
      }
      source.connect(gain);
      if (pan && ctx.createStereoPanner) {
        const position = ctx.createStereoPanner();
        position.pan.value = pan;
        gain.connect(position).connect(ctx.destination);
      } else {
        gain.connect(ctx.destination);
      }
      if (nib) {
        // The source is a burst of six pencil marks. Follow one gesture per real contact.
        const now = ctx.currentTime;
        const offset = nib === 'tick' ? .062 : Math.random() < .5 ? .002 : .14;
        const length = nib === 'tick' ? .078 : .15;
        const level = gain.gain.value;
        source.playbackRate.value *= nib === 'tick' ? 1 : .79;
        const end = now + length / source.playbackRate.value;
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(level, now + .004);
        gain.gain.setValueAtTime(level, end - .02);
        gain.gain.linearRampToValueAtTime(0, end);
        source.start(now, offset, length);
      } else {
        source.start();
      }
      return true;
    } catch {
      return false;
    }
  }

  public setStageAmbience(stage: number, route: 'A' | 'B' | null) {
    this.setAmbienceMode(stage === 1 ? 'routine' : stage === 2 ? 'irregular'
      : route === 'B' ? 'grace' : 'penance', stage, route);
  }

  public setAmbienceMode(
    mode: Ambience,
    stage = mode === 'irregular' ? 2 : mode === 'grace' || mode === 'penance' ? 3 : 1,
    route: 'A' | 'B' | null = mode === 'grace' ? 'B' : null,
  ) {
    this.stage = stage;
    this.route = route;
    this.ending = stage === 4;
    this.mode = mode;
    this.rainSpace = mode === 'silent' ? 'off'
      : mode === 'routine' || mode === 'irregular' ? 'muffled' : 'window';
    this.syncLoop();
  }

  public setRainSpace(space: RainSpace) {
    this.rainSpace = space;
    if (this.ctx) this.syncRain(this.ctx);
  }

  private syncRain(ctx: AudioContext) {
    const space = this.ending && !this.level ? 'off' : this.rainSpace;
    const old = this.rain;
    if (old?.space === space) return;
    const now = ctx.currentTime;
    try {
      if (space !== 'off') {
        const name = rainTrack[space];
        const buffer = this.buffers.get(name);
        if (!buffer) {
          void this.load(ctx, name);
          return;
        }
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        source.buffer = buffer;
        source.loop = true;
        gain.gain.value = 0;
        gain.gain.setTargetAtTime(space === 'window' ? .105 : .078, now, .45);
        source.connect(gain).connect(ctx.destination);
        // The two cuts share a 19s recording. Keep the same drops in time across camera changes.
        source.start(now, now % buffer.duration);
        this.rain = { space, source, gain };
      } else {
        this.rain = undefined;
      }
      if (old) {
        old.gain.gain.setTargetAtTime(0, now, .45);
        old.source.stop(now + 3.6);
      }
    } catch {
      // Rain is optional and independent of music playback.
    }
  }

  private syncLoop() {
    const ctx = this.ctx;
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const old = this.loop;
      const mode = this.mode;
      const volume = this.ending && !this.level ? 0
        : mode === 'routine' ? .12 : mode === 'irregular' ? .15 : .18;
      if (old?.mode === mode) {
        old.gain.gain.setTargetAtTime(volume, now, .3);
        return;
      }
      if (mode !== 'silent') {
        const name = 'bgm_' + mode;
        const buffer = this.buffers.get(name);
        if (!buffer) {
          void this.load(ctx, name);
        } else {
          const source = ctx.createBufferSource();
          const gain = ctx.createGain();
          source.buffer = buffer;
          source.loop = true;
          gain.gain.value = 0;
          gain.gain.setTargetAtTime(volume, now, .48);
          source.connect(gain).connect(ctx.destination);
          source.start();
          this.loop = { mode, source, gain };
        }
      }
      if (old) {
        old.gain.gain.setTargetAtTime(0, now, .44);
        old.source.stop(now + 3.6);
        if (old === this.loop) this.loop = undefined;
      }
    } catch {
      // The room oscillator remains independent of the music bus.
    } finally {
      this.syncRain(ctx);
      this.updateRoomTone();
    }
  }

  private ctx: AudioContext | null = null;
  private roomTone: { voice: OscillatorNode; gain: GainNode } | null = null;

  public setRoomTone(level: number) {
    this.level = level;
    if (this.ending) this.syncLoop();
    this.updateRoomTone();
  }

  private updateRoomTone() {
    const fallback = !this.loop && !this.ending && this.mode !== 'silent';
    const level = this.level || (fallback ? .012 : 0);
    const ctx = this.ctx;
    if (!ctx) return;
    try {
      if (!this.roomTone && level > 0) {
        const voice = ctx.createOscillator();
        voice.type = 'triangle';
        voice.frequency.value = 52;
        const gain = ctx.createGain();
        gain.gain.value = 0;
        voice.connect(gain).connect(ctx.destination);
        voice.start();
        this.roomTone = { voice, gain };
      }
      if (this.roomTone) this.roomTone.gain.gain.setTargetAtTime(level, ctx.currentTime, 0.3);
    } catch {
      // An unavailable audio device does not interrupt the shift.
    }
  }

  private getContext(): AudioContext | null {
    if (!this.unlocked || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  // The reels play through the tiny terminal speaker. Use one-shot cuts
  // with no independent timers, so hiding the app also pauses its cue sheet.
  public playReelCue(cue: 'tap' | 'tick' | 'slip' | 'hatch' | 'step' | 'tin' | 'paper') {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const takes = {
      tap: ['key_click', .69, .064, .14],
      tick: ['lock_tick', 1.24, .034, .09],
      slip: ['paper_draw', .84, .09, .38],
      hatch: ['metal_latch', .74, .11, .59],
      step: ['footstep', .81, .033, .25],
      tin: ['paperclip_snap', .79, .062, .19],
      paper: ['paper_shift', .93, .067, .28],
    } as const;
    const [name, rate, volume, length] = takes[cue];
    const buffer = this.buffers.get('sfx_' + name);
    if (!buffer) return;
    const voice = ctx.createBufferSource(), tone = ctx.createBiquadFilter(), level = ctx.createGain();
    voice.buffer = buffer;
    voice.playbackRate.value = rate * (.98 + Math.random()*.04);
    tone.type = 'bandpass';
    tone.frequency.value = cue === 'tap' ? 770 : cue === 'step' ? 430 : 1630;
    tone.Q.value = .54;
    const now = ctx.currentTime;
    level.gain.setValueAtTime(volume, now);
    level.gain.setValueAtTime(volume, now + length * .65);
    level.gain.linearRampToValueAtTime(0, now + length);
    voice.connect(tone).connect(level).connect(ctx.destination);
    voice.start(now);
    voice.stop(now + length);
  }

  public playKeyClick() {
    if (this.sample('key_click')) return;
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.035);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.045);
    } catch {
      // ignore audio errors
    }
  }

  public playSeatingSequence(elapsedMs: number) {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const cues = [
        [100, 0.19, 180, 0.28],
        [400, 0.10, 290, 0.12], [645, 0.12, 240, 0.13],
        [925, 0.30, 750, 0.09], [1400, 0.06, 2400, 0.13],
      ];
      for (const [at, duration, frequency, volume] of cues) {
        if (at < elapsedMs) continue;
        const start = ctx.currentTime + (at - elapsedMs) / 1000;
        const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate);
        const samples = buffer.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(frequency, start);
        filter.frequency.exponentialRampToValueAtTime(frequency * 0.35, start + duration);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(volume, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
        source.connect(filter).connect(gain).connect(ctx.destination);
        source.start(start);
      }
    } catch {
      // The visual opening runs independently of audio availability.
    }
  }

  public playEndingMemory() {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      [565, 710, 645, 780, 690].forEach((pitch, index) => {
        const time = ctx.currentTime + 0.1 + index * 0.14;
        const voice = ctx.createOscillator();
        const gain = ctx.createGain();
        voice.type = 'triangle';
        voice.frequency.setValueAtTime(pitch, time);
        voice.frequency.exponentialRampToValueAtTime(pitch * 0.69, time + 0.14);
        gain.gain.setValueAtTime(0.001, time);
        gain.gain.exponentialRampToValueAtTime(0.052, time + 0.026);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.18);
        voice.connect(gain).connect(ctx.destination);
        voice.start(time);
        voice.stop(time + 0.19);
      });
    } catch {
      // The ending continues if audio is unavailable.
    }
  }

  public playRetentionPhrase() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    try {
      [523, 659, 784, 880, 784, 659, 587, 698, 880, 988, 880, 698].forEach((frequency, index) => {
        const time = ctx.currentTime + index * 0.19;
        const note = ctx.createOscillator();
        const level = ctx.createGain();
        note.type = 'square';
        note.frequency.value = frequency;
        level.gain.setValueAtTime(0.018, time);
        level.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
        note.connect(level).connect(ctx.destination);
        note.start(time);
        note.stop(time + 0.15);
      });
    } catch {
      // The play sequence is timed independently of the Web Audio clock.
    }
  }

  private paperTake = 0;
  private lastPaper = -Infinity;

  public playWrapperOpen() {
    if (!this.sample('wrapper_open', -.24)) this.playPaperRustle();
  }

  public playWrapperLift() {
    if (!this.sample('wrapper_lift', -.06)) this.playPaperRustle();
  }

  public playPaperRustle() {
    // Grabbing an item and removing it from its tray can fire in the same frame.
    const now = performance.now();
    if (now - this.lastPaper < 65) return;
    this.lastPaper = now;
    this.paperTake = (this.paperTake + 1 + Math.floor(Math.random() * 2)) % paperTakes.length;
    if (this.sample(paperTakes[this.paperTake]) || this.sample('paper_rustle')) return;
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const bufferSize = Math.floor(ctx.sampleRate * 0.14);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.45));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.Q.setValueAtTime(1.2, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);
    } catch {
      // ignore
    }
  }

  public playStamp() {
    if (this.sample('stamp')) return;
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.13);
    } catch {
      // ignore
    }
  }

  public playDossierDeliver() {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.setValueAtTime(880, now + 0.08);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    } catch {
      // ignore
    }
  }

  public playGlitch() {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(92, now);
      osc.frequency.setValueAtTime(138, now + 0.04);
      osc.frequency.setValueAtTime(65, now + 0.08);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.13);
    } catch {
      // ignore
    }
  }

  public playInkBleed() {
    if (this.sample('organic_wet')) return;
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(75, now);
      osc.frequency.linearRampToValueAtTime(48, now + 1.15);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.22);
    } catch {
      // ignore
    }
  }

  public playLensBreak() {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      // Double filament flicker + low room drone
      [0, 0.24].forEach((offset) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(110, now + offset);
        osc.frequency.exponentialRampToValueAtTime(45, now + offset + 0.14);
        gain.gain.setValueAtTime(0.07, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.16);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.17);
      });
    } catch {
      // ignore
    }
  }

  public playLockRattle() {
    if (this.sample('lock_tick')) return;
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      [0, 0.085].forEach((offset, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(idx === 0 ? 195 : 155, now + offset);
        osc.frequency.exponentialRampToValueAtTime(72, now + offset + 0.055);
        gain.gain.setValueAtTime(0.08, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.06);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.065);
      });
    } catch {
      // ignore
    }
  }

  public playDrawerSlide(opening: boolean) {
    if (this.sample(opening ? 'drawer_open' : 'drawer_close')) return;
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const dur = 0.22;
      const bufferSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.65));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(opening ? 480 : 620, now);
      filter.frequency.linearRampToValueAtTime(opening ? 760 : 340, now + dur);
      filter.Q.setValueAtTime(2.2, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);
    } catch {
      // ignore
    }
  }

  public playTapeMechanism(playing: boolean) {
    if (this.sample('tape_clunk')) return;
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      // Mechanical plastic clack
      const clack = ctx.createOscillator();
      const clackGain = ctx.createGain();
      clack.type = 'triangle';
      clack.frequency.setValueAtTime(playing ? 360 : 280, now);
      clack.frequency.exponentialRampToValueAtTime(85, now + 0.045);
      clackGain.gain.setValueAtTime(0.11, now);
      clackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      clack.connect(clackGain);
      clackGain.connect(ctx.destination);
      clack.start(now);
      clack.stop(now + 0.055);

      // Brief motor spin-up or spin-down hum
      const motor = ctx.createOscillator();
      const motorGain = ctx.createGain();
      motor.type = 'sine';
      motor.frequency.setValueAtTime(playing ? 95 : 140, now + 0.04);
      motor.frequency.linearRampToValueAtTime(playing ? 145 : 58, now + 0.24);
      motorGain.gain.setValueAtTime(0.035, now + 0.04);
      motorGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      motor.connect(motorGain);
      motorGain.connect(ctx.destination);
      motor.start(now + 0.04);
      motor.stop(now + 0.27);
    } catch {
      // ignore
    }
  }

  public playLongPressRebound() {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.22);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    } catch {
      // ignore
    }
  }

  private lastMarker = -Infinity;
  public playMarkerStroke() {
    // A long stroke emits movement every 125 ms. Avoid stacking three identical nib attacks.
    const contact = performance.now();
    if (contact - this.lastMarker < 115) return;
    this.lastMarker = contact;
    if (this.sample('marker_stroke', 0, 'line')) return;
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const dur = 0.065;
      const bufferSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.7));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(900, now);
      filter.frequency.linearRampToValueAtTime(550, now + dur);
      filter.Q.setValueAtTime(1.8, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);
    } catch {
      // ignore
    }
  }

  public playLockUnlock() {
    if (this.sample('lock_unlock')) return;
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const ping = ctx.createOscillator();
      const pingGain = ctx.createGain();
      ping.type = 'triangle';
      ping.frequency.setValueAtTime(420, now);
      ping.frequency.exponentialRampToValueAtTime(780, now + 0.065);
      pingGain.gain.setValueAtTime(0.09, now);
      pingGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      ping.connect(pingGain);
      pingGain.connect(ctx.destination);
      ping.start(now);
      ping.stop(now + 0.085);

      const clunk = ctx.createOscillator();
      const clunkGain = ctx.createGain();
      clunk.type = 'sine';
      clunk.frequency.setValueAtTime(140, now + 0.04);
      clunk.frequency.exponentialRampToValueAtTime(60, now + 0.14);
      clunkGain.gain.setValueAtTime(0.14, now + 0.04);
      clunkGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      clunk.connect(clunkGain);
      clunkGain.connect(ctx.destination);
      clunk.start(now + 0.04);
      clunk.stop(now + 0.16);
    } catch {
      // ignore
    }
  }

  public playPneumaticSuction() {
    if (this.sample('carrier_out', .34)) return;
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const dur = 0.85;
      const bufferSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        const env = Math.sin((i / bufferSize) * Math.PI);
        data[i] = (Math.random() * 2 - 1) * env;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(240, now);
      filter.frequency.exponentialRampToValueAtTime(1150, now + 0.55);
      filter.frequency.exponentialRampToValueAtTime(180, now + dur);
      filter.Q.setValueAtTime(2.6, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);

      const hum = ctx.createOscillator();
      const humGain = ctx.createGain();
      hum.type = 'sawtooth';
      hum.frequency.setValueAtTime(68, now);
      hum.frequency.linearRampToValueAtTime(112, now + 0.4);
      hum.frequency.linearRampToValueAtTime(55, now + dur);
      humGain.gain.setValueAtTime(0.03, now);
      humGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      hum.connect(humGain);
      humGain.connect(ctx.destination);
      hum.start(now);
      hum.stop(now + dur + 0.02);
    } catch {
      // ignore
    }
  }

  public playPneumaticReturn() {
    if (this.sample('carrier_in', .34)) return;
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const thump = ctx.createOscillator();
      const gain = ctx.createGain();
      thump.type = 'triangle';
      thump.frequency.setValueAtTime(165, now);
      thump.frequency.exponentialRampToValueAtTime(52, now + 0.14);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      thump.connect(gain);
      gain.connect(ctx.destination);
      thump.start(now);
      thump.stop(now + 0.17);

      const clack = ctx.createOscillator();
      const cGain = ctx.createGain();
      clack.type = 'square';
      clack.frequency.setValueAtTime(410, now + 0.08);
      clack.frequency.exponentialRampToValueAtTime(120, now + 0.13);
      cGain.gain.setValueAtTime(0.05, now + 0.08);
      cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      clack.connect(cGain);
      cGain.connect(ctx.destination);
      clack.start(now + 0.08);
      clack.stop(now + 0.15);
    } catch {
      // ignore
    }
  }

  public playCreditChime(
    stage = this.stage,
    route: 'A' | 'B' | null = this.route,
  ) {
    const cue = stage <= 1 ? rewards[0] : stage === 2 ? rewards[1]
      : route === 'B' ? rewards[3] : rewards[2];
    if (this.sample(cue)) return;
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      [392, 523.25, 659.25, 784].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.09);
        gain.gain.setValueAtTime(0.06, now + idx * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.16);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.09);
        osc.stop(now + idx * 0.09 + 0.17);
      });
    } catch {
      // ignore
    }
  }

  public playBiscuitCrunch() {
    this.playConsume('biscuit');
  }

  public playTinSlide() {
    this.playSupplyMetal([780, 1600, 1170], 0.037, 0.042);
  }

  public playMintRattle() {
    if (this.sample('mint_tin')) return;
    this.playSupplyMetal([1300, 1070, 1790, 890], 0.027, 0.027);
    this.playConsume('mint');
  }

  public playDeliveryThud() {
    this.playSupplyMetal([98, 280, 610], 0.012, 0.105);
  }

  public playSip() {
    if (this.sample('coffee_sip')) return;
    this.playConsume('coffee');
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const start = ctx.currentTime + 0.17;
      const swallow = ctx.createOscillator();
      const envelope = ctx.createGain();
      swallow.frequency.setValueAtTime(188, start);
      swallow.frequency.exponentialRampToValueAtTime(62, start + 0.14);
      envelope.gain.setValueAtTime(0.001, start);
      envelope.gain.linearRampToValueAtTime(0.052, start + 0.044);
      envelope.gain.exponentialRampToValueAtTime(0.001, start + 0.17);
      swallow.connect(envelope).connect(ctx.destination);
      swallow.start(start);
      swallow.stop(start + 0.18);
    } catch {
      // Audio is optional.
    }
  }

  private playSupplyMetal(frequencies: number[], spacing: number, volume: number) {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      frequencies.forEach((frequency, index) => {
        const time = ctx.currentTime + index * spacing;
        const oscillator = ctx.createOscillator();
        oscillator.type = 'triangle';
        oscillator.frequency.setValueAtTime(frequency, time);
        oscillator.frequency.exponentialRampToValueAtTime(frequency * 0.69, time + 0.09);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(volume / (1 + index * 0.6), time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
        oscillator.connect(gain).connect(ctx.destination);
        oscillator.start(time);
        oscillator.stop(time + 0.13);
      });
    } catch {
      // Audio is optional.
    }
  }

  public playConsume(kind: 'biscuit' | 'mint' | 'coffee') {
    if (this.sample(kind === 'biscuit' ? 'biscuit_crunch' : kind === 'mint' ? 'mint_tin' : 'coffee_sip')) return;
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      if (kind === 'biscuit') {
        [0, 0.18].forEach((offset) => {
          const dur = 0.09;
          const len = Math.floor(ctx.sampleRate * dur);
          const buf = ctx.createBuffer(1, len, ctx.sampleRate);
          const d = buf.getChannelData(0);
          for (let i = 0; i < len; i++) {
            d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.4));
          }
          const src = ctx.createBufferSource();
          src.buffer = buf;
          const flt = ctx.createBiquadFilter();
          flt.type = 'bandpass';
          flt.frequency.setValueAtTime(1600, now + offset);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.09, now + offset);
          g.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);
          src.connect(flt);
          flt.connect(g);
          g.connect(ctx.destination);
          src.start(now + offset);
        });
      } else if (kind === 'mint') {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(1250, now);
        osc.frequency.exponentialRampToValueAtTime(620, now + 0.07);
        g.gain.setValueAtTime(0.07, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.09);
      } else {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(280, now);
        osc.frequency.linearRampToValueAtTime(420, now + 0.22);
        g.gain.setValueAtTime(0.05, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.28);
      }
    } catch {
      // ignore
    }
  }

  public playManualFlip() {
    if (this.sample('page_flip')) return;
    this.playPaperRustle();
  }

  public playStgShoot() {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(680, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.05);
      g.gain.setValueAtTime(0.03, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.06);
    } catch {
      // ignore
    }
  }

  public playStgHit() {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(70, now + 0.08);
      g.gain.setValueAtTime(0.05, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.095);
    } catch {
      // ignore
    }
  }

  public playStgBossAlarm() {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      [0, 0.22].forEach((offset) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(440, now + offset);
        osc.frequency.linearRampToValueAtTime(220, now + offset + 0.16);
        g.gain.setValueAtTime(0.06, now + offset);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.18);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.19);
      });
    } catch {
      // ignore
    }
  }

  public playBsodCrash() {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.38);
      g.gain.setValueAtTime(0.1, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.44);
    } catch {
      // ignore
    }
  }

  public playOsBootBeep() {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(800, now);
      g.gain.setValueAtTime(0.05, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.13);
    } catch {
      // ignore
    }
  }

  private cassetteNodes: {
    noise?: AudioBufferSourceNode;
    hum?: OscillatorNode;
    master?: GainNode;
  } | null = null;

  public startCassetteAudio() {
    this.stopCassetteAudio();
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let b0 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.96 * b0 + 0.04 * white;
        data[i] = b0 * 0.7 + white * 0.15;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.setValueAtTime(1100, ctx.currentTime);
      bandpass.Q.setValueAtTime(0.9, ctx.currentTime);

      const hum = ctx.createOscillator();
      hum.type = 'sine';
      hum.frequency.setValueAtTime(60, ctx.currentTime);
      const humGain = ctx.createGain();
      humGain.gain.setValueAtTime(0.012, ctx.currentTime);

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.055, ctx.currentTime);

      noise.connect(bandpass);
      bandpass.connect(master);
      hum.connect(humGain);
      humGain.connect(master);
      master.connect(ctx.destination);

      noise.start();
      hum.start();
      this.cassetteNodes = { noise, hum, master };
    } catch {
      // ignore
    }
  }

  public stopCassetteAudio() {
    if (!this.cassetteNodes) return;
    try {
      this.cassetteNodes.noise?.stop();
      this.cassetteNodes.hum?.stop();
      this.cassetteNodes.master?.disconnect();
    } catch {
      // ignore
    }
    this.cassetteNodes = null;
  }

  public playCassetteWow() {
    const ctx = this.ctx;
    const { hum, noise, master } = this.cassetteNodes ?? {};
    if (!ctx || !hum || !noise || !master) return;
    const t = ctx.currentTime;
    hum.frequency.linearRampToValueAtTime(50, t + .14);
    hum.frequency.linearRampToValueAtTime(60, t + .46);
    noise.playbackRate.setValueAtTime(1, t);
    noise.playbackRate.linearRampToValueAtTime(.77, t + .14);
    noise.playbackRate.linearRampToValueAtTime(1, t + .46);
    master.gain.linearRampToValueAtTime(.031, t + .14);
    master.gain.linearRampToValueAtTime(.055, t + .46);
  }

  public playHorrorAccent(kind: 'knock' | 'scatter' | 'inspect' | 'discrepancy') {
    if (kind === 'knock' && this.sample('wall_knock')) return;
    if (kind === 'scatter' && this.sample('organic_wet')) return;
    if (kind === 'inspect' && this.sample('metal_latch')) return;
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const t = ctx.currentTime;
      const gain = ctx.createGain();
      gain.connect(ctx.destination);
      const duration = kind === 'knock' ? .19 : .26;
      const source = ctx.createBufferSource();
      const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate);
      const samples = buffer.getChannelData(0);
      let grain = 0;
      for (let i = 0; i < samples.length; i++) {
        const age = i / ctx.sampleRate;
        grain = .72 * grain + .28 * (Math.random() * 2 - 1);
        samples[i] = kind === 'knock' ? .65 * Math.sin(age * 439) * Math.exp(-age * 48)
          : grain * (kind === 'scatter' ? Math.pow(Math.sin(age * 90), 2) : 1);
      }
      source.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = kind === 'discrepancy' ? 'highpass' : 'lowpass';
      filter.frequency.setValueAtTime(kind === 'knock' ? 155 : kind === 'discrepancy' ? 1500 : 790, t);
      filter.frequency.exponentialRampToValueAtTime(kind === 'knock' ? 76 : 380, t + duration);
      gain.gain.setValueAtTime(kind === 'knock' ? .24 : .14, t);
      gain.gain.exponentialRampToValueAtTime(.001, t + duration);
      source.connect(filter).connect(gain);
      source.start(t);
      source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
    } catch {
      // Audio is optional during visual events.
    }
  }

  public playTapeEject(opening: boolean) {
    if (this.sample('tape_clunk')) return;
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(opening ? 240 : 190, now);
      osc.frequency.exponentialRampToValueAtTime(opening ? 480 : 92, now + 0.09);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.12);

      // Spring latch click
      const latch = ctx.createOscillator();
      const lGain = ctx.createGain();
      latch.type = 'square';
      latch.frequency.setValueAtTime(opening ? 620 : 340, now + 0.05);
      latch.frequency.exponentialRampToValueAtTime(160, now + 0.085);
      lGain.gain.setValueAtTime(0.045, now + 0.05);
      lGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      latch.connect(lGain);
      lGain.connect(ctx.destination);
      latch.start(now + 0.05);
      latch.stop(now + 0.095);
    } catch {
      // ignore
    }
  }

  public playTapeWhir(direction: 'rewinding' | 'fast_forwarding') {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const baseFreq = direction === 'fast_forwarding' ? 320 : 250;
      const endFreq = direction === 'fast_forwarding' ? 680 : 490;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.28);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.9, now + 0.42);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(900, now);
      filter.Q.setValueAtTime(2.0, now);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.46);
    } catch {
      // ignore
    }
  }

  public playPaperclipSnap() {
    if (this.sample('paperclip_snap')) return;
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1180, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.032);
      gain.gain.setValueAtTime(0.065, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.036);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.04);
    } catch {
      // ignore
    }
  }

  public playGlassEngulfment(reducedMotion = false) {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      if (reducedMotion) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(62, now);
        osc.frequency.exponentialRampToValueAtTime(38, now + 0.9);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.06, now + 0.25);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.98);
        return;
      }

      // 1. Rising low sub-bass swell (48Hz -> 34Hz) over ~2.3s cutting cleanly to silence
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(48, now);
      sub.frequency.exponentialRampToValueAtTime(34, now + 2.25);
      subGain.gain.setValueAtTime(0.001, now);
      subGain.gain.linearRampToValueAtTime(0.14, now + 1.4);
      subGain.gain.linearRampToValueAtTime(0.18, now + 2.15);
      subGain.gain.exponentialRampToValueAtTime(0.0008, now + 2.35);
      sub.connect(subGain).connect(ctx.destination);
      sub.start(now);
      sub.stop(now + 2.38);

      // 2. Subtle glass-pressure creak (slow pitch-bent triangle stress groan)
      const creak = ctx.createOscillator();
      const creakFilter = ctx.createBiquadFilter();
      const creakGain = ctx.createGain();
      creak.type = 'sawtooth';
      creak.frequency.setValueAtTime(145, now + 0.35);
      creak.frequency.exponentialRampToValueAtTime(92, now + 1.2);
      creak.frequency.exponentialRampToValueAtTime(118, now + 1.9);
      creakFilter.type = 'bandpass';
      creakFilter.frequency.setValueAtTime(520, now + 0.35);
      creakFilter.Q.setValueAtTime(6.5, now + 0.35);
      creakGain.gain.setValueAtTime(0.001, now + 0.35);
      creakGain.gain.linearRampToValueAtTime(0.045, now + 1.05);
      creakGain.gain.exponentialRampToValueAtTime(0.0008, now + 2.22);
      creak.connect(creakFilter).connect(creakGain).connect(ctx.destination);
      creak.start(now + 0.35);
      creak.stop(now + 2.26);

      // 3. Tactile wet suction squelches (resonant swept bandpass noise bursts)
      const squelchTimes = [0.12, 0.58, 1.08, 1.54, 1.92];
      for (let i = 0; i < squelchTimes.length; i++) {
        const start = now + squelchTimes[i];
        const dur = 0.28 + (i % 2) * 0.1;
        const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let k = 0; k < data.length; k++) data[k] = Math.random() * 2 - 1;
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.setValueAtTime(5.2, start);
        bp.frequency.setValueAtTime(280 + i * 75, start);
        bp.frequency.exponentialRampToValueAtTime(840 - i * 60, start + dur * 0.55);
        bp.frequency.exponentialRampToValueAtTime(190, start + dur);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, start);
        g.gain.linearRampToValueAtTime(0.085, start + dur * 0.35);
        g.gain.exponentialRampToValueAtTime(0.001, start + dur);
        src.connect(bp).connect(g).connect(ctx.destination);
        src.start(start);
      }
    } catch {
      // ignore audio errors
    }
  }

  private rideTicks = 0;
  private lastRideTick = -Infinity;
  private doorStarted = -Infinity;
  private liftDoor?: { source: AudioBufferSourceNode; gain: GainNode };

  public endLiftRide() {
    this.rideTicks = 0;
    this.doorStarted = -Infinity;
    if (!this.liftDoor) return;
    const { source, gain } = this.liftDoor;
    const now = source.context.currentTime;
    gain.gain.setTargetAtTime(0, now, .009);
    source.stop(now + .045);
    this.liftDoor = undefined;
  }

  public playLampSwitch() {
    if (this.sample('lamp_switch')) return;
    this.playKeyClick();
  }

  public playMetalLatch() {
    if (this.sample('metal_latch')) return;
    this.playPaperclipSnap();
  }

  public playPaperTear() {
    if (this.sample('paper_rip')) return;
    this.playPaperRustle();
  }

  public playCheckboxTick() {
    if (this.sample('marker_stroke', 0, 'tick')) return;
    this.playKeyClick();
  }

  public playPrologueBeat(beat: 'elevator_tick' | 'steel_door' | 'footstep' | 'chair_hiss' | 'lamp_click') {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      // PrologueSequence schedules three floor ticks and three beats of one slide.
      if (beat === 'elevator_tick') {
        if (now - this.lastRideTick > 2) this.rideTicks = 0;
        this.lastRideTick = now;
        if (this.sample(++this.rideTicks === 3 ? 'elevator_ding' : 'key_click')) return;
      } else if (beat === 'steel_door') {
        this.rideTicks = 0;
        if (now - this.doorStarted < 1.85) return;
        if (this.sample('elevator_door')) {
          this.doorStarted = now;
          return;
        }
      } else if (beat === 'footstep') {
        if (this.sample('footstep')) return;
      } else if (beat === 'lamp_click') {
        if (this.sample('lamp_switch')) return;
      }
      if (beat === 'elevator_tick') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(640, now);
        osc.frequency.exponentialRampToValueAtTime(210, now + 0.045);
        gain.gain.setValueAtTime(0.04, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.06);
      } else if (beat === 'steel_door') {
        const dur = 0.28;
        const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(240, now);
        lp.frequency.exponentialRampToValueAtTime(75, now + dur);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.18, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + dur);
        src.connect(lp).connect(g).connect(ctx.destination);
        src.start(now);
      } else if (beat === 'footstep') {
        const dur = 0.11;
        const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(320, now);
        lp.frequency.exponentialRampToValueAtTime(110, now + dur);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.11, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + dur);
        src.connect(lp).connect(g).connect(ctx.destination);
        src.start(now);
      } else if (beat === 'chair_hiss') {
        const dur = 0.34;
        const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1100, now);
        bp.frequency.exponentialRampToValueAtTime(480, now + dur);
        bp.Q.setValueAtTime(2.4, now);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.055, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + dur);
        src.connect(bp).connect(g).connect(ctx.destination);
        src.start(now);
      } else if (beat === 'lamp_click') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(2200, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.032);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.038);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.042);
      }
    } catch {
      // ignore audio errors
    }
  }
}

export const soundEngine = new SoundEngine();

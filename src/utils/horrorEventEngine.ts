import type { ActStage } from '../types';

export type HorrorEvent = 'eye' | 'knock' | 'scatter' | 'inspect' | 'discrepancy' | 'tape' | 'hijack' | 'mint';

type Listener = (event: HorrorEvent) => void;
const listeners = new Set<Listener>();
const cooldowns: Partial<Record<HorrorEvent, number>> = {};
const gaps: Record<HorrorEvent, number> = {
  eye: 22000, knock: 4500, scatter: 8500, inspect: 8000,
  discrepancy: 2500, tape: 11000, hijack: 30000, mint: 0,
};

export const horrorEventEngine = {
  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  },
  trigger(event: HorrorEvent, stage: ActStage, { force = false, chance = 1 } = {}) {
    const now = performance.now();
    if (stage < 2 && !force) return false;
    if (!force && (now < (cooldowns[event] ?? 0) || Math.random() >= chance)) return false;
    cooldowns[event] = now + gaps[event];
    listeners.forEach(listener => listener(event));
    return true;
  },
  reset() {
    for (const event of Object.keys(gaps) as HorrorEvent[]) delete cooldowns[event];
  },
};

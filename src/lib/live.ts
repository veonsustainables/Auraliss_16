/**
 * Made-up signals for the illustrative dashboards. The server draws the first picture with them, the browser keeps them moving.
 * Every function gives a height from 0 (low) to 1 (high) at a place x on a clock. Nothing here is a measurement.
 */
const sin = Math.sin, frac = (v: number) => v - Math.floor(v), clamp = (v: number) => Math.min(1, Math.max(0, v));
const dice = (n: number) => frac(sin(n * 127.1) * 43758.5453);
/** Smooth wandering that never repeats visibly. */
export const drift = (x: number, seed = 0) => (sin(x + seed) + sin(x * 0.618 + seed * 2.3) * 0.8 + sin(x * 0.377 + seed * 4.1) * 0.6) / 2.4;

export const signals = {
  /** A dense buzz with knocks in it. */
  vibration: (x: number) => { const knock = Math.exp(-frac(x * 0.55) * 9), swell = 0.2 + 0.12 * drift(x * 1.3, 2); return clamp(0.5 + swell * sin(x * 31) * (0.75 + 0.25 * sin(x * 7.7)) + knock * 0.34 * sin(x * 52)); },
  /** Slow. It climbs, rests and climbs again. */
  temperature: (x: number) => clamp(0.36 + 0.3 * sin(x * 0.33 - 1.1) + 0.06 * drift(x * 1.1, 4)),
  /** Plateaus: the pump builds up, holds and lets go. */
  pressure: (x: number) => { const k = x * 0.42, i = Math.floor(k), f = frac(k), a = 0.25 + 0.6 * dice(i), b = 0.25 + 0.6 * dice(i + 1); return clamp(a + (b - a) * (1 - Math.exp(-f * 7)) * (f > 0 ? 1 : 0) + 0.018 * sin(x * 26)); },
  /** The even wave of the mains, larger when the motor works harder. */
  current: (x: number) => { const load = 0.2 + 0.24 * clamp(0.5 + 1.4 * drift(x * 0.62, 7)); return clamp(0.5 + load * sin(x * 8.4)); },
  /** A small wheel in the pipe: one round pulse for every turn. */
  flow: (x: number) => { const phase = x * 2.1 + 0.9 * sin(x * 0.5), p = 0.5 + 0.5 * sin(phase * Math.PI); return 0.14 + 0.66 * p ** 3 * (0.82 + 0.18 * drift(x * 0.7, 5)); },
  /** A tank fills slowly and drains fast. */
  level: (x: number) => { const f = frac(x * 0.21); return 0.14 + 0.7 * (f < 0.76 ? f / 0.76 : 1 - (f - 0.76) / 0.24); },
  /** For dashboards: a calm line, a busier line, and one that creeps up. */
  calm: (x: number) => clamp(0.5 + 0.22 * drift(x * 0.8, 1) + 0.04 * sin(x * 5.1)),
  busy: (x: number) => clamp(0.46 + 0.26 * drift(x * 1.7, 3) + 0.09 * sin(x * 4.3) * drift(x, 8)),
  creep: (x: number) => clamp(0.28 + 0.1 * drift(x * 1.2, 6) + 0.045 * sin(x * 6.3)),
} satisfies Record<string, (x: number) => number>;
export type Signal = keyof typeof signals;

/** The path of a signal in a box. `span` is how much of it is seen, `t` where it stands. */
export function plot(kind: Signal, t: number, { w = 300, h = 100, span = 10, n = 80, fill = false, upto = 1, grow = 1 } = {}) {
  const f = signals[kind], last = Math.max(1, Math.round(n * upto));
  let d = '';
  for (let i = 0; i <= last; i++) { const k = i / n, y = h - (0.5 + (f(t + k * span) - 0.5) * grow) * h; d += `${i ? 'L' : 'M'}${(k * w).toFixed(1)} ${y.toFixed(1)}`; }
  return fill ? `${d}L${((last / n) * w).toFixed(1)} ${h}L0 ${h}Z` : d;
}
export const bar = (i: number, t: number) => clamp(0.5 + 0.34 * drift(t * 0.5 + i * 1.7, i));
export const needle = (seed: number, t: number) => clamp(0.55 + 0.2 * drift(t * 0.6, seed));

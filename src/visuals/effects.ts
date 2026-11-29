/**
 * The sky's interactive effects and how each stage looks, pure: threads
 * between stars (constellations the listener or the music draws), the push of
 * a click's shockwave, the pull of a held finger, and per stage what shows.
 */

// ── Threads: constellations ─────────────────────────────────────────────

export interface Thread {
  a: number;
  b: number;
  born: number;
  /** ms it takes to fade */
  life: number;
  hue: number;
}

export const MAX_THREADS = 64;

/** A thread between two stars; one already there is renewed, the oldest go past the limit */
export function addThread(threads: readonly Thread[], t: Thread): Thread[] {
  if (t.a === t.b || t.a < 0 || t.b < 0) return [...threads];
  const same = (x: Thread) => (x.a === t.a && x.b === t.b) || (x.a === t.b && x.b === t.a);
  const kept = threads.filter((x) => !same(x));
  kept.push(t);
  return kept.length > MAX_THREADS ? kept.slice(kept.length - MAX_THREADS) : kept;
}

/** 0..1: comes up in a quarter second, fades out slowly over its life */
export function threadAlpha(t: Thread, now: number): number {
  const age = now - t.born;
  if (age < 0 || age >= t.life) return 0;
  return Math.min(1, age / 250) * (1 - age / t.life) ** 1.5;
}

export function liveThreads(threads: readonly Thread[], now: number): Thread[] {
  return threads.filter((t) => now - t.born < t.life);
}

// ── Shockwave and gravity (screen px) ────────────────────────────────────

/** How far a click's wave front pushes a point `d` px from its centre, `age` 0..1 into its life */
export function wavePush(d: number, age: number, reach: number): number {
  if (age <= 0 || age >= 1) return 0;
  const front = 12 + age * reach;
  const width = 26 + age * 30;
  return Math.exp(-(((d - front) / width) ** 2)) * (1 - age) ** 2;
}

/**
 * The pull of a held finger on a point `d` px away: the share of the way it
 * moves in (0..0.85), strongest near the finger, nothing beyond `radius`
 */
export function gravityPull(d: number, radius: number, strength: number): number {
  if (d >= radius || strength <= 0) return 0;
  const near = 1 - d / radius;
  return 0.85 * strength * near ** 1.5;
}

// ── How each stage looks ────────────────────────────────────────────────

export interface StageLook {
  /** The music draws threads between the stars its notes light */
  threads: number;
  /** Stars streak with the motion, 0..1 */
  streaks: number;
  /** The sky draws in (1 = at the centre's pull), the break before the drop */
  inhale: number;
}

const QUIET: StageLook = { threads: 0, streaks: 0, inhale: 0 };

export const STAGE_LOOKS: Readonly<Record<string, StageLook>> = {
  constellation: { threads: 1, streaks: 0, inhale: 0 },
  bloom: { threads: 0.8, streaks: 0, inhale: 0 },
  dream: { threads: 0.7, streaks: 0, inhale: 0 },
  ignite: { threads: 0.3, streaks: 0.4, inhale: 0 },
  orbit: { threads: 0.3, streaks: 0.7, inhale: 0 },
  current: { threads: 0.5, streaks: 0.85, inhale: 0 },
  undertow: { threads: 0.2, streaks: 0.3, inhale: 1 },
  nova: { threads: 0.6, streaks: 1, inhale: 0 },
  breakdown: { threads: 1, streaks: 0, inhale: 0 },
};

export function stageLook(section: string | null): StageLook {
  return (section && STAGE_LOOKS[section]) || QUIET;
}

/** The drop: the break gives way to the peak */
export function isDrop(from: string | null, to: string | null): boolean {
  return from === 'undertow' && to === 'nova';
}

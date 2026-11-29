/**
 * The tempo follows the stage. The pulse stays slow (80-88 BPM, a beat is 24
 * rows): the jazz swings on it, and the drum'n'bass runs in double time over
 * it, ~172 felt. So the music gets livelier by density and a little by tempo,
 * never by a jump. The player changes tempo live (no restart); the page eases
 * towards each stage's tempo. Pure.
 */

/** Beats per minute per section (cue name); a section not listed keeps the song's tempo */
export const SECTION_BPM: Readonly<Record<string, number>> = {
  void: 80,
  nebula: 80,
  pulse: 82,
  drift: 84,
  constellation: 86,
  bloom: 87,
  dream: 88,
  // drum'n'bass, felt at twice these
  ignite: 86,
  orbit: 86,
  current: 87,
  undertow: 87,
  nova: 87,
  breakdown: 86,
  afterglow: 82,
};

/** BPM per second, at most: a stage change takes a few bars to settle */
export const MAX_BPM_PER_SECOND = 1;

export function targetBpm(section: string | null, songBpm: number): number {
  return (section && SECTION_BPM[section]) || songBpm;
}

/** `dt` ms later: towards `target`, eased in and never faster than the limit */
export function easeBpm(current: number, target: number, dt: number): number {
  const gap = target - current;
  if (Math.abs(gap) < 0.01) return target;
  const eased = gap * Math.min(1, dt / 3000);
  const limit = (MAX_BPM_PER_SECOND * dt) / 1000;
  return current + Math.max(-limit, Math.min(limit, eased));
}

/**
 * Rows to wait, counted from the next row (the player first waits for the
 * next row, then this many more), so a note lands on a sixteenth. 0 without
 * a clock.
 */
export function rowsToSixteenth(row: number | null, linesPerBeat: number): number {
  if (row === null) return 0;
  const sixteenth = linesPerBeat / 4;
  const next = Math.ceil(row);
  return (sixteenth - (next % sixteenth)) % sixteenth;
}

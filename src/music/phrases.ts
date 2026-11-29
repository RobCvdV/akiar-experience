/**
 * What the stars play, in the harmony of the moment. Height picks the
 * register: a star near the top sings high. Pure: randomness is passed in.
 */
import { harmonyNotes } from './score';

export interface PhraseNote {
  note: number;
  /** Rows after the first note */
  delayRows: number;
  rows: number;
  velocity: number;
}

/** 0 at the bottom of the sky, 1 at the top → a register around it */
function register(height: number, span: number): [number, number] {
  const centre = 64 + Math.round(Math.max(0, Math.min(1, height)) * 26);
  return [centre - span, centre + span];
}

/** One tone of the harmony that steps out when the pointer nears a star */
export function starTone(pcs: readonly number[], height: number, random: () => number): PhraseNote {
  const [lo, hi] = register(height, 5);
  const notes = harmonyNotes(pcs, lo, hi);
  const note = notes.length ? notes[Math.floor(random() * notes.length)] : 69;
  return {
    note,
    delayRows: 0,
    rows: 8 + Math.floor(random() * 10),
    velocity: 70 + Math.floor(random() * 35),
  };
}

/** Gaps (rows) between an arpeggio's notes: swung, sometimes rushing, sometimes waiting */
const RHYTHMS = [
  [1, 1, 1, 1, 1],
  [2, 1, 1, 2, 1],
  [1, 1, 2, 2, 2],
  [2, 2, 1, 1, 1],
  [1, 2, 1, 2, 1],
];

/** A short arpeggio through the harmony from where the click was, fading fast */
export function clickArpeggio(
  pcs: readonly number[],
  height: number,
  random: () => number,
): PhraseNote[] {
  const [lo] = register(height, 6);
  const notes = harmonyNotes(pcs, lo, lo + 26);
  if (notes.length === 0) return [];
  const count = 4 + Math.floor(random() * 3);
  const gaps = RHYTHMS[Math.floor(random() * RHYTHMS.length)];
  // mostly up; now and then it turns back at the top
  const turn = random() < 0.35 ? Math.max(2, count - 2) : count;
  const out: PhraseNote[] = [];
  let i = Math.floor(random() * Math.min(2, notes.length));
  let delay = 0;
  for (let k = 0; k < count; k++) {
    out.push({
      note: notes[Math.min(i, notes.length - 1)],
      delayRows: delay,
      rows: 2,
      velocity: Math.round(118 * 0.8 ** k),
    });
    i += k < turn ? 1 + (random() < 0.25 ? 1 : 0) : -1;
    i = Math.max(0, i);
    delay += gaps[k % gaps.length];
  }
  return out;
}

/**
 * Drawing across the stars plays a line: each tone steps on from the last
 * (one scale step, now and then two) through the harmony, up while the hand
 * goes up the sky, down while it goes down, wandering on a level line; it
 * leans back toward the register of where the hand is. `rise` is the change
 * in height since the last star (-1..1); `previous` null starts a phrase.
 */
export function drawnNote(
  previous: number | null,
  pcs: readonly number[],
  height: number,
  rise: number,
  random: () => number,
): PhraseNote {
  const notes = harmonyNotes(pcs, 55, 98);
  const velocity = 100 + Math.floor(random() * 22);
  if (notes.length === 0) return { note: 69, delayRows: 0, rows: 3, velocity };
  const [lo, hi] = register(height, 7);
  const inRegister = notes.filter((n) => n >= lo && n <= hi);
  if (previous === null) {
    const pool = inRegister.length ? inRegister : notes;
    return { note: pool[Math.floor(random() * pool.length)], delayRows: 0, rows: 3, velocity };
  }
  // where the last tone sits among the harmony's notes
  let at = 0;
  for (let i = 0; i < notes.length; i++)
    if (Math.abs(notes[i] - previous) < Math.abs(notes[at] - previous)) at = i;
  let direction = rise > 0.02 ? 1 : rise < -0.02 ? -1 : random() < 0.5 ? 1 : -1;
  // drifted out of the hand's register: step back toward it
  if (notes[at] > hi) direction = -1;
  if (notes[at] < lo) direction = 1;
  const step = random() < 0.75 ? 1 : 2;
  // at the end of the range the line turns back
  let next = at + direction * step;
  if (next < 0 || next >= notes.length) next = at - direction * step;
  next = Math.max(0, Math.min(notes.length - 1, next));
  if (next === at) next = at > 0 ? at - 1 : at + 1;
  return { note: notes[next], delayRows: 0, rows: 3, velocity };
}

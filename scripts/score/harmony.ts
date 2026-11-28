/**
 * The score's harmony: D at the centre, lydian and dorian colours, maj9 / #11 /
 * sus chords, and two chromatic turns (Fmaj7#11, Cmaj7#11) that give the
 * dream its lift. Every chord carries a smooth four-voice pad voicing, a bass
 * root and the tones melodies may pick from.
 */

export interface Chord {
  name: string;
  bass: number;
  /** Four pad voices, low to high, voice-led from the chord before */
  pad: [number, number, number, number];
  /** Pitch classes that sound good over it (chord tones and tensions) */
  colours: number[];
}

const pc = (...notes: number[]) => [...new Set(notes.map((n) => ((n % 12) + 12) % 12))];

const chord = (name: string, bass: number, pad: Chord['pad'], extra: number[] = []): Chord => ({
  name,
  bass,
  pad,
  colours: pc(bass, ...pad, ...extra),
});

// D E F# G# A B C#: D lydian; the drone of the void
export const D_LYDIAN = chord('Dmaj9#11', 38, [50, 57, 64, 68], [54, 61, 59]);
export const G_LYDIAN = chord('Gmaj13#11', 43, [55, 59, 61, 66], [57, 64]);

/** Prog A — nebula, pulse */
export const PROG_A: Chord[] = [
  chord('Dmaj9', 38, [54, 57, 61, 64], [59, 68]),
  chord('Bm11', 35, [54, 57, 62, 64], [61, 59]),
  chord('Gmaj13#11', 43, [54, 59, 61, 64], [57, 62]),
  chord('A7sus9', 33, [55, 59, 62, 64], [57, 66]),
];

/** Prog C — drift: a ii–V that lands softly */
export const PROG_C: Chord[] = [
  chord('Em9', 40, [55, 59, 62, 66], [57, 64]),
  chord('A13', 45, [55, 59, 61, 66], [57, 64]),
  chord('Dmaj9', 38, [54, 57, 61, 64], [59, 68]),
  chord('Gmaj13#11', 43, [54, 59, 61, 64], [57, 62]),
];

/** Prog B — constellation, dream: eight bars with the chromatic turns */
export const PROG_B: Chord[] = [
  chord('Gmaj9', 43, [54, 57, 59, 62], [55, 61, 64]),
  chord('F#m9', 42, [52, 56, 57, 61], [54, 59]),
  chord('Em11', 40, [55, 57, 62, 66], [52, 59]),
  chord('Fmaj7#11', 41, [57, 59, 60, 64], [53, 55]),
  chord('Dmaj9', 38, [54, 57, 61, 64], [59, 68]),
  chord('Bm9', 35, [54, 57, 61, 62], [59, 64]),
  chord('Cmaj7#11', 36, [55, 59, 64, 66], [60, 62]),
  chord('A13sus(b9)', 33, [55, 58, 62, 66], [57, 64]),
];

/** The way into the dream: the last two chords of prog B, two bars each */
export const BLOOM: Chord[] = [PROG_B[6], PROG_B[6], PROG_B[7], PROG_B[7]];

export const AFTERGLOW: Chord[] = [PROG_A[0], PROG_A[0], PROG_A[1], PROG_A[2]];

/** The colours of a chord as notes between `lo` and `hi` */
export function coloursIn(c: Chord, lo: number, hi: number): number[] {
  const out: number[] = [];
  for (let n = lo; n <= hi; n++) if (c.colours.includes(n % 12)) out.push(n);
  return out;
}

// ── The DnB stages: liquid seventh chords around B minor, linked to the jazz ──

export const D_BM9 = chord('Bm9', 35, [57, 61, 62, 66], [59, 64]);
export const D_GMAJ7 = chord('Gmaj7', 43, [54, 59, 62, 67], [57, 64]);
export const D_EM9 = chord('Em9', 40, [55, 59, 62, 66], [52, 57]);
export const D_FSM7 = chord('F#m7', 42, [57, 61, 64, 66], [59]);

/** orbit, current A: i – VI – iv – v, all sevenths */
export const DNB_A: Chord[] = [D_BM9, D_GMAJ7, D_EM9, D_FSM7];
/** current B: the jazz's prog B opening, down to D */
export const DNB_B: Chord[] = [PROG_B[0], PROG_B[1], PROG_B[2], PROG_A[0]];
/** nova: the peak, through A7sus back to the minor */
export const NOVA: Chord[] = [D_BM9, D_GMAJ7, PROG_A[0], PROG_A[3]];
/** ignite: out of the dream into the minor, half time */
export const IGNITE: Chord[] = [D_BM9, D_GMAJ7, D_EM9, D_FSM7];
/** undertow: the break, hanging on iv and v before the drop */
export const UNDERTOW: Chord[] = [D_EM9, D_EM9, D_FSM7, D_FSM7];
/** breakdown: two bars a chord */
export const BREAKDOWN: Chord[] = [D_BM9, D_BM9, D_GMAJ7, D_GMAJ7, D_EM9, D_EM9, D_FSM7, D_FSM7];

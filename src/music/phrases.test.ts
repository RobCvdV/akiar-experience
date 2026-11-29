import { describe, expect, it } from 'vitest';
import { clickArpeggio, drawnNote, starTone } from './phrases';

const D_MAJ9 = [2, 6, 9, 1, 4];
const seq = (...xs: number[]) => {
  let i = 0;
  return () => xs[i++ % xs.length];
};

describe('star tones', () => {
  it('pick a tone of the harmony, higher for a higher star', () => {
    const low = starTone(D_MAJ9, 0, seq(0.5));
    const high = starTone(D_MAJ9, 1, seq(0.5));
    expect(D_MAJ9).toContain(low.note % 12);
    expect(D_MAJ9).toContain(high.note % 12);
    expect(high.note).toBeGreaterThan(low.note + 12);
  });
});

describe('click arpeggios', () => {
  it('run through the harmony, fading, a row or two apart', () => {
    for (const r of [0.1, 0.5, 0.9]) {
      const phrase = clickArpeggio(D_MAJ9, 0.5, seq(r, 0.3, 0.7));
      expect(phrase.length).toBeGreaterThanOrEqual(4);
      expect(phrase.length).toBeLessThanOrEqual(6);
      phrase.forEach((n, i) => {
        expect(D_MAJ9).toContain(n.note % 12);
        if (i > 0) {
          expect(n.velocity).toBeLessThan(phrase[i - 1].velocity);
          expect(n.delayRows - phrase[i - 1].delayRows).toBeGreaterThanOrEqual(1);
          expect(n.delayRows - phrase[i - 1].delayRows).toBeLessThanOrEqual(2);
        }
      });
    }
  });

  it('mostly climbs', () => {
    const phrase = clickArpeggio(D_MAJ9, 0.3, seq(0.9, 0.5, 0.5));
    expect(phrase[phrase.length - 1].note).toBeGreaterThan(phrase[0].note);
  });
});

describe('drawn lines', () => {
  it('start a phrase in the register of the hand, in the harmony', () => {
    const low = drawnNote(null, D_MAJ9, 0.1, 0, seq(0.5));
    const high = drawnNote(null, D_MAJ9, 0.9, 0, seq(0.5));
    expect(D_MAJ9).toContain(low.note % 12);
    expect(high.note).toBeGreaterThan(low.note);
  });

  it('step on from the last tone: up as the hand rises, down as it falls', () => {
    const up = drawnNote(74, D_MAJ9, 0.5, 0.1, seq(0.5));
    const down = drawnNote(74, D_MAJ9, 0.5, -0.1, seq(0.5));
    expect(up.note).toBeGreaterThan(74);
    expect(up.note - 74).toBeLessThanOrEqual(5);
    expect(down.note).toBeLessThan(74);
    expect(74 - down.note).toBeLessThanOrEqual(5);
    expect(D_MAJ9).toContain(up.note % 12);
  });

  it('never repeats the same tone, and leans back to the hand when it drifts away', () => {
    let note = 74;
    for (let i = 0; i < 40; i++) {
      const next = drawnNote(note, D_MAJ9, 0.5, 0.1, Math.random).note;
      expect(next).not.toBe(note);
      note = next;
    }
    // drawing up for long climbs to the register's top and turns there, never far beyond
    expect(note).toBeLessThan(64 + 13 + 7 + 5);
  });

  it('turns back at the end of the range instead of standing still', () => {
    const top = drawnNote(98, D_MAJ9, 1, 0.5, seq(0.5));
    expect(top.note).toBeLessThan(98);
    const bottom = drawnNote(55, D_MAJ9, 0, -0.5, seq(0.5));
    expect(bottom.note).toBeGreaterThan(55);
  });

  it('plays short, clear notes', () => {
    const n = drawnNote(74, D_MAJ9, 0.5, 0, seq(0.3));
    expect(n.rows).toBeLessThanOrEqual(4);
    expect(n.velocity).toBeGreaterThanOrEqual(100);
  });
});

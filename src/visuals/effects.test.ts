import { describe, expect, it } from 'vitest';
import {
  addThread,
  gravityPull,
  isDrop,
  liveThreads,
  MAX_THREADS,
  stageLook,
  type Thread,
  threadAlpha,
  wavePush,
} from './effects';

const thread = (a: number, b: number, born = 0, life = 1000): Thread => ({
  a,
  b,
  born,
  life,
  hue: 200,
});

describe('threads', () => {
  it('renew a pair instead of doubling it, either way round', () => {
    let ts = addThread([], thread(1, 2, 0));
    ts = addThread(ts, thread(2, 1, 500));
    expect(ts).toHaveLength(1);
    expect(ts[0].born).toBe(500);
  });

  it('never join a star to itself or to no star', () => {
    expect(addThread([], thread(3, 3))).toHaveLength(0);
    expect(addThread([], thread(-1, 3))).toHaveLength(0);
  });

  it('keep the newest past the limit', () => {
    let ts: Thread[] = [];
    for (let i = 0; i < MAX_THREADS + 10; i++) ts = addThread(ts, thread(i, i + 1000, i));
    expect(ts).toHaveLength(MAX_THREADS);
    expect(ts[0].a).toBe(10);
  });

  it('come up quickly, fade slowly and are gone after their life', () => {
    const t = thread(1, 2, 0, 4000);
    expect(threadAlpha(t, 100)).toBeLessThan(threadAlpha(t, 300));
    expect(threadAlpha(t, 300)).toBeGreaterThan(threadAlpha(t, 3000));
    expect(threadAlpha(t, 4000)).toBe(0);
    expect(liveThreads([t], 3999)).toHaveLength(1);
    expect(liveThreads([t], 4000)).toHaveLength(0);
  });
});

describe('shockwave and gravity', () => {
  it('push hardest at the wave front, which travels out and fades', () => {
    const front = 12 + 0.3 * 200;
    expect(wavePush(front, 0.3, 200)).toBeGreaterThan(wavePush(front + 80, 0.3, 200));
    expect(wavePush(front, 0.3, 200)).toBeGreaterThan(wavePush(12 + 0.8 * 200, 0.8, 200));
    expect(wavePush(50, 1, 200)).toBe(0);
  });

  it('pull a point in, strongest near the finger, nothing beyond reach', () => {
    expect(gravityPull(10, 200, 1)).toBeGreaterThan(gravityPull(150, 200, 1));
    expect(gravityPull(10, 200, 1)).toBeLessThanOrEqual(0.85);
    expect(gravityPull(100, 200, 1)).toBeGreaterThan(0.25);
    expect(gravityPull(250, 200, 1)).toBe(0);
    expect(gravityPull(10, 200, 0)).toBe(0);
  });
});

describe('stage looks', () => {
  it('grow from a quiet sky to threads, streaks at the peak and an inhale in the break', () => {
    expect(stageLook('void')).toEqual({ threads: 0, streaks: 0, inhale: 0 });
    expect(stageLook(null).streaks).toBe(0);
    expect(stageLook('constellation').threads).toBe(1);
    expect(stageLook('nova').streaks).toBe(1);
    expect(stageLook('undertow').inhale).toBe(1);
    expect(stageLook('breakdown').streaks).toBe(0);
  });

  it('know the drop', () => {
    expect(isDrop('undertow', 'nova')).toBe(true);
    expect(isDrop('current', 'nova')).toBe(false);
  });
});

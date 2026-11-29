import { describe, expect, it } from 'vitest';
import {
  MAX_ZOOM,
  MIN_ZOOM,
  rollAxis,
  TURN_PER_PX,
  twistAxis,
  twoFingers,
  zoomBy,
} from './gestures';
import { axisAngle, project, rotate } from './space';

describe('two fingers', () => {
  it('moving together: a pan of their midpoint, no twist, no pinch', () => {
    const g = twoFingers({ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 10, y: 20 }, { x: 110, y: 20 });
    expect(g).toEqual({ dx: 10, dy: 20, twist: 0, scale: 1 });
  });

  it('turning about each other: a twist', () => {
    const g = twoFingers({ x: -50, y: 0 }, { x: 50, y: 0 }, { x: 0, y: -50 }, { x: 0, y: 50 });
    expect(g.twist).toBeCloseTo(Math.PI / 2, 6);
    expect(g.dx).toBeCloseTo(0, 6);
    expect(g.scale).toBeCloseTo(1, 6);
  });

  it('a twist across the ±π line stays small', () => {
    const g = twoFingers({ x: 0, y: 0 }, { x: -100, y: 1 }, { x: 0, y: 0 }, { x: -100, y: -1 });
    expect(Math.abs(g.twist)).toBeLessThan(0.1);
  });

  it('spreading and pinching: the scale', () => {
    expect(
      twoFingers({ x: 0, y: 0 }, { x: 100, y: 0 }, { x: -50, y: 0 }, { x: 150, y: 0 }).scale,
    ).toBe(2);
    expect(
      twoFingers({ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 25, y: 0 }, { x: 75, y: 0 }).scale,
    ).toBe(0.5);
  });
});

describe('rolling the sky', () => {
  it('turns as far as the finger moves, no further', () => {
    expect(rollAxis(100, 0)?.angle).toBeCloseTo(100 * TURN_PER_PX, 9);
    expect(rollAxis(0, 0)).toBeNull();
  });

  it('moves a star in front the way the finger moves', () => {
    const star: [number, number, number] = [0, 0, 2];
    const before = project(star, 0, 0, 500);
    for (const [dx, dy] of [
      [40, 0],
      [-40, 0],
      [0, 40],
      [0, -40],
    ]) {
      const roll = rollAxis(dx, dy);
      if (!roll) throw new Error('no roll');
      const after = project(rotate(axisAngle(roll.axis, roll.angle), star), 0, 0, 500);
      expect(Math.sign(after.x - before.x)).toBe(Math.sign(dx));
      expect(Math.sign(after.y - before.y)).toBe(Math.sign(dy));
    }
  });

  it('a clockwise twist turns the sky clockwise on screen, about the view axis', () => {
    const right: [number, number, number] = [1, 0, 2];
    const t = twistAxis(0.3);
    const after = project(rotate(axisAngle(t.axis, t.angle), right), 0, 0, 500);
    // a star right of the centre moves down the screen when turned clockwise
    expect(after.y).toBeGreaterThan(0);
  });

  it('zooms within its limits', () => {
    expect(zoomBy(1, 1.5)).toBe(1.5);
    expect(zoomBy(1.5, 2)).toBe(MAX_ZOOM);
    expect(zoomBy(1, 0.1)).toBe(MIN_ZOOM);
  });
});

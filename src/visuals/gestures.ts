/**
 * Steering the sky by hand, pure: what a two-finger move means (pan, twist,
 * pinch) and how a drag turns the sky like a ball under the fingers. Direct:
 * the sky turns as far as the fingers move, no faster.
 */
import type { Vec3 } from './space';

export interface Point {
  x: number;
  y: number;
}

export interface TwoFingers {
  /** How far the midpoint moved (px) */
  dx: number;
  dy: number;
  /** How far the fingers turned about each other (radians, clockwise on screen positive) */
  twist: number;
  /** Their distance now over before: > 1 spreads, < 1 pinches */
  scale: number;
}

/** The step between two readings of the same two fingers */
export function twoFingers(a0: Point, b0: Point, a1: Point, b1: Point): TwoFingers {
  const mid0 = { x: (a0.x + b0.x) / 2, y: (a0.y + b0.y) / 2 };
  const mid1 = { x: (a1.x + b1.x) / 2, y: (a1.y + b1.y) / 2 };
  const angle0 = Math.atan2(b0.y - a0.y, b0.x - a0.x);
  const angle1 = Math.atan2(b1.y - a1.y, b1.x - a1.x);
  let twist = angle1 - angle0;
  if (twist > Math.PI) twist -= Math.PI * 2;
  if (twist < -Math.PI) twist += Math.PI * 2;
  const d0 = Math.hypot(b0.x - a0.x, b0.y - a0.y);
  const d1 = Math.hypot(b1.x - a1.x, b1.y - a1.y);
  return { dx: mid1.x - mid0.x, dy: mid1.y - mid0.y, twist, scale: d0 > 1 ? d1 / d0 : 1 };
}

/** Radians the sky turns per pixel dragged */
export const TURN_PER_PX = 0.0045;

/**
 * A drag of (dx, dy) screen px turns the sky like a ball under the finger:
 * about the axis at right angles to the drag, in the screen's plane. The
 * camera looks down +z with screen y down and world y up.
 */
export function rollAxis(dx: number, dy: number): { axis: Vec3; angle: number } | null {
  const length = Math.hypot(dx, dy);
  if (length < 0.01) return null;
  // dragging right turns about +y (stars in front go right), dragging down about +x
  // (they go down: world y is up, screen y down)
  return { axis: [dy / length, dx / length, 0], angle: length * TURN_PER_PX };
}

/**
 * Two fingers turned `angle` (clockwise on screen positive): the sky turns
 * with them about the view axis. A turn about +z goes counterclockwise on
 * screen (screen y runs down), so the axis is -z.
 */
export function twistAxis(angle: number): { axis: Vec3; angle: number } {
  return { axis: [0, 0, -1], angle };
}

/** The listener's own zoom, kept where the sky still reads */
export const MIN_ZOOM = 0.7;
export const MAX_ZOOM = 1.8;

export function zoomBy(zoom: number, scale: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom * scale));
}

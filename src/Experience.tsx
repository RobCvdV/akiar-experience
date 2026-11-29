import { useEffect, useRef, useState } from 'react';
import { audioOptions } from './music/audioOptions';
import { Music } from './music/Music';
import { twoFingers } from './visuals/gestures';
import { Sky } from './visuals/Sky';

/** A star sings again only after this */
const STAR_COOLDOWN_MS = 900;
/** At most one star tone this often (the notes land on sixteenths anyway) */
const TONE_GAP_MS = 120;
/** A scroll this long after the last one is a new gesture: a new axis */
const NEW_TURN_MS = 450;
/** A touch that moves less than this is a tap */
const TAP_PX = 12;
/** While drawing, a tone every this many px the hand travels */
const DRAW_STEP_PX = 40;
/** While drawing, a star this near the hand joins the line */
const DRAW_REACH_PX = 90;
/** Pressed this long without moving: a hold, the stars are pulled in */
const HOLD_MS = 380;

export function Experience() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [started, setStarted] = useState(false);
  const [hint, setHint] = useState(false);
  const [muted, setMuted] = useState(false);
  const musicRef = useRef<Music | null>(null);
  const debugRef = useRef<HTMLPreElement>(null);
  /** Set by the effect: the listener's first tap, which starts the audio */
  const enterRef = useRef<(x: number, y: number) => void>(() => {});
  const [coarse] = useState(() => window.matchMedia('(pointer: coarse)').matches);
  const [options] = useState(() =>
    audioOptions(window.location.search, window.matchMedia('(pointer: coarse)').matches),
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const music = new Music(options.latencyHint);
    musicRef.current = music;
    const sky = new Sky(canvas);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sung = new Map<number, number>();
    let lastTone = 0;
    let lastHeight = 0.5;
    /** Where the drawing hand was, and how far it went since its last tone */
    let pen = { x: 0, y: 0, travelled: 0, down: false };
    let lastTurn = 0;
    let harmony: number[] = [];
    let hovered = -1;
    let frame = 0;
    let entered = false;
    let touchedSky = false;
    const touches = new Map<number, { x: number; y: number; moved: number }>();
    /** The pointer being pressed, until it moves away or becomes a hold */
    let press: { id: number; x: number; y: number; timer: number } | null = null;
    let holding: { id: number; release: () => void; ticks: number } | null = null;

    const startHold = (id: number, x: number, y: number) => {
      sky.hold(x, y);
      const release = music.holdTone(1 - y / window.innerHeight, harmony);
      const ticks = window.setInterval(() => music.gesture('hover', performance.now()), 400);
      holding = { id, release, ticks };
    };
    const endHold = () => {
      if (!holding) return false;
      holding.release();
      window.clearInterval(holding.ticks);
      holding = null;
      sky.hold(null);
      return true;
    };
    const pressAt = (id: number, x: number, y: number) => {
      if (press) window.clearTimeout(press.timer);
      const timer = window.setTimeout(() => {
        if (press?.id === id) startHold(id, press.x, press.y);
        press = null;
      }, HOLD_MS);
      press = { id, x, y, timer };
    };
    const cancelPress = () => {
      if (press) window.clearTimeout(press.timer);
      press = null;
    };

    const resize = () =>
      sky.resize(window.innerWidth, window.innerHeight, Math.min(2, window.devicePixelRatio || 1));
    resize();

    let hintTimer = 0;
    // straight from the tap's click handler: iOS allows audio only there
    enterRef.current = (x, y) => {
      if (entered) return;
      entered = true;
      music.start().catch((e) => console.error('music', e));
      setStarted(true);
      click(x, y);
      hintTimer = window.setTimeout(() => !touchedSky && setHint(true), 6000);
    };
    const touch = () => {
      if (touchedSky) return;
      touchedSky = true;
      setHint(false);
    };

    /** A tone of the line being drawn, from the star at hand or else the hand's height */
    const sing = (height: number, now: number) => {
      lastTone = now;
      music.star(height, harmony, height - lastHeight, now);
      lastHeight = height;
    };

    /** One finger or the held left button draws: a tone every stretch of the way */
    const draw = (x: number, y: number) => {
      const now = performance.now();
      if (!pen.down) pen = { x, y, travelled: DRAW_STEP_PX, down: true };
      pen.travelled += Math.hypot(x - pen.x, y - pen.y);
      pen.x = x;
      pen.y = y;
      if (pen.travelled < DRAW_STEP_PX || now - lastTone < TONE_GAP_MS) return;
      pen.travelled = 0;
      const star = sky.starAt(x, y, DRAW_REACH_PX);
      if (star >= 0) {
        sky.light(star, 1);
        sky.touchStar(star);
        sung.set(star, now);
        sing(sky.heightOf(star), now);
      } else {
        sing(1 - y / window.innerHeight, now);
      }
      music.gesture('hover', now);
    };

    const near = (x: number, y: number) => {
      const now = performance.now();
      music.gesture('move', now);
      const star = sky.starAt(x, y);
      if (star < 0) {
        hovered = -1;
        return;
      }
      sky.light(star, star === hovered ? 0.5 : 0.75);
      if (star !== hovered) {
        music.gesture('hover', now);
        sky.touchStar(star);
      }
      if (entered) touch();
      hovered = star;
      // hovering sings a star it passes; while drawing, `draw` sings instead
      const last = sung.get(star) ?? Number.NEGATIVE_INFINITY;
      if (!pen.down && now - last > STAR_COOLDOWN_MS && now - lastTone > TONE_GAP_MS) {
        sung.set(star, now);
        sky.light(star, 1);
        // the line goes up or down with the hand, from the star sung before
        sing(sky.heightOf(star), now);
      }
    };

    const click = (x: number, y: number) => {
      music.gesture('click', performance.now());
      sky.burst(x, y, harmony);
      music.arpeggio(1 - y / window.innerHeight, harmony);
    };

    const turn = (amount: number) => {
      const now = performance.now();
      sky.turn(amount, now - lastTurn > NEW_TURN_MS);
      lastTurn = now;
      music.gesture('scroll', now, Math.min(3, Math.abs(amount) / 60));
    };

    /** Two or more fingers down: they steer the sky, and none of them taps */
    let steering = false;
    /** The right mouse button held: it rolls the sky */
    let rolling: { id: number; x: number; y: number } | null = null;

    const steer = (strength: number) => music.gesture('scroll', performance.now(), strength);

    const onPointerMove = (e: PointerEvent) => {
      if (holding?.id === e.pointerId) {
        // the held finger drags its pull through the sky
        sky.hold(e.clientX, e.clientY);
        near(e.clientX, e.clientY);
        return;
      }
      if (rolling?.id === e.pointerId) {
        sky.roll(e.clientX - rolling.x, e.clientY - rolling.y);
        steer(Math.hypot(e.clientX - rolling.x, e.clientY - rolling.y) / 20);
        rolling = { id: e.pointerId, x: e.clientX, y: e.clientY };
        return;
      }
      if (
        press?.id === e.pointerId &&
        Math.hypot(e.clientX - press.x, e.clientY - press.y) > TAP_PX
      )
        cancelPress();
      const t = e.pointerType === 'touch' ? touches.get(e.pointerId) : undefined;
      if (t) {
        const before = { x: t.x, y: t.y };
        t.moved += Math.hypot(e.clientX - t.x, e.clientY - t.y);
        t.x = e.clientX;
        t.y = e.clientY;
        if (steering) {
          // two fingers: roll with their midpoint, turn with their twist, zoom with their spread
          const other = [...touches.entries()].find(([id]) => id !== e.pointerId)?.[1];
          if (other) {
            const g = twoFingers(before, other, { x: t.x, y: t.y }, other);
            sky.roll(g.dx, g.dy);
            sky.twist(g.twist);
            sky.pinch(g.scale);
            steer(
              Math.hypot(g.dx, g.dy) / 20 + Math.abs(g.twist) * 10 + Math.abs(g.scale - 1) * 20,
            );
          }
          return;
        }
      }
      // one finger or the mouse only draws: it lights stars and threads them
      near(e.clientX, e.clientY);
      const pressing = e.pointerType === 'touch' ? touches.size === 1 : (e.buttons & 1) === 1;
      if (pressing && entered && !holding) draw(e.clientX, e.clientY);
      else pen.down = false;
    };
    const onPointerDown = (e: PointerEvent) => {
      touch();
      if (e.pointerType === 'touch') {
        touches.set(e.pointerId, { x: e.clientX, y: e.clientY, moved: 0 });
        if (touches.size >= 2) {
          // a second finger: steering, not drawing; the first finger's press or hold ends
          steering = true;
          cancelPress();
          endHold();
          return;
        }
        near(e.clientX, e.clientY);
        pressAt(e.pointerId, e.clientX, e.clientY);
        return;
      }
      if (e.button === 2) {
        rolling = { id: e.pointerId, x: e.clientX, y: e.clientY };
        return;
      }
      if (e.button === 0) {
        click(e.clientX, e.clientY);
        pressAt(e.pointerId, e.clientX, e.clientY);
      }
    };
    const onPointerUp = (e: PointerEvent) => {
      pen.down = false;
      if (rolling?.id === e.pointerId) {
        rolling = null;
        sky.letGo();
        return;
      }
      const t = touches.get(e.pointerId);
      touches.delete(e.pointerId);
      if (press?.id === e.pointerId) cancelPress();
      // a hold ends with its release; only a short touch is a tap
      if (holding?.id === e.pointerId) {
        endHold();
        return;
      }
      if (steering) {
        // the gesture ends when the last finger lifts; no tap comes of it
        if (touches.size === 0) steering = false;
        if (touches.size < 2) sky.letGo();
        return;
      }
      if (t && t.moved <= TAP_PX) click(e.clientX, e.clientY);
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      // a trackpad pinch arrives as a wheel with ctrl; a scroll turns the sky, gently
      if (e.ctrlKey) {
        sky.pinch(Math.exp(-e.deltaY * 0.01));
        steer(Math.abs(e.deltaY) / 20);
        return;
      }
      turn(Math.hypot(e.deltaX, e.deltaY) * (e.deltaMode === 1 ? 30 : 1) * 0.5);
    };
    const onKey = (e: KeyboardEvent) => {
      if (!entered) return; // the entry button takes enter and space itself
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        click(
          window.innerWidth * (0.2 + Math.random() * 0.6),
          window.innerHeight * (0.2 + Math.random() * 0.6),
        );
      } else if (e.key.startsWith('Arrow')) {
        e.preventDefault();
        turn(120);
      }
    };

    // stars answer the pointer even under the entry cue (silently, until the tap)
    window.addEventListener('pointermove', onPointerMove);
    const noMenu = (e: Event) => e.preventDefault();
    window.addEventListener('contextmenu', noMenu);
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', resize);

    // ?debug: what the device makes of it, twice a second
    let frames = 0;
    let readoutAt = 0;
    const readout = (now: number, energy: number, section: string | null) => {
      frames++;
      const el = debugRef.current;
      if (!el || now - readoutAt < 500) return;
      const a = music.audio;
      const fps = Math.round((frames * 1000) / (now - readoutAt));
      el.textContent = [
        `audio ${a.state} ${a.sampleRate} Hz, hint ${options.latencyHint}`,
        `buffer ${(a.baseLatency * 1000).toFixed(1)} ms, output ${(a.outputLatency * 1000).toFixed(1)} ms`,
        `${fps} fps, ${section ?? '-'} ${energy.toFixed(2)}, ${music.snapshot().bpm.toFixed(1)} bpm`,
        ...(music.failure ? [`failed: ${music.failure}`] : []),
      ].join('\n');
      frames = 0;
      readoutAt = now;
    };

    const loop = (now: number) => {
      const heard = music.tick(now);
      harmony = heard.harmony;
      sky.draw({ ...heard, now, reducedMotion: reduced.matches });
      if (options.debug) readout(now, heard.energy, heard.section);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    if (import.meta.env.DEV || options.debug) Object.assign(window, { __music: music, __sky: sky });

    return () => {
      cancelAnimationFrame(frame);
      cancelPress();
      endHold();
      window.clearTimeout(hintTimer);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('contextmenu', noMenu);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', resize);
      music.dispose();
    };
  }, [options]);

  const toggleMute = () => {
    const music = musicRef.current;
    if (!music) return;
    music.setMuted(!music.isMuted);
    setMuted(music.isMuted);
  };

  return (
    <main className="experience">
      <canvas
        ref={canvasRef}
        className="sky"
        aria-label="Een sterrenhemel die op je reageert met muziek"
      />
      {options.debug && <pre ref={debugRef} className="debug" />}
      {!started && (
        <button
          type="button"
          className="enter"
          // biome-ignore lint/a11y/noAutofocus: the page's only control before it starts
          autoFocus
          onClick={(e) => {
            const keyboard = e.detail === 0;
            enterRef.current(
              keyboard ? window.innerWidth / 2 : e.clientX,
              keyboard ? window.innerHeight / 2 : e.clientY,
            );
          }}
        >
          <span className="ring" aria-hidden="true" />
          <span className="label">{coarse ? 'tik' : 'klik'} om te luisteren</span>
        </button>
      )}
      <p className={`hint ${hint ? 'show' : ''}`} aria-hidden={!hint}>
        raak de sterren aan
      </p>
      {started && (
        <button
          type="button"
          className="mute"
          onClick={toggleMute}
          aria-label={muted ? 'Geluid aan' : 'Geluid uit'}
        >
          {muted ? '○' : '◉'}
        </button>
      )}
    </main>
  );
}

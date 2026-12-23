"use client";

// The little hand by the contact form, drawn in the same equal squares as the B.
// It waves when you arrive, turns into three dots while you type, a row of
// squares on the move while the message sends, and a check once it's in.
// Every square is on a spring, so one shape rearranges into the next.
// Stops offscreen and in hidden tabs; reduced motion gets a still per state.

import { useEffect, useRef } from "react";
import { sparkColors } from "@/lib/mark";

export type HandState = "idle" | "typing" | "thinking" | "done";

const GRID = 18;
const SETTLE = 0.6; // seconds a change of shape takes
const INK = "#141516";
const hand = [
  "       XX     ",
  "    XX XX XX  ",
  "    XX XX XX  ",
  "    XX XX XX X",
  "    XX XX XXXX",
  "    XX XX XXXX",
  "XX  XXXXXXXXXX",
  "XXX XXXXXXXXXX",
  " XXXXXXXXXXXX ",
  "  XXXXXXXXXXX ",
  "   XXXXXXXXX  ",
  "    XXXXXXX   ",
  "    ooooooo   ",
  "    ooooooo   ",
];
const check = [
  "          XX",
  "         XXX",
  "        XXX ",
  "XX     XXX  ",
  "XXX   XXX   ",
  " XXX XXX    ",
  "  XXXXX     ",
  "   XXX      ",
];

type Cell = [x: number, y: number, color: boolean];

// tip: how far the top of the hand leans. Fingers move together, the palm half as
// far and the cuff not at all, so no gap ever opens inside it.
const read = (rows: string[], dx: number, dy: number, tip = 0, all = false): Cell[] =>
  rows.flatMap((row, y) =>
    row.split("").flatMap((ch, x): Cell[] =>
      ch === " " ? [] : [[x + dx + (y < 6 ? tip : y < 10 ? tip / 2 : 0), y + dy, all || ch === "o"]],
    ),
  );

const shape = (state: HandState, t: number): Cell[] => {
  if (state === "done") return read(check, 3, 5, 0, true);
  if (state === "typing") {
    return [2, 7, 12].flatMap((x, i) => {
      const y = 8 - Math.max(0, Math.round(3 * Math.sin(t * 7 - i * 0.9)));
      return Array.from({ length: 9 }, (_, n): Cell => [x + (n % 3), y + Math.floor(n / 3), false]);
    });
  }
  if (state === "thinking") {
    // Six blocks of four, one lit at a time.
    const lit = Math.floor(t * 9) % 6;
    return Array.from({ length: 24 }, (_, n): Cell => {
      const block = n >> 2;
      return [block * 3 + (n & 1), 8 + ((n >> 1) & 1), block === lit];
    });
  }
  // Three waves, then a rest.
  const c = (t - SETTLE) % 4.6;
  const tip = c > 0 && c < 1.9 ? 2 * Math.round(Math.sin((c / 1.9) * Math.PI * 6)) : 0;
  return read(hand, 2, 2, tip);
};

export default function PixelHand({ state, className }: { state: HandState; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const now = useRef<HandState>(state);
  const change = useRef<() => void>(() => undefined);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const accent = sparkColors[0] ?? "#D3262F";
    const most = read(hand, 0, 0).length;
    // x, y, size, and their speeds.
    const squares = Array.from({ length: most }, () => ({ x: GRID / 2, y: GRID / 2, s: 0, vx: 0, vy: 0, vs: 0, color: INK }));
    let since = performance.now();
    let last = since;
    let raf = 0;
    let onScreen = false;

    const paint = (t: number, dt: number) => {
      const cells = shape(now.current, t);
      const u = canvas.width / GRID;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      squares.forEach((q, i) => {
        const to = cells[i];
        const [x, y] = to ?? [q.x, q.y];
        const s = to ? 1 : 0;
        if (to) q.color = to[2] ? accent : INK;
        // Once a shape has come together it moves in whole squares, so it never tears.
        if (!dt || t > SETTLE) {
          q.vx = q.vy = q.vs = 0;
          q.x = x;
          q.y = y;
          q.s = s;
        } else {
          // Critically damped: it arrives without wobbling.
          const k = 420 + (i % 7) * 60;
          const c = 2 * Math.sqrt(k);
          q.vx += (k * (x - q.x) - c * q.vx) * dt;
          q.vy += (k * (y - q.y) - c * q.vy) * dt;
          q.vs += (k * (s - q.s) - c * q.vs) * dt;
          q.x += q.vx * dt;
          q.y += q.vy * dt;
          q.s += q.vs * dt;
        }
        if (q.s < 0.04) return;
        const l = Math.round((q.x + (1 - q.s) / 2) * u);
        const top = Math.round((q.y + (1 - q.s) / 2) * u);
        ctx.fillStyle = q.color;
        ctx.fillRect(l, top, Math.round((q.x + (1 + q.s) / 2) * u) - l, Math.round((q.y + (1 + q.s) / 2) * u) - top);
      });
    };
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.02, (t - last) / 1000);
      last = t;
      if (dt > 0) paint((t - since) / 1000, dt);
    };
    const run = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      if (motion.matches) return paint(3, 0);
      if (!onScreen || document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    change.current = () => {
      since = performance.now();
      if (motion.matches) paint(3, 0);
    };
    const ro = new ResizeObserver(() => {
      // Whole device pixels per square, so every edge is sharp.
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = canvas.height = Math.max(1, Math.floor((canvas.clientWidth * dpr) / GRID)) * GRID;
      if (motion.matches) paint(3, 0);
    });
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !onScreen) since = performance.now();
      onScreen = e.isIntersecting;
      run();
    });
    ro.observe(canvas);
    io.observe(canvas);
    motion.addEventListener("change", run);
    document.addEventListener("visibilitychange", run);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      motion.removeEventListener("change", run);
      document.removeEventListener("visibilitychange", run);
    };
  }, []);

  useEffect(() => {
    now.current = state;
    change.current();
  }, [state]);

  return <canvas ref={ref} aria-hidden data-hand={state} className={`block [image-rendering:pixelated] ${className ?? ""}`} />;
}

"use client";

// The little hand by the contact form, drawn in the same equal squares as the B.
// It waves when you arrive, swinging in an arc from the wrist with little motion
// lines beside it, turns into three dots while you type, a row of squares on the
// move while the message sends, and a check once it's in.
// Every square is on a spring, so one shape rearranges into the next.
// Stops offscreen and in hidden tabs; reduced motion gets a still per state.

import { useEffect, useRef } from "react";
import { sparkColors } from "@/lib/mark";

export type HandState = "idle" | "typing" | "thinking" | "done";

const GRID = 32;
const SETTLE = 0.6; // seconds a change of shape takes
const INK = "#141516";

// The hand is a palm, four fingers and a thumb around a wrist that stays put. Each
// pose turns it by an angle and keeps the squares whose centers fall inside, so it
// swings like a hand and still sits on the grid.
const WRIST = [18.5, 29] as const;
const PALM = { up: 6, rx: 5.6, ry: 5.9 };
// Where each finger starts, the way it points (degrees), its length and half width.
const fingers = [
  [-4.1, 8, -20, 8.6, 1.4],
  [-1.5, 9, -7, 10.6, 1.4],
  [1.3, 9, 5, 10.6, 1.4],
  [4, 8, 17, 9, 1.4],
  [3.5, 4, 50, 9, 1.55],
];
const LEFT = -34;
const SWING = 30;
const STEP = 3;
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
const rad = (deg: number) => (deg * Math.PI) / 180;

type Cell = [x: number, y: number, color: boolean];

// A shape drawn at twice its size, so it holds its own next to the hand.
const double = (rows: string[], dx: number, dy: number): Cell[] =>
  rows.flatMap((row, y) =>
    row.split("").flatMap((ch, x): Cell[] =>
      ch === " " ? [] : [0, 1, 2, 3].map((n): Cell => [x * 2 + (n & 1) + dx, y * 2 + (n >> 1) + dy, true]),
    ),
  );

// One square wide, centered on the wrist, with the stair corners taken out.
const arc = (radius: number, from: number, to: number): Cell[] => {
  const path: Cell[] = [];
  for (let a = from; a <= to; a += 0.5) {
    const x = Math.floor(WRIST[0] + radius * Math.sin(rad(a)));
    const y = Math.floor(WRIST[1] - radius * Math.cos(rad(a)));
    const end = path[path.length - 1];
    if (!end || end[0] !== x || end[1] !== y) path.push([x, y, true]);
  }
  const line: Cell[] = [];
  path.forEach((c, i) => {
    const before = line[line.length - 1];
    const after = path[i + 1];
    // A corner: the squares either side of it already touch at theirs.
    if (before && after && Math.abs(before[0] - after[0]) === 1 && Math.abs(before[1] - after[1]) === 1) return;
    line.push(c);
  });
  return line;
};
// Motion lines on the side the hand has just left.
const lines = {
  right: [...arc(21.5, 5, 26), ...arc(24.5, 8, 25)],
  left: [...arc(21.5, -54, -34), ...arc(24.5, -49, -36)],
};

const poses = new Map<number, Cell[]>();
const pose = (deg: number): Cell[] => {
  const made = poses.get(deg);
  if (made) return made;
  const cos = Math.cos(rad(deg));
  const sin = Math.sin(rad(deg));
  const cells: Cell[] = [];
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      const px = x + 0.5 - WRIST[0];
      const py = WRIST[1] - y - 0.5;
      // The square's center, as the upright hand sees it.
      const u = px * cos - py * sin;
      const v = px * sin + py * cos;
      const inPalm = (u / PALM.rx) ** 2 + ((v - PALM.up) / PALM.ry) ** 2 < 1;
      const inFinger = fingers.some(([bx, by, way, length, half]) => {
        const dx = Math.sin(rad(way));
        const dy = Math.cos(rad(way));
        const along = Math.max(0, Math.min(length, (u - bx) * dx + (v - by) * dy));
        return Math.hypot(u - bx - along * dx, v - by - along * dy) < half;
      });
      if (inPalm || inFinger) cells.push([x, y, false]);
    }
  }
  const all = [...cells, ...(deg < LEFT + SWING / 2 ? lines.right : lines.left)];
  poses.set(deg, all);
  return all;
};

const shape = (state: HandState, t: number): Cell[] => {
  if (state === "done") return double(check, 4, 8);
  if (state === "typing") {
    return [3, 13, 23].flatMap((x, i) => {
      const y = 15 - Math.max(0, Math.round(6 * Math.sin(t * 7 - i * 0.9)));
      return Array.from({ length: 36 }, (_, n): Cell => [x + (n % 6), y + Math.floor(n / 6), false]);
    });
  }
  if (state === "thinking") {
    // Six blocks, one lit at a time.
    const lit = Math.floor(t * 9) % 6;
    return Array.from({ length: 96 }, (_, n): Cell => {
      const block = n >> 4;
      return [block * 5 + 1 + (n & 3), 14 + ((n >> 2) & 3), block === lit];
    });
  }
  // Three waves from the wrist, then a rest.
  const c = (t - SETTLE) % 4.4;
  const swing = c > 0 && c < 2.1 ? (1 - Math.cos((c / 2.1) * Math.PI * 6)) / 2 : 0;
  return pose(LEFT + STEP * Math.round((SWING * swing) / STEP));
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
    const most = 420; // more squares than any pose needs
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

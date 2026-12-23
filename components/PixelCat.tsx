"use client";

// The little cat by the contact form, drawn in equal squares like the B. It meows
// when you arrive and every few seconds after, watches the page while you type,
// looks about while the message sends, and squints, pleased, once it's in.
// Stops offscreen and in hidden tabs; reduced motion gets a still per state.

import { useEffect, useRef } from "react";
import { sparkColors } from "@/lib/mark";

export type CatState = "idle" | "typing" | "thinking" | "done";

const GRID = 32;
const FRAME = 70; // ms
const colors: Record<string, string> = { X: "#141516", w: "#F7F7F5", r: sparkColors[0] ?? "#D3262F" };

const head = [
  "  X            X  ",
  " XXX          XXX ",
  " XrXX        XXrX ",
  " XrrXX      XXrrX ",
  " XXXXXXXXXXXXXXXX ",
  "XXXXXXXXXXXXXXXXXX",
  "XXXXXXXXXXXXXXXXXX",
  "XXXXXXXXXXXXXXXXXX",
  "XXXXXXXXXXXXXXXXXX",
  "XXXXXXXXXXXXXXXXXX",
  "XXXXXXXXXXXXXXXXXX",
  "XXXXXXXXrrXXXXXXXX",
  "XXXXXXXXXXXXXXXXXX",
  "XXXXXXXXXXXXXXXXXX",
  " XXXXXXXXXXXXXXXX ",
  "  XXXXXXXXXXXXXX  ",
];
const body = [
  "    XXXXXXXX     ",
  "    XXXXXXXX     ",
  "   XXXXXXXXXX    ",
  "   XXXXXXXXXXX   ",
  "   XXXXXXXXXXXX  ",
  "  XXXXXXXXXXXXXX ",
  "  XXXXXXXXXXXXXXX",
  "  XXXXXXXXXXXXXXX",
  "  XXXXXXXXXXXXXXX",
  "  XXXXXXXXXXXXXXX",
  "  XXXXXXXXXXXXXXX",
  " XXXXXXXXXXXXXXX ",
];
const tails = [
  ["   XX", "   XX", "   XX", "  XX ", "  XX ", " XXX ", "XXX  ", "XX   "],
  ["XX   ", "XXX  ", " XXX ", "  XX ", "  XX ", " XXX ", "XXX  ", "XX   "],
];
const eyes = {
  open: [" ww ", "wwww", "wwww", "wwww", " ww "],
  shut: ["    ", "    ", "wwww", "    ", "    "],
  happy: ["    ", " ww ", "w  w", "    ", "    "],
};
const mouths = [[], ["    ", " rr "], ["    ", "wrrw", "rrrr", " rr "]];
const check = ["       r", "      rr", "r    rr ", "rr  rr  ", " rrrr   ", "  rr    "];
// The sound, a ring at a time.
const rings = [
  ["r ", " r", " r", "r "],
  ["r ", " r", " r", " r", " r", " r", "r "],
  ["r ", " r", " r", " r", " r", " r", " r", " r", " r", " r", "r "],
];

type Look = "ahead" | "left" | "right" | "down";
type Pose = {
  eye: keyof typeof eyes;
  look: Look;
  mouth: number;
  up: number;
  tail: number;
  paw: number;
  rings: number;
  dots: number[];
  lit: number;
  check: boolean;
};
const rest: Pose = { eye: "open", look: "ahead", mouth: 0, up: 0, tail: 0, paw: 0, rings: 0, dots: [], lit: -1, check: false };

const pose = (state: CatState, t: number, still: boolean): Pose => {
  const tail = Math.floor(t / 0.55) % 2;
  if (state === "done") return { ...rest, eye: "happy", mouth: 1, tail: still ? 0 : tail, check: true };
  if (state === "typing") {
    const beat = Math.floor(t / 0.16);
    return { ...rest, look: "down", tail, paw: still ? 0 : 1 + (beat % 2), dots: [0, 1, 2].map((i) => (!still && beat % 4 === i ? 1 : 0)) };
  }
  if (state === "thinking") {
    const beat = Math.floor(t / 0.22);
    return { ...rest, look: still ? "ahead" : Math.floor(beat / 3) % 2 ? "right" : "left", tail: beat % 2, dots: [0, 0, 0], lit: beat % 3 };
  }
  if (still) return { ...rest, mouth: 2, rings: 3 };
  // Two meows, the second one short, a blink after each, then a rest.
  const c = t % 6;
  const meow = (from: number, long: number): Partial<Pose> | null => {
    const m = c - from;
    if (m < 0 || m > long + 0.3) return null;
    if (m > long) return { mouth: 1, rings: 0 };
    return { mouth: m < 0.1 ? 1 : 2, up: 1, rings: Math.min(3, 1 + Math.floor(m / 0.12)) };
  };
  const blink = (c > 1.75 && c < 1.9) || (c > 4.2 && c < 4.35);
  return { ...rest, tail, ...(blink ? { eye: "shut" as const } : {}), ...(meow(0.45, 0.8) ?? meow(2.5, 0.4) ?? {}) };
};

const draw = (p: Pose): string[][] => {
  const grid = Array.from({ length: GRID }, () => Array<string>(GRID).fill(" "));
  const put = (rows: string[], x0: number, y0: number) =>
    rows.forEach((row, y) =>
      row.split("").forEach((ch, x) => {
        if (ch !== " ") grid[y0 + y][x0 + x] = ch;
      }),
    );
  put(body, 3, 19);
  put(tails[p.tail], 20, 22);
  // Toes, one paw up at a time while typing.
  put(["w  w"], 6, 29 - (p.paw === 1 ? 2 : 0));
  put(["w  w"], 11, 29 - (p.paw === 2 ? 2 : 0));
  const y = 4 - p.up;
  put(head, 2, y);
  put(eyes[p.eye], 4, y + 7);
  put(eyes[p.eye], 14, y + 7);
  if (p.eye === "open") {
    const [a, b, down] = { ahead: [2, 1, 0], left: [1, 1, 0], right: [2, 2, 0], down: [2, 1, 1] }[p.look];
    put(["X", "X"], 4 + a, y + 9 + down);
    put(["X", "X"], 14 + b, y + 9 + down);
  }
  put(mouths[p.mouth], 9, y + 12);
  if (p.rings > 0) put(rings[0], 22, 14);
  if (p.rings > 1) put(rings[1], 25, 12);
  if (p.rings > 2) put(rings[2], 28, 10);
  p.dots.forEach((lift, i) => put(i === p.lit ? ["rr", "rr"] : ["XX", "XX"], 22 + i * 3, 14 - lift));
  if (p.check) put(check, 22, 10);
  return grid;
};

export default function PixelCat({ state, className }: { state: CatState; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const now = useRef<CatState>(state);
  const change = useRef<() => void>(() => undefined);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let since = performance.now();
    let timer = 0;
    let onScreen = false;
    let shown = "";

    const paint = () => {
      const p = pose(now.current, (performance.now() - since) / 1000, motion.matches);
      const key = `${canvas.width}${JSON.stringify(p)}`;
      if (key === shown) return;
      shown = key;
      const u = canvas.width / GRID;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      draw(p).forEach((row, y) =>
        row.forEach((ch, x) => {
          if (ch === " ") return;
          ctx.fillStyle = colors[ch];
          ctx.fillRect(x * u, y * u, u, u);
        }),
      );
    };
    const run = () => {
      window.clearInterval(timer);
      paint();
      if (!motion.matches && onScreen && !document.hidden) timer = window.setInterval(paint, FRAME);
    };
    change.current = () => {
      since = performance.now();
      paint();
    };
    const ro = new ResizeObserver(() => {
      // Whole device pixels per square, so every edge is sharp.
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = canvas.height = Math.max(1, Math.floor((canvas.clientWidth * dpr) / GRID)) * GRID;
      shown = "";
      paint();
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
      window.clearInterval(timer);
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

  return <canvas ref={ref} aria-hidden data-cat={state} className={`block [image-rendering:pixelated] ${className ?? ""}`} />;
}

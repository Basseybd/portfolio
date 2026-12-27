"use client";

// The intro, first visit of a session only: his B put together out of loose
// squares in his photos' colors, on the same grid the page then opens through.
// The squares fly in, settle to rice, hold for a beat, and the whole sheet
// comes apart from the letter outward to show the doors.
// A tap, any key or the button skips to the opening. Landing decides whether it
// plays at all; reduced motion never sees it.

import { useCallback, useEffect, useRef, useState } from "react";
import { photos } from "@/lib/content";
import { MARK_H, MARK_W, letter, loose, spark, sparkColors } from "@/lib/mark";

// Short on purpose: the doors wait behind it, so it's on its way out in about a second.
const FLY = 600; // one square's flight
const SPREAD = 380; // from the first square leaving to the last
const HOLD = 180;
const OPEN = 640;
const BUILT = FLY + SPREAD + HOLD;

const GROUND: RGB = [23, 24, 26];
const RICE: RGB = [236, 237, 235];

type RGB = [number, number, number];
const rgb = (hex: string): RGB => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const css = (c: RGB) => `rgb(${c[0]},${c[1]},${c[2]})`;
const mix = (a: RGB, b: RGB, k: number): RGB => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * k)) as RGB;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const out = (k: number) => 1 - Math.pow(1 - k, 3);
const inOut = (k: number) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
const noise = (a: number, b: number) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export default function PixelIntro({ onExit, onComplete }: { onExit: () => void; onComplete: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const skip = useRef<() => void>(() => undefined);
  const [opening, setOpening] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const held = useRef(false);
  const calls = useRef({ onExit, onComplete });
  calls.current = { onExit, onComplete };

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) {
      calls.current.onExit();
      calls.current.onComplete();
      return;
    }
    const colors = photos.map((p) => rgb(p.accent));
    const tip = rgb(sparkColors[0] ?? "#D3262F");
    const squares = [...letter, loose, spark].map(([x, y], i, all) => ({
      x,
      y,
      from: [noise(i, 1), noise(i, 2)] as const,
      color: colors[Math.floor(noise(i, 3) * colors.length)],
      end: i === all.length - 1 ? tip : RICE,
      // Bottom rows first, so the letter is built like something stacked; the loose ones land last.
      wait: i >= all.length - 2 ? 1 : (1 - y / MARK_H) * 0.7 + noise(i, 4) * 0.25,
    }));

    let W = 0;
    let H = 0;
    let u = 0; // one square
    let ox = 0; // the letter's top left corner
    let oy = 0;
    const measure = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.width = Math.round(canvas.clientWidth * dpr);
      H = canvas.height = Math.round(canvas.clientHeight * dpr);
      u = Math.max(4, Math.floor(Math.min((W * 0.46) / MARK_W, (H * 0.36) / MARK_H)));
      ox = Math.round((W - MARK_W * u) / 2);
      oy = Math.round((H - MARK_H * u) / 2);
    };
    measure();

    const drawBuild = (t: number) => {
      ctx.fillStyle = css(GROUND);
      ctx.fillRect(0, 0, W, H);
      for (const s of squares) {
        const k = clamp((t - s.wait * SPREAD) / FLY);
        if (k <= 0) continue;
        const e = out(k);
        const size = Math.round(u * (0.3 + 0.7 * clamp(k * 1.6)));
        const x = s.from[0] * W * (1 - e) + (ox + s.x * u) * e + (u - size) / 2;
        const y = s.from[1] * H * (1 - e) + (oy + s.y * u) * e + (u - size) / 2;
        ctx.globalAlpha = clamp(k * 5);
        ctx.fillStyle = css(mix(s.color, s.end, clamp((k - 0.55) / 0.45)));
        ctx.fillRect(Math.round(x), Math.round(y), size, size);
      }
      ctx.globalAlpha = 1;
    };

    // The sheet opens on the letter's own grid.
    const lit = new Map(squares.map((s) => [`${s.x},${s.y}`, css(s.end)]));
    const drawOpen = (k: number) => {
      ctx.clearRect(0, 0, W, H);
      const c0 = -Math.ceil(ox / u);
      const c1 = Math.ceil((W - ox) / u);
      const r0 = -Math.ceil(oy / u);
      const r1 = Math.ceil((H - oy) / u);
      const far = Math.hypot(W / 2, H / 2);
      const reach = inOut(k) * 1.3;
      for (let r = r0; r < r1; r++) {
        for (let c = c0; c < c1; c++) {
          const x = ox + c * u;
          const y = oy + r * u;
          const d = Math.hypot(x + u / 2 - W / 2, y + u / 2 - H / 2) / far;
          const s = clamp((reach - d * 0.72 - noise(c, r) * 0.28) / 0.3);
          if (s >= 1) continue;
          // Nearly full counts as full, so no thin outlines show.
          const size = s < 0.2 ? u : Math.round(u * (1 - s));
          ctx.fillStyle = lit.get(`${c},${r}`) ?? css(GROUND);
          ctx.fillRect(Math.round(x + (u - size) / 2), Math.round(y + (u - size) / 2), size, size);
        }
      }
    };

    let raf = 0;
    let clock = 0;
    let last = performance.now();
    let open = false;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      calls.current.onComplete();
    };
    const tick = (now: number) => {
      clock += Math.min(50, now - last);
      last = now;
      if (clock < BUILT) drawBuild(clock);
      else {
        if (!open) {
          open = true;
          held.current = document.activeElement === button.current;
          setOpening(true);
          calls.current.onExit();
        }
        const k = clamp((clock - BUILT) / OPEN);
        drawOpen(k);
        if (k >= 1) return finish();
      }
      raf = requestAnimationFrame(tick);
    };
    skip.current = () => {
      clock = Math.max(clock, BUILT);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Tab") skip.current();
    };
    drawBuild(0);
    raf = requestAnimationFrame(tick);
    window.addEventListener("resize", measure);
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", measure);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  // The button leaves with the intro. Whoever was on it by keyboard goes to the first door.
  useEffect(() => {
    if (opening && held.current) document.querySelector<HTMLElement>("[data-doors] a")?.focus();
  }, [opening]);

  const onSkip = useCallback(() => skip.current(), []);

  return (
    <div
      className="fixed inset-0 z-[100]"
      style={{ background: opening ? "transparent" : "#17181A", pointerEvents: opening ? "none" : undefined }}
      onPointerDown={onSkip}
    >
      <canvas ref={canvasRef} aria-hidden className="absolute inset-0 h-full w-full" />
      {opening ? null : (
        <button
          ref={button}
          type="button"
          onClick={onSkip}
          className="absolute bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 min-h-11 px-3 text-[0.95rem] text-silver transition-colors duration-200 hover:text-rice"
        >
          Skip intro
        </button>
      )}
    </div>
  );
}

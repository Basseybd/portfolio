"use client";

import { useEffect, useRef } from "react";
import type { WorkPicture } from "@/lib/content";

// The pixel panel beside Selected work: one small picture per project, drawn in
// the same square dots as the Work door. Each picture is painted on a tiny
// canvas, one canvas pixel per dot, and every dot eases toward the brightness it
// finds there. A dot keeps its size and speed when the picture changes, so an
// interrupted change carries on instead of starting over.
// Stops offscreen and in hidden tabs. Reduced motion gets one still per project.

type Ctx = CanvasRenderingContext2D;
type Picture = { still: number; draw: (c: Ctx, t: number) => void };

const TAU = Math.PI * 2;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => 1 - Math.pow(1 - clamp(v), 3);
const shade = (v: number) => {
  const n = Math.round(clamp(v) * 255);
  return `rgb(${n},${n},${n})`;
};

// Every picture is drawn in a 40 by 40 box, white on black. t is seconds.
const pictures: Record<WorkPicture, Picture> = {
  // A message gets read, one word is caught, fixed, and it gets its check.
  message: {
    still: 3.6,
    draw(c, time) {
      const t = time % 5;
      c.strokeStyle = shade(0.75);
      c.lineWidth = 1.6;
      c.beginPath();
      if (c.roundRect) c.roundRect(4, 5, 32, 24, 4);
      else c.rect(4, 5, 32, 24); // iOS 15
      c.stroke();
      c.fillStyle = shade(0.75);
      c.beginPath();
      c.moveTo(9, 29);
      c.lineTo(9, 36);
      c.lineTo(17, 29);
      c.fill();
      const fixed = t > 2.4;
      const read = clamp(t / 1.2);
      const word = (x: number, y: number, w: number, v: number) => {
        c.fillStyle = shade(v);
        c.fillRect(x, y, w, 2);
      };
      const seen = (x: number) => (x < 8 + read * 24 ? 0.5 : 0.24);
      word(8, 10, 9, seen(8));
      word(19, 10, 12, seen(19));
      word(8, 16, 6, seen(8));
      word(16, 16, 9, fixed ? 0.5 : t > 1.2 ? 0.7 + 0.3 * Math.sin(t * 12) : seen(16));
      word(27, 16, 5, seen(27));
      word(8, 22, 12, seen(8));
      if (fixed) {
        const p = ease((t - 2.4) / 0.5);
        c.fillStyle = shade(0);
        c.beginPath();
        c.arc(32, 29, 8.5 * p, 0, TAU);
        c.fill();
        c.strokeStyle = shade(1);
        c.lineWidth = 2.6;
        c.setLineDash([16 * p, 99]);
        c.beginPath();
        c.moveTo(27, 29);
        c.lineTo(31, 33);
        c.lineTo(38, 24);
        c.stroke();
        c.setLineDash([]);
      }
    },
  },
  // Mention seafood, and it asks what kind.
  fish: {
    still: 0.6,
    draw(c, time) {
      const t = time % 5.4;
      if (t < 3) {
        const x = 18 + Math.sin(t * 1.6) * 2;
        const wag = Math.sin(t * 9) * 2.4;
        c.fillStyle = shade(0.8);
        c.beginPath();
        c.ellipse(x, 20, 13, 7.5, 0, 0, TAU);
        c.fill();
        c.beginPath();
        c.moveTo(x + 9, 20);
        c.lineTo(x + 20, 12 + wag);
        c.lineTo(x + 17, 20 + wag * 0.5);
        c.lineTo(x + 20, 28 + wag);
        c.fill();
        c.strokeStyle = shade(0.25);
        c.lineWidth = 1.2;
        c.beginPath();
        c.arc(x - 9, 20, 6, -0.9, 0.9);
        c.stroke();
        c.fillStyle = shade(0);
        c.fillRect(x - 9.5, 17, 2.2, 2.2);
      } else {
        const nod = Math.sin(t * 3) * 0.6;
        c.strokeStyle = shade(1);
        c.lineWidth = 4;
        c.beginPath();
        c.arc(20, 13 + nod, 7, Math.PI * 1.02, Math.PI * 2.32);
        c.quadraticCurveTo(20, 21 + nod, 20, 27 + nod);
        c.stroke();
        c.fillStyle = shade(1);
        c.fillRect(17.8, 31 + nod, 4.4, 4.4);
      }
    },
  },
  // A lock that comes undone, closes, and stays closed.
  lock: {
    still: 2.6,
    draw(c, time) {
      const t = time % 5.6;
      const up = 5 * (t < 0.9 ? 1 : 1 - ease((t - 0.9) / 0.35));
      c.strokeStyle = shade(0.8);
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(13, 20 - up * 0.2);
      c.lineTo(13, 13 - up);
      c.arc(20, 13 - up, 7, Math.PI, 0);
      c.lineTo(27, 19 - up);
      c.stroke();
      const ring = clamp((t - 1.2) / 1.5);
      if (ring > 0 && ring < 1) {
        c.strokeStyle = shade(0.7 * (1 - ring));
        c.lineWidth = 2;
        c.beginPath();
        c.arc(20, 25, 12 + ring * 16, 0, TAU);
        c.stroke();
      }
      c.fillStyle = shade(up > 0.1 ? 0.55 : 0.95);
      c.fillRect(8, 19, 24, 17);
      c.fillStyle = shade(0);
      c.beginPath();
      c.arc(20, 26, 2.6, 0, TAU);
      c.fill();
      c.fillRect(19, 27, 2, 5);
    },
  },
  // Long builds, then short ones.
  build: {
    still: 2.6,
    draw(c, time) {
      const t = time % 5;
      for (let i = 0; i < 6; i++) {
        const long = 32 - ((i * 7) % 11);
        const short = 5 + ((i * 3) % 4);
        const cut = ease((t - 1.1 - i * 0.12) / 0.45) * (1 - ease((t - 4.2 - i * 0.06) / 0.5));
        const w = long + (short - long) * cut;
        c.fillStyle = shade(0.16);
        c.fillRect(4, 4 + i * 5.6, long, 3.4);
        c.fillStyle = shade(0.5 + 0.5 * cut);
        c.fillRect(4, 4 + i * 5.6, w, 3.4);
      }
    },
  },
  // The React atom, turning.
  react: {
    still: 1,
    draw(c, t) {
      c.lineWidth = 1.5;
      for (let i = 0; i < 3; i++) {
        const turn = (i * Math.PI) / 3 + t * 0.12;
        c.strokeStyle = shade(0.5);
        c.beginPath();
        c.ellipse(20, 20, 18, 6.8, turn, 0, TAU);
        c.stroke();
        const a = t * 1.9 + i * 2.1;
        const x = Math.cos(a) * 18;
        const y = Math.sin(a) * 6.8;
        c.fillStyle = shade(1);
        c.beginPath();
        c.arc(20 + x * Math.cos(turn) - y * Math.sin(turn), 20 + x * Math.sin(turn) + y * Math.cos(turn), 2, 0, TAU);
        c.fill();
      }
      c.fillStyle = shade(1);
      c.beginPath();
      c.arc(20, 20, 3.2, 0, TAU);
      c.fill();
    },
  },
};

// Dot colors from a resting graphite to white, ready made so a frame builds no strings.
const TONES = Array.from({ length: 33 }, (_, i) => {
  const k = i / 32;
  const mix = (a: number, b: number) => Math.round(a + (b - a) * k);
  return `rgb(${mix(58, 250)},${mix(61, 251)},${mix(65, 251)})`;
});

export default function WorkPixels({ picture, className }: { picture: WorkPicture; className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const show = useRef<((p: WorkPicture) => void) | null>(null);
  const first = useRef(picture);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const tiny = document.createElement("canvas");
    const tctx = tiny.getContext("2d", { willReadFrequently: true });
    if (!canvas || !ctx || !tctx) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let still = motion.matches;
    let current = first.current;
    let since = performance.now();
    let last = since;
    let cell = 8;
    let cols = 0;
    let rows = 0;
    let size = new Float32Array(0);
    let speed = new Float32Array(0);
    let pull = new Float32Array(0);
    let raf = 0;
    let onScreen = false;
    const mouse = { x: -999, y: -999 };

    const measure = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cell = Math.min(12, Math.max(4.6, h / 42));
      cols = Math.ceil(w / cell);
      rows = Math.ceil(h / cell);
      tiny.width = cols;
      tiny.height = rows;
      size = new Float32Array(cols * rows);
      speed = new Float32Array(cols * rows);
      // Each dot answers at its own pace, so a change scatters instead of fading flat.
      pull = Float32Array.from({ length: cols * rows }, () => 70 + Math.random() * 150);
    };

    const paint = (t: number, dt: number) => {
      const box = Math.min(cols, rows);
      const k = (box / 40) * 0.94;
      tctx.setTransform(1, 0, 0, 1, 0, 0);
      tctx.fillStyle = "#000";
      tctx.fillRect(0, 0, cols, rows);
      tctx.setTransform(k, 0, 0, k, (cols - 40 * k) / 2, (rows - 40 * k) / 2);
      tctx.lineCap = "round";
      tctx.lineJoin = "round";
      pictures[current].draw(tctx, t);
      const px = tctx.getImageData(0, 0, cols, rows).data;

      ctx.fillStyle = "#17181A";
      ctx.fillRect(0, 0, cols * cell, rows * cell);
      for (let j = 0, n = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++, n++) {
          const x = (i + 0.5) * cell;
          const y = (j + 0.5) * cell;
          let want = px[n * 4] / 255;
          const near = 1 - Math.hypot(x - mouse.x, y - mouse.y) / 72;
          if (near > 0) want = Math.min(1, want + near * 0.45);
          if (still) size[n] = want;
          else {
            // A critically damped spring: no wobble, and it keeps its speed when the target moves.
            speed[n] += (pull[n] * (want - size[n]) - 2 * Math.sqrt(pull[n]) * speed[n]) * dt;
            size[n] = clamp(size[n] + speed[n] * dt);
          }
          const s = cell * (0.16 + 0.68 * size[n]);
          ctx.fillStyle = TONES[Math.round(size[n] * 32)];
          ctx.fillRect(x - s / 2, y - s / 2, s, s);
        }
      }
    };

    const paintStill = () => {
      if (cols) paint(pictures[current].still, 0);
    };
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      if (cols) paint((now - since) / 1000, dt);
    };
    const run = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      if (still) return paintStill();
      if (!onScreen || document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };

    show.current = (p) => {
      if (p === current) return;
      current = p;
      since = performance.now();
      if (still) paintStill();
    };

    const onMotion = () => {
      still = motion.matches;
      run();
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || still) return;
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
    };
    const onLeave = () => {
      mouse.x = mouse.y = -999;
    };
    const ro = new ResizeObserver(() => {
      measure();
      if (still) paintStill();
    });
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      run();
    });
    ro.observe(canvas);
    io.observe(canvas);
    motion.addEventListener("change", onMotion);
    document.addEventListener("visibilitychange", run);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      motion.removeEventListener("change", onMotion);
      document.removeEventListener("visibilitychange", run);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      show.current = null;
    };
  }, []);

  useEffect(() => {
    first.current = picture;
    show.current?.(picture);
  }, [picture]);

  return <canvas ref={canvasRef} aria-hidden data-picture={picture} className={`block bg-graphite ${className ?? ""}`} />;
}

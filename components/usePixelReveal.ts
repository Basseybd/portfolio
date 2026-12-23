"use client";

import { useEffect, type RefObject } from "react";
import { loaded, pixelChange } from "@/lib/pixelChange";

// The /life feed on phones and tablets, in the same squares as the wide stack.
// The first photo is him with his camera: it comes apart from the camera out as
// it leaves under the header, tied to the scroll. Every photo after it comes in
// once behind an edge of loose squares. Reduced motion leaves the photos alone.

const IN_MS = 800;
const ease = (k: number) => 1 - Math.pow(1 - k, 2);

export function usePixelReveal(list: RefObject<HTMLElement | null>, lens: { x: number; y: number }) {
  useEffect(() => {
    const root = list.current;
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const frames = Array.from(root.querySelectorAll<HTMLElement>("[data-frame]"));
    const [me, ...rest] = frames;
    if (!me) return;
    const rafs = new Set<number>();
    let gone = false;

    // A canvas over the photo, there only while it's needed.
    const cover = (frame: HTMLElement) => {
      const c = document.createElement("canvas");
      c.setAttribute("aria-hidden", "true");
      c.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
      frame.appendChild(c);
      return c;
    };
    const full = (frame: HTMLElement, img: HTMLImageElement) => ({ img, x: 0, y: 0, w: frame.clientWidth, h: frame.clientHeight });

    const arrive = async (frame: HTMLElement) => {
      const img = frame.querySelector("img");
      if (!img) return;
      if (!img.complete) await img.decode().catch(() => undefined);
      if (gone) return;
      const c = loaded(img) ? cover(frame) : null;
      const draw = c && pixelChange(c, null, full(frame, img), { kind: "edge", up: false }, 11);
      if (!c || !draw) {
        c?.remove();
        img.style.opacity = "";
        return;
      }
      const t0 = performance.now();
      const tick = (now: number) => {
        const k = Math.min(1, Math.max(0, now - t0) / IN_MS);
        if (k < 1) {
          draw(ease(k));
          const id = requestAnimationFrame((t) => {
            rafs.delete(id);
            tick(t);
          });
          rafs.add(id);
          return;
        }
        img.style.opacity = "";
        // The last frame stays up until the real image has painted under it.
        draw(1);
        void img.decode().catch(() => undefined).then(() => requestAnimationFrame(() => requestAnimationFrame(() => c.remove())));
      };
      tick(t0);
    };

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          io.unobserve(e.target);
          void arrive(e.target as HTMLElement);
        }
      },
      { threshold: 0.2 },
    );
    for (const frame of rest) {
      const r = frame.getBoundingClientRect();
      const img = frame.querySelector("img");
      // On screen or already passed when the page opens: leave it be.
      if (!img || (r.height && r.top < window.innerHeight)) continue;
      img.style.opacity = "0";
      io.observe(frame);
    }

    // His portrait, tied to the scroll.
    const img = me.querySelector("img");
    let c: HTMLCanvasElement | null = null;
    let draw: ((p: number) => void) | null = null;
    let raf = 0;
    const whole = () => {
      c?.remove();
      c = draw = null;
      if (img) img.style.opacity = "";
    };
    const leave = () => {
      raf = 0;
      const r = me.getBoundingClientRect();
      if (!loaded(img) || !r.height) return;
      const p = (72 - r.top) / (r.height * 0.9);
      if (p <= 0 || p >= 1.4) {
        if (c) whole();
        return;
      }
      if (!draw) {
        c = cover(me);
        draw = pixelChange(c, full(me, img), null, { kind: "burst", from: { x: r.width * lens.x, y: r.height * lens.y } }, 11);
        if (!draw) return whole();
        img.style.opacity = "0";
      }
      draw(Math.min(1, p));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(leave);
    };
    const onResize = () => {
      whole();
      onScroll();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    onScroll();

    return () => {
      gone = true;
      io.disconnect();
      rafs.forEach((id) => cancelAnimationFrame(id));
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      whole();
      for (const f of rest) {
        f.querySelector("canvas")?.remove();
        const im = f.querySelector("img");
        if (im) im.style.opacity = "";
      }
    };
  }, [list, lens.x, lens.y]);
}

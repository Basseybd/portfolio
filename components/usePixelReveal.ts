"use client";

import { useEffect, type RefObject } from "react";
import { decoded } from "@/lib/decoded";
import { loaded, pixelChange, type Side } from "@/lib/pixelChange";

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
    const full = (frame: HTMLElement, img: Side["img"]) => ({ img, x: 0, y: 0, w: frame.clientWidth, h: frame.clientHeight });
    const shut = (img?: Side["img"] | null) => img && "close" in img && img.close();

    // Unpacked in the background a screen or so before it's needed, so the scroll never waits for it.
    const prepared = new Map<HTMLElement, Promise<Side["img"] | null>>();
    const prepare = (frame: HTMLElement) => {
      let ready = prepared.get(frame);
      if (!ready) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        ready = (async () => {
          const img = frame.querySelector("img");
          if (!img) return null;
          if (!img.complete) await new Promise((r) => ["load", "error"].forEach((e) => img.addEventListener(e, r, { once: true })));
          if (gone || !loaded(img)) return null;
          return decoded(img.currentSrc, frame.clientWidth * dpr, frame.clientHeight * dpr).catch(() => null);
        })();
        prepared.set(frame, ready);
      }
      return ready;
    };

    const arrive = async (frame: HTMLElement) => {
      const img = frame.querySelector("img");
      if (!img) return;
      const photo = await prepare(frame);
      if (gone) return;
      const c = photo ? cover(frame) : null;
      const draw = c && photo && pixelChange(c, null, full(frame, photo), { kind: "edge", up: false }, 11);
      prepared.delete(frame);
      shut(photo);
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
    const ahead = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          ahead.unobserve(e.target);
          void prepare(e.target as HTMLElement);
        }
      },
      { rootMargin: "100% 0px" },
    );
    for (const frame of rest) {
      const r = frame.getBoundingClientRect();
      const img = frame.querySelector("img");
      // On screen or already passed when the page opens: leave it be.
      if (!img || (r.height && r.top < window.innerHeight)) continue;
      img.style.opacity = "0";
      io.observe(frame);
      ahead.observe(frame);
    }

    // His portrait, tied to the scroll.
    const img = me.querySelector("img");
    let c: HTMLCanvasElement | null = null;
    let draw: ((p: number) => void) | null = null;
    let raf = 0;
    let mine: Side["img"] | null = null;
    void prepare(me).then((photo) => {
      if (gone) return shut(photo);
      mine = photo;
      onScroll();
    });
    const whole = () => {
      c?.remove();
      c = draw = null;
      if (img) img.style.opacity = "";
    };
    const leave = () => {
      raf = 0;
      const r = me.getBoundingClientRect();
      if (!img || !mine || !r.height) return;
      const p = (72 - r.top) / (r.height * 0.9);
      if (p <= 0 || p >= 1.4) {
        if (c) whole();
        return;
      }
      if (!draw) {
        c = cover(me);
        draw = pixelChange(c, full(me, mine), null, { kind: "burst", from: { x: r.width * lens.x, y: r.height * lens.y } }, 11);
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
      ahead.disconnect();
      shut(mine);
      prepared.forEach((p) => void p.then(shut));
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

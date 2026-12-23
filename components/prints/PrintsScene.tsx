"use client";

import { useEffect, useRef, type MutableRefObject } from "react";
import { decoded } from "@/lib/decoded";
import { createScene, type PrintScene, type PrintStand, type ScenePrint } from "./scene";

export type { PrintStand, ScenePrint };

// Photo prints thrown on a table. On /work ("Off the clock") four of them drop
// into a loose pile; on /photos (spread) the whole set is tossed across a wide
// table. The paper itself is in paper.ts and the drawing in scene.ts; this
// loads the photos and ties both to the page.

type Props = {
  prints: ScenePrint[];
  /** Move and draw (on screen, tab shown, and it's time to throw). */
  stepping: boolean;
  fine: boolean;
  /** A table that fills the screen with every print thrown across it (/photos), instead of a small pile. */
  spread?: boolean;
  /** Click or tap a print to open it. */
  onOpen?: (index: number) => void;
  /** Filled with the way to take a print off the table and put it back. */
  stand?: MutableRefObject<PrintStand | null>;
  onReady: () => void;
  onFail: () => void;
};

export default function PrintsScene({ prints, stepping, fine, spread = false, onOpen, stand, onReady, onFail }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const scene = useRef<PrintScene | null>(null);
  const on = useRef(stepping);
  const opened = useRef(onOpen);

  useEffect(() => {
    opened.current = onOpen;
  }, [onOpen]);

  useEffect(() => {
    let live = true;
    // A fresh canvas each time: a WebGL context can't be taken up again once it's gone.
    const canvas = document.createElement("canvas");
    canvas.className = "pointer-events-none absolute max-w-none";
    void Promise.allSettled(prints.map((p) => decoded(p.src))).then(async (list) => {
      if (!live || !box.current || !holder.current) return;
      // A photo that fails to load is left off the table; only all failing is a failure.
      const loaded = list.flatMap((r, i) =>
        r.status === "fulfilled" ? [{ at: i, ratio: prints[i].height / prints[i].width, image: r.value }] : [],
      );
      if (loaded.length === 0) return onFail();
      const el = box.current;
      holder.current.append(canvas);
      try {
        const made = await createScene({
          prints: loaded,
          box: el,
          canvas,
          spread,
          fine,
          // Drawn out to the edges of the window, so prints fly in from outside the frame and none is cut off.
          bleed: () => {
            const r = el.getBoundingClientRect();
            const page = document.documentElement.clientWidth;
            const right = Math.max(0, page - r.right);
            if (!spread) return { top: 120, right, bottom: 60, left: Math.min(160, Math.max(0, r.left)) };
            return { top: Math.max(0, r.top), right, bottom: Math.max(0, window.innerHeight - r.bottom), left: Math.max(0, r.left) };
          },
          onOpen: spread ? (i) => opened.current?.(i) : undefined,
          onFail: () => live && onFail(),
        }, () => live);
        if (!made) return;
        scene.current = made;
        if (stand) stand.current = made;
      } catch {
        if (live) onFail();
        return;
      } finally {
        for (const p of loaded) if ("close" in p.image) p.image.close();
      }
      onReady();
      scene.current.run(on.current);
    });
    return () => {
      live = false;
      scene.current?.dispose();
      scene.current = null;
      if (stand) stand.current = null;
      canvas.remove();
    };
  }, [prints, fine, spread, stand, onReady, onFail]);

  useEffect(() => {
    on.current = stepping;
    scene.current?.run(stepping);
  }, [stepping]);

  return (
    <div ref={box} aria-hidden className="absolute inset-0 select-none [-webkit-touch-callout:none]" style={{ touchAction: spread ? "none" : "pan-y" }}>
      <div ref={holder} className={spread ? undefined : "prints-pile"} />
    </div>
  );
}

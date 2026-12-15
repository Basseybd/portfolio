"use client";

import dynamic from "next/dynamic";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { ScenePrint } from "./PrintsScene";

// Loads the physics prints only when the band is near the screen, the browser
// has WebGL 2 and the visitor allows motion. Until the first frame draws, and
// for everyone else, the still grid of prints (children) stays as it is.

const PrintsScene = dynamic(() => import("./PrintsScene"), { ssr: false });

function canRun() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    return false;
  try {
    const c = document.createElement("canvas");
    return !!c.getContext("webgl2");
  } catch {
    return false;
  }
}

export default function PrintsTable({
  prints,
  children,
}: {
  prints: ScenePrint[];
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [load, setLoad] = useState(false);
  const [visible, setVisible] = useState(false);
  const [tabShown, setTabShown] = useState(true);
  const [ready, setReady] = useState(false);
  const [fine, setFine] = useState(true);

  useEffect(() => {
    setFine(window.matchMedia("(pointer: fine)").matches);
    if (!canRun() || !box.current) return;
    const el = box.current;
    const near = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setLoad(true);
          near.disconnect();
        }
      },
      { rootMargin: "600px 0px" },
    );
    const seen = new IntersectionObserver(
      ([e]) => setVisible(e.isIntersecting),
      { threshold: 0.15 },
    );
    near.observe(el);
    seen.observe(el);
    const onVis = () => setTabShown(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVis);
    return () => {
      near.disconnect();
      seen.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  const onReady = useCallback(() => setReady(true), []);
  // Hold the drop until the band is actually on screen, so the fall is seen.
  const active = visible && tabShown;
  const [started, setStarted] = useState(false);
  useEffect(() => {
    if (active && ready) setStarted(true);
  }, [active, ready]);

  return (
    <div className="lg:col-span-6 lg:col-start-7">
      <div ref={box} className="relative aspect-[5/4] w-full">
        <div
          className={`absolute inset-0 flex items-center transition-opacity duration-700 ${ready ? "pointer-events-none opacity-0" : "opacity-100"}`}
          aria-hidden={ready || undefined}
          inert={ready || undefined}
        >
          {children}
        </div>
        {load && (
          <div
            className={`absolute inset-0 transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}
          >
            <PrintsScene
              prints={prints}
              running={active}
              stepping={started && active}
              fine={fine}
              onReady={onReady}
            />
          </div>
        )}
      </div>
      {ready && (
        <p className="label mt-3 text-right text-silver" aria-hidden>
          {fine ? "Grab a print and toss it" : "Tap a print to flick it"}
        </p>
      )}
    </div>
  );
}

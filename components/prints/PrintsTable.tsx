"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { ScenePrint } from "./PrintsScene";

// Loads the physics prints only when the band is near the screen, the browser
// has WebGL 2, the visitor allows motion and isn't saving data. Until the
// first frame draws, and for everyone else, the still grid of prints
// (children) stays as it is. Any failure falls back to the grid.

/** Fetch the table's code ahead of a click that looks likely. */
export const warmPrints = () => void import("./PrintsScene").catch(() => undefined);

export const PrintsScene = dynamic(
  () =>
    import("./PrintsScene").catch(() => {
      // A chunk that fails to load (flaky network) renders nothing and reports.
      return { default: ({ onFail }: { onFail: () => void }) => <Fail onFail={onFail} /> };
    }),
  { ssr: false },
);

function Fail({ onFail }: { onFail: () => void }) {
  useEffect(onFail, [onFail]);
  return null;
}

export class Boundary extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function canRun() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (conn?.saveData || /2g/.test(conn?.effectiveType ?? "")) return false;
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
}

export default function PrintsTable({
  prints,
  hint,
  children,
}: {
  prints: ScenePrint[];
  hint: { fine: string; touch: string };
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [load, setLoad] = useState(false);
  const [failed, setFailed] = useState(false);
  const [visible, setVisible] = useState(false);
  const [tabShown, setTabShown] = useState(true);
  const [ready, setReady] = useState(false);
  const [started, setStarted] = useState(false);
  const [fine, setFine] = useState(true);
  const [gridFocused, setGridFocused] = useState(false);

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
      { rootMargin: "250% 0px" },
    );
    const seen = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.15 });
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
  const onFail = useCallback(() => {
    setFailed(true);
    setReady(false);
  }, []);
  const active = visible && tabShown;
  // Hold the drop until the band is actually on screen, so the fall is seen.
  useEffect(() => {
    if (active && ready) setStarted(true);
  }, [active, ready]);

  // The grid fades as the first print leaves the top of the frame. A keyboard user on the grid link keeps it until they move on.
  const showScene = started && !failed;
  const hideGrid = showScene && !gridFocused;

  return (
    <div className="lg:col-span-6 lg:col-start-7">
      <div ref={box} className="relative aspect-[3/2] w-full sm:aspect-[5/4]">
        <div
          onFocus={() => setGridFocused(true)}
          onBlur={() => setGridFocused(false)}
          className={`absolute inset-0 flex items-center transition-opacity duration-200 ${hideGrid ? "pointer-events-none opacity-0" : "opacity-100"}`}
          aria-hidden={hideGrid || undefined}
          inert={hideGrid || undefined}
        >
          {children}
        </div>
        {load && !failed && (
          <div className={`absolute inset-0 ${showScene ? "opacity-100" : "pointer-events-none opacity-0"}`}>
            <Boundary onFail={onFail}>
              <PrintsScene
                prints={prints}
                stepping={started && active}
                fine={fine}
                onReady={onReady}
                onFail={onFail}
              />
            </Boundary>
          </div>
        )}
      </div>
      <p
        className={`mt-3 text-right text-[0.85rem] text-silver transition-opacity duration-500 ${showScene ? "opacity-100" : "opacity-0"}`}
        aria-hidden
      >
        {fine ? hint.fine : hint.touch}
      </p>
    </div>
  );
}

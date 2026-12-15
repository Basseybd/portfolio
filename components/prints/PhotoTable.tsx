"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Boundary, PrintsScene } from "./PrintsTable";
import type { ScenePrint } from "./PrintsScene";
import { photoTable } from "@/lib/content";

// /photos, table view: every photo in the current filter rains down onto a
// wide table. Mounted only after the visitor asks for it (PhotoArchive checks
// that the browser can run it). Draws only while on screen and the tab is
// shown. Any failure hands back to the grid through onFail.

export default function PhotoTable({
  prints,
  fine,
  onOpen,
  onFail,
}: {
  prints: ScenePrint[];
  fine: boolean;
  onOpen: (index: number) => void;
  onFail: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [tabShown, setTabShown] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!box.current) return;
    const seen = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.05 });
    seen.observe(box.current);
    const onVis = () => setTabShown(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVis);
    return () => {
      seen.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  const onReady = useCallback(() => setReady(true), []);
  const active = visible && tabShown;

  return (
    <div ref={box} className="relative mt-8 aspect-[3/4] max-h-[calc(100svh-9rem)] w-full sm:aspect-[16/9]">
      {!ready && (
        <p className="absolute inset-0 flex items-center justify-center text-[0.95rem] text-stone">{photoTable.loading}</p>
      )}
      <div className={`absolute inset-0 transition-opacity duration-300 ${ready ? "opacity-100" : "opacity-0"}`}>
        <Boundary onFail={onFail}>
          <PrintsScene
            prints={prints}
            spread
            running={active}
            stepping={ready && active}
            fine={fine}
            onOpen={onOpen}
            onReady={onReady}
            onFail={onFail}
          />
        </Boundary>
      </div>
    </div>
  );
}

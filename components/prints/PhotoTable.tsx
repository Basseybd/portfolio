"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MutableRefObject } from "react";
import { Boundary, PrintsScene } from "./PrintsTable";
import type { PrintStand, ScenePrint } from "./PrintsScene";
import { photoTable } from "@/lib/content";

// /photos, table view: every photo in the current filter is tossed onto a table that
// fills the screen. The page behind stays exactly where it was and can't scroll, so
// every drag is for the prints. Mounted only after the visitor asks for it (PhotoArchive
// checks that the browser can run it, and owns the Back button). Any failure hands back
// to the grid through onFail.

const FADE_MS = 240;

export default function PhotoTable({
  open,
  paused,
  prints,
  stand,
  fine,
  onOpen,
  onLeave,
  onClosed,
  onFail,
}: {
  /** Going false fades the table away, then calls onClosed. */
  open: boolean;
  /** A photo is open on top: hold still under it. */
  paused: boolean;
  prints: ScenePrint[];
  stand: MutableRefObject<PrintStand | null>;
  fine: boolean;
  onOpen: (index: number) => void;
  onLeave: () => void;
  onClosed: () => void;
  onFail: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [tabShown, setTabShown] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const onVis = () => setTabShown(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  useLayoutEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    if (!open) {
      const fade = dlg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE_MS, easing: "ease-out", fill: "forwards" });
      fade.onfinish = () => {
        dlg.close();
        onClosed();
      };
      return () => fade.cancel();
    }
    if (!dlg.open) {
      dlg.showModal();
      dlg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE_MS, easing: "ease-out" });
    }
    // Lock the page. The gap keeps it from widening as its scrollbar goes, so the
    // grid is at the same spot afterwards.
    const root = document.documentElement;
    const { body } = document;
    const gap = window.innerWidth - root.clientWidth;
    root.style.overflow = "hidden";
    if (gap > 0) body.style.paddingRight = `${gap}px`;
    // iPhones can still drag a locked page around.
    const still = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault();
    };
    dlg.addEventListener("touchmove", still, { passive: false });
    return () => {
      root.style.overflow = "";
      body.style.paddingRight = "";
      dlg.removeEventListener("touchmove", still);
    };
  }, [open, onClosed]);

  const onReady = useCallback(() => setReady(true), []);

  return (
    <dialog
      ref={ref}
      aria-label={photoTable.label}
      aria-busy={!ready}
      className="m-0 h-[100dvh] max-h-none w-screen max-w-none overflow-hidden bg-ground p-0 text-ink backdrop:bg-transparent"
      style={{ overscrollBehavior: "contain", touchAction: "none" }}
      onCancel={(e) => {
        e.preventDefault();
        onLeave();
      }}
    >
      <div className={`absolute inset-x-0 bottom-4 top-12 transition-opacity duration-300 ${ready ? "opacity-100" : "opacity-0"}`}>
        <Boundary onFail={onFail}>
          <PrintsScene
            prints={prints}
            stand={stand}
            spread
            stepping={ready && tabShown && open && !paused}
            fine={fine}
            onOpen={onOpen}
            onReady={onReady}
            onFail={onFail}
          />
        </Boundary>
      </div>
      {/* Just words in the corner. Their background is the table's, so they stay readable over a print. */}
      <button
        type="button"
        onClick={onLeave}
        className="group absolute right-[max(0.75rem,env(safe-area-inset-right))] top-1 inline-flex min-h-11 items-center px-2 text-[0.95rem] font-medium text-ink sm:right-6 sm:top-3"
      >
        <span className="bg-ground px-1.5 underline decoration-transparent decoration-1 underline-offset-4 transition-colors duration-200 group-hover:decoration-ink">
          {photoTable.close}
        </span>
      </button>
    </dialog>
  );
}

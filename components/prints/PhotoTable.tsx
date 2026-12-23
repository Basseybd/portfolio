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
      className="m-0 h-[100dvh] max-h-none w-screen max-w-none overflow-hidden bg-ground p-0 text-ink backdrop:bg-transparent"
      style={{ overscrollBehavior: "contain", touchAction: "none" }}
      onCancel={(e) => {
        e.preventDefault();
        onLeave();
      }}
    >
      {!ready && (
        <p className="absolute inset-0 flex items-center justify-center text-[0.95rem] text-stone">{photoTable.loading}</p>
      )}
      <div className={`absolute inset-x-0 bottom-14 top-16 transition-opacity duration-300 ${ready ? "opacity-100" : "opacity-0"}`}>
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
      <div className="pointer-events-none absolute right-[max(1.25rem,env(safe-area-inset-right))] top-0 flex h-16 items-center sm:right-8">
        <button type="button" onClick={onLeave} className="btn pointer-events-auto min-h-11 px-5 text-[0.95rem] font-medium">
          {photoTable.close}
        </button>
      </div>
      <p className="page pointer-events-none absolute inset-x-0 bottom-0 flex min-h-14 items-center justify-center pb-[env(safe-area-inset-bottom)] text-center text-[0.85rem] leading-snug text-stone">
        <span className="bg-ground px-3 py-1">{fine ? photoTable.hint.fine : photoTable.hint.touch}</span>
      </p>
    </dialog>
  );
}

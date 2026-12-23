"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Lightbox from "@/components/Lightbox";
import { useReveal } from "@/components/useReveal";
import PhotoTable from "@/components/prints/PhotoTable";
import { canRun } from "@/components/prints/PrintsTable";
import { layout, type Frame } from "@/lib/photo-layout";
import { photoCategories, photoTable, photoSrc, photoSrcSet, type Photo, type PhotoCategory } from "@/lib/content";

type Filter = "All" | PhotoCategory;
const toSlug = (f: Filter) => f.toLowerCase().replace(/\s+/g, "-");

const place = (f: Frame) =>
  ({
    "--p": f.phone,
    "--m": f.mid.span,
    "--m-rows": f.mid.rows,
    "--m-grow": f.mid.rows - 1,
    "--m-at": f.mid.at,
    "--w": f.wide.span,
    "--w-rows": f.wide.rows,
    "--w-grow": f.wide.rows - 1,
    "--w-at": f.wide.at,
  }) as CSSProperties;
const pct = (span: number) => Math.ceil((span / 60) * 100);
// Phones ask for two pixels per point, not three: half the download, and the full screen
// view still loads the big file.
const onPhone = (span: number) => (span === 60 ? "min(calc(100vw - 40px), 266px)" : "min(calc(50vw - 28px), 142px)");
const sizesFor = (f: Frame) =>
  `(min-width: 1344px) ${Math.ceil((f.wide.span / 60) * 1272)}px, (min-width: 1024px) ${pct(f.wide.span)}vw, (min-width: 640px) ${pct(f.mid.span)}vw, ${onPhone(f.phone)}`;

export default function PhotoArchive({ photos }: { photos: Photo[] }) {
  const [filter, setFilter] = useState<Filter>("All");
  const [viewing, setViewing] = useState<number | null>(null);
  // The table view: offered only where it can run (WebGL 2, motion allowed, not saving data).
  const [canTable, setCanTable] = useState(false);
  const [table, setTable] = useState(false);
  const [fine, setFine] = useState(true);
  useEffect(() => {
    setCanTable(canRun());
    setFine(window.matchMedia("(pointer: fine)").matches);
  }, []);
  const tableFailed = useCallback(() => {
    setTable(false);
    setCanTable(false);
  }, []);

  // Keep the filter (?c=travel) and the open photo (?p=two-lines) in the URL so both can be shared.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    let start: Filter = photoCategories.find((x) => toSlug(x) === params.get("c")) ?? "All";
    const p = params.get("p");
    let list = start === "All" ? photos : photos.filter((x) => x.category === start);
    if (p && !list.some((x) => x.slug === p)) {
      start = "All";
      list = photos;
    }
    setFilter(start);
    const at = p ? list.findIndex((x) => x.slug === p) : -1;
    if (at >= 0) setViewing(at);
  }, [photos]);

  const choose = (f: Filter) => {
    setFilter(f);
    const url = new URL(window.location.href);
    if (f === "All") url.searchParams.delete("c");
    else url.searchParams.set("c", toSlug(f));
    window.history.replaceState(null, "", url);
  };

  const shown = useMemo(
    () => (filter === "All" ? photos : photos.filter((p) => p.category === filter)),
    [filter, photos],
  );

  const view = useCallback(
    (i: number | null) => {
      setViewing(i);
      const url = new URL(window.location.href);
      if (i === null) url.searchParams.delete("p");
      else url.searchParams.set("p", shown[i].slug);
      window.history.replaceState(null, "", url);
    },
    [shown],
  );
  const close = useCallback(() => view(null), [view]);

  // A block in each photo's own color wipes off as it scrolls in, and over the
  // photos on screen when the page opens.
  const grid = useRef<HTMLUListElement>(null);
  useReveal(grid, shown, true);

  const frames = useMemo(() => layout(shown.length), [shown]);

  const tablePrints = useMemo(
    () => shown.map((p) => ({ src: photoSrc(p.slug, 640), width: p.width, height: p.height })),
    [shown],
  );

  const filters: Filter[] = ["All", ...photoCategories];

  return (
    <>
      <div role="group" aria-label="Filter photos" className="mt-12 flex flex-wrap gap-2">
        {filters.map((f) => {
          const count = f === "All" ? photos.length : photos.filter((p) => p.category === f).length;
          const on = filter === f;
          return (
            <button
              key={f}
              type="button"
              aria-pressed={on}
              onClick={() => choose(f)}
              className={`border px-4 py-2 text-[0.95rem] transition-colors duration-200 ${
                on ? "border-ink bg-ink text-paper" : "border-ink/30 text-stone hover:border-ink hover:text-ink"
              }`}
            >
              {f} <span className={`label ml-1 ${on ? "text-rule" : "text-stone"}`}>{count}</span>
            </button>
          );
        })}
      </div>

      {canTable && (
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-1">
          <button
            type="button"
            onClick={() => setTable((t) => !t)}
            className="link inline-flex min-h-11 items-center text-[0.95rem] font-medium text-ink decoration-ink/40 hover:decoration-ink"
          >
            {table ? photoTable.close : photoTable.open}
          </button>
          {table && <p className="text-[0.85rem] text-stone">{fine ? photoTable.hint.fine : photoTable.hint.touch}</p>}
        </div>
      )}

      {table && (
        <PhotoTable
          key={filter}
          prints={tablePrints}
          fine={fine}
          onOpen={view}
          onFail={tableFailed}
        />
      )}

      <ul ref={grid} data-rv-intro hidden={table} className="photo-grid mt-12">
        {shown.map((p, i) => (
          <li key={p.slug} style={place(frames[i])}>
            <figure className="flex h-full flex-col">
              {/* A big frame grows to meet the two rows beside it, which trims a sliver off its sides. */}
              <button
                type="button"
                onClick={() => view(i)}
                aria-label={`View larger: ${p.title}`}
                className="relative block aspect-[2/3] w-full cursor-zoom-in overflow-hidden bg-rule"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photoSrc(p.slug, 1200)}
                  srcSet={photoSrcSet(p)}
                  sizes={sizesFor(frames[i])}
                  width={p.width}
                  height={p.height}
                  alt={p.alt}
                  loading={i < 2 ? "eager" : "lazy"}
                  fetchPriority={i === 0 ? "high" : "auto"}
                  decoding="async"
                  className="rv-img absolute inset-0 h-full w-full object-cover"
                />
                <span aria-hidden className="rv-block" style={{ ["--accent" as string]: p.accent }} />
              </button>
              <figcaption className="mt-3 border-t border-ink/70 pt-2">
                <span className="block font-display text-[1.08rem] font-medium leading-snug">
                  {p.title}
                </span>{" "}
                <span className="block text-[0.85rem] leading-snug text-stone">{p.place}</span>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>

      <Lightbox photos={shown} index={viewing} onClose={close} onIndex={view} />
    </>
  );
}

// The B: a serif letter drawn from equal squares on an 11 by 14 grid. Two have
// come loose from the top corner, and the last one is in a photo's color.
// The icons in /public are this same drawing, on whole pixels at every size.
import { photos } from "@/lib/content";

const rows = [
  "           ",
  "XXXXXXX    ",
  " XXX  XX   ",
  " XXX   XX  ",
  " XXX   XXX ",
  " XXX   XXX ",
  " XXX  XXX  ",
  " XXXXXXX   ",
  " XXX   XXX ",
  " XXX    XXX",
  " XXX    XXX",
  " XXX    XXX",
  " XXX   XXX ",
  "XXXXXXXXX  ",
];

export type Square = readonly [x: number, y: number];

export const MARK_W = 11;
export const MARK_H = rows.length;
export const letter: Square[] = rows.flatMap((row, y) =>
  row.split("").flatMap((c, x) => (c === "X" ? [[x, y] as const] : [])),
);
export const loose: Square = [9, 1];
export const spark: Square = [10, 0];

// Rows of touching squares as one path, so no seams show between them.
export const letterPath = rows
  .flatMap((row, y) => Array.from(row.matchAll(/X+/g)).map((m) => `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`))
  .join("");

// Photo colors that read on both the silver and the graphite header.
export const sparkColors = ["match-day", "midtown-sunset", "two-lines", "cookout"].flatMap(
  (s) => photos.find((p) => p.slug === `2026-${s}`)?.accent ?? [],
);

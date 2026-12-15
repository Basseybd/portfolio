import { cache } from "react";

// Reads one workout or routine that someone shared from the Scuff app.
// The text belongs to other people, so everything is checked by hand here and
// only ever rendered as plain text.

const API = (process.env.SCUFF_API_URL || "https://lxnjmkqoquzorkiwjlal.supabase.co").replace(/\/+$/, "");
// A public, read-only key (it ships inside the app too).
const KEY = "sb_publishable_sanFk9qWTJaXYY6rD5EAcA_TsIAhEL7";
const TIMEOUT_MS = 8000;

export const IMPORT_SCHEME = "chalk://import/";
export const WEB_APP_IMPORT = "https://chalk-beige.vercel.app/import/";

export type Item = {
  name: string;
  detail: string; // "3 x 8-12", or "" when a day leaves it open
  note: string[]; // small facts under the name: muscle, equipment, per side, rest
  cue: string | null;
};
export type Day = { name: string; items: (Item & { block: string })[] };
export type SharedView =
  | { kind: "workout"; name: string; by: string | null; items: Item[] }
  | { kind: "routine"; name: string; by: string | null; days: Day[] };

export type ShareResult = { status: "ok"; view: SharedView } | { status: "missing" } | { status: "down" };

/** A code from the address, or null when it cannot be one. Codes leave out look-alike letters, so those read as digits. */
export function readCode(raw: string): string | null {
  const code = raw.toLowerCase().replace(/o/g, "0").replace(/[il]/g, "1");
  return /^[0-9a-hjkmnp-tv-z]{10}$/.test(code) ? code : null;
}

// ---------------------------------------------------------------- hand-made checks

const HIDDEN = /[\u0000-\u001F\u007F-\u009F\u200B\u200E\u200F\u2028-\u202E\u2060-\u2069\uFEFF]/g;
const KINDS = ["weight_reps", "bodyweight_reps", "weighted_bodyweight", "hold", "checklist"];
const BLOCKS: Record<string, string> = { warmup: "Warm-up", skill: "Skill", main: "Main" };

class Odd extends Error {}
const odd = (): never => {
  throw new Odd();
};

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Text with hidden characters and runs of space made plain. 1 to max characters, or the share is odd. */
function text(v: unknown, max: number): string {
  if (typeof v !== "string") return odd();
  const t = v.replace(HIDDEN, " ").replace(/\s+/g, " ").trim();
  const n = Array.from(t).length;
  return n >= 1 && n <= max ? t : odd();
}
function int(v: unknown, lo: number, hi: number): number {
  return typeof v === "number" && Number.isInteger(v) && v >= lo && v <= hi ? v : odd();
}
function nullable<T>(v: unknown, f: (x: unknown) => T): T | null {
  return v === null ? null : f(v);
}

function range(sets: number, min: number, max: number, hold: boolean): string {
  if (min > max) return odd();
  return `${sets} x ${min === max ? min : `${min}-${max}`}${hold ? " s" : ""}`;
}

/** The app keeps muscles and equipment as keys ("upper_back"). "Other" says nothing, so it is left out. */
function label(key: string): string[] {
  const words = key.replace(/_/g, " ").trim();
  return words === "" || words.toLowerCase() === "other" ? [] : [words.charAt(0).toUpperCase() + words.slice(1)];
}

type Exercise = { name: string; hold: boolean; note: string[]; cue: string | null };
function exercise(v: unknown): Exercise {
  if (!isObj(v)) return odd();
  const kind = v.kind;
  if (typeof kind !== "string" || !KINDS.includes(kind)) return odd();
  if (typeof v.perSide !== "boolean") return odd();
  const muscle = text(v.muscle, 40);
  const equipment = text(v.equipment, 40);
  return {
    name: text(v.name, 60),
    hold: kind === "hold",
    note: [...label(muscle), ...label(equipment), ...(v.perSide ? ["per side"] : [])],
    cue: nullable(v.cue, (c) => text(c, 300)),
  };
}

function workoutItem(v: unknown): Item {
  if (!isObj(v)) return odd();
  const e = exercise(v.exercise);
  const sets = int(v.sets, 1, 10);
  const min = int(v.min, 0, 600);
  const max = int(v.max, 0, 600);
  const rest = int(v.rest, 0, 900);
  return {
    name: e.name,
    detail: range(sets, min, max, e.hold),
    note: [...e.note, ...(rest > 0 ? [`rest ${rest} s`] : [])],
    cue: e.cue,
  };
}

function dayItem(v: unknown): Item & { block: string } {
  if (!isObj(v)) return odd();
  const block = typeof v.block === "string" ? BLOCKS[v.block] : undefined;
  if (!block) return odd();
  const hasEx = v.exercise !== undefined;
  const hasLadder = v.ladder !== undefined;
  if (hasEx === hasLadder) return odd();
  const sets = nullable(v.sets, (x) => int(x, 1, 10));
  const min = nullable(v.min, (x) => int(x, 0, 600));
  const max = nullable(v.max, (x) => int(x, 0, 600));
  nullable(v.rest, (x) => int(x, 0, 900));
  let name: string;
  let hold = false;
  let note: string[] = [];
  let cue: string | null = null;
  if (hasEx) {
    const e = exercise(v.exercise);
    ({ name, hold, note, cue } = e);
  } else {
    if (!isObj(v.ladder)) return odd();
    name = text(v.ladder.name, 60);
  }
  let detail = "";
  if (sets !== null) {
    detail = min === null || max === null ? (sets === 1 ? "1 set" : `${sets} sets`) : range(sets, min, max, hold);
  }
  return { block, name, detail, note, cue };
}

/** Null for anything that is not exactly a workout or routine this page knows. */
export function readView(answer: unknown): SharedView | null {
  try {
    if (!isObj(answer) || !isObj(answer.payload) || answer.payload.v !== 1) return null;
    const p = answer.payload;
    const by = answer.by === null || answer.by === undefined ? null : text(answer.by, 40);
    const name = text(p.name, 40);
    if (answer.kind === "workout") {
      if (!Array.isArray(p.items) || p.items.length < 1 || p.items.length > 30) return null;
      return { kind: "workout", name, by, items: p.items.map(workoutItem) };
    }
    if (answer.kind === "routine") {
      if (!Array.isArray(p.days) || p.days.length < 1 || p.days.length > 14) return null;
      const days = p.days.map((d: unknown): Day => {
        if (!isObj(d) || !Array.isArray(d.items) || d.items.length > 30) return odd();
        return { name: text(d.name, 40), items: d.items.map(dayItem) };
      });
      return { kind: "routine", name, by, days };
    }
    return null;
  } catch (e) {
    if (e instanceof Odd) return null;
    throw e;
  }
}

// ---------------------------------------------------------------- the request

/** One fetch per request, never cached, so a link that is stopped in the app stops showing here at once. */
export const getShare = cache(async (code: string): Promise<ShareResult> => {
  try {
    const res = await fetch(`${API}/rest/v1/rpc/get_share`, {
      method: "POST",
      cache: "no-store",
      headers: { "content-type": "application/json", apikey: KEY },
      body: JSON.stringify({ p_code: code }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return { status: "down" };
    const answer: unknown = await res.json();
    if (answer === null) return { status: "missing" };
    const view = readView(answer);
    return view ? { status: "ok", view } : { status: "missing" };
  } catch {
    return { status: "down" };
  }
});

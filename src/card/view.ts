// What the card works out for its graph and its numbers, apart from drawing them.
import { WINDOW } from "../data/host";
import type { Point } from "../data/types";

/** The part of a scale a graph shows. */
export interface Range {
  floor: number;
  top: number;
}

/** How long a number that was tapped stays in the graph, in milliseconds. */
export const PICKED_FOR = 3_600_000;

export interface Pick {
  id: string;
  /** When it was tapped. */
  at: number;
}

/** Where the browser keeps the number a card shows in its graph; its settings tell cards apart. */
export function pickKey(config: object & { host?: string }): string {
  let hash = 5381;
  for (const c of JSON.stringify(config)) hash = (Math.imul(hash, 33) ^ c.codePointAt(0)!) >>> 0;
  return `host-pulse:graph:${config.host ?? ""}:${hash.toString(36)}`;
}

/** Whether a number tapped then still belongs in the graph. */
export const fresh = (pick: Pick | null, now: number): boolean =>
  !!pick && now - pick.at >= 0 && now - pick.at < PICKED_FOR;

/** The number kept under this key, or null; storage can be missing or refused. */
export function remembered(key: string, now = Date.now()): Pick | null {
  try {
    const kept = JSON.parse(globalThis.localStorage?.getItem(key) ?? "null") as Pick | null;
    if (kept && typeof kept.id === "string" && fresh(kept, now)) return kept;
    if (kept) remember(key, null);
    return null;
  } catch {
    return null;
  }
}

/** Keeps the number, or forgets it with null. */
export function remember(key: string, pick: Pick | null): void {
  try {
    if (pick) globalThis.localStorage?.setItem(key, JSON.stringify(pick));
    else globalThis.localStorage?.removeItem(key);
  } catch {
    // nothing kept: the card still works, it just forgets
  }
}

/** A series' readings inside the graph, and how many seconds of the graph they cover. */
export function inView(
  points: Point[],
  series: string | null,
): { values: number[]; seconds: number } {
  const latest = points.at(-1)?.t ?? 0;
  const seen = series ? points.filter((p) => p.t >= latest - WINDOW && p.v[series] != null) : [];
  return { values: seen.map((p) => p.v[series!]!), seconds: seen.length ? latest - seen[0]!.t : 0 };
}

/** The reading of a series nearest to a moment, within the slowest pace; null when there is none. */
export function readingAt(points: Point[], series: string, t: number): number | null {
  let best: Point | null = null;
  for (const p of points)
    if (p.v[series] != null && (!best || Math.abs(p.t - t) < Math.abs(best.t - t))) best = p;
  return best && Math.abs(best.t - t) <= 60 ? best.v[series]! : null;
}

/** How long ago, for a moment in the graph: "42 s ago". */
export const ago = (seconds: number): string =>
  seconds < 1 ? "now" : `${Math.round(seconds)} s ago`;

/**
 * A scale that fits these readings: round steps, room above and below, at least `least` tall, and
 * within 0 and `ceiling`.
 */
export function fitted(values: number[], least: number, ceiling = Infinity): Range | null {
  if (!values.length) return null;
  const low = Math.min(...values);
  const high = Math.max(...values);
  const span = Math.max(least, high - low);
  const middle = (low + high) / 2;
  const step = least / 2;
  let floor = Math.floor((middle - span * 0.75) / step) * step;
  let top = Math.ceil((middle + span * 0.75) / step) * step;
  if (floor < 0) [floor, top] = [0, top - floor];
  if (top > ceiling) [floor, top] = [Math.max(0, floor - (top - ceiling)), ceiling];
  return { floor, top };
}

// One line on its way to another's shape. At either end it is exactly that line.
import type { Line } from "./past";
import { valueAt, type Sample } from "../src/motion/curve";

/** A line with the scale it is drawn on. */
export interface Drawn {
  lines: Line[];
  low: number;
  full: number;
}

/** How steep the line is at `t`, in value per second. */
function slopeAt(s: Sample[], m: number[], t: number): number {
  const last = s.length - 1;
  if (t < s[0]!.t || t > s[last]!.t) return 0;
  let i = last - 1;
  while (i > 0 && s[i]!.t > t) i--;
  const a = s[i]!;
  const b = s[i + 1]!;
  const h = b.t - a.t;
  const u = (t - a.t) / h;
  return (
    (6 * u * (u - 1) * (a.v - b.v)) / h +
    (3 * u * u - 4 * u + 1) * m[i]! +
    (3 * u * u - 2 * u) * m[i + 1]!
  );
}

/** Lines with a gap in them don't bend: there is nothing to go from, or to. */
export const bends = ({ lines }: Drawn): boolean => lines.length === 1 && lines[0]!.run.length > 1;

/** `part` of the way from one to the other since `since`, on the scale of the other. */
export function between(from: Drawn, to: Drawn, part: number, since: number): Line[] {
  const [a, b] = [from.lines[0]!, to.lines[0]!];
  const size = to.full - to.low || 1;
  const grown = size / (from.full - from.low || 1);
  const end = b.run.at(-1)!.t;
  const times = [...a.run, ...b.run].map((s) => s.t).filter((t) => t >= since && t <= end);
  const run: Sample[] = [];
  const m: number[] = [];
  for (const t of times.sort((x, y) => x - y)) {
    if (run.length && t - run.at(-1)!.t < 0.001) continue;
    const old = to.low + (valueAt(a.run, a.m, t) - from.low) * grown;
    const steep = slopeAt(a.run, a.m, t) * grown;
    run.push({ t, v: old + (valueAt(b.run, b.m, t) - old) * part });
    m.push(steep + (slopeAt(b.run, b.m, t) - steep) * part);
  }
  return [{ run, m }];
}

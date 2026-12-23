// A smooth line through samples that never overshoots them (Fritsch–Carlson monotone cubic), so the
// graph can't show a peak that wasn't measured.

export interface Sample {
  t: number;
  v: number;
}

/** Seconds between samples that still belong together: a little over the slowest pace. */
const APART = 90;

/** Slope at each sample, in value per second. */
export function slopes(s: Sample[]): number[] {
  const n = s.length;
  if (n < 2) return s.map(() => 0);
  const d: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((s[i + 1]!.v - s[i]!.v) / (s[i + 1]!.t - s[i]!.t));
  const m = s.map((_, i) =>
    i === 0 || i === n - 1 || d[i - 1]! * d[i]! <= 0
      ? 0
      : (2 * d[i - 1]! * d[i]!) / (d[i - 1]! + d[i]!),
  );
  return m;
}

/** The line's value at `t`, held flat past either end. */
export function valueAt(s: Sample[], m: number[], t: number): number {
  const last = s.length - 1;
  if (t <= s[0]!.t) return s[0]!.v;
  if (t >= s[last]!.t) return s[last]!.v;
  let i = last - 1;
  while (s[i]!.t > t) i--;
  const a = s[i]!;
  const b = s[i + 1]!;
  const h = b.t - a.t;
  const u = (t - a.t) / h;
  const u2 = u * u;
  const u3 = u2 * u;
  return (
    (2 * u3 - 3 * u2 + 1) * a.v +
    (u3 - 2 * u2 + u) * h * m[i]! +
    (3 * u2 - 2 * u3) * b.v +
    (u3 - u2) * h * m[i + 1]!
  );
}

/**
 * Splits samples where the machine didn't answer, so a gap looks like a gap. Anything else is joined:
 * without a card open there is a reading a minute, and not every point has every value.
 */
export function runs(points: { t: number; v: number | null; gap?: boolean }[]): Sample[][] {
  const out: Sample[][] = [];
  let run: Sample[] = [];
  let gap = false;
  for (const p of points) {
    gap ||= !!p.gap;
    if (p.v == null) continue;
    const last = run.at(-1);
    if (last && (gap || p.t - last.t > APART)) {
      out.push(run);
      run = [];
    }
    gap = false;
    run.push({ t: p.t, v: p.v });
  }
  if (run.length) out.push(run);
  return out;
}

/**
 * The highest value in each stretch of `length` seconds, by the stretch's number since 1970, so a
 * stretch stays the same one as time goes on. One without a sample of its own takes the line's
 * value; one outside every run is left out.
 */
export function stretches(
  lines: { run: Sample[]; m: number[] }[],
  length: number,
): Map<number, number> {
  const out = new Map<number, number>();
  for (const { run, m } of lines) {
    for (const { t, v } of run) {
      const k = Math.floor(t / length);
      out.set(k, Math.max(out.get(k) ?? 0, v));
    }
    const last = Math.floor(run.at(-1)!.t / length);
    for (let k = Math.floor(run[0]!.t / length) + 1; k < last; k++)
      if (!out.has(k)) out.set(k, valueAt(run, m, (k + 0.5) * length));
  }
  return out;
}

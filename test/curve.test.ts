import { expect, it } from "vitest";
import { runs, slopes, stretches, valueAt } from "../src/motion/curve";

it("passes through every sample and never overshoots", () => {
  const s = [5, 80, 82, 3, 3, 40].map((v, i) => ({ t: i * 2, v }));
  const m = slopes(s);
  for (const p of s) expect(valueAt(s, m, p.t)).toBeCloseTo(p.v);
  for (let i = 0; i < s.length - 1; i++)
    for (let u = 0; u <= 1; u += 0.05) {
      const v = valueAt(s, m, s[i]!.t + u * 2);
      expect(v).toBeGreaterThanOrEqual(Math.min(s[i]!.v, s[i + 1]!.v) - 1e-9);
      expect(v).toBeLessThanOrEqual(Math.max(s[i]!.v, s[i + 1]!.v) + 1e-9);
    }
});

it("breaks the line only where the machine didn't answer", () => {
  const values = (points: Parameters<typeof runs>[0]) => runs(points).map((r) => r.map((p) => p.v));
  expect(
    values([
      { t: 0, v: 1 },
      { t: 60, v: 2 },
      { t: 62, v: null },
      { t: 64, v: 3 },
      { t: 80, v: 4, gap: true },
      { t: 82, v: 5 },
    ]),
  ).toEqual([
    [1, 2, 3],
    [4, 5],
  ]);
  // also when the point that says so has no value, or after a long time
  expect(
    values([
      { t: 0, v: 1 },
      { t: 2, v: null, gap: true },
      { t: 4, v: 2 },
      { t: 400, v: 3 },
    ]),
  ).toEqual([[1], [2], [3]]);
});

it("tells the highest value of each stretch of time", () => {
  const line = (...points: [number, number][]) => {
    const run = points.map(([t, v]) => ({ t, v }));
    return { run, m: slopes(run) };
  };
  const found = stretches([line([0, 5], [2, 9], [4, 3], [16, 3]), line([24, 8])], 4);
  expect([...found.keys()].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 6]);
  expect(found.get(0)).toBe(9);
  expect(found.get(1)).toBe(3);
  // no sample of its own: what the line says there
  expect(found.get(2)).toBeCloseTo(3);
  // between the two runs nothing was read
  expect(found.has(5)).toBe(false);
  expect(found.get(6)).toBe(8);
});

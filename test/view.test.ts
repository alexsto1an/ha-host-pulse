import { describe, expect, it } from "vitest";
import { ago, fitted, fresh, inView, PICKED_FOR, pickKey, readingAt } from "../src/card/view";
import type { Point } from "../src/data/types";

describe("graph", () => {
  it("fits the scale to what is in view, in round steps", () => {
    expect(fitted([57, 58, 59], 10, 100)).toEqual({ floor: 50, top: 70 });
    expect(fitted([41, 48], 10)).toEqual({ floor: 35, top: 55 });
    expect(fitted([], 10)).toBeNull();
  });
  it("keeps the scale within 0 and the ceiling", () => {
    expect(fitted([2, 3], 10, 100)).toEqual({ floor: 0, top: 15 });
    expect(fitted([98, 99], 10, 100)).toEqual({ floor: 80, top: 100 });
    const wide = fitted([5, 95], 10, 100)!;
    expect(wide.floor).toBe(0);
    expect(wide.top).toBe(100);
  });
  it("reads a series inside the window only", () => {
    const points: Point[] = [
      { t: 0, v: { memory: 10 } },
      { t: 100, v: { memory: 50 } },
      { t: 150, v: {} },
      { t: 160, v: { memory: 60 } },
    ];
    expect(inView(points, "memory")).toEqual({ values: [50, 60], seconds: 60 });
    expect(inView(points, null)).toEqual({ values: [], seconds: 0 });
    expect(inView([], "memory")).toEqual({ values: [], seconds: 0 });
  });
});

describe("a moment looked back at", () => {
  const points: Point[] = [
    { t: 100, v: { cpu: 10, down: 5 } },
    { t: 102, v: { cpu: 20 } },
    { t: 104, v: { cpu: 30, down: 7 } },
  ];
  it("has the nearest reading of a series", () => {
    expect(readingAt(points, "cpu", 101.9)).toBe(20);
    expect(readingAt(points, "cpu", 90)).toBe(10);
    expect(readingAt(points, "down", 103.5)).toBe(7);
    expect(readingAt(points, "down", 101.4)).toBe(5);
  });
  it("has none where nothing was read around it", () => {
    expect(readingAt(points, "cpu", 165)).toBeNull();
    expect(readingAt(points, "up", 102)).toBeNull();
    expect(readingAt([], "cpu", 102)).toBeNull();
  });
  it("is told in seconds", () => {
    expect([0, 0.4, 8, 79.6].map(ago)).toEqual(["now", "now", "8 s ago", "80 s ago"]);
  });
});

describe("the number in the graph", () => {
  it("is kept per machine and settings", () => {
    const key = pickKey({ host: "abc" });
    expect(key).toMatch(/^host-pulse:graph:abc:/);
    expect(pickKey({ host: "abc" })).toBe(key);
    expect(pickKey({ host: "abc", main: "memory" } as object)).not.toBe(key);
    expect(pickKey({ host: "xyz" })).not.toBe(key);
  });
  it("goes back after an hour", () => {
    const pick = { id: "memory", at: 1000 };
    expect(fresh(pick, 2000)).toBe(true);
    expect(fresh(pick, 1000 + PICKED_FOR)).toBe(false);
    expect(fresh(null, 0)).toBe(false);
  });
});

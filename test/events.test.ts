import { describe, expect, it } from "vitest";
import { checkEvents, eventKinds } from "../src/card/events-config";
import { Clock } from "../src/data/clock";
import {
  entriesOf,
  eventful,
  EVENT_KINDS,
  firstOf,
  marks,
  sections,
  type Entry,
  type MachineEvents,
} from "../src/data/events";
import type { HostEvent } from "../src/data/types";
import type { HomeAssistant } from "../src/ha/types";

// 17 December 2026, 10:30 in London
const NOW = Date.UTC(2026, 11, 17, 10, 30) / 1000;
const atlas = { id: "a", name: "Atlas" };
const words = { language: "en", fahrenheit: false };

const event = (
  kind: HostEvent["kind"],
  ago: number,
  minutes: number | null,
  more: Partial<HostEvent> = {},
): HostEvent => ({
  ...{ kind, start: NOW - ago * 60, end: minutes == null ? null : NOW - (ago - minutes) * 60 },
  ...{ name: null, value: null, before: false, booted: null, gone: false },
  ...more,
});
const entries = (events: HostEvent[], config?: MachineEvents, kinds = EVENT_KINDS): Entry[] =>
  entriesOf(atlas, events, config, kinds, NOW, words);
const said = (e: HostEvent, config?: MachineEvents): string => {
  const { level, title, text } = entries([e], config)[0]!;
  return `${level}: ${title}. ${text}`;
};

describe("what an entry says", () => {
  it("about the machine", () => {
    expect(said(event("offline", 90, 60))).toBe("past: Atlas was offline. For 1 hour");
    expect(said(event("offline", 90, null))).toBe("critical: Atlas is offline. For 1 hour so far");
    expect(said(event("offline", 90, null), { often_off: true })).toContain("off: Atlas is off.");
    const booted = { booted: NOW - 80 * 60 };
    expect(said(event("offline", 90, 12, booted))).toBe(
      "past: Atlas restarted. Away for 12 minutes",
    );
    expect(said(event("offline", 90, 60, booted))).toContain("Atlas was offline");
    expect(said(event("restart", 90, 0))).toBe("past: Atlas restarted. Away for a moment");
  });
  it("about a container, by its own name", () => {
    const gone = { name: "caddy" };
    expect(said(event("stopped", 9, 8, gone))).toBe("past: caddy stopped. For 8 minutes");
    expect(said(event("stopped", 9, null, gone), { names: { caddy: "Web" } })).toBe(
      "critical: Web stopped. For 9 minutes so far",
    );
    expect(said(event("stopped", 9, 8, { ...gone, gone: true }))).toContain("Never came back");
    expect(said(event("restarting", 9, null, gone))).toContain("caddy keeps restarting");
    expect(said(event("unhealthy", 9, 3, gone))).toContain("caddy was unhealthy");
  });
  it("about what was full, hot or busy", () => {
    const disk = (name: string): string =>
      entries([event("disk", 60, null, { name, value: 93.4, before: true })])[0]!.title;
    expect(disk("/")).toBe("The system disk is almost full");
    expect(disk("/srv/media")).toBe("The media disk is almost full");
    expect(disk("D:\\")).toBe("Drive D: is almost full");
    expect(said(event("disk", 60, null, { name: "/", value: 93.4, before: true }))).toContain(
      "Up to 93%, for at least 1 hour so far",
    );
    expect(said(event("temperature", 60, 20, { value: 96 }))).toBe(
      "past: Atlas was hot. Up to 96 °C, for 20 minutes",
    );
    // being busy isn't trouble
    expect(said(event("processor", 60, null, { value: 100 }))).toContain("ok: Atlas is working");
  });
});

describe("the list", () => {
  const stop = (name: string, ago: number, minutes: number | null): HostEvent =>
    event("stopped", ago, minutes, { name });

  it("tells containers that stopped together as one", () => {
    const all = entries([
      stop("a", 60, 5),
      stop("b", 59.5, 7),
      stop("c", 59.1, 6),
      stop("d", 50, 1),
    ]);
    expect(all.map((e) => e.title)).toEqual(["d stopped", "3 containers stopped"]);
    expect(all[1]).toMatchObject({ level: "past", end: NOW - 52.5 * 60 });
    const some = entries([stop("a", 60, 5), stop("b", 60, null), stop("c", 60, 6)]);
    expect(some[0]).toMatchObject({ level: "critical", end: null, text: "1 still stopped" });
    expect(entries([stop("a", 60, 5), stop("b", 60, 5)])).toHaveLength(2);
    expect(
      entries([stop("a", 60, 5), stop("b", 60, 5), stop("c", 60, 5)], { hide: ["a"] }),
    ).toHaveLength(2);
  });
  it("has only the kinds asked for", () => {
    const quick = event("offline", 90, 5, { booted: NOW - 87 * 60 });
    const all = [quick, event("offline", 50, 20), stop("a", 60, 5)];
    expect(entries(all, undefined, ["restart"] as never)).toHaveLength(1);
    expect(entries(all, undefined, ["offline"] as never)[0]!.text).toBe("For 20 minutes");
    expect(entries(all, undefined, ["container"] as never)[0]!.title).toBe("a stopped");
  });
  it("starts with what goes on, then goes by day", () => {
    const clock = new Clock({
      locale: { language: "en", time_zone: "server" },
      config: { time_zone: "Europe/London" },
    } as HomeAssistant);
    const all = entries([
      stop("a", 60, 5),
      stop("b", 2000, null),
      stop("c", 800, 5),
      stop("d", 30, 5),
    ]);
    const titles = (first: boolean): string[][] =>
      sections(all, first, (t) => clock.day(t)).map((s) => [
        s.id,
        ...s.entries.map((e) => e.title[0]!),
      ]);
    expect(titles(true)).toEqual([
      ["now", "b"],
      ["2026-12-17", "d", "a"],
      ["2026-12-16", "c"],
    ]);
    // it stopped at 01:10 the day before
    expect(titles(false)).toEqual([
      ["2026-12-17", "d", "a"],
      ["2026-12-16", "c", "b"],
    ]);
    const cut = firstOf(
      sections(all, true, (t) => clock.day(t)),
      2,
    );
    expect(cut.map((s) => s.entries.length)).toEqual([1, 1]);
  });
  it("says how eventful it was", () => {
    const past = entries([stop("a", 60, 5), stop("b", 3000, 5)]);
    expect(eventful(past, 0, NOW, "en")).toBe("1 in the last 24 hours");
    expect(eventful(past.slice(1), 0, NOW, "en")).toBe("Quiet for 2 days");
    expect(eventful(entries([stop("b", 3000, null)]), 0, NOW, "en")).toBe("Nothing new for 2 days");
  });
});

describe("the picture of these days", () => {
  const DAY = 86400;
  const entry = (id: string, from: number, to: number | null): Entry =>
    ({ id, start: NOW - from * DAY, end: to == null ? null : NOW - to * DAY }) as Entry;
  const drawn = (entries: Entry[]) =>
    marks(entries, NOW - 10 * DAY, NOW).map((m) => [
      m.entry.id,
      +m.from.toFixed(3),
      +m.to.toFixed(3),
      m.lane,
    ]);
  it("puts each one in its place, first to last", () => {
    expect(drawn([entry("late", 2, 1), entry("early", 8, 6)])).toEqual([
      ["early", 0.2, 0.4, 0],
      ["late", 0.8, 0.9, 0],
    ]);
  });
  it("runs to now for what goes on, and from the edge for what began before", () => {
    expect(drawn([entry("a", 30, null)])).toEqual([["a", 0, 1, 0]]);
  });
  it("keeps the shortest ones wide enough to see, within the picture", () => {
    for (const m of marks([entry("a", 5, 5), entry("b", 0, null)], NOW - 10 * DAY, NOW)) {
      expect(m.to - m.from).toBeCloseTo(0.016);
      expect(m.to).toBeLessThanOrEqual(1);
    }
  });
  it("gives those at the same time a lane each, three at most", () => {
    const all = drawn([1, 2, 3, 4, 5].map((k) => entry(`${k}`, 9 - k * 0.1, 1)));
    expect(all.map((m) => m[3])).toEqual([0, 1, 2, 0, 0]);
  });
});

describe("the clock", () => {
  const clock = (locale: object): Clock =>
    new Clock({
      locale: { time_zone: "server", ...locale },
      config: { time_zone: "Europe/London" },
    } as unknown as HomeAssistant);
  const plain = (s: string): string => s.replace(/\s/g, " ");
  it("follows Home Assistant's settings", () => {
    expect(clock({ language: "en-GB" }).time(NOW)).toBe("10:30");
    expect(plain(clock({ language: "en" }).time(NOW + 7200))).toBe("12:30 PM");
    expect(clock({ language: "en", time_format: "24" }).time(NOW - 37800)).toBe("00:00");
    expect(plain(clock({ language: "de", time_format: "12" }).time(NOW))).toBe("10:30 AM");
  });
  it("finds when a day began, also when the clocks changed on it", () => {
    const c = clock({ language: "en-GB" });
    const day = (month: number, date: number, hour: number): number =>
      Date.UTC(2026, month, date, hour) / 1000;
    expect(c.dayStart(NOW)).toBe(day(11, 17, 0));
    expect(c.dayStart(day(2, 29, 11))).toBe(day(2, 29, 0));
    expect(c.dayStart(day(9, 25, 12))).toBe(day(9, 24, 23));
    expect(c.dayStart(day(6, 1, 12))).toBe(day(5, 30, 23));
  });
  it("names days", () => {
    const c = clock({ language: "en" });
    expect([0, 11, 60, 24 * 8].map((h) => c.dayName(NOW - h * 3600, NOW))).toEqual([
      "Today",
      "Yesterday",
      "Monday",
      "Wednesday, December 9",
    ]);
    expect(c.brief(NOW - 86400 * 3, NOW)).toBe("Dec 14");
  });
});

describe("the settings", () => {
  it("are checked", () => {
    const check = (more: object) => () => checkEvents({ type: "x", ...more });
    expect(check({ events: ["disk"], days: 30, limit: 0, view: "line" })).not.toThrow();
    expect(check({ events: ["party"] })).toThrow('There is no event "party"');
    expect(check({ days: 31 })).toThrow("1 to 30");
    expect(check({ view: "tiles" })).toThrow("list or line");
    expect(check({ machines: { a: { hide: "caddy" } } })).toThrow("hide must be a list");
    expect(eventKinds({ type: "x", events: [] })).toEqual(EVENT_KINDS);
  });
});

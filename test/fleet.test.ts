import { HostLink } from "../src/data/host";
import { describe, expect, it } from "vitest";
import { checkFleet, fleetStats } from "../src/card/fleet-config";
import { FleetLink, Order, overall, rowOf, type Row } from "../src/data/fleet";
import type { Wording } from "../src/data/stats";
import type { Disk, HostEntry, Level, Snapshot } from "../src/data/types";
import type { HomeAssistant } from "../src/ha/types";
import { tidy } from "../src/ha/form";

const words: Wording = { language: "en", fahrenheit: false, names: {} };
const atlas = { id: "a", name: "Atlas" };
const disk = (path: string, percent: number, level: Level): Disk => ({
  ...{ path, percent, level },
  ...{ used: 0, free: 0, size: 0 },
});
const snapshot = (over: Partial<Snapshot> = {}): Snapshot => ({
  ...{ at: 0, interval: 5, uptime: 7200, memory: null, swap: null, load: null },
  cpu: { percent: 10, level: "ok", limits: { warning: 75, critical: 90 }, cores: [10] },
  disks: [disk("/", 40, "ok"), disk("/old", 99, "critical")],
  ...{ temperatures: [], gpus: [], network: null, activity: null, drives: [] },
  point: { t: 0, v: {} },
  ...over,
});
const live = (s: Snapshot) => ({ state: "live" as const, snapshot: s, since: null });

describe("a machine's row", () => {
  it("says what is wrong, unless that disk doesn't count", () => {
    const wrong = rowOf(atlas, live(snapshot()), undefined, words, 0);
    expect(wrong).toMatchObject({ level: "critical", text: "old is 99% full" });
    const fine = rowOf(atlas, live(snapshot()), { disks: ["/"], name: "Box" }, words, 0);
    expect(fine).toMatchObject({ name: "Box", level: "ok", text: "Up 2 hours" });
    expect(fine.snapshot?.disks).toHaveLength(1);
  });
  it("doesn't call a busy machine trouble", () => {
    const cpu = { ...snapshot().cpu!, percent: 99, level: "critical" as const };
    const row = rowOf(atlas, live(snapshot({ cpu, disks: [] })), undefined, words, 0);
    expect(row).toMatchObject({ level: "ok", text: "Working hard" });
  });
  it("minds a machine that is offline, unless it often is", () => {
    const gone = { state: "offline" as const, snapshot: snapshot(), since: 100 };
    const row = rowOf(atlas, gone, undefined, words, 7300);
    expect(row).toMatchObject({ level: "critical", text: "Offline for 2 hours", snapshot: null });
    expect(rowOf(atlas, gone, { often_off: true }, words, 7300).level).toBe("off");
  });
});

const row = (id: string, level: Row["level"]): Row => ({
  ...{ id, level },
  ...{ name: id, text: "", snapshot: null },
});
const ids = (rows: Row[]): string => rows.map((r) => r.id).join("");

describe("the order", () => {
  it("puts trouble first, and what is off last", () => {
    const rows = [row("a", "ok"), row("b", "off"), row("c", "warning"), row("d", "critical")];
    expect(ids(new Order<Row>().arrange(rows, 0, false))).toBe("dcab");
    expect(overall(rows)).toEqual({ level: "critical", text: "2 need attention" });
    expect(overall([row("b", "off")])).toEqual({ level: "ok", text: "All good" });
  });
  it("goes up at once, and down when it has been calm for a while", () => {
    const order = new Order<Row>();
    const at = (t: number, level: Row["level"], still = false) =>
      ids(order.arrange([row("a", "ok"), row("b", level)], t, still));
    expect(at(0, "ok")).toBe("ab");
    expect(at(5, "warning")).toBe("ba");
    expect(at(10, "ok")).toBe("ba");
    expect(at(30, "warning")).toBe("ba");
    expect(at(40, "ok")).toBe("ba");
    expect(at(61, "ok", true)).toBe("ba");
    expect(at(62, "ok")).toBe("ab");
  });
  it("holds still for a pointer, but not for a new machine", () => {
    const order = new Order<Row>();
    order.arrange([row("a", "ok"), row("b", "ok")], 0, true);
    expect(ids(order.arrange([row("a", "ok"), row("b", "critical")], 1, true))).toBe("ab");
    const more = [row("a", "ok"), row("b", "critical"), row("c", "ok")];
    expect(ids(order.arrange(more, 2, true))).toBe("bac");
  });
});

it("follows the machines there are, calmly, and lets go of removed ones", async () => {
  const sent: Record<string, unknown>[] = [];
  const left: unknown[] = [];
  let push: (m: { hosts: HostEntry[] }) => void = () => undefined;
  const connection = {
    async subscribeMessage(cb: unknown, m: Record<string, unknown>) {
      sent.push(m);
      if (m.type === "host_pulse/subscribe_hosts") push = cb as typeof push;
      return () => void left.push(m.entry_id);
    },
  };
  const hass = { connection } as unknown as HomeAssistant;
  const fleet = new FleetLink(
    () => fleet.follow(hass, undefined),
    () => new HostLink(() => undefined, true),
  );
  fleet.follow(hass, undefined);
  push({ hosts: [{ id: "b", name: "Box 10" }, { id: "c", name: "Box 9" }, atlas] });
  expect(fleet.hosts?.map((h) => h.id)).toEqual(["a", "c", "b"]);
  expect(sent.slice(1)).toEqual(
    ["a", "c", "b"].map((id) => ({ type: "host_pulse/subscribe", entry_id: id, calm: true })),
  );
  expect(fleet.chosen(["b", "gone", "a"]).map((h) => h.id)).toEqual(["b", "a"]);
  await Promise.resolve();
  push({ hosts: [atlas] });
  await new Promise((r) => setTimeout(r));
  expect(left).toEqual(["c", "b"]);
});

describe("fleet settings", () => {
  it("says what is wrong", () => {
    const card = { type: "custom:x" };
    expect(() => checkFleet({ ...card, stats: ["cpu"] })).toThrow('no number "cpu"');
    expect(() => checkFleet({ ...card, view: "grid" as "list" })).toThrow("list or line");
    expect(() => checkFleet(card)).not.toThrow();
    expect(fleetStats({ ...card, stats: ["load", "memory", "swap", "disk", "processor"] })).toEqual(
      ["load", "memory", "swap", "disk"],
    );
  });
  it("keeps only what differs", () => {
    const set = { a: 1, b: [], c: {}, d: "", e: false, f: ["x"] };
    expect(tidy(set, { a: 1, e: true, f: ["y"] })).toEqual({ e: false, f: ["x"] });
  });
});

import { describe, expect, it } from "vitest";
import { checkUps } from "../src/card/ups-config";
import { entriesOf, shared } from "../src/data/events";
import { rowOf } from "../src/data/fleet";
import { PowerLink, powerState, powerText, powerTrouble } from "../src/data/power";
import type { Wording } from "../src/data/stats";
import type { HostEvent, PowerUnit, Snapshot } from "../src/data/types";
import type { HomeAssistant } from "../src/ha/types";

const NOW = Date.UTC(2026, 11, 17, 10, 30) / 1000;
const words: Wording = { language: "en", fahrenheit: false, names: {} };

const unit = (status: string | null, more: Partial<PowerUnit> = {}): PowerUnit => ({
  ...{ id: "rack", name: "Rack UPS", model: null, status: status?.split(" ") ?? null },
  ...{ since: NOW - 600, charge: 80, runtime: null, load: null, voltage: null, watts: null },
  ...{ output: null, battery_voltage: null, frequency: null, alarm: null, beeper: null },
  ...{ feeds: ["a"] },
  ...more,
});

const snapshot = (over: Partial<Snapshot> = {}): Snapshot => ({
  ...{ at: 0, interval: 5, uptime: 7200, memory: null, swap: null, load: null },
  cpu: { percent: 10, level: "ok", limits: { warning: 75, critical: 90 }, cores: [10] },
  ...{ disks: [], temperatures: [], gpus: [], network: null, activity: null, drives: [] },
  point: { t: 0, v: {} },
  ...over,
});

const event = (
  kind: HostEvent["kind"],
  ago: number,
  minutes: number | null,
  more: Partial<HostEvent> = {},
): HostEvent => ({
  ...{ kind, start: NOW - ago * 60, end: minutes == null ? null : NOW - (ago - minutes) * 60 },
  ...{ name: "Rack UPS", value: null, before: false, booted: null, gone: false },
  ...more,
});

describe("what a UPS says", () => {
  it("puts the most serious thing first", () => {
    const said = (status: string | null) => {
      const { level, text } = powerState(unit(status));
      return `${level}: ${text}`;
    };
    expect(said(null)).toBe("off: No reading");
    expect(said("OL")).toBe("ok: On mains");
    expect(said("OL CHRG")).toBe("ok: On mains, charging");
    expect(said("OB DISCHRG")).toBe("warning: On battery");
    expect(said("OB LB DISCHRG")).toBe("critical: Battery almost empty");
    expect(said("OB LB FSD")).toBe("critical: Shutting down");
    expect(said("OL RB")).toBe("warning: Needs a new battery");
    expect(said("OL OVER")).toBe("warning: Overloaded");
    expect(said("OL BYPASS")).toBe("careful: On bypass");
    expect(said("OFF")).toBe("off: Switched off");
  });

  it("says how long the battery lasts, or how full it is", () => {
    expect(powerText(unit("OB", { runtime: 750 }), "en")).toBe("On battery, 12 minutes left");
    expect(powerText(unit("OB", { runtime: 750, runtime_estimated: true }), "en")).toBe(
      "On battery, about 12 minutes left",
    );
    expect(powerText(unit("OB"), "en")).toBe("On battery, 80%");
    expect(powerText(unit("OB", { estimated: true }), "en")).toBe("On battery, about 80%");
    expect(powerText(unit("OB", { charge: null }), "en")).toBe("On battery");
    expect(powerText(unit("OL", { runtime: 750 }), "en")).toBe("On mains");
  });

  it("is a machine's trouble only while it runs from the battery", () => {
    expect(powerTrouble(null, "en")).toBeNull();
    expect(powerTrouble(unit("OL RB"), "en")).toBeNull();
    expect(powerTrouble(unit(null), "en")).toBeNull();
    expect(powerTrouble(unit("OB"), "en")).toEqual({ level: "warning", text: "On battery, 80%" });
  });
});

describe("the units", () => {
  const link = new PowerLink(() => undefined);
  const hass = {
    connection: {
      subscribeMessage: (receive: (m: unknown) => void, message: { type: string }) => {
        expect(message.type).toBe("host_pulse/subscribe_power");
        receive({ units: [unit("OL"), unit("OL", { id: "desk", feeds: [] })] });
        return Promise.resolve(() => undefined);
      },
    },
  } as unknown as HomeAssistant;

  it("finds the one that feeds a machine, and the one a card asks for", () => {
    expect(link.unit(undefined)).toBeNull();
    link.follow(hass);
    expect(link.feeding("a")?.id).toBe("rack");
    expect(link.feeding("b")).toBeNull();
    expect(link.feeding(undefined)).toBeNull();
    expect(link.unit("desk")?.id).toBe("desk");
    expect(link.unit("gone")).toBeNull();
    // with several, none is picked by itself
    expect(link.unit(undefined)).toBeNull();
    link.units = [unit("OL")];
    expect(link.unit(undefined)?.id).toBe("rack");
  });

  it("checks the card's settings", () => {
    expect(() => checkUps({ type: "x", ups: "rack", feeds: false })).not.toThrow();
    expect(() => checkUps({ type: "x", ups: 3 as unknown as string })).toThrow(/ups/);
  });
});

describe("a machine on a UPS", () => {
  const atlas = { id: "a", name: "Atlas" };
  const live = (s: Snapshot) => ({ state: "live" as const, snapshot: s, since: null });

  it("needs attention while on battery", () => {
    const row = rowOf(atlas, live(snapshot()), undefined, words, NOW, unit("OB"));
    expect([row.level, row.text]).toEqual(["warning", "On battery, 80%"]);
    const fine = rowOf(atlas, live(snapshot()), undefined, words, NOW, unit("OL CHRG"));
    expect([fine.level, fine.text]).toEqual(["ok", "Up 2 hours"]);
  });

  it("says what is worse first", () => {
    const memory = { percent: 97, used: 1, total: 1, level: "critical" as const };
    const full = live(snapshot({ memory }));
    expect(rowOf(atlas, full, undefined, words, NOW, unit("OB")).text).toBe("Memory is 97% full");
    expect(rowOf(atlas, full, undefined, words, NOW, unit("OB LB")).text).toBe(
      "Battery almost empty, 80%",
    );
  });
});

describe("what a UPS did", () => {
  const all = ["power"] as const;
  const told = (host: { id: string; name: string }, events: HostEvent[]) =>
    entriesOf(host, events, undefined, all, NOW, { language: "en", fahrenheit: false });

  it("is told in words", () => {
    const [low, cut, old] = told({ id: "a", name: "Atlas" }, [
      event("battery", 30, 12, { value: 71.4 }),
      event("battery_low", 5, null, { value: 12 }),
      event("battery_old", 3000, null),
    ]);
    expect([cut!.title, cut!.text, cut!.level]).toEqual([
      "Rack UPS was on battery",
      "Down to 71%, for 12 minutes",
      "past",
    ]);
    expect([low!.title, low!.text, low!.level]).toEqual([
      "Rack UPS is almost empty",
      "Down to 12%, for 5 minutes so far",
      "critical",
    ]);
    expect([old!.title, old!.text, old!.level]).toEqual([
      "Rack UPS needs a new battery",
      "For 2 days so far",
      "warning",
    ]);
    expect(cut!.kind).toBe("power");
  });

  it("is told once for all the machines it feeds", () => {
    const entries = shared([
      ...told({ id: "a", name: "Atlas" }, [event("battery", 30, 12), event("battery", 300, 2)]),
      // a moment later, and another unit
      ...told({ id: "j", name: "Juniper" }, [
        { ...event("battery", 30, 12), start: NOW - 30 * 60 + 40 },
        event("battery", 300, 2, { name: "Desk UPS" }),
      ]),
    ]);
    expect(entries.map((e) => [e.title, e.machine])).toEqual([
      ["Rack UPS was on battery", "Atlas, Juniper"],
      ["Rack UPS was on battery", "Atlas"],
      ["Desk UPS was on battery", "Juniper"],
    ]);
  });
});

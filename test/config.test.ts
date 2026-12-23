import { describe, expect, it } from "vitest";
import { check, resolve, chosenDisks, chosenSections, chosenStats, swap } from "../src/card/config";
import { available, stat, title, type Wording } from "../src/data/stats";
import type { Disk, Level, Snapshot } from "../src/data/types";
import type { CardConfig } from "../src/ha/types";

const disk = (path: string, percent = 50): Disk => ({
  ...{ path, percent, level: "ok" },
  ...{ used: 1e12, free: 1e12, size: 2e12 },
});
const card = (over: Partial<CardConfig> = {}): CardConfig => ({ type: "custom:x", ...over });
const words: Wording = { language: "en", fahrenheit: false, names: {} };

const machine: Snapshot = {
  ...{ at: 0, interval: 2, uptime: 1, memory: null, swap: null, load: [1.5, 1.2, 1] },
  cpu: { percent: 10, level: "ok", limits: { warning: 75, critical: 90 }, cores: [5, 15] },
  disks: [disk("/"), disk("/srv/media", 80)],
  temperatures: [
    { label: "Tctl", value: 50, level: "ok" },
    { label: "Composite", value: 30, level: "ok" },
  ],
  gpus: [
    {
      ...{ id: "0", name: "RTX", percent: 5, memory_percent: null, temperature: 40, level: "ok" },
    },
  ],
  ...{ network: null, activity: null, drives: [], point: { t: 0, v: {} } },
};

describe("settings", () => {
  it("lists disks by itself only when there are several, and doesn't say one twice", () => {
    expect(chosenSections(card(), [disk("/")])).not.toContain("disks");
    expect(chosenStats(card(), [disk("/")])).toContain("disk");
    const two = [disk("/"), disk("/b")];
    expect(chosenSections(card(), two)).toContain("disks");
    expect(chosenStats(card(), two)).not.toContain("disk");
    expect(chosenStats(card({ sections: ["stats"] }), two)).toContain("disk");
    expect(chosenStats(card({ stats: ["disk"] }), two)).toEqual(["disk"]);
  });
  it("keeps the processor on the card when another number is in the graph", () => {
    const one = [disk("/")];
    expect(chosenStats(card(), one)).not.toContain("processor");
    expect(chosenStats(card({ main: "memory" }), one)).toEqual([
      ...["processor", "disk", "temperature", "graphics"],
    ]);
    expect(chosenStats(card({ sections: ["header", "stats"] }), one)).toContain("processor");
    expect(chosenStats(card({ main: "memory", stats: ["load"] }), one)).toEqual(["load"]);
  });
  it("keeps the order asked for, and treats an empty list as no choice", () => {
    const disks = [disk("/a"), disk("/b"), disk("/c")];
    const paths = (c: CardConfig) => chosenDisks(c, disks).map((d) => d.path);
    expect(paths(card({ disks: ["/c", "/gone", "/a"] }))).toEqual(["/c", "/a"]);
    expect(paths(card({ disks: [] }))).toEqual(["/a", "/b", "/c"]);
    expect(chosenSections(card({ sections: ["network", "graph"] }), disks)).toEqual([
      "network",
      "graph",
    ]);
  });
  it("goes by the disks chosen, not all there are", () => {
    const two = [disk("/"), disk("/b")];
    const one = resolve(card({ disks: ["/"] }), two);
    expect(one.sections).not.toContain("disks");
    expect(one.stats).toContain("disk");
    const asked = resolve(card({ disks: ["/"], sections: ["disks", "stats"] }), two);
    expect(asked.sections).toContain("disks");
    expect(asked.stats).not.toContain("disk");
  });
  it("says what is wrong", () => {
    expect(() => check(card({ sections: ["grph"] }))).toThrow('no section "grph"');
    expect(() => check(card({ stats: ["cpu"] }))).toThrow('no number "cpu"');
    expect(() => check(card({ main: "disk" }))).toThrow("can't be the main graph");
    expect(() => check(card({ disks: "/" as unknown as string[] }))).toThrow("must be a list");
    expect(() => check(card({ stats: ["disk:/a", "temperature:Core 0"] }))).not.toThrow();
  });
  it("swaps the tapped number with the main one, always showing as many", () => {
    const stats = ["memory", "temperature", "graphics"];
    expect(swap(stats, "processor", "processor")).toEqual(stats);
    expect(swap(stats, "processor", "temperature")).toEqual(["memory", "processor", "graphics"]);
    expect(swap(["processor", "memory"], "processor", "processor")).toEqual(["memory"]);
    expect(swap(["processor", "memory"], "processor", "memory")).toEqual(["processor"]);
  });
});

describe("numbers", () => {
  it("reads the one that matters, or the one named", () => {
    expect(stat("temperature", machine, words)).toMatchObject({
      ...{ value: 50, note: "Processor sensor", series: "temperature:Tctl", short: "Temp" },
    });
    expect(stat("temperature", machine, words)?.shortNote).toBe("CPU sensor");
    expect(stat("temperature:Composite", machine, words)?.shortNote).toBeUndefined();
    expect(stat("temperature:Composite", machine, words)?.value).toBe(30);
    expect(stat("disk:/srv/media", machine, words)?.label).toBe("Disk media");
    expect(stat("disk:/gone", machine, words)).toBeNull();
    expect(stat("memory", machine, words)).toBeNull();
    expect(stat("load", machine, words)).toMatchObject({ text: "1.50", full: 2 });
  });
  it("has the note of an earlier value too", () => {
    const GB = 1024 ** 3;
    const memory = { percent: 60, used: 19.2 * GB, total: 32 * GB, level: "ok" as Level };
    const found = stat("memory", { ...machine, memory }, words)!;
    expect(found.note).toBe("19 of 32 GB");
    expect(found.noteAt!(30)).toEqual({ note: "9.6 of 32 GB", shortNote: "9.6/32 GB" });
    expect(stat("load", machine, words)!.noteAt!(3)).toEqual({ note: "2 cores" });
    expect(stat("temperature", machine, words)!.noteAt).toBeUndefined();
  });
  it("raises a disk or memory only when critical, as the state at the top does", () => {
    const usage = (level: Level) => ({ percent: 80, used: 8, total: 10, level });
    const at = (level: Level): Snapshot => ({
      ...machine,
      memory: usage(level),
      disks: [{ ...disk("/", 80), level }],
    });
    for (const id of ["memory", "disk"]) {
      expect(stat(id, at("warning"), words)?.level).toBe("ok");
      expect(stat(id, at("critical"), words)?.level).toBe("critical");
    }
  });
  it("follows the user's units and names", () => {
    const w = { ...words, fahrenheit: true, names: { "/srv/media": "Films" } };
    expect(stat("temperature", machine, w)).toMatchObject({ text: "122", unit: "°F", value: 50 });
    expect(stat("disk:/srv/media", machine, w)?.label).toBe("Films");
    // a name of the user's own is never shortened
    expect(stat("disk:/srv/media", machine, w)?.short).toBeUndefined();
    expect(stat("disk:/srv/media", machine, words)?.short).toBe("media");
  });
  it("offers what the machine has", () => {
    const ids = available(machine);
    expect(ids).toContain("temperature:Composite");
    expect(ids).toContain("graphics_temperature");
    expect(ids).not.toContain("graphics_memory");
    expect(ids).not.toContain("swap");
    expect(ids).not.toContain("graphics:0");
    expect(title("disk", machine)).toBe("Disk (picked for you)");
    expect(title("disk:/srv/media", machine)).toBe("Disk: /srv/media");
  });
});

import { describe, expect, it } from "vitest";
import { duration, memory, memoryBrief, memoryOf, rate, share, storage } from "../src/data/format";
import {
  diskName,
  gpuName,
  groupCores,
  Lasting,
  mainDisk,
  mainGpu,
  mainTemperature,
  summarize,
  troubles,
} from "../src/data/summary";
import type { Disk, Level, Snapshot } from "../src/data/types";

const disk = (path: string, percent: number, level: Level = "ok"): Disk => ({
  path,
  percent,
  level,
  used: 0,
  free: 0,
  size: 0,
});

const snapshot = (over: Partial<Snapshot> = {}): Snapshot => ({
  at: 0,
  interval: 2,
  uptime: null,
  cpu: { percent: 10, level: "ok", limits: { warning: 75, critical: 90 }, cores: [10] },
  memory: null,
  swap: null,
  load: null,
  activity: null,
  drives: [],
  point: { t: 0, v: {} },
  disks: [],
  temperatures: [],
  gpus: [],
  network: null,
  ...over,
});

describe("format", () => {
  it("steps to the next unit before rounding would reach 1,000", () => {
    expect(rate(999_600, "en")).toEqual(["1.0", "MB/s"]);
    expect(rate(12, "en")).toEqual(["0", "KB/s"]);
    expect(storage(4e12, "en")).toBe("3.6 TB");
    expect(storage(8.8 * 1024 ** 4, "en")).toBe("8.8 TB");
    expect(memory(32 * 1024 ** 3, "en")).toBe("32 GB");
  });
  it("says a shared unit once, and keeps small shares visible", () => {
    const GB = 1024 ** 3;
    expect(memoryOf(19 * GB, 32 * GB, "en")).toBe("19 of 32 GB");
    expect(memoryOf(0.4 * GB, GB, "en")).toBe("410 MB of 1.0 GB");
    expect(memoryBrief(0.4 * GB, GB, "en")).toBe("0.4/1.0 GB");
    expect(memoryBrief(19 * GB, 32 * GB, "en")).toBe("19/32 GB");
    expect(share(0.4, "en")).toBe("0.4");
    expect(share(140, "en")).toBe("140");
  });
  it("follows the language", () => {
    expect(rate(2.4e6, "de")).toEqual(["2,4", "MB/s"]);
    expect(duration(86400 * 3.9, "en")).toBe("3 days");
    expect(duration(5, "en")).toBe("1 minute");
    // the sentences around it are in English
    expect(duration(86400 * 3.9, "de")).toBe("3 days");
  });
});

describe("what to show", () => {
  it("shows the system disk until another one needs attention", () => {
    expect(mainDisk([disk("/data", 60, "careful"), disk("/", 20)])?.path).toBe("/");
    expect(mainDisk([disk("/", 20), disk("/data", 94, "critical")])?.path).toBe("/data");
    expect(mainDisk([])).toBeUndefined();
  });
  it("prefers the processor's temperature", () => {
    const t = (label: string, value: number, level: Level = "ok") => ({ label, value, level });
    expect(mainTemperature([t("NVMe", 60), t("Package id 0", 45)])?.label).toBe("Package id 0");
    expect(mainTemperature([t("NVMe", 80, "warning"), t("CPU", 45)])?.label).toBe("NVMe");
  });
  it("names the most serious trouble, and stays quiet about careful", () => {
    expect(summarize(snapshot(), "en")).toEqual({ level: "ok", text: "All good" });
    expect(summarize(snapshot({ disks: [disk("/", 75, "warning")] }), "en").text).toBe("All good");
    const s = snapshot({
      disks: [disk("/mnt/backup", 94, "critical")],
      temperatures: [{ label: "CPU", value: 96, level: "critical" }],
    });
    expect(summarize(s, "en")).toEqual({ level: "critical", text: "Hot, 96 °C" });
    expect(summarize({ ...s, temperatures: [] }, "en").text).toBe("backup is 94% full");
    const long = snapshot({ disks: [disk("/mnt/projects-archive-2019", 96, "critical")] });
    expect(summarize(long, "en").text).toBe("A disk is 96% full");
    // the card's own header has room for the whole name
    expect(summarize(long, "en", false, {}, true).text).toBe("projects-archive-2019 is 96% full");
    const system = snapshot({ disks: [disk("/", 97, "critical")] });
    expect(summarize(system, "en", false, {}, true).text).toBe("System disk is 97% full");
    expect(summarize(system, "en").text).toBe("Disk is 97% full");
  });
  it("finds every trouble, the worst first", () => {
    const s = snapshot({
      disks: [disk("/", 97, "critical"), disk("/a", 75, "warning"), disk("/b", 99, "critical")],
      temperatures: [{ label: "CPU", value: 85, level: "warning" }],
    });
    expect(troubles(s, "en").map((t) => t.text)).toEqual([
      ...["b is 99% full", "Disk is 97% full", "Hot, 85 °C"],
    ]);
  });
  it("calls it lasting after a while, over short breaks", () => {
    const busy = new Lasting(30, 15);
    for (let t = 0; t <= 28; t += 4) busy.see(t, true);
    expect(busy.at(28)).toBe(false);
    busy.see(30, false);
    busy.see(36, true);
    expect(busy.at(36)).toBe(true);
    expect(busy.at(60)).toBe(false);
    busy.see(60, true);
    expect(busy.at(60)).toBe(false);
  });
  it("shows the graphics card in trouble, and tells two alike apart", () => {
    const gpu = (id: string, level: Level) => ({
      ...{ id, name: "RTX", percent: 5, memory_percent: null, temperature: null, level },
    });
    const calm = [gpu("0", "ok"), gpu("1", "careful")];
    expect(mainGpu(calm)?.id).toBe("0");
    const one = [gpu("0", "ok"), gpu("1", "critical")];
    expect(mainGpu(one)?.id).toBe("1");
    expect(gpuName(one[1]!, one)).toBe("RTX (2)");
    expect(gpuName(one[0]!, [one[0]!])).toBe("RTX");
  });
  it("names a disk by its last folder", () => {
    expect(diskName("/srv/media/")).toBe("media");
    expect(diskName("/")).toBe("System");
  });
  it("groups many cores without hiding a busy one", () => {
    const cores = Array.from({ length: 64 }, (_, i) => (i === 63 ? 100 : 5));
    const bars = groupCores(cores, 24);
    expect(bars.length).toBeLessThanOrEqual(24);
    expect(bars.at(-1)).toBe(100);
  });
});

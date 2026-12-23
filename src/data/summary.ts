// What the card says about a machine: the one reading worth a place per kind, and the state in words.
import { degrees, percent } from "./format";
import type { Disk, Gpu, Level, Snapshot, Temperature } from "./types";

const ORDER: Level[] = ["ok", "careful", "warning", "critical"];
const rank = (level: Level): number => ORDER.indexOf(level);

/** Levels that call for attention. `careful` is Glances being early, so it stays quiet. */
export const raised = (level: Level): boolean => rank(level) >= rank("warning");

/**
 * Fullness calls for attention only when critical: Glances' usual limits call 70% of a disk or of
 * memory a warning, which most machines pass for good and nobody needs to act on.
 */
export const fullness = (level: Level): Level => (level === "critical" ? level : "ok");

/** The disk to show: the one in most trouble, or the system disk when none is. */
export function mainDisk(disks: Disk[]): Disk | undefined {
  const worst = [...disks].sort(
    (a, b) => rank(b.level) - rank(a.level) || b.percent - a.percent,
  )[0];
  if (worst && raised(fullness(worst.level))) return worst;
  return disks.find((d) => d.path === "/" || /^C:/i.test(d.path)) ?? worst;
}

/** The graphics card to show: the one in trouble, else the first. */
export function mainGpu(gpus: Gpu[]): Gpu | undefined {
  const top = [...gpus].sort((a, b) => rank(b.level) - rank(a.level))[0];
  return top && raised(top.level) ? top : gpus[0];
}

/** Its name, with a number when another one has the same. */
export function gpuName(gpu: Gpu, gpus: Gpu[]): string {
  const same = gpus.filter((g) => g.name === gpu.name);
  return same.length > 1 ? `${gpu.name} (${same.indexOf(gpu) + 1})` : gpu.name;
}

// What drivers call the processor's sensors: the whole package first, then single cores.
const PACKAGE = /package|tctl|tdie/i;
const PROCESSOR = /package|tctl|tdie|cpu|core/i;

/** A sensor's name as people would say it: "Tctl" and "Package id 0" are the processor's. */
export const sensorName = (label: string): string =>
  PROCESSOR.test(label) ? "Processor sensor" : label;

/** The temperature to show: the one in most trouble, else the processor's, else the warmest. */
export function mainTemperature(list: Temperature[]): Temperature | undefined {
  const hottest = [...list].sort((a, b) => rank(b.level) - rank(a.level) || b.value - a.value);
  if (hottest[0] && raised(hottest[0].level)) return hottest[0];
  return (
    hottest.find((t) => PACKAGE.test(t.label)) ??
    hottest.find((t) => PROCESSOR.test(t.label)) ??
    hottest[0]
  );
}

/** A mount point by its last folder: "/srv/media" is "media". */
export const diskName = (path: string): string =>
  path.split(/[\\/]/).filter(Boolean).pop() ?? "System";

/** A disk's name: in full, or where space is short a shorter one that its reading below completes. */
function diskTitle(path: string, own: string | undefined, whole: boolean): string {
  if (path === "/" && !own) return whole ? "System disk" : "Disk";
  const name = own || diskName(path);
  return name.length > 14 && !whole ? "A disk" : name;
}

export interface Summary {
  level: Level;
  text: string;
}

/** The worst first. */
const inOrder = (found: Summary[]): Summary[] =>
  found.filter((f) => raised(f.level)).sort((a, b) => rank(b.level) - rank(a.level));

const worst = (found: Summary[]): Summary | null => {
  return inOrder(found)[0] ?? null;
};

/**
 * All that is wrong with the machine and won't pass by itself, the worst first; being busy isn't.
 * With `whole`, a disk goes by its full name.
 */
export function troubles(
  s: Snapshot,
  language: string,
  fahrenheit = false,
  names: Record<string, string> = {},
  whole = false,
): Summary[] {
  const found: Summary[] = [];
  const heat = mainTemperature(s.temperatures);
  const fullest = [...s.disks].sort((a, b) => b.percent - a.percent);
  if (heat)
    found.push({
      level: heat.level,
      text: `Hot, ${degrees(heat.value, language, fahrenheit)} ${fahrenheit ? "°F" : "°C"}`,
    });
  if (s.memory)
    found.push({
      level: fullness(s.memory.level),
      text: `Memory is ${percent(s.memory.percent, language)}% full`,
    });
  for (const disk of fullest)
    found.push({
      level: fullness(disk.level),
      text: `${diskTitle(disk.path, names[disk.path], whole)} is ${percent(disk.percent, language)}% full`,
    });
  return inOrder(found);
}

/** The most serious of its troubles. */
export const trouble = (...of: Parameters<typeof troubles>): Summary | null =>
  troubles(...of)[0] ?? null;

/** True once something has gone on for a while, and until it has been over for a moment. */
export class Lasting {
  private from = 0;
  private last: number | null = null;

  constructor(
    private least = 30,
    private gap = 15,
  ) {}

  see(at: number, on: boolean): void {
    if (!on) return;
    if (this.last == null || at - this.last > this.gap) this.from = at;
    this.last = at;
  }

  at(now: number): boolean {
    return this.last != null && now - this.last <= this.gap && this.last - this.from >= this.least;
  }
}

/** The machine's state in a few words: its most serious trouble, or that there is none. */
export function summarize(
  s: Snapshot,
  language: string,
  fahrenheit = false,
  names: Record<string, string> = {},
  whole = false,
): Summary {
  const wrong = trouble(s, language, fahrenheit, names, whole);
  const found: Summary[] = wrong ? [wrong] : [];
  if (s.cpu) found.push({ level: s.cpu.level, text: "Working hard" });
  for (const g of s.gpus) found.push({ level: g.level, text: "GPU working hard" });
  return worst(found) ?? { level: "ok", text: "All good" };
}

/** At most `max` bars for any number of cores; each stands for a run of them and shows the busiest. */
export function groupCores(cores: number[], max: number): number[] {
  if (cores.length <= max) return cores;
  const size = Math.ceil(cores.length / max);
  const bars: number[] = [];
  for (let i = 0; i < cores.length; i += size) bars.push(Math.max(...cores.slice(i, i + size)));
  return bars;
}

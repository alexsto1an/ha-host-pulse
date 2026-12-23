// Every number the card can show, by the id it has in the card's settings. `disk` and `temperature`
// pick the one that matters; `disk:/srv/media` or `temperature:Core 0` is that one.
import { degrees, load, memoryBrief, memoryOf, percent, storage } from "./format";
import {
  diskName,
  fullness,
  gpuName,
  mainDisk,
  mainGpu,
  mainTemperature,
  sensorName,
} from "./summary";
import type { Disk, Level, Limits, Snapshot } from "./types";

export interface Stat {
  id: string;
  label: string;
  value: number;
  text: string;
  unit: string;
  note: string;
  level: Level;
  /** What a full bar, and the top of the graph, stands for. */
  full: number;
  /** Its line in the graphs' points; null for what hardly moves. */
  series: string | null;
  limits?: Limits;
  /** The label where the whole one doesn't fit; none for a name of the user's own. */
  short?: string;
  /** The same for the note. */
  shortNote?: string;
  /** The notes that go with an earlier value, where they change with it. */
  noteAt?: (value: number) => { note: string; shortNote?: string };
}

export interface Wording {
  language: string;
  fahrenheit: boolean;
  /** The user's own names for disks, by path. */
  names: Record<string, string>;
}

export const KINDS = [
  "processor",
  "memory",
  "swap",
  "load",
  "disk",
  "temperature",
  "graphics",
  "graphics_memory",
  "graphics_temperature",
] as const;

const split = (id: string): [kind: string, which: string | null] => {
  const at = id.indexOf(":");
  return at < 0 ? [id, null] : [id.slice(0, at), id.slice(at + 1)];
};

export const isStat = (id: unknown): id is string =>
  typeof id === "string" && (KINDS as readonly string[]).includes(split(id)[0]);

export const isDisk = (id: string): boolean => split(id)[0] === "disk";

/** Whether it says how busy the machine is: high is no trouble then. */
export const isEffort = (id: string): boolean => ["processor", "graphics"].includes(split(id)[0]);

export const nameOf = (disk: Disk, names: Record<string, string>): string =>
  names[disk.path] || (disk.path === "/" ? "System" : diskName(disk.path));

/** The number with this id, or null when the machine doesn't have it. */
export function stat(id: string, s: Snapshot, w: Wording): Stat | null {
  const l = w.language;
  const [kind, which] = split(id);
  const share = { unit: "%", full: 100 };
  const heat = {
    unit: w.fahrenheit ? "°F" : "°C",
    full: 100,
  };
  switch (kind) {
    case "processor": {
      if (!s.cpu) return null;
      const { percent: value, level, limits, cores } = s.cpu;
      const note = cores.length === 1 ? "1 core" : `${cores.length} cores`;
      const text = percent(value, l);
      return {
        ...{ id, label: "Processor", short: SHORT[kind], value, text, note, level, limits },
        ...{ series: kind, ...share },
      };
    }
    case "memory":
    case "swap": {
      const from = s[kind];
      if (!from) return null;
      const { percent: value, used, total } = from;
      // swap stays full long after memory was short, so that alone is nothing to look into
      const level = kind === "swap" ? "ok" : fullness(from.level);
      const label = kind === "memory" ? "Memory" : "Swap";
      const notes = (bytes: number) => ({
        note: memoryOf(bytes, total, l),
        shortNote: memoryBrief(bytes, total, l),
      });
      const text = percent(value, l);
      return {
        ...{ id, label, short: SHORT[kind], value, text, level, ...notes(used) },
        ...{ series: kind, ...share },
        noteAt: (then) => notes(value ? (used * then) / value : used),
      };
    }
    case "load": {
      if (!s.load) return null;
      const value = s.load[0];
      const cores = s.cpu?.cores.length || 1;
      const count = `${cores} ${cores === 1 ? "core" : "cores"}`;
      const note = `${load(s.load[1], l)} over 5 min, ${count}`;
      const text = load(value, l);
      return {
        ...{ id, label: "Load", short: SHORT[kind], value, text, unit: "", note, level: "ok" },
        ...{ full: cores, series: kind, shortNote: count },
        noteAt: () => ({ note: count }),
      };
    }
    case "disk": {
      const disk = which ? s.disks.find((d) => d.path === which) : mainDisk(s.disks);
      if (!disk) return null;
      const own = w.names[disk.path];
      const label = own || (disk.path === "/" ? "Disk" : `Disk ${diskName(disk.path)}`);
      const short = own ? undefined : disk.path === "/" ? "Disk" : diskName(disk.path);
      const note = `${storage(disk.free, l)} free`;
      const value = disk.percent;
      const level = fullness(disk.level);
      const text = percent(value, l);
      return { id, label, short, value, text, note, level, series: null, ...share };
    }
    case "temperature": {
      const sensor = which
        ? s.temperatures.find((t) => t.label === which)
        : mainTemperature(s.temperatures);
      if (!sensor) return null;
      const { value, level } = sensor;
      return {
        ...{ id, label: "Temperature", short: SHORT[kind], value, ...heat },
        text: degrees(value, l, w.fahrenheit),
        ...{ note: which ?? sensorName(sensor.label), level },
        ...(!which && sensorName(sensor.label) !== sensor.label ? { shortNote: "CPU sensor" } : {}),
        series: `temperature:${sensor.label}`,
      };
    }
    default: {
      const gpu = which ? s.gpus.find((g) => g.id === which) : mainGpu(s.gpus);
      if (!gpu) return null;
      const base = {
        ...{ id, note: gpuName(gpu, s.gpus), level: gpu.level, short: SHORT[kind] },
        series: `${kind}:${gpu.id}`,
      };
      if (kind === "graphics" && gpu.percent != null) {
        const value = gpu.percent;
        return { ...base, label: "Graphics", value, text: percent(value, l), ...share };
      }
      if (kind === "graphics_memory" && gpu.memory_percent != null) {
        const value = gpu.memory_percent;
        const label = "Graphics memory";
        return { ...base, level: "ok", label, value, text: percent(value, l), ...share };
      }
      if (kind === "graphics_temperature" && gpu.temperature != null) {
        const value = gpu.temperature;
        const label = "Graphics temperature";
        const text = degrees(value, l, w.fahrenheit);
        return { ...base, level: "ok", label, value, text, ...heat };
      }
      return null;
    }
  }
}

/** Everything this machine can show, for the settings. */
export function available(s: Snapshot): string[] {
  const many = (kind: string, ids: string[]): string[] =>
    ids.length > 1 ? ids.map((i) => `${kind}:${i}`) : [];
  const ids = [
    ...KINDS,
    ...many(
      "disk",
      s.disks.map((d) => d.path),
    ),
    ...many(
      "temperature",
      s.temperatures.map((t) => t.label),
    ),
    ...["graphics", "graphics_memory", "graphics_temperature"].flatMap((k) =>
      many(
        k,
        s.gpus.map((g) => g.id),
      ),
    ),
  ];
  const plain: Wording = { language: "en", fahrenheit: false, names: {} };
  return ids.filter((id) => stat(id, s, plain));
}

/** For the top of a narrow column. */
export const SHORT: Record<string, string> = {
  processor: "CPU",
  memory: "RAM",
  swap: "Swap",
  load: "Load",
  disk: "Disk",
  temperature: "Temp",
  graphics: "GPU",
  graphics_memory: "VRAM",
  graphics_temperature: "GPU °",
};

/** What the settings call it. */
export function title(id: string, s: Snapshot | null): string {
  const [kind, which] = split(id);
  const names: Record<string, string> = {
    processor: "Processor",
    memory: "Memory",
    swap: "Swap",
    load: "Load",
    disk: "Disk",
    temperature: "Temperature",
    graphics: "Graphics",
    graphics_memory: "Graphics memory",
    graphics_temperature: "Graphics temperature",
  };
  const name = names[kind] ?? id;
  if (which != null) {
    const gpu = kind.startsWith("graphics") && s?.gpus.find((g) => g.id === which);
    return `${name}: ${gpu ? gpuName(gpu, s!.gpus) : which}`;
  }
  const several =
    (kind === "disk" && (s?.disks.length ?? 0) > 1) ||
    (kind === "temperature" && (s?.temperatures.length ?? 0) > 1);
  return several ? `${name} (picked for you)` : name;
}

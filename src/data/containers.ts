// The containers of one or more machines: a link to each, what a row says, and their order.
import { Feed } from "./feed";
import { duration, memory, rate, share } from "./format";
import type { Container, ContainersMessage, HostEntry, Level } from "./types";

/** One machine's own settings on the card; containers by their name. */
export interface MachineContainers {
  name?: string;
  hide?: string[];
  /** Ones that are fine when they don't run. */
  may_stop?: string[];
  names?: Record<string, string>;
}

/** One card's link to a machine's containers. */
export class ContainersLink extends Feed<ContainersMessage> {
  state: "connecting" | "live" | "offline" | "missing" = "connecting";
  /** The last known ones, also while the machine is offline. */
  containers: Container[] = [];
  /** Whether the machine has a container engine; null until it has told. */
  engine: boolean | null = null;

  constructor(changed: () => void) {
    super("subscribe_containers", changed);
  }

  protected receive(m: Extract<ContainersMessage, { type: "containers" }>): void {
    this.state = m.online ? "live" : "offline";
    this.engine = m.engine ?? this.engine;
    if (m.engine != null) this.containers = m.containers;
  }

  protected failed(): void {
    this.state = "missing";
  }
}

export interface ContainerRow {
  id: string;
  host: string;
  machine: string;
  name: string;
  container: Container;
  /** `off` is one that may be stopped; `waiting` one whose machine doesn't answer. */
  level: Level | "off" | "waiting";
  text: string;
}

/** How long it has been up. Glances 4 only has words for it. */
function up(c: Container, now: number, language: string): string {
  if (c.started) return `Up ${duration(Math.max(0, now - c.started), language)}`;
  if (!c.up) return "Running";
  if (/now|sec/.test(c.up)) return "Just started";
  if (c.up === "yesterday") return "Up since yesterday";
  return `Up ${c.up.replace(/\bmin(s?)\b/, "minute$1")}`;
}

/** Whether it uses nearly all the memory it is allowed. */
export const nearLimit = (c: Container): boolean =>
  c.limited && c.memory != null && !!c.memory_limit && c.memory / c.memory_limit >= 0.95;

/** What there is to say about one, and how serious it is. */
export function stateOf(
  c: Container,
  mayStop: boolean,
  now: number,
  language: string,
): Pick<ContainerRow, "level" | "text"> {
  if (c.status === "restarting") return { level: "critical", text: "Restarting" };
  if (c.status === "paused") return { level: mayStop ? "off" : "warning", text: "Paused" };
  if (!c.running) {
    const gone = c.stopped ? now - c.stopped : null;
    const text =
      gone == null
        ? "Stopped"
        : gone < 60
          ? "Stopped just now"
          : `Stopped ${duration(gone, language)} ago`;
    // One that never ran while somebody was looking is nothing new
    return { level: mayStop || gone == null ? "off" : "critical", text };
  }
  if (c.status === "unhealthy") return { level: "critical", text: "Unhealthy" };
  if (c.status === "starting") return { level: "ok", text: "Starting" };
  if (nearLimit(c)) return { level: "warning", text: "Almost out of memory" };
  return { level: "ok", text: up(c, now, language) };
}

export function rowsOf(
  host: HostEntry,
  link: Pick<ContainersLink, "state" | "containers"> | undefined,
  config: MachineContainers | undefined,
  now: number,
  language: string,
): ContainerRow[] {
  const machine = config?.name || host.name;
  return (link?.containers ?? [])
    .filter((c) => !config?.hide?.includes(c.name))
    .map((c) => ({
      id: `${host.id}/${c.name}`,
      host: host.id,
      machine,
      name: config?.names?.[c.name] || c.name,
      container: c,
      ...(link!.state === "live"
        ? stateOf(c, !!config?.may_stop?.includes(c.name), now, language)
        : { level: "waiting" as const, text: `${machine} is offline` }),
    }));
}

export const CONTAINER_STATS = ["processor", "memory", "network", "disk"] as const;
export type ContainerStat = (typeof CONTAINER_STATS)[number];
export const COLUMN: Record<ContainerStat, string> = {
  processor: "CPU",
  memory: "RAM",
  network: "Net/s",
  disk: "Disk/s",
};
export const STAT_TITLE: Record<ContainerStat, string> = {
  processor: "Processor",
  memory: "Memory",
  network: "Network, both ways",
  disk: "Disk activity, read and written",
};

const sum = (a: number | null, b: number | null): number | null =>
  a == null && b == null ? null : (a ?? 0) + (b ?? 0);

export function valueOf(stat: ContainerStat, c: Container): number | null {
  if (stat === "processor") return c.cpu;
  if (stat === "memory") return c.memory;
  return stat === "network" ? sum(c.rx, c.tx) : sum(c.read, c.write);
}

export interface ContainerNumber {
  value: number;
  text: string;
  unit: string;
  /** How full its bar is, from 0 to 1; null without one. */
  part: number | null;
}

/** One number of a container; null when Glances doesn't know it. */
export function numberOf(
  stat: ContainerStat,
  c: Container,
  language: string,
): ContainerNumber | null {
  const value = valueOf(stat, c);
  if (value == null) return null;
  if (stat === "processor")
    return { value, text: share(value, language), unit: "%", part: value / 100 };
  const [text, unit] =
    stat === "memory"
      ? (memory(value, language).split(" ") as [string, string])
      : rate(value, language);
  const part = stat === "memory" && c.memory_limit ? value / c.memory_limit : null;
  return { value, text, unit: unit.replace("/s", ""), part };
}

/** Seconds between changes of an order that follows the numbers. */
const RESORT = 30;

/** Sorts by a number, calmly: by its recent average, and only now and then. */
export class Sorter {
  private seen = new Map<string, { container: Container; mean: number }>();
  private last: string[] = [];
  private by = "";
  private at = 0;

  sort(
    rows: ContainerRow[],
    by: ContainerStat | "name",
    now: number,
    still: boolean,
  ): ContainerRow[] {
    const named = [...rows].sort((a, b) => a.name.localeCompare(b.name, undefined, NUMERIC));
    if (by === "name") return named;
    for (const { id, container } of rows) {
      const value = container.running ? (valueOf(by, container) ?? 0) : -1;
      const seen = this.by === by ? this.seen.get(id) : undefined;
      if (seen?.container === container) continue;
      const mean = seen && value >= 0 ? seen.mean + (value - seen.mean) * 0.25 : value;
      this.seen.set(id, { container, mean });
    }
    const same =
      this.by === by && rows.length === this.last.length && rows.every((r) => this.has(r.id));
    if (same && (still || now - this.at < RESORT))
      return this.last.map((id) => rows.find((r) => r.id === id)!);
    const mean = (r: ContainerRow): number => this.seen.get(r.id)!.mean;
    const sorted = named.sort((a, b) => mean(b) - mean(a));
    this.last = sorted.map((r) => r.id);
    this.by = by;
    this.at = now;
    return sorted;
  }

  private has(id: string): boolean {
    return this.last.includes(id);
  }
}

const NUMERIC = { numeric: true } as const;

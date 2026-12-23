// What happened to one or more machines: a link to each, what an entry says, and their order.
import { degrees, duration, percent } from "./format";
import { Feed } from "./feed";
import { diskName } from "./summary";
import type { EventsMessage, HostEntry, HostEvent, Level } from "./types";

/** What can be shown, as people choose it. */
export const EVENT_KINDS = [
  "offline",
  "restart",
  "container",
  "disk",
  "memory",
  "processor",
  "temperature",
  "power",
] as const;
export type EventKind = (typeof EVENT_KINDS)[number];
export const KIND_TITLE: Record<EventKind, string> = {
  offline: "Offline",
  restart: "Restarts",
  container: "Containers",
  disk: "Full disks",
  memory: "Full memory",
  processor: "Busy processor",
  temperature: "High temperature",
  power: "Power cuts and the UPS",
};

const powered = (e: HostEvent): boolean => e.kind.startsWith("battery");

export const kindOf = (e: HostEvent): EventKind =>
  e.kind === "stopped" || e.kind === "unhealthy" || e.kind === "restarting"
    ? "container"
    : powered(e)
      ? "power"
      : // Told as one when the machine was only away to start again
        restarted(e)
        ? "restart"
        : (e.kind as EventKind);

/** One machine's own settings on the card. */
export interface MachineEvents {
  name?: string;
  /** Offline is nothing to worry about. */
  often_off?: boolean;
  /** Containers, by name, and disks, by path, that are left out. */
  hide?: string[];
  names?: Record<string, string>;
}

/** One card's link to what happened to a machine. */
export class EventsLink extends Feed<EventsMessage> {
  state: "connecting" | "live" | "missing" = "connecting";
  events: HostEvent[] = [];
  /** Since when they are kept. */
  since: number | null = null;

  constructor(changed: () => void) {
    super("subscribe_events", changed);
  }

  protected receive(m: Extract<EventsMessage, { type: "events" }>): void {
    this.state = "live";
    this.events = m.events;
    this.since = m.since;
  }

  protected failed(): void {
    this.state = "missing";
  }
}

export interface Entry {
  id: string;
  host: string;
  machine: string;
  kind: EventKind;
  start: number;
  /** null while it goes on. */
  end: number | null;
  /** `past` is over, and `off` a machine that may be. */
  level: Level | "off" | "past";
  title: string;
  text: string;
  /** Whether the title already names the machine. */
  named: boolean;
  /** More than one when containers stopped together. */
  events: HostEvent[];
}

/** Longer than this, being away is worth more than having started again. */
const REBOOT = 15 * 60;
/** Containers that stop within this many seconds stopped together. */
const TOGETHER = 60;
const MANY = 3;

const restarted = (e: HostEvent): boolean =>
  e.kind === "offline" && !!e.booted && e.end != null && e.end - e.start < REBOOT;

const named = (e: HostEvent, config: MachineEvents | undefined): string =>
  config?.names?.[e.name!] || e.name!;

/** A disk as people would say it: "The system disk", "The media disk". */
export function diskTitle(path: string, own?: string): string {
  if (own) return own;
  if (path === "/") return "The system disk";
  return /^[A-Z]:/i.test(path)
    ? `Drive ${path.slice(0, 2).toUpperCase()}`
    : `The ${diskName(path)} disk`;
}

function titleOf(e: HostEvent, machine: string, config: MachineEvents | undefined): string {
  const is = e.end == null ? "is" : "was";
  switch (e.kind) {
    case "offline":
      if (restarted(e)) return `${machine} restarted`;
      return `${machine} ${is} ${config?.often_off ? "off" : "offline"}`;
    case "restart":
      return `${machine} restarted`;
    case "stopped":
      return `${named(e, config)} stopped`;
    case "unhealthy":
      return `${named(e, config)} ${is} unhealthy`;
    case "restarting":
      return `${named(e, config)} ${e.end == null ? "keeps" : "kept"} restarting`;
    case "disk":
      return `${diskTitle(e.name!, config?.names?.[e.name!])} ${is} almost full`;
    case "memory":
      return `${machine} ${is} almost out of memory`;
    case "processor":
      return `${machine} ${is} working hard`;
    case "temperature":
      return `${machine} ${is} hot`;
    case "battery":
      return `${e.name} ${is} on battery`;
    case "battery_low":
      return `${e.name} ${is} almost empty`;
    case "battery_old":
      return `${e.name} ${e.end == null ? "needs" : "needed"} a new battery`;
  }
}

/** How long it lasted: "for 8 minutes", "for 3 hours so far". */
function lasted(e: Pick<HostEvent, "start" | "end" | "before">, now: number, language: string) {
  const least = e.before ? "at least " : "";
  const long = duration(Math.max(0, (e.end ?? now) - e.start), language);
  return `for ${least}${long}${e.end == null ? " so far" : ""}`;
}

/** The highest it got, with its unit; empty when it isn't a matter of numbers. */
export const highest = (e: HostEvent, language: string, fahrenheit: boolean): string =>
  e.value == null || powered(e)
    ? ""
    : e.kind === "temperature"
      ? `${degrees(e.value, language, fahrenheit)} ${fahrenheit ? "°F" : "°C"}`
      : `${percent(e.value, language)}%`;

/** The least charge a UPS had left while it ran from its battery; empty when it didn't say. */
export const lowest = (e: HostEvent, language: string): string =>
  e.value == null || !powered(e) ? "" : `${percent(e.value, language)}%`;

function textOf(e: HostEvent, now: number, language: string, fahrenheit: boolean): string {
  if (e.kind === "restart") return "Away for a moment";
  if (restarted(e)) return `Away ${lasted(e, now, language)}`;
  if (e.gone) return "Never came back";
  const high = highest(e, language, fahrenheit);
  const long = lasted(e, now, language);
  const low = lowest(e, language);
  if (low) return `Down to ${low}, ${long}`;
  if (high) return `Up to ${high}, ${long}`;
  return long[0]!.toUpperCase() + long.slice(1);
}

function levelOf(e: HostEvent, config: MachineEvents | undefined): Entry["level"] {
  if (e.kind === "offline" && config?.often_off) return e.end == null ? "off" : "past";
  if (e.end != null) return "past";
  if (e.kind === "battery_old") return "warning";
  // A busy machine is doing its job
  return e.kind === "processor" ? "ok" : "critical";
}

export interface EventWording {
  language: string;
  fahrenheit: boolean;
}

/** A machine's entries, the newest first. Containers that stopped together are one. */
export function entriesOf(
  host: HostEntry,
  events: HostEvent[],
  config: MachineEvents | undefined,
  kinds: readonly EventKind[],
  now: number,
  { language, fahrenheit }: EventWording,
): Entry[] {
  const machine = config?.name || host.name;
  const shown = events
    .filter((e) => kinds.includes(kindOf(e)) && !(e.name && config?.hide?.includes(e.name)))
    .sort((a, b) => a.start - b.start);
  const entries: Entry[] = [];
  const told = new Set<HostEvent>();
  for (const e of shown) {
    if (told.has(e)) continue;
    const together =
      e.kind === "stopped"
        ? shown.filter(
            (o) => o.kind === "stopped" && o.start >= e.start && o.start - e.start <= TOGETHER,
          )
        : [];
    const entry = {
      host: host.id,
      machine,
      kind: kindOf(e),
      start: e.start,
    };
    if (together.length < MANY) {
      entries.push({
        ...entry,
        id: `${host.id}/${e.kind}/${e.name ?? ""}/${e.start}`,
        end: e.end,
        level: levelOf(e, config),
        title: titleOf(e, machine, config),
        text: textOf(e, now, language, fahrenheit),
        named: !e.name || powered(e),
        events: [e],
      });
      continue;
    }
    together.forEach((o) => told.add(o));
    const still = together.filter((o) => o.end == null).length;
    const end = still ? null : Math.max(...together.map((o) => o.end!));
    const long = lasted({ start: e.start, end, before: false }, now, language);
    entries.push({
      ...entry,
      id: `${host.id}/together/${e.start}`,
      end,
      level: still ? "critical" : "past",
      title: `${together.length} containers stopped`,
      text:
        still && still < together.length
          ? `${still} still stopped`
          : long[0]!.toUpperCase() + long.slice(1),
      named: false,
      events: together,
    });
  }
  return entries.sort((a, b) => b.start - a.start || a.title.localeCompare(b.title));
}

/** How far apart machines can hear of the same thing from their UPS. */
const SAME = 90;

/** One entry for what a UPS did, however many machines it feeds: they all heard of it. */
export function shared(entries: Entry[]): Entry[] {
  const found: Entry[] = [];
  for (const entry of entries) {
    const one = entry.events[0]!;
    const first =
      entry.kind === "power" &&
      found.find((o) => {
        const other = o.events[0]!;
        return (
          other.kind === one.kind &&
          other.name === one.name &&
          Math.abs(other.start - one.start) <= SAME
        );
      });
    if (!first) {
      found.push(entry);
      continue;
    }
    first.machine = `${first.machine}, ${entry.machine}`;
  }
  return found;
}

export interface Section {
  /** `now` for what goes on, otherwise the day as 2026-12-17. */
  id: string;
  start: number;
  entries: Entry[];
}

/** What goes on first, then a section per day. `day` says which one a time belongs to. */
export function sections(
  entries: Entry[],
  ongoingFirst: boolean,
  day: (time: number) => string,
): Section[] {
  const found: Section[] = [];
  const add = (id: string, entry: Entry): void => {
    const last = found.at(-1);
    if (last?.id === id) last.entries.push(entry);
    else found.push({ id, start: entry.start, entries: [entry] });
  };
  const sorted = [...entries].sort((a, b) => b.start - a.start || a.title.localeCompare(b.title));
  const ongoing = (e: Entry): boolean => ongoingFirst && e.end == null;
  // What is wrong before what is only so
  const now = sorted.filter(ongoing);
  for (const e of now) if (e.level === "critical") add("now", e);
  for (const e of now) if (e.level !== "critical") add("now", e);
  for (const e of sorted) if (!ongoing(e)) add(day(e.start), e);
  return found;
}

/** The first so many, over all sections. */
export function firstOf(all: Section[], limit: number): Section[] {
  if (!limit) return all;
  let left = limit;
  return all.flatMap((s) => {
    const entries = s.entries.slice(0, left);
    left -= entries.length;
    return entries.length ? [{ ...s, entries }] : [];
  });
}

/** How eventful it was: "3 in the last 24 hours", "Quiet for 3 days". */
export function eventful(
  entries: Entry[],
  since: number | null,
  now: number,
  language: string,
): string {
  const recent = entries.filter((e) => e.start > now - 86400).length;
  if (recent) return `${recent} in the last 24 hours`;
  const last = Math.max(since ?? 0, ...entries.map((e) => (e.level === "past" ? e.end! : e.start)));
  if (!last) return "";
  const quiet = entries.some((e) => e.end == null) ? "Nothing new" : "Quiet";
  return `${quiet} for ${duration(now - last, language)}`;
}

/** One entry's place in the picture of these days; all but the lane from 0 to 1. */
export interface Mark {
  entry: Entry;
  from: number;
  to: number;
  lane: number;
}

const LANES = 3;

/** Where each entry goes in a picture of the time since `from`. Ones that overlap get a lane each. */
export function marks(entries: Entry[], from: number, now: number, least = 0.016): Mark[] {
  const at = (t: number): number => Math.min(1, Math.max(0, (t - from) / (now - from)));
  const ends: number[] = [];
  return [...entries]
    .sort((a, b) => a.start - b.start)
    .map((entry) => {
      const to = Math.max(least, at(entry.end ?? now));
      const start = Math.min(at(entry.start), to - least);
      const free = ends.findIndex((end) => end + least / 2 <= start);
      const lane =
        free >= 0 ? free : ends.length < LANES ? ends.length : ends.indexOf(Math.min(...ends));
      ends[lane] = Math.max(ends[lane] ?? 0, to);
      return { entry, from: start, to, lane };
    });
}

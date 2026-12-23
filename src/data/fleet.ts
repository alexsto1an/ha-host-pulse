// Many machines at once: a link to each, what its row says, and the order of the rows.
import { DOMAIN } from "../const";
import type { HomeAssistant } from "../ha/types";
import { duration } from "./format";
import type { HostLink } from "./host";
import { listen } from "./listen";
import type { Wording } from "./stats";
import { raised, summarize, trouble } from "./summary";
import { powerTrouble } from "./power";
import type { Disk, HostEntry, Level, PowerUnit, Snapshot } from "./types";

/** One machine's own settings on the card. */
export interface MachineConfig {
  name?: string;
  /** Paths of the disks that count; all of them when left out. */
  disks?: string[];
  /** Offline is nothing to worry about. */
  often_off?: boolean;
}

interface Link {
  follow(hass: HomeAssistant, host: string): void;
  leave(): void;
}

/** A link per machine, and the list of machines Home Assistant has. */
export class FleetLink<L extends Link> {
  /** Sorted by name; null until Home Assistant has told. */
  hosts: HostEntry[] | null = null;
  missing = false;
  readonly links = new Map<string, L>();

  private connection: HomeAssistant["connection"] | null = null;
  private stop: (() => void) | null = null;

  /** `link` makes the link to one machine. */
  constructor(
    private changed: () => void,
    private link: () => L,
  ) {}

  /** Follows these machines, or every one there is. */
  follow(hass: HomeAssistant, chosen: string[] | undefined): void {
    if (!this.stop || hass.connection !== this.connection) {
      this.stop?.();
      this.connection = hass.connection;
      this.stop = listen<{ hosts: HostEntry[] }>(
        hass.connection,
        { type: `${DOMAIN}/subscribe_hosts` },
        ({ hosts }) => {
          this.missing = false;
          this.hosts = [...hosts].sort((a, b) =>
            a.name.localeCompare(b.name, undefined, { numeric: true }),
          );
          this.changed();
        },
        () => {
          this.missing = true;
          this.changed();
        },
      );
    }
    const ids = this.chosen(chosen).map((h) => h.id);
    for (const [id, link] of this.links)
      if (!ids.includes(id)) {
        link.leave();
        this.links.delete(id);
      }
    for (const id of ids) {
      let link = this.links.get(id);
      if (!link) this.links.set(id, (link = this.link()));
      link.follow(hass, id);
    }
  }

  /** The machines to show, in the order asked for. Ones that were removed are left out. */
  chosen(ids: string[] | undefined): HostEntry[] {
    const all = this.hosts ?? [];
    return ids?.length ? ids.flatMap((id) => all.find((h) => h.id === id) ?? []) : all;
  }

  leave(): void {
    this.stop?.();
    this.stop = null;
    for (const link of this.links.values()) link.leave();
  }
}

/** The disks that count for a machine. */
export const countedDisks = (disks: Disk[], config: MachineConfig | undefined): Disk[] =>
  config?.disks?.length ? disks.filter((d) => config.disks!.includes(d.path)) : disks;

interface Ranked {
  id: string;
  level: Level | "off" | "waiting";
}

export interface Row extends Ranked {
  name: string;
  /** `off` is a machine that may be; `waiting` one that hasn't said anything yet. */
  level: Level | "off" | "waiting";
  text: string;
  /** What it last said, without the disks that don't count; null when that is no longer true. */
  snapshot: Snapshot | null;
}

export function rowOf(
  host: HostEntry,
  link: Pick<HostLink, "state" | "snapshot" | "since"> | undefined,
  config: MachineConfig | undefined,
  w: Wording,
  now: number,
  /** The UPS that feeds it. */
  unit: PowerUnit | null = null,
): Row {
  const row = { id: host.id, name: config?.name || host.name, snapshot: null };
  if (!link || link.state === "connecting") return { ...row, level: "waiting", text: "Waiting" };
  if (link.state === "missing") return { ...row, level: "waiting", text: "Not available" };
  if (link.state === "offline") {
    if (config?.often_off) return { ...row, level: "off", text: "Off" };
    const gone = link.since ? now - link.since : 0;
    const text = gone < 60 ? "Offline" : `Offline for ${duration(gone, w.language)}`;
    return { ...row, level: "critical", text };
  }
  const s = link.snapshot!;
  const snapshot = { ...s, disks: countedDisks(s.disks, config) };
  // A busy machine is doing its job: said, but nothing to look into
  const worst = trouble(snapshot, w.language, w.fahrenheit, w.names);
  const cut = powerTrouble(unit, w.language);
  if (cut && (cut.level === "critical" || worst?.level !== "critical"))
    return { ...row, ...cut, snapshot };
  if (worst) return { ...row, ...worst, snapshot };
  const all = summarize(snapshot, w.language, w.fahrenheit, w.names);
  const up = s.uptime == null ? all.text : `Up ${duration(s.uptime, w.language)}`;
  return { ...row, level: "ok", text: raised(all.level) ? all.text : up, snapshot };
}

const RANK: Record<Ranked["level"], number> = {
  critical: 2,
  warning: 1,
  careful: 0,
  ok: 0,
  waiting: 0,
  off: -1,
};

export const needsAttention = (row: Pick<Ranked, "level">): boolean => RANK[row.level] > 0;

/** The state of all of them in a few words. */
export function overall(rows: Pick<Ranked, "level">[]): { level: Level; text: string } {
  const bad = rows.filter(needsAttention);
  if (!bad.length) return { level: "ok", text: "All good" };
  const level = bad.some((r) => r.level === "critical") ? "critical" : "warning";
  return { level, text: bad.length === 1 ? "1 needs attention" : `${bad.length} need attention` };
}

/** Seconds a machine stays up in the list after its trouble ended, so it doesn't go up and down. */
const SETTLE = 30;

/** Trouble first, and otherwise the order they came in. */
export class Order<R extends Ranked> {
  private last: string[] = [];
  private held = new Map<string, { rank: number; at: number }>();

  /** With `still`, rows stay where they are: somebody is about to tap one. */
  arrange(rows: R[], now: number, still: boolean): R[] {
    for (const row of rows) {
      const rank = RANK[row.level];
      const held = this.held.get(row.id);
      if (!held || rank >= held.rank || held.rank <= 0 || now - held.at >= SETTLE)
        this.held.set(row.id, { rank, at: now });
    }
    const rank = (r: R): number => this.held.get(r.id)!.rank;
    const same = rows.length === this.last.length && rows.every((r) => this.last.includes(r.id));
    const sorted =
      still && same
        ? this.last.map((id) => rows.find((r) => r.id === id)!)
        : [...rows].sort((a, b) => rank(b) - rank(a));
    this.last = sorted.map((r) => r.id);
    return sorted;
  }
}

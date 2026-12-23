// The card's settings: what can be set, what they are when they aren't, and which are wrong.
import { isDisk, isStat } from "../data/stats";
import type { Disk } from "../data/types";
import type { CardConfig } from "../ha/types";

/** The card from top to bottom. */
export const SECTIONS = {
  header: "Name and state",
  graph: "Main graph",
  stats: "Numbers",
  disks: "Disks",
  power: "UPS",
  network: "Network",
  disk_activity: "Disk activity",
  running: "What's running",
} as const;

export type Section = keyof typeof SECTIONS;

export const ALL_SECTIONS = Object.keys(SECTIONS) as Section[];
export const STATS = ["processor", "memory", "disk", "temperature", "graphics"];
export const MAIN = "processor";

const some = <T>(list: T[] | undefined): T[] | undefined => (list?.length ? list : undefined);

/** The disks to show, in the order asked for; all of them when nothing was. */
export function chosenDisks(config: CardConfig, disks: Disk[]): Disk[] {
  const paths = some(config.disks);
  if (!paths) return disks;
  return paths.flatMap((path) => disks.find((d) => d.path === path) ?? []);
}

/** The sections to show. Left to itself the card lists disks only when there are several. */
export function chosenSections(config: CardConfig, disks: Disk[]): Section[] {
  const sections = some(config.sections) as Section[] | undefined;
  return sections ?? ALL_SECTIONS.filter((s) => s !== "disks" || disks.length > 1);
}

/**
 * The numbers to show. Left to itself the card doesn't repeat a disk that is in the list, or the
 * number in the graph.
 */
export function chosenStats(config: CardConfig, disks: Disk[]): string[] {
  const sections = chosenSections(config, disks);
  const listed = disks.length > 0 && sections.includes("disks");
  const graph = sections.includes("graph") ? (config.main ?? MAIN) : null;
  return some(config.stats) ?? STATS.filter((s) => s !== graph && !(listed && isDisk(s)));
}

/** What the card shows on a machine with these disks; the editor and the card both go by it. */
export function resolve(config: CardConfig, all: Disk[]) {
  const disks = chosenDisks(config, all);
  return { disks, sections: chosenSections(config, disks), stats: chosenStats(config, disks) };
}

/**
 * The numbers beside the main one. The one tapped goes up to the graph, and the one that was there
 * takes its place, so there are always as many.
 */
export function swap(stats: string[], main: string, lead: string): string[] {
  const placed = stats.map((id) => (id === lead ? main : id));
  return [...new Set(placed)].filter((id) => id !== lead);
}

/** Throws, in words for the person writing the settings. */
export function check(config: CardConfig): void {
  const list = (name: "sections" | "stats" | "disks"): string[] => {
    const value: unknown = config[name];
    if (value == null) return [];
    if (!Array.isArray(value) || value.some((v) => typeof v !== "string"))
      throw new Error(`${name} must be a list`);
    return value as string[];
  };
  if (config.host != null && typeof config.host !== "string")
    throw new Error("host must be the id of a machine");
  list("disks");
  for (const s of list("sections"))
    if (!(s in SECTIONS))
      throw new Error(`There is no section "${s}". There are: ${ALL_SECTIONS.join(", ")}`);
  for (const s of list("stats")) if (!isStat(s)) throw new Error(`There is no number "${s}"`);
  if (config.main != null && (!isStat(config.main) || isDisk(config.main)))
    throw new Error(`"${String(config.main)}" can't be the main graph`);
}

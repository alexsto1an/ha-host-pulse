// The containers card's settings.
import { CONTAINER_STATS, type ContainerStat, type MachineContainers } from "../data/containers";

export interface ContainersConfig {
  type: string;
  title?: string;
  /** `tiles` are two or more beside each other; `line` is one line that opens the list. */
  view?: "list" | "tiles" | "line";
  /** Config entries of the machines whose containers to show; every machine when left out. */
  hosts?: string[];
  /** The numbers of each one. */
  stats?: ContainerStat[];
  sort?: ContainerStat | "name";
  /** Whether the ones with trouble go to the top. */
  trouble_first?: boolean;
  /** Whether each machine has its own heading. */
  group?: boolean;
  /** How many to show, per machine when grouped; the popup has all. 0 is no limit. */
  limit?: number;
  /** Settings for single machines, by config entry. */
  machines?: Record<string, MachineContainers>;
  color?: string;
}

export const CONTAINERS_TITLE = "Containers";
export const DEFAULT_STATS: ContainerStat[] = ["processor", "memory"];
export const DEFAULT_SORT: ContainerStat = "processor";
export const DEFAULT_LIMIT = 8;
/** More don't fit beside a name. */
export const MOST_STATS = 3;

export const containerStats = (config: ContainersConfig): ContainerStat[] =>
  (config.stats?.length ? config.stats : DEFAULT_STATS).slice(0, MOST_STATS);

const VIEWS = ["list", "tiles", "line"];

/** Throws, in words for the person writing the settings. */
export function checkContainers(config: ContainersConfig): void {
  const list = (value: unknown, name: string): void => {
    if (value != null && (!Array.isArray(value) || value.some((v) => typeof v !== "string")))
      throw new Error(`${name} must be a list`);
  };
  const object = (value: unknown): boolean => typeof value === "object" && !Array.isArray(value);
  const { view, sort, limit, machines } = config;
  list(config.hosts, "hosts");
  list(config.stats, "stats");
  if (view != null && !VIEWS.includes(view))
    throw new Error(`view must be list, tiles or line, not "${String(view)}"`);
  const stats: readonly string[] = CONTAINER_STATS;
  for (const s of config.stats ?? [])
    if (!stats.includes(s)) throw new Error(`There is no number "${s}"`);
  if (sort != null && sort !== "name" && !stats.includes(sort))
    throw new Error(`sort must be name or a number, not "${String(sort)}"`);
  if (limit != null && !(Number.isInteger(limit) && limit >= 0))
    throw new Error("limit must be a whole number; 0 shows all");
  if (machines != null && !object(machines))
    throw new Error("machines must have the settings of each machine under its id");
  for (const m of Object.values(machines ?? {})) {
    list(m?.hide, "hide");
    list(m?.may_stop, "may_stop");
    if (m?.names != null && !object(m.names))
      throw new Error("names must have the new name of each container under its own");
  }
}

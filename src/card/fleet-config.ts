// The fleet card's settings.
import type { MachineConfig } from "../data/fleet";
import { isStat } from "../data/stats";

export interface FleetConfig {
  type: string;
  title?: string;
  /** `line` is one line that opens the list in a popup. */
  view?: "list" | "line";
  /** Config entries of the machines to show, in order; every machine when left out. */
  hosts?: string[];
  /** The numbers on each row. */
  stats?: string[];
  /** Whether a row has a line of the last two minutes. */
  graph?: boolean;
  /** Whether machines with trouble go to the top. */
  trouble_first?: boolean;
  /** Settings for single machines, by config entry. */
  machines?: Record<string, MachineConfig>;
  color?: string;
}

export const TITLE = "Machines";
export const FLEET_STATS = ["processor", "memory", "disk"];
/** More don't fit beside a name. */
export const MAX_STATS = 4;

export const fleetStats = (config: FleetConfig): string[] =>
  (config.stats?.length ? config.stats : FLEET_STATS).slice(0, MAX_STATS);

/** Throws, in words for the person writing the settings. */
export function checkFleet(config: FleetConfig): void {
  const { view, machines } = config;
  for (const name of ["hosts", "stats"] as const) {
    const value: unknown = config[name];
    if (value != null && (!Array.isArray(value) || value.some((v) => typeof v !== "string")))
      throw new Error(`${name} must be a list`);
  }
  if (view != null && view !== "list" && view !== "line")
    throw new Error(`view must be list or line, not "${String(view)}"`);
  for (const s of config.stats ?? []) if (!isStat(s)) throw new Error(`There is no number "${s}"`);
  if (machines != null && (typeof machines !== "object" || Array.isArray(machines)))
    throw new Error("machines must have the settings of each machine under its id");
  for (const m of Object.values(machines ?? {}))
    if (m?.disks != null && !Array.isArray(m.disks)) throw new Error("disks must be a list");
}

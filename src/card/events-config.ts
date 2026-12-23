// The events card's settings.
import { EVENT_KINDS, type EventKind, type MachineEvents } from "../data/events";

export interface EventsConfig {
  type: string;
  title?: string;
  /** `line` is one line that opens the list in a popup. */
  view?: "list" | "line";
  /** Config entries of the machines; every machine when left out. */
  hosts?: string[];
  /** The kinds to show. */
  events?: EventKind[];
  /** How many days back. */
  days?: number;
  /** How many to show; the popup has all. 0 is no limit. */
  limit?: number;
  /** Whether what still goes on is at the top. */
  ongoing_first?: boolean;
  /** Settings for single machines, by config entry. */
  machines?: Record<string, MachineEvents>;
}

export const EVENTS_TITLE = "What happened";
export const DEFAULT_DAYS = 7;
/** They aren't kept for longer. */
export const MOST_DAYS = 30;
export const DEFAULT_EVENTS_LIMIT = 8;

export const eventKinds = (config: EventsConfig): readonly EventKind[] =>
  config.events?.length ? config.events : EVENT_KINDS;

/** Throws, in words for the person writing the settings. */
export function checkEvents(config: EventsConfig): void {
  const list = (value: unknown, name: string): void => {
    if (value != null && (!Array.isArray(value) || value.some((v) => typeof v !== "string")))
      throw new Error(`${name} must be a list`);
  };
  const object = (value: unknown): boolean => typeof value === "object" && !Array.isArray(value);
  const { view, days, limit, machines } = config;
  list(config.hosts, "hosts");
  list(config.events, "events");
  if (view != null && view !== "list" && view !== "line")
    throw new Error(`view must be list or line, not "${String(view)}"`);
  const kinds: readonly string[] = EVENT_KINDS;
  for (const e of config.events ?? [])
    if (!kinds.includes(e)) throw new Error(`There is no event "${e}"`);
  if (days != null && !(Number.isInteger(days) && days >= 1 && days <= MOST_DAYS))
    throw new Error(`days must be a whole number from 1 to ${MOST_DAYS}`);
  if (limit != null && !(Number.isInteger(limit) && limit >= 0))
    throw new Error("limit must be a whole number; 0 shows all");
  if (machines != null && !object(machines))
    throw new Error("machines must have the settings of each machine under its id");
  for (const m of Object.values(machines ?? {})) {
    list(m?.hide, "hide");
    if (m?.names != null && !object(m.names))
      throw new Error("names must have the new name of each container or disk under its own");
  }
}

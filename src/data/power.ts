// The UPS units Home Assistant's NUT integration has, and what one says in words.
import { DOMAIN } from "../const";
import type { HomeAssistant } from "../ha/types";
import { duration, percent } from "./format";
import { listen } from "./listen";
import type { Level, PowerUnit } from "./types";

/** One card's link to the units. */
export class PowerLink {
  /** Sorted by name; null until Home Assistant has told. */
  units: PowerUnit[] | null = null;
  missing = false;

  private connection: HomeAssistant["connection"] | null = null;
  private stop: (() => void) | null = null;

  constructor(private changed: () => void) {}

  follow(hass: HomeAssistant): void {
    if (this.stop && hass.connection === this.connection) return;
    this.leave();
    this.connection = hass.connection;
    this.stop = listen<{ units: PowerUnit[] }>(
      hass.connection,
      { type: `${DOMAIN}/subscribe_power` },
      ({ units }) => {
        this.missing = false;
        this.units = units;
        this.changed();
      },
      () => {
        this.missing = true;
        this.changed();
      },
    );
  }

  leave(): void {
    this.stop?.();
    this.stop = null;
  }

  /** The unit that feeds a machine, if it was said which. */
  feeding(host: string | undefined): PowerUnit | null {
    return (host && this.units?.find((u) => u.feeds.includes(host))) || null;
  }

  /** The unit with this id; without one, the only unit there is. */
  unit(id: string | undefined): PowerUnit | null {
    const all = this.units ?? [];
    return (id ? all.find((u) => u.id === id) : all.length === 1 ? all[0] : null) ?? null;
  }
}

export interface PowerState {
  /** `off` when nothing is known, or it is switched off. */
  level: Level | "off";
  text: string;
  /** Running from its battery. */
  battery: boolean;
}

/** What a unit is up to, the most serious thing first. The words in `status` are NUT's own. */
export function powerState(unit: Pick<PowerUnit, "status">): PowerState {
  const { status } = unit;
  if (!status) return { level: "off", text: "No reading", battery: false };
  const is = (word: string): boolean => status.includes(word);
  const battery = is("OB");
  if (is("FSD")) return { level: "critical", text: "Shutting down", battery };
  if (battery && is("LB")) return { level: "critical", text: "Battery almost empty", battery };
  if (battery) return { level: "warning", text: "On battery", battery };
  if (is("OFF")) return { level: "off", text: "Switched off", battery };
  if (is("OVER")) return { level: "warning", text: "Overloaded", battery };
  if (is("RB")) return { level: "warning", text: "Needs a new battery", battery };
  if (is("LB")) return { level: "warning", text: "Battery almost empty", battery };
  if (is("BYPASS")) return { level: "careful", text: "On bypass", battery };
  if (is("CHRG")) return { level: "ok", text: "On mains, charging", battery };
  return { level: "ok", text: "On mains", battery };
}

/** How long the battery lasts, as the unit reckons: "12 minutes"; empty when it doesn't say. */
export const timeLeft = (
  unit: Pick<PowerUnit, "runtime" | "runtime_estimated">,
  language: string,
): string =>
  unit.runtime == null
    ? ""
    : `${unit.runtime_estimated ? "about " : ""}${duration(unit.runtime, language)}`;

/** The state with what matters most about it: "On battery, 12 minutes left". */
export function powerText(unit: PowerUnit, language: string): string {
  const { text, battery } = powerState(unit);
  if (!battery) return text;
  const left = timeLeft(unit, language);
  if (left) return `${text}, ${left} left`;
  if (unit.charge == null) return text;
  return `${text}, ${unit.estimated ? "about " : ""}${percent(unit.charge, language)}%`;
}

/** What a machine should say about its unit: only what calls for attention. */
export function powerTrouble(
  unit: PowerUnit | null,
  language: string,
): { level: Level; text: string } | null {
  if (!unit) return null;
  const { level, battery } = powerState(unit);
  if (level !== "warning" && level !== "critical") return null;
  // What is wrong with the unit itself is the unit's to say, not each machine's
  return battery ? { level, text: powerText(unit, language) } : null;
}

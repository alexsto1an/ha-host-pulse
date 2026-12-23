// The parts of Home Assistant's frontend the card uses.
export interface HomeAssistant {
  connection: {
    subscribeMessage<T>(
      callback: (message: T) => void,
      message: { type: string; [key: string]: unknown },
    ): Promise<() => void | Promise<void>>;
  };
  callWS<T>(message: { type: string; [key: string]: unknown }): Promise<T>;
  locale: { language: string; time_format?: string; time_zone?: string };
  user?: { is_admin?: boolean };
  config?: { time_zone?: string; unit_system?: { temperature?: string } };
  devices?: Record<string, { id: string; identifiers?: [string, string][] }>;
  themes?: unknown;
  selectedTheme?: unknown;
}

export interface CardConfig {
  type: string;
  /** The integration's config entry. Left out, the only machine there is. */
  host?: string;
  name?: string;
  /** The parts to show, from top to bottom. */
  sections?: string[];
  /** The number in the main graph. */
  main?: string;
  /** The numbers below it. */
  stats?: string[];
  /** Paths of the disks to show; the others don't count for the machine's state. */
  disks?: string[];
  /** Own names for disks, by path. */
  names?: Record<string, string>;
  cores?: boolean;
  /** Being off is nothing to worry about. */
  often_off?: boolean;
  color?: string;
}

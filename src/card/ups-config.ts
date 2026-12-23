// The UPS card's settings.
export interface UpsConfig {
  type: string;
  /** The unit's device in Home Assistant. Left out, the only unit there is. */
  ups?: string;
  name?: string;
  /** Whether it says which machines it feeds. */
  feeds?: boolean;
  color?: string;
}

/** Throws, in words for the person writing the settings. */
export function checkUps(config: UpsConfig): void {
  if (config.ups != null && typeof config.ups !== "string")
    throw new Error("ups must be the id of a UPS");
  if (config.feeds != null && typeof config.feeds !== "boolean")
    throw new Error("feeds must be true or false");
}

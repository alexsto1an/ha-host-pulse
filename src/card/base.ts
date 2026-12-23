// What the cards have in common: the theme, springs, still motion, and the user's units.
import { html, LitElement, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import type { Wording } from "../data/stats";
import { followTheme, onThemeChange, prefersReducedMotion } from "../ha/theme";
import type { HomeAssistant } from "../ha/types";
import { springVars } from "../motion/springs";

export const CHEVRON = html`<svg viewBox="0 0 16 16" aria-hidden="true">
  <path d="m6 4 4 4-4 4" />
</svg>`;
export const BACK = html`<svg viewBox="0 0 16 16" aria-hidden="true">
  <path d="m10 4-4 4 4 4" />
</svg>`;
export const CLOSE = html`<svg viewBox="0 0 16 16" aria-hidden="true">
  <path d="m4 4 8 8M12 4l-8 8" />
</svg>`;

/** A colour from Home Assistant's picker: one of its own names, or any CSS colour. */
export const cssColour = (colour: string): string =>
  /^[a-z-]+$/.test(colour) ? `var(--${colour}-color, ${colour})` : colour;

export abstract class PulseCard<C extends { type: string; color?: string }> extends LitElement {
  @property({ attribute: false }) hass?: HomeAssistant;
  @state() protected config?: C;
  private stopTheme: (() => void) | null = null;

  /** Subscribes to what the card shows; called often, and cheap when nothing changed. */
  protected abstract follow(hass: HomeAssistant, config: C): void;

  protected take(config: C): void {
    this.config = config;
    if (config.color) this.style.setProperty("--hp-accent", cssColour(config.color));
    else this.style.removeProperty("--hp-accent");
  }

  override connectedCallback(): void {
    super.connectedCallback();
    for (const [k, v] of Object.entries(springVars())) this.style.setProperty(k, v);
    const reflect = (): void => void this.toggleAttribute("reduced", prefersReducedMotion());
    reflect();
    this.stopTheme = onThemeChange(reflect);
    this.requestUpdate();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.stopTheme?.();
  }

  // Home Assistant hands over a new `hass` with every state change anywhere; the cards' own data
  // comes from their subscriptions, so only a few of those matter.
  protected override shouldUpdate(changed: PropertyValues): boolean {
    if (this.hass && this.config) {
      followTheme(this.hass);
      if (this.isConnected) this.follow(this.hass, this.config);
    }
    const before = changed.get("hass") as HomeAssistant | undefined;
    return !(changed.size === 1 && before && before.locale === this.hass?.locale);
  }

  protected get language(): string {
    return this.hass?.locale.language ?? "en";
  }

  protected get fahrenheit(): boolean {
    return !!this.hass?.config?.unit_system?.temperature?.includes("F");
  }

  protected get wording(): Wording {
    return { language: this.language, fahrenheit: this.fahrenheit, names: {} };
  }
}

// What the cards take from the page, read once each time the theme or dark mode changes: whether to
// still motion. That is the system's setting, or the theme's animation durations, which Home
// Assistant shortens to 1 ms with reduced motion and a theme can shorten itself.

let query: MediaQueryList | undefined;
let still = false;
const listeners = new Set<() => void>();

function systemQuery(): MediaQueryList | undefined {
  if (!query && typeof matchMedia === "function") {
    query = matchMedia("(prefers-reduced-motion: reduce)");
    query.addEventListener?.("change", readTheme);
  }
  return query;
}

export const prefersReducedMotion = (): boolean => still || !!systemQuery()?.matches;

const ms = (v: string): number => {
  const n = parseFloat(v);
  return !isFinite(n) ? 0 : v.trim().endsWith("ms") ? n : n * 1000;
};

/** Reads the theme from the page's root and tells every card. */
export function readTheme(): void {
  const v = getComputedStyle(document.documentElement)
    .getPropertyValue("--ha-animation-duration-slow")
    .trim();
  still = v !== "" && ms(v) <= 1;
  listeners.forEach((f) => f());
}

let lastThemes: unknown = listeners;
let lastSelected: unknown = listeners;

/** Reads the theme again when Home Assistant changes it; cheap until then. */
export function followTheme(hass: { themes?: unknown; selectedTheme?: unknown }): void {
  if (hass.themes === lastThemes && hass.selectedTheme === lastSelected) return;
  lastThemes = hass.themes;
  lastSelected = hass.selectedTheme;
  // Home Assistant applies a new theme to the page after handing cards the new hass
  requestAnimationFrame(readTheme);
}

/** Calls back after the theme was read again; returns the unsubscribe. */
export function onThemeChange(callback: () => void): () => void {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

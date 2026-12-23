// Home Assistant's own form, which the cards' editors are made of.
export interface Field {
  name: string;
  [key: string]: unknown;
}

declare global {
  interface Window {
    loadCardHelpers?: () => Promise<{
      createCardElement(config: object): HTMLElement;
    }>;
  }
}

/** Home Assistant loads its form only once an editor of its own has asked for it. */
export async function loadForm(): Promise<void> {
  if (customElements.get("ha-form")) return;
  const helpers = await window.loadCardHelpers?.();
  const card = helpers?.createCardElement({ type: "entities", entities: [] });
  const own = card?.constructor as { getConfigElement?: () => Promise<unknown> } | undefined;
  await own?.getConfigElement?.();
  await customElements.whenDefined("ha-form");
}

/** A list to choose from and drag into order. */
export const several = (options: { value: string; label: string }[]) => ({
  select: { multiple: true, reorder: true, options },
});

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
const empty = (v: unknown): boolean =>
  v == null || v === "" || (typeof v === "object" && !Object.keys(v).length);

/** Only what is set, and differs from the defaults, so what is new shows up by itself. */
export const tidy = (
  values: Record<string, unknown>,
  defaults: Record<string, unknown> = {},
): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(values).filter(
      ([k, v]) => !empty(v) && !(k in defaults && same(v, defaults[k])),
    ),
  );

export const tell = (element: HTMLElement, config: unknown): void =>
  void element.dispatchEvent(
    new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }),
  );

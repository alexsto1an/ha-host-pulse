declare global {
  interface Window {
    customCards?: { type: string; name: string; description: string; preview?: boolean }[];
  }
}

/** Puts a card in Home Assistant's card picker. */
export function announce(type: string, name: string, description: string): void {
  window.customCards ??= [];
  if (!window.customCards.some((c) => c.type === type))
    window.customCards.push({ type, name, description });
}

/** Registers an element unless something already did (card loaded twice, resource added twice). */
export function defineOnce(tag: string, ctor: CustomElementConstructor): void {
  const define = () => {
    if (!customElements.get(tag)) customElements.define(tag, ctor);
  };
  define();
  // Home Assistant boots with a scoped-custom-element-registry polyfill that replaces
  // window.customElements. A module loaded before it (frontend.extra_module_url races the
  // app) would vanish from the new registry, so define again if the registry changes.
  const registry = customElements;
  const recheck = () => {
    if (customElements !== registry) define();
  };
  for (const delay of [0, 100, 500, 2000, 5000]) setTimeout(recheck, delay);
}

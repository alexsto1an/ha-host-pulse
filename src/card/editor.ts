// The card's settings in Home Assistant's dashboard editor. It looks at the machine, so it offers
// the disks and sensors that machine has.
import { html, LitElement, nothing, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { DOMAIN } from "../const";
import { HostLink } from "../data/host";
import { available, isDisk, title } from "../data/stats";
import { loadForm, several, tell, tidy, type Field } from "../ha/form";
import type { CardConfig, HomeAssistant } from "../ha/types";
import { ALL_SECTIONS, MAIN, resolve, SECTIONS, STATS } from "./config";

const LABELS: Record<string, string> = {
  host: "Machine",
  name: "Name",
  sections: "Parts of the card",
  main: "Main graph",
  stats: "Numbers",
  disks: "Disks",
  names: "Names for disks",
  cores: "Show each processor core",
  color: "Colour",
  often_off: "Often switched off",
};
const HELP: Record<string, string> = {
  name: "Left empty, the machine's own name.",
  sections: "Drag to change the order. With none left, the usual ones come back.",
  main: "Tapping another number on the card puts that one in the graph for an hour, in that browser only.",
  stats: "Drag to change the order. With none left, the usual ones come back.",
  often_off: "Being off is nothing to worry about.",
  disks: "The ones left out don't count for the state at the top either.",
};

export class HostPulseEditor extends LitElement {
  @property({ attribute: false }) hass?: HomeAssistant;
  @state() private config?: CardConfig;
  @state() private ready = false;
  private link = new HostLink(() => this.requestUpdate());

  setConfig(config: CardConfig): void {
    this.config = config;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    void loadForm().then(() => (this.ready = true));
    this.requestUpdate();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.link.leave();
  }

  protected override willUpdate(_: PropertyValues): void {
    if (this.hass && this.config && this.isConnected) this.link.follow(this.hass, this.config.host);
  }

  /** What each setting is when it isn't set; unknown ones wait for the machine to answer. */
  private defaults(config: CardConfig): Record<string, unknown> {
    const disks = this.link.snapshot?.disks;
    const without = (name: "sections" | "stats") =>
      disks && resolve({ ...config, [name]: undefined }, disks)[name];
    return {
      main: MAIN,
      cores: true,
      often_off: false,
      sections: without("sections"),
      stats: disks && this.present(without("stats")!),
      disks: disks?.map((d) => d.path),
    };
  }

  private present(ids: string[]): string[] {
    const has = this.link.snapshot && available(this.link.snapshot);
    return has ? ids.filter((id) => has.includes(id)) : ids;
  }

  private schema(config: CardConfig): Field[] {
    const { snapshot } = this.link;
    const has = snapshot ? available(snapshot) : [...new Set([MAIN, ...STATS])];
    const stats = [...new Set([...has, ...(config.stats ?? [])])];
    const option = (id: string) => ({ value: id, label: title(id, snapshot) });
    const paths = [
      ...new Set([...(snapshot?.disks.map((d) => d.path) ?? []), ...(config.disks ?? [])]),
    ];
    const shown: string[] = resolve(config, snapshot?.disks ?? []).sections;
    const main = [...new Set([...has, config.main ?? MAIN])].filter((id) => !isDisk(id));
    return [
      { name: "host", selector: { config_entry: { integration: DOMAIN } } },
      { name: "name", selector: { text: {} } },
      {
        name: "sections",
        selector: several(ALL_SECTIONS.map((s) => ({ value: s, label: SECTIONS[s] }))),
      },
      ...(shown.includes("graph")
        ? [
            {
              name: "main",
              selector: { select: { mode: "dropdown", options: main.map(option) } },
            },
          ]
        : []),
      ...(shown.includes("stats") ? [{ name: "stats", selector: several(stats.map(option)) }] : []),
      ...(paths.length > 1
        ? [{ name: "disks", selector: several(paths.map((p) => ({ value: p, label: p }))) }]
        : []),
      ...(paths.length
        ? [
            {
              name: "names",
              type: "expandable",
              title: LABELS.names,
              schema: paths.map((p) => ({ name: p, selector: { text: {} } })),
            },
          ]
        : []),
      {
        name: "",
        type: "grid",
        schema: [
          { name: "color", selector: { ui_color: {} } },
          ...(shown.includes("graph") && (snapshot?.cpu?.cores.length ?? 2) > 1
            ? [{ name: "cores", selector: { boolean: {} } }]
            : []),
          { name: "often_off", selector: { boolean: {} } },
        ],
      },
    ];
  }

  private changed(e: CustomEvent<{ value: CardConfig }>): void {
    e.stopPropagation();
    const before = this.defaults(this.config!);
    const { names, ...rest } = e.detail.value;
    const next = { ...rest, names: tidy(names ?? {}) };
    this.config = tidy(next, before) as unknown as CardConfig;
    tell(this, this.config);
  }

  protected override render() {
    if (!this.hass || !this.config || !this.ready) return nothing;
    const { config } = this;
    const data = { ...this.defaults(config), ...tidy({ ...config }) };
    return html`<ha-form
      .hass=${this.hass}
      .data=${data}
      .schema=${this.schema(config)}
      .computeLabel=${(f: Field) => LABELS[f.name] ?? f.name}
      .computeHelper=${(f: Field) => HELP[f.name]}
      @value-changed=${this.changed}
    ></ha-form>`;
  }
}

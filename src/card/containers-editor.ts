// The containers card's settings in Home Assistant's dashboard editor.
import { html, LitElement, nothing } from "lit";
import { property, state } from "lit/decorators.js";
import {
  CONTAINER_STATS,
  ContainersLink,
  STAT_TITLE,
  type MachineContainers,
} from "../data/containers";
import { FleetLink } from "../data/fleet";
import { loadForm, several, tell, tidy, type Field } from "../ha/form";
import type { HomeAssistant } from "../ha/types";
import {
  CONTAINERS_TITLE,
  DEFAULT_LIMIT,
  DEFAULT_SORT,
  DEFAULT_STATS,
  type ContainersConfig,
} from "./containers-config";

const LABELS: Record<string, string> = {
  title: "Title",
  view: "Show",
  hosts: "Machines",
  stats: "Numbers",
  sort: "Sort by",
  limit: "How many",
  trouble_first: "Trouble at the top",
  group: "A heading per machine",
  color: "Colour",
  name: "Name",
  hide: "Hidden containers",
  may_stop: "Fine when stopped",
};
const HELP: Record<string, string> = {
  hosts: "While all are here by name, new ones join by themselves.",
  stats: "Up to three.",
  limit: "The popup has the rest. 0 shows all.",
  may_stop: "Such as backups, which only run now and then.",
};

export class HostPulseContainersEditor extends LitElement {
  @property({ attribute: false }) hass?: HomeAssistant;
  @state() private config?: ContainersConfig;
  @state() private ready = false;
  private fleet = new FleetLink(
    () => this.requestUpdate(),
    () => new ContainersLink(() => this.requestUpdate()),
  );

  setConfig(config: ContainersConfig): void {
    this.config = config;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    void loadForm().then(() => (this.ready = true));
    this.requestUpdate();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.fleet.leave();
  }

  protected override willUpdate(): void {
    if (this.hass && this.config && this.isConnected) this.fleet.follow(this.hass, undefined);
  }

  private defaults(): Record<string, unknown> {
    return {
      title: CONTAINERS_TITLE,
      view: "list",
      hosts: this.fleet.hosts?.map((h) => h.id),
      stats: DEFAULT_STATS,
      sort: DEFAULT_SORT,
      limit: DEFAULT_LIMIT,
      trouble_first: true,
      group: false,
    };
  }

  /** The containers of a machine, also ones that have settings and are gone. */
  private names(id: string, own: MachineContainers | undefined): string[] {
    const there = this.fleet.links.get(id)?.containers.map((c) => c.name) ?? [];
    const set = [...(own?.hide ?? []), ...(own?.may_stop ?? []), ...Object.keys(own?.names ?? {})];
    return [...new Set([...there, ...set])];
  }

  private schema(config: ContainersConfig): Field[] {
    const stats = CONTAINER_STATS.map((s) => ({ value: s, label: STAT_TITLE[s] }));
    const machines = this.fleet
      .chosen(config.hosts)
      .map((h) => ({ ...h, names: this.names(h.id, config.machines?.[h.id]) }))
      .filter((h) => h.names.length);
    return [
      { name: "title", selector: { text: {} } },
      {
        name: "view",
        selector: {
          select: {
            mode: "box",
            options: [
              { value: "list", label: "Rows" },
              { value: "tiles", label: "Tiles" },
              { value: "line", label: "One line" },
            ],
          },
        },
      },
      ...((this.fleet.hosts?.length ?? 0) > 1 || config.hosts
        ? [
            {
              name: "hosts",
              selector: several(
                (this.fleet.hosts ?? []).map((h) => ({ value: h.id, label: h.name })),
              ),
            },
          ]
        : []),
      { name: "stats", selector: several(stats) },
      {
        name: "",
        type: "grid",
        schema: [
          {
            name: "sort",
            selector: {
              select: { mode: "dropdown", options: [...stats, { value: "name", label: "Name" }] },
            },
          },
          { name: "limit", selector: { number: { min: 0, max: 100, mode: "box" } } },
          { name: "trouble_first", selector: { boolean: {} } },
          { name: "group", selector: { boolean: {} } },
        ],
      },
      { name: "color", selector: { ui_color: {} } },
      {
        name: "machines",
        type: "expandable",
        title: "Hide, rename and more",
        schema: machines.map((h) => ({
          name: h.id,
          type: "expandable",
          title: h.name,
          schema: [
            { name: "name", selector: { text: {} } },
            { name: "hide", selector: several(h.names.map((n) => ({ value: n, label: n }))) },
            { name: "may_stop", selector: several(h.names.map((n) => ({ value: n, label: n }))) },
            {
              name: "names",
              type: "expandable",
              title: "Names",
              schema: h.names.map((n) => ({ name: n, selector: { text: {} } })),
            },
          ],
        })),
      },
    ];
  }

  private changed(e: CustomEvent<{ value: ContainersConfig }>): void {
    e.stopPropagation();
    const { machines = {}, ...rest } = e.detail.value;
    const own = Object.entries(machines).map(([id, m]) => [
      id,
      tidy({ ...m, names: tidy({ ...m.names }) }),
    ]);
    const next = { ...rest, machines: tidy(Object.fromEntries(own)) };
    this.config = tidy(next, this.defaults()) as unknown as ContainersConfig;
    tell(this, this.config);
  }

  protected override render() {
    if (!this.hass || !this.config || !this.ready) return nothing;
    const { config } = this;
    return html`<ha-form
      .hass=${this.hass}
      .data=${{ ...this.defaults(), ...tidy({ ...config }) }}
      .schema=${this.schema(config)}
      .computeLabel=${(f: Field) => LABELS[f.name] ?? f.name}
      .computeHelper=${(f: Field) => HELP[f.name]}
      @value-changed=${this.changed}
    ></ha-form>`;
  }
}

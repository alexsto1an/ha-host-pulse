// The fleet card's settings in Home Assistant's dashboard editor.
import { html, LitElement, nothing } from "lit";
import { property, state } from "lit/decorators.js";
import { FleetLink, type MachineConfig } from "../data/fleet";
import { available, KINDS, title } from "../data/stats";
import { HostLink } from "../data/host";
import { loadForm, several, tell, tidy, type Field } from "../ha/form";
import type { HomeAssistant } from "../ha/types";
import { FLEET_STATS, fleetStats, TITLE, type FleetConfig } from "./fleet-config";

const LABELS: Record<string, string> = {
  title: "Title",
  view: "Show",
  hosts: "Machines",
  stats: "Numbers",
  graph: "Show a small graph",
  trouble_first: "Trouble at the top",
  color: "Colour",
  name: "Name",
  often_off: "Often switched off",
  disks: "Disks that count",
};
const HELP: Record<string, string> = {
  hosts: "Drag to change the order. While all are here by name, new ones join by themselves.",
  stats: "Up to four. The graph shows the first one that changes quickly.",
  often_off: "It goes to the end of the list then, instead of needing attention.",
  disks: "The others are left out of the state and the numbers.",
};

export class HostPulseFleetEditor extends LitElement {
  @property({ attribute: false }) hass?: HomeAssistant;
  @state() private config?: FleetConfig;
  @state() private ready = false;
  private fleet = new FleetLink(
    () => this.requestUpdate(),
    () => new HostLink(() => this.requestUpdate(), true),
  );

  setConfig(config: FleetConfig): void {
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
      title: TITLE,
      view: "list",
      hosts: this.fleet.hosts?.map((h) => h.id),
      stats: FLEET_STATS,
      graph: true,
      trouble_first: true,
    };
  }

  private paths(id: string): string[] {
    return this.fleet.links.get(id)?.snapshot?.disks.map((d) => d.path) ?? [];
  }

  private machineDefaults(id: string): Record<string, unknown> {
    return { often_off: false, disks: this.paths(id) };
  }

  private schema(config: FleetConfig): Field[] {
    const seen = [...this.fleet.links.values()].flatMap((l) =>
      l.snapshot ? available(l.snapshot) : [],
    );
    const stats = [
      ...new Set([...KINDS.filter((k) => !seen.length || seen.includes(k)), ...fleetStats(config)]),
    ];
    const shown = this.fleet.chosen(config.hosts);
    return [
      { name: "title", selector: { text: {} } },
      {
        name: "view",
        selector: {
          select: {
            mode: "box",
            options: [
              { value: "list", label: "A row per machine" },
              { value: "line", label: "One line that opens the list" },
            ],
          },
        },
      },
      {
        name: "hosts",
        selector: several((this.fleet.hosts ?? []).map((h) => ({ value: h.id, label: h.name }))),
      },
      { name: "stats", selector: several(stats.map((s) => ({ value: s, label: title(s, null) }))) },
      {
        name: "",
        type: "grid",
        schema: [
          { name: "graph", selector: { boolean: {} } },
          { name: "trouble_first", selector: { boolean: {} } },
        ],
      },
      { name: "color", selector: { ui_color: {} } },
      {
        name: "machines",
        type: "expandable",
        title: "Settings for single machines",
        schema: shown.map((h) => ({
          name: h.id,
          type: "expandable",
          title: h.name,
          schema: [
            { name: "name", selector: { text: {} } },
            { name: "often_off", selector: { boolean: {} } },
            ...(this.paths(h.id).length > 1
              ? [
                  {
                    name: "disks",
                    selector: several(this.paths(h.id).map((p) => ({ value: p, label: p }))),
                  },
                ]
              : []),
          ],
        })),
      },
    ];
  }

  private changed(e: CustomEvent<{ value: FleetConfig }>): void {
    e.stopPropagation();
    const { machines = {}, ...rest } = e.detail.value;
    const own = Object.entries(machines).map(([id, m]) => [
      id,
      tidy({ ...m }, this.machineDefaults(id)),
    ]);
    const next = { ...rest, machines: tidy(Object.fromEntries(own)) };
    this.config = tidy(next, this.defaults()) as unknown as FleetConfig;
    tell(this, this.config);
  }

  protected override render() {
    if (!this.hass || !this.config || !this.ready) return nothing;
    const { config } = this;
    const machines = Object.fromEntries(
      this.fleet
        .chosen(config.hosts)
        .map((h): [string, MachineConfig] => [
          h.id,
          { ...this.machineDefaults(h.id), ...tidy({ ...config.machines?.[h.id] }) },
        ]),
    );
    const data = {
      ...this.defaults(),
      ...tidy({ ...config }),
      machines: { ...config.machines, ...machines },
    };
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

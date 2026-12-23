// The events card's settings in Home Assistant's dashboard editor.
import { html, LitElement, nothing } from "lit";
import { property, state } from "lit/decorators.js";
import { EVENT_KINDS, EventsLink, KIND_TITLE, type MachineEvents } from "../data/events";
import { FleetLink } from "../data/fleet";
import { loadForm, several, tell, tidy, type Field } from "../ha/form";
import type { HomeAssistant } from "../ha/types";
import {
  DEFAULT_DAYS,
  DEFAULT_EVENTS_LIMIT,
  EVENTS_TITLE,
  MOST_DAYS,
  type EventsConfig,
} from "./events-config";

const LABELS: Record<string, string> = {
  title: "Title",
  view: "Show",
  hosts: "Machines",
  events: "Events",
  days: "Days back",
  limit: "How many",
  ongoing_first: "What still goes on at the top",
  name: "Name",
  often_off: "Often off",
  hide: "Hidden containers and disks",
};
const HELP: Record<string, string> = {
  hosts: "While all are here by name, new ones join by themselves.",
  days: "Up to 30.",
  limit: "The popup has the rest. 0 shows all.",
  often_off: "Being off is nothing to worry about.",
  hide: "Those that something happened to are in the list. Others can be typed in.",
};

export class HostPulseEventsEditor extends LitElement {
  @property({ attribute: false }) hass?: HomeAssistant;
  @state() private config?: EventsConfig;
  @state() private ready = false;
  private fleet = new FleetLink(
    () => this.requestUpdate(),
    () => new EventsLink(() => this.requestUpdate()),
  );

  setConfig(config: EventsConfig): void {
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
      title: EVENTS_TITLE,
      view: "list",
      hosts: this.fleet.hosts?.map((h) => h.id),
      events: EVENT_KINDS,
      days: DEFAULT_DAYS,
      limit: DEFAULT_EVENTS_LIMIT,
      ongoing_first: true,
    };
  }

  /** The containers and disks something happened to, also ones that have settings. */
  private names(id: string, own: MachineEvents | undefined): string[] {
    const there = this.fleet.links.get(id)?.events.flatMap((e) => e.name ?? []) ?? [];
    const all = [...there, ...(own?.hide ?? []), ...Object.keys(own?.names ?? {})];
    return [...new Set(all)].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }

  private schema(config: EventsConfig): Field[] {
    const machines = this.fleet
      .chosen(config.hosts)
      .map((h) => ({ ...h, names: this.names(h.id, config.machines?.[h.id]) }));
    return [
      { name: "title", selector: { text: {} } },
      {
        name: "view",
        selector: {
          select: {
            mode: "box",
            options: [
              { value: "list", label: "List" },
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
      {
        name: "events",
        selector: {
          select: {
            multiple: true,
            options: EVENT_KINDS.map((k) => ({ value: k, label: KIND_TITLE[k] })),
          },
        },
      },
      {
        name: "",
        type: "grid",
        schema: [
          { name: "days", selector: { number: { min: 1, max: MOST_DAYS, mode: "box" } } },
          { name: "limit", selector: { number: { min: 0, max: 100, mode: "box" } } },
        ],
      },
      { name: "ongoing_first", selector: { boolean: {} } },
      {
        name: "machines",
        type: "expandable",
        title: "Settings for single machines",
        schema: machines.map((h) => ({
          name: h.id,
          type: "expandable",
          title: h.name,
          schema: [
            { name: "name", selector: { text: {} } },
            { name: "often_off", selector: { boolean: {} } },
            {
              name: "hide",
              selector: {
                select: {
                  multiple: true,
                  custom_value: true,
                  options: h.names.map((n) => ({ value: n, label: n })),
                },
              },
            },
            ...(h.names.length
              ? [
                  {
                    name: "names",
                    type: "expandable",
                    title: "Names",
                    schema: h.names.map((n) => ({ name: n, selector: { text: {} } })),
                  },
                ]
              : []),
          ],
        })),
      },
    ];
  }

  private changed(e: CustomEvent<{ value: EventsConfig }>): void {
    e.stopPropagation();
    const { machines = {}, events, ...rest } = e.detail.value;
    const own = Object.entries(machines).map(([id, m]) => [
      id,
      tidy({ ...m, names: tidy({ ...m.names }) }, { often_off: false }),
    ]);
    const next = {
      ...rest,
      // In their usual order, so that all of them are the default again
      events: EVENT_KINDS.filter((k) => events?.includes(k)),
      machines: tidy(Object.fromEntries(own)),
    };
    this.config = tidy(next, this.defaults()) as unknown as EventsConfig;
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

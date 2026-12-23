// A row per machine, the ones in trouble first. Tapping one opens its own card in a popup.
import { html, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { CARD_TAG, FLEET_EDITOR_TAG } from "../const";
import { FleetLink, needsAttention, Order, overall, rowOf, type Row } from "../data/fleet";
import { HostLink } from "../data/host";
import { PowerLink } from "../data/power";
import { isDisk, SHORT, stat, type Stat } from "../data/stats";
import type { CardConfig, HomeAssistant } from "../ha/types";
import { column } from "./meters";
import type { HostPulseCard } from "./card";
import { ALL_SECTIONS, resolve } from "./config";
import { checkFleet, fleetStats, TITLE, type FleetConfig } from "./fleet-config";
import { ListCard } from "./list";
import { listStyles } from "./list-styles";
import { base } from "./styles";

/** Readings a graph needs to be worth its room. */
const LINE = 8;

export class HostPulseFleetCard extends ListCard<FleetConfig, "list" | { host: string }> {
  static override styles = [base, listStyles];

  private fleet = new FleetLink(
    () => this.requestUpdate(),
    () => new HostLink(() => this.requestUpdate(), true),
  );
  private power = new PowerLink(() => this.requestUpdate());
  private order = new Order<Row>();
  private rows: Row[] = [];
  private detail: HostPulseCard | null = null;
  private detailConfig = "";

  static getConfigElement(): HTMLElement {
    return document.createElement(FLEET_EDITOR_TAG);
  }

  static getStubConfig(): Omit<FleetConfig, "type"> {
    return {};
  }

  setConfig(config: FleetConfig): void {
    checkFleet(config);
    this.take(config);
  }

  /** In rows of 50 pixels. */
  getCardSize(): number {
    if (this.config?.view === "line") return 1;
    return Math.round((84 + 56 * Math.max(1, this.rows.length)) / 50);
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6, rows: "auto" };
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.fleet.leave();
    this.power.leave();
  }

  protected override follow(hass: HomeAssistant, config: FleetConfig): void {
    this.fleet.follow(hass, config.hosts);
    this.power.follow(hass);
    if (this.detail) this.detail.hass = hass;
  }

  protected override willUpdate(): void {
    const { config } = this;
    if (!config) return;
    const now = Date.now();
    const rows = this.fleet
      .chosen(config.hosts)
      .map((h) =>
        rowOf(
          h,
          this.fleet.links.get(h.id),
          config.machines?.[h.id],
          this.wording,
          now / 1000,
          this.power.feeding(h.id),
        ),
      );
    const last = this.rows.map((r) => r.id).join();
    this.rows =
      config.trouble_first === false ? rows : this.order.arrange(rows, now / 1000, this.still);
    if (last && last !== this.rows.map((r) => r.id).join()) this.rowsMove();
    this.prepareDetail(config);
  }

  /** The machine's own card, for the popup. Made here so that it keeps what is open in it. */
  private prepareDetail(config: FleetConfig): void {
    const id = typeof this.open === "object" ? this.open?.host : undefined;
    const link = id && this.fleet.links.get(id);
    if (!id || !link) {
      this.detail = null;
      this.detailConfig = "";
      return;
    }
    const own = config.machines?.[id];
    const base: CardConfig = { type: `custom:${CARD_TAG}`, host: id };
    if (own?.disks?.length) base.disks = own.disks;
    if (own?.often_off) base.often_off = true;
    if (config.color) base.color = config.color;
    const all = link.snapshot?.disks;
    const parts = all ? resolve(base, all).sections : ALL_SECTIONS;
    // the popup's title has the name and the state
    const wanted: CardConfig = { ...base, sections: parts.filter((s) => s !== "header") };
    const text = JSON.stringify(wanted);
    if (text === this.detailConfig) return;
    this.detailConfig = text;
    if (!this.detail) {
      this.detail = document.createElement(CARD_TAG) as HostPulseCard;
      this.detail.toggleAttribute("plain", true);
      this.detail.startFrom(link);
    }
    this.detail.setConfig(wanted);
    this.detail.hass = this.hass;
  }

  protected override closed(): void {
    super.closed();
    this.detail = null;
    this.detailConfig = "";
  }

  protected override render() {
    const { config, rows } = this;
    if (!config) return nothing;
    const title = config.title || TITLE;
    const line = config.view === "line";
    if (!rows.length) return this.nobody(title);
    const { level, text } = overall(rows);
    const waiting = rows.every((r) => r.level === "waiting");
    const bad = rows.filter(needsAttention);
    const lights = line ? this.lights(rows, text) : null;
    const all = rows.length === 1 ? "1 machine" : `${rows.length} machines`;
    const about =
      line && bad.length === 1
        ? `${bad[0]!.name}: ${bad[0]!.text}`
        : line && bad.length
          ? bad.map((r) => r.name).join(", ")
          : lights && !waiting
            ? `${all}, all good`
            : all;
    const state = waiting
      ? nothing
      : (lights ?? html`<span class="state" data-level=${level}><bdi>${text}</bdi></span>`);
    return html`<ha-card>
        ${this.top(title, about, state, line)} ${line ? nothing : this.list(config, false)}
      </ha-card>
      ${this.popup(config, title)}`;
  }

  private nobody(title: string) {
    const { hosts, missing } = this.fleet;
    const message = missing
      ? "Host Pulse isn't set up. Add a machine under Settings, Devices & services."
      : !hosts
        ? "Looking for your machines"
        : hosts.length
          ? "None of the machines chosen for this card is there any more. Pick others in its settings."
          : "No machines yet. Add one under Settings, Devices & services.";
    return html`<ha-card>
      <div class="top">
        <span class="heading" role="heading" aria-level="2">${title}</span>
      </div>
      <div class="message" role="status">${message}</div>
    </ha-card>`;
  }

  private list(config: FleetConfig, inPopup: boolean) {
    const ids = fleetStats(config);
    const graph = config.graph !== false;
    return html`<div class="list" ?data-many=${ids.length > 3}>
      <div class="labels quiet" aria-hidden="true">
        <span class="names"></span>
        ${graph ? html`<span class="line"></span>` : nothing}
        ${ids.map((id, i) => html`<span class="cell ${i > 2 ? "extra" : ""}">${SHORT[id.split(":")[0]!]}</span>`)}
      </div>
      ${this.items(
        repeat(
          this.rows,
          (r) => r.id,
          (r) => this.machine(r, ids, graph, inPopup),
        ),
      )}
    </div>`;
  }

  private machine(row: Row, ids: string[], graph: boolean, inPopup: boolean) {
    const { snapshot: s } = row;
    const link = this.fleet.links.get(row.id);
    // nothing to measure: the words get the whole row
    const numbers = s ? ids.map((id) => this.number(id, row)) : [];
    const drawn = numbers.find((n) => n?.series);
    const said = numbers.flatMap((n) => (n ? `${n.label} ${n.text}${n.unit}` : [])).join(", ");
    return html`<button
      class="item"
      data-id=${row.id}
      data-level=${row.level}
      aria-haspopup=${inPopup ? nothing : "dialog"}
      aria-label="${row.name}: ${row.text}. ${said}"
      @click=${(e: Event) => this.show({ host: row.id }, e)}
    >
      <i class="lamp"></i>
      <span class="names">
        <span class="name clip">${row.name}</span>
        <span class="quiet clip" title=${row.text}>${row.text}</span>
      </span>
      ${
        // a machine that is new has no line yet
        graph && drawn?.series && link!.points.length >= LINE
          ? html`<span class="line">
              <hp-flow
                small
                .series=${[drawn.series]}
                .max=${drawn.full}
                .limits=${drawn.limits ?? null}
                .points=${link!.points}
                .interval=${s!.interval}
                .tint=${this.config?.color ?? ""}
                .live=${true}
              ></hp-flow>
            </span>`
          : nothing
      }
      ${numbers.map(
        (n, i) =>
          html`<span class="cell ${i > 2 ? "extra" : ""}">
            ${
              n
                ? html`<span class="amount"
                      ><hp-number .text=${n.text} .value=${n.value}></hp-number
                      ><small>${n.unit.startsWith("°") ? "°" : n.unit}</small></span
                    >${column(n.value / n.full, n.level)}`
                : html`<span class="amount none">–</span>`
            }
          </span>`,
      )}
    </button>`;
  }

  /** Here `disk` is the fullest one: there is no room to say which. */
  private number(id: string, row: Row): Stat | null {
    const s = row.snapshot!;
    const fullest = isDisk(id) && !id.includes(":") && s.disks.length;
    const disk = fullest ? s.disks.reduce((a, b) => (b.percent > a.percent ? b : a)) : null;
    return stat(disk ? `disk:${disk.path}` : id, s, this.wording);
  }

  private popup(config: FleetConfig, title: string) {
    const { open } = this;
    if (!open) return nothing;
    if (open === "list") {
      const { level, text } = overall(this.rows);
      const about = html`<div class="quiet told" data-level=${level}><bdi>${text}</bdi></div>`;
      return this.sheet({ title, about, body: this.list(config, true) });
    }
    const row = this.rows.find((r) => r.id === open.host);
    return this.sheet({
      title: row?.name ?? "Removed",
      about: html`<div class="quiet told" data-level=${row?.level ?? "waiting"}>
        <bdi>${row?.text}</bdi>
      </div>`,
      card: !!row,
      ...(config.view === "line"
        ? { back: { label: "All machines", go: () => void this.show("list", undefined, true) } }
        : {}),
      body: row ? this.detail : html`<div class="message">This machine was removed.</div>`,
    });
  }
}

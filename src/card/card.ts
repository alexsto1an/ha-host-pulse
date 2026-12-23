import { html, nothing, type TemplateResult } from "lit";
import { state } from "lit/decorators.js";
import { keyed } from "lit/directives/keyed.js";
import { CARD_NAME, DOMAIN, EDITOR_TAG } from "../const";
import { Clock } from "../data/clock";
import { degrees, duration, load, memory, percent, rate, share, storage } from "../data/format";
import { stateOf } from "../data/containers";
import { HostLink, WINDOW } from "../data/host";
import { PowerLink, powerState, powerText, powerTrouble, timeLeft } from "../data/power";
import { isDisk, isEffort, nameOf, stat, type Stat, type Wording } from "../data/stats";
import { fullness, groupCores, Lasting, raised, troubles } from "../data/summary";
import type { Container, Disk, Level, PowerUnit, Snapshot } from "../data/types";
import { prefersReducedMotion } from "../ha/theme";
import type { CardConfig, HomeAssistant } from "../ha/types";
import { CHEVRON, CLOSE, PulseCard } from "./base";
import { check, MAIN, resolve, swap, type Section } from "./config";
import { bar, battery as cell, column, dial } from "./meters";
import type { PulseNumber } from "./number";
import { open, shut } from "./popup";
import { base, styles } from "./styles";
import {
  ago,
  fitted,
  fresh,
  inView,
  PICKED_FOR,
  pickKey,
  readingAt,
  remember,
  remembered,
  type Pick,
  type Range,
} from "./view";

const MAX_BARS = 24;
const MAX_DISKS = 6;
const ROWS = 8;
/** Numbers whose graph fits the range in view rather than 0 to 100. */
const FITTED = ["memory", "temperature", "graphics_memory", "graphics_temperature"];
const MINUTES = WINDOW / 60;

type Popup = "running" | "disks";

interface Rate {
  /** For assistive tech, in full. */
  label: string;
  word: string;
  value: number | null;
  series: string;
}

/** On a number that can go up to the graph. */
const GRAPH = html`<svg class="chart" viewBox="0 0 16 16" aria-hidden="true">
  <path d="M2.5 2.5v11h11 M5.5 9.5 7.5 6l2.5 4 1.5-2.5h2" />
</svg>`;
/** Beside a number whose level is raised, so it isn't told by colour alone. */
const ALERT: Partial<Record<Level, TemplateResult>> = {
  warning: html`<svg class="alert" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M8 1.75 14.75 13.75h-13.5z" />
    <path class="bang" d="M8 6.25v3.5 M8 11.6v.01" />
  </svg>`,
  critical: html`<svg class="alert" viewBox="0 0 16 16" aria-hidden="true">
    <circle cx="8" cy="8" r="6.5" />
    <path class="bang" d="M8 4.75v4 M8 11.25v.01" />
  </svg>`,
};
const LEVEL_WORD: Partial<Record<Level, string>> = { warning: "high", critical: "very high" };

/** Whether a number stands for trouble, as in the state at the top. */
const marked = (n: Stat): Level | null => (raised(n.level) && !isEffort(n.id) ? n.level : null);
/** Network and disk activity, when both are there and next to each other: they share a row. */
function paired(sections: Section[], s: Snapshot | null): [Section, Section] | null {
  const at = sections.findIndex((id) => id === "network" || id === "disk_activity");
  const [first, second] = [sections[at], sections[at + 1]];
  const both = second && second !== first && (second === "network" || second === "disk_activity");
  return both && s?.network && s.activity ? [first!, second] : null;
}
const isSystem = (d: Disk): boolean => d.path === "/" || /^C:/i.test(d.path);

/** Moves an element from where something else was, as if it had travelled from there. */
function travel(el: HTMLElement | null, from: DOMRect | undefined, size: number): void {
  if (!el || !from || !size) return;
  const to = el.getBoundingClientRect();
  const scale = size / parseFloat(getComputedStyle(el).fontSize);
  const start = `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${scale})`;
  el.animate(
    [
      { transformOrigin: "0 0", transform: start },
      { transformOrigin: "0 0", transform: "none" },
    ],
    { duration: 380, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
  );
}

const fontSize = (el: Element | null | undefined): number =>
  el ? parseFloat(getComputedStyle(el).fontSize) : 0;

export class HostPulseCard extends PulseCard<CardConfig> {
  static override styles = [base, styles];

  @state() private open: Popup | null = null;
  /** The number tapped, which the graph shows for an hour; the browser keeps it that long. */
  @state() private picked: Pick | null = null;
  /** The moment looked back at in a graph, in Unix seconds; null for now. */
  @state() private moment: number | null = null;
  /** What assistive tech hears after a tap. */
  @state() private said = "";

  private link = new HostLink(() => this.requestUpdate());
  private power = new PowerLink(() => this.requestUpdate());
  /** The number in the graph at the last render. */
  private leading: Stat | null = null;
  private sized = new ResizeObserver(() => this.fitLabels());
  private pickEnds: ReturnType<typeof setTimeout> | null = null;
  /** How long the processor and the graphics card have been busy, and the reading last looked at. */
  private busy = { processor: new Lasting(), graphics: new Lasting() };
  private looked: { host: string | undefined; at: number } | null = null;
  /** While offline, redraws now and then so "Offline for …" keeps up. */
  private ticking: ReturnType<typeof setInterval> | null = null;

  static getConfigElement(): HTMLElement {
    return document.createElement(EDITOR_TAG);
  }

  /** A new card starts on a machine, rather than asking for one. */
  static async getStubConfig(hass?: HomeAssistant): Promise<Omit<CardConfig, "type">> {
    try {
      const machines = await hass!.callWS<{ entry_id: string }[]>({
        type: "config_entries/get",
        domain: DOMAIN,
      });
      return machines[0] ? { host: machines[0].entry_id } : {};
    } catch {
      return {};
    }
  }

  setConfig(config: CardConfig): void {
    check(config);
    const before = this.config;
    if (!before) this.picked = remembered(pickKey(config));
    else if (pickKey(config) !== pickKey(before)) {
      remember(pickKey(before), null);
      if (config.main !== before.main || config.host !== before.host) this.picked = null;
      if (this.picked) remember(pickKey(config), this.picked);
    }
    this.take(config);
    this.endPick();
  }

  /** Shows at once what another card already knows about the machine. */
  startFrom(link: HostLink): void {
    this.link.startFrom(link);
  }

  /** Goes back to the main number once the one tapped has had its time. */
  private endPick(): void {
    if (this.pickEnds) clearTimeout(this.pickEnds);
    this.pickEnds = null;
    if (!this.picked) return;
    if (!fresh(this.picked, Date.now())) this.picked = null;
    else if (this.isConnected)
      this.pickEnds = setTimeout(() => this.endPick(), this.picked.at + PICKED_FOR - Date.now());
  }

  /** In rows of 50 pixels. */
  getCardSize(): number {
    if (!this.config) return 6;
    const { sections } = resolve(this.config, this.link.snapshot?.disks ?? []);
    const height = this.heights();
    return Math.max(1, Math.round(sections.reduce((sum, s) => sum + height[s], 0) / 50));
  }

  /** How high each part is, about, in pixels. */
  private heights(): Record<Section, number> {
    const { snapshot } = this.link;
    const { disks, sections, stats } = resolve(this.config!, snapshot?.disks ?? []);
    const tiles = snapshot ? stats.filter((id) => stat(id, snapshot, this.wording)).length : 3;
    const beside = tiles <= 2;
    const pair = paired(sections, snapshot);
    return {
      header: 58,
      graph: 224,
      stats: tiles && 22 + (beside ? 80 : 124 * Math.ceil(tiles / (tiles === 4 ? 4 : 3))),
      disks: 50 + 65 * Math.ceil(Math.min(MAX_DISKS, disks.length) / 2),
      power: this.unit ? (this.unit.alarm ? 77 : 58) : 0,
      network: snapshot && !snapshot.network ? 0 : pair ? 140 : 94,
      disk_activity: pair || (snapshot && !snapshot.activity) ? 0 : 94,
      running: 56,
    };
  }

  /** How many parts go in the first column of a wide card, for two about as high as each other. */
  private halfway(sections: Section[]): number {
    const height = this.heights();
    const sum = (ids: Section[]): number => ids.reduce((all, id) => all + height[id], 0);
    let best = sections.length;
    let least = Infinity;
    for (let at = 1; at < sections.length; at++) {
      const apart = Math.abs(sum(sections.slice(0, at)) - sum(sections.slice(at)));
      if (apart < least) [best, least] = [at, apart];
    }
    return best;
  }

  getGridOptions() {
    return { columns: 12, min_columns: 9, rows: "auto" };
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.sized.observe(this);
    this.endPick();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.sized.disconnect();
    this.tick(false);
    if (this.pickEnds) clearTimeout(this.pickEnds);
    // a popup closes with its card
    this.open = null;
    this.moment = null;
    this.link.leave();
    this.power.leave();
  }

  /** The UPS that feeds the machine, when its settings say which. */
  private get unit(): PowerUnit | null {
    return this.power.feeding(this.config?.host ?? this.link.info?.id);
  }

  protected override willUpdate(): void {
    const { snapshot: s, points } = this.link;
    if (!s) return;
    const host = this.config?.host;
    if (!this.looked || this.looked.host !== host) {
      this.busy = { processor: new Lasting(), graphics: new Lasting() };
      const limit = s.cpu?.limits.warning ?? Infinity;
      for (const p of points) this.busy.processor.see(p.t, (p.v.processor ?? 0) >= limit);
    } else if (this.looked.at === s.at) return;
    this.looked = { host, at: s.at };
    this.busy.processor.see(s.at, !!s.cpu && raised(s.cpu.level));
    this.busy.graphics.see(
      s.at,
      s.gpus.some((g) => raised(g.level)),
    );
  }

  protected override updated(): void {
    this.fitLabels();
    this.tick(this.isConnected && this.link.state === "offline");
  }

  private tick(on: boolean): void {
    if (on === !!this.ticking) return;
    if (this.ticking) clearInterval(this.ticking);
    this.ticking = on ? setInterval(() => this.requestUpdate(), 30_000) : null;
  }

  /** A number's short label and note where the whole ones would be cut off. */
  private fitLabels(): void {
    for (const fit of this.renderRoot.querySelectorAll<HTMLElement>(".stat .fit")) {
      const long = fit.querySelector<HTMLElement>(".long");
      if (!long) continue;
      fit.removeAttribute("short");
      fit.toggleAttribute(
        "short",
        !!fit.querySelector(".short") && long.scrollWidth > long.clientWidth,
      );
    }
  }

  /** Puts a number in the graph; the one that was there moves down to the numbers. */
  private async pick(n: Stat, tile: HTMLElement): Promise<void> {
    const config = this.config!;
    const main = config.main ?? MAIN;
    const before = this.leading;
    const value = tile.querySelector(".value");
    const big = this.renderRoot.querySelector(".big");
    const from = {
      tile: value?.getBoundingClientRect(),
      tileSize: fontSize(value),
      big: big?.getBoundingClientRect(),
      bigSize: fontSize(big),
    };
    // the numbers change places rather than count to each other; one that stays keeps rolling
    const numbers = [...this.renderRoot.querySelectorAll<PulseNumber>(".stat hp-number")];
    for (const number of numbers) number.jump = true;
    this.moment = null;
    this.picked = n.id === main ? null : { id: n.id, at: Date.now() };
    remember(pickKey(config), this.picked);
    this.endPick();
    if (before) this.said = `${n.label} is now in the graph. ${before.label} moved to the numbers.`;
    await this.updateComplete;
    for (const number of numbers) number.jump = false;
    if (!before || prefersReducedMotion()) return;
    const root = this.renderRoot;
    travel(root.querySelector<HTMLElement>(".big"), from.tile, from.tileSize);
    const back = root.querySelector<HTMLElement>(
      `.stat[data-id="${CSS.escape(before.id)}"] .value`,
    );
    travel(back, from.big, from.bigSize);
  }

  protected override follow(hass: HomeAssistant, config: CardConfig): void {
    this.link.follow(hass, config.host);
    this.power.follow(hass);
  }

  protected override get wording(): Wording {
    return { ...super.wording, names: this.config?.names ?? {} };
  }

  /** A popup rather than a drawer, so nothing on the dashboard moves. */
  private async show(popup: Popup, e: Event): Promise<void> {
    const from = (e.currentTarget as HTMLElement).getBoundingClientRect();
    this.open = popup;
    // Listing the processes is real work for some machines: only for who asks
    if (popup === "running") this.link.openDetails();
    await this.updateComplete;
    const dialog = this.renderRoot.querySelector("dialog");
    if (dialog) open(dialog, from);
  }

  private hide(): void {
    void shut(this.renderRoot.querySelector("dialog"));
  }

  private cancelled(e: Event): void {
    e.preventDefault();
    this.hide();
  }

  /** Pointing at a graph takes every number that has a past back to that moment. */
  private look(e: CustomEvent<number | null>): void {
    this.moment = this.link.state === "live" || e.detail == null ? e.detail : null;
  }

  /** A number as it was at the moment looked back at; as it is when that isn't known. */
  private then(n: Stat): Stat {
    if (this.moment == null || !n.series) return n;
    const value = readingAt(this.link.points, n.series, this.moment);
    if (value == null) return n;
    const { limits } = n;
    const level = limits
      ? value >= limits.critical
        ? "critical"
        : value >= limits.warning
          ? "warning"
          : "ok"
      : n.level;
    return { ...n, value, level, text: this.reading(n, value)[0], ...n.noteAt?.(value) };
  }

  /** However it closed: the button, Escape or a tap outside. */
  private closed(): void {
    this.open = null;
    this.link.closeDetails();
  }

  protected override render() {
    const { config } = this;
    if (!config) return nothing;
    const { state, info, snapshot } = this.link;
    const name = config.name || info?.name || CARD_NAME;
    if (!snapshot) return this.waiting(name);
    const offline = state === "offline";
    const { disks, sections, stats } = resolve(config, snapshot.disks);
    const s = { ...snapshot, disks };

    // The main number, the one it makes room for when another is tapped, and the rest
    const { wording } = this;
    // a disk asked for by name shows even when it isn't in the list
    const read = (id: string): Stat | null =>
      stat(id, id.startsWith("disk:") ? snapshot : s, wording);
    const main = config.main ?? MAIN;
    const graph = sections.includes("graph");
    const picked = this.picked && stats.includes(this.picked.id) ? this.picked.id : null;
    const now = (graph && picked && read(picked)) || read(main) || read(MAIN);
    this.leading = graph ? now : null;
    const lead = now && this.then(now);
    const beside = graph ? swap(stats, main, lead?.id ?? main) : stats;
    const numbers = beside.map(read);

    const part: Record<Section, () => unknown> = {
      header: () => this.header(name, s, offline),
      graph: () => (lead ? this.graph(lead, s, offline) : nothing),
      stats: () =>
        this.numbers(
          numbers.flatMap((n) => (n ? this.then(n) : [])),
          graph && !!lead,
        ),
      disks: () => this.disks(disks),
      power: () => this.supply(),
      network: () => this.network(s, offline),
      disk_activity: () => this.activity(s, offline),
      running: () => this.more(offline),
    };
    const pair = paired(sections, s);
    const parts = sections.map((id) => {
      if (!pair || !pair.includes(id)) return part[id]();
      return id === pair[0]
        ? html`<div class="part pair">${pair.map((one) => part[one]())}</div>`
        : nothing;
    });
    const top = sections[0] === "header" ? 1 : 0;
    const at = top + this.halfway(sections.slice(top));
    return html`<ha-card class=${offline ? "offline" : ""}
        ><div
          class="body"
          ?data-two=${at < parts.length}
          ?data-back=${this.moment != null}
          @hp-look=${this.look}
        >
          ${top ? parts[0] : nothing}
          ${at > top ? html`<div class="side">${parts.slice(top, at)}</div>` : nothing}
          ${at < parts.length ? html`<div class="side">${parts.slice(at)}</div>` : nothing}
        </div></ha-card
      >
      <div class="said" role="status">${this.said}</div>
      ${this.popup(name, snapshot, disks, offline)}`;
  }

  /** When the readings shown were taken: the time today, the date before. */
  private lastReading(s: Snapshot): string {
    return new Clock(this.hass).brief(this.link.since ?? s.at, Date.now() / 1000);
  }

  /** A reading of this number as text, and the unit after it. */
  private reading(n: Stat, v: number): [string, string] {
    const l = this.language;
    if (n.unit === "%") return [percent(v, l), "%"];
    if (n.unit.startsWith("°")) return [degrees(v, l, this.fahrenheit), ` ${n.unit}`];
    return [load(v, l), n.unit ? ` ${n.unit}` : ""];
  }

  private header(name: string, s: Snapshot, offline: boolean) {
    const { language: l, fahrenheit, names } = this.wording;
    const wrong = troubles(s, l, fahrenheit, names, true);
    const own = wrong[0] ?? { level: "ok" as const, text: this.effort(s) };
    // Running from the battery matters more than anything that is only busy or full
    const cut = powerTrouble(this.unit, l);
    const summary = cut && (cut.level === "critical" || own.level !== "critical") ? cut : own;
    const more = wrong.length + (cut ? 1 : 0) - 1;
    const text = summary.text + (more > 0 ? `, and ${more} more` : "");
    const about = [
      this.link.info?.os,
      s.uptime != null && !offline && `up ${duration(s.uptime, l)}`,
      offline && `last reading ${this.lastReading(s)}`,
    ].filter(Boolean);
    return html`<header>
      <div>
        <h2>${name}</h2>
        <div class="quiet">${about.join(", ")}</div>
      </div>
      ${
        offline
          ? html`<div class="state" data-level=${this.config?.often_off ? "off" : "critical"}>
              <bdi>${this.lastSeen()}</bdi>
            </div>`
          : html`<div class="state" data-level=${summary.level}><bdi>${text}</bdi></div>`
      }
    </header>`;
  }

  /** What to say when nothing is wrong. Being busy counts only once it has lasted. */
  private effort(s: Snapshot): string {
    if (this.busy.processor.at(s.at)) return "Working hard";
    return this.busy.graphics.at(s.at) ? "GPU working hard" : "All good";
  }

  private waiting(name: string) {
    const { state, since } = this.link;
    const headed = resolve(this.config!, []).sections.includes("header");
    const message =
      state === "missing"
        ? this.config?.host
          ? "This machine isn't set up. Add it under Settings, Devices & services, or pick another one in this card's settings."
          : "Pick a machine in this card's settings. Machines are added under Settings, Devices & services."
        : state === "offline"
          ? since
            ? this.lastSeen()
            : "Offline. Check that Glances is running there."
          : "Waiting for the first reading";
    return html`<ha-card>
      ${headed ? html`<header><h2>${name}</h2></header>` : nothing}
      <div class="message" role="status">${message}</div>
    </ha-card>`;
  }

  private lastSeen(): string {
    const { since } = this.link;
    const word = this.config?.often_off ? "Off" : "Offline";
    if (!since) return word;
    const gone = Date.now() / 1000 - since;
    return gone < 60 ? word : `${word} for ${duration(gone, this.language)}`;
  }

  private graph(lead: Stat, s: Snapshot, offline: boolean) {
    const cores = lead.id === "processor" && this.config?.cores !== false ? s.cpu!.cores : [];
    const beside = cores.length > 1 ? this.cores(cores, s.cpu!.limits) : nothing;
    const { values, seconds } = inView(this.link.points, lead.series);
    const fits = FITTED.includes(lead.id.split(":")[0]!);
    const range = fits ? this.scale(values, lead) : null;
    const level = marked(lead);
    const name = level ? `${lead.label}, ${LEVEL_WORD[level]}` : lead.label;
    const say = (v: number): string => this.reading(lead, v).join("");
    const low = Math.min(...values);
    const high = Math.max(...values);
    const told = !values.length
      ? `${name}: no readings in the graph yet`
      : `${name}, the last ${MINUTES} minutes: ${
          low === high ? `steady at ${say(low)}` : `between ${say(low)} and ${say(high)}`
        }`;
    const back = this.moment;
    const read = `${say(lead.value)}, ${back == null ? "now" : ago((s.at ?? back) - back)}`;
    const flow = html`<hp-flow
      rewinds
      role="slider"
      tabindex="0"
      aria-label=${told}
      aria-orientation="horizontal"
      aria-valuemin=${-WINDOW}
      aria-valuemax="0"
      aria-valuenow=${back == null ? 0 : Math.round(back - s.at)}
      aria-valuetext=${read}
      .series=${lead.series ? [lead.series] : []}
      .max=${lead.full}
      .range=${range}
      .points=${this.link.points}
      .limits=${lead.limits ?? null}
      .level=${lead.level}
      .interval=${s.interval}
      .tint=${this.config?.color ?? ""}
      .live=${!offline}
      .held=${back}
    ></hp-flow>`;
    // a new element for another number: its line starts over rather than bend into the other
    return html`<div class="part graph">
      ${keyed(
        lead.id,
        html`<div class="lead">
            <div>
              <div class="quiet name" data-fill=${level ?? "ok"}>
                ${level ? ALERT[level] : nothing}${lead.label}
              </div>
              <div class="big">
                <hp-number
                  .text=${lead.text}
                  .value=${lead.value}
                  .quick=${back != null}
                ></hp-number
                ><small>${lead.unit}</small>
              </div>
            </div>
            ${
              beside === nothing
                ? html`<div class="quiet clip aside">${lead.note}</div>`
                : html`${beside}
                    <div class="quiet clip aside count">${lead.note}</div>`
            }
          </div>
          <div class="load" ?data-far=${back != null && s.at - back > WINDOW * 0.8}>
            ${flow}
            <span class="axis when" aria-hidden="true"
              >${MINUTES} min ${offline ? `until ${this.lastReading(s)}` : "ago"}</span
            >
            ${offline ? nothing : html`<span class="axis now" aria-hidden="true">Now</span>`}
            ${
              range
                ? html`<span class="axis high" aria-hidden="true">${say(range.top)}</span>
                    <span class="axis low" aria-hidden="true">${say(range.floor)}</span>`
                : nothing
            }
            ${
              !offline && seconds < WINDOW / 4
                ? html`<span class="axis collecting" aria-hidden="true">Collecting readings</span>`
                : nothing
            }
          </div>`,
      )}
    </div>`;
  }

  /** The part of the scale that fits, its ends round in the unit people read. */
  private scale(values: number[], n: Stat): Range | null {
    if (!n.unit.startsWith("°") || !this.fahrenheit)
      return fitted(values, 10, n.unit === "%" ? 100 : Infinity);
    const range = fitted(
      values.map((v) => v * 1.8 + 32),
      20,
    );
    return range && { floor: (range.floor - 32) / 1.8, top: (range.top - 32) / 1.8 };
  }

  private cores(cores: number[], limits: { warning: number; critical: number }) {
    const bars = groupCores(cores, MAX_BARS);
    const level = (v: number): Level =>
      v >= limits.critical ? "critical" : v >= limits.warning ? "warning" : "ok";
    return html`<div
      class="cores"
      ?data-many=${bars.length > 12}
      role="img"
      aria-label="${cores.length} cores, the busiest at ${percent(Math.max(...cores), this.language)}%"
    >
      ${bars.map((v) => column(v / 100, level(v)))}
    </div>`;
  }

  /**
   * The other numbers. Tapped, one goes up to the graph and shows a small graph to say so; a disk
   * opens the list of disks and shows a chevron.
   */
  private numbers(stats: Stat[], graph: boolean) {
    if (!stats.length) return nothing;
    const tile = (n: Stat) => {
      const does = isDisk(n.id) ? "disks" : graph && n.series ? "graph" : null;
      const level = marked(n);
      const inside = html`<span class="gauge">
          ${dial(n.value / n.full, n.level)}
          <span class="value" ?data-long=${n.text.length > 3}
            ><hp-number .text=${n.text} .value=${n.value} .quick=${this.moment != null}></hp-number
          ></span>
          <span class="unit">${n.unit}</span>
        </span>
        <span class="words">
          <span class="name fit" data-fill=${level ?? "ok"}
            >${level ? ALERT[level] : nothing}<span class="long">${n.label}</span>${
              n.short && n.short !== n.label ? html`<span class="short">${n.short}</span>` : nothing
            }</span
          >
          <span class="quiet note fit" title=${n.note}
            ><span class="long">${n.note}</span>${
              n.shortNote ? html`<span class="short">${n.shortNote}</span>` : nothing
            }</span
          >
        </span>
        ${does ? html`<span class="glyph">${does === "disks" ? CHEVRON : GRAPH}</span>` : nothing}`;
      const said = `${n.label}${level ? `, ${LEVEL_WORD[level]}` : ""}: ${n.text} ${n.unit}, ${n.note}`;
      if (does === "disks")
        return html`<button
          class="stat now-only"
          data-id=${n.id}
          aria-haspopup="dialog"
          aria-label="${said}. Show all disks"
          @click=${(e: Event) => this.show("disks", e)}
        >
          ${inside}
        </button>`;
      if (!does) return html`<div class="stat" data-id=${n.id}>${inside}</div>`;
      return html`<button
        class="stat"
        data-id=${n.id}
        aria-label="${said}. Show it in the graph"
        @click=${(e: Event) => void this.pick(n, e.currentTarget as HTMLElement)}
      >
        ${inside}
      </button>`;
    };
    return html`<div class="part stats" data-count=${stats.length}>${stats.map(tile)}</div>`;
  }

  private fullWord(d: Disk): string {
    return raised(fullness(d.level)) ? ", very full" : "";
  }

  /** A line per disk. With more than fit, the fullest ones; the popup has them all. */
  private disks(disks: Disk[]) {
    if (!disks.length) return nothing;
    const { language: l, names } = this.wording;
    // the system's own disk always has a place
    const fullest = [...disks]
      .sort((a, b) => +isSystem(b) - +isSystem(a) || b.percent - a.percent)
      .slice(0, MAX_DISKS);
    const shown = disks.filter((d) => fullest.includes(d));
    const more = disks.length - shown.length;
    const told = shown.map(
      (d) => `${nameOf(d, names)} ${percent(d.percent, l)}% full${this.fullWord(d)}`,
    );
    return html`<button
      class="part disks"
      data-count=${shown.length}
      aria-haspopup="dialog"
      aria-label="Disks: ${told.join(", ")}${more ? `, and ${more} more` : ""}. Show all disks"
      @click=${(e: Event) => this.show("disks", e)}
    >
      <span class="head">Disks <span class="chevron">${CHEVRON}</span></span>
      ${shown.map(
        (d) =>
          html`<span class="disk">
            <span class="marked" data-fill=${fullness(d.level)}
              >${ALERT[fullness(d.level)]}<span class="clip" dir="auto" title=${d.path}
                >${nameOf(d, names)}</span
              ></span
            >
            <span class="percent">${percent(d.percent, l)}<small>%</small></span>
            ${bar(d.percent / 100, fullness(d.level))}
            <span class="quiet">${storage(d.free, l)} free</span>
          </span>`,
      )}
      ${
        more
          ? html`<span class="quiet extra"
              >${more} more <span class="chevron">${CHEVRON}</span></span
            >`
          : nothing
      }
    </button>`;
  }

  /** A pair of rates with their graph, one up from the middle and the other down. */
  private rates(
    s: Snapshot,
    offline: boolean,
    { title, both, pair }: { title: string; both: boolean; pair: [Rate, Rate] },
  ): TemplateResult {
    const l = this.language;
    const [first, second] = pair;
    const { points } = this.link;
    const value = (r: Rate): number | null =>
      this.moment == null ? r.value : readingAt(points, r.series, this.moment);
    const amount = (v: number | null): [string, string] => (v == null ? ["–", ""] : rate(v, l));
    const line = (r: Rate, cls: string) => {
      const now = value(r);
      const [n, unit] = amount(now);
      const said = `${r.label}: ${now == null ? "not known yet" : `${n} ${unit}`}`;
      return html`<span class=${cls} role="img" aria-label=${said}>
        <i class="key"></i><span class="word">${r.word}</span
        ><span class="amount"
          ><hp-number .text=${n} .value=${now ?? 0} .quick=${this.moment != null}></hp-number
          ><small>${unit}</small></span
        >
      </span>`;
    };
    const peak = Math.max(0, ...pair.flatMap((r) => inView(points, r.series).values));
    return html`<div class="flow ${both ? "" : "part"}">
      <span class="head"
        >${title}${
          peak >= 50
            ? html`<span class="peak" aria-hidden="true">peak ${rate(peak, l).join(" ")}</span>`
            : nothing
        }</span
      >
      <span class="rates">${line(first, "first")} ${line(second, "second")}</span>
      <hp-flow
        class="traffic"
        ?rewinds=${!offline}
        aria-hidden="true"
        .series=${[first.series, second.series]}
        .points=${points}
        .interval=${s.interval}
        .tint=${this.config?.color ?? ""}
        .live=${!offline}
        .held=${this.moment}
      ></hp-flow>
    </div>`;
  }

  /** What feeds the machine: the UPS, what it is up to, and how much is left in its battery. */
  private supply() {
    const { unit } = this;
    if (!unit) return nothing;
    const l = this.language;
    const { level, battery } = powerState(unit);
    const left = timeLeft(unit, l);
    const text = battery ? powerText(unit, l) : powerState(unit).text;
    // The battery where the unit tells its charge; otherwise how much it carries
    const shown =
      unit.charge != null
        ? { value: unit.charge, word: "", name: unit.estimated ? "battery about" : "battery" }
        : unit.load != null
          ? { value: unit.load, word: " load", name: "load" }
          : null;
    const more =
      battery || (!left && unit.voltage == null)
        ? ""
        : left
          ? `, ${left} on battery`
          : `, ${Math.round(unit.voltage!)} V`;
    const said = [
      `${unit.name}${more}: ${text}`,
      shown && `${shown.name} ${percent(shown.value, l)}%`,
      unit.alarm && `alarm: ${unit.alarm}`,
    ].filter(Boolean);
    const tone = battery && level !== "off" ? level : "ok";
    // the battery's own colour tells the level while it runs from it
    const lamp = shown?.word !== "" || (!battery && raised(level === "off" ? "ok" : level));
    return html`<div class="part supply" role="group" aria-label=${said.join(", ")}>
      ${shown && !shown.word ? cell(shown.value / 100, tone) : nothing}
      <span class="names">
        <span class="told" data-level=${level}
          >${lamp ? html`<i class="lamp"></i>` : nothing}${text}</span
        >
        <span class="quiet clip" title=${unit.name}>${unit.name}${more}</span>
        ${
          unit.alarm
            ? html`<span class="alarm" data-fill="warning"
                >${ALERT.warning}<span class="clip" title=${unit.alarm}>${unit.alarm}</span></span
              >`
            : nothing
        }
      </span>
      ${
        shown
          ? html`<span class="amount"
              >${unit.estimated && !shown.word ? "~" : nothing}<hp-number
                .text=${percent(shown.value, l)}
                .value=${shown.value}
              ></hp-number
              ><small>%${shown.word}</small></span
            >`
          : nothing
      }
    </div>`;
  }

  /** Whether the network and disk activity share a row. */
  private get together(): boolean {
    const { snapshot } = this.link;
    return !!snapshot && !!paired(resolve(this.config!, snapshot.disks).sections, snapshot);
  }

  private network(s: Snapshot, offline: boolean) {
    if (!s.network) return nothing;
    const { rx, tx } = s.network;
    return this.rates(s, offline, {
      title: "Network",
      both: this.together,
      pair: [
        { label: "Download", word: "Down", value: rx, series: "rx" },
        { label: "Upload", word: "Up", value: tx, series: "tx" },
      ],
    });
  }

  private activity(s: Snapshot, offline: boolean) {
    if (!s.activity) return nothing;
    const { read, write } = s.activity;
    return this.rates(s, offline, {
      title: "Disk activity",
      both: this.together,
      pair: [
        { label: "Read from disks", word: "Read", value: read, series: "read" },
        { label: "Written to disks", word: "Write", value: write, series: "write" },
      ],
    });
  }

  private more(offline: boolean) {
    return html`<button
      class="part more"
      aria-haspopup="dialog"
      aria-disabled=${offline ? "true" : "false"}
      @click=${(e: Event) => !offline && this.show("running", e)}
    >
      <span>What's running</span>
      ${
        offline
          ? html`<span class="later">When online</span>`
          : html`<span class="chevron">${CHEVRON}</span>`
      }
    </button>`;
  }

  private popup(name: string, s: Snapshot, chosen: Disk[], offline: boolean) {
    if (!this.open) return nothing;
    return html`<dialog
      class=${offline ? "offline" : ""}
      aria-labelledby="title about"
      @close=${this.closed}
      @cancel=${this.cancelled}
      @click=${(e: Event) => e.target === e.currentTarget && this.hide()}
    >
      <div class="sheet">
        <div class="title">
          <div>
            <h2 id="title">${name}</h2>
            <div class="quiet" id="about">
              ${this.open === "disks" ? "Disks" : "What's running"}
            </div>
          </div>
          <button class="close" aria-label="Close" autofocus @click=${this.hide}>${CLOSE}</button>
        </div>
        <div class="lists">
          ${
            offline
              ? html`<p class="then">
                  ${this.lastSeen()}. These are the last readings, from ${this.lastReading(s)}.
                </p>`
              : nothing
          }
          ${this.open === "disks" ? this.allDisks(s, chosen) : this.running(s)} ${this.device()}
        </div>
      </div>
    </dialog>`;
  }

  /** The machine's page in Home Assistant, with its sensors and their history. */
  private device() {
    const id = this.config?.host ?? this.link.info?.id;
    const device = Object.values(this.hass?.devices ?? {}).find((d) =>
      d.identifiers?.some(([domain, of]) => domain === DOMAIN && of === id),
    );
    if (!device || !this.hass?.user?.is_admin) return nothing;
    return html`<a class="page" href="/config/devices/device/${device.id}"
      >Sensors and history <span class="chevron">${CHEVRON}</span></a
    >`;
  }

  private running(s: Snapshot) {
    const { details } = this.link;
    if (!details) return html`<section class="quiet">Reading what's running</section>`;
    const l = this.language;
    const { containers, processes } = details;
    const up = containers?.filter((c) => c.running).length ?? 0;
    const now = Date.now() / 1000;
    const place = (level: string): number =>
      level === "critical" ? 0 : level === "warning" ? 1 : level === "off" ? 3 : 2;
    const shown = containers
      ?.map((c: Container) => ({ ...c, ...stateOf(c, false, now, l) }))
      .sort(
        (a, b) =>
          place(a.level) - place(b.level) ||
          (b.cpu ?? 0) - (a.cpu ?? 0) ||
          a.name.localeCompare(b.name),
      );
    const total = s.memory?.total;
    // against the busiest one, and from a few percent up, so that idling doesn't look like work
    const part = (cpu: number | null, all: (number | null)[]): string =>
      ((cpu ?? 0) / Math.max(3, ...all.map((v) => v ?? 0))).toFixed(3);
    const top = processes?.slice(0, ROWS);
    const heads = html`<span class="quiet">CPU</span><span class="quiet">Memory</span>`;
    return html`<section>
        <div class="row head">
          <h3>Busiest processes</h3>
          ${heads}
        </div>
        ${
          top?.map(
            (p) =>
              html`<div
                class="row busy"
                style="--v:${part(
                  p.cpu,
                  top.map((o) => o.cpu),
                )}"
              >
                <span class="long"
                  >${p.name}${p.count > 1 ? html` <span class="quiet">×${p.count}</span>` : nothing}</span
                >
                <span>${share(p.cpu, l)}%</span>
                <span class="quiet"
                  >${
                    total
                      ? memory((p.memory_percent / 100) * total, l)
                      : `${share(p.memory_percent, l)}%`
                  }</span
                >
              </div>`,
          ) ?? html`<div class="quiet">Still reading. On Windows this can take half a minute.</div>`
        }
      </section>
      ${
        shown?.length
          ? html`<section>
              <div class="row head">
                <h3>
                  Containers <span class="quiet">${up} of ${containers!.length} running</span>
                </h3>
                ${heads}
              </div>
              ${shown.map(
                (c) =>
                  html`<div
                    class="row ${c.level === "ok" ? "busy" : "state-only"} ${c.level === "off" ? "off" : ""}"
                    style="--v:${part(
                      c.cpu,
                      shown.map((o) => o.cpu),
                    )}"
                  >
                    <span class="marked" data-fill=${c.level}
                      >${c.level === "off" || c.level === "waiting" ? nothing : ALERT[c.level]}<span
                        class="long"
                        >${c.name}</span
                      ></span
                    >
                    ${
                      c.level === "ok"
                        ? html`<span>${c.cpu == null ? "–" : `${share(c.cpu, l)}%`}</span>
                            <span class="quiet"
                              >${c.memory == null ? "–" : memory(c.memory, l)}</span
                            >`
                        : html`<span class="wide">${c.text}</span>`
                    }
                  </div>`,
              )}
            </section>`
          : nothing
      }`;
  }

  /** Every disk, the fullest first, the ones the card leaves out too, and what each drive reads and writes. */
  private allDisks(s: Snapshot, chosen: Disk[]) {
    const { language: l, names } = this.wording;
    const amount = (v: number | null): string => (v == null ? "–" : rate(v, l).join(" "));
    const left = this.config?.disks?.length ? s.disks.filter((d) => !chosen.includes(d)) : [];
    return html`<section>
        ${[...s.disks]
          .sort((a, b) => b.percent - a.percent)
          .map((d) => {
            const name = nameOf(d, names);
            return html`<div class="whole">
              <div>
                <span class="marked" data-fill=${fullness(d.level)}
                  >${ALERT[fullness(d.level)]}<span class="clip">${name}</span>${
                    left.includes(d) ? html` <span class="quiet">· not on the card</span>` : nothing
                  }</span
                >
                <span>${percent(d.percent, l)}%</span>
              </div>
              ${bar(d.percent / 100, fullness(d.level))}
              <div class="quiet">
                <span class="clip">${name === d.path ? "" : d.path}</span>
                <span
                  >${storage(d.used, l)} used, ${storage(d.free, l)} free of
                  ${storage(d.size, l)}</span
                >
              </div>
            </div>`;
          })}
      </section>
      ${
        s.drives.length
          ? html`<section>
              <div class="row drive">
                <h3>Activity by drive</h3>
                <span class="quiet">Read</span><span class="quiet">Write</span>
              </div>
              ${s.drives.map(
                (d) =>
                  html`<div class="row drive">
                    <span class="clip">${d.name}</span>
                    <span>${amount(d.read)}</span><span>${amount(d.write)}</span>
                  </div>`,
              )}
            </section>`
          : nothing
      }`;
  }
}

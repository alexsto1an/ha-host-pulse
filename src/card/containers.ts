// The containers of one or more machines, the ones with trouble first. Tapping one opens its details.
import { html, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { CONTAINERS_EDITOR_TAG, DOMAIN } from "../const";
import {
  COLUMN,
  ContainersLink,
  numberOf,
  rowsOf,
  Sorter,
  type ContainerRow,
  type ContainerStat,
} from "../data/containers";
import { FleetLink, needsAttention, Order, overall } from "../data/fleet";
import { memory, rate, share } from "../data/format";
import type { Level } from "../data/types";
import type { HomeAssistant } from "../ha/types";
import { bar, column } from "./meters";
import {
  checkContainers,
  CONTAINERS_TITLE,
  containerStats,
  DEFAULT_LIMIT,
  DEFAULT_SORT,
  type ContainersConfig,
} from "./containers-config";
import { containersStyles } from "./containers-styles";
import { listStyles } from "./list-styles";
import { ListCard } from "./list";
import { base } from "./styles";

interface Group {
  /** The machine's name; none when the rows of all of them are together. */
  name: string | null;
  rows: ContainerRow[];
}

/** Fewer say nothing as a picture, and more don't fit. */
const [FEWEST, MOST] = [4, 120];
/** Up to this many stand beside the headings of the columns; more take a line of their own. */
const BESIDE = 40;
/** Percent: the scale of the picture starts here, so that idling doesn't look like work. */
const IDLE = 5;

const count = (n: number): string => (n === 1 ? "1 container" : `${n} containers`);

export class HostPulseContainersCard extends ListCard<ContainersConfig, "list" | { id: string }> {
  static override styles = [base, listStyles, containersStyles];

  private fleet = new FleetLink(
    () => this.requestUpdate(),
    () => new ContainersLink(() => this.requestUpdate()),
  );
  private orders = new Map<string, { sorter: Sorter; order: Order<ContainerRow> }>();
  private groups: Group[] = [];
  private rows: ContainerRow[] = [];
  /** By machine and name: in the picture above the list each keeps its place. */
  private standing: ContainerRow[][] = [];
  /** Whether the details were opened from the list in the popup. */
  private fromList = false;

  static getConfigElement(): HTMLElement {
    return document.createElement(CONTAINERS_EDITOR_TAG);
  }

  static getStubConfig(): Omit<ContainersConfig, "type"> {
    return {};
  }

  setConfig(config: ContainersConfig): void {
    checkContainers(config);
    this.take(config);
  }

  /** In rows of 50 pixels. */
  getCardSize(): number {
    if (this.config?.view === "line") return 1;
    const limit = this.config?.limit ?? DEFAULT_LIMIT;
    const rows = Math.min(limit || Infinity, this.rows.length || DEFAULT_LIMIT);
    const tall = this.config?.view === "tiles" ? 28 : 52;
    return Math.round(((this.rows.length < FEWEST ? 118 : 164) + tall * rows) / 50);
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6, rows: "auto" };
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.fleet.leave();
  }

  protected override follow(hass: HomeAssistant, config: ContainersConfig): void {
    this.fleet.follow(hass, config.hosts);
  }

  protected override willUpdate(): void {
    const { config } = this;
    if (!config) return;
    const now = Date.now() / 1000;
    const hosts = this.fleet.chosen(config.hosts).map((h) => ({
      name: config.machines?.[h.id]?.name || h.name,
      id: h.id,
      rows: rowsOf(h, this.fleet.links.get(h.id), config.machines?.[h.id], now, this.language),
    }));
    this.standing = hosts.map((h) =>
      [...h.rows].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })),
    );
    const before = this.rows.map((r) => r.id);
    this.groups = (
      config.group
        ? hosts.map((h) => ({ name: h.name, rows: this.arrange(h.id, h.rows, now) }))
        : [
            {
              name: null,
              rows: this.arrange(
                "",
                hosts.flatMap((h) => h.rows),
                now,
              ),
            },
          ]
    ).filter((g) => g.rows.length);
    this.rows = this.groups.flatMap((g) => g.rows);
    const after = this.rows.map((r) => r.id);
    const same = before.length === after.length && before.every((id) => after.includes(id));
    if (same && before.join() !== after.join()) this.rowsMove();
  }

  private arrange(key: string, rows: ContainerRow[], now: number): ContainerRow[] {
    let own = this.orders.get(key);
    if (!own) this.orders.set(key, (own = { sorter: new Sorter(), order: new Order() }));
    const sorted = own.sorter.sort(rows, this.config!.sort ?? DEFAULT_SORT, now, this.still);
    return this.config!.trouble_first === false
      ? sorted
      : own.order.arrange(sorted, now, this.still);
  }

  /** The names of machines that don't answer. */
  private offline(which: (link: ContainersLink) => boolean): string[] {
    return this.fleet.chosen(this.config!.hosts).flatMap((h) => {
      const link = this.fleet.links.get(h.id);
      const name = this.config!.machines?.[h.id]?.name || h.name;
      return link?.state === "offline" && which(link) ? [name] : [];
    });
  }

  protected override render() {
    const { config, rows } = this;
    if (!config) return nothing;
    const title = config.title || CONTAINERS_TITLE;
    if (!rows.length) return this.nothingYet(title);
    const known = rows.filter((r) => r.level !== "waiting");
    const up = known.filter((r) => r.container.running).length;
    const bad = rows.filter(needsAttention);
    // One that never had a container doesn't matter here
    const offline = this.offline((l) => l.containers.length > 0);
    const running = up === known.length ? `${up} running` : `${up} of ${known.length} running`;
    const about =
      config.view === "line" && bad.length === 1
        ? `${bad[0]!.name}: ${bad[0]!.text}`
        : config.view === "line" && bad.length
          ? bad.map((r) => r.name).join(", ")
          : [known.length ? running : "", offline.length ? `${offline.join(", ")} offline` : ""]
              .filter(Boolean)
              .join(", ");
    const { level, text } = overall(rows);
    const line = config.view === "line";
    const lights = line ? this.lights(rows, text) : null;
    const state = known.length
      ? (lights ?? html`<span class="state" data-level=${level}><bdi>${text}</bdi></span>`)
      : nothing;
    return html`<ha-card>
        ${this.top(title, about, state, line)} ${line ? nothing : this.list(config, false)}
      </ha-card>
      ${this.popup(config, title)}`;
  }

  private nothingYet(title: string) {
    const { hosts, missing, links } = this.fleet;
    const all = [...links.values()];
    const offline = this.offline((l) => l.engine !== false);
    const chosen = this.fleet.chosen(this.config!.hosts);
    const message = missing
      ? "Host Pulse isn't set up. Add a machine under Settings, Devices & services."
      : hosts && !hosts.length
        ? "No machines yet. Add one under Settings, Devices & services."
        : hosts && !chosen.length
          ? "The machines chosen for this card are gone. Pick others in its settings."
          : all.some((l) => l.containers.length)
            ? "All containers are hidden in this card's settings."
            : offline.length
              ? `${offline.join(", ")} ${offline.length > 1 ? "are" : "is"} offline.`
              : !all.length || all.some((l) => l.state === "connecting")
                ? "Looking for your containers"
                : all.some((l) => l.engine)
                  ? "No containers are running."
                  : "Glances doesn't see a container engine, such as Docker, on these machines.";
    return html`<ha-card>
      <div class="top">
        <span class="heading" role="heading" aria-level="2">${title}</span>
      </div>
      <div class="message" role="status">${message}</div>
    </ha-card>`;
  }

  /** Every container at once, also those the list leaves out: how busy each is, next to the busiest. */
  private skyline() {
    const all = this.standing.flat();
    if (all.length < FEWEST || all.length > MOST) return nothing;
    const works = (r: ContainerRow): boolean => r.level !== "waiting" && r.container.running;
    const busiest = Math.max(IDLE, ...all.map((r) => (works(r) ? (r.container.cpu ?? 0) : 0)));
    const one = (r: ContainerRow) =>
      html`<span class="one" data-level=${r.level} ?data-at=${r.id === this.at} title=${r.name}
        >${
          works(r) || needsAttention(r)
            ? column(
                works(r) ? (r.container.cpu ?? 0) / busiest : 0,
                needsAttention(r) ? (r.level as Level) : "ok",
              )
            : nothing
        }</span
      >`;
    return html`<div
      class="skyline"
      aria-hidden="true"
      ?data-picked=${all.some((r) => r.id === this.at)}
      style="--n:${all.length};--m:${this.standing.filter((rows) => rows.length).length - 1}"
    >
      ${this.standing.map((rows) => (rows.length ? html`<span>${rows.map(one)}</span>` : nothing))}
    </div>`;
  }

  private list(config: ContainersConfig, inPopup: boolean) {
    const stats = containerStats(config);
    const tiles = config.view === "tiles" && !inPopup;
    const limit = inPopup ? 0 : (config.limit ?? DEFAULT_LIMIT);
    const several = new Set(this.rows.map((r) => r.host)).size > 1 && !config.group;
    const cut = limit > 0 && this.groups.some((g) => g.rows.length > limit);
    const above = inPopup ? nothing : this.skyline();
    const beside = !tiles && this.rows.length <= BESIDE;
    return html`<div class="list ${tiles ? "tiled" : ""}" ?data-many=${stats.length > 2}>
        ${
          tiles
            ? above
            : html`${beside ? nothing : above}
                <div class="labels quiet" aria-hidden="true">
                  <span class="names">${beside ? above : nothing}</span>
                  ${stats.map((id, i) => html`<span class="cell ${i > 1 ? "extra" : ""}">${COLUMN[id]}</span>`)}
                </div>`
        }
        ${this.groups.map(
          (g) =>
            html`${g.name == null ? nothing : html`<h3 class="group">${g.name}</h3>`}
            ${this.items(
              repeat(
                limit ? g.rows.slice(0, limit) : g.rows,
                (r) => r.id,
                (r) => (tiles ? this.tile(r, stats) : this.row(r, stats, several, inPopup)),
              ),
            )}`,
        )}
      </div>
      ${cut ? this.all(`All ${count(this.rows.length)}`) : nothing}`;
  }

  private numbers(row: ContainerRow, stats: ContainerStat[]) {
    const { container: c, level } = row;
    // nothing to measure: the words get the whole row
    if (!c.running || level === "waiting") return [];
    return stats.map((id) => numberOf(id, c, this.language));
  }

  private details(id: string, inPopup: boolean, e: Event): void {
    this.fromList = inPopup;
    void this.show({ id }, e);
  }

  private row(row: ContainerRow, stats: ContainerStat[], several: boolean, inPopup: boolean) {
    const text =
      several && row.level !== "waiting"
        ? `${row.machine}, ${row.text[0]!.toLowerCase()}${row.text.slice(1)}`
        : row.text;
    const numbers = this.numbers(row, stats);
    const said = numbers.flatMap((n, i) => (n ? `${stats[i]} ${n.text} ${n.unit}` : [])).join(", ");
    return html`<button
      class="item"
      data-id=${row.id}
      data-level=${row.level}
      aria-haspopup=${inPopup ? nothing : "dialog"}
      aria-label="${row.name}: ${text}. ${said}"
      @click=${(e: Event) => this.details(row.id, inPopup, e)}
    >
      <i class="lamp"></i>
      <span class="names">
        <span class="name clip">${row.name}</span>
        <span class="quiet clip" title=${text}>${text}</span>
      </span>
      ${numbers.map(
        (n, i) =>
          html`<span class="cell ${i > 1 ? "extra" : ""}">
            ${
              n
                ? html`<span class="amount"
                      ><hp-number .text=${n.text} .value=${n.value}></hp-number
                      ><small class=${n.unit === "%" ? "" : "word"}>${n.unit}</small></span
                    >${
                      n.part == null
                        ? nothing
                        : column(
                            n.part,
                            stats[i] === "memory" && row.level === "warning" ? "warning" : "ok",
                          )
                    }`
                : html`<span class="amount none">–</span>`
            }
          </span>`,
      )}
    </button>`;
  }

  private tile(row: ContainerRow, stats: ContainerStat[]) {
    const numbers = this.numbers(row, stats).filter((n) => n != null);
    const amounts = numbers.map((n) => `${n.text}${n.unit === "%" ? "" : " "}${n.unit}`);
    const text = row.level === "ok" && amounts.length ? amounts.join(", ") : row.text;
    return html`<button
      class="item tile"
      data-id=${row.id}
      data-level=${row.level}
      aria-haspopup="dialog"
      aria-label="${row.name}: ${row.text}. ${text}"
      @click=${(e: Event) => this.details(row.id, false, e)}
    >
      <i class="lamp"></i>
      <span class="names">
        <span class="name clip">${row.name}</span>
        <span class="quiet clip" title=${text}>${text}</span>
      </span>
    </button>`;
  }

  private popup(config: ContainersConfig, title: string) {
    const { open } = this;
    if (!open) return nothing;
    if (open === "list") {
      const { level, text } = overall(this.rows);
      const about = html`<div class="quiet told" data-level=${level}><bdi>${text}</bdi></div>`;
      return this.sheet({ title, about, body: this.list(config, true) });
    }
    const row = this.rows.find((r) => r.id === open.id);
    return this.sheet({
      title: row?.name ?? "Removed",
      about: html`<div class="quiet told" data-level=${row?.level ?? "waiting"}>
        <bdi>${row?.text}</bdi>
      </div>`,
      ...(this.fromList
        ? { back: { label: "All containers", go: () => void this.show("list", undefined, true) } }
        : {}),
      body: row
        ? this.about(row)
        : html`<div class="message">This container is no longer in the list.</div>`,
    });
  }

  private about(row: ContainerRow) {
    const { container: c, machine } = row;
    const l = this.language;
    const speed = (v: number | null): string => (v == null ? "–" : rate(v, l).join(" "));
    const facts: [string, unknown][] = [["Machine", machine]];
    if (c.running) {
      facts.unshift(
        ["Network", c.rx == null && c.tx == null ? "Not measured" : pair("Down", c.rx, "Up", c.tx)],
        [
          "Disk",
          c.read == null && c.write == null
            ? "Not measured"
            : pair("Read", c.read, "Write", c.write),
        ],
      );
    }
    if (row.name !== c.name) facts.push(["Container", c.name]);
    if (c.image) facts.push(["Image", c.image]);
    if (c.ports) facts.push(["Ports", c.ports.split(",").join(", ")]);
    function pair(a: string, x: number | null, b: string, y: number | null) {
      return html`<span class="quiet">${a}</span> ${speed(x)}
        <span class="quiet second">${b}</span> ${speed(y)}`;
    }
    const of = c.memory_limit ? memory(c.memory_limit, l) : null;
    return html`<section>
      ${
        c.running
          ? html`<div class="two">
              <div>
                <div class="quiet">Processor</div>
                <div class="big">${c.cpu == null ? "–" : share(c.cpu, l)}<small>%</small></div>
                ${bar((c.cpu ?? 0) / 100, "ok")}
                <div class="quiet">of the whole machine</div>
              </div>
              <div>
                <div class="quiet">Memory</div>
                <div class="big">
                  ${c.memory == null ? "–" : memory(c.memory, l).split(" ")[0]}<small
                    >${c.memory == null ? "" : memory(c.memory, l).split(" ")[1]}</small
                  >
                </div>
                ${bar((c.memory ?? 0) / (c.memory_limit || Infinity), row.level === "warning" ? "warning" : "ok")}
                <div class="quiet">${of ? (c.limited ? `limited to ${of}` : `of ${of}`) : ""}</div>
              </div>
            </div>`
          : nothing
      }
      <dl>
        ${facts.map(
          ([name, value]) =>
            html`<dt class="quiet">${name}</dt>
              <dd>${value}</dd>`,
        )}
      </dl>
      ${
        c.status === "stopped" && this.hass?.user?.is_admin && row.level !== "waiting"
          ? html`<div class="forget">
              <button @click=${() => this.forget(row)}>Remove from the list</button>
              <span class="quiet">It returns by itself when it runs again.</span>
            </div>`
          : nothing
      }
    </section>`;
  }

  private async forget(row: ContainerRow): Promise<void> {
    await this.hass!.callWS({
      type: `${DOMAIN}/forget_container`,
      entry_id: row.host,
      name: row.container.name,
    });
    if (this.fromList) await this.show("list", undefined, true);
    else this.hide();
  }
}

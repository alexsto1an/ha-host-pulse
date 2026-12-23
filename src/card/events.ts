// What happened to one or more machines, day by day. Tapping an entry opens its details.
import { html, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { EVENTS_EDITOR_TAG } from "../const";
import { Clock } from "../data/clock";
import {
  entriesOf,
  eventful,
  EventsLink,
  firstOf,
  highest,
  lowest,
  marks,
  sections,
  shared,
  type Entry,
  type Section,
} from "../data/events";
import { FleetLink, overall } from "../data/fleet";
import { duration } from "../data/format";
import type { HomeAssistant } from "../ha/types";
import {
  checkEvents,
  DEFAULT_DAYS,
  DEFAULT_EVENTS_LIMIT,
  eventKinds,
  EVENTS_TITLE,
  type EventsConfig,
} from "./events-config";
import { eventIcon } from "./events-icons";
import { eventsStyles } from "./events-styles";
import { ListCard } from "./list";
import { listStyles } from "./list-styles";
import { base } from "./styles";

const HOUR = 3600;
const DAY = 86400;
const TODAY = "Today";
/** The part of the picture a heading in it needs to its right. */
const ROOM = 0.13;
const ROOM_TODAY = 0.09;

/** "8 minutes so far" needs saying again now and then, and so does "Today". */
const CLOCK_MS = 30_000;

export class HostPulseEventsCard extends ListCard<EventsConfig, "list" | { id: string }> {
  static override styles = [base, listStyles, eventsStyles];

  private fleet = new FleetLink(
    () => this.requestUpdate(),
    () => new EventsLink(() => this.requestUpdate()),
  );
  private entries: Entry[] = [];
  private sections: Section[] = [];
  private clock = new Clock(undefined);
  private now = 0;
  private settled = false;
  private timer: ReturnType<typeof setInterval> | undefined;
  /** Whether the details were opened from the list in the popup. */
  private fromList = false;

  static getConfigElement(): HTMLElement {
    return document.createElement(EVENTS_EDITOR_TAG);
  }

  static getStubConfig(): Omit<EventsConfig, "type"> {
    return {};
  }

  setConfig(config: EventsConfig): void {
    checkEvents(config);
    this.take(config);
  }

  /** In rows of 50 pixels. */
  getCardSize(): number {
    if (this.config?.view === "line") return 1;
    const limit = this.config?.limit ?? DEFAULT_EVENTS_LIMIT;
    return Math.round((186 + 56 * Math.min(limit || Infinity, this.entries.length || 2)) / 50);
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6, rows: "auto" };
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.timer = setInterval(() => this.requestUpdate(), CLOCK_MS);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    clearInterval(this.timer);
    this.fleet.leave();
  }

  protected override follow(hass: HomeAssistant, config: EventsConfig): void {
    this.fleet.follow(hass, config.hosts);
  }

  protected override willUpdate(): void {
    const { config } = this;
    if (!config) return;
    this.now = Date.now() / 1000;
    this.clock = new Clock(this.hass);
    const from = this.now - (config.days ?? DEFAULT_DAYS) * 86400;
    const kinds = eventKinds(config);
    const before = this.entries.map((e) => e.id);
    // While the page loads, machines answer one after the other
    const settled = this.settled;
    this.settled = [...this.fleet.links.values()].every((l) => l.state !== "connecting");
    const words = { language: this.language, fahrenheit: this.fahrenheit };
    const entries = shared(
      this.fleet
        .chosen(config.hosts)
        .flatMap((h) =>
          entriesOf(
            h,
            this.fleet.links.get(h.id)?.events ?? [],
            config.machines?.[h.id],
            kinds,
            this.now,
            words,
          ),
        ),
    ).filter((e) => e.end == null || e.end >= from);
    this.sections = sections(entries, config.ongoing_first !== false, (t) => this.clock.day(t));
    this.entries = this.sections.flatMap((s) => s.entries);
    const after = this.entries.map((e) => e.id);
    if (settled && before.join() !== after.join()) this.rowsMove();
  }

  protected override render() {
    const { config, entries } = this;
    if (!config) return nothing;
    const title = config.title || EVENTS_TITLE;
    if (!entries.length) return this.nothingYet(title);
    const { level, text } = this.state();
    const line = config.view === "line";
    const now = entries.flatMap((e) => (e.level === "past" ? [] : { level: e.level }));
    const lights = line && now.length ? this.lights(now, text) : null;
    const first = entries[0]!;
    const about = line
      ? `${this.clock.brief(first.start, this.now)} ${first.title}`
      : eventful(entries, this.since(), this.now, this.language);
    const state = lights ?? html`<span class="state" data-level=${level}><bdi>${text}</bdi></span>`;
    return html`<ha-card>
        ${this.top(title, about, state, line)}
        ${line ? nothing : html`${this.ribbon()} ${this.list(config, false)}`}
      </ha-card>
      ${this.popup(config, title)}`;
  }

  /** The days the card shows, side by side: each entry where it began, as long as it lasted. */
  private ribbon() {
    const from = this.now - (this.config!.days ?? DEFAULT_DAYS) * DAY;
    const all = marks(this.entries, from, this.now);
    const lanes = Math.max(...all.map((m) => m.lane)) + 1;
    return html`<div
      class="ribbon"
      aria-hidden="true"
      ?data-picked=${all.some((m) => m.entry.id === this.at)}
      style="--lanes:${lanes}"
    >
      ${this.headings(from).map(
        ({ at, text }) =>
          html`<span class="day" ?data-today=${text === TODAY} style="--from:${at.toFixed(4)}"
            ><span>${text}</span></span
          >`,
      )}
      ${repeat(
        all,
        (m) => m.entry.id,
        ({ entry, from: a, to, lane }) =>
          html`<i
            class="mark"
            data-level=${entry.level}
            ?data-now=${entry.end == null}
            ?data-at=${entry.id === this.at}
            style="--from:${a.toFixed(4)};--long:${(to - a).toFixed(4)};--lane:${lane}"
          ></i>`,
      )}
    </div>`;
  }

  /** Where days begin in the picture; for one day some hours, and for many a day in every few. */
  private headings(from: number): { at: number; text: string }[] {
    const { clock, now } = this;
    const span = now - from;
    const days = Math.round(span / DAY);
    const today = clock.dayStart(now);
    const found: number[] = [];
    if (days <= 2) for (let t = today + 18 * HOUR; t > from; t -= 6 * days * HOUR) found.unshift(t);
    else {
      const step = Math.ceil(days / 7);
      // from noon to noon, whatever the clocks did in between
      for (let k = 0; k <= days; k += step)
        found.unshift(clock.dayStart(today + DAY / 2 - k * DAY));
    }
    return found
      .filter((t) => t >= from && t < now)
      .map((t) => ({
        at: (t - from) / span,
        text:
          days <= 2
            ? clock.hour(t)
            : days > 7
              ? clock.date(t)
              : t === today
                ? TODAY
                : clock.weekday(t),
      }))
      .map((h) => (1 - h.at < (h.text === TODAY ? ROOM_TODAY : ROOM) ? { ...h, text: "" } : h));
  }

  /** What goes on now; what is over counts no more. */
  private state() {
    return overall(this.entries.flatMap(({ level }) => (level === "past" ? [] : { level })));
  }

  /** Since when all of the machines are followed. */
  private since(): number | null {
    const all = [...this.fleet.links.values()].flatMap((l) => l.since ?? []);
    return all.length ? Math.max(...all) : null;
  }

  private nothingYet(title: string) {
    const { hosts, missing, links } = this.fleet;
    const all = [...links.values()];
    const days = this.config!.days ?? DEFAULT_DAYS;
    const since = this.since();
    const young = since != null && this.now - since < days * 86400;
    const message = missing
      ? "Host Pulse isn't set up. Add a machine under Settings, Devices & services."
      : hosts && !hosts.length
        ? "No machines yet. Add one under Settings, Devices & services."
        : hosts && !this.fleet.chosen(this.config!.hosts).length
          ? "The machines chosen for this card are gone. Pick others in its settings."
          : !all.length || all.some((l) => l.state === "connecting")
            ? "Looking at what happened"
            : all.every((l) => l.state === "missing")
              ? "These machines aren't available right now."
              : young
                ? `Nothing yet. Host Pulse has been watching for ${duration(this.now - since, this.language)}.`
                : days === 1
                  ? "Nothing happened in the last 24 hours."
                  : `Nothing happened in the last ${days} days.`;
    return html`<ha-card>
        <div class="top">
          <span class="heading" role="heading" aria-level="2">${title}</span>
        </div>
        <div class="message" role="status">${message}</div>
      </ha-card>
      ${this.popup(this.config!, title)}`;
  }

  private list(config: EventsConfig, inPopup: boolean) {
    const limit = inPopup ? 0 : (config.limit ?? DEFAULT_EVENTS_LIMIT);
    const several = this.fleet.chosen(config.hosts).length > 1;
    return html`<div class="list">
        ${this.items(
          repeat(
            firstOf(this.sections, limit),
            (s) => s.id,
            (s) =>
              html`<h3 class="group">
                  ${s.id === "now" ? "Still going on" : this.clock.dayName(s.start, this.now)}
                </h3>
                ${repeat(
                  s.entries,
                  (e) => e.id,
                  (e) => this.row(e, several, inPopup, s.id === "now"),
                )}`,
          ),
        )}
      </div>
      ${
        limit && this.entries.length > limit
          ? this.all(`All ${this.entries.length} events`)
          : nothing
      }`;
  }

  private row(entry: Entry, several: boolean, inPopup: boolean, now: boolean) {
    const { title, machine } = entry;
    const text =
      several && !entry.named
        ? `${machine}, ${entry.text[0]!.toLowerCase()}${entry.text.slice(1)}`
        : entry.text;
    const when = now
      ? html`<span class="since">Since </span>${this.clock.brief(entry.start, this.now)}`
      : this.clock.time(entry.start);
    return html`<button
      class="item"
      data-id=${entry.id}
      data-level=${entry.level}
      aria-haspopup=${inPopup ? nothing : "dialog"}
      aria-label="${this.clock.full(entry.start, this.now)}: ${title}. ${text}"
      @click=${(e: Event) => {
        this.fromList = inPopup;
        void this.show({ id: entry.id }, e);
      }}
    >
      <span class="disc">${eventIcon(entry.kind)}</span>
      <span class="names">
        <span class="name clip" title=${title}>${title}</span>
        <span class="quiet clip" title=${text}>${text}</span>
      </span>
      <span class="when">${when}</span>
    </button>`;
  }

  private popup(config: EventsConfig, title: string) {
    const { open } = this;
    if (!open) return nothing;
    if (open === "list") {
      const { level, text } = this.state();
      return this.sheet({
        title,
        about: html`<div class="quiet told" data-level=${level}><bdi>${text}</bdi></div>`,
        body: this.entries.length
          ? this.list(config, true)
          : html`<div class="message">Nothing is left to show.</div>`,
      });
    }
    const entry = this.entries.find((e) => e.id === open.id);
    return this.sheet({
      title: entry?.title ?? "No longer kept",
      about: html`<div class="quiet told" data-level=${entry?.level ?? "past"}>
        <bdi>${entry?.text}</bdi>
      </div>`,
      ...(this.fromList
        ? { back: { label: "All events", go: () => void this.show("list", undefined, true) } }
        : {}),
      body: entry
        ? this.details(entry)
        : html`<div class="message">This is no longer in the list.</div>`,
    });
  }

  private details(entry: Entry) {
    const { clock, now } = this;
    const one = entry.events[0]!;
    const own = this.config!.machines?.[entry.host]?.names;
    const facts: [string, unknown][] = [];
    if (one.kind === "restart") facts.push(["Started again", clock.full(one.start, now)]);
    else {
      facts.push([one.before ? "Began before" : "Began", clock.full(entry.start, now)]);
      if (one.booted) facts.push(["Started again", clock.full(one.booted, now)]);
      facts.push([
        one.gone ? "Never came back" : "Ended",
        entry.end == null ? "Still going on" : clock.full(entry.end, now),
      ]);
    }
    const high = highest(one, this.language, this.fahrenheit);
    if (high) facts.push(["Highest", high]);
    const low = lowest(one, this.language);
    if (low) facts.push(["Lowest charge", low]);
    facts.push([entry.machine.includes(", ") ? "Machines" : "Machine", entry.machine]);
    if (one.kind === "disk") facts.push(["Disk", one.name]);
    const until = (e: (typeof entry.events)[number]): string =>
      e.gone
        ? "Removed"
        : e.end == null
          ? "Still stopped"
          : clock.day(e.end) === clock.day(e.start)
            ? `Back at ${clock.time(e.end)}`
            : `Back ${clock.full(e.end, now)}`;
    if (entry.events.length > 1)
      facts.push(
        ...entry.events.map((e): [string, unknown] => [own?.[e.name!] || e.name!, until(e)]),
      );
    else if (entry.kind === "container" && own?.[one.name!]) facts.push(["Container", one.name]);
    return html`<section>
      <dl>
        ${facts.map(
          ([name, value]) =>
            html`<dt class="quiet">${name}</dt>
              <dd>${value}</dd>`,
        )}
      </dl>
    </section>`;
  }
}

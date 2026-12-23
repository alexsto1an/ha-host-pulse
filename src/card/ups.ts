// One UPS: what it runs from, how much is in its battery, and the machines it feeds.
import { html, nothing, svg, type SVGTemplateResult } from "lit";
import { DOMAIN, UPS_EDITOR_TAG } from "../const";
import { duration, percent } from "../data/format";
import { listen } from "../data/listen";
import { PowerLink, powerState, timeLeft } from "../data/power";
import type { HostEntry, Level, PowerUnit } from "../data/types";
import type { HomeAssistant } from "../ha/types";
import { PulseCard } from "./base";
import { battery as vessel } from "./meters";
import { base } from "./styles";
import { checkUps, type UpsConfig } from "./ups-config";
import { upsStyles } from "./ups-styles";

const tenth = (value: number, language: string): string =>
  new Intl.NumberFormat(language, { maximumFractionDigits: 1 }).format(value);

/** NUT's words for the beeper, as people would say them. */
const BEEPER: Record<string, string> = { enabled: "On", disabled: "Off", muted: "Muted" };

const whole = (value: number, language: string): string =>
  new Intl.NumberFormat(language, { maximumFractionDigits: 0 }).format(value);

/** Seconds the light takes along a wire: the more the unit carries, the quicker. */
const pace = (load: number | null): string =>
  `${(3.4 - (Math.round((load ?? 25) / 25) * 2) / 4).toFixed(1)}s`;

const PLUG = svg`<path d="M6 2v3M10 2v3M4 5h8v2.5a4 4 0 0 1-8 0zM8 11.5V14" />`;
const NO_PLUG = svg`${PLUG}<path d="M2.5 13.5 13.5 2.5" />`;
const MACHINES = svg`<path d="M3 3h10v4H3zM3 9h10v4H3zM5.5 5h.01M5.5 11h.01" />`;
const icon = (drawn: SVGTemplateResult) =>
  html`<span class="disc"><svg viewBox="0 0 16 16">${drawn}</svg></span>`;

interface Amount {
  value: string;
  unit?: string;
  name: string;
}

export class HostPulseUpsCard extends PulseCard<UpsConfig> {
  static override styles = [base, upsStyles];

  private power = new PowerLink(() => this.requestUpdate());
  /** The machines by name, for saying which ones the unit feeds. */
  private hosts: HostEntry[] = [];
  private connection: HomeAssistant["connection"] | null = null;
  private stopHosts: (() => void) | null = null;
  /** While on battery, redraws now and then so "for …" keeps up. */
  private ticking: ReturnType<typeof setInterval> | null = null;

  static getConfigElement(): HTMLElement {
    return document.createElement(UPS_EDITOR_TAG);
  }

  static getStubConfig(): Omit<UpsConfig, "type"> {
    return {};
  }

  setConfig(config: UpsConfig): void {
    checkUps(config);
    this.take(config);
  }

  /** In rows of 50 pixels. */
  getCardSize(): number {
    return 6;
  }

  getGridOptions() {
    return { columns: 6, min_columns: 4, rows: "auto" };
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.power.leave();
    this.stopHosts?.();
    this.stopHosts = null;
    this.tick(false);
  }

  protected override follow(hass: HomeAssistant): void {
    this.power.follow(hass);
    if (this.stopHosts && hass.connection === this.connection) return;
    this.stopHosts?.();
    this.connection = hass.connection;
    this.stopHosts = listen<{ hosts: HostEntry[] }>(
      hass.connection,
      { type: `${DOMAIN}/subscribe_hosts` },
      ({ hosts }) => {
        this.hosts = hosts;
        this.requestUpdate();
      },
    );
  }

  protected override updated(): void {
    const unit = this.power.unit(this.config?.ups);
    this.tick(this.isConnected && !!unit && powerState(unit).battery);
  }

  private tick(on: boolean): void {
    if (on === !!this.ticking) return;
    if (this.ticking) clearInterval(this.ticking);
    this.ticking = on ? setInterval(() => this.requestUpdate(), 30_000) : null;
  }

  protected override render() {
    const { config } = this;
    if (!config) return nothing;
    const unit = this.power.unit(config.ups);
    if (!unit) return this.nothingToShow(config);
    const l = this.language;
    const { level, text, battery } = powerState(unit);
    const away = level === "off";
    const tone: Level = battery && !away ? level : "ok";
    // The battery where the unit tells its charge; otherwise how much it carries
    const big =
      unit.charge != null
        ? { value: unit.charge, name: unit.estimated ? "Battery, estimated" : "Battery" }
        : unit.load != null
          ? { value: unit.load, name: "Load" }
          : null;
    const left = timeLeft(unit, l);
    const lasting =
      battery && unit.since ? duration(Math.max(0, Date.now() / 1000 - unit.since), l) : "";
    const mains = this.mains(unit, battery, away);
    const load = this.load(unit);
    const cell: Amount | null =
      unit.battery_voltage == null
        ? null
        : { value: tenth(unit.battery_voltage, l), unit: "V", name: "Battery" };
    const rows: [string, string][] = [];
    if (unit.output != null) rows.push(["Output", `${whole(unit.output, l)} V`]);
    if (unit.beeper) rows.push(["Beeper", BEEPER[unit.beeper] ?? unit.beeper]);
    const fed = unit.feeds.flatMap((id) => this.hosts.find((h) => h.id === id)?.name ?? []);
    if (config.feeds !== false && fed.length) rows.push(["Feeds", fed.join(", ")]);
    const told = !!big || !!left || !!cell || unit.voltage != null || unit.watts != null;
    const aloud = (a: Amount | null): string => (a ? `${a.name} ${a.value} ${a.unit ?? ""}` : "");
    const said = [
      text,
      big && `${big.name} ${percent(big.value, l)}%`,
      left && `${battery ? "Time left" : "Would last"} ${left}`,
      lasting && `On battery for ${lasting}`,
      ...(told ? [aloud(mains), aloud(cell), aloud(load)] : []),
      unit.alarm && `Alarm: ${unit.alarm}`,
    ].filter(Boolean);
    const source = away ? "none" : battery ? "battery" : "mains";
    return html`<ha-card class=${away ? "away" : ""}>
      <header>
        <div>
          <h2 class="clip">${config.name || unit.name}</h2>
          ${unit.model ? html`<div class="quiet clip">${unit.model}</div>` : nothing}
        </div>
        <div class="state" data-level=${away ? nothing : level}><bdi>${text}</bdi></div>
      </header>
      <div role="group" aria-label=${said.join(", ")}>
        ${
          big || left
            ? html`<div class="lead" aria-hidden="true">
                ${
                  big
                    ? html`<div>
                        <div class="quiet name">${big.name}</div>
                        <div class="big">
                          <hp-number .text=${percent(big.value, l)} .value=${big.value}></hp-number
                          ><small>%</small>
                        </div>
                      </div>`
                    : nothing
                }
                ${left ? this.lasts(left, lasting, battery) : nothing}
              </div>`
            : nothing
        }
        ${
          told
            ? html`<div
                class="path"
                aria-hidden="true"
                data-from=${source}
                data-fill=${tone}
                style="--pace:${pace(unit.load)};--v:${((unit.charge ?? 0) / 100).toFixed(3)}"
              >
                ${icon(battery ? NO_PLUG : PLUG)}<i class="wire in"></i>
                <span class="vessel" ?data-unknown=${unit.charge == null}
                  >${vessel((unit.charge ?? 0) / 100, tone)}</span
                >
                <i class="wire out"></i>${icon(MACHINES)}
                ${this.amount(mains)}${this.amount(cell)}${this.amount(load)}
              </div>`
            : nothing
        }
        ${
          unit.alarm
            ? html`<div class="alarm" aria-hidden="true" data-fill="warning">
                <svg class="alert" viewBox="0 0 16 16">
                  <path d="M8 1.75 14.75 13.75h-13.5z" />
                  <path class="bang" d="M8 6.25v3.5 M8 11.6v.01" />
                </svg>
                <bdi>${unit.alarm}</bdi>
              </div>`
            : nothing
        }
        ${
          !told && !unit.alarm
            ? html`<div class="message" role="status">
                ${
                  unit.status
                    ? "This unit tells nothing about its battery."
                    : "The NUT integration has no reading from this unit right now."
                }
              </div>`
            : nothing
        }
      </div>
      ${
        rows.length
          ? html`<dl>
              ${rows.map(
                ([name, value]) =>
                  html`<dt class="quiet">${name}</dt>
                    <dd>${value}</dd>`,
              )}
            </dl>`
          : nothing
      }
    </ha-card>`;
  }

  /** How long the battery lasts, or has left. */
  private lasts(left: string, lasting: string, battery: boolean) {
    const about = left.startsWith("about ");
    const [n, ...words] = left.replace(/^about /, "").split(" ");
    return html`<div class="lasts">
      <div class="quiet name">${battery ? "Time left" : "Would last"}</div>
      <div class="time">${about ? "~" : ""}${n}<small>${words.join(" ")}</small></div>
      ${lasting ? html`<div class="quiet">On battery for ${lasting}</div>` : nothing}
    </div>`;
  }

  /** What comes in. */
  private mains(unit: PowerUnit, battery: boolean, away: boolean): Amount {
    const l = this.language;
    if (battery) return { value: "Out", name: "Mains" };
    const name = unit.frequency == null ? "Mains" : `Mains, ${whole(unit.frequency, l)} Hz`;
    return unit.voltage == null
      ? { value: away ? "–" : "On", name }
      : { value: whole(unit.voltage, l), unit: "V", name };
  }

  /** What goes out. */
  private load(unit: PowerUnit): Amount {
    const l = this.language;
    const share = unit.load == null ? "" : percent(unit.load, l);
    if (unit.watts != null)
      return {
        value: whole(unit.watts, l),
        unit: "W",
        name: share ? `Load, ${share}%` : "Load",
      };
    return share ? { value: share, unit: "%", name: "Load" } : { value: "", name: "Load" };
  }

  private amount(a: Amount | null) {
    if (!a) return html`<span></span>`;
    const small = a.unit
      ? html`<small class=${a.unit === "%" ? "" : "word"}>${a.unit}</small>`
      : "";
    return html`<span class="amount"
      ><span>${a.value}${small}</span><span class="quiet">${a.name}</span></span
    >`;
  }

  private nothingToShow(config: UpsConfig) {
    const { units, missing } = this.power;
    const message = missing
      ? "Host Pulse isn't set up. Add a machine under Settings, Devices & services."
      : !units
        ? "Looking for your UPS"
        : !units.length
          ? "No UPS yet. Add yours with the NUT integration, under Settings, Devices & services."
          : config.ups
            ? "This UPS is gone. Pick another one in this card's settings."
            : "Pick a UPS in this card's settings.";
    return html`<ha-card>
      <header><h2>${config.name || "UPS"}</h2></header>
      <div class="message" role="status">${message}</div>
    </ha-card>`;
  }
}

// One card's link to its machine: subscribes, keeps the graphs' recent past, and tells the card.
import type { HomeAssistant } from "../ha/types";
import { DOMAIN } from "../const";
import { listen } from "./listen";
import type { Details, HostInfo, HostMessage, Point, Snapshot } from "./types";

/** Seconds of past the graphs show, and how much is kept so the line runs off the left edge. */
export const WINDOW = 120;
const KEEP = WINDOW + 30;
const AGAIN_MS = 1500;
/** Seconds the processor stays as it was while Glances has no sample, as it does after a start. */
const HOLD = 60;

export type HostState = "connecting" | "live" | "offline" | "missing";

export class HostLink {
  state: HostState = "connecting";
  info: HostInfo | null = null;
  snapshot: Snapshot | null = null;
  points: Point[] = [];
  since: number | null = null;
  details: Details | null = null;

  /** The first of the readings without a processor sample. */
  private without: number | null = null;
  private connection: HomeAssistant["connection"] | null = null;
  private host: string | undefined;
  private stop: (() => void) | null = null;
  private stopDetails: (() => void) | null = null;

  /** With `calm`, readings come less often: for a card that shows many machines. */
  constructor(
    private changed: () => void,
    private calm = false,
  ) {}

  /** Starts from what another link to the same machine already knows. */
  startFrom(other: HostLink): void {
    this.leave();
    const { connection, host, state, info, snapshot, points, since } = other;
    Object.assign(this, { connection, host, state, info, snapshot, points, since });
  }

  /** Follows a machine; does nothing when it already does. */
  follow(hass: HomeAssistant, host: string | undefined): void {
    if (this.stop && hass.connection === this.connection && host === this.host) return;
    const same = hass.connection === this.connection && host === this.host;
    this.leave();
    this.connection = hass.connection;
    this.host = host;
    // Home Assistant takes cards off the page and puts them back while a dashboard is edited: the
    // same machine keeps what it showed until news arrives
    if (!same) {
      this.state = "connecting";
      this.info = this.snapshot = this.details = null;
      this.points = [];
    }
    this.start();
  }

  private start(): void {
    this.stop = this.listen<HostMessage>(
      "subscribe",
      (m) => this.receive(m),
      () => {
        this.state = "missing";
        this.changed();
      },
    );
  }

  leave(): void {
    this.stop?.();
    this.stop = null;
    this.closeDetails();
  }

  openDetails(): void {
    if (this.stopDetails || !this.connection) return;
    this.stopDetails = this.listen<Details>("subscribe_details", (details) => {
      this.details = details;
      this.changed();
    });
  }

  closeDetails(): void {
    this.stopDetails?.();
    this.stopDetails = null;
  }

  receive(m: HostMessage): void {
    if (m.type === "gone") {
      this.again();
      return;
    }
    if (m.type === "init") {
      this.info = m.host;
      this.points = m.history;
      this.snapshot = null;
      if (m.snapshot) this.add(m.snapshot);
      this.state = m.snapshot ? "live" : "connecting";
    } else if (m.type === "snapshot") {
      this.add(m.snapshot);
      this.state = "live";
    } else {
      this.state = "offline";
      this.since = m.since;
    }
    this.changed();
  }

  /** The integration is reloading: keep the picture and subscribe again once it is back. */
  private again(): void {
    const details = !!this.stopDetails;
    this.leave();
    const timer = setTimeout(() => {
      this.start();
      if (details) this.openDetails();
    }, AGAIN_MS);
    this.stop = () => clearTimeout(timer);
  }

  private add(s: Snapshot): void {
    const held = this.snapshot?.cpu;
    this.without = s.cpu ? null : (this.without ?? s.at);
    if (held && this.without != null && s.at - this.without < HOLD) s = { ...s, cpu: held };
    this.snapshot = s;
    const last = this.points.at(-1);
    if (last && last.t >= s.at) return;
    // The one before that stays too: the line comes from there
    const from = this.points.findIndex((p) => p.t >= s.at - KEEP);
    const kept = from < 0 ? this.points.slice(-1) : this.points.slice(Math.max(0, from - 1));
    this.points = [...kept, s.point];
  }

  private listen<T>(type: string, receive: (m: T) => void, failed?: () => void): () => void {
    const message = {
      type: `${DOMAIN}/${type}`,
      ...(this.host ? { entry_id: this.host } : {}),
      ...(this.calm && type === "subscribe" ? { calm: true } : {}),
    };
    return listen(this.connection!, message, receive, failed);
  }
}

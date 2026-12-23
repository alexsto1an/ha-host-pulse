// A subscription to one machine, which asks again when its setup was reloaded.
import { DOMAIN } from "../const";
import type { HomeAssistant } from "../ha/types";
import { listen } from "./listen";

const AGAIN_MS = 1500;

export abstract class Feed<M extends { type: string }> {
  private connection: HomeAssistant["connection"] | null = null;
  private stop: (() => void) | null = null;

  /** `command` without the domain. */
  constructor(
    private command: string,
    protected changed: () => void,
  ) {}

  protected abstract receive(message: Exclude<M, { type: "gone" }>): void;
  /** There is no such machine, or the integration isn't there yet. */
  protected abstract failed(): void;

  follow(hass: HomeAssistant, host: string): void {
    if (this.stop && hass.connection === this.connection) return;
    this.leave();
    this.connection = hass.connection;
    this.start(host);
  }

  private start(host: string): void {
    this.stop = listen<M>(
      this.connection!,
      { type: `${DOMAIN}/${this.command}`, entry_id: host },
      (m) => {
        if (m.type === "gone") {
          // The integration is reloading: keep the picture, and ask again once it is back
          this.leave();
          const timer = setTimeout(() => this.start(host), AGAIN_MS);
          this.stop = () => clearTimeout(timer);
          return;
        }
        this.receive(m as Exclude<M, { type: "gone" }>);
        this.changed();
      },
      () => {
        this.failed();
        this.changed();
      },
    );
  }

  leave(): void {
    this.stop?.();
    this.stop = null;
  }
}

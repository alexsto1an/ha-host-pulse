// What happened to the made-up machines, told in hours ago.
import type { HostEvent } from "../src/data/types";

const now = Date.now() / 1000;
const minute = 1 / 60;

function event(
  kind: HostEvent["kind"],
  ago: number,
  hours: number | null,
  more: Partial<HostEvent> = {},
): HostEvent {
  const start = now - ago * 3600;
  return {
    ...{ kind, start, end: hours == null ? null : start + hours * 3600 },
    ...{ name: null, value: null, before: false, booted: null, gone: false },
    ...more,
  };
}

const restart = (ago: number, hours: number): HostEvent =>
  event("offline", ago, hours, { booted: now - (ago - hours / 2) * 3600 });

/** The rack's UPS ran from its battery, down to this charge. */
const power = (ago: number, hours: number, value: number): HostEvent =>
  event("battery", ago, hours, { name: "Rack UPS", value });

export const happened: Record<string, HostEvent[]> = {
  atlas: [
    power(98, 14 * minute, 71),
    restart(27, 4 * minute),
    event("stopped", 9, 8 * minute, { name: "paperless" }),
    event("stopped", 76, 2 * minute, { name: "jellyfin" }),
    event("restart", 300, 0),
  ],
  juniper: [
    power(98, 14 * minute, 71),
    event("disk", 74, null, { name: "/srv/backup", value: 93.4 }),
    event("stopped", 5.2, null, { name: "mealie" }),
    event("unhealthy", 31, 0.4, { name: "loki" }),
    ...["gitea", "postgres", "redis", "grafana", "a-container-with-quite-a-long-name"].map((name) =>
      event("stopped", 52, 3 * minute, { name }),
    ),
    event("restarting", 53.5, 0.6, { name: "vaultwarden" }),
    event("stopped", 100, 26, { name: "old-wiki", gone: true }),
    event("memory", 121, 0.7, { value: 97 }),
  ],
  ember: [
    event("processor", 1.4, null, { value: 100 }),
    event("temperature", 29, 0.35, { value: 96 }),
  ],
  moss: [event("offline", 11, null), event("offline", 35, 9), event("offline", 59, 8.5)],
  wren: [event("offline", 150, 1.2)],
};

// A Home Assistant that has the integration: the same commands and messages, from made-up machines.
import { DOMAIN } from "../src/const";
import type { HostEvent, HostMessage, Point } from "../src/data/types";
import type { HomeAssistant } from "../src/ha/types";
import { happened } from "./events";
import { Machine, PROFILES } from "./machines";
import { UNITS } from "./power";

export const INTERVAL = 2;
const QUIET_AFTER = 4; // samples before Moss stops answering

interface Served {
  machine: Machine;
  listeners: Set<(m: HostMessage) => void>;
  offline: boolean;
  ticks: number;
}

// ?past=sparse is a page opened after a while: a reading a minute until now. With ?past=outage the
// machine also didn't answer for half a minute
const query = new URLSearchParams(location.search);
const past = query.get("past");
const thinned = (points: Point[]): Point[] => {
  const now = points.at(-1)?.t ?? 0;
  if (past === "sparse") return points.filter((p) => Math.round((now - p.t) / INTERVAL) % 30 === 0);
  if (past !== "outage") return [...points];
  const after = points.findIndex((p) => p.t > now - 50);
  return points
    .map((p, i) => (i === after ? { ...p, gap: true } : p))
    .filter((p, i) => i >= after || p.t < now - 80);
};

// ?many=20 fills the list up with copies
const many = Number(query.get("many") ?? 0);
const copies = Array.from({ length: Math.max(0, many - PROFILES.length) }, (_, i) => {
  const p = PROFILES[i % PROFILES.length]!;
  return { ...p, id: `${p.id}-${i}`, name: `${p.name} ${i + 2}` };
});

const served = new Map<string, Served>(
  [...PROFILES, ...copies].map((p) => [
    p.id,
    { machine: new Machine(p, INTERVAL), listeners: new Set(), offline: false, ticks: 0 },
  ]),
);

const listening = new Map<string, Set<() => void>>();

/** Something begins, or the same thing ends. */
function happens(id: string, kind: HostEvent["kind"], name: string | null, on: boolean): void {
  const events = (happened[id] ??= []);
  const open = events.find((e) => e.kind === kind && e.name === name && e.end == null);
  const now = Date.now() / 1000;
  if (on && !open)
    events.push({
      ...{ kind, name, start: now, end: null, value: null },
      ...{ before: false, booted: null, gone: false },
    });
  else if (!on && open) open.end = now;
  listening.get(id)?.forEach((f) => f());
}

/** Stops a container, or starts it again. */
export function setStopped(id: string, name: string, stopped: boolean): void {
  happens(id, "stopped", name, stopped);
  const all = served.get(id)!.machine.stopped;
  if (stopped) all.set(name, Date.now() / 1000);
  else all.delete(name);
}

const units = UNITS.map((u) => ({ ...u }));
const powered = new Set<() => void>();

/** Cuts the power to the rack's UPS, or brings it back. Its battery then runs down, or fills. */
export function setPowerCut(cut: boolean): void {
  const rack = units[0]!;
  rack.status = cut ? ["DISCHRG", "OB"] : ["CHRG", "OL"];
  rack.since = Date.now() / 1000;
  for (const id of rack.feeds) happens(id, "battery", rack.name, cut);
  powered.forEach((f) => f());
}

setInterval(() => {
  const rack = units[0]!;
  const cut = rack.status!.includes("OB");
  const before = rack.charge!;
  rack.charge = Math.max(4, Math.min(100, before + (cut ? -3 : 2)));
  if (rack.charge === before) return;
  rack.runtime = Math.round(rack.charge * 25.2);
  const low = cut && rack.charge < 20;
  if (low !== rack.status!.includes("LB")) {
    rack.status = low ? ["DISCHRG", "LB", "OB"] : rack.status!.filter((w) => w !== "LB");
    for (const id of rack.feeds) happens(id, "battery_low", rack.name, low);
  }
  for (const id of rack.feeds)
    for (const e of happened[id] ?? [])
      if (e.end == null && e.kind.startsWith("battery")) e.value = rack.charge;
  powered.forEach((f) => f());
}, INTERVAL * 1000);

/** Takes a machine off the network, or brings it back. */
export function setOffline(id: string, offline: boolean): void {
  const s = served.get(id)!;
  s.offline = offline;
  if (s.machine.profile.behaviour !== "offline") happens(id, "offline", null, offline);
  if (offline)
    s.listeners.forEach((f) => f({ type: "offline", since: s.machine.snapshot?.at ?? null }));
}

setInterval(() => {
  for (const [id, s] of served) {
    s.ticks++;
    if (s.machine.profile.behaviour === "offline" && s.ticks === QUIET_AFTER) setOffline(id, true);
    if (s.offline) continue;
    const snapshot = s.machine.sample();
    s.listeners.forEach((f) => f({ type: "snapshot", snapshot }));
  }
}, INTERVAL * 1000);

const connection: HomeAssistant["connection"] = {
  async subscribeMessage<T>(
    callback: (message: T) => void,
    message: { type: string; [key: string]: unknown },
  ) {
    if (message.type === `${DOMAIN}/subscribe_hosts`) {
      const hosts = [...served].map(([id, s]) => ({ id, name: s.machine.info.name }));
      queueMicrotask(() => callback({ hosts } as T));
      return () => undefined;
    }
    if (message.type === `${DOMAIN}/subscribe_power`) {
      const send = (): void => callback({ units: units.map((u) => ({ ...u })) } as T);
      powered.add(send);
      queueMicrotask(send);
      return () => void powered.delete(send);
    }
    const s = served.get(String(message.entry_id ?? PROFILES[0]!.id));
    if (!s) throw { code: "not_found", message: "Unknown machine" };
    if (message.type === `${DOMAIN}/subscribe_details`) {
      const send = (): void => callback(s.machine.details() as T);
      const first = setTimeout(send, 150);
      const timer = setInterval(send, INTERVAL * 2000);
      return () => {
        clearTimeout(first);
        clearInterval(timer);
      };
    }
    if (message.type === `${DOMAIN}/subscribe_containers`) {
      const send = (): void => {
        const containers = s.machine.containers();
        const online = !s.offline;
        callback({
          type: "containers",
          online,
          engine: !!containers,
          containers: containers ?? [],
        } as T);
      };
      const first = setTimeout(send, 50);
      const timer = setInterval(send, INTERVAL * 1000);
      return () => {
        clearTimeout(first);
        clearInterval(timer);
      };
    }
    if (message.type === `${DOMAIN}/subscribe_events`) {
      const id = s.machine.profile.id;
      const since = Date.now() / 1000 - 20 * 86400;
      const send = (): void =>
        callback({ type: "events", since, events: [...(happened[id] ?? [])] } as T);
      if (!listening.has(id)) listening.set(id, new Set());
      listening.get(id)!.add(send);
      setTimeout(send, 50);
      return () => void listening.get(id)!.delete(send);
    }
    const listener = callback as unknown as (m: HostMessage) => void;
    const { info, history, snapshot } = s.machine;
    queueMicrotask(() => {
      listener({ type: "init", host: info, history: thinned(history), snapshot });
      if (s.offline) listener({ type: "offline", since: snapshot?.at ?? null });
    });
    s.listeners.add(listener);
    return () => void s.listeners.delete(listener);
  },
};

export const mockHass = (): HomeAssistant => ({
  connection,
  user: { is_admin: true },
  callWS: async <T>(m: { type: string; entry_id?: unknown; name?: unknown }) => {
    if (m.type !== `${DOMAIN}/forget_container`) throw new Error("not mocked");
    const { machine } = served.get(String(m.entry_id))!;
    const { containers } = machine.profile;
    containers?.splice(containers.indexOf(String(m.name)), 1);
    return undefined as T;
  },
  locale: {
    language: query.get("language") ?? "en",
    time_format: query.get("clock") ?? undefined,
  },
  themes: {},
});

import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { HostLink } from "../src/data/host";
import type { HostMessage, Snapshot } from "../src/data/types";
import type { HomeAssistant } from "../src/ha/types";

const snap = (at: number): Snapshot => ({
  at,
  interval: 2,
  uptime: 1,
  cpu: { percent: at, level: "ok", limits: { warning: 75, critical: 90 }, cores: [] },
  memory: null,
  swap: null,
  load: null,
  activity: null,
  drives: [],
  point: { t: at, v: { processor: at } },
  disks: [],
  temperatures: [],
  gpus: [],
  network: { rx: null, tx: null },
});

function home(fail = 0) {
  const sent: string[] = [];
  const stopped: string[] = [];
  let push: (m: HostMessage) => void = () => undefined;
  const connection = {
    async subscribeMessage(cb: unknown, m: { type: string }) {
      sent.push(m.type);
      if (fail-- > 0) throw { code: "not_found" };
      if (m.type === "host_pulse/subscribe") push = cb as typeof push;
      return () => void stopped.push(m.type);
    },
  };
  return {
    hass: { connection } as unknown as HomeAssistant,
    sent,
    stopped,
    push: (m: HostMessage) => push(m),
  };
}
const settle = () => vi.advanceTimersByTimeAsync(0);

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

it("follows a machine: history, readings, offline and back", async () => {
  const h = home();
  const link = new HostLink(() => undefined);
  link.follow(h.hass, "a");
  link.follow(h.hass, "a");
  await settle();
  expect(h.sent).toEqual(["host_pulse/subscribe"]);
  const info = { id: "a", name: "A", os: null, cpu_name: null };
  const history = [{ t: 8, v: { processor: 1 } }];
  h.push({ type: "init", host: info, history, snapshot: snap(10) });
  h.push({ type: "snapshot", snapshot: snap(12) });
  expect(link.state).toBe("live");
  expect(link.points.map((p) => p.t)).toEqual([8, 10, 12]);
  h.push({ type: "offline", since: 12 });
  expect(link.state).toBe("offline");
  expect(link.snapshot?.at).toBe(12);
  h.push({ type: "snapshot", snapshot: snap(400) });
  expect(link.state).toBe("live");
  expect(link.points.map((p) => p.t)).toEqual([12, 400]);
});

it("holds the processor for a while when a machine comes back without a sample", async () => {
  const h = home();
  const link = new HostLink(() => undefined);
  link.follow(h.hass, "a");
  await settle();
  const info = { id: "a", name: "A", os: null, cpu_name: null };
  const empty = (at: number): Snapshot => ({ ...snap(at), cpu: null, point: { t: at, v: {} } });
  h.push({ type: "init", host: info, history: [], snapshot: snap(10) });
  h.push({ type: "offline", since: 10 });
  h.push({ type: "snapshot", snapshot: empty(4000) });
  h.push({ type: "snapshot", snapshot: empty(4030) });
  expect(link.snapshot?.cpu?.percent).toBe(10);
  expect(link.points.at(-1)?.v).toEqual({});
  h.push({ type: "snapshot", snapshot: snap(4032) });
  expect(link.snapshot?.cpu?.percent).toBe(4032);
  h.push({ type: "snapshot", snapshot: empty(4034) });
  h.push({ type: "snapshot", snapshot: empty(4095) });
  expect(link.snapshot?.cpu).toBeNull();
});

it("retries a machine that isn't there yet, until the card leaves", async () => {
  const h = home(2);
  const link = new HostLink(() => undefined);
  link.follow(h.hass, "a");
  await settle();
  expect(link.state).toBe("missing");
  await vi.advanceTimersByTimeAsync(20_000);
  expect(h.sent.length).toBe(3);
  link.leave();
  await settle();
  expect(h.stopped).toEqual(["host_pulse/subscribe"]);
});

it("keeps what it showed when the card is taken off the page and put back", async () => {
  const h = home();
  const link = new HostLink(() => undefined);
  link.follow(h.hass, "a");
  await settle();
  const info = { id: "a", name: "A", os: null, cpu_name: null };
  h.push({ type: "init", host: info, history: [], snapshot: snap(10) });
  link.leave();
  link.follow(h.hass, "a");
  expect(link.snapshot?.at).toBe(10);
  link.follow(h.hass, "b");
  expect(link.snapshot).toBeNull();
  await settle();
  expect(h.sent.length).toBe(3);
  expect(h.stopped.length).toBe(2);
});

it("subscribes again when the machine's setup changed, and keeps the picture meanwhile", async () => {
  const h = home();
  const link = new HostLink(() => undefined);
  link.follow(h.hass, "a");
  await settle();
  const info = { id: "a", name: "A", os: null, cpu_name: null };
  h.push({ type: "init", host: info, history: [], snapshot: snap(10) });
  h.push({ type: "gone" });
  expect(link.snapshot?.at).toBe(10);
  await vi.advanceTimersByTimeAsync(2000);
  expect(h.sent.length).toBe(2);
  expect(h.stopped.length).toBe(1);
  h.push({ type: "gone" });
  link.leave();
  await vi.advanceTimersByTimeAsync(5000);
  expect(h.sent.length).toBe(2);
});

it("unsubscribes when the card left before the answer came", async () => {
  const h = home();
  const link = new HostLink(() => undefined);
  link.follow(h.hass, "a");
  link.openDetails();
  link.leave();
  await settle();
  expect(h.stopped.sort()).toEqual(["host_pulse/subscribe", "host_pulse/subscribe_details"]);
});

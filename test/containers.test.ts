import { describe, expect, it } from "vitest";
import { checkContainers, containerStats } from "../src/card/containers-config";
import {
  ContainersLink,
  numberOf,
  rowsOf,
  Sorter,
  type ContainerRow,
  type MachineContainers,
} from "../src/data/containers";
import type { Container, ContainersMessage } from "../src/data/types";
import type { HomeAssistant } from "../src/ha/types";

const NOW = 1_000_000;
const box = (name: string, more: Partial<Container> = {}): Container => ({
  ...{ name, status: "running", running: true, cpu: 1, memory: 100, memory_limit: 1000 },
  ...{ limited: false, rx: null, tx: null, read: null, write: null, image: null, ports: null },
  ...{ started: NOW - 3 * 86400, up: null, stopped: null },
  ...more,
});
const atlas = { id: "a", name: "Atlas" };
const one = (more: Partial<Container>, config?: MachineContainers): ContainerRow =>
  rowsOf(atlas, { state: "live", containers: [box("x", more)] }, config, NOW, "en")[0]!;
const said = (more: Partial<Container>, config?: MachineContainers): string => {
  const { level, text } = one(more, config);
  return `${level}: ${text}`;
};

describe("what a row says", () => {
  it("how long it has been up", () => {
    expect(said({})).toBe("ok: Up 3 days");
    expect(said({ started: null, up: "a week" })).toBe("ok: Up a week");
    expect(said({ started: null, up: "54 mins" })).toBe("ok: Up 54 minutes");
    expect(said({ started: null, up: "yesterday" })).toBe("ok: Up since yesterday");
    expect(said({ started: null, up: "just now" })).toBe("ok: Just started");
  });
  it("what is wrong", () => {
    const gone = { status: "stopped", running: false };
    expect(said({ ...gone, stopped: NOW - 620 })).toBe("critical: Stopped 10 minutes ago");
    expect(said({ ...gone, stopped: NOW - 620 }, { may_stop: ["x"] })).toContain("off: ");
    expect(said({ status: "exited", running: false })).toBe("off: Stopped");
    expect(said({ status: "unhealthy" })).toBe("critical: Unhealthy");
    expect(said({ status: "restarting", running: false })).toBe("critical: Restarting");
    expect(said({ limited: true, memory: 960 })).toBe("warning: Almost out of memory");
    expect(said({ memory: 960 })).toBe("ok: Up 3 days");
  });
  it("nothing about containers of a machine that doesn't answer", () => {
    const link = { state: "offline" as const, containers: [box("x")] };
    expect(rowsOf(atlas, link, undefined, NOW, "en")[0]).toMatchObject({
      level: "waiting",
      text: "Atlas is offline",
    });
  });
  it("hides and renames", () => {
    const link = { state: "live" as const, containers: [box("x"), box("y")] };
    const rows = rowsOf(atlas, link, { hide: ["x"], names: { y: "Why" } }, NOW, "en");
    expect(rows.map((r) => [r.id, r.name])).toEqual([["a/y", "Why"]]);
  });
});

it("knows a number that wasn't measured from zero", () => {
  expect(numberOf("network", box("x"), "en")).toBeNull();
  expect(numberOf("network", box("x", { rx: 0, tx: 2e6 }), "en")).toMatchObject({
    text: "2.0",
    unit: "MB",
  });
});

it("sorts by the numbers now and then, and by a change of the list at once", () => {
  const sorter = new Sorter();
  const sort = (cpu: Record<string, number>, at: number, still = false): string => {
    const containers = Object.entries(cpu).map(([n, v]) => box(n, { cpu: v }));
    const rows = rowsOf(atlas, { state: "live", containers }, undefined, NOW, "en");
    return sorter
      .sort(rows, "processor", at, still)
      .map((r) => r.name)
      .join("");
  };
  expect(sort({ a: 1, b: 5 }, 0)).toBe("ba");
  expect(sort({ a: 90, b: 5 }, 5)).toBe("ba");
  expect(sort({ a: 90, b: 5 }, 40, true)).toBe("ba");
  expect(sort({ a: 90, b: 5 }, 41)).toBe("ab");
  expect(sort({ a: 90, b: 5, c: 200 }, 42)).toBe("cab");
});

it("keeps the containers while their machine is offline", async () => {
  let push: (m: ContainersMessage) => void = () => undefined;
  const subscribeMessage = async (cb: typeof push) => {
    push = cb;
    return () => undefined;
  };
  const link = new ContainersLink(() => undefined);
  link.follow({ connection: { subscribeMessage } } as unknown as HomeAssistant, "a");
  await Promise.resolve();
  const message = { type: "containers" as const, since: null };
  push({ ...message, online: true, engine: true, containers: [box("x")] });
  push({ ...message, online: false, engine: null, containers: [] });
  expect([link.state, link.engine, link.containers.length]).toEqual(["offline", true, 1]);
  push({ ...message, online: true, engine: true, containers: [] });
  expect(link.containers).toEqual([]);
  link.leave();
});

it("says what is wrong with the settings", () => {
  const card = { type: "custom:x" };
  expect(() => checkContainers({ ...card, stats: ["cpu" as "memory"] })).toThrow('no number "cpu"');
  expect(() => checkContainers({ ...card, limit: -1 })).toThrow("whole number");
  const machines = { a: { hide: "x" as unknown as string[] } };
  expect(() => checkContainers({ ...card, machines })).toThrow("hide must be a list");
  expect(() => checkContainers(card)).not.toThrow();
  expect(containerStats(card)).toEqual(["processor", "memory"]);
});

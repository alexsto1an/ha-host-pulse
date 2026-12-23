// The live demo: the real cards, fed by the same made-up machines as the development harness.
import "../dev/ha-card-shim";
import "../src/index";
import { PROFILES } from "../dev/machines";
import { mockHass, setOffline, setPowerCut, setStopped } from "../dev/mock-hass";
import { CARD_TAG, CONTAINERS_TAG, EVENTS_TAG, FLEET_TAG, UPS_TAG } from "../src/const";
import { HostLink } from "../src/data/host";
import { readTheme } from "../src/ha/theme";
import { feeds, finish } from "./feeds";
import { graphOf, Room } from "./hero";
import "./page";
import { Past } from "./past";
import { rewind } from "./rewind";
import { change, fold, hold, turn } from "./steady";
import { yaml } from "./yaml";

type Config = Record<string, unknown>;
interface Card extends HTMLElement {
  hass: unknown;
  setConfig(config: Config): void;
  startFrom?(link: HostLink): void;
}

const root = document.documentElement;
const hass = mockHass();
const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

/** A card in its slot; `set` gives it other settings and shows them as YAML. */
function mount(slot: string, tag: string, code?: string) {
  const card = document.createElement(tag) as Card;
  const type = `custom:${tag}`;
  const set = (config: Config): void => {
    card.setConfig({ type, ...config });
    if (!card.isConnected) {
      card.hass = hass;
      $(slot).append(card);
    }
    if (code) $(code).textContent = yaml({ type, ...config });
  };
  return { card, set };
}

/** Buttons of which one is chosen. */
function choice<T extends string>(
  id: string,
  options: readonly (readonly [value: T, label: string, dot?: string])[],
  chosen: T,
  pick: (value: T, button: HTMLElement) => void,
): void {
  const row = $(id);
  const slide = (to: HTMLElement): void => {
    row.style.setProperty("--at", `${to.offsetLeft}px`);
    row.style.setProperty("--wide", `${to.offsetWidth}px`);
  };
  for (const [value, label, dot] of options) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = dot ? "dot" : "segment";
    button.setAttribute("aria-pressed", String(value === chosen));
    if (dot) {
      button.style.setProperty("--dot", dot);
      button.setAttribute("aria-label", label);
      button.title = label;
    } else button.textContent = label;
    button.onclick = () => {
      for (const other of row.children)
        other.setAttribute("aria-pressed", String(other === button));
      slide(button);
      pick(value, button);
    };
    row.append(button);
  }
  // it is there from the start, and stays under the chosen one when the words change size
  new ResizeObserver(() => {
    const now = row.querySelector<HTMLElement>("[aria-pressed=true]");
    if (now) slide(now);
  }).observe(row);
}

const nameOf = (id: string): string => PROFILES.find((p) => p.id === id)!.name;

// What can be broken

const unplugged = new Set<string>();
let caddy = false;
let power = false;
let mended = false;

const list = (parts: string[]): string =>
  parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;

function tell(): void {
  $<HTMLInputElement>("unplug").checked = unplugged.has(machine.host);
  $<HTMLInputElement>("fleet-unplug").checked = unplugged.has("wren");
  $<HTMLInputElement>("stop-caddy").checked = caddy;
  $<HTMLInputElement>("cut-power").checked = power;
  const done = [
    ...(unplugged.size ? [`unplugged ${list([...unplugged].map(nameOf))}`] : []),
    ...(caddy ? ["stopped caddy"] : []),
    ...(power ? ["cut the power"] : []),
  ];
  if (done.length) mended = false;
  $("broken").textContent = done.length
    ? `You ${list(done)}. It's all in here, still going on.`
    : mended
      ? "All back. It's still in here, with how long it lasted."
      : "You haven't broken anything on this page yet. When you do, it's in here.";
  $("mend").hidden = !done.length;
  light();
}

function unplug(id: string, off: boolean): void {
  if (off === unplugged.has(id)) return;
  if (off) unplugged.add(id);
  else unplugged.delete(id);
  setOffline(id, off);
  tell();
}
function stopCaddy(stopped: boolean): void {
  if (stopped === caddy) return;
  caddy = stopped;
  setStopped("juniper", "caddy", stopped);
  tell();
}
function cutPower(cut: boolean): void {
  if (cut === power) return;
  power = cut;
  setPowerCut(cut);
  tell();
}

const onSwitch = (id: string, act: (on: boolean) => void): void => {
  $(id).onchange = (e) => {
    const { checked, labels } = e.target as HTMLInputElement;
    hold(labels![0]!, () => act(checked));
  };
};
onSwitch("unplug", (off) => {
  // the switch is below the card where the page is one column
  const slot = $("machine-card");
  slot.style.minHeight = `${slot.offsetHeight}px`;
  unplug(machine.host, off);
});
onSwitch("fleet-unplug", (off) => unplug("wren", off));
onSwitch("stop-caddy", stopCaddy);
onSwitch("cut-power", cutPower);
$("mend").onclick = () => {
  hold($("broken"), () => {
    for (const id of [...unplugged]) unplug(id, false);
    stopCaddy(false);
    cutPower(false);
    mended = true;
    tell();
  });
  $("broken").focus({ preventScroll: true });
};

// With the power cut the room is dark, for as long as the UPS is what one looks at
let atPower = false;
function light(): void {
  root.classList.toggle("out", power && atPower);
}
new IntersectionObserver(
  (entries) => {
    atPower = entries.at(-1)!.isIntersecting;
    light();
  },
  { rootMargin: "-42% 0px -42% 0px" },
).observe($("ups"));

// One machine

// Moss stops answering by itself and Fern has only just been added: both are in the fleet below
const MACHINES = PROFILES.filter((p) => !p.behaviour);
const COLOURS = [
  ["", "Theme's", "#009ac7"],
  ["teal", "Teal", "#009688"],
  ["purple", "Purple", "#926bc7"],
  ["amber", "Amber", "#ffc107"],
  ["#ff6f61", "#ff6f61", "#ff6f61"],
] as const;

const machine = { host: MACHINES[0]!.id, color: "" };
const main = mount("machine-card", CARD_TAG, "machine-yaml");
const pasts = new Map(MACHINES.map(({ id }) => [id, new Past(hass, id)]));
const past = (): Past => pasts.get(machine.host)!;
// what the card shows next is known before it is asked for
const links = new Map(
  MACHINES.map(({ id }) => {
    const link = new HostLink(() => undefined);
    link.follow(hass, id);
    return [id, link];
  }),
);

function showMachine(): void {
  const { host, color } = machine;
  main.set({ host, ...(color ? { color } : {}) });
  $("machine").dataset.machine = host;
  $("unplug-label").textContent = `Unplug ${nameOf(host)}`;
  $("colour-name").textContent = COLOURS.find(([c]) => c === color)![1];
  tell();
}

choice(
  "machines",
  MACHINES.map((p) => [p.id, p.name] as const),
  machine.host,
  (host) => {
    const next = (): void => {
      room.leave();
      machine.host = host;
      main.card.startFrom!(links.get(host)!);
      showMachine();
    };
    change(
      main.card,
      () => graphOf(main.card),
      next,
      () => room.arrive(),
    );
  },
);
choice("colours", COLOURS, "", (color) => {
  machine.color = color;
  showMachine();
});
showMachine();
const room = new Room(main.card, past);

// In one column, what changes the card is above it
const wide = matchMedia("(min-width: 941px)");
const seat = (): void => {
  const machines = $("machines");
  if (wide.matches) $("colours").parentElement!.before(machines);
  else document.querySelector(".hero-low")!.append(machines);
};
wide.addEventListener("change", seat);
seat();

// Looking back

const looker = mount("rewind-card", CARD_TAG);
const showLooker = (): void =>
  looker.set({
    host: "atlas",
    sections: ["header", "graph", "stats", ...(wide.matches ? ["network", "disk_activity"] : [])],
    stats: ["memory", "temperature"],
  });
wide.addEventListener("change", showLooker);
showLooker();
rewind(looker.card);

// All of them

const fleet = mount("fleet-card", FLEET_TAG, "fleet-yaml");
const showFleet = (view: string): void =>
  fleet.set({
    title: "Homelab",
    ...(view === "list" ? {} : { view }),
    machines: { moss: { often_off: true } },
  });
choice(
  "fleet-views",
  [
    ["list", "List"],
    ["line", "One line"],
  ],
  "list",
  (view) => fold(fleet.card, () => showFleet(view)),
);
showFleet("list");

// Containers

const containers = mount("containers-card", CONTAINERS_TAG, "containers-yaml");
const showContainers = (view: string): void =>
  containers.set({
    hosts: ["juniper"],
    ...(view === "list" ? {} : { view }),
    ...(view === "tiles" ? { limit: 0 } : {}),
    machines: { juniper: { may_stop: ["restic-nightly"], names: { photos: "Family photos" } } },
  });
choice(
  "containers-views",
  [
    ["list", "List"],
    ["tiles", "Tiles"],
    ["line", "One line"],
  ],
  "list",
  (view) => fold(containers.card, () => showContainers(view)),
);
showContainers("list");

// The UPS, and the machines it feeds

mount("ups-card", UPS_TAG, "ups-yaml").set({ ups: "rack" });
for (const host of ["atlas", "juniper"])
  mount(`fed-${host}`, CARD_TAG).set({ host, sections: ["header", "power"] });

// What happened

const events = mount("events-card", EVENTS_TAG, "events-yaml");
const showEvents = (view: string): void =>
  events.set({
    ...(view === "list" ? {} : { view }),
    days: 14,
    machines: { moss: { often_off: true } },
  });
choice(
  "events-views",
  [
    ["list", "List"],
    ["line", "One line"],
  ],
  "list",
  (view) => fold(events.card, () => showEvents(view)),
);
showEvents("list");

// Together

const board = $("board");
const column = (...cards: [tag: string, config: Config][]): void => {
  const stack = document.createElement("div");
  for (const [tag, config] of cards) {
    const card = document.createElement(tag) as Card;
    card.setConfig({ type: `custom:${tag}`, ...config });
    card.hass = hass;
    stack.append(card);
  }
  board.append(stack);
};
column(
  [CARD_TAG, { host: "atlas", sections: ["header", "graph", "stats", "disks"] }],
  [UPS_TAG, { ups: "rack" }],
);
column(
  [FLEET_TAG, { title: "Homelab", machines: { moss: { often_off: true } } }],
  [CONTAINERS_TAG, { view: "line" }],
  [CONTAINERS_TAG, { hosts: ["atlas"], view: "tiles", limit: 0 }],
);
column([EVENTS_TAG, { limit: 8, machines: { moss: { often_off: true } } }]);
choice(
  "themes",
  [
    ["light", "Light"],
    ["dark", "Dark"],
    ["dusk", "Your own"],
  ],
  "light",
  (theme, button) => {
    const from = button.getBoundingClientRect();
    const to = board.getBoundingClientRect();
    root.style.setProperty("--from-x", `${from.left + from.width / 2 - to.left}px`);
    root.style.setProperty("--from-y", `${from.top + from.height / 2 - to.top}px`);
    turn("theme", () => {
      board.dataset.theme = theme;
      readTheme();
    });
  },
);

feeds(past);
finish(past);
tell();
readTheme();

// An address that names a part: the cards above it have only now taken their room
if (location.hash)
  requestAnimationFrame(() =>
    document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" }),
  );

import "./ha-card-shim";
import "../src/index";
import type { HostPulseCard } from "../src/card/card";
import type { HostPulseContainersCard } from "../src/card/containers";
import type { ContainersConfig } from "../src/card/containers-config";
import type { HostPulseEventsCard } from "../src/card/events";
import type { EventsConfig } from "../src/card/events-config";
import type { HostPulseFleetCard } from "../src/card/fleet";
import type { FleetConfig } from "../src/card/fleet-config";
import type { HostPulseUpsCard } from "../src/card/ups";
import type { UpsConfig } from "../src/card/ups-config";
import { CARD_TAG, CONTAINERS_TAG, EVENTS_TAG, FLEET_TAG, UPS_TAG } from "../src/const";
import { readTheme } from "../src/ha/theme";
import { PROFILES } from "./machines";
import { mockHass, setOffline, setPowerCut, setStopped } from "./mock-hass";
import { UNITS } from "./power";

// Options live in the address, so a view can be linked: ?theme=dark&width=300&motion=reduced&only=atlas
const query = new URLSearchParams(location.search);
const root = document.documentElement;
const hass = mockHass();

function apply(): void {
  root.dataset.theme = query.get("theme") ?? "light";
  root.style.setProperty("--w", `${query.get("width") ?? 400}px`);
  root.style.setProperty(
    "--ha-animation-duration-slow",
    query.get("motion") === "reduced" ? "1ms" : "350ms",
  );
  readTheme();
}

function choice(name: string, label: string, options: string[]): void {
  const select = document.createElement("select");
  for (const o of options) select.add(new Option(o, o, false, query.get(name) === o));
  select.onchange = () => {
    query.set(name, select.value);
    history.replaceState(null, "", `?${query}`);
    apply();
  };
  const wrap = document.createElement("label");
  wrap.append(label, select);
  document.querySelector("nav")!.append(wrap);
}

choice("theme", "Theme", ["light", "dark", "custom"]);
choice("width", "Card width", ["400", "280", "340", "500", "640"]);
choice("motion", "Motion", ["full", "reduced"]);
const toggle = document.createElement("label");
const box = document.createElement("input");
box.type = "checkbox";
box.onchange = () => setOffline("atlas", box.checked);
toggle.append(box, "Atlas offline");
const toggle2 = document.createElement("label");
const box2 = document.createElement("input");
box2.type = "checkbox";
box2.onchange = () => setStopped("juniper", "caddy", box2.checked);
toggle2.append(box2, "Juniper's caddy stopped");
const toggle3 = document.createElement("label");
const box3 = document.createElement("input");
box3.type = "checkbox";
box3.onchange = () => setPowerCut(box3.checked);
toggle3.append(box3, "Power cut at the rack");
document.querySelector("nav")!.append(toggle, toggle2, toggle3);
apply();

function fleet(note: string, config: Partial<FleetConfig>): void {
  const card = document.createElement(FLEET_TAG) as HostPulseFleetCard;
  const more = JSON.parse(query.get("config") ?? "{}") as object;
  card.setConfig({ type: `custom:${FLEET_TAG}`, ...config, ...more });
  place(note, card);
}

function containers(note: string, config: Partial<ContainersConfig>): void {
  const card = document.createElement(CONTAINERS_TAG) as HostPulseContainersCard;
  const more = JSON.parse(query.get("config") ?? "{}") as object;
  card.setConfig({ type: `custom:${CONTAINERS_TAG}`, ...config, ...more });
  place(note, card);
}

function events(note: string, config: Partial<EventsConfig>): void {
  const card = document.createElement(EVENTS_TAG) as HostPulseEventsCard;
  const more = JSON.parse(query.get("config") ?? "{}") as object;
  card.setConfig({ type: `custom:${EVENTS_TAG}`, ...config, ...more });
  place(note, card);
}

function ups(note: string, config: Partial<UpsConfig>): void {
  const card = document.createElement(UPS_TAG) as HostPulseUpsCard;
  const more = JSON.parse(query.get("config") ?? "{}") as object;
  card.setConfig({ type: `custom:${UPS_TAG}`, ...config, ...more });
  place(note, card);
}

function place(
  note: string,
  card:
    | HostPulseCard
    | HostPulseFleetCard
    | HostPulseContainersCard
    | HostPulseEventsCard
    | HostPulseUpsCard,
): void {
  const frame = document.createElement("div");
  const text = document.createElement("p");
  text.textContent = note;
  card.hass = hass;
  frame.append(text, card);
  document.querySelector("main")!.append(frame);
}

function show(note: string, host: string): void {
  const card = document.createElement(CARD_TAG) as HostPulseCard;
  // any of the card's settings: ?config={"main":"memory"}
  const more = JSON.parse(query.get("config") ?? "{}") as object;
  card.setConfig({ type: `custom:${CARD_TAG}`, host, ...more });
  place(note, card);
}

const only = query.get("only");
if (!only || only === "fleet") {
  fleet("Every machine", {});
  fleet("Nothing wrong, a machine that is often off, other numbers", {
    title: "Homelab",
    hosts: ["moss", "atlas", "wren", "juniper"],
    stats: ["memory", "processor", "temperature", "disk"],
    machines: { moss: { often_off: true }, juniper: { name: "Storage", disks: ["/"] } },
  });
  fleet("One line", { view: "line" });
  fleet("One line, nothing wrong", { view: "line", hosts: ["atlas", "wren"] });
  fleet("A machine that was removed", { hosts: ["gone"] });
}
if (!only || only === "containers") {
  containers("One machine with many", { hosts: ["juniper"] });
  const calm = { may_stop: ["restic-nightly"], hide: ["gitea-runner", "loki", "mealie"] };
  containers("Tiles, all of them, nothing wrong", {
    hosts: ["juniper"],
    view: "tiles",
    limit: 0,
    machines: { juniper: { ...calm, names: { photos: "Family photos" } } },
  });
  containers("Two machines, each with a heading", {
    group: true,
    limit: 4,
    stats: ["processor", "memory", "network"],
    sort: "memory",
  });
  containers("Every machine together, by name", { sort: "name", trouble_first: false, limit: 6 });
  containers("One line", { view: "line" });
  containers("No container engine", { hosts: ["wren"] });
  containers("None running", { hosts: ["fern"] });
}
if (!only || only === "events") {
  events("Every machine", {});
  events("All of one machine's, by day only", {
    hosts: ["juniper"],
    ongoing_first: false,
    limit: 0,
  });
  events("Nothing going on now, a machine that is often off", {
    title: "Homelab",
    limit: 5,
    machines: { moss: { often_off: true }, juniper: { hide: ["mealie", "/srv/backup"] } },
  });
  events("One line", { view: "line" });
  events("Only restarts, for a month", { events: ["restart"], days: 30 });
  events("Nothing in these days", { hosts: ["wren"], days: 1 });
  events("Nothing yet", { hosts: ["fern"], days: 30 });
}
if (!only || only === "ups") {
  const notes: Record<string, string> = {
    rack: "On mains, feeding two machines",
    low: "On battery and almost empty, feeds nothing",
    old: "Needs a new battery",
    plain: "Only what NUT turns on by itself",
    simple: "A simple unit, its charge reckoned from the volts",
    guess: "On battery, charge and time left reckoned",
    bare: "No charge, so the load is the main number",
    silent: "NUT has no reading",
  };
  for (const u of UNITS) ups(notes[u.id]!, { ups: u.id });
  ups("One that was removed", { ups: "gone" });
  ups("None picked, with several there", {});
}
for (const p of PROFILES) if (!only || only === p.id) show(p.note, p.id);
if (!only) show("A machine that was removed", "gone");

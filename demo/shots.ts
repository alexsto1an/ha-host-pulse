// The pictures in the README, with the real cards on the made-up machines, and the share image: the
// demo page itself. One picture per address (shots.html?shot=fleet); docs/images/render.mjs
// photographs them. It is for the development server only and isn't part of the published site.
import "../dev/ha-card-shim";
import "../src/index";
import { mockHass } from "../dev/mock-hass";
import { CARD_TAG, CONTAINERS_TAG, EVENTS_TAG, FLEET_TAG, UPS_TAG } from "../src/const";
import { readTheme } from "../src/ha/theme";

type Config = Record<string, unknown>;
type Placed = [tag: string, config?: Config];
interface Card extends HTMLElement {
  hass: unknown;
  setConfig(config: Config): void;
}

const hass = mockHass();
const MOSS = { machines: { moss: { often_off: true } } };
const JUNIPER = {
  hosts: ["juniper"],
  machines: { juniper: { may_stop: ["restic-nightly"], names: { photos: "Family photos" } } },
};

function card([tag, config = {}]: Placed): HTMLElement {
  const el = document.createElement(tag) as Card;
  el.setConfig({ type: `custom:${tag}`, ...config });
  el.hass = hass;
  return el;
}

/** A piece of dashboard: columns of cards in a theme. */
function screen(theme: string, columns: Placed[][], width = 340): HTMLElement {
  const el = document.createElement("div");
  el.className = "screen";
  el.dataset.theme = theme;
  el.style.display = "grid";
  el.style.gap = "16px";
  el.style.alignItems = "start";
  el.style.gridTemplateColumns = `repeat(${columns.length}, ${width}px)`;
  for (const cards of columns) {
    const stack = document.createElement("div");
    stack.className = "stack";
    stack.append(...cards.map(card));
    el.append(stack);
  }
  return el;
}

const FOUR: Placed[][] = [
  [[CARD_TAG, { host: "atlas", sections: ["header", "graph", "stats", "disks", "network"] }]],
  [
    [FLEET_TAG, { title: "Homelab", ...MOSS }],
    [CONTAINERS_TAG, { view: "line" }],
  ],
  [[EVENTS_TAG, { limit: 6, ...MOSS }]],
];

/** The demo page as it opens, down to its buttons. */
function front(): HTMLElement {
  const page = document.createElement("iframe");
  page.src = "./index.html";
  page.onload = () => {
    page
      .contentDocument!.querySelectorAll<HTMLElement>(".hero .actions, .hero-tools")
      .forEach((part) => (part.style.visibility = "hidden"));
  };
  return page;
}

const SHOTS: Record<string, () => HTMLElement[]> = {
  hero: () => [screen("dark", FOUR)],
  share: () => [front()],
  machine: () => [
    screen("dark", [
      [[CARD_TAG, { host: "atlas" }]],
      [[CARD_TAG, { host: "ember", color: "amber" }]],
    ]),
  ],
  fleet: () => [
    screen("dark", [
      [[FLEET_TAG, { title: "Homelab", ...MOSS }]],
      [
        [FLEET_TAG, { title: "Homelab", view: "line", ...MOSS }],
        [
          FLEET_TAG,
          { title: "Servers", hosts: ["atlas", "juniper"], stats: ["processor", "temperature"] },
        ],
      ],
    ]),
  ],
  containers: () => [
    screen("dark", [
      [[CONTAINERS_TAG, JUNIPER]],
      [
        [CONTAINERS_TAG, { hosts: ["atlas"], view: "tiles", limit: 0 }],
        [CONTAINERS_TAG, { view: "line" }],
        [
          CONTAINERS_TAG,
          {
            title: "Heaviest",
            hosts: ["juniper"],
            stats: ["memory", "network"],
            sort: "memory",
            limit: 3,
            trouble_first: false,
          },
        ],
      ],
    ]),
  ],
  events: () => [
    screen("dark", [
      [[EVENTS_TAG, { days: 14, ...MOSS }]],
      [
        [EVENTS_TAG, { view: "line", ...MOSS }],
        [EVENTS_TAG, { title: "Disks and heat", events: ["disk", "temperature"], days: 30 }],
      ],
    ]),
  ],
  ups: () => [
    screen("dark", [
      [
        [UPS_TAG, { ups: "rack" }],
        [UPS_TAG, { ups: "low" }],
      ],
      [
        [UPS_TAG, { ups: "old" }],
        [CARD_TAG, { host: "atlas", sections: ["header", "power"] }],
      ],
      [
        [UPS_TAG, { ups: "guess" }],
        [UPS_TAG, { ups: "simple" }],
      ],
    ]),
  ],
  themes: () =>
    ["light", "dusk"].map((theme) =>
      screen(theme, [
        [
          [CARD_TAG, { host: "wren", sections: ["header", "graph", "stats"] }],
          [FLEET_TAG, { title: "Homelab", ...MOSS }],
        ],
      ]),
    ),
};

const name = new URLSearchParams(location.search).get("shot") ?? "hero";
const stage = document.getElementById("shot")!;
const parts = (SHOTS[name] ?? SHOTS.hero!)();
stage.style.gridTemplateColumns = `repeat(${parts.length}, max-content)`;
stage.style.width = "max-content";
stage.append(...parts);
if (name === "share") {
  // 1200 × 630, what a link preview shows
  document.body.style.cssText = "width:1200px;height:630px;overflow:hidden";
  stage.style.padding = "0";
}
readTheme();

// The size of the picture, for whoever photographs it
const measure = (): void => {
  const { width, height } = stage.getBoundingClientRect();
  document.title = name === "share" ? "1200x630" : `${Math.ceil(width)}x${Math.ceil(height)}`;
};
setInterval(measure, 200);

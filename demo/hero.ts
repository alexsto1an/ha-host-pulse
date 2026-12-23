// The room. The graph in the card shows two minutes; the same line goes on to the left of it, all
// the way across the page, and its live point is the one lamp there is.
import type { PulseFlow } from "../src/card/flow";
import { WINDOW } from "../src/data/host";
import { prefersReducedMotion } from "../src/ha/theme";
import { frame } from "../src/motion/scheduler";
import { bends, between, type Drawn } from "./bend";
import type { Line, Past } from "./past";
import { dawn, heat, lamp, noise, path, Sheet, toneOf, valueOf, within, type Along } from "./trace";

const AROUND = 130; // room above and below the graph for what goes past its scale
const OPENING = 2.3; // seconds
const BENDS = 0.56;
const FIRST = 0.1; // before it bends, the fade is nearly over
const GRAPH_TOP = 169; // where the graph is in a card with nothing to say, as in home.css
const root = document.documentElement;

export const graphOf = (card: Element): PulseFlow | null =>
  card.shadowRoot?.querySelector<PulseFlow>("hp-flow[rewinds]") ?? null;

/** The graph's own easing, and the other way round: how far along it is at a place. */
const smooth = (u: number): number => u * u * u * (u * (6 * u - 15) + 10);
function unsmooth(y: number): number {
  let low = 0;
  let high = 1;
  for (let i = 0; i < 18; i++) {
    const mid = (low + high) / 2;
    if (smooth(mid) < y) low = mid;
    else high = mid;
  }
  return low;
}

/** Sets off and arrives without a jolt. */
const glide = (u: number): number => (u < 0.5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2);

/** Past either end of the scale the line still goes on, but less and less. */
const eased = (u: number): number =>
  u > 1 ? 1 + 0.5 * (1 - Math.exp((1 - u) / 0.5)) : u < 0 ? -0.14 * (1 - Math.exp(u / 0.14)) : u;

export class Room {
  private section = document.getElementById("machine")!;
  private title = document.getElementById("title")!;
  private glow = document.getElementById("hero-glow")!;
  private sheet = new Sheet(document.getElementById("hero-line") as HTMLCanvasElement);
  private flow: PulseFlow | null = null;
  private box = { left: 0, top: 0, width: 0, height: 0 };
  private words = { left: 0, width: 0 };
  private opened = root.classList.contains("opening") ? 0 : 1;
  private since = 0;
  /** What the line shows, and how far it has come up since another number was chosen. */
  private shows = { host: "", series: "" };
  private risen = 1;
  /** The line as it was drawn last, and what it comes from on its way to another machine's. */
  private drawn: Drawn | null = null;
  private bending: { from: Drawn; done: number } | null = null;
  private strength = 0;
  private awake = 0;
  /** The value over the last seconds: the room follows that, and not each reading. */
  private felt = 0;
  private calm = "";
  private tone = { colour: "", next: "", since: 0 };
  private stop: (() => void) | null = null;

  constructor(
    private card: Element,
    private past: () => Past,
  ) {
    document.documentElement.style.setProperty("--grain", noise());
    const place = new ResizeObserver(() => this.place());
    place.observe(card);
    place.observe(this.section);
    new IntersectionObserver((e) => {
      this.stop?.();
      this.stop = e.at(-1)!.isIntersecting ? frame((dt) => this.step(dt)) : null;
    }).observe(this.section);
  }

  /** Where the graph is, so that the line meets it. */
  place(): void {
    this.flow = graphOf(this.card);
    const { flow, section } = this;
    if (!flow?.isConnected) return;
    // A machine that wants attention says so above its graph: the card goes up by as much
    const { top } = this.card.getBoundingClientRect();
    const lift = Math.round(flow.getBoundingClientRect().top - top) - GRAPH_TOP;
    section.style.setProperty("--lift", `${lift}px`);
    const room = section.getBoundingClientRect();
    const graph = flow.getBoundingClientRect();
    const title = this.title.getBoundingClientRect();
    this.words = { left: title.left - room.left, width: title.width };
    this.box = {
      left: graph.left - room.left,
      top: graph.top - room.top,
      width: graph.width,
      height: graph.height,
    };
    const { style } = this.sheet.canvas;
    style.transform = `translateY(${this.box.top - AROUND}px)`;
    style.height = `${this.box.height + 2 * AROUND}px`;
    section.style.setProperty("--graph", `${Math.round(graph.height)}px`);
  }

  /** Before another machine: its line starts as this one. */
  leave(): void {
    const { drawn, flow } = this;
    const from = drawn && bends(drawn) && flow?.live && !prefersReducedMotion() ? drawn : null;
    this.bending = from && { from, done: -FIRST / BENDS };
  }

  /** The other machine is in the card. */
  arrive(): void {
    const { flow } = this;
    this.place();
    if (this.flow && flow && this.flow !== flow) {
      this.flow["arrived"] = 1;
      this.flow["cursor"] = flow["cursor"];
    }
    if (this.flow && this.box.width) this.draw(this.flow, 0);
    root.toggleAttribute("data-bends", !!this.bending);
  }

  /** The line on its way, in the card as well. */
  private bent(flow: PulseFlow, to: Drawn, dt: number, since: number): Line[] {
    const { bending } = this;
    if (!bending) return to.lines;
    bending.done += Math.min(dt, 1 / 30) / BENDS;
    if (bending.done >= 1 || !bends(to) || flow.held != null) {
      this.bending = null;
      flow["take"]();
      flow["draw"]();
      return to.lines;
    }
    const lines = between(bending.from, to, glide(Math.max(0, bending.done)), since);
    flow["lines"] = [lines];
    flow["draw"]();
    return lines;
  }

  private step(dt: number): boolean {
    const flow = graphOf(this.card);
    if (flow !== this.flow) this.place();
    if (!flow || !this.box.width || !flow["cursor"]) return true;
    const opening = this.opened < 1;
    this.since += dt;
    // the line moves a few pixels a second: half the frames are enough once it is there
    if (!opening && !this.bending && flow.held == null && this.since < 1 / 31) return true;
    this.draw(flow, Math.min(0.1, this.since));
    this.since = 0;
    return true;
  }

  private draw(flow: PulseFlow, dt: number): void {
    const past = this.past();
    const series = flow.series[0] ?? "processor";
    const ink = flow["colours"]();
    const cursor = flow["cursor"];
    const { left, width, height } = this.box;
    const end = width - flow["edge"];
    const x: Along = (t) => left + end - ((cursor - t) * end) / WINDOW;
    const low = flow["shown"]?.floor ?? 0;
    const full = flow["shown"]?.top ?? (flow["peak"] || flow.max);
    const seconds = WINDOW / end;
    const first = cursor - (left + end + 40) * seconds;
    const lines = this.bent(flow, { lines: past.line(series), low, full }, dt, first - 60);
    this.drawn = { lines, low, full };
    const y = (v: number): number =>
      AROUND + height - 8 - eased((v - low) / (full - low || 1)) * (height - 20);

    const host = this.section.dataset.machine!;
    const other = host !== this.shows.host || series !== this.shows.series;
    if (other && host === this.shows.host) this.risen = 0;
    this.shows = { host, series };
    this.risen = Math.min(1, this.risen + dt / 0.9);
    this.awake += ((past.offline ? 0 : 1) - this.awake) * (1 - Math.exp(-dt * 5));

    const head = this.open(flow, dt, left, end, x, cursor);
    const at = flow.held ?? cursor - (left + end - head) / (end / WINDOW);
    const value = valueOf(lines, at) ?? past.points.at(-1)?.v[series] ?? 0;

    this.felt =
      other || this.bending ? value : this.felt + (value - this.felt) * (1 - Math.exp(-dt / 2.5));

    const { sheet } = this;
    const { g } = sheet;
    sheet.clear();
    if (head > 0) {
      const colour = flow.limits
        ? heat(g, ink, flow.limits, y)
        : flow.level === "critical" || flow.level === "warning"
          ? ink[flow.level]
          : ink.line;
      g.save();
      g.beginPath();
      g.rect(0, 0, Math.min(head, left + end * 0.42), sheet.height);
      g.clip();
      g.lineWidth = 2.25;
      g.lineJoin = g.lineCap = "round";
      g.strokeStyle = colour;
      g.stroke(path(lines, x, y, first, cursor));
      g.restore();
      // In the card, only what its own line lacks there: together they brighten without a step
      const lift = 1 - flow["recalled"];
      const share = this.risen * (0.35 + 0.65 * this.awake);
      const trail = this.opened < 1 ? 0.25 * (1 - this.opened) : 0;
      dawn(sheet, [
        [0, trail * share],
        [left * 0.25, (0.12 + trail) * share],
        [left * 0.7, (0.42 + trail) * share],
        [left, 0.62 * share],
        [left + 0.5, 0.62 * share * lift],
        [left + end * 0.21, 0.5 * share * lift],
        [left + end * 0.42, 0],
      ]);
      if (head < left) lamp(g, head, y(value), colour);
    }

    const beat = Math.max(0, 1 - flow["beat"] / 1.1);
    const colour = flow.limits ? toneOf(this.felt, ink, flow.limits) : ink.line;
    const raised = colour !== ink.line;
    const aim = past.offline
      ? 0
      : (raised ? 0.5 : 0.36 + 0.14 * within(value / 100)) + 0.06 * beat ** 2;
    this.strength += (aim - this.strength) * (1 - Math.exp(-dt * (past.offline ? 9 : 4)));
    this.glow.style.opacity = this.strength.toFixed(3);
    const lampX = flow.held == null ? Math.min(head, left + end) : x(flow.held);
    this.glow.style.transform = `translate(${lampX.toFixed(1)}px, ${(this.box.top - AROUND + y(value)).toFixed(1)}px)`;
    this.colour(colour, dt);
    if (ink.line !== this.calm) root.style.setProperty("--calm", (this.calm = ink.line));
  }

  /** The first seconds: the light crosses the room, then goes on into the card. */
  private open(
    flow: PulseFlow,
    dt: number,
    left: number,
    end: number,
    x: Along,
    cursor: number,
  ): number {
    const last = left + end;
    if (this.opened >= 1) return last;
    this.opened = root.classList.contains("opening") ? Math.min(1, this.opened + dt / OPENING) : 1;
    if (this.opened >= 1) {
      flow["arrived"] = 1;
      flow.style.visibility = "";
      root.classList.remove("opening", "arriving", "passed");
      return last;
    }
    const gone = 1 - (1 - this.opened) ** 2.5;
    const head = last * gone;
    const { words } = this;
    const lit = Math.max(head - words.left + 170, gone * (words.width + 320));
    this.title.style.setProperty("--lit", `${lit.toFixed(0)}px`);
    if (head > left - 200) root.classList.add("arriving");
    if (this.opened > 0.3) root.classList.add("passed");
    const start = Math.max(left, x(Math.max(cursor - WINDOW, flow.points[0]?.t ?? 0)));
    flow["arrived"] = head <= start ? 0 : unsmooth((head - start) / (last - start));
    flow.style.visibility = head <= start ? "hidden" : "";
    return head;
  }

  /** The page's own colour goes with the lamp, once that has lasted: one spike isn't a change. */
  private colour(colour: string, dt: number): void {
    const { tone } = this;
    if (colour !== tone.next) {
      tone.next = colour;
      tone.since = 0;
    }
    tone.since += dt;
    if (colour === tone.colour || (tone.colour && tone.since < 1.2)) return;
    tone.colour = colour;
    root.style.setProperty("--live", colour);
  }
}

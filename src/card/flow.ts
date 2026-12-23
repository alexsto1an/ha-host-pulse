// The moving graph. Readings arrive every few seconds; the line is drawn one reading behind, so it
// always has the next one to head for and runs on without a stop. It draws only while on screen.
//
// One series is a line that ends in a light, which shines on the card around it. Two are bars, one
// up from the middle and the other down. Pointing at either looks back at that moment.
import { css, html, LitElement, nothing, type PropertyValues } from "lit";
import { property } from "lit/decorators.js";
import { WINDOW } from "../data/host";
import type { Level, Limits, Point } from "../data/types";
import { onThemeChange, prefersReducedMotion } from "../ha/theme";
import { runs, slopes, stretches, valueAt, type Sample } from "../motion/curve";
import { frame } from "../motion/scheduler";
import { ago, type Range } from "./view";

const EDGE = 20; // room on the right for the head of the line
const SMALL_EDGE = 4;
const FRAME = 1 / 30; // seconds; the line moves a few pixels a second, so 60 fps shows nothing more
const QUIET = 20_000; // bytes/s: traffic under this stays low instead of filling the graph
const PITCH = 4; // from one bar to the next
const ARRIVE = 0.9; // seconds the graph takes to draw itself the first time
const BEAT = 1.1; // seconds the ring around the light lasts
const PRESS_MS = 160; // a finger that stays this long looks back rather than scrolls
const SLIDE = 6; // or one that goes this far sideways

interface Ink {
  line: string;
  warning: string;
  critical: string;
  second: string;
  rail: string;
  tip: string;
}

interface Line {
  run: Sample[];
  m: number[];
}

let grain = "";
/** Fine noise for the edge of the light: without it, so soft a fall shows as rings on a dark card. */
function noise(): string {
  if (grain) return grain;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 96;
  const g = canvas.getContext("2d");
  if (!g) return "none";
  const image = g.createImageData(96, 96);
  for (let i = 3; i < image.data.length; i += 4) image.data[i] = 205 + Math.random() * 50;
  g.putImageData(image, 0, 0);
  return (grain = `url(${canvas.toDataURL()})`);
}

/** Slow at both ends. */
const smooth = (u: number): number => u * u * u * (u * (6 * u - 15) + 10);
const within = (v: number): number => Math.min(1, Math.max(0, v));

export class PulseFlow extends LitElement {
  /** One series is drawn from the bottom up to `max`; two from the middle, one up and one down. */
  @property({ attribute: false }) series: string[] = [];
  @property({ type: Number }) max = 100;
  /** The card's own colour; a change is a reason to look the colours up again. */
  @property() tint = "";
  @property({ attribute: false }) points: Point[] = [];
  @property({ attribute: false }) limits: Limits | null = null;
  /** Without limits: the level now, which the whole line takes its colour from. */
  @property() level: Level = "ok";
  @property({ type: Number }) interval = 2;
  @property({ type: Boolean }) live = false;
  /** For a line of text: thinner, and without the light at its head. */
  @property({ type: Boolean, reflect: true }) small = false;
  /** For one series: the part of the scale to show, in place of 0 to `max`. */
  @property({ attribute: false }) range: Range | null = null;
  /** Whether pointing at it, or the arrow keys, look back; `hp-look` then tells the moment. */
  @property({ type: Boolean, reflect: true }) rewinds = false;
  /** The moment looked back at, in Unix seconds. The graph stands still meanwhile. */
  @property({ attribute: false }) held: number | null = null;

  static override styles = css`
    :host {
      display: block;
      position: relative;
      --line: var(--hp-accent);
      --second: var(--hp-second);
      --warning: var(--hp-warning);
      --critical: var(--hp-critical);
      --rail: var(--hp-ink);
      --tip: color-mix(in oklab, var(--hp-accent) 25%, white);
    }
    :host([rewinds]) {
      touch-action: pan-y;
      cursor: crosshair;
      outline: none;
      -webkit-tap-highlight-color: transparent;
      -webkit-user-select: none;
      user-select: none;
    }
    canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
    }
    i {
      position: absolute;
      visibility: hidden;
    }
    /* what the head of the line gives off */
    .light {
      position: absolute;
      left: -190px;
      top: -190px;
      width: 380px;
      height: 380px;
      border-radius: 50%;
      opacity: 0;
      background-color: var(--line);
      --falls: radial-gradient(
        closest-side,
        rgb(0 0 0 / 0.92) 0%,
        rgb(0 0 0 / 0.854) 7%,
        rgb(0 0 0 / 0.777) 14%,
        rgb(0 0 0 / 0.693) 21%,
        rgb(0 0 0 / 0.605) 29%,
        rgb(0 0 0 / 0.515) 36%,
        rgb(0 0 0 / 0.427) 43%,
        rgb(0 0 0 / 0.343) 50%,
        rgb(0 0 0 / 0.264) 57%,
        rgb(0 0 0 / 0.192) 64%,
        rgb(0 0 0 / 0.129) 71%,
        rgb(0 0 0 / 0.077) 79%,
        rgb(0 0 0 / 0.036) 86%,
        rgb(0 0 0 / 0.01) 93%,
        transparent
      );
      mask-image: var(--falls), var(--grain, none);
      mask-size:
        auto,
        48px 48px;
      mask-composite: intersect;
      pointer-events: none;
      transition: opacity 700ms ease;
    }
    .light[data-lit] {
      transition:
        opacity 700ms ease,
        background-color 700ms ease;
    }
    .light[data-tone="warning"] {
      background-color: var(--warning);
    }
    .light[data-tone="critical"] {
      background-color: var(--critical);
    }
    .when {
      position: absolute;
      top: 100%;
      left: 0;
      padding: 1px 0;
      color: var(--hp-ink);
      font-size: 11px;
      line-height: 14px;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
      pointer-events: none;
    }
    :host(:focus-visible) canvas {
      outline: 2px solid var(--hp-accent);
      outline-offset: -2px;
      border-radius: 8px;
    }
    @media (forced-colors: active) {
      .light {
        display: none;
      }
    }
  `;

  private canvas!: HTMLCanvasElement;
  private ink: Ink | null = null;
  private width = 0;
  private height = 0;
  private cursor = 0;
  private lines: Line[][] = [];
  private bars: Map<number, number>[] = [];
  private peak = 0;
  /** The scale shown now, on its way to `range`. */
  private shown: Range | null = null;
  private visible = false;
  private since = 0;
  /** How much of its first drawing is done, from 0 to 1. */
  private arrived = 0;
  /** How far the past has come out of the fade on the left, from 0 to 1. */
  private recalled = 0;
  /** After looking back: on its way to now. */
  private returning = false;
  /** Seconds since the last reading. */
  private beat = BEAT;
  private seen = 0;
  private pressing: { x: number; y: number; timer: ReturnType<typeof setTimeout> } | null = null;
  private looking = false;
  private stopFrame: (() => void) | null = null;
  private stopTheme: (() => void) | null = null;
  private resize = new ResizeObserver(() => this.measure());
  private sight = new IntersectionObserver(
    (e) => {
      this.visible = e.at(-1)!.isIntersecting;
      this.run();
    },
    { rootMargin: "80px" },
  );

  constructor() {
    super();
    this.addEventListener("pointerdown", (e) => this.press(e));
    this.addEventListener("pointermove", (e) => this.point(e));
    for (const type of ["pointerup", "pointercancel", "pointerleave"] as const)
      this.addEventListener(type, (e) => this.lift(e));
    this.addEventListener("keydown", (e) => this.key(e));
    this.addEventListener("blur", () => this.look(null));
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.resize.observe(this);
    this.sight.observe(this);
    this.stopTheme = onThemeChange(() => {
      this.ink = null;
      this.draw();
      this.run();
    });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.resize.disconnect();
    this.sight.disconnect();
    this.stopTheme?.();
    this.stopFrame?.();
    this.stopFrame = null;
    this.lift();
  }

  private get still(): boolean {
    return !this.live || prefersReducedMotion();
  }

  private get edge(): number {
    return this.small ? SMALL_EDGE : this.series.length > 1 ? 1 : EDGE;
  }

  protected override render() {
    const line = this.series.length < 2 && !this.small;
    return html`${line ? html`<div class="light"></div>` : nothing}<canvas
        aria-hidden="true"
      ></canvas
      ><i style="color:var(--line)"></i><i style="color:var(--warning)"></i
      ><i style="color:var(--critical)"></i><i style="color:var(--second)"></i
      ><i style="color:var(--rail)"></i><i style="color:var(--tip)"></i>${
        this.held != null && line
          ? html`<span class="when" aria-hidden="true"
              >${ago((this.points.at(-1)?.t ?? this.held) - this.held)}</span
            >`
          : nothing
      }`;
  }

  protected override updated(changed: PropertyValues): void {
    if (changed.has("tint")) this.ink = null;
    this.canvas = this.renderRoot.querySelector("canvas")!;
    if (changed.has("points") || changed.has("series")) this.take();
    if (changed.has("held") && this.held == null && changed.get("held") != null)
      this.returning = true;
    const latest = this.points.at(-1)?.t ?? 0;
    if (latest > this.seen) {
      if (this.seen) this.beat = 0;
      this.seen = latest;
    }
    const waits = this.held != null || this.returning;
    // Off by more than a couple of readings (first data, a tab that slept): start over in step
    if (!waits && Math.abs(latest - this.interval - this.cursor) > this.interval * 2) {
      this.cursor = latest - this.interval;
      this.peak = this.highest();
    }
    if (this.still) {
      this.arrived = 1;
      this.recalled = this.held == null ? 0 : 1;
      if (this.held == null) {
        this.returning = false;
        this.cursor = latest;
      }
      this.peak = this.highest();
    }
    if (!this.range) this.shown = null;
    else if (!this.shown || this.still) this.shown = { ...this.range };
    this.draw();
    this.run();
  }

  private take(): void {
    this.lines = this.series.map((name) =>
      runs(this.points.map((p) => ({ t: p.t, v: p.v[name] ?? null, gap: p.gap }))).map((run) => ({
        run,
        m: slopes(run),
      })),
    );
    this.gather();
  }

  /** Seconds a bar stands for: a whole number of them fits the width. */
  private get stretch(): number {
    return WINDOW / Math.max(8, Math.floor((this.width - this.edge) / PITCH));
  }

  private gather(): void {
    this.bars =
      this.series.length > 1 && this.width
        ? this.lines.map((line) => stretches(line, this.stretch))
        : [];
  }

  private measure(): void {
    const ratio = Math.min(3, devicePixelRatio || 1);
    this.width = this.clientWidth;
    this.height = this.clientHeight;
    if (!this.canvas || !this.width) return;
    this.canvas.width = Math.round(this.width * ratio);
    this.canvas.height = Math.round(this.height * ratio);
    this.canvas.getContext("2d")!.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.gather();
    this.draw();
  }

  // Looking back

  /** The reading nearest to a place in the graph. */
  private nearest(clientX: number): number | null {
    const { left, width } = this.getBoundingClientRect();
    const x = ((clientX - left) / (width || 1)) * this.width;
    const end = this.width - this.edge;
    const t = this.cursor - ((end - x) / end) * WINDOW;
    return this.near(t);
  }

  private get readings(): number[] {
    const from = this.cursor - WINDOW;
    return this.points.flatMap((p) =>
      p.t >= from && p.t <= this.cursor && this.series.some((s) => p.v[s] != null) ? p.t : [],
    );
  }

  private near(t: number): number | null {
    return this.readings.reduce<number | null>(
      (best, r) => (best == null || Math.abs(r - t) < Math.abs(best - t) ? r : best),
      null,
    );
  }

  private look(t: number | null): void {
    if (!this.rewinds || (t == null && !this.looking)) return;
    if (t != null && this.looking && t === this.held) return;
    this.looking = t != null;
    this.dispatchEvent(new CustomEvent<number | null>("hp-look", { detail: t, bubbles: true }));
  }

  private press(e: PointerEvent): void {
    if (!this.rewinds || e.pointerType === "mouse") return;
    const { clientX: x, clientY: y } = e;
    this.lift();
    this.pressing = { x, y, timer: setTimeout(() => this.look(this.nearest(x)), PRESS_MS) };
  }

  private point(e: PointerEvent): void {
    if (!this.rewinds) return;
    if (e.pointerType !== "mouse" && !this.looking) {
      const from = this.pressing;
      if (!from || Math.abs(e.clientX - from.x) < SLIDE) return;
    }
    this.look(this.nearest(e.clientX));
  }

  private lift(e?: PointerEvent): void {
    if (this.pressing) clearTimeout(this.pressing.timer);
    this.pressing = null;
    if (e?.type === "pointerup" && e.pointerType === "mouse") return;
    this.look(null);
  }

  private key(e: KeyboardEvent): void {
    if (!this.rewinds) return;
    const all = this.readings;
    if (!all.length) return;
    const at = this.held == null ? all.length : all.findIndex((t) => t >= this.held!);
    const to: Record<string, number> = {
      ArrowLeft: at - 1,
      ArrowDown: at - 1,
      PageDown: at - 10,
      ArrowRight: at + 1,
      ArrowUp: at + 1,
      PageUp: at + 10,
      Home: 0,
      End: all.length,
      Escape: all.length,
    };
    const next = to[e.key];
    if (next == null || (e.key === "Escape" && this.held == null)) return;
    e.preventDefault();
    e.stopPropagation();
    this.look(next >= all.length ? null : all[Math.max(0, next)]!);
  }

  // Frames

  /** Starts or stops them: none off screen, offline or with reduced motion. */
  private run(): void {
    const moving = this.visible && !this.still && this.points.length > 1;
    if (moving === !!this.stopFrame) return;
    this.stopFrame?.();
    this.stopFrame = null;
    if (moving) this.stopFrame = frame((dt) => this.step(dt));
  }

  private step(dt: number): boolean {
    this.since += dt;
    const { held } = this;
    const busy =
      this.arrived < 1 || held != null || this.returning || this.recalled > 0 || this.beat < BEAT;
    if (!busy && this.since < FRAME * 0.9) return true;
    const passed = Math.min(1, this.since);
    this.since = 0;
    this.arrived = Math.min(1, this.arrived + passed / ARRIVE);
    this.beat = Math.min(BEAT, this.beat + passed);
    this.recalled += ((held == null ? 0 : 1) - this.recalled) * (1 - Math.exp(-passed * 14));
    if (held == null && this.recalled < 0.01) this.recalled = 0;
    const latest = this.points.at(-1)!.t;
    const behind = latest - this.cursor;
    if (this.returning && held == null) {
      const aim = latest - this.interval * 0.9;
      this.cursor += Math.max(passed, (aim - this.cursor) * (1 - Math.exp(-passed * 9)));
      if (this.cursor >= aim) this.returning = false;
      this.cursor = Math.min(latest, this.cursor);
    } else if (held == null) {
      // Readings are never perfectly on time: keep a margin for late ones, and run a little faster
      // or slower rather than jump
      const pace =
        1 + Math.max(-0.5, Math.min(0.5, (behind - this.interval * 0.9) / this.interval / 3));
      this.cursor = Math.min(latest, this.cursor + passed * pace);
    }
    const ease = 1 - Math.exp(-passed * 4);
    this.peak += (this.highest() - this.peak) * ease;
    if (this.shown && this.range) {
      this.shown.floor += (this.range.floor - this.shown.floor) * ease;
      this.shown.top += (this.range.top - this.shown.top) * ease;
    }
    this.draw();
    return true;
  }

  /** What the top stands for: `max`, or for two series the busiest moment in view. */
  private highest(): number {
    const two = this.series.length > 1;
    let top = two ? QUIET : this.max;
    const from = this.cursor - WINDOW;
    for (const [i, p] of this.points.entries())
      // the one before the left edge too: the line comes from there
      if ((this.points[i + 1] ?? p).t >= from)
        for (const name of this.series) top = Math.max(top, (p.v[name] ?? 0) * (two ? 1.05 : 1));
    return top;
  }

  private colours(): Ink {
    if (!this.ink) {
      const [line, warning, critical, second, rail, tip] = [
        ...this.renderRoot.querySelectorAll("i"),
      ].map((i) => getComputedStyle(i).color) as [string, string, string, string, string, string];
      this.ink = { line, warning, critical, second, rail, tip };
    }
    return this.ink;
  }

  private draw(): void {
    if (!this.canvas || !this.width || !this.height) return;
    const g = this.canvas.getContext("2d")!;
    const ink = this.colours();
    g.clearRect(0, 0, this.width, this.height);
    if (this.series.length > 1) this.drawBars(g, ink);
    else this.drawLine(g, ink);
  }

  /** Lets the past fade on the left, less so while somebody looks back at it. */
  private fade(g: CanvasRenderingContext2D, share: number): void {
    const past = g.createLinearGradient(0, 0, this.width * share, 0);
    past.addColorStop(0, `rgba(0,0,0,${0.75 * this.recalled})`);
    past.addColorStop(0.5, `rgba(0,0,0,${0.55 + 0.4 * this.recalled})`);
    past.addColorStop(1, "rgba(0,0,0,1)");
    g.globalCompositeOperation = "destination-in";
    g.fillStyle = past;
    g.fillRect(0, 0, this.width, this.height);
    g.globalCompositeOperation = "source-over";
  }

  private tone(ink: Ink): string {
    return this.level === "warning" || this.level === "critical" ? ink[this.level] : ink.line;
  }

  /** The level a value stands for, where the line has limits. */
  private levelOf(v: number): Level {
    if (!this.limits) return this.level;
    return v >= this.limits.critical ? "critical" : v >= this.limits.warning ? "warning" : "ok";
  }

  /** The line's colour by height: the theme's own, then warning and critical past the limits. */
  private heat(
    g: CanvasRenderingContext2D,
    ink: Ink,
    y: (v: number) => number,
  ): CanvasGradient | string {
    if (!this.limits) return this.tone(ink);
    const at = (v: number): number => within(v / 100);
    const fill = g.createLinearGradient(0, y(0), 0, y(100));
    fill.addColorStop(0, ink.line);
    fill.addColorStop(at(this.limits.warning - 12), ink.line);
    fill.addColorStop(at(this.limits.warning), ink.warning);
    fill.addColorStop(at(this.limits.critical - 4), ink.warning);
    fill.addColorStop(at(this.limits.critical), ink.critical);
    return fill;
  }

  /** The fill's colour, from the whole time in view, so one spike doesn't flash the graph. */
  private warmth(ink: Ink): string {
    if (!this.limits) return this.tone(ink);
    const seen = this.points.flatMap((p) =>
      p.t >= this.cursor - WINDOW ? (p.v[this.series[0]!] ?? []) : [],
    );
    const mean = seen.reduce((a, b) => a + b, 0) / (seen.length || 1);
    const level = this.levelOf(mean);
    return level === "warning" || level === "critical" ? ink[level] : ink.line;
  }

  private drawLine(g: CanvasRenderingContext2D, ink: Ink): void {
    const { small, height, cursor, held } = this;
    const lines = this.lines[0] ?? [];
    const end = this.width - this.edge;
    const x = (t: number): number => end - ((cursor - t) * end) / WINDOW;
    const top = small ? 3 : 12;
    // room for the light around the live point, also at the very bottom
    const bottom = height - (small ? 2 : 8);
    const low = this.shown?.floor ?? 0;
    const full = this.shown?.top ?? (this.peak || this.max);
    const y = (v: number): number => bottom - ((v - low) / (full - low || 1)) * (bottom - top);
    // The first time, the line draws itself up to now
    const from = Math.max(cursor - WINDOW, lines[0]?.run[0]!.t ?? cursor);
    const head = from + (cursor - from) * smooth(this.arrived);
    const colour = this.heat(g, ink, y);

    const paths: { path: Path2D; from: number; to: number }[] = [];
    for (const { run, m } of lines) {
      if (run.length < 2 || x(run.at(-1)!.t) < 0) continue;
      const path = new Path2D();
      path.moveTo(x(run[0]!.t), y(run[0]!.v));
      for (let i = 0; i < run.length - 1; i++) {
        const a = run[i]!;
        const b = run[i + 1]!;
        const third = (b.t - a.t) / 3;
        path.bezierCurveTo(
          x(a.t + third),
          y(a.v + m[i]! * third),
          x(b.t - third),
          y(b.v - m[i + 1]! * third),
          x(b.t),
          y(b.v),
        );
      }
      paths.push({ path, from: x(run[0]!.t), to: x(run.at(-1)!.t) });
    }

    g.save();
    g.beginPath();
    g.rect(0, 0, x(head), height);
    g.clip();
    // a fill says how much from zero, so there is none where the scale starts higher
    if (!this.shown?.floor) {
      g.fillStyle = this.warmth(ink);
      g.globalAlpha = small ? 0.2 : 0.3;
      for (const { path, from: left, to } of paths) {
        const area = new Path2D(path);
        area.lineTo(to, height);
        area.lineTo(left, height);
        area.closePath();
        g.fill(area);
      }
      g.globalAlpha = 1;
      // thin the fill out towards the bottom, before the line goes on top
      const thin = g.createLinearGradient(0, 0, 0, height);
      thin.addColorStop(0, "rgba(0,0,0,0)");
      thin.addColorStop(0.55, "rgba(0,0,0,0.62)");
      thin.addColorStop(1, "rgba(0,0,0,1)");
      g.globalCompositeOperation = "destination-out";
      g.fillStyle = thin;
      g.fillRect(0, 0, this.width, height);
      if (!small) {
        // and towards now, where the light takes over
        const over = g.createLinearGradient(x(head) - 72, 0, x(head), 0);
        over.addColorStop(0, "rgba(0,0,0,0)");
        over.addColorStop(1, "rgba(0,0,0,1)");
        g.fillStyle = over;
        g.fillRect(x(head) - 72, 0, 72, height);
      }
      g.globalCompositeOperation = "source-over";
    }
    g.lineWidth = small ? 1.5 : 2.25;
    g.lineJoin = g.lineCap = "round";
    g.strokeStyle = colour;
    for (const { path } of paths) g.stroke(path);
    g.restore();
    this.fade(g, small ? 0.3 : 0.42);

    const now = lines.at(-1);
    const answers = !!now && now.run.at(-1)!.t >= cursor - this.interval;
    const spot = (t: number): number | null => {
      const line = lines.find(({ run }) => t >= run[0]!.t && t <= run.at(-1)!.t) ?? null;
      return line && valueAt(line.run, line.m, t);
    };
    const looked = held == null ? null : spot(held);
    const value = this.live && answers ? (spot(head) ?? now.run.at(-1)!.v) : null;
    // it goes with whoever looks back
    if (held != null && looked != null) this.shine(x(held), y(looked), looked);
    else this.shine(x(head), value == null ? null : y(value), value);
    if (held != null && looked != null) {
      // what came after steps back
      g.save();
      g.globalCompositeOperation = "destination-out";
      g.globalAlpha = 0.68 * this.recalled;
      g.fillRect(x(held), 0, this.width, height);
      g.restore();
      g.fillStyle = ink.rail;
      g.globalAlpha = 0.28;
      g.fillRect(x(held) - 0.5, 0, 1, height);
      g.globalAlpha = 1;
      this.lamp(g, x(held), y(looked), colour, ink);
      this.tell(x(held));
    } else if (value != null) this.lamp(g, x(head), y(value), colour, ink, true);
  }

  /** The light at the head of the line, or at the moment looked back at. */
  private lamp(
    g: CanvasRenderingContext2D,
    x: number,
    y: number,
    colour: string | CanvasGradient,
    ink: Ink,
    beats = false,
  ): void {
    const dot = (r: number, fill: string | CanvasGradient, alpha = 1): void => {
      g.globalAlpha = alpha;
      g.fillStyle = fill;
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
      g.globalAlpha = 1;
    };
    if (this.small) {
      dot(2.25, colour);
      return;
    }
    const u = this.beat / BEAT;
    if (beats && u < 1) dot(5 + 11 * (1 - (1 - u) ** 3), colour, 0.2 * (1 - u) ** 2);
    // a gap around it, whatever it stands on
    g.globalCompositeOperation = "destination-out";
    dot(7.5, "#000");
    g.globalCompositeOperation = "source-over";
    dot(7.5, colour, 0.22);
    dot(5, colour);
    dot(2, this.level === "ok" ? ink.tip : "#fff", 0.95);
  }

  /** Puts the light on the card where the head is; brighter with the value, and out when offline. */
  private shine(x: number, y: number | null, value: number | null): void {
    const light = this.renderRoot.querySelector<HTMLElement>(".light");
    if (!light) return;
    if (y == null || value == null) {
      light.style.opacity = "0";
      return;
    }
    if (!light.style.getPropertyValue("--grain")) light.style.setProperty("--grain", noise());
    light.toggleAttribute("data-lit", this.arrived === 1);
    light.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    const level = this.levelOf(value);
    const raised = level === "warning" || level === "critical";
    light.dataset.tone = raised ? level : "ok";
    light.style.opacity = (raised ? 0.3 : 0.18 + 0.12 * within(value / (this.max || 100))).toFixed(
      2,
    );
  }

  /** Keeps the words for the moment under it, and inside the graph. */
  private tell(x: number): void {
    const when = this.renderRoot.querySelector<HTMLElement>(".when");
    if (!when) return;
    const half = when.offsetWidth / 2;
    const at = Math.min(this.width - this.edge - half * 2, Math.max(this.edge, x - half));
    when.style.transform = `translateX(${at.toFixed(1)}px)`;
  }

  private drawBars(g: CanvasRenderingContext2D, ink: Ink): void {
    const { height, cursor, held, stretch } = this;
    const ratio = Math.min(3, devicePixelRatio || 1);
    const end = this.width - this.edge;
    const wide = Math.max(1, Math.round(2.2 * ratio) / ratio);
    const middle = Math.round(height / 2);
    const reach = middle - 1.5 - wide / 2;
    const scale = this.peak || QUIET;
    const first = Math.floor((cursor - WINDOW) / stretch);
    const last = Math.floor(cursor / stretch);
    const chosen = held == null ? null : Math.floor(held / stretch);
    g.lineCap = "round";
    g.lineWidth = wide;
    this.bars.forEach((bars, which) => {
      const way = which ? 1 : -1;
      const rest = new Path2D();
      const one = new Path2D();
      for (let k = first; k <= last; k++) {
        const v = bars.get(k);
        if (v == null) continue;
        const right = end - ((cursor - (k + 1) * stretch) * end) / WINDOW;
        // on whole pixels, or the bars shimmer as they move
        const x = Math.round((right - PITCH / 2) * ratio) / ratio;
        // the first time they rise one after the other; later each grows as it comes in
        const place = (k - first) / (last - first || 1);
        const rise = smooth(within(this.arrived * 1.7 - place * 0.7));
        const grown = smooth(within((cursor - k * stretch) / stretch));
        const long = (Math.min(1, v / scale) * reach || 0) * rise * grown;
        const y = middle + way * (1 + wide / 2);
        const path = k === chosen ? one : rest;
        path.moveTo(x, y);
        path.lineTo(x, y + way * Math.max(0.01, long));
      }
      g.strokeStyle = which ? ink.second : ink.line;
      g.globalAlpha = chosen == null ? 1 : 1 - 0.65 * this.recalled;
      g.stroke(rest);
      g.globalAlpha = 1;
      g.stroke(one);
    });
    this.fade(g, 0.4);
  }
}

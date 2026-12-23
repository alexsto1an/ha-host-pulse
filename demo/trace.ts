// Draws a machine's line on a canvas of the page.
import type { Limits, Point } from "../src/data/types";
import { valueAt } from "../src/motion/curve";
import type { Line } from "./past";

export type Along = (t: number) => number;
export type Up = (v: number, t: number) => number;

export const within = (v: number): number => Math.min(1, Math.max(0, v));

export interface Ink {
  line: string;
  warning: string;
  critical: string;
}

/** A canvas as large as its box, in CSS pixels. */
export class Sheet {
  readonly g: CanvasRenderingContext2D;
  width = 0;
  height = 0;

  constructor(readonly canvas: HTMLCanvasElement) {
    this.g = canvas.getContext("2d")!;
    new ResizeObserver(() => this.measure()).observe(canvas);
    this.measure();
  }

  private measure(): void {
    const ratio = Math.min(2, devicePixelRatio || 1);
    this.width = this.canvas.clientWidth;
    this.height = this.canvas.clientHeight;
    this.canvas.width = Math.round(this.width * ratio);
    this.canvas.height = Math.round(this.height * ratio);
    this.g.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  clear(): void {
    this.g.clearRect(0, 0, this.width, this.height);
  }
}

/** The line from `from` to `to`, in seconds. */
export function path(lines: Line[], x: Along, y: Up, from: number, to: number): Path2D {
  const out = new Path2D();
  for (const { run, m } of lines) {
    if (run.length < 2 || run.at(-1)!.t < from || run[0]!.t > to) continue;
    let i = 0;
    while (i < run.length - 2 && run[i + 1]!.t < from) i++;
    out.moveTo(x(run[i]!.t), y(run[i]!.v, run[i]!.t));
    for (; i < run.length - 1 && run[i]!.t <= to; i++) {
      const a = run[i]!;
      const b = run[i + 1]!;
      const third = (b.t - a.t) / 3;
      out.bezierCurveTo(
        x(a.t + third),
        y(a.v + m[i]! * third, a.t + third),
        x(b.t - third),
        y(b.v - m[i + 1]! * third, b.t - third),
        x(b.t),
        y(b.v, b.t),
      );
    }
  }
  return out;
}

export function valueOf(lines: Line[], t: number): number | null {
  const line = lines.find(({ run }) => t >= run[0]!.t && t <= run.at(-1)!.t);
  return line ? valueAt(line.run, line.m, t) : null;
}

/** The line's colour by height, as the card's graph has it. */
export function heat(
  g: CanvasRenderingContext2D,
  ink: Ink,
  limits: Limits | null,
  y: (v: number) => number,
): CanvasGradient | string {
  if (!limits) return ink.line;
  const fill = g.createLinearGradient(0, y(0), 0, y(100));
  const at = (v: number): number => within(v / 100);
  fill.addColorStop(0, ink.line);
  fill.addColorStop(at(limits.warning - 12), ink.line);
  fill.addColorStop(at(limits.warning), ink.warning);
  fill.addColorStop(at(limits.critical - 4), ink.warning);
  fill.addColorStop(at(limits.critical), ink.critical);
  return fill;
}

export const toneOf = (v: number, ink: Ink, limits: Limits | null): string =>
  !limits || v < limits.warning ? ink.line : v < limits.critical ? ink.warning : ink.critical;

/** Lets what is drawn come out of the dark from left to right: pairs of a place and a share. */
export function dawn(sheet: Sheet, stops: [x: number, share: number][]): void {
  const { g, width, height } = sheet;
  const fade = g.createLinearGradient(0, 0, width, 0);
  for (const [x, share] of stops)
    fade.addColorStop(within(x / width), `rgba(0,0,0,${within(share).toFixed(3)})`);
  g.globalCompositeOperation = "destination-in";
  g.fillStyle = fade;
  g.fillRect(0, 0, width, height);
  g.globalCompositeOperation = "source-over";
}

/** The light at the head of a line. */
export function lamp(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  colour: string | CanvasGradient,
): void {
  const dot = (r: number, fill: string | CanvasGradient, alpha: number): void => {
    g.globalAlpha = alpha;
    g.fillStyle = fill;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  };
  dot(7.5, colour, 0.22);
  dot(5, colour, 1);
  dot(2, "#fff", 0.95);
  g.globalAlpha = 1;
}

/** Fine noise for the edge of a light: without it, so soft a fall shows as rings. */
export function noise(): string {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const g = canvas.getContext("2d")!;
  const image = g.createImageData(128, 128);
  for (let i = 3; i < image.data.length; i += 4) image.data[i] = 200 + Math.random() * 55;
  g.putImageData(image, 0, 0);
  return `url(${canvas.toDataURL()})`;
}

/** One reading a minute, held until the next: what a sensor keeps. */
export function minutes(points: Point[], series: string): { t: number; v: number }[] {
  const out: { t: number; v: number }[] = [];
  let minute = -1;
  for (const p of points) {
    const k = Math.floor(p.t / 60);
    const v = p.v[series];
    if (k === minute || v == null) continue;
    minute = k;
    out.push({ t: p.t, v });
  }
  return out;
}

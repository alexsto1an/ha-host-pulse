// The two lines further down the page: a reading every two seconds next to one a minute, and the
// line that ends at the last button.
import { prefersReducedMotion } from "../src/ha/theme";
import { frame } from "../src/motion/scheduler";
import { Clock, type Past } from "./past";
import {
  dawn,
  heat,
  lamp,
  minutes,
  path,
  Sheet,
  valueOf,
  within,
  type Along,
  type Ink,
} from "./trace";

const LIMITS = { warning: 75, critical: 90 };
const SERIES = "processor";
const $ = (id: string): HTMLElement => document.getElementById(id)!;
const mix = (a: number, b: number, u: number): number => a + (b - a) * u;

function ink(): Ink {
  const line = getComputedStyle(document.documentElement).getPropertyValue("--calm").trim();
  return { line, warning: "#ffa600", critical: "#db4437" };
}

/** Draws only while it is on screen, and half the frames. */
function whileSeen(what: Element, past: () => Past, draw: (now: number, dt: number) => void): void {
  const clock = new Clock();
  let stop: (() => void) | null = null;
  let since = 0;
  new IntersectionObserver((entries) => {
    stop?.();
    stop = !entries.at(-1)!.isIntersecting
      ? null
      : frame((dt) => {
          since += dt;
          if (since < 1 / 31) return true;
          const { latest } = past();
          if (prefersReducedMotion()) clock.now = latest;
          else clock.step(latest, since);
          draw(clock.now, since);
          since = 0;
          return true;
        });
  }).observe(what);
}

export function feeds(past: () => Past): void {
  const sheet = new Sheet($("feeds-lines") as HTMLCanvasElement);
  const picture = sheet.canvas.parentElement!;
  const [live, kept] = picture.querySelectorAll("p") as unknown as [HTMLElement, HTMLElement];
  let top = 60;

  whileSeen(picture, past, (now, dt) => {
    const { g, width, height } = sheet;
    const room = picture.getBoundingClientRect();
    const beside = width > 760;
    const words = [live, kept].map((p) => p.getBoundingClientRect());
    const start = beside ? words[0]!.right - room.left + 20 : 0;
    const wrap = live.parentElement!;
    const end =
      width - parseFloat(getComputedStyle(wrap).paddingRight) - (width - wrap.offsetWidth) / 2 - 10;
    const pace = beside ? 3 : 1.5;
    const x: Along = (t) => end - (now - t) * pace;
    const lines = past().line(SERIES);
    const from = now - end / pace - 10;
    const seen = past().points.filter((p) => p.t >= from);
    const most = Math.max(30, ...seen.map((p) => p.v[SERIES] ?? 0));
    top += (most - top) * (1 - Math.exp(-dt * 3));
    // each line has its half, below its words where they don't fit beside it
    const band = (half: number): ((v: number) => number) => {
      const high = beside ? half * (height / 2) + 12 : words[half]!.bottom - room.top + 24;
      const low = (half + 1) * (height / 2) - (beside ? 44 : 40);
      return (v) => mix(low, high, v / top);
    };
    const up = band(0);
    const down = band(1);
    const colours = ink();

    sheet.clear();
    const picked = minutes(past().points, SERIES).filter((p) => p.t >= from - 60 && p.t <= now);
    g.fillStyle = "#fff";
    for (const { t, v } of picked) {
      g.globalAlpha = 0.13;
      g.fillRect(x(t) - 0.5, up(v) + 7, 1, Math.max(0, down(v) - up(v) - 7));
    }
    if (!beside) g.clearRect(0, words[1]!.top - room.top - 10, width, words[1]!.height + 20);
    g.globalAlpha = 1;
    g.lineWidth = 2.25;
    g.lineJoin = g.lineCap = "round";
    const hot = heat(g, colours, LIMITS, up);
    g.strokeStyle = hot;
    g.stroke(path(lines, x, up, from, now));
    // hides what is ahead of now
    g.clearRect(end, 0, width - end, height);

    const steps = new Path2D();
    picked.forEach(({ t, v }, i) => {
      const next = picked[i + 1];
      const right = next ? x(next.t) : end;
      if (!i) steps.moveTo(x(t), down(v));
      if (next) {
        const r = Math.min(7, Math.abs(down(next.v) - down(v)) / 2);
        steps.arcTo(right, down(v), right, down(next.v), r);
        steps.arcTo(right, down(next.v), right + 20, down(next.v), r);
      } else steps.lineTo(right, down(v));
    });
    g.strokeStyle = "#c9cccf";
    g.stroke(steps);
    for (const { t, v } of picked) {
      g.fillStyle = "#c9cccf";
      g.beginPath();
      g.arc(x(t), up(v), 3.5, 0, 7);
      g.fill();
    }
    dawn(sheet, [
      [start, 0],
      [mix(start, end, 0.3), beside ? 0.35 : 0.5],
      [mix(start, end, 0.75), 1],
    ]);
    const value = valueOf(lines, now);
    if (value != null && !past().offline) lamp(g, end, up(value), hot);
    const last = picked.at(-1);
    if (last) {
      g.fillStyle = "#c9cccf";
      g.beginPath();
      g.arc(end, down(last.v), 4, 0, 7);
      g.fill();
    }
  });
}

export function finish(past: () => Past): void {
  const sheet = new Sheet($("finish-line") as HTMLCanvasElement);
  const button = $("finish");
  const glow = $("finish-glow");
  let shone = 0;

  whileSeen(sheet.canvas, past, (now, dt) => {
    const { g, width } = sheet;
    const room = sheet.canvas.getBoundingClientRect();
    const box = button.getBoundingClientRect();
    const beside = box.left - room.left > 220;
    const middle = box.top - room.top + box.height / 2;
    const end = beside ? box.left - room.left : width - 34;
    const level = beside ? middle : middle - 130;
    const lines = past().line(SERIES);
    const x: Along = (t) => end - (now - t) * 3.4;
    // it comes to rest at the button
    const y = (v: number, t: number): number => {
      const near = beside ? within((x(t) - end + 190) / 170) : 0;
      return level - (v - 18) * 1.5 * (1 - near * near * (3 - 2 * near));
    };
    const from = now - end / 3.4 - 10;
    const colours = ink();
    sheet.clear();
    g.save();
    g.beginPath();
    g.rect(0, 0, end, sheet.height);
    g.clip();
    g.lineWidth = 2.25;
    g.lineJoin = g.lineCap = "round";
    const hot = heat(g, colours, LIMITS, (v) => level - (v - 18) * 1.5);
    g.strokeStyle = hot;
    g.stroke(path(lines, x, y, from, now));
    g.restore();
    dawn(sheet, [
      [0, 0],
      [end * 0.5, 0.35],
      [end, 1],
    ]);
    const value = valueOf(lines, now) ?? 18;
    if (!beside && !past().offline) lamp(g, end, y(value, now), hot);
    shone += ((past().offline ? 0 : 0.42) - shone) * (1 - Math.exp(-dt * 4));
    glow.style.opacity = shone.toFixed(3);
    glow.style.transform = beside
      ? `translate(${(end + box.width / 2).toFixed(1)}px, ${middle.toFixed(1)}px)`
      : `translate(${end}px, ${y(value, now).toFixed(1)}px)`;
  });
}

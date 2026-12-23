// The guide's line: it crosses the page once, and from there its light is where you are reading.
import { prefersReducedMotion } from "../../src/ha/theme";
import { frame } from "../../src/motion/scheduler";
import "../page";
import { noise } from "../trace";

const CORNER = 34;
const OPENING = 1.5; // seconds
const root = document.documentElement;
const guide = document.getElementById("guide")!;
const glow = document.getElementById("glow")!;
const way = document.querySelector<SVGSVGElement>("#way")!;
const [ahead, done] = way.querySelectorAll("path") as unknown as [SVGPathElement, SVGPathElement];
const lamp = way.querySelector<SVGGElement>(".way-lamp")!;
const lede = guide.querySelector<HTMLElement>(".lede")!;
const chapters = [...guide.querySelectorAll<HTMLElement>(".chapter")];

/** The turn: how far along the line it is, and how far down the page. */
let turn = { along: 0, down: 0 };
let whole = 0;
let at = 0;
let opened = prefersReducedMotion() || scrollY > 200 ? 1 : 0;

// Quiet, with two busy moments: how far along, and how high
const BEATS = [
  [0.38, 62],
  [0.71, 38],
] as const;

function lay(): void {
  const page = way.getBoundingClientRect();
  if (!page.width) {
    // no line on a narrow page, and its light stays at the top
    whole = 0;
    glow.style.transform = `translate(${guide.clientWidth * 0.86}px, 90px)`;
    return;
  }
  const text = lede.getBoundingClientRect();
  const between = parseFloat(getComputedStyle(guide.querySelector(".guide-head")!).columnGap);
  const right = text.left - page.left - between / 2;
  const top = text.top - page.top + parseFloat(getComputedStyle(lede).paddingTop) + 14;
  const bottom = page.height;
  let d = "";
  for (let x = 0; x <= right - CORNER - 24; x += 6) {
    let y = 2.6 * Math.sin(x / 13) * Math.sin(x / 37 + 1) + 1.6 * Math.sin(x / 7.3);
    for (const [place, high] of BEATS) {
      const from = x - place * right;
      if (from > -14) y -= high * (from < 0 ? (from + 14) / 14 : Math.exp(-from / 26));
    }
    y *= Math.min(1, (right - CORNER - 24 - x) / 60);
    d += `${d ? "L" : "M"}${x} ${(top + y).toFixed(1)}`;
  }
  d += `H${right - CORNER}Q${right} ${top} ${right} ${top + CORNER}`;
  done.setAttribute("d", d);
  turn = { along: done.getTotalLength(), down: top + CORNER };
  d += `V${bottom}`;
  for (const line of [ahead, done]) line.setAttribute("d", d);
  whole = turn.along + bottom - turn.down;
  show();
}

function show(): void {
  if (!whole) return;
  const point = ahead.getPointAtLength(at);
  done.style.strokeDasharray = `${at.toFixed(1)} ${(whole + 100).toFixed(0)}`;
  lamp.setAttribute("transform", `translate(${point.x.toFixed(1)} ${point.y.toFixed(1)})`);
  const left = way.getBoundingClientRect().left - guide.getBoundingClientRect().left;
  glow.style.transform = `translate(${(left + point.x).toFixed(1)}px, ${point.y.toFixed(1)}px)`;
}

const step = (dt: number): boolean => {
  const { top } = guide.getBoundingClientRect();
  const reading = innerHeight * 0.46 - top;
  for (const chapter of chapters)
    chapter.toggleAttribute("data-read", chapter.offsetTop + 120 < reading);
  if (!whole) return true;
  const aim = Math.min(whole, Math.max(turn.along, turn.along + reading - turn.down));
  const before = at;
  if (opened < 1) {
    opened = Math.min(1, opened + dt / OPENING);
    at = aim * (1 - (1 - opened) ** 3);
  } else {
    at = prefersReducedMotion() ? aim : at + (aim - at) * (1 - Math.exp(-dt * 9));
    if (Math.abs(aim - at) < 0.3) at = aim;
  }
  if (at !== before) show();
  return true;
};

root.style.setProperty("--grain", noise());
new ResizeObserver(lay).observe(guide);
lay();
root.classList.add("lit");
frame(step);

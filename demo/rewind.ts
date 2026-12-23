// Scrolling as the way back: the further down, the earlier the moment the card shows. The page
// scrolls as it always does; the card only stays in place meanwhile.
import { WINDOW } from "../src/data/host";
import { prefersReducedMotion } from "../src/ha/theme";
import { frame } from "../src/motion/scheduler";
import { graphOf } from "./hero";

const REACH = 114; // seconds: the last few fade out at the edge of the graph
const root = document.documentElement;

export function rewind(card: Element): void {
  const section = card.closest<HTMLElement>(".rewind")!;
  const grid = section.querySelector<HTMLElement>(".rewind-grid")!;
  const clock = document.getElementById("rewind-clock")!;
  const glow = document.getElementById("rewind-glow")!;
  let back = 0;
  let ours = false;
  let stop: (() => void) | null = null;

  // Without the room for all of it, it is an ordinary part of the page. Always measured as it is
  // when it stays in place: it has more words then.
  const fit = (): void => {
    root.classList.add("pins");
    const fits = grid.offsetHeight + 24 < innerHeight - 60;
    root.classList.toggle("pins", fits && !prefersReducedMotion());
  };
  new ResizeObserver(fit).observe(grid);
  addEventListener("resize", fit);
  fit();

  const look = (moment: number | null): void => {
    ours = moment != null;
    graphOf(card)?.dispatchEvent(new CustomEvent("hp-look", { detail: moment, bubbles: true }));
  };

  const step = (dt: number): boolean => {
    const flow = graphOf(card);
    if (!flow || !flow["cursor"]) return true;
    const pinned = root.classList.contains("pins");
    const { top, height } = section.getBoundingClientRect();
    const along = Math.min(1, Math.max(0, -top / (height - innerHeight)));
    const aim = pinned ? REACH * Math.min(1, Math.max(0, (along - 0.05) / 0.8)) : 0;
    back += (aim - back) * (1 - Math.exp(-dt * 11));
    if (Math.abs(aim - back) < 0.05) back = aim;

    // somebody pointing at the graph goes first
    if (!flow["looking"]) {
      if (back < 1) {
        if (ours) look(null);
      } else if (flow.live) {
        // time goes on: the line runs on under the light, which stays as far back
        if (flow.held != null) {
          const latest = flow.points.at(-1)?.t ?? 0;
          flow["cursor"] = Math.min(latest, Math.max(latest - 4, flow["cursor"] + dt));
        }
        look(flow["cursor"] - back);
      }
    } else ours = false;

    // the words are above it, as large as it matters here
    const label = flow.renderRoot.querySelector<HTMLElement>(".when");
    if (label && pinned) label.style.visibility = "hidden";
    const seconds = flow.held == null ? 0 : Math.round(flow["cursor"] - flow.held);
    const words = seconds < 1 ? "Now" : seconds === 1 ? "1 second ago" : `${seconds} seconds ago`;
    if (clock.textContent !== words) clock.textContent = words;
    clock.toggleAttribute("data-back", seconds > 0);

    const box = flow.getBoundingClientRect();
    const room = glow.parentElement!.getBoundingClientRect();
    const end = box.width - flow["edge"];
    const x = box.left - room.left + end - (seconds / WINDOW) * end;
    glow.style.transform = `translate(${x.toFixed(1)}px, ${(box.top - room.top + box.height * 0.6).toFixed(1)}px)`;
    glow.style.opacity = flow.live ? "0.4" : "0";
    return true;
  };

  new IntersectionObserver((entries) => {
    stop?.();
    stop = null;
    if (entries.at(-1)!.isIntersecting) stop = frame(step);
    else if (ours) look(null);
  }).observe(section);
}

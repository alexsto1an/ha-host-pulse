// Another machine or another view in a card, with the rest of the page left where it is. The card
// folds or fades to what it shows next; where the page is one column, what is below follows it.
import type { PulseNumber } from "../src/card/number";
import { prefersReducedMotion } from "../src/ha/theme";

type Card = HTMLElement & { updateComplete?: Promise<unknown> };

const root = document.documentElement;
const FOLD = { duration: 460, easing: "cubic-bezier(0.16, 1, 0.3, 1)" };
let end: (() => void) | null = null;

/** Its data comes a moment after its settings, and it is drawn again with that. */
async function drawn(card: Card): Promise<void> {
  await card.updateComplete;
  await new Promise((done) => setTimeout(done));
  await card.updateComplete;
}

/** A change that goes over from one picture to the next; `kind` is what the styles know it by. */
export function turn(kind: string, change: () => void | Promise<void>): ViewTransition | null {
  end?.();
  if (!document.startViewTransition || prefersReducedMotion()) {
    void change();
    return null;
  }
  root.dataset.turn = kind;
  const transition = document.startViewTransition(change);
  const over = (): void => {
    if (end !== stop) return;
    end = null;
    delete root.dataset.turn;
  };
  const stop = (): void => {
    transition.skipTransition();
    over();
  };
  end = stop;
  transition.ready.catch(() => undefined);
  transition.finished.then(over, over);
  return transition;
}

interface Place {
  top: number;
  bottom: number;
  /** Where the graph is, that all below it goes by. */
  graph: number;
}

/** The card goes from one place to the other as one panel, with its graph in it. */
function glide(from: Place, to: Place, colour: string): Animation[] {
  const by = to.graph - from.graph;
  const top = from.top - to.top;
  const bottom = to.bottom - from.bottom;
  const move = (part: string, frames: PropertyIndexedKeyframes): Animation =>
    root.animate(frames, { ...FOLD, fill: "both", pseudoElement: `::view-transition-${part}` });
  // an edge on its way elsewhere is the panel's: neither picture shows its own there
  const cut = (moves: number): string => (Math.abs(moves) > 0.5 ? "1px" : "0px");
  const edges = `inset(${cut(top + by)} 0 ${cut(bottom - by)} 0)`;
  return [
    move("group(card)", {
      clipPath: [`inset(${top}px 0 ${bottom}px round 12px)`, "inset(0 round 12px)"],
      backgroundColor: [colour, colour],
    }),
    move("old(card)", {
      translate: [`0 ${top}px`, `0 ${top + by}px`],
      clipPath: [edges, edges],
    }),
    move("new(card)", { clipPath: [edges, edges, "inset(0px 0 0px 0)"], offset: [0, 0.97, 1] }),
    ...["new(card)", "new(line)"].map((part) => move(part, { translate: [`0 ${-by}px`, "0 0"] })),
  ];
}

/** Another view in a card: it folds to that, with its top in place. */
export function fold(card: Card, set: () => void): void {
  chosen(card);
  turn("fold", async () => {
    const height = card.parentElement!.offsetHeight;
    set();
    await drawn(card);
    follow(card, height);
  });
}

/** Another machine in a card: it goes over to that around its graph. */
export function change(card: Card, graph: () => Element | null, set: () => void, then: () => void) {
  const place = (): Place => {
    const { top, bottom } = card.getBoundingClientRect();
    return { top, bottom, graph: graph()?.getBoundingClientRect().top ?? top };
  };
  const inside = card.shadowRoot!;
  let places: [Place, Place] | null = null;
  chosen(card);
  inside.querySelector("header")?.part.add("head");
  const over = turn("fade", async () => {
    const height = card.parentElement!.offsetHeight;
    const from = place();
    // the numbers go over with the rest rather than count to each other
    const numbers = [...inside.querySelectorAll<PulseNumber>("hp-number")];
    for (const number of numbers) number.jump = true;
    set();
    await drawn(card);
    for (const number of numbers) number.jump = false;
    // and what is new is there at once: only the first drawing builds up
    for (const animation of inside.getAnimations())
      if (animation instanceof CSSAnimation) animation.finish();
    inside.querySelector("header")?.part.add("head");
    then();
    follow(card, height);
    places = [from, place()];
  });
  over?.ready.then(
    () => {
      const panel = inside.querySelector("ha-card");
      if (!places || !panel) return;
      const parts = glide(...places, getComputedStyle(panel).backgroundColor);
      const done = (): void => parts.forEach((part) => part.cancel());
      over.finished.then(done, done);
    },
    () => undefined,
  );
}

function chosen(card: Card): void {
  for (const other of document.querySelectorAll("[data-turns]")) delete dataOf(other).turns;
  dataOf(card).turns = "";
}

/** Where the page is one column, what is below the card goes along with it. */
function follow(card: Card, height: number): void {
  const slot = card.parentElement!;
  for (const animation of slot.getAnimations()) animation.cancel();
  slot.style.minHeight = "";
  slot.classList.add("turned");
  const next = slot.offsetHeight;
  if (Math.abs(next - height) > 1 && !prefersReducedMotion())
    slot.animate({ height: [`${height}px`, `${next}px`] }, FOLD);
}

/** Something that changes cards further up as well: what was pressed stays where it is, also in a
    browser that doesn't see to that itself. */
export function hold(pressed: Element, act: () => void): void {
  const { top } = pressed.getBoundingClientRect();
  act();
  if (CSS.supports("overflow-anchor", "auto")) return;
  setTimeout(() => {
    const moved = pressed.getBoundingClientRect().top - top;
    if (Math.abs(moved) > 1) scrollBy({ top: moved, behavior: "instant" });
  });
}

const dataOf = (element: Element): DOMStringMap => (element as HTMLElement).dataset;

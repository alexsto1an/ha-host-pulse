// Digits roll in the direction the value moved (like SwiftUI's numericText); when the words
// around them change, the whole label swaps instead.
import { CURVES, easing } from "./springs";

const skeleton = (s: string): string => s.replace(/\d/g, "#");

export function roll(node: HTMLElement, text: string, dir: 1 | -1 = 1, reduced = false): void {
  const prev = node.dataset.t;
  if (prev === text) return;
  node.dataset.t = text;
  if (prev == null || reduced || typeof node.animate !== "function") {
    node.textContent = text;
    return;
  }
  const make = (cls: string | null, t: string): HTMLSpanElement => {
    const s = document.createElement("span");
    if (cls) s.className = cls;
    s.textContent = t;
    return s;
  };
  const out = (o: HTMLElement, delay: number, dur: number, dist: number): void => {
    o.setAttribute("aria-hidden", "true");
    o.animate(
      [
        { transform: "translateY(0)", opacity: 1, filter: "blur(0)" },
        { transform: `translateY(${-dir * dist}%)`, opacity: 0, filter: "blur(2px)" },
      ],
      { duration: dur, delay, easing: easing("roll"), fill: "forwards" },
    ).finished.then(
      () => o.remove(),
      () => undefined,
    );
  };
  const into = (n: HTMLElement, delay: number, dist: number): void => {
    n.animate(
      [
        { transform: `translateY(${dir * dist}%)`, opacity: 0, filter: "blur(2px)" },
        { transform: "translateY(0)", opacity: 1, filter: "blur(0)" },
      ],
      { duration: CURVES.roll.ms, delay, easing: easing("roll"), fill: "backwards" },
    );
  };
  const before = node.offsetWidth;
  node.textContent = "";
  if (skeleton(prev) !== skeleton(text)) {
    const slot = make("slot", "");
    const n = make(null, text);
    const o = make("old", prev);
    slot.append(n, o);
    node.append(slot);
    out(o, 0, 180, 45);
    into(n, 40, 45);
    // what stands beside it glides along; without this a longer text that leaves is cut off
    const after = node.offsetWidth;
    if (before !== after)
      slot.animate([{ width: `${before}px` }, { width: `${after}px` }], {
        duration: CURVES.roll.ms,
        easing: easing("roll"),
      });
    return;
  }
  const a = [...prev];
  const b = [...text];
  const off = a.length - b.length;
  b.forEach((ch, i) => {
    const old = a[i + off];
    if (old === ch) {
      node.append(ch);
      return;
    }
    const slot = make("slot", "");
    const n = make(null, ch);
    slot.append(n);
    const delay = (b.length - 1 - i) * 25;
    if (old != null && old.trim()) {
      const o = make("old", old);
      slot.append(o);
      out(o, delay, 200, 60);
    }
    into(n, delay, 60);
    node.append(slot);
  });
}

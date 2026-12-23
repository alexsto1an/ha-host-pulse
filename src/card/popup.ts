// Opening and closing a popup: it grows out of what was tapped, and goes quicker than it came.
import { prefersReducedMotion } from "../ha/theme";

const OUT = { duration: 130, easing: "cubic-bezier(0.4, 0, 1, 1)", fill: "forwards" } as const;

/** Shows it, from the middle of `from` when that is known. */
export function open(dialog: HTMLDialogElement, from: DOMRect | null): void {
  if (dialog.open) return;
  dialog.showModal();
  if (!from) return;
  // its own place without the animation, which has already begun to scale it
  const { offsetLeft: left, offsetTop: top } = dialog;
  const x = from.left + from.width / 2 - left;
  const y = from.top + from.height / 2 - top;
  dialog.style.transformOrigin = `${x}px ${y}px`;
}

/** Closes it; its `close` event follows once it is gone from sight. */
export async function shut(dialog: HTMLDialogElement | null): Promise<void> {
  if (!dialog?.open || dialog.dataset.closing) return;
  if (!prefersReducedMotion() && typeof dialog.animate === "function") {
    dialog.dataset.closing = "true";
    const gone = [
      dialog.animate({ opacity: 0, transform: "scale(0.98)" }, OUT),
      dialog.animate({ opacity: 0 }, { ...OUT, pseudoElement: "::backdrop" }),
    ];
    // a page in the background holds animations back: don't wait for them longer than they last
    await Promise.race([
      Promise.allSettled(gone.map((a) => a.finished)),
      new Promise((done) => setTimeout(done, OUT.duration + 60)),
    ]);
    delete dialog.dataset.closing;
    gone.forEach((a) => a.cancel());
  }
  dialog.close();
}

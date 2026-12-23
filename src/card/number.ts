// A number whose digits roll to a new reading. Assistive tech reads the plain text.
import { css, html, LitElement } from "lit";
import { property } from "lit/decorators.js";
import { prefersReducedMotion } from "../ha/theme";
import { roll } from "../motion/roll";

export class PulseNumber extends LitElement {
  @property() text = "";
  /** What decides which way the digits roll. */
  @property({ type: Number }) value = 0;
  /** New text is shown at once, without rolling, for as long as this is on. */
  @property({ type: Boolean }) quick = false;
  /** The next new text is shown at once, without rolling: for a number that moved here. */
  jump = false;

  static override styles = css`
    :host {
      display: inline-block;
      white-space: pre;
      /* digits run left to right, also where the page doesn't */
      direction: ltr;
      unicode-bidi: isolate;
      /* digits on the move stay within their line */
      clip-path: inset(0 -4px);
      font-variant-numeric: tabular-nums;
    }
    .slot {
      display: inline-block;
      position: relative;
    }
    .slot > span {
      display: inline-block;
    }
    .old {
      position: absolute;
      top: 0;
      left: 0;
    }
    .said {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
  `;

  private last = 0;

  protected override render() {
    // `roll` owns the inside of the first span; Lit leaves it alone
    return html`<span id="digits" aria-hidden="true"></span><span class="said">${this.text}</span>`;
  }

  protected override updated(): void {
    const node = this.renderRoot.querySelector<HTMLElement>("#digits")!;
    const still = prefersReducedMotion() || this.jump || this.quick;
    roll(node, this.text, this.value >= this.last ? 1 : -1, still);
    // a leading 1 leaves a gap where the other digits don't
    this.toggleAttribute("one", this.text.startsWith("1"));
    this.jump = false;
    this.last = this.value;
  }
}

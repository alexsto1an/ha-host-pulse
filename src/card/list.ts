// What the cards with a list have in common: rows that move to their new place, and the popup.
import { html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { state } from "lit/decorators.js";
import { prefersReducedMotion } from "../ha/theme";
import { BACK, CHEVRON, CLOSE, PulseCard } from "./base";
import { open, shut } from "./popup";

/** How long rows hold still after somebody pointed at them or went to one with the keyboard. */
const STILL_MS = 10_000;
const MOVE = { duration: 420, easing: "cubic-bezier(0.77, 0, 0.175, 1)" };
/** One page of the popup giving way to another. */
const TURN = { duration: 260, easing: "cubic-bezier(0.23, 1, 0.32, 1)" };
/** Up to this many, each has a light of its own in the one-line view. */
const MAX_LIGHTS = 12;

interface Sheet {
  title: string;
  about: TemplateResult;
  back?: { label: string; go: () => void };
  /** The body is a card of its own, with a light in it. */
  card?: boolean;
  body: unknown;
}

/** `Open` says what the popup shows. */
export abstract class ListCard<
  C extends { type: string; color?: string },
  Open,
> extends PulseCard<C> {
  @state() protected open: Open | null = null;
  /** The row the mouse is on; its mark in the picture above the rows stands out. */
  @state() protected at: string | null = null;
  private pointed = 0;
  /** Where rows were, when they are about to move. */
  private places: Map<Element, DOMRect> | null = null;
  /** The row with the focus, which would lose it by moving. */
  private focused: HTMLElement | null = null;

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.closed();
    this.at = null;
  }

  protected get still(): boolean {
    return Date.now() - this.pointed < STILL_MS;
  }

  /** To be called before an update that changes the order. */
  protected rowsMove(): void {
    const rows = [...this.renderRoot.querySelectorAll<HTMLElement>(".item, .group")];
    const active = (this.renderRoot as ShadowRoot).activeElement;
    this.focused = rows.find((r) => r === active) ?? null;
    if (!prefersReducedMotion())
      this.places = new Map(rows.map((r) => [r, r.getBoundingClientRect()]));
  }

  protected override updated(_: PropertyValues): void {
    this.focused?.focus({ preventScroll: true });
    this.focused = null;
    for (const [row, from] of this.places ?? []) {
      if (!row.isConnected) continue;
      const to = row.getBoundingClientRect();
      const [x, y] = [from.left - to.left, from.top - to.top];
      if (x || y)
        row.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: "none" }], MOVE);
    }
    this.places = null;
  }

  /** Around the rows: they hold still for somebody who is about to tap one. */
  protected items(rows: unknown) {
    return html`<div
      class="items"
      @pointermove=${() => (this.pointed = Date.now())}
      @pointerover=${(e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        this.at = (e.target as Element).closest<HTMLElement>(".item")?.dataset.id ?? null;
      }}
      @pointerleave=${() => {
        this.pointed = 0;
        this.at = null;
      }}
      @keydown=${() => (this.pointed = Date.now())}
    >
      ${rows}
    </div>`;
  }

  /** The card's name, what there is to say about all of it, and its state. */
  protected top(title: string, about: string, state: unknown, line: boolean) {
    const inside = html`<span class="names">
        <span class="heading" role="heading" aria-level="2">${title}</span>
        <span class="quiet clip" title=${about}>${about}</span>
      </span>
      ${state}`;
    return line
      ? html`<button
          class="top"
          aria-haspopup="dialog"
          @click=${(e: Event) => void this.show("list" as Open, e)}
        >
          ${inside}<span class="chevron">${CHEVRON}</span>
        </button>`
      : html`<div class="top">${inside}</div>`;
  }

  /** For the one-line view: a light for each, while they are few enough to count. */
  protected lights(rows: { level: string }[], text: string): TemplateResult | null {
    if (rows.length > MAX_LIGHTS) return null;
    return html`<span class="lights" role="img" aria-label=${text}
      >${rows.map((r) => html`<i class="lamp" data-level=${r.level}></i>`)}</span
    >`;
  }

  /** The way to the whole list, under the first few rows. */
  protected all(text: string) {
    return html`<button
      class="all"
      aria-haspopup="dialog"
      @click=${(e: Event) => void this.show("list" as Open, e)}
    >
      ${text}<span class="chevron">${CHEVRON}</span>
    </button>`;
  }

  /** `e` is the tap it came from; in a popup that is open already, `back` turns to the page before. */
  protected async show(page: Open, e?: Event, back = false): Promise<void> {
    const from = (e?.currentTarget as HTMLElement | undefined)?.getBoundingClientRect() ?? null;
    const before = this.renderRoot.querySelector("dialog");
    const height = before?.open ? before.offsetHeight : 0;
    this.open = page;
    await this.updateComplete;
    const dialog = this.renderRoot.querySelector("dialog");
    if (!dialog) return;
    if (!dialog.open) open(dialog, from);
    else if (height && !prefersReducedMotion()) {
      const side = (back ? -1 : 1) * (getComputedStyle(this).direction === "rtl" ? -1 : 1) * 24;
      for (const part of dialog.querySelectorAll(".title .names, .lists"))
        part.animate(
          [{ opacity: 0, transform: `translateX(${side}px)` }, { transform: "none" }],
          TURN,
        );
      dialog.animate([{ height: `${height}px` }, { height: `${dialog.offsetHeight}px` }], TURN);
    }
  }

  protected hide(): void {
    void shut(this.renderRoot.querySelector("dialog"));
  }

  protected closed(): void {
    this.open = null;
  }

  protected sheet({ title, about, back, card, body }: Sheet) {
    return html`<dialog
      aria-labelledby="title"
      @close=${this.closed}
      @cancel=${(e: Event) => {
        e.preventDefault();
        this.hide();
      }}
      @click=${(e: Event) => e.target === e.currentTarget && this.hide()}
    >
      <div class="sheet">
        <div class="title ${back ? "back" : ""}">
          ${
            back
              ? html`<button class="close" aria-label=${back.label} @click=${back.go}>
                  ${BACK}
                </button>`
              : nothing
          }
          <div class="names">
            <h2 id="title" class="clip">${title}</h2>
            ${about}
          </div>
          <button class="close" aria-label="Close" autofocus @click=${this.hide}>${CLOSE}</button>
        </div>
        <div class="lists ${card ? "whole-card" : ""}">${body}</div>
      </div>
    </dialog>`;
  }
}

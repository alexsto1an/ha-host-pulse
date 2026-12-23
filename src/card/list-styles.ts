import { css } from "lit";

export const listStyles = css`
  .top {
    box-sizing: border-box;
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 16px;
    width: 100%;
    padding: 17px var(--pad) 8px;
  }
  button.top {
    align-items: center;
    min-height: 68px;
    padding-block: 12px;
    transition: background-color 160ms ease;
  }
  button.top,
  .item,
  .all {
    margin: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .names {
    flex: 1;
    display: block;
    min-width: 0;
  }
  .names > * {
    display: block;
  }
  /* English words keep their order, also right to left */
  .names > * {
    unicode-bidi: plaintext;
  }
  dd {
    direction: ltr;
  }
  :host(:dir(rtl)) .names > * {
    text-align: right;
  }
  :host(:dir(rtl)) dd {
    text-align: left;
  }
  .heading {
    font-size: 17px;
    line-height: 24px;
    font-weight: 500;
    letter-spacing: -0.01em;
  }
  /* one for each, in the one-line view */
  .lights {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 10px;
    max-width: 130px;
  }

  .list {
    container-type: inline-size;
    padding-bottom: 8px;
  }
  .labels,
  .item {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    padding: 0 var(--pad);
  }
  .item .lamp {
    margin-inline-end: 2px;
  }
  .labels {
    font-size: 11px;
    line-height: 16px;
  }
  .item {
    position: relative;
    isolation: isolate;
    height: 56px;
    transition: background-color 160ms ease;
  }
  /* trouble lights up its end of the row */
  .item::before {
    content: "";
    position: absolute;
    inset-block: 0;
    inset-inline-start: 0;
    width: min(60%, 240px);
    z-index: -1;
    background: radial-gradient(
      ellipse 90% 50% at calc(var(--pad) + 4px) 50%,
      color-mix(in srgb, var(--tone, transparent) 22%, transparent),
      color-mix(in srgb, var(--tone, transparent) 13%, transparent) 25%,
      color-mix(in srgb, var(--tone, transparent) 6%, transparent) 50%,
      color-mix(in srgb, var(--tone, transparent) 2%, transparent) 75%,
      transparent
    );
    opacity: 0;
    transition: opacity 600ms ease;
    pointer-events: none;
  }
  .item:is([data-level="warning"], [data-level="critical"])::before {
    opacity: 1;
  }
  :host(:dir(rtl)) .item::before {
    transform: scaleX(-1);
  }
  .item:active,
  .all:active,
  button.top:active {
    background: var(--hp-press);
  }
  @media (hover: hover) and (pointer: fine) {
    .item:hover:not(:active),
    .all:hover:not(:active),
    button.top:hover:not(:active) {
      background: var(--hp-hover);
    }
  }
  .item .name {
    font-weight: 500;
  }
  .lamp[data-level="waiting"],
  .item[data-level="waiting"] .lamp {
    background: var(--hp-second);
    box-shadow: none;
    opacity: 0.6;
  }
  /* a ring: it is off, and that is fine */
  .lamp[data-level="off"],
  .item[data-level="off"] .lamp {
    background: none;
    box-shadow: inset 0 0 0 1.5px var(--hp-ink-2);
  }
  .item:is([data-level="off"], [data-level="waiting"]) .name {
    color: var(--hp-ink-2);
  }
  .line {
    flex: none;
    width: 64px;
  }
  .item hp-flow {
    height: 28px;
  }
  /* a number, and beside it how full that is */
  .cell {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 6px;
    width: 42px;
  }
  .cell .column {
    width: 4px;
    height: 26px;
    border-radius: 2px;
  }
  .amount {
    display: block;
    direction: ltr;
    white-space: nowrap;
  }
  .amount small {
    margin-left: 1px;
    color: var(--hp-ink-2);
    font-size: 11px;
  }
  .amount small.word {
    margin-left: 3px;
  }
  .amount.none {
    color: var(--hp-ink-2);
  }
  .message {
    padding: 2px var(--pad) 20px;
    color: var(--hp-ink-2);
    max-width: 46ch;
  }

  .group {
    margin: 0;
    padding: 12px var(--pad) 4px;
    font-size: 13px;
    line-height: 18px;
    font-weight: 500;
  }
  .all {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    min-height: 44px;
    margin: -2px 0 6px;
    padding: 0 var(--pad);
    font-size: 13px;
    font-weight: 500;
    transition: background-color 160ms ease;
  }

  section {
    padding: 4px var(--pad) 16px;
  }
  dl {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: baseline;
    gap: 10px 24px;
    margin: 0;
    font-variant-numeric: tabular-nums;
  }
  dt {
    font-size: 13px;
    line-height: 20px;
  }
  dd {
    margin: 0;
    overflow-wrap: anywhere;
    text-align: end;
  }

  .title .told {
    display: flex;
    align-items: center;
    gap: 9px;
    padding-inline-start: 3px;
  }
  .title .told::before {
    content: "";
    flex: none;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--tone, var(--hp-ink-2));
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--tone, transparent) 24%, transparent);
  }
  .title.back {
    gap: 2px;
    padding-inline-start: 10px;
  }
  :host(:dir(rtl)) .title.back > :first-child svg {
    transform: scaleX(-1);
  }

  @container (max-width: 379px) {
    .line {
      display: none;
    }
  }
  @container (max-width: 439px) {
    [data-many] .line {
      display: none;
    }
  }
  @container (max-width: 319px) {
    .top {
      gap: 10px;
    }
    /* a long state takes a line of its own below the name */
    div.top {
      flex-wrap: wrap;
      row-gap: 6px;
    }
    div.top .names {
      flex: 1 1 auto;
    }
    .labels,
    .item {
      gap: 10px;
    }
    .cell {
      width: 38px;
      gap: 4px;
    }
    .extra {
      display: none;
    }
  }
  @container (min-width: 520px) {
    .labels,
    .item {
      gap: 20px;
    }
    .line {
      width: 148px;
    }
    .cell {
      width: 50px;
    }
  }
  @media (forced-colors: active) {
    .lamp[data-level="off"],
    .item[data-level="off"] .lamp {
      border: 1px solid CanvasText;
    }
    /* the glow and the halo don't show: trouble is square, the rest is round */
    .lamp:is([data-level="warning"], [data-level="critical"]),
    .item:is([data-level="warning"], [data-level="critical"]) .lamp {
      border-radius: 0;
    }
  }
`;

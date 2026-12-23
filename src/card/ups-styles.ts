import { css } from "lit";

export const upsStyles = css`
  /* a long state takes a line of its own below the name */
  header {
    flex-wrap: wrap;
    row-gap: 8px;
  }
  header > :first-child {
    flex: 1 1 0;
    min-width: 45%;
  }
  header .clip {
    display: block;
  }
  header .state {
    flex: 0 1 auto;
    align-items: flex-start;
    min-width: 0;
    max-width: 100%;
    white-space: normal;
  }
  header .state::before {
    margin-top: 7px;
  }

  .lead {
    position: relative;
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: 4px 24px;
    margin-top: 16px;
    padding: 0 var(--pad);
  }
  .lead .name {
    font-size: 13px;
    line-height: 18px;
  }
  .big,
  .time {
    direction: ltr;
    width: fit-content;
    font-weight: 500;
    white-space: nowrap;
  }
  .big {
    margin-inline-start: -2px;
    font-size: 60px;
    line-height: 64px;
    letter-spacing: -0.045em;
  }
  .big hp-number[one] {
    margin-inline-start: -0.06em;
  }
  .big small {
    margin-left: 5px;
    color: var(--hp-ink-2);
    font-size: 24px;
    font-weight: 400;
    letter-spacing: 0;
  }
  .lasts {
    display: grid;
    justify-items: end;
    padding-bottom: 9px;
  }
  .lasts .quiet {
    unicode-bidi: plaintext;
  }
  dd {
    direction: ltr;
  }
  :host(:dir(rtl)) dd {
    text-align: left;
  }
  .lead > .lasts:first-child {
    justify-items: start;
  }
  .time {
    font-size: 21px;
    line-height: 28px;
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums;
  }
  .time small {
    margin-left: 4px;
    color: var(--hp-ink-2);
    font-size: 14px;
    font-weight: 400;
    letter-spacing: 0;
  }

  /* from the socket through the battery to the machines, as the power goes */
  .path {
    --disc: 44px;
    --wide: 66px;
    --high: 28px;
    --in: 2.5px;
    --live: var(--fill, var(--hp-accent));
    display: grid;
    grid-template-columns: auto minmax(8px, 1fr) auto minmax(8px, 1fr) auto;
    align-items: center;
    row-gap: 10px;
    margin-top: 14px;
    padding: 0 var(--pad);
    direction: ltr;
  }
  .disc {
    display: grid;
    place-items: center;
    width: var(--disc);
    height: var(--disc);
    border-radius: 50%;
    background: color-mix(in srgb, var(--live) 16%, transparent);
    transition:
      background-color var(--hp-dur-state) var(--hp-ease-state),
      opacity 400ms ease;
  }
  .disc svg {
    width: 46%;
    height: 46%;
    fill: none;
    stroke: var(--hp-ink);
    stroke-width: 1.3;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .vessel {
    position: relative;
    margin-right: 5px;
  }
  /* what is in it shines on the card, from as far as it reaches */
  .vessel::before {
    content: "";
    position: absolute;
    z-index: -1;
    left: calc(var(--v) * 100%);
    top: 50%;
    width: 240px;
    height: 200px;
    margin: -100px -120px;
    background: radial-gradient(
      closest-side,
      color-mix(in srgb, var(--live) 26%, transparent),
      color-mix(in srgb, var(--live) 17%, transparent) 25%,
      color-mix(in srgb, var(--live) 8%, transparent) 50%,
      color-mix(in srgb, var(--live) 2%, transparent) 75%,
      transparent
    );
    transition: opacity 700ms ease;
    pointer-events: none;
  }
  .vessel .battery {
    --w: var(--wide);
    --h: var(--high);
    --line: 1.5px;
    padding: var(--in);
  }
  .vessel .battery > span {
    border-radius: calc(var(--h) * 0.3 - var(--line) - var(--in));
  }
  .vessel .battery i {
    --light: calc(var(--v) * var(--w) * 0.5);
    --bright: 0.4;
    border-radius: calc(var(--h) * 0.12);
  }
  .vessel[data-unknown]::before,
  .vessel[data-unknown] .battery i {
    display: none;
  }
  .wire {
    position: relative;
    height: 3px;
    overflow: hidden;
    background: color-mix(in srgb, var(--live) 30%, transparent);
    transition: background-color var(--hp-dur-state) var(--hp-ease-state);
  }
  .wire::after {
    content: "";
    position: absolute;
    inset: 0;
    background: linear-gradient(
      to right,
      transparent calc(100% - 34px),
      var(--live) calc(100% - 8px),
      color-mix(in oklab, var(--live) 45%, white)
    );
    animation: run var(--pace) linear infinite;
  }
  .wire.out::after {
    animation-delay: calc(var(--pace) * -0.45);
  }
  @keyframes run {
    from {
      transform: translateX(-100%);
    }
    to {
      transform: translateX(36px);
    }
  }
  /* nothing comes in: the wire is dark, and broken */
  [data-from="battery"] .wire.in,
  [data-from="none"] .wire {
    background: linear-gradient(to right, var(--hp-second) 50%, transparent 0) 0 0 / 7px 100%;
    opacity: 0.5;
  }
  [data-from="battery"] .wire.in::after,
  [data-from="none"] .wire::after {
    content: none;
  }
  [data-from="battery"] .disc:first-child,
  [data-from="none"] .disc {
    background: var(--hp-rail);
  }
  [data-from="battery"] .disc:first-child svg,
  [data-from="none"] .disc svg {
    stroke: var(--hp-ink-2);
  }
  .path .amount {
    display: grid;
    min-width: 0;
    font-size: 15px;
    line-height: 20px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .path .amount .quiet {
    font-weight: 400;
  }
  .path > :nth-child(6) {
    grid-column: 1 / 3;
  }
  /* wider than the battery, and centred below it without pushing the wires away */
  .path > :nth-child(7) {
    grid-column: 3;
    justify-self: center;
    justify-content: center;
    justify-items: center;
    width: 0;
    margin-right: 5px;
  }
  .path > :nth-child(8) {
    grid-column: 4 / 6;
    justify-self: end;
    text-align: right;
  }
  .amount small {
    margin-left: 1px;
    color: var(--hp-ink-2);
    font-size: 12px;
    font-weight: 400;
  }
  .amount small.word {
    margin-left: 3px;
  }

  .alarm {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    margin: 16px var(--pad) 0;
    padding: 9px 12px;
    border-radius: 12px;
    background: color-mix(in srgb, var(--fill) 14%, transparent);
    font-size: 13px;
    line-height: 18px;
    overflow-wrap: anywhere;
  }
  .alarm .alert {
    margin-top: 2px;
  }

  dl {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: baseline;
    gap: 7px 20px;
    margin: 0;
    padding: 18px var(--pad) 0;
    font-size: 13px;
    line-height: 18px;
    font-variant-numeric: tabular-nums;
  }
  dt {
    font-size: 13px;
    line-height: 18px;
  }
  dd {
    margin: 0;
    text-align: end;
    overflow-wrap: anywhere;
  }
  ha-card::after {
    content: "";
    display: block;
    height: 20px;
  }
  .message {
    padding: 10px var(--pad) 0;
    color: var(--hp-ink-2);
    max-width: 46ch;
  }
  .away :is(.lead, .path) {
    color: var(--hp-ink-2);
  }
  .away .vessel {
    opacity: 0.5;
  }
  .away .vessel::before {
    opacity: 0;
  }

  @container (max-width: 359px) {
    .path {
      --disc: 40px;
      --wide: 50px;
      --high: 23px;
    }
  }
  @container (max-width: 279px) {
    .path {
      --disc: 34px;
      --wide: 34px;
      --high: 18px;
      --in: 2px;
    }
    .big {
      font-size: 48px;
      line-height: 52px;
    }
    .lasts {
      justify-items: start;
      padding-bottom: 4px;
    }
    .path .amount {
      font-size: 14px;
    }
  }
  /* no room for three beside each other: the battery's own goes below */
  @container (max-width: 239px) {
    .path > :nth-child(7) {
      grid-area: 3 / 1 / 4 / -1;
      justify-self: start;
      justify-items: start;
      width: auto;
      margin: 0;
    }
    .path > :nth-child(7):empty {
      display: none;
    }
  }
  @container (max-width: 199px) {
    .path {
      --disc: 28px;
      --wide: 23px;
      --high: 13px;
      --in: 1.5px;
    }
  }
  @media (forced-colors: active) {
    .wire,
    .wire::after {
      background: Highlight;
    }
    [data-from="battery"] .wire.in,
    [data-from="none"] .wire {
      background: GrayText;
    }
    .disc {
      border: 1px solid CanvasText;
    }
    .disc svg {
      stroke: CanvasText;
    }
  }
`;

import { css } from "lit";

/** What every card shares. */
export const base = css`
  :host {
    display: block;
    --hp-ink: var(--primary-text-color, #212121);
    --hp-ink-2: var(--secondary-text-color, #727272);
    --hp-accent: var(--primary-color, #009ac7);
    --hp-warning: var(--warning-color, #ffa600);
    --hp-critical: var(--error-color, #db4437);
    --hp-good: var(--success-color, #43a047);
    --hp-second: color-mix(in srgb, var(--hp-ink) 46%, transparent);
    --hp-rail: color-mix(in srgb, var(--hp-ink) 10%, transparent);
    --hp-hover: color-mix(in srgb, var(--hp-ink) 6%, transparent);
    --hp-press: color-mix(in srgb, var(--hp-ink) 11%, transparent);
    --hp-out: cubic-bezier(0.23, 1, 0.32, 1);
  }
  ha-card {
    container-type: inline-size;
    display: block;
    position: relative;
    isolation: isolate;
    overflow: hidden;
    color: var(--hp-ink);
    font-size: 14px;
    line-height: 20px;
  }
  ha-card > * {
    --pad: 20px;
  }
  dialog {
    --pad: 24px;
  }
  @container (max-width: 339px) {
    ha-card > * {
      --pad: 16px;
    }
  }

  header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 16px;
    padding: 17px var(--pad) 0;
  }
  h2 {
    margin: 0;
    font-size: 17px;
    line-height: 24px;
    font-weight: 500;
    letter-spacing: -0.01em;
    overflow-wrap: anywhere;
  }
  .quiet {
    color: var(--hp-ink-2);
    font-size: 12px;
    line-height: 16px;
  }

  /* quiet while all is well; a lit label when it isn't */
  .state {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    gap: 9px;
    flex: none;
    min-height: 26px;
    padding: 3px 0;
    border-radius: 13px;
    color: var(--hp-ink-2);
    font-size: 13px;
    line-height: 20px;
    white-space: nowrap;
    transition:
      background-color var(--hp-dur-state) var(--hp-ease-state),
      opacity 200ms ease;
  }
  .state:is([data-level="warning"], [data-level="critical"]) {
    margin-inline-end: -4px;
    padding-inline: 12px;
    background: color-mix(in srgb, var(--tone) 15%, transparent);
    color: var(--hp-ink);
    font-weight: 500;
  }
  .state::before,
  .lamp {
    content: "";
    flex: none;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--tone, var(--hp-ink-2));
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--tone, transparent) 24%, transparent);
    transition:
      background-color var(--hp-dur-state) var(--hp-ease-state),
      box-shadow var(--hp-dur-state) var(--hp-ease-state);
  }
  [data-level="ok"],
  [data-level="careful"] {
    --tone: var(--hp-good);
  }
  [data-level="warning"] {
    --tone: var(--hp-warning);
  }
  [data-level="critical"] {
    --tone: var(--hp-critical);
  }
  [data-fill="warning"] {
    --fill: var(--hp-warning);
  }
  [data-fill="critical"] {
    --fill: var(--hp-critical);
  }

  .clip {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* what is measured: a track in its own colour, and a bright tip */
  .bar,
  .column {
    display: block;
    position: relative;
    overflow: hidden;
    background: color-mix(in srgb, var(--fill, var(--hp-accent)) 20%, transparent);
    transition: background-color var(--hp-dur-state) var(--hp-ease-state);
  }
  .bar i,
  .column i {
    display: block;
    position: relative;
    height: 100%;
    border-radius: inherit;
    background: var(--fill, var(--hp-accent));
    transition:
      transform var(--hp-dur-level) var(--hp-ease-level),
      background-color var(--hp-dur-state) var(--hp-ease-state);
  }
  /* the light at its end lies on top, so that the colour below can change by itself */
  .bar i::after,
  .column i::after,
  .battery i::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: linear-gradient(
      var(--to, to left),
      rgb(255 255 255 / var(--bright, 0.5)),
      transparent var(--light, 22px)
    );
  }
  .bar {
    height: 6px;
    border-radius: 3px;
  }
  .bar i {
    transform: translateX(calc(max(var(--v) * 100%, 6px) - 100%));
    animation: along 900ms var(--hp-out) backwards;
  }
  /* right to left, bars fill from the right too */
  :host(:dir(rtl)) .bar i {
    --to: to right;
    transform: translateX(calc(100% - max(var(--v) * 100%, 6px)));
    animation-name: along-rtl;
  }
  .column {
    flex: none;
    width: 5px;
    height: 28px;
    border-radius: 2.5px;
  }
  .column i {
    --to: to bottom;
    transform: translateY(calc(100% - max(var(--v) * 100%, 5px)));
    animation: up 900ms var(--hp-out) backwards;
  }
  @keyframes along {
    from {
      transform: translateX(-100%);
    }
  }
  @keyframes along-rtl {
    from {
      transform: translateX(100%);
    }
  }
  @keyframes up {
    from {
      transform: translateY(100%);
    }
  }

  .battery {
    --w: 30px;
    --h: 15px;
    --line: 1.25px;
    box-sizing: border-box;
    flex: none;
    display: block;
    position: relative;
    width: var(--w);
    height: var(--h);
    padding: 1.75px;
    border: var(--line) solid color-mix(in srgb, var(--hp-ink) 38%, transparent);
    border-radius: calc(var(--h) * 0.3);
    direction: ltr;
  }
  .battery::after {
    content: "";
    position: absolute;
    left: calc(100% + var(--line) + 1px);
    top: 50%;
    width: calc(var(--h) * 0.12);
    height: 36%;
    border-radius: 0 9px 9px 0;
    background: color-mix(in srgb, var(--hp-ink) 38%, transparent);
    transform: translateY(-50%);
  }
  .battery > span {
    display: block;
    height: 100%;
    overflow: hidden;
    border-radius: calc(var(--h) * 0.3 - 2.5px);
  }
  .battery i {
    display: block;
    position: relative;
    height: 100%;
    border-radius: inherit;
    background: var(--fill, var(--hp-accent));
    transform: translateX(calc(max(var(--v) * 100%, 3px) - 100%));
    animation: along 900ms var(--hp-out) backwards;
    transition:
      transform var(--hp-dur-level) var(--hp-ease-level),
      background-color var(--hp-dur-state) var(--hp-ease-state);
  }

  /* the level's colour with a mark cut out of it, so it isn't told by colour alone */
  .alert {
    flex: none;
    width: 14px;
    height: 14px;
    fill: var(--fill);
    stroke: var(--fill);
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .alert .bang {
    fill: none;
    stroke: var(--ha-card-background, var(--card-background-color, #fff));
    stroke-width: 2;
  }
  .chevron,
  .chevron svg {
    display: block;
    flex: none;
    width: 14px;
    height: 14px;
  }
  .chevron {
    color: var(--hp-ink-2);
    transition: transform 200ms var(--hp-out);
  }
  .chevron svg {
    fill: none;
    stroke: currentColor;
    stroke-width: 1.75;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  :host(:dir(rtl)) .chevron svg {
    transform: scaleX(-1);
  }

  dialog {
    box-sizing: border-box;
    width: min(560px, calc(100vw - 32px));
    max-width: none;
    max-height: min(720px, calc(100dvh - 64px));
    margin: auto;
    padding: 0;
    border: 0;
    border-radius: var(--ha-dialog-border-radius, 24px);
    overflow: hidden;
    background: var(
      --ha-dialog-surface-background,
      var(--ha-card-background, var(--card-background-color, #fff))
    );
    color: var(--hp-ink);
    font-size: 14px;
    line-height: 20px;
    box-shadow:
      0 2px 6px rgb(0 0 0 / 0.12),
      0 24px 64px rgb(0 0 0 / 0.32);
    transform-origin: center;
  }
  dialog[open] {
    display: flex;
    animation: arrive 280ms var(--hp-out);
  }
  dialog::backdrop {
    background: var(--mdc-dialog-scrim-color, rgb(0 0 0 / 0.5));
    animation: dim 220ms ease-out;
  }
  @keyframes arrive {
    from {
      opacity: 0;
      transform: var(--from, scale(0.93));
    }
  }
  @keyframes dim {
    from {
      opacity: 0;
    }
  }
  .sheet {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
  }
  .title {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 16px;
    padding-block: 20px 0;
    padding-inline: var(--pad) 14px;
  }
  .title h2 {
    font-size: 20px;
    line-height: 26px;
    letter-spacing: -0.015em;
  }
  .title .quiet {
    font-size: 13px;
    line-height: 18px;
  }
  .close {
    flex: none;
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    margin-block: -6px 0;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: none;
    color: var(--hp-ink-2);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .close svg {
    box-sizing: border-box;
    width: 30px;
    height: 30px;
    padding: 8px;
    border-radius: 50%;
    background: var(--hp-rail);
    fill: none;
    stroke: currentColor;
    stroke-width: 1.9;
    stroke-linecap: round;
    transition:
      transform 160ms var(--hp-out),
      background-color 160ms ease;
  }
  .close:focus-visible {
    outline: 2px solid var(--hp-accent);
    outline-offset: -4px;
  }
  .close:active svg {
    transform: scale(0.92);
  }
  /* what scrolls fades out below the title */
  .lists {
    --fade: 16px;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding-block: 14px 12px;
    -webkit-mask-image: linear-gradient(transparent, #000 var(--fade));
    mask-image: linear-gradient(transparent, #000 var(--fade));
  }
  .lists.whole-card {
    --fade: 44px;
  }
  /* on a phone it comes up from the bottom, as Home Assistant's own do */
  @media (max-width: 450px) {
    dialog {
      --from: translateY(48px);
      width: 100vw;
      max-height: calc(100dvh - 48px);
      margin: auto 0 0;
      border-radius: var(--ha-dialog-border-radius, 24px) var(--ha-dialog-border-radius, 24px) 0 0;
    }
  }
  button:focus-visible {
    outline: 2px solid var(--hp-accent);
    outline-offset: -2px;
  }
  @media (hover: hover) and (pointer: fine) {
    .close:hover svg {
      background: var(--hp-press);
      color: var(--hp-ink);
    }
    button:hover > .chevron,
    button:hover > .head > .chevron,
    a:hover > .chevron {
      transform: translateX(2px);
    }
    :host(:dir(rtl)) button:hover > .chevron,
    :host(:dir(rtl)) button:hover > .head > .chevron,
    :host(:dir(rtl)) a:hover > .chevron {
      transform: translateX(-2px);
    }
  }
  /* the system's own colours, where it asks for them: a background would not show */
  @media (forced-colors: active) {
    .bar,
    .column {
      outline: 1px solid CanvasText;
    }
    .bar i,
    .column i,
    .battery i {
      background: Highlight;
    }
    .bar i::after,
    .column i::after,
    .battery i::after {
      content: none;
    }
    .state::before,
    .lamp {
      background: CanvasText;
    }
  }
  :host([reduced]) *,
  :host([reduced]) *::before,
  :host([reduced]) *::after,
  :host([reduced]) dialog::backdrop {
    transition: none !important;
    animation: none !important;
  }
`;

export const styles = css`
  /* inside another card's popup */
  :host([plain]) ha-card {
    border: 0;
    border-radius: 0;
    box-shadow: none;
    background: none;
    backdrop-filter: none;
    overflow: visible;
  }
  :host([plain]) .body {
    --pad: 24px;
    padding-top: 0;
  }

  .body {
    padding-bottom: 6px;
  }
  /* above the light the graph throws */
  header,
  .part > :not(.load) {
    position: relative;
    z-index: 1;
  }
  .part {
    margin-top: 22px;
  }
  .side:first-child > .part:first-child {
    margin-top: 0;
    padding-top: 18px;
  }
  header + .side > .part.graph:first-child {
    margin-top: 16px;
  }
  .side:last-child > .part:last-child:not(.more) {
    padding-bottom: 14px;
  }
  .part + header {
    margin-top: 14px;
  }
  header:last-child {
    padding-bottom: 12px;
  }

  /* English words keep their order, also right to left */
  header .quiet,
  .fit > span,
  .disk > .quiet,
  .whole .quiet > span,
  .axis {
    unicode-bidi: plaintext;
  }
  :host(:dir(rtl)) header .quiet {
    text-align: right;
  }
  /* a disk's full name can be long: then the state takes a line of its own below the name */
  header {
    flex-wrap: wrap;
    row-gap: 8px;
  }
  header > :first-child {
    flex: 1 1 0;
    min-width: 40%;
  }
  header .state {
    flex: 0 1 auto;
    align-items: flex-start;
    min-width: 0;
    max-width: 100%;
    white-space: normal;
    overflow-wrap: anywhere;
  }
  header .state::before {
    margin-top: 7px;
  }
  .said {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  button.part,
  button.stat {
    box-sizing: border-box;
    width: 100%;
    border: 0 solid;
    border-radius: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  button.part {
    margin-bottom: 0;
    margin-inline: 0;
  }
  button.part[aria-disabled="true"] {
    background: none;
    cursor: default;
  }
  .head {
    display: flex;
    align-items: center;
    gap: 3px;
    min-width: 0;
    font-size: 13px;
    line-height: 18px;
    font-weight: 500;
  }

  /* the number the card leads with, and its last two minutes */
  .lead {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 24px;
    padding: 0 var(--pad);
  }
  .lead .name {
    display: flex;
    align-items: center;
    gap: 5px;
    font-size: 13px;
    line-height: 18px;
  }
  .aside {
    padding-bottom: 9px;
    min-width: 0;
  }
  /* the big number travels instead: it is left out */
  .lead .quiet,
  .lead .cores,
  .graph .load {
    animation: settle 320ms var(--hp-out);
  }
  @keyframes settle {
    from {
      opacity: 0;
    }
  }
  /* a number and its unit stay in this order, also right to left */
  .big,
  .stat .value {
    direction: ltr;
    width: fit-content;
  }
  .big {
    margin-inline-start: -2px;
    font-size: 60px;
    line-height: 64px;
    font-weight: 500;
    letter-spacing: -0.045em;
    white-space: nowrap;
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
  .cores {
    display: flex;
    align-items: flex-end;
    justify-content: flex-end;
    gap: 4px;
    flex: 0 1 auto;
    min-width: 0;
    margin-bottom: 11px;
  }
  .cores .column {
    width: 6px;
    height: 44px;
    border-radius: 3px;
  }
  .cores .column:nth-child(2n) i {
    animation-delay: 40ms;
  }
  .cores .column:nth-child(3n) i {
    animation-delay: 80ms;
  }
  .cores[data-many] {
    gap: 3px;
  }
  .cores[data-many] .column {
    width: 4px;
    border-radius: 2px;
  }
  .count {
    display: none;
  }
  .load {
    position: relative;
    z-index: 0;
    height: 126px;
  }
  /* the line stops above the words under it */
  .load hp-flow {
    position: absolute;
    inset: 0 0 18px;
  }
  .axis {
    position: absolute;
    left: var(--pad);
    color: var(--hp-ink-2);
    font-size: 11px;
    line-height: 14px;
    pointer-events: none;
    transition: opacity 160ms ease;
  }
  .when {
    bottom: 2px;
  }
  .now {
    bottom: 2px;
    left: auto;
    right: var(--pad);
  }
  .high {
    top: 6px;
  }
  .low {
    bottom: 21px;
  }
  .collecting {
    top: 50%;
    transform: translateY(-50%);
  }

  /* the other numbers, each in its dial */
  .stats {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px 0;
    padding: 0 calc(var(--pad) - 8px);
  }
  .stats[data-count="1"] {
    grid-template-columns: 1fr;
  }
  .stats[data-count="2"] {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .stats[data-count="4"] {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
  .stat {
    position: relative;
    display: grid;
    align-content: start;
    gap: 9px;
    min-width: 0;
    margin: 0;
    padding: 8px;
  }
  button.stat {
    border-radius: 14px;
    transition:
      transform 180ms var(--hp-out),
      background-color 160ms ease,
      opacity 200ms ease;
  }
  button.stat:active {
    transform: scale(0.97);
  }
  /* few of them: the words stand beside the dial */
  .stats:is([data-count="1"], [data-count="2"]) .stat {
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
    align-content: center;
    gap: 12px;
  }
  .gauge {
    --d: 64px;
    position: relative;
    display: grid;
    place-items: center;
    width: var(--d);
    height: var(--d);
    direction: ltr;
  }
  .dial {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    fill: none;
    stroke-width: 5;
    stroke-linecap: round;
    overflow: visible;
  }
  /* from lower left to lower right, with an opening of 80 degrees below */
  .dial > :is(circle, path) {
    transform-origin: 32px 32px;
    transform: rotate(130deg);
  }
  .dial .track {
    stroke: color-mix(in srgb, var(--fill, var(--hp-accent)) 20%, transparent);
    stroke-dasharray: 280 360;
    transition: stroke var(--hp-dur-state) var(--hp-ease-state);
  }
  .dial .arc {
    stroke: var(--fill, var(--hp-accent));
    stroke-dasharray: 280 360;
    stroke-dashoffset: calc((1 - max(var(--v), 0.004)) * 280);
    animation: sweep 1000ms var(--hp-out) backwards;
    transition:
      stroke-dashoffset var(--hp-dur-level) var(--hp-ease-level),
      stroke var(--hp-dur-state) var(--hp-ease-state);
  }
  .dial .tip {
    /* shorter than itself, it would reach out of the dial */
    opacity: clamp(0, var(--v) * 9 - 1, 1);
    transform: rotate(calc(130deg + max(var(--v), 0.004) * 280deg));
    animation: turn 1000ms var(--hp-out) backwards;
    transition: transform var(--hp-dur-level) var(--hp-ease-level);
  }
  .dial .dim {
    stop-color: #fff;
    stop-opacity: 0;
  }
  .dial .lit {
    stop-color: #fff;
    stop-opacity: 0.55;
  }
  @keyframes sweep {
    from {
      stroke-dashoffset: 279;
    }
  }
  @keyframes turn {
    from {
      opacity: 0;
      transform: rotate(130deg);
    }
  }
  .stat:nth-child(2) :is(.arc, .tip) {
    animation-delay: 50ms;
  }
  .stat:nth-child(3) :is(.arc, .tip) {
    animation-delay: 100ms;
  }
  .stat:nth-child(4) :is(.arc, .tip) {
    animation-delay: 150ms;
  }
  .value {
    position: relative;
    font-size: 21px;
    line-height: 26px;
    font-weight: 500;
    letter-spacing: -0.03em;
    white-space: nowrap;
  }
  .value[data-long] {
    font-size: 17px;
  }
  .gauge .unit {
    position: absolute;
    inset: auto 0 -1px;
    color: var(--hp-ink-2);
    font-size: 11px;
    line-height: 14px;
    text-align: center;
  }
  .words {
    display: block;
    min-width: 0;
  }
  .words > span {
    display: block;
  }
  .words > .name {
    color: var(--hp-ink);
    font-size: 13px;
    line-height: 18px;
  }
  .fit,
  .words > .fit {
    display: flex;
    align-items: center;
    gap: 4px;
    min-width: 0;
  }
  .fit > span {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .fit .short,
  .fit[short] .long {
    display: none;
  }
  .fit[short] .short {
    display: block;
  }
  .glyph {
    position: absolute;
    top: 9px;
    inset-inline-end: 7px;
    display: flex;
    color: var(--hp-ink-2);
    opacity: 0.5;
    transition:
      color 160ms ease,
      opacity 160ms ease;
  }
  .glyph svg {
    width: 13px;
    height: 13px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  :host(:dir(rtl)) .glyph svg:not(.chart) {
    transform: scaleX(-1);
  }
  button.stat:focus-visible .glyph {
    color: var(--hp-accent);
    opacity: 1;
  }
  button.disks,
  button.more {
    transition:
      background-color 160ms ease,
      opacity 200ms ease;
  }
  button.part:not([aria-disabled="true"]):active,
  button.stat:active {
    background: var(--hp-press);
  }
  @media (hover: hover) and (pointer: fine) {
    button.stat:hover,
    button.part:not([aria-disabled="true"]):hover {
      background: var(--hp-hover);
    }
    .glyph {
      opacity: 0;
    }
    button.stat:hover .glyph {
      color: var(--hp-accent);
      opacity: 1;
    }
  }

  .disks {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px 24px;
    margin-top: 12px;
    padding: 10px var(--pad);
  }
  .disks + .part {
    margin-top: 12px;
  }
  .disks[data-count="1"] {
    grid-template-columns: 1fr;
  }
  .disks .head,
  .disks .extra {
    grid-column: 1 / -1;
  }
  .disks .extra {
    display: flex;
    align-items: center;
    gap: 2px;
  }
  .disk {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 0 8px;
    font-variant-numeric: tabular-nums;
  }
  .disk .bar {
    grid-column: 1 / -1;
    margin: 5px 0 6px;
  }
  .disk > .quiet {
    grid-column: 1 / -1;
  }
  .percent small {
    margin-inline-start: 1px;
    color: var(--hp-ink-2);
    font-size: 11px;
  }

  /* what goes in and out */
  .pair {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 24px;
    padding: 0 var(--pad);
  }
  .flow {
    display: grid;
    gap: 6px;
    min-width: 0;
  }
  .flow.part {
    grid-template-columns: 148px minmax(0, 1fr);
    gap: 6px 24px;
    align-items: center;
    padding: 0 var(--pad);
  }
  .flow.part .head {
    grid-column: 1 / -1;
  }
  /* where there is no room for both, the peak drops out of sight */
  .flow .head {
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 8px;
    height: 18px;
    overflow: hidden;
  }
  .peak {
    color: var(--hp-ink-2);
    font-size: 11px;
    font-weight: 400;
    white-space: nowrap;
  }
  .rates {
    display: grid;
    font-size: 13px;
    line-height: 20px;
  }
  .rates > span {
    display: flex;
    align-items: center;
    gap: 7px;
    min-width: 0;
    white-space: nowrap;
  }
  .word {
    margin-inline-end: auto;
    color: var(--hp-ink-2);
  }
  .rates .amount {
    flex: none;
    direction: ltr;
  }
  .rates hp-number {
    font-weight: 500;
  }
  .rates small {
    margin-left: 4px;
    color: var(--hp-ink-2);
    font-size: 12px;
  }
  .first {
    --key: var(--hp-accent);
  }
  .second {
    --key: var(--hp-second);
  }
  .key {
    flex: none;
    width: 4px;
    height: 11px;
    border-radius: 2px;
    background: var(--key);
  }
  .traffic {
    height: 48px;
  }

  .supply {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 0 var(--pad);
  }
  .supply .battery {
    --w: 34px;
    --h: 17px;
    margin-inline-end: 3px;
  }
  .supply .names {
    flex: 1;
    min-width: 0;
  }
  .supply .names > * {
    display: block;
  }
  .supply .told {
    display: flex;
    align-items: center;
    gap: 9px;
  }
  .supply .names > .alarm {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 3px;
    font-size: 12px;
    line-height: 16px;
  }
  .supply .alarm .clip {
    min-width: 0;
  }
  .supply .amount {
    flex: none;
    font-size: 17px;
    font-weight: 500;
    letter-spacing: -0.02em;
  }
  .supply small {
    margin-inline-start: 1px;
    color: var(--hp-ink-2);
    font-size: 12px;
    font-weight: 400;
    letter-spacing: 0;
  }

  button.more {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 44px;
    margin-top: 12px;
    padding: 0 var(--pad);
    font-size: 13px;
    font-weight: 500;
  }
  button.more[aria-disabled="true"] {
    color: var(--hp-ink-2);
    font-weight: 400;
  }
  .later {
    font-size: 12px;
  }

  /* looking back: what is known of that moment follows, the rest steps back */
  .body[data-back] {
    --hp-dur-level: 120ms;
    --hp-ease-level: ease-out;
  }
  .cores,
  .supply,
  div.stat {
    transition: opacity 200ms ease;
  }
  .body[data-back] :is(.state, .cores, .disks, .supply, .more, .now-only) {
    opacity: 0.35;
  }
  /* and the scale, where the line to that moment would cross it */
  .load[data-far] :is(.high, .low),
  .body[data-back] :is(.when, .now, .peak) {
    opacity: 0;
  }

  section {
    padding: 6px var(--pad) 18px;
  }
  h3 {
    margin: 0 0 4px;
    font-size: 13px;
    line-height: 20px;
    font-weight: 500;
  }
  .row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 64px 72px;
    gap: 12px;
    align-items: baseline;
    min-height: 30px;
    font-size: 14px;
    line-height: 30px;
    font-variant-numeric: tabular-nums;
  }
  /* how much of the busiest one's work it does */
  .row.busy {
    position: relative;
    isolation: isolate;
  }
  .row.busy::before {
    content: "";
    position: absolute;
    inset: 1px -10px;
    z-index: -1;
    background: color-mix(in srgb, var(--hp-accent) 15%, transparent);
    clip-path: inset(0 calc(100% - var(--v) * 100%) 0 0 round 8px);
    animation: grow 600ms var(--hp-out) backwards;
    transition: clip-path var(--hp-dur-level) var(--hp-ease-level);
  }
  :host(:dir(rtl)) .row.busy::before {
    transform: scaleX(-1);
  }
  @keyframes grow {
    from {
      clip-path: inset(0 100% 0 0 round 8px);
    }
  }
  .marked {
    display: flex;
    align-items: baseline;
    gap: 5px;
    min-width: 0;
  }
  .marked .alert {
    align-self: center;
  }
  .long {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .row > .long,
  .row .marked {
    padding-block: 5px;
    line-height: 20px;
  }
  .row > .quiet {
    font-size: 13px;
  }
  .page {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 44px;
    padding: 0 var(--pad);
    color: inherit;
    font-size: 13px;
    font-weight: 500;
    text-decoration: none;
  }
  .page:hover {
    background: var(--hp-hover);
  }
  .page:focus-visible {
    outline: 2px solid var(--hp-accent);
    outline-offset: -2px;
  }
  .row > :not(:first-child) {
    text-align: end;
    white-space: nowrap;
  }
  .row.off {
    color: var(--hp-ink-2);
  }
  .row.drive {
    grid-template-columns: minmax(0, 1fr) 76px 76px;
  }
  /* words in place of the numbers */
  .row.state-only {
    grid-template-columns: minmax(40%, 1fr) auto;
  }
  .row h3 {
    margin: 0;
    line-height: inherit;
  }
  .row.head {
    display: grid;
    line-height: 20px;
    padding-bottom: 2px;
    min-height: 0;
  }
  .row.head > .quiet {
    font-size: 12px;
    font-weight: 400;
  }
  .then {
    margin: 0;
    padding: 0 var(--pad) 12px;
    color: var(--hp-ink-2);
    font-size: 13px;
  }
  .whole {
    padding: 8px 0 12px;
    font-variant-numeric: tabular-nums;
  }
  .whole .bar {
    height: 8px;
    margin: 7px 0;
    border-radius: 4px;
  }
  .whole > div {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    white-space: nowrap;
  }
  .whole > div > :last-child {
    flex: none;
  }
  .row > .wide {
    padding-block: 5px;
    line-height: 20px;
    white-space: normal;
    grid-column: 2;
  }

  /* offline: the last readings stay readable, what measures is dimmed */
  .offline :is(.stats, .disks, .rates, .big) {
    color: var(--hp-ink-2);
  }
  .offline :is(hp-flow, .dial, .disk .bar, .cores, .key),
  dialog.offline .bar {
    opacity: 0.4;
  }
  hp-flow,
  .dial {
    transition: opacity 400ms ease;
  }
  .message {
    padding: 8px var(--pad) 20px;
    color: var(--hp-ink-2);
    max-width: 46ch;
  }

  @container (max-width: 359px) {
    .stats[data-count="4"] {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .stats[data-count="4"] .stat {
      grid-template-columns: auto minmax(0, 1fr);
      align-items: center;
      gap: 10px;
    }
    .gauge {
      --d: 56px;
    }
    .value {
      font-size: 19px;
    }
    .pair,
    .disks {
      column-gap: 18px;
    }
    .pair .peak {
      display: none;
    }
    .big {
      font-size: 52px;
      line-height: 56px;
    }
  }
  @container (max-width: 329px) {
    .cores {
      display: none;
    }
    .count {
      display: block;
    }
    .load {
      height: 106px;
    }
    .pair {
      grid-template-columns: 1fr;
    }
    .flow.part {
      grid-template-columns: 128px minmax(0, 1fr);
      column-gap: 14px;
    }
    .stats:is([data-count="1"], [data-count="2"], [data-count="4"]) .stat {
      grid-template-columns: 1fr;
      align-content: start;
      gap: 8px;
    }
    .glyph {
      display: none;
    }
  }
  @container (min-width: 540px) {
    .stats[data-count="3"] .stat {
      grid-template-columns: auto minmax(0, 1fr);
      align-items: center;
      gap: 12px;
    }
    .load {
      height: 150px;
    }
    .disks:not([data-count="1"], [data-count="2"], [data-count="4"]) {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }
  /* wide enough for two cards side by side: the parts stand in two columns */
  @container (min-width: 720px) {
    .body[data-two] {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .body[data-two] > header {
      grid-column: 1 / -1;
      padding-bottom: 6px;
    }
    header + .side + .side > .part:first-child {
      margin-top: 16px;
    }
    header + .side + .side > .disks:first-child {
      margin-top: 6px;
    }
    .side:first-child + .side > .part:first-child {
      margin-top: 0;
      padding-top: 18px;
    }
    .body[data-two] .stats[data-count="3"] .stat {
      grid-template-columns: 1fr;
      gap: 9px;
    }
    .body[data-two] .disks:not([data-count="1"]) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
  @media (max-width: 280px) {
    section {
      padding-inline: 14px;
    }
    .row,
    .row.drive {
      grid-template-columns: minmax(0, 1fr) 42px 56px;
      gap: 6px;
      font-size: 12px;
    }
    .row.drive {
      grid-template-columns: minmax(0, 1fr) 58px 58px;
    }
    .row.state-only {
      grid-template-columns: minmax(40%, 1fr) auto;
    }
  }
  @media (forced-colors: active) {
    .dial .track {
      stroke: GrayText;
    }
    .dial .arc {
      stroke: Highlight;
    }
    .dial .tip {
      display: none;
    }
    .key {
      background: Highlight;
    }
    .second .key {
      background: CanvasText;
    }
  }
`;

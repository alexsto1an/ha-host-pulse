import { css } from "lit";

export const eventsStyles = css`
  .ribbon {
    --high: 6px;
    --apart: 4px;
    position: relative;
    height: calc(var(--lanes) * (var(--high) + var(--apart)) + 34px);
    margin: 6px var(--pad) 4px;
    direction: ltr;
  }
  .day {
    position: absolute;
    inset-block: 4px 18px;
    left: calc(var(--from) * 100%);
    border-left: 1px solid var(--hp-rail);
  }
  /* it says where the picture ends, too */
  .day[data-today] {
    right: 0;
  }
  .day > span {
    position: absolute;
    bottom: -18px;
    left: -1px;
    color: var(--hp-ink-2);
    font-size: 11px;
    line-height: 14px;
    white-space: nowrap;
  }
  /* early in the day, back from the edge */
  .day[data-today] > span {
    left: min(-1px, 100% - 31px);
  }
  .mark {
    position: absolute;
    top: calc(10px + var(--lane) * (var(--high) + var(--apart)));
    left: calc(var(--from) * 100%);
    width: max(var(--long) * 100%, var(--high));
    height: var(--high);
    border-radius: 3px;
    background: color-mix(in srgb, var(--tone, var(--hp-ink)) 42%, transparent);
    transform-origin: 0 50%;
    animation: last 700ms var(--hp-out) backwards;
    transition:
      opacity 160ms ease,
      background-color var(--hp-dur-state) var(--hp-ease-state);
  }
  @keyframes last {
    from {
      opacity: 0;
      transform: scaleX(0.4);
    }
  }
  /* it goes on: up to now, where it ends in a light */
  .mark[data-now] {
    background: linear-gradient(
      to right,
      color-mix(in srgb, var(--tone, var(--hp-ink)) 30%, transparent),
      var(--tone, var(--hp-ink-2)) 90%
    );
  }
  .mark[data-now]::after {
    content: "";
    position: absolute;
    right: -1px;
    top: 50%;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: radial-gradient(circle, #fff 1.2px, var(--tone, var(--hp-ink-2)) 2px);
    box-shadow:
      0 0 0 2.5px color-mix(in srgb, var(--tone, transparent) 26%, transparent),
      0 0 20px 7px color-mix(in srgb, var(--tone, transparent) 30%, transparent);
    transform: translateY(-50%);
  }
  .mark[data-level="off"] {
    --tone: var(--hp-second);
  }
  .ribbon[data-picked] .mark:not([data-at]) {
    opacity: 0.25;
  }
  .mark[data-at][data-level="past"] {
    background: var(--hp-ink);
  }

  .disc {
    flex: none;
    position: relative;
    display: grid;
    place-items: center;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    background: color-mix(in srgb, var(--tone, var(--hp-ink)) 9%, transparent);
    transition: background-color var(--hp-dur-state) var(--hp-ease-state);
  }
  .item:is([data-level="warning"], [data-level="critical"]) .disc {
    background: color-mix(in srgb, var(--tone) 20%, transparent);
  }
  /* what happened on the same day hangs together */
  .item + .item .disc::before {
    content: "";
    position: absolute;
    bottom: calc(100% + 4px);
    left: calc(50% - 0.5px);
    width: 1px;
    height: 14px;
    background: var(--hp-rail);
  }
  .icon {
    width: 17px;
    height: 17px;
    fill: none;
    stroke: var(--hp-ink-2);
    stroke-width: 1.35;
    stroke-linecap: round;
    stroke-linejoin: round;
    transition: stroke var(--hp-dur-state) var(--hp-ease-state);
  }
  .item:is([data-level="warning"], [data-level="critical"], [data-level="ok"]) .icon {
    stroke: color-mix(in oklab, var(--tone) 78%, var(--hp-ink));
  }
  .when {
    unicode-bidi: plaintext;
  }
  .item[data-level="off"] .name {
    color: inherit;
  }
  .item::before {
    background: none;
  }
  .when {
    flex: none;
    color: var(--hp-ink-2);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  @container (max-width: 359px) {
    .since {
      display: none;
    }
  }
  /* no room for two names so close together */
  @container (max-width: 319px) {
    .day:has(+ .day[data-today]) > span {
      display: none;
    }
  }
  @media (forced-colors: active) {
    .mark {
      background: CanvasText;
    }
    .mark[data-now] {
      background: Highlight;
    }
    .icon {
      stroke: CanvasText;
    }
  }
`;

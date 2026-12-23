import { css } from "lit";

export const containersStyles = css`
  /* every container, machine by machine */
  .skyline {
    display: flex;
    align-items: flex-end;
    gap: calc(var(--gap) + 8px);
    height: 40px;
    margin: 8px 0 6px;
    padding: 0 var(--pad);
    direction: ltr;
    /* thinner together with the gaps where there is less room */
    --room: calc((100cqw - 2 * var(--pad) - var(--taken, 0px) - var(--m) * 8px) / var(--n));
    --gap: clamp(1px, var(--room) * 0.42, 14px);
    --wide: clamp(1.5px, var(--room) * 0.58, 6px);
  }
  :host(:dir(rtl)) .skyline {
    direction: rtl;
  }
  /* on the line of the columns' headings, up to where those begin */
  .labels {
    align-items: flex-end;
    margin-bottom: 4px;
  }
  .labels .skyline {
    --taken: 150px;
    --gap: clamp(1px, var(--room) * 0.42, 5px);
    margin: 8px 0 0;
    padding: 0;
  }
  [data-many] .labels .skyline {
    --taken: 226px;
  }
  .skyline > span {
    display: flex;
    align-items: flex-end;
    gap: var(--gap);
    height: 100%;
  }
  .one {
    display: flex;
    align-items: flex-end;
    width: var(--wide);
    height: 100%;
    transition: opacity 160ms ease;
  }
  .one .column {
    width: 100%;
    height: 100%;
    border-radius: 3px;
  }
  .one .column i {
    transform: translateY(calc(100% - max(var(--v) * 100%, var(--wide))));
  }
  /* no pillar where nothing runs: only its place */
  .one:is([data-level="off"], [data-level="waiting"])::before {
    content: "";
    width: 100%;
    height: var(--wide);
    border-radius: 50%;
    background: var(--hp-second);
    opacity: 0.6;
  }
  .skyline[data-picked] .one:not([data-at]) {
    opacity: 0.3;
  }

  .item {
    height: 52px;
  }
  .cell {
    width: 64px;
  }
  .cell:first-of-type {
    width: 52px;
  }
  .group + .items {
    padding-bottom: 4px;
  }
  .tiled .items {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(156px, 100%), 1fr));
    padding: 0 calc(var(--pad) - 10px);
  }
  .tile {
    border-radius: 12px;
    padding: 0 10px;
  }
  .tile::before {
    --pad: 10px;
    border-radius: inherit;
  }
  .tiled .group {
    padding-top: 8px;
  }

  .two {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 28px;
    padding-bottom: 24px;
  }
  .two .bar {
    margin: 6px 0 8px;
  }
  .big {
    margin-top: 2px;
    font-size: 34px;
    line-height: 40px;
    font-weight: 500;
    letter-spacing: -0.035em;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    direction: ltr;
  }
  :host(:dir(rtl)) .big {
    text-align: right;
  }
  .big small {
    margin-left: 4px;
    font-size: 16px;
    font-weight: 400;
    letter-spacing: 0;
    color: var(--hp-ink-2);
  }
  dd .second {
    margin-inline-start: 14px;
  }
  .forget {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 14px;
    margin-top: 20px;
  }
  .forget button {
    min-height: 40px;
    padding: 0 18px;
    border: 0;
    border-radius: 20px;
    background: var(--hp-rail);
    color: var(--hp-ink);
    font: inherit;
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    transition:
      transform 160ms var(--hp-out),
      background-color 160ms ease;
  }
  .forget button:active {
    transform: scale(0.97);
  }
  @media (hover: hover) and (pointer: fine) {
    .forget button:hover {
      background: var(--hp-press);
    }
  }
  @container (max-width: 319px) {
    .cell {
      width: 58px;
    }
    .labels .skyline,
    [data-many] .labels .skyline {
      --taken: 134px;
    }
  }
`;

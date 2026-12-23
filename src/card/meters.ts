// How full something is, drawn four ways. Each grows brighter towards its end, as the graph's line
// ends in a light.
import { html } from "lit";
import { raised } from "../data/summary";
import type { Level } from "../data/types";

const part = (value: number): string => Math.min(1, Math.max(0, value)).toFixed(4);
const fill = (level: Level): Level => (raised(level) ? level : "ok");

/** From 0 to 1, along a line. */
export const bar = (value: number, level: Level) =>
  html`<span class="bar" data-fill=${fill(level)}><i style="--v:${part(value)}"></i></span>`;

/** From 0 to 1, upright: beside a number in a list, and one per core. */
export const column = (value: number, level: Level) =>
  html`<span class="column" data-fill=${fill(level)}><i style="--v:${part(value)}"></i></span>`;

/** From 0 to 1, around the number it is about. The unit stands in the opening below. */
export const dial = (value: number, level: Level) =>
  html`<svg
    class="dial"
    viewBox="0 0 64 64"
    aria-hidden="true"
    data-fill=${fill(level)}
    style="--v:${part(value)}"
  >
    <circle class="track" cx="32" cy="32" r="28.5" pathLength="360" />
    <circle class="arc" cx="32" cy="32" r="28.5" pathLength="360" />
    <linearGradient id="tip" gradientUnits="userSpaceOnUse" x1="50" y1="9.8" x2="60.5" y2="32">
      <stop offset="0" class="dim" />
      <stop offset="1" class="lit" />
    </linearGradient>
    <path class="tip" d="M50.32 10.17A28.5 28.5 0 0 1 60.5 32" stroke="url(#tip)" />
  </svg>`;

/** A battery with this much in it, from 0 to 1. */
export const battery = (value: number, level: Level) =>
  html`<span class="battery" aria-hidden="true" data-fill=${fill(level)}
    ><span><i style="--v:${part(value)}"></i></span
  ></span>`;

// A drawing for each kind of event.
import { html, svg, type SVGTemplateResult } from "lit";
import type { EventKind } from "../data/events";

const DRAWN: Record<EventKind, SVGTemplateResult> = {
  offline: svg`<path d="M8 2v5.5M4.8 4.2a5 5 0 1 0 6.4 0" />`,
  restart: svg`<path d="M13 8a5 5 0 1 1-1.6-3.7M13 2v3h-3" />`,
  container: svg`<path d="m8 2 5.2 2.8v6.4L8 14l-5.2-2.8V4.8zM2.8 4.8 8 7.6l5.2-2.8M8 7.6V14" />`,
  disk: svg`<ellipse cx="8" cy="4" rx="5" ry="2" /><path d="M3 4v8c0 1.1 2.2 2 5 2s5-.9 5-2V4M3 8c0 1.1 2.2 2 5 2s5-.9 5-2" />`,
  memory: svg`<path d="M2 4.5h12v6H2zM4.5 10.5v2M8 10.5v2M11.5 10.5v2M5 7h1.5M9.5 7H11" />`,
  processor: svg`<path d="M4 4h8v8H4zM6.5 6.5h3v3h-3zM6 4V2M10 4V2M6 14v-2M10 14v-2M4 6H2M4 10H2M14 6h-2M14 10h-2" />`,
  power: svg`<path d="M9 1.5 3.5 9H8l-1 5.5L12.5 7H8z" />`,
  temperature: svg`<path d="M9.8 9.2V3.8a1.8 1.8 0 0 0-3.6 0v5.4a3 3 0 1 0 3.6 0M8 6.5v5" />`,
};

export const eventIcon = (kind: EventKind) =>
  html`<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">${DRAWN[kind]}</svg>`;

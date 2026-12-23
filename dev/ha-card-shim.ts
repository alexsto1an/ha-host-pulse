// Stand-in for HA's <ha-card>, with the same theme variables.
import { css, html, LitElement } from "lit";

class HaCardShim extends LitElement {
  static override styles = css`
    :host {
      display: block;
      background: var(--ha-card-background, var(--card-background-color, #fff));
      -webkit-backdrop-filter: var(--ha-card-backdrop-filter, none);
      backdrop-filter: var(--ha-card-backdrop-filter, none);
      box-shadow: var(--ha-card-box-shadow, none);
      box-sizing: border-box;
      border-radius: var(--ha-card-border-radius, 12px);
      border-width: var(--ha-card-border-width, 1px);
      border-style: solid;
      border-color: var(--ha-card-border-color, var(--divider-color, #e0e0e0));
      color: var(--primary-text-color);
      position: relative;
    }
  `;

  protected override render() {
    return html`<slot></slot>`;
  }
}

if (!customElements.get("ha-card")) customElements.define("ha-card", HaCardShim);

// The UPS card's settings in Home Assistant's dashboard editor.
import { html, LitElement, nothing } from "lit";
import { property, state } from "lit/decorators.js";
import { PowerLink } from "../data/power";
import { loadForm, tell, tidy, type Field } from "../ha/form";
import type { HomeAssistant } from "../ha/types";
import type { UpsConfig } from "./ups-config";

const LABELS: Record<string, string> = {
  ups: "UPS",
  name: "Name",
  feeds: "Say which machines it feeds",
  color: "Colour",
};
const HELP: Record<string, string> = {
  ups: "The units of the NUT integration. Left empty while there is only one, that one.",
  name: "Left empty, the unit's own name.",
  feeds: "A machine is linked to its UPS in the machine's own settings, under Devices & services.",
};

export class HostPulseUpsEditor extends LitElement {
  @property({ attribute: false }) hass?: HomeAssistant;
  @state() private config?: UpsConfig;
  @state() private ready = false;
  private power = new PowerLink(() => this.requestUpdate());

  setConfig(config: UpsConfig): void {
    this.config = config;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    void loadForm().then(() => (this.ready = true));
    this.requestUpdate();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.power.leave();
  }

  protected override willUpdate(): void {
    if (this.hass && this.config && this.isConnected) this.power.follow(this.hass);
  }

  private schema(config: UpsConfig): Field[] {
    const units = this.power.units ?? [];
    const options = units.map((u) => ({ value: u.id, label: u.name }));
    // One that was chosen and is gone stays, to keep or to drop
    if (config.ups && !units.some((u) => u.id === config.ups))
      options.push({ value: config.ups, label: config.ups });
    return [
      { name: "ups", selector: { select: { mode: "dropdown", options } } },
      { name: "name", selector: { text: {} } },
      {
        name: "",
        type: "grid",
        schema: [
          { name: "color", selector: { ui_color: {} } },
          { name: "feeds", selector: { boolean: {} } },
        ],
      },
    ];
  }

  private changed(e: CustomEvent<{ value: UpsConfig }>): void {
    e.stopPropagation();
    this.config = tidy({ ...e.detail.value }, { feeds: true }) as unknown as UpsConfig;
    tell(this, this.config);
  }

  protected override render() {
    if (!this.hass || !this.config || !this.ready) return nothing;
    const { config } = this;
    return html`<ha-form
      .hass=${this.hass}
      .data=${{ feeds: true, ...tidy({ ...config }) }}
      .schema=${this.schema(config)}
      .computeLabel=${(f: Field) => LABELS[f.name] ?? f.name}
      .computeHelper=${(f: Field) => HELP[f.name]}
      @value-changed=${this.changed}
    ></ha-form>`;
  }
}

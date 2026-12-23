// Made-up UPS units for the harness. Each one is a different way for the cards to look.
import type { PowerUnit } from "../src/data/types";

const unit = (id: string, name: string, more: Partial<PowerUnit>): PowerUnit => ({
  ...{ id, name, model: null, status: ["OL"], since: Date.now() / 1000 - 86400 * 9 },
  ...{ charge: null, runtime: null, load: null, voltage: null, watts: null, feeds: [] },
  ...{ output: null, battery_voltage: null, frequency: null, alarm: null, beeper: null },
  ...more,
});

/** `rack` is the one a power cut can be tried on. */
export const UNITS: PowerUnit[] = [
  unit("rack", "Rack UPS", {
    ...{ model: "CyberPower CP1500EPFCLCD", status: ["CHRG", "OL"], charge: 100 },
    ...{ runtime: 2520, load: 23, voltage: 231, watts: 207, feeds: ["atlas", "juniper"] },
  }),
  unit("low", "Desk UPS", {
    ...{ model: "APC Back-UPS 950", status: ["DISCHRG", "LB", "OB"], charge: 9, runtime: 190 },
    ...{ load: 61, since: Date.now() / 1000 - 1260 },
  }),
  unit("old", "Network cupboard", {
    ...{ model: "Eaton 3S 550", status: ["OL", "RB"], charge: 100, runtime: 600, load: 12 },
    ...{ voltage: 229, alarm: "Replace battery!", beeper: "muted", feeds: ["fern"] },
  }),
  // The sensors NUT has on by default, and nothing else
  unit("plain", "A UPS with a quite long name of its own", { charge: 100, load: 4 }),
  // A simple unit: no time left, no watts, and a charge reckoned from its battery's volts
  unit("simple", "Hallway UPS", {
    ...{
      charge: 100,
      estimated: true,
      load: 19,
      voltage: 241,
      output: 241,
      battery_voltage: 27.1,
      frequency: 50,
    },
    ...{ beeper: "enabled", feeds: ["wren"] },
  }),
  // On its battery, with the charge and the time left both reckoned
  unit("guess", "Attic UPS", {
    ...{ status: ["OB"], since: Date.now() / 1000 - 540, charge: 71, estimated: true },
    ...{ runtime: 1320, runtime_estimated: true, load: 22, output: 228, battery_voltage: 24.1 },
  }),
  // No charge and nothing to reckon one from
  unit("bare", "Shed UPS", { load: 34, voltage: 230 }),
  unit("silent", "Garage UPS", { model: "Powerwalker VI 650", status: null, since: null }),
];

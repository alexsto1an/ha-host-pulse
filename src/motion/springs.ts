// SwiftUI-style springs (duration, bounce), sampled into CSS linear() easings so ordinary
// transitions run off the main thread and can be retargeted mid-flight.
export type SpringName = "state" | "present" | "roll" | "level";

export const SPRINGS: Record<SpringName, readonly [duration: number, bounce: number]> = {
  state: [0.3, 0], // colour, fill and icon changes
  present: [0.45, 0], // the details opening
  roll: [0.25, 0], // rolling digits
  level: [0.7, 0], // bars and cores moving to a new reading
};

// Fitted cubic-bezier stand-ins for engines without linear() (Safari < 17.2, Chrome < 113).
export const FALLBACK: Record<SpringName, string> = {
  state: "cubic-bezier(.24,.23,.12,1)",
  present: "cubic-bezier(.24,.23,.12,1)",
  roll: "cubic-bezier(.24,.23,.12,1)",
  level: "cubic-bezier(.24,.23,.12,1)",
};

/** Closed-form step response of a spring with SwiftUI's (duration, bounce) parameters. */
export function springFn(duration: number, bounce: number): (t: number) => number {
  const w = (2 * Math.PI) / duration;
  const z = 1 - bounce;
  if (z < 1) {
    const wd = w * Math.sqrt(1 - z * z);
    return (t) => 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
  }
  return (t) => 1 - Math.exp(-w * t) * (1 + w * t);
}

export interface Curve {
  linear: string;
  ms: number;
}

/** Samples a spring into `linear(...)` and reports how long it takes to settle within 0.25%. */
export function springCurve(duration: number, bounce: number, samples = 40): Curve {
  const f = springFn(duration, bounce);
  let settle = duration * 0.5;
  for (let t = 0; t < duration * 4; t += 0.004) if (Math.abs(1 - f(t)) > 0.0025) settle = t;
  const pts: number[] = [];
  for (let i = 0; i <= samples; i++) pts.push(+f((settle * i) / samples).toFixed(4));
  pts[0] = 0;
  pts[samples] = 1;
  return { linear: `linear(${pts.join(", ")})`, ms: Math.round(settle * 1000) };
}

export const CURVES = Object.fromEntries(
  (Object.keys(SPRINGS) as SpringName[]).map((k) => [k, springCurve(...SPRINGS[k])]),
) as Record<SpringName, Curve>;

const supportsLinear = (): boolean =>
  typeof CSS !== "undefined" &&
  typeof CSS.supports === "function" &&
  CSS.supports("transition-timing-function", "linear(0, 1)");

export const easing = (k: SpringName): string =>
  supportsLinear() ? CURVES[k].linear : FALLBACK[k];

/** Custom properties consumed by the card's stylesheet: --hp-ease-*, --hp-dur-*. */
export function springVars(): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const k of Object.keys(SPRINGS) as SpringName[]) {
    vars[`--hp-ease-${k}`] = easing(k);
    vars[`--hp-dur-${k}`] = `${CURVES[k].ms}ms`;
  }
  return vars;
}

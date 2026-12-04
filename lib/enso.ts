/**
 * A schematic model of the equatorial Pacific.
 *
 * Every function takes `e`, the state parameter: -1 is a strong La Nina,
 * 0 is neutral, +1 is a strong El Nino. `u` is position along the equator,
 * 0 at Indonesia (120E) and 1 at the Peruvian coast (80W).
 *
 * Depths and temperatures land in the right range. The geometry is
 * exaggerated so the mechanism is visible at a glance.
 */

/** Centre of the Nino 3.4 box (170W-120W) on the u axis. */
export const NINO34_CENTRE = 0.6;
export const NINO34_WEST = 0.4375;
export const NINO34_EAST = 0.75;

/** Sea surface temperature in degrees C. */
export function sst(u: number, e: number): number {
  const gradient = 8 - 3.6 * e;
  return Math.max(18, Math.min(30.6, 30 - gradient * Math.pow(u, 1.25)));
}

/** Depth of the thermocline in metres. */
export function thermoclineDepth(u: number, e: number): number {
  const tilt = 110 - 82 * e;
  return Math.max(12, 108 + tilt * (0.5 - u));
}

/** Trade wind strength. Positive blows east to west; negative has reversed. */
export function windStrength(e: number): number {
  return 0.85 - 1.0 * e;
}

/**
 * Where the rising air and heavy rain sit, on the u axis.
 * Neutral keeps deep convection over the Maritime Continent; a strong El Nino
 * drags it out to the central Pacific, roughly the Date Line to 170W.
 */
export function convectionCentre(e: number): number {
  return 0.15 + (e >= 0 ? 0.3 : 0.07) * e;
}

/** Strength of upwelling off Peru, 0 to 1. */
export function upwelling(e: number): number {
  return Math.max(0, 0.55 - 0.5 * e);
}

/** Nino 3.4 sea surface temperature anomaly in degrees C. */
export function anomaly(e: number): number {
  return sst(NINO34_CENTRE, e) - sst(NINO34_CENTRE, 0);
}

export type Phase = "El Niño" | "La Niña" | "Neutral";

/** NOAA's strength bands: 0.5 weak, 1.0 moderate, 1.5 strong, 2.0 very strong. */
export function classify(a: number): { phase: Phase; label: string } {
  const m = Math.abs(a);
  if (m < 0.5) return { phase: "Neutral", label: "Neutral" };
  const phase: Phase = a > 0 ? "El Niño" : "La Niña";
  const strength =
    m < 1.0 ? "Weak" : m < 1.5 ? "Moderate" : m < 2.0 ? "Strong" : "Very strong";
  return { phase, label: `${strength} ${phase}` };
}

export function windLabel(e: number): string {
  const w = windStrength(e);
  return w > 0.55 ? "Strong" : w > 0.25 ? "Steady" : w > 0.02 ? "Weak" : "Reversed";
}

export function rainLabel(e: number): string {
  const c = convectionCentre(e);
  return c < 0.12
    ? "Indonesia"
    : c < 0.28
      ? "Maritime Continent"
      : c < 0.4
        ? "Date Line"
        : "Central Pacific";
}

export function signed(v: number, digits = 1): string {
  const size = Math.abs(v).toFixed(digits);
  if (Number(size) === 0) return size;
  return `${v >= 0 ? "+" : "−"}${size}`;
}

/** Sea surface temperature ramp, in the same Wada 320 colours as the globe. */
const RAMP: Array<[number, number, number, number]> = [
  [18, 111, 152, 163],
  [22, 165, 200, 209],
  [25, 239, 233, 198],
  [27.5, 247, 179, 164],
  [30.6, 245, 142, 132],
];

export function sstColor(t: number): string {
  let i = 0;
  while (i < RAMP.length - 2 && t > RAMP[i + 1][0]) i++;
  const a = RAMP[i];
  const b = RAMP[i + 1];
  const f = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0])));
  const mix = (j: number) => Math.round(a[j] + (b[j] - a[j]) * f);
  return `rgb(${mix(1)},${mix(2)},${mix(3)})`;
}

/**
 * Peak three-month ONI of notable events, in degrees C.
 * Source: NOAA Climate Prediction Center. The ONI is re-baselined every five
 * years, so historic values shift slightly between published versions.
 */
export const ONI_EVENTS: Array<{ span: string; peak: number }> = [
  { span: "1972–73", peak: 2.1 },
  { span: "1973–74", peak: -2.0 },
  { span: "1975–76", peak: -1.7 },
  { span: "1982–83", peak: 2.2 },
  { span: "1988–89", peak: -1.9 },
  { span: "1997–98", peak: 2.4 },
  { span: "1999–00", peak: -1.7 },
  { span: "2007–08", peak: -1.6 },
  { span: "2010–11", peak: -1.5 },
  { span: "2015–16", peak: 2.6 },
  { span: "2020–21", peak: -1.3 },
  { span: "2023–24", peak: 2.0 },
];

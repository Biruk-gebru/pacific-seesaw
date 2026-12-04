/**
 * The same model as `enso.ts`, spread over a sphere.
 *
 * The Pacific pattern is the real subject; the rest of the world ocean is a
 * plain function of latitude, there so the globe reads as a globe.
 */

import { sst } from "./enso";

/** Longitude to the Pacific's west-to-east axis: 0 at 120°E, 1 at 80°W. */
export function pacificU(lon: number): number {
  let d = lon - 120;
  if (d < 0) d += 360;
  return d / 160;
}

export function convectionLon(centre: number): number {
  const lon = 120 + centre * 160;
  return lon > 180 ? lon - 360 : lon;
}

const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

/** How strongly the ENSO pattern applies at this longitude. */
function basinWeight(u: number): number {
  if (u < -0.14 || u > 1.14) return 0;
  return smoothstep(-0.14, 0.06, u) * (1 - smoothstep(0.94, 1.14, u));
}

/** The cold tongue is narrow: it fades out by about 20 degrees of latitude. */
function equatorWeight(lat: number): number {
  return Math.exp(-((lat / 9) ** 2));
}

/** Sea surface temperature away from the Pacific, in degrees C. */
function baseSst(lat: number): number {
  return Math.max(-1.8, 29 - 0.0072 * lat * lat);
}

export function globeSst(lon: number, lat: number, e: number): number {
  const u = pacificU(lon);
  const weight = basinWeight(u) * equatorWeight(lat);
  const zonal = weight === 0 ? 0 : sst(u, e) - 30;
  return baseSst(lat) + weight * zonal;
}

export function globeAnomaly(lon: number, lat: number, e: number): number {
  const u = pacificU(lon);
  const weight = basinWeight(u) * equatorWeight(lat);
  if (weight === 0) return 0;
  return weight * (sst(u, e) - sst(u, 0));
}

type Stop = [number, number, number, number];

/**
 * Weighted toward 22-29 °C, because that is the band the whole ENSO signal
 * lives in. A ramp spread evenly over the full range hides the cold tongue.
 * Built from Wada 320: glaucous blue shaded deep for cold water, the paper
 * yellow for the middle, and coral red for the warm pool.
 */
const TEMP: Stop[] = [
  [-2, 52, 80, 90],
  [12, 95, 139, 151],
  [20, 143, 185, 196],
  [23.5, 165, 200, 209],
  [26, 239, 233, 198],
  [28.5, 247, 179, 164],
  [30.5, 245, 142, 132],
];

/**
 * Diverging around the paper colour, so "normal" sinks into the page and
 * only departures show. Scaled to +/-4 C because real events run hotter than
 * the model does.
 */
export const ANOM_MAX = 4;
const ANOM: Stop[] = [
  [-4, 52, 80, 90],
  [-1.8, 165, 200, 209],
  [-0.4, 236, 232, 206],
  [0.4, 240, 232, 200],
  [1.8, 245, 142, 132],
  [4, 185, 70, 60],
];

function ramp(stops: Stop[], v: number): [number, number, number] {
  let i = 0;
  while (i < stops.length - 2 && v > stops[i + 1][0]) i++;
  const a = stops[i];
  const b = stops[i + 1];
  const f = Math.max(0, Math.min(1, (v - a[0]) / (b[0] - a[0])));
  return [
    Math.round(a[1] + (b[1] - a[1]) * f),
    Math.round(a[2] + (b[2] - a[2]) * f),
    Math.round(a[3] + (b[3] - a[3]) * f),
  ];
}

export const temperatureColor = (t: number) => ramp(TEMP, t);
export const anomalyColor = (a: number) => ramp(ANOM, a);

const cssRamp = (stops: Stop[]) =>
  `linear-gradient(90deg,${stops.map((s) => `rgb(${s[1]},${s[2]},${s[3]})`).join(",")})`;

export const TEMP_RAMP_CSS = cssRamp(TEMP);
export const ANOM_RAMP_CSS = cssRamp(ANOM);

const DEG = Math.PI / 180;

/**
 * Inverse orthographic projection, hand-rolled because it runs once per pixel
 * of the globe every frame. `nx`/`ny` are screen coordinates on [-1,1], with
 * ny pointing down. Returns null outside the disc.
 */
export function unproject(
  nx: number,
  ny: number,
  lon0: number,
  lat0: number,
): [number, number] | null {
  const y = -ny;
  const rho2 = nx * nx + y * y;
  if (rho2 > 1) return null;
  const cosC = Math.sqrt(1 - rho2);
  const sinLat0 = Math.sin(lat0 * DEG);
  const cosLat0 = Math.cos(lat0 * DEG);
  const lat = Math.asin(cosC * sinLat0 + y * cosLat0) / DEG;
  const lon = lon0 + Math.atan2(nx, cosC * cosLat0 - y * sinLat0) / DEG;
  return [((((lon + 180) % 360) + 360) % 360) - 180, lat];
}

/** Cosine of the angle from the view centre. Positive means the near side. */
export function facing(lon: number, lat: number, lon0: number, lat0: number): number {
  return (
    Math.sin(lat0 * DEG) * Math.sin(lat * DEG) +
    Math.cos(lat0 * DEG) * Math.cos(lat * DEG) * Math.cos((lon - lon0) * DEG)
  );
}

/** A lon/lat box densified enough that d3 draws its edges as real geodesics. */
export function boxPolygon(
  west: number,
  east: number,
  south: number,
  north: number,
  step = 2,
): GeoJSON.Polygon {
  const ring: Array<[number, number]> = [];
  for (let lon = west; lon <= east; lon += step) ring.push([lon, south]);
  for (let lat = south; lat <= north; lat += step) ring.push([east, lat]);
  for (let lon = east; lon >= west; lon -= step) ring.push([lon, north]);
  for (let lat = north; lat >= south; lat -= step) ring.push([west, lat]);
  ring.push(ring[0]);
  return { type: "Polygon", coordinates: [ring] };
}

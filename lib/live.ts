/** Observations fetched from /api/pacific. */

export const MISSING = -32768;

export type Grid = {
  observedAt: string;
  lat0: number;
  lon0: number;
  dLat: number;
  dLon: number;
  nLat: number;
  nLon: number;
  /** Tenths of a degree C, MISSING over land and ice. */
  sst: number[];
  anom: number[];
};

export type LiveData = {
  oni: { latest: { season: string; anom: number }; current: { span: string; peak: number; ongoing: boolean } | null } | null;
  weekly: { week: string; nino12: number; nino3: number; nino34: number; nino4: number } | null;
  grid: Grid | null;
  /** Central Pacific 850 mb trade wind, m/s. Positive blows east to west. */
  wind: { month: string; speed: number; anom: number } | null;
  /** Standardized Southern Oscillation Index. Negative leans El Niño. */
  soi: { month: string; value: number } | null;
  fetchedAt: string;
};

/**
 * Bilinear sample, wrapping in longitude. Missing corners (land, ice) drop out
 * of the average; if all four are missing the point has no observation.
 */
export function sampleGrid(
  g: Grid,
  field: "sst" | "anom",
  lon: number,
  lat: number,
): number | null {
  const values = g[field];
  const lonQ = ((lon % 360) + 360) % 360;
  const fx = (lonQ - g.lon0) / g.dLon;
  const fy = Math.max(0, Math.min(g.nLat - 1.001, (lat - g.lat0) / g.dLat));

  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = fx - x0;
  const ty = fy - y0;

  const wrap = (x: number) => ((x % g.nLon) + g.nLon) % g.nLon;
  const cols = [wrap(x0), wrap(x0 + 1)];
  const rows = [y0, Math.min(g.nLat - 1, y0 + 1)];
  const weights = [(1 - tx) * (1 - ty), tx * (1 - ty), (1 - tx) * ty, tx * ty];

  let sum = 0;
  let weight = 0;
  let k = 0;
  for (const row of rows) {
    for (const col of cols) {
      const v = values[row * g.nLon + col];
      const w = weights[k++];
      if (v !== MISSING && w > 0) {
        sum += v * w;
        weight += w;
      }
    }
  }
  if (weight === 0) return null;
  return sum / weight / 10;
}

/** The model's state parameter that best matches an observed Niño 3.4 anomaly. */
export function stateFromAnomaly(anom34: number): number {
  return Math.max(-1, Math.min(1, anom34 / 1.9));
}

/**
 * The model's wind strength for a measured central Pacific trade wind.
 * Neutral in the model (0.85) sits at the index's 1991-2020 mean of 8.1 m/s.
 */
export function windFromObserved(speed: number): number {
  return Math.max(-0.4, Math.min(1.3, (speed / 8.1) * 0.85));
}

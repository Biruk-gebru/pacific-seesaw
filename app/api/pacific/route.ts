import { NextResponse } from "next/server";

/**
 * Live observations for the globe.
 *
 * Five sources, all NOAA, none needing a key, all cached for six hours: the
 * monthly ONI, the weekly Niño region temperatures, the daily quarter-degree
 * OISST grid (thinned to 2° here, which is finer than the globe can draw), the
 * monthly central Pacific trade wind index, and the Southern Oscillation Index.
 */

// Run per request; freshness comes from the upstream fetch cache below.
export const dynamic = "force-dynamic";

const SIX_HOURS = 21_600;
const STRIDE = 8; // 8 * 0.25° = 2°

const ONI_URL = "https://www.cpc.ncep.noaa.gov/data/indices/oni.ascii.txt";
const WEEKLY_URL = "https://www.cpc.ncep.noaa.gov/data/indices/wksst9120.for";
const GRID_URL =
  "https://upwell.pfeg.noaa.gov/erddap/griddap/oisst_rclone.csv?" +
  ["sst", "anom"]
    .map((v) => `${v}[last][0][(-88):${STRIDE}:(88)][(0.125):${STRIDE}:(359.875)]`)
    .join(",");

const WIND_URL = "https://www.cpc.ncep.noaa.gov/data/indices/cpac850";
const SOI_URL = "https://www.cpc.ncep.noaa.gov/data/indices/soi";

const MISSING = -32768;

async function fetchText(url: string): Promise<string> {
  const res = await fetch(url, {
    next: { revalidate: SIX_HOURS },
    headers: { "user-agent": "pacific-seesaw (teaching demo)" },
  });
  if (!res.ok) throw new Error(`${url} responded ${res.status}`);
  return res.text();
}

type Season = { season: string; year: number; anom: number };

function parseOni(text: string) {
  const seasons: Season[] = [];
  for (const line of text.split("\n")) {
    const m = line.match(/^\s*([A-Z]{3})\s+(\d{4})\s+(-?\d+\.\d+)\s+(-?\d+\.\d+)\s*$/);
    if (m) seasons.push({ season: m[1], year: Number(m[2]), anom: Number(m[4]) });
  }
  if (!seasons.length) throw new Error("no ONI rows parsed");

  const latest = seasons[seasons.length - 1];

  // Walk back through the current run of above-threshold seasons.
  const sign = Math.sign(latest.anom);
  let peak = latest.anom;
  let start = latest;
  if (Math.abs(latest.anom) >= 0.5) {
    for (let i = seasons.length - 1; i >= 0; i--) {
      const s = seasons[i];
      if (Math.sign(s.anom) !== sign || Math.abs(s.anom) < 0.5) break;
      if (Math.abs(s.anom) > Math.abs(peak)) peak = s.anom;
      start = s;
    }
  }

  return {
    latest: { season: `${latest.season} ${latest.year}`, anom: latest.anom },
    current:
      Math.abs(latest.anom) >= 0.5
        ? {
            span: `${start.year}–${String((start.year + 1) % 100).padStart(2, "0")}`,
            peak,
            ongoing: true,
          }
        : null,
  };
}

function parseWeekly(text: string) {
  const lines = text.split("\n").filter((l) => /^\s*\d{2}[A-Z]{3}\d{4}/.test(l));
  const last = lines[lines.length - 1];
  if (!last) throw new Error("no weekly rows parsed");
  const date = last.trim().slice(0, 9);
  const nums = (last.slice(9).match(/-?\d+\.\d/g) ?? []).map(Number);
  if (nums.length < 8) throw new Error("weekly row short");
  return {
    week: date,
    nino12: nums[1],
    nino3: nums[3],
    nino34: nums[5],
    nino4: nums[7],
  };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * CPC's monthly index files stack several YEAR-by-month tables (original,
 * anomaly, standardized). Returns the latest real value from each table.
 * Missing months are -999.9, sometimes run into the previous number.
 */
function latestPerTable(text: string): Array<{ month: string; value: number }> {
  const tables = text.split(/^\s*YEAR\b.*$/m).slice(1);
  return tables.map((table) => {
    let found: { month: string; value: number } | null = null;
    for (const line of table.split("\n")) {
      const m = line.match(/^\s*(\d{4})(.*)$/);
      if (!m) continue;
      const values = (m[2].match(/-?\d+\.\d/g) ?? []).map(Number);
      for (const [i, v] of values.entries()) {
        if (v > -999) found = { month: `${MONTHS[i]} ${m[1]}`, value: v };
      }
    }
    if (!found) throw new Error("no monthly values parsed");
    return found;
  });
}

function parseWind(text: string) {
  const [original, anomaly] = latestPerTable(text);
  if (!anomaly) throw new Error("wind anomaly table missing");
  return { month: original.month, speed: original.value, anom: anomaly.value };
}

function parseSoi(text: string) {
  const tables = latestPerTable(text);
  const standardized = tables[tables.length - 1];
  return { month: standardized.month, value: standardized.value };
}

function parseGrid(csv: string) {
  const lines = csv.split("\n");
  const lats: number[] = [];
  const lons: number[] = [];
  const seenLat = new Set<number>();
  const seenLon = new Set<number>();
  const sst: number[] = [];
  const anom: number[] = [];
  let observedAt = "";

  for (let i = 2; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;
    const parts = line.split(",");
    if (parts.length < 6) continue;
    if (!observedAt) observedAt = parts[0].slice(0, 10);
    const lat = Number(parts[2]);
    const lon = Number(parts[3]);
    if (!seenLat.has(lat)) {
      seenLat.add(lat);
      lats.push(lat);
    }
    if (!seenLon.has(lon)) {
      seenLon.add(lon);
      lons.push(lon);
    }
    const s = Number(parts[4]);
    const a = Number(parts[5]);
    sst.push(Number.isFinite(s) ? Math.round(s * 10) : MISSING);
    anom.push(Number.isFinite(a) ? Math.round(a * 10) : MISSING);
  }

  if (lats.length < 2 || lons.length < 2) throw new Error("grid too small");
  return {
    observedAt,
    lat0: lats[0],
    lon0: lons[0],
    dLat: lats[1] - lats[0],
    dLon: lons[1] - lons[0],
    nLat: lats.length,
    nLon: lons.length,
    sst,
    anom,
  };
}

export async function GET() {
  const [oniRes, weeklyRes, gridRes, windRes, soiRes] = await Promise.allSettled([
    fetchText(ONI_URL).then(parseOni),
    fetchText(WEEKLY_URL).then(parseWeekly),
    fetchText(GRID_URL).then(parseGrid),
    fetchText(WIND_URL).then(parseWind),
    fetchText(SOI_URL).then(parseSoi),
  ]);

  const oni = oniRes.status === "fulfilled" ? oniRes.value : null;
  const weekly = weeklyRes.status === "fulfilled" ? weeklyRes.value : null;
  const grid = gridRes.status === "fulfilled" ? gridRes.value : null;
  const wind = windRes.status === "fulfilled" ? windRes.value : null;
  const soi = soiRes.status === "fulfilled" ? soiRes.value : null;

  if (!oni && !weekly && !grid && !wind && !soi) {
    return NextResponse.json({ error: "no live data available" }, { status: 503 });
  }

  return NextResponse.json(
    { oni, weekly, grid, wind, soi, fetchedAt: new Date().toISOString() },
    { headers: { "cache-control": `public, s-maxage=${SIX_HOURS}, stale-while-revalidate=86400` } },
  );
}

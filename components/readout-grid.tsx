"use client";

import { usePacific } from "@/components/pacific-state";
import {
  anomaly,
  classify,
  rainLabel,
  signed,
  thermoclineDepth,
  windLabel,
  windStrength,
} from "@/lib/enso";

type Cell = { k: string; v: string; sub?: string; cls?: string };

const MONTHS: Record<string, string> = {
  JAN: "Jan", FEB: "Feb", MAR: "Mar", APR: "Apr", MAY: "May", JUN: "Jun",
  JUL: "Jul", AUG: "Aug", SEP: "Sep", OCT: "Oct", NOV: "Nov", DEC: "Dec",
};

/** "16SEP2026" as CPC writes it. */
function formatWeek(w: string): string {
  const m = w.match(/^(\d{2})([A-Z]{3})(\d{4})$/);
  return m ? `${Number(m[1])} ${MONTHS[m[2]] ?? m[2]} ${m[3]}` : w;
}

function tone(v: number): string {
  return v >= 0.5 ? "text-warm-ink" : v <= -0.5 ? "text-cool-ink" : "text-ink";
}

export default function ReadoutGrid({ state }: { state: number }) {
  const { live, source } = usePacific();
  const showingLive = source === "live" && live?.grid != null;

  let cells: Cell[];

  if (showingLive && live?.weekly) {
    const w = live.weekly;
    const oni = live.oni?.latest;
    const headline = oni ? classify(oni.anom) : classify(w.nino34);
    cells = [
      { k: "Phase now", v: headline.label, sub: oni ? `${oni.season} index` : "this week", cls: tone(oni?.anom ?? w.nino34) },
      { k: "Niño 3.4", v: `${signed(w.nino34)} °C`, sub: `week of ${formatWeek(w.week)}`, cls: tone(w.nino34) },
      { k: "Niño 1+2", v: `${signed(w.nino12)} °C`, sub: "off Peru and Ecuador", cls: tone(w.nino12) },
      live.wind
        ? {
            k: "Trade winds",
            v: live.wind.speed < 0 ? "Reversed" : `${live.wind.speed.toFixed(1)} m/s`,
            sub: `${signed(live.wind.anom)} m/s vs normal, ${live.wind.month}`,
            cls: live.wind.anom <= -2 ? "text-warm-ink" : live.wind.anom >= 2 ? "text-cool-ink" : undefined,
          }
        : { k: "Niño 4", v: `${signed(w.nino4)} °C`, sub: "western Pacific", cls: tone(w.nino4) },
      live.soi
        ? {
            k: "Southern Oscillation",
            v: signed(live.soi.value),
            sub: `Tahiti minus Darwin pressure, ${live.soi.month}`,
            // Negative SOI goes with El Niño, so the colours run backwards.
            cls: tone(-live.soi.value),
          }
        : {
            k: "Three-month index",
            v: oni ? `${signed(oni.anom)} °C` : "—",
            sub: oni ? `${oni.season}, the official ONI` : undefined,
            cls: oni ? tone(oni.anom) : undefined,
          },
    ];
  } else {
    const a = anomaly(state);
    const { phase, label } = classify(a);
    const accent = phase === "El Niño" ? "text-warm-ink" : phase === "La Niña" ? "text-cool-ink" : "text-ink";
    cells = [
      { k: "Phase", v: label, cls: accent },
      { k: "Niño 3.4 anomaly", v: `${signed(a)} °C`, cls: accent },
      {
        k: "Trade winds",
        v: windLabel(state),
        sub: windStrength(state) > 0.02 ? "blowing east to west" : "westerly bursts",
      },
      {
        k: "Thermocline",
        v: `${Math.round(thermoclineDepth(0, state))} / ${Math.round(thermoclineDepth(1, state))} m`,
        sub: "depth west / east",
      },
      { k: "Heaviest rain", v: rainLabel(state), sub: "where air is rising" },
    ];
  }

  return (
    <dl className="grid grid-cols-2 gap-2">
      {cells.map((c, i) => (
        <div
          key={c.k}
          className={`plate ${i === cells.length - 1 ? "col-span-2" : ""}`}
        >
          <dt className="font-display text-[0.72rem] text-ink-2">{c.k}</dt>
          <dd
            className={`font-display text-[1.02rem] leading-tight font-semibold tabular-nums ${c.cls ?? "text-ink"}`}
          >
            {c.v}
            {c.sub ? (
              <span className="block text-[0.72rem] font-normal normal-nums text-ink-2">
                {c.sub}
              </span>
            ) : null}
          </dd>
        </div>
      ))}
    </dl>
  );
}

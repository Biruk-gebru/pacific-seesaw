"use client";

import { usePacific } from "@/components/pacific-state";
import { ONI_EVENTS, signed } from "@/lib/enso";

export default function OniChart() {
  const { live } = usePacific();

  const events = [...ONI_EVENTS];
  const current = live?.oni?.current;
  if (current && !events.some((e) => e.span === current.span)) {
    events.push({ span: current.span, peak: current.peak });
  }

  const biggest = Math.max(...events.map((e) => Math.abs(e.peak)));
  const scaleMax = Math.max(2.8, Math.ceil(biggest * 10) / 10 + 0.2);
  const pos = (v: number) => 50 + (v / scaleMax) * 50;
  const ticks = [-3, -2, -1, 0, 1, 2, 3].filter((t) => Math.abs(t) < scaleMax - 0.15);

  return (
    <figure className="mt-10">
      <figcaption className="mb-4 font-display text-base text-ink">
        Peak strength of every notable event since 1972, in degrees C above or below normal
      </figcaption>

      <div className="grid grid-cols-[4.5rem_1fr] items-center gap-x-3">
        <span />
        <div className="px-9">
          <div className="relative h-5 border-b border-line">
            {ticks.map((t) => (
              <span
                key={t}
                className="absolute top-0 -translate-x-1/2 font-display text-[0.75rem] tabular-nums text-ink-3"
                style={{ left: `${pos(t)}%` }}
              >
                {t === 0 ? "0" : signed(t, 0)}
              </span>
            ))}
          </div>
        </div>

        {events.map((ev, i) => {
          const warm = ev.peak > 0;
          const width = (Math.abs(ev.peak) / scaleMax) * 50;
          const ongoing = current?.span === ev.span;
          return [
            <span
              key={`${ev.span}-label`}
              className={`py-[3px] font-display text-[0.8rem] tabular-nums ${
                ongoing ? "text-ink" : "text-ink-2"
              }`}
            >
              {ev.span}
            </span>,
            <div key={`${ev.span}-bar`} className="px-9">
              <div className="relative py-[3px]">
                <span className="absolute inset-y-0 left-1/2 w-px bg-line" aria-hidden />
                <div
                  className={`relative h-3.5 ${warm ? "ml-[calc(50%+1px)]" : ""}`}
                  style={
                    warm
                      ? { width: `${width}%` }
                      : { width: `${width}%`, marginLeft: `calc(${50 - width}% - 1px)` }
                  }
                >
                  {/* Grows out from zero when the chart scrolls into view. */}
                  <span
                    className={`oni-bar absolute inset-0 ${
                      warm ? "origin-left rounded-r-[4px] bg-warm" : "origin-right rounded-l-[4px] bg-cool"
                    } ${ongoing ? "ring-1 ring-ink" : ""}`}
                    style={{ transitionDelay: `${120 + i * 55}ms` }}
                    aria-hidden
                  />
                  <span
                    className={`oni-value absolute top-1/2 -translate-y-1/2 font-display text-[0.78rem] tabular-nums whitespace-nowrap ${
                      ongoing ? "text-ink" : "text-ink-2"
                    } ${warm ? "left-full ml-2" : "right-full mr-2 text-right"}`}
                    style={{ transitionDelay: `${520 + i * 55}ms` }}
                  >
                    {signed(ev.peak)}
                    {ongoing ? " so far" : ""}
                  </span>
                </div>
              </div>
            </div>,
          ];
        })}
      </div>

      <p className="mt-5 max-w-[60ch] text-[0.9rem] leading-relaxed text-ink-3">
        Peak three-month Oceanic Niño Index for each event, from the NOAA Climate Prediction
        Center. The index is re-baselined every five years, so older values shift a little between
        published versions.
        {current ? " The last row is the event now underway, and has not peaked yet." : ""}
      </p>
    </figure>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import GlobeCanvas, { type GlobeMode } from "@/components/globe-canvas";
import { usePacific } from "@/components/pacific-state";
import ReadoutGrid from "@/components/readout-grid";
import { classify, signed } from "@/lib/enso";
import { ANOM_MAX, ANOM_RAMP_CSS, TEMP_RAMP_CSS } from "@/lib/globe";
import { type LiveData, windFromObserved } from "@/lib/live";
import { Bamboo, SakuraBranch } from "@/components/garden";

const MODES: Array<{ id: GlobeMode; label: string; lo: string; hi: string; ramp: string }> = [
  { id: "temperature", label: "Temperature", lo: "−2 °C", hi: "30 °C", ramp: TEMP_RAMP_CSS },
  {
    id: "anomaly",
    label: "Difference from normal",
    lo: `−${ANOM_MAX} °C`,
    hi: `+${ANOM_MAX} °C`,
    ramp: ANOM_RAMP_CSS,
  },
];

function formatDay(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

/** Today's Pacific in one sentence, or null until there is something to say. */
function today(live: LiveData): React.ReactNode {
  const anom = live.weekly?.nino34 ?? live.oni?.latest.anom;
  if (anom === undefined) return null;
  const { phase, label } = classify(anom);
  const strength = label.replace(phase, "").trim().toLowerCase();
  const state =
    phase === "Neutral" ? "sitting in neutral" : `in a ${strength} ${phase}`;

  let wind: React.ReactNode = null;
  if (live.wind) {
    const { speed, anom: windAnom } = live.wind;
    wind =
      speed < 0 ? (
        <>, and the trade winds over the central Pacific are blowing backwards</>
      ) : Math.abs(windAnom) >= 2 ? (
        <>
          , and the central Pacific trade winds are{" "}
          <span className="text-ink">{Math.abs(windAnom).toFixed(1)} m/s</span>{" "}
          {windAnom < 0 ? "weaker" : "stronger"} than usual
        </>
      ) : (
        <>, with the trade winds close to normal</>
      );
  }

  return (
    <>
      Right now the real Pacific is{" "}
      <span className={phase === "El Niño" ? "text-warm-ink" : phase === "La Niña" ? "text-cool-ink" : "text-ink"}>
        {state}
      </span>
      . Niño 3.4 is <span className="text-ink tabular-nums">{signed(anom)} °C</span> off normal
      {wind}.
    </>
  );
}

/** A pair or trio of wooden blocks pegged together; the pressed one is charred. */
function Kumi<T extends string>({
  options,
  value,
  onChange,
  disabled,
  label,
}: {
  options: Array<{ id: T; label: string }>;
  /** null when nothing matches, e.g. the slider sits between presets. */
  value: T | null;
  onChange: (v: T) => void;
  disabled?: (id: T) => boolean;
  label: string;
}) {
  return (
    <div className="kumi" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          disabled={disabled?.(o.id)}
          onClick={() => onChange(o.id)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export default function Explorer() {
  const { state, setState, cycling, toggleCycle, live, liveStatus, source, setSource } =
    usePacific();
  const [mode, setMode] = useState<GlobeMode>("temperature");
  const active = MODES.find((m) => m.id === mode)!;

  const grid = live?.grid ?? null;
  const showingLive = source === "live" && grid !== null;
  const canGoLive = liveStatus === "ready" && grid !== null;
  const wind = showingLive && live?.wind ? windFromObserved(live.wind.speed) : null;
  const sentence = live ? today(live) : null;

  // Scroll progress through the pinned hero, written straight to a CSS
  // variable so the title and panels move without re-rendering React.
  const stage = useRef<HTMLElement>(null);
  const [play, setPlay] = useState(false);
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    // Must match the `stage` variant in globals.css.
    const pinned = window.matchMedia("(min-width: 80rem) and (min-height: 42rem)");
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const span = r.height - window.innerHeight;
      const p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
      el.style.setProperty("--p", p.toFixed(3));
      // Stacked, the controls arrive as soon as the title scrolls off.
      setPlay(pinned.matches ? p > 0.4 : -r.top > 120);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <section ref={stage} data-play={play} className="hero relative stage:h-[240svh]">
      <div className="relative overflow-x-clip stage:sticky stage:top-0 stage:h-svh stage:overflow-hidden">
        <SakuraBranch className="hero-decor pointer-events-none absolute -top-6 -left-10 z-20 w-[min(26rem,62vw)]" />
        <Bamboo className="hero-decor pointer-events-none absolute top-0 -right-16 hidden h-full w-48 stage:block" />

        {/* The globe holds the centre the whole way through. Stacked, it pins to
            the top so the controls below scroll under it and you can see what
            they do; pinned, this wrapper does nothing. The spacer leaves room
            for the title on first load without staying stuck above the globe. */}
        <div className="h-22 stage:hidden" />
        <div className="sticky top-0 z-10 bg-paper py-2 stage:static stage:bg-transparent stage:p-0">
          <div className="hero-globe relative mx-auto aspect-square w-[min(92vw,52svh,34rem)] stage:absolute stage:top-1/2 stage:left-1/2 stage:mt-0 stage:w-[min(80svh,56vw)]">
            <div className="globe-in h-full w-full">
              <GlobeCanvas
                state={state}
                mode={mode}
                grid={showingLive ? grid : null}
                wind={wind}
                spin={!play}
              />
            </div>
          </div>
        </div>

        <div className="hero-title pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col items-center px-5 pt-8 text-center stage:inset-0 stage:justify-center stage:pt-0">
          <h1 className="font-display leading-[0.82] font-semibold text-ink [font-stretch:125%] [text-shadow:0_1px_0_var(--color-paper),0_0_14px_rgb(251_247_230/0.75)]">
            <span className="rise-mask">
              <span className="rise text-[clamp(1.4rem,2.6vw,2.4rem)] text-ink-2">The</span>
            </span>
            <span className="rise-mask">
              <span className="rise text-[clamp(3.6rem,12vw,11rem)]" style={{ animationDelay: "120ms" }}>
                Pacific
              </span>
            </span>
            <span className="rise-mask pb-[0.1em]">
              <span
                className="rise font-body text-[clamp(3.8rem,13vw,12rem)] font-normal text-warm-ink italic [font-stretch:100%]"
                style={{ animationDelay: "240ms" }}
              >
                seesaw
              </span>
            </span>
          </h1>
        </div>

        <p
          className="hero-title fade-up mx-auto mt-6 max-w-[34ch] px-5 text-center text-[clamp(1.08rem,1.4vw,1.3rem)] leading-[1.5] text-ink-2 stage:absolute stage:bottom-12 stage:left-[max(2rem,calc(50%-min(40svh,28vw)-20rem))] stage:mt-0 stage:max-w-[17rem] stage:px-0 stage:text-left"
          style={{ animationDelay: "700ms" }}
        >
          Every few years the wind over the Pacific gives up, and the warm water it was holding
          slides back east. That is El Niño.
        </p>

        <p
          className="hero-title fade-up mt-8 flex flex-col items-center gap-1 font-display text-[0.92rem] font-semibold text-ink stage:absolute stage:inset-x-0 stage:bottom-5 stage:mt-0"
          style={{ animationDelay: "1300ms" }}
        >
          Scroll to take the controls
          <svg viewBox="0 0 24 28" className="cue-arrow h-7 w-6" aria-hidden>
            <path d="M12 2 L12 22" stroke="var(--color-bamboo-dark)" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M5 15 L12 23 L19 15" fill="none" stroke="var(--color-bamboo-dark)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </p>

        {/* Stacked: the two panels side by side. Pinned: the wrapper dissolves. */}
        <div className="mx-auto grid max-w-5xl gap-x-12 md:grid-cols-2 stage:contents">
          {/* Left: the controls. They slide in once the title has lifted away. */}
          <div className="hero-panel relative stage:z-10 mx-auto mt-10 flex max-w-md flex-col gap-6 px-5 stage:absolute stage:top-1/2 stage:left-[max(2rem,calc(50%-min(40svh,28vw)-22rem))] stage:mt-0 stage:w-[19rem] stage:px-0">
            <p className="font-display text-[1.05rem] leading-snug font-semibold text-ink">
              Drag the globe. Then push the ocean.
            </p>
            <Kumi
              label="Pacific state"
              options={[
                { id: "-1", label: "La Niña" },
                { id: "0", label: "Neutral" },
                { id: "1", label: "El Niño" },
              ]}
              value={(["-1", "0", "1"] as const).find((v) => Math.abs(state - Number(v)) < 0.02) ?? null}
              onChange={(v) => setState(Number(v))}
            />
            <label className="block">
              <input
                type="range"
                min={-1}
                max={1}
                step={0.01}
                value={state}
                onChange={(ev) => setState(Number(ev.target.value))}
                aria-label="Pacific state, from La Niña through neutral to El Niño"
                className="rail"
              />
              <span className="sashigane" aria-hidden />
              <span className="mt-1 flex justify-between font-display text-[0.75rem] text-ink-3">
                <span>colder</span>
                <span>{showingLive ? "where the real ocean sits" : "warmer"}</span>
              </span>
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" aria-pressed={cycling} onClick={toggleCycle} className="block-btn">
                {cycling ? "Stop the cycle" : "Run the cycle"}
              </button>
              <Kumi
                label="Data source"
                options={[
                  { id: "model", label: "Model" },
                  { id: "live", label: "Observed" },
                ]}
                value={source}
                onChange={setSource}
                disabled={(id) => id === "live" && !canGoLive}
              />
            </div>
            <p className="text-[0.88rem] leading-snug text-ink-3">
              {showingLive && grid ? (
                <>
                  Real sea temperature from {formatDay(grid.observedAt)}.{" "}
                  {live?.wind
                    ? `Wind arrows follow NOAA's trade wind index for ${live.wind.month}. The rain is still the model.`
                    : "The winds and rain on top are still the model."}
                </>
              ) : liveStatus === "loading" ? (
                <>Fetching today&apos;s ocean…</>
              ) : liveStatus === "unavailable" ? (
                <>NOAA isn&apos;t answering right now. The model still works.</>
              ) : (
                <>This is a model you drive. Switch to Observed for the real thing.</>
              )}
            </p>
          </div>

          {/* Right: what the ocean is doing, hung like wooden name plates. */}
          <div className="hero-panel relative stage:z-10 mx-auto mt-10 max-w-md px-5 pb-16 stage:absolute stage:top-1/2 stage:right-[max(2rem,calc(50%-min(40svh,28vw)-24rem))] stage:mt-0 stage:w-[21rem] stage:px-0 stage:pb-0">
            {sentence ? (
              <p className="mb-5 border-l-2 border-warm pl-3 text-[0.98rem] leading-[1.5] text-ink-2">
                {sentence}
              </p>
            ) : null}
            <ReadoutGrid state={state} />
            <div className="mt-5">
              <Kumi
                label="Colour the globe by"
                options={MODES.map((m) => ({ id: m.id, label: m.id === "anomaly" ? "Difference" : m.label }))}
                value={mode}
                onChange={setMode}
              />
              <div className="mt-2 flex items-center gap-2 font-display text-[0.72rem] text-ink-3">
                <span>{active.lo}</span>
                <span className="h-2 flex-1 rounded-[1px]" style={{ background: active.ramp }} />
                <span>{active.hi}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

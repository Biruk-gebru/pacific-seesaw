"use client";

import PacificCanvas from "@/components/pacific-canvas";
import { usePacific } from "@/components/pacific-state";
import { anomaly, classify, signed } from "@/lib/enso";

const PRESETS: Array<{ label: string; value: number }> = [
  { label: "La Niña", value: -1 },
  { label: "Neutral", value: 0 },
  { label: "El Niño", value: 1 },
];

/**
 * The slice along the equator, pinned beside the story. The beats scrolling
 * past drive it; the presets are there for anyone who wants to stop and poke.
 */
export default function CrossSection() {
  const { state, setState } = usePacific();
  const a = anomaly(state);
  const { phase, label } = classify(a);
  const tone = phase === "El Niño" ? "text-warm-ink" : phase === "La Niña" ? "text-cool-ink" : "text-ink";

  return (
    <figure className="flex h-full flex-col gap-3 px-5 py-4 sm:px-8 lg:justify-center lg:py-10">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <p
          aria-live="polite"
          className={`font-display text-[clamp(1.3rem,2.4vw,2.1rem)] leading-none font-semibold transition-colors duration-500 [font-stretch:118%] ${tone}`}
        >
          {label}
          <span className="ml-3 align-middle font-body text-[0.95rem] font-normal text-ink-3 tabular-nums">
            {signed(a)} °C in Niño 3.4
          </span>
        </p>
        <div className="flex gap-4">
          {PRESETS.map((p) => {
            const on = Math.abs(state - p.value) < 0.02;
            return (
              <button
                key={p.label}
                type="button"
                aria-pressed={on}
                onClick={() => setState(p.value)}
                className={`font-display text-[0.82rem] transition-colors duration-150 ${
                  on ? "text-ink" : "text-ink-3 hover:text-ink-2"
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>
      <div className="min-h-0 flex-1 lg:max-h-[36rem] lg:flex-none lg:basis-[min(36rem,62svh)]">
        <PacificCanvas state={state} />
      </div>
      <figcaption className="text-[0.88rem] leading-snug text-ink-3 max-lg:hidden">
        A slice along the equator, Indonesia on the left, Peru on the right. The thermocline is
        100 metres down, so the globe can&apos;t show it.
      </figcaption>
    </figure>
  );
}

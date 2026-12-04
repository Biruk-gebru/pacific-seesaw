import Beat from "@/components/beat";
import CrossSection from "@/components/cross-section";
import Explorer from "@/components/explorer";
import { Bamboo, Petals } from "@/components/garden";
import { Gears, ShishiOdoshi } from "@/components/karakuri";
import { PacificStateProvider } from "@/components/pacific-state";
import OniChart from "@/components/oni-chart";
import Reveal from "@/components/reveal";

const EL_NINO = [
  ["Indonesia, Malaysia, eastern Australia", "Drought and bushfires. Their rain is falling on open ocean instead."],
  ["Peru and Ecuador", "Floods on a desert coast, and the fish leave when the nutrients stop rising."],
  ["India and the Sahel", "A weaker monsoon more often than not."],
  ["Southern Africa", "Less summer rain. Maize feels it first."],
  ["Southern United States", "Wetter and stormier from California to the Gulf, with milder winters further north."],
  ["The Atlantic", "Fewer hurricanes. Winds high up tear storms apart before they grow."],
  ["The whole planet", "About 0.1 to 0.2 °C warmer for a year, as the ocean hands its heat to the air."],
];

const LA_NINA = [
  ["Australia and Indonesia", "Heavy rain and floods. In 2010 and 2011 much of Queensland went under water."],
  ["Peru and Ecuador", "Cold, rich water and good fishing years."],
  ["East Africa", "Rainy seasons that fail, sometimes several in a row."],
  ["Southern United States", "Dry. The southwest's drought years line up with La Niña again and again."],
  ["The Atlantic", "More hurricanes, with less wind shear to stop them."],
  ["The whole planet", "A little cooler, as the ocean takes some heat back."],
];

/** Set in ink on a flat block of the phase's own colour. */
function Impacts({ rows }: { rows: string[][] }) {
  return (
    <dl>
      {rows.map(([place, effect]) => (
        <div key={place} className="break-inside-avoid pb-5">
          <dt className="font-display text-[0.95rem] font-semibold text-ink">
            <span className="mr-2.5 inline-block h-2 w-2 bg-ink align-middle" aria-hidden />
            {place}
          </dt>
          <dd className="text-[0.98rem] leading-relaxed text-ink">{effect}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A chapter's number and title, the number hung out in the left margin. */
function ChapterHead({ n, title, tone = "text-bamboo" }: { n: string; title: string; tone?: string }) {
  return (
    <Reveal className="mb-10 lg:col-span-12 lg:grid lg:grid-cols-12 lg:gap-x-8">
      <span
        className={`block font-display text-[clamp(4.5rem,11vw,9.5rem)] leading-[0.8] font-semibold tabular-nums [font-stretch:125%] lg:col-span-3 lg:text-right ${tone}`}
        aria-hidden
      >
        {n}
      </span>
      <h2 className="mt-3 max-w-[16ch] font-display text-[clamp(2.2rem,5.4vw,4.6rem)] leading-[0.95] font-semibold text-balance text-ink [font-stretch:115%] lg:col-span-9 lg:mt-0 lg:self-end">
        {title}
      </h2>
    </Reveal>
  );
}

/** An oversized number set in the margin beside the paragraph it belongs to. */
function Figure({
  value,
  children,
  tone = "text-ink",
}: {
  value: string;
  children: React.ReactNode;
  tone?: string;
}) {
  return (
    <Reveal className="my-10 lg:my-0" delay={150}>
      <p
        className={`font-display text-[clamp(3rem,4.6vw,4.6rem)] leading-[0.9] font-semibold tabular-nums [font-stretch:118%] ${tone}`}
      >
        {value}
      </p>
      <p className="mt-3 max-w-[24ch] text-[0.98rem] leading-snug text-ink-2 italic">{children}</p>
    </Reveal>
  );
}

const WRAP = "mx-auto max-w-[92rem] px-5 sm:px-8";
const GRID = "lg:grid lg:grid-cols-12 lg:gap-x-8";
const BEAT = "flex flex-col justify-center py-16";
const SAID = "font-display text-[clamp(1.5rem,2.6vw,2.2rem)] leading-[1.15] font-semibold text-ink [font-stretch:112%]";

export default function Home() {
  return (
    <PacificStateProvider>
      <main className="overflow-x-clip">
        <Explorer />

        {/* 1. The wind. */}
        <section className={`relative ${WRAP} ${GRID} py-24 sm:py-36`}>
          <ChapterHead n="1" title="Start with the wind" />
          <div className="read lg:col-span-6 lg:col-start-4">
            <Reveal>
              <p>
                Near the equator the sun heats the air hardest. That air rises, drifts toward the
                poles, sinks around 30 degrees north and south, and flows back along the sea. The
                Earth&apos;s spin bends it on the way, so it arrives blowing from{" "}
                <strong>east to west</strong>. These are the trade winds.
              </p>
            </Reveal>
            <Reveal>
              <p className={`!max-w-[24ch] pt-6 ${SAID}`}>
                They push on the sea every day, across the whole width of the Pacific.
              </p>
              <p className="text-[1.15rem] text-ink-2">
                They are the little arrows on the globe at the top. Scroll back up and watch them
                run west.
              </p>
            </Reveal>
          </div>
          <div className="lg:col-span-3 lg:self-end">
            <Figure value="15,000 km">of open water the trades cross without a break</Figure>
          </div>
        </section>

        {/* 2. The hill. The slice pins on the left while the story scrolls. */}
        <section className={`${WRAP} pb-12`}>
          <ChapterHead n="2" title="The wind builds a hill" />
        </section>
        <section className="relative lg:grid lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <div className="sticky top-0 z-20 h-[50svh] border-b border-line bg-paper lg:h-svh lg:border-b-0">
            <CrossSection />
          </div>
          <div className="read px-5 sm:px-8 lg:pr-16">
            <Beat state={0} className={`min-h-[70svh] ${BEAT}`}>
              <p>
                Push water west for long enough and it piles up. In the slice of ocean pinned beside
                this text, the red layer is that warm water, bunched up against Indonesia.
              </p>
              <p className="font-display text-[clamp(3.5rem,7vw,6.5rem)] leading-none font-semibold text-ink [font-stretch:118%]">
                ½ m
              </p>
              <p className="text-ink-2 italic">
                That is how much higher the sea stands at Indonesia than at Ecuador. The pool
                there is 29 to 30 °C, the warmest big patch of ocean on Earth.
              </p>
            </Beat>
            <Beat state={-0.35} className={`min-h-[70svh] ${BEAT}`}>
              <p>
                Water that leaves the east has to be replaced. Cold water climbs up from a few
                hundred metres down, full of nutrients. You can see the blue arrows bringing it up
                off Peru. That <em className="term">upwelling</em> is why the sea there is cold for
                the tropics, and why that one stretch of coast had the biggest fishery in the
                world.
              </p>
            </Beat>
            <Beat state={0} className={`min-h-[80svh] ${BEAT}`}>
              <p>
                The pale line between the warm layer and the cold water under it is the{" "}
                <em className="term">thermocline</em>. It sits deep in the west and shallow in the
                east, so it slopes.
              </p>
              <p className={SAID}>Keep an eye on that slope. The rest of the story is about it.</p>
            </Beat>
          </div>
        </section>

        {/* 3. The loop, as two wooden gears that turn each other. */}
        <section className="relative overflow-hidden bg-wash py-24 sm:py-36">
          <Bamboo className="pointer-events-none absolute top-0 -left-20 hidden h-full w-48 lg:block" />
          <div className={`${WRAP} ${GRID} items-center`}>
            <div className="read lg:col-span-5 lg:col-start-2">
              <Reveal>
                <span
                  className="block font-display text-[clamp(4.5rem,11vw,9.5rem)] leading-[0.8] font-semibold text-bamboo [font-stretch:125%]"
                  aria-hidden
                >
                  3
                </span>
                <h2 className="mt-3 !mb-8 font-display !text-[clamp(2.2rem,5.4vw,4.6rem)] !leading-[0.95] text-ink [font-stretch:115%]">
                  Why it keeps itself going
                </h2>
              </Reveal>
              <Reveal>
                <p className="text-[1.2rem] leading-[1.5] text-ink">
                  The wind piles up the warm water. The warm water heats the air above it, the air
                  rises, and more air rushes in along the sea to fill the gap. That inflow is the
                  trade wind. Each one keeps the other turning, like these two gears.
                </p>
                <p>
                  The Norwegian meteorologist Jacob Bjerknes worked this out in 1969, so it is
                  called the <em className="term">Bjerknes feedback</em>. Gears will turn either
                  way. Lean the loop toward stronger wind and it runs into a cold phase. Lean it
                  toward weaker wind and it runs into a warm one. Try both with the blocks under
                  the gears.
                </p>
              </Reveal>
            </div>
            <Reveal className="mt-12 lg:col-span-5 lg:mt-0" delay={200}>
              <Gears />
            </Reveal>
          </div>
        </section>

        {/* 4. The flip. Same slice, now pinned on the right, and the story pushes it hard. */}
        <section className={`${WRAP} pt-24 pb-12 sm:pt-36`}>
          <ChapterHead n="4" title="The flip" tone="text-warm-ink" />
        </section>
        <section className="relative lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <div className="sticky top-0 z-20 h-[50svh] border-b border-line bg-paper lg:order-2 lg:h-svh lg:border-b-0">
            <CrossSection />
          </div>
          <div className="read px-5 sm:px-8 lg:order-1 lg:pl-16">
            <Beat state={0.2} className={`min-h-[70svh] ${BEAT}`}>
              <p>
                Every few years, usually late in the year, the trades go slack. It can start
                small: a week or two of wind blowing the wrong way near Indonesia.
              </p>
            </Beat>
            <Beat state={0.6} className={`min-h-[80svh] ${BEAT}`}>
              <p>
                With nothing holding it, the hill of warm water slides back east. It travels as a
                slow bulge under the surface called a <em className="term">Kelvin wave</em>, and
                takes two or three months to cross.
              </p>
              <p>
                Watch the slope in the slice flatten as it lands. Off Peru the thermocline sinks
                from about 50 metres to 120, and the upwelling starts bringing up warm water
                instead of cold.
              </p>
            </Beat>
            <Beat state={1} className={`min-h-[90svh] ${BEAT}`}>
              <p>
                Now the gears turn the other way. Warm water in the middle of the ocean drags the
                rising air and the rain east with it. The trades weaken again, and the east warms
                again.
              </p>
              <p className="!mt-4 !max-w-[11ch] font-display text-[clamp(2.8rem,6vw,5.6rem)] leading-[0.92] font-semibold text-warm-ink [font-stretch:118%]">
                That runaway is El Niño.
              </p>
              <p className="text-ink-2 italic">
                It peaks around December, which is why Peruvian fishermen named it after the
                Christ child.
              </p>
            </Beat>
            <Beat state={-1} className={`min-h-[80svh] ${BEAT}`}>
              <p>
                Turn the gears the other way and you get stronger trades, a steeper slope, a
                colder east and more rain over Indonesia.
              </p>
              <p className="!max-w-[11ch] font-display text-[clamp(2.4rem,5vw,4.6rem)] leading-[0.92] font-semibold text-cool-ink [font-stretch:118%]">
                That is La Niña.
              </p>
              <p>
                The two, plus the calm years between them, are called{" "}
                <em className="term">ENSO</em>: the El Niño Southern Oscillation.
              </p>
            </Beat>
            <Beat state={0.55} className={`min-h-[80svh] ${BEAT}`}>
              <h3 className="!text-[1.6rem] !leading-tight">Why it ends</h3>
              <p>
                El Niño uses up its own fuel. The heat that was stored in the west spreads east,
                then leaks away toward the poles. The warm layer ends up thinner than it started.
              </p>
            </Beat>
            <Beat state={-0.45} className={`min-h-[80svh] ${BEAT}`}>
              <p>
                The gears still mesh, but there is nothing left for them to push. The ocean drops
                back through neutral, usually swings on into La Niña, and spends a year or two
                building the warm pool up again.
              </p>
              <p>
                Then it tips again. The bamboo below keeps the same kind of time, every{" "}
                <strong>two to seven years</strong>.
              </p>
            </Beat>
          </div>
        </section>

        {/* The shishi-odoshi: the whole cycle as one garden toy. */}
        <section className="relative overflow-hidden bg-sakura px-5 py-24 sm:px-8 sm:py-32">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-full" aria-hidden>
            <Petals count={6} />
          </div>
          <div className={`relative mx-auto max-w-[92rem] ${GRID} items-center`}>
            <Reveal className="lg:col-span-6">
              <ShishiOdoshi className="w-full max-w-[38rem]" />
            </Reveal>
            <Reveal className="mt-10 lg:col-span-6 lg:mt-0" delay={150}>
              <p className="max-w-[20ch] font-display text-[clamp(2rem,4.4vw,3.8rem)] leading-[1] font-semibold text-balance text-ink [font-stretch:115%]">
                It fills slowly, tips all at once, and swings back to fill again.
              </p>
              <p className="mt-6 max-w-[40ch] text-[1.15rem] leading-[1.55] text-ink-2">
                That is a shishi-odoshi, a bamboo arm from Japanese gardens. ENSO runs on the
                same rhythm: years of warm water piling up in the west, then one quick spill east.
                The ocean sets the pace because it holds on to heat for years. The air forgets
                everything inside a week.
              </p>
            </Reveal>
          </div>
        </section>

        {/* 5. Measuring. */}
        <section className={`${WRAP} ${GRID} py-24 sm:py-36`}>
          <ChapterHead n="5" title="How anyone knows which phase it is" />
          <div className="read lg:col-span-6 lg:col-start-4">
            <Reveal>
              <p>
                Forecasters watch one patch of ocean, 5°N to 5°S and 170°W to 120°W. It is called{" "}
                <em className="term">Niño 3.4</em>, and it is the dashed box on the globe at the
                top. They compare its temperature with the 30-year average for that time of year
                and smooth the result over three months. That number is the{" "}
                <em className="term">Oceanic Niño Index</em>.
              </p>
            </Reveal>
            <Reveal>
              <p>
                When it stays at <strong>+0.5 °C or more for five overlapping seasons</strong>,
                NOAA calls it an El Niño. At −0.5 °C or below, it is a La Niña. Each half degree
                past that is a step up in strength: moderate at 1.0, strong at 1.5, very strong
                at 2.0. The readings come from buoys moored along the equator since the 1980s and
                from satellites that measure the height of the sea.
              </p>
              <p>Every bar below is one event. The last one is happening now.</p>
            </Reveal>
          </div>
          <div className="lg:col-span-3 lg:self-start lg:pt-2">
            <Figure value="+0.5 °C" tone="text-warm-ink">
              for five seasons running, and it counts as El Niño
            </Figure>
          </div>
          <Reveal className="mt-16 lg:col-span-9 lg:col-start-3">
            <OniChart />
          </Reveal>
        </section>

        {/* 6. Who it touches. Two flat blocks, sized by how much each phase does. */}
        <section>
          <div className={`${WRAP} ${GRID} pb-16`}>
            <ChapterHead n="6" title="What it does to the rest of us" />
            <Reveal className="read lg:col-span-6 lg:col-start-4">
              <p className="text-[1.2rem] leading-[1.5]">
                Move the planet&apos;s biggest heat source a few thousand kilometres east and the
                weather everywhere rearranges around it. The jet streams shift, and the storm
                tracks follow them.
              </p>
            </Reveal>
          </div>

          <div className="grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            <div className="bg-warm px-5 py-14 sm:px-8 lg:py-20 lg:pl-[max(2rem,calc((100vw-92rem)/2+2rem))]">
              <Reveal>
                <h3 className="mb-10 max-w-[10ch] font-display text-[clamp(2.2rem,4.4vw,3.8rem)] leading-[0.95] font-semibold text-ink [font-stretch:115%]">
                  In an El Niño year
                </h3>
                <div className="lg:columns-2 lg:gap-10">
                  <Impacts rows={EL_NINO} />
                </div>
              </Reveal>
            </div>
            <div className="bg-cool px-5 py-14 sm:px-8 lg:py-20">
              <Reveal delay={150}>
                <h3 className="mb-10 max-w-[10ch] font-display text-[clamp(2.2rem,4.4vw,3.8rem)] leading-[0.95] font-semibold text-ink [font-stretch:115%]">
                  In a La Niña year
                </h3>
                <Impacts rows={LA_NINA} />
              </Reveal>
            </div>
          </div>

          <div className={`${WRAP} ${GRID} py-20 sm:py-28`}>
            <Reveal className="lg:col-span-8 lg:col-start-4">
              <p className={SAID}>
                Read those lists as odds. ENSO can&apos;t tell you if it will rain on a Tuesday in
                Nairobi.
              </p>
              <p className="mt-5 max-w-[60ch] text-[1.15rem] leading-[1.6] text-ink-2">
                What it does is tilt a whole season, months ahead. That head start is why farmers,
                reservoir managers, insurers and famine early-warning teams all watch the number in
                the chart above.
              </p>
            </Reveal>
          </div>
        </section>

        {/* 7. Common mix-ups, each set large with the answer beside it. */}
        <section className={`${WRAP} ${GRID} pb-28 sm:pb-40`}>
          <ChapterHead n="7" title="Three things people get wrong" />
          {[
            [
              "It isn't climate change.",
              "ENSO is thousands of years old. Corals and lake mud recorded it long before factories. It does now ride on a warmer baseline, so each strong El Niño sets a heat record the last one couldn't reach. That happened in 2016 and again in 2024.",
            ],
            [
              "It isn't a guarantee.",
              "Two El Niños of the same size can bring different winters. Where the warm patch sits, near the Date Line or right off South America, matters as much as how big it is.",
            ],
            [
              "It isn't working alone.",
              "The Indian Ocean Dipole and the Madden-Julian Oscillation are moving at the same time. Sometimes they push the same way as ENSO, and sometimes they cancel it out.",
            ],
          ].map(([claim, reason], i) => (
            <Reveal
              key={claim}
              className={`mt-14 lg:col-span-9 lg:grid lg:grid-cols-9 lg:gap-x-8 ${
                i === 1 ? "lg:col-start-4" : "lg:col-start-3"
              }`}
            >
              <p className="font-display text-[clamp(1.8rem,3.4vw,3rem)] leading-[1.02] font-semibold text-ink [font-stretch:112%] lg:col-span-4">
                {claim}
              </p>
              <p className="mt-3 text-[1.05rem] leading-[1.65] text-ink-2 lg:col-span-5 lg:mt-1">
                {reason}
              </p>
            </Reveal>
          ))}
        </section>

        <footer>
          {/* Wada 320 in a strip; the fourth colour is the page itself. */}
          <div className="flex h-2" aria-hidden>
            <span className="flex-[2] bg-bamboo" />
            <span className="flex-1 bg-cool" />
            <span className="flex-1 bg-warm" />
          </div>
          <div className="bg-wash px-5 py-10 sm:px-8">
            <div className="mx-auto max-w-[72ch] space-y-2 text-[0.88rem] leading-relaxed text-ink-2">
              <p>
                This is a teaching model. The physics is standard, but the drawings exaggerate the
                shapes so you can see them.
              </p>
              <p>
                Index values, thresholds and regional effects come from the NOAA Climate
                Prediction Center, the NOAA PMEL TAO project and the Australian Bureau of
                Meteorology.
              </p>
              <p>
                The Observed view pulls five feeds live from NOAA, and none of them need a key:
                the monthly Oceanic Niño Index, the weekly Niño region temperatures, the daily
                sea surface temperature grid, the central Pacific trade wind index and the
                Southern Oscillation Index. Each is cached for six hours. In that view the wind
                arrows follow the measured trades. The rain is always the model.
              </p>
              <p>
                The colours are combination 320 from Sanzo Wada&apos;s{" "}
                <em>A Dictionary of Color Combinations</em>: Sulpher Yellow, Oil Green, Coral Red
                and Light Glaucous Blue.
              </p>
            </div>
          </div>
        </footer>
      </main>
    </PacificStateProvider>
  );
}

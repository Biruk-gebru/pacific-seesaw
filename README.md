# The Pacific seesaw

I built this to understand what is actually happening during an El Niño. It
starts from the trade winds and works forward one step at a time, until the
whole cycle hangs together.

Live at **[seesaw.birukjember.tech](https://seesaw.birukjember.tech)**.

![The opening screen: the title set over a globe of the Pacific, with sakura in one corner and bamboo in the other](docs/hero.jpg)

The page opens on a globe of the Pacific turning slowly under the title.
Scroll and it settles on the ocean, and the controls come in: push the water
between La Niña and El Niño, or switch to Observed to see the real sea this
week. After that come seven short chapters, with a slice of the ocean that
moves as you read.

![Observed mode: the real sea temperature anomaly on the globe, with live readings for Niño 3.4, the trade winds and the Southern Oscillation beside it](docs/observed.jpg)

Observed mode on 5 December 2026, in the middle of a very strong El Niño. The
warm tongue off South America is NOAA's own measurement, and the trade winds
over the central Pacific were blowing backwards.

## Running it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
npm run lint
```

## Deploying

It is a stock Next.js app with no environment variables. The one server route
only fetches public NOAA data, so Vercel needs no configuration:

```bash
npx vercel          # preview
npx vercel --prod   # production
```

## How it is put together

`lib/enso.ts` holds the model. Every function takes one number, `e`, running
from −1 for a strong La Niña through 0 to +1 for a strong El Niño, and returns
sea surface temperature, thermocline depth, trade wind strength, upwelling, or
where the rain sits. Nothing else in the project does physics.

`lib/globe.ts` spreads that same model over a sphere: the Pacific pattern is
the real subject, and the rest of the world ocean is a plain function of
latitude so the globe reads as a globe. It also carries a hand-rolled inverse
orthographic projection, because that one runs per pixel per frame.

`components/globe-canvas.tsx` paints the globe. The temperature field goes into
a small offscreen raster that is upscaled under a circular clip. The field is
smooth, so nobody notices, and it keeps the per-pixel loop cheap. Coastlines
and the Niño 3.4 box go through d3-geo. Drag it, or use the arrow keys.

`components/pacific-canvas.tsx` is the cross-section, which the globe cannot
replace: the thermocline is 100 metres down. It lives beside the paragraph that
explains the tilt.

`components/pacific-state.tsx` holds the one number both views read, so the
globe, the cross-section, the readouts and the slider never disagree.

The colours are one combination from Sanzo Wada's *A Dictionary of Color
Combinations*, no. 320: Sulpher Yellow for the paper and, shaded, the hinoki
wood of the controls; Oil Green for bamboo, land and the ink; Coral Red for El
Niño and, tinted, sakura; Light Glaucous Blue for La Niña. Every other colour,
including both temperature ramps, is a tint or shade of those four, with the
text versions darkened until they pass WCAG AA. They live in the `@theme` block
of `app/globals.css`, and `lib/palette.ts` mirrors them for the canvases.

The controls are styled as joinery: hinoki blocks joined by pegged seams, a
grooved rail with a sliding block for the slider, ruler marks under it, and
readings on wooden name plates. A pressed block turns charred dark, like
yakisugi, so its state reads without colour.

Fonts are vendored in `app/fonts`. Next 16's Turbopack font loader could not
fetch from Google on a cold cache here, which would have broken CI builds.
`public/land-110m.json` is the 110m land outline from the `world-atlas`
package, copied in so the globe has no runtime download beyond its own origin.

## Live data

`app/api/pacific/route.ts` fetches five things from NOAA and hands the client
one compact payload. None of them needs an API key:

| Source | What it gives | Updated |
|---|---|---|
| `cpc.ncep.noaa.gov/data/indices/oni.ascii.txt` | the monthly Oceanic Niño Index back to 1950 | monthly |
| `cpc.ncep.noaa.gov/data/indices/wksst9120.for` | this week's four Niño region anomalies | weekly |
| `upwell.pfeg.noaa.gov/erddap` (OISST v2.1) | the daily quarter-degree global SST and anomaly grid | daily |
| `cpc.ncep.noaa.gov/data/indices/cpac850` | the 850 mb trade wind over the central Pacific, and its anomaly | monthly |
| `cpc.ncep.noaa.gov/data/indices/soi` | the standardized Southern Oscillation Index | monthly |

The grid is thinned to 2° server-side, which is finer than the globe can draw,
and values are sent as tenths of a degree in flat arrays. Upstream responses
are cached for six hours; the route itself is dynamic so the cache does the
work rather than the build.

Every source is wrapped in `Promise.allSettled`. If NOAA is down or slow,
whatever arrived still renders and the Observed button stays disabled rather
than the page breaking.

In the observed view the wind arrows on the globe follow the measured trade
wind, scaled so the 1991-2020 mean of 8.1 m/s draws like the model's neutral.
The rain is the only thing drawn over the ocean that stays modelled. The hero
also writes one sentence from the live numbers, so the page opens on what the
Pacific is doing this week.

## The story

The hero is a pinned stage on wide screens. The globe spins slowly under the
title; scrolling lifts the title away, the globe settles on the Pacific, and
the controls slide in either side. `--p` on the section carries the scroll
progress, so that motion is CSS and React doesn't re-render per frame.

After that come seven chapters. Two of them pin the cross-section beside the
text: each paragraph is a `Beat` (`components/beat.tsx`) carrying a state, and
when it crosses the middle of the screen it moves the ocean there. The
feedback loop is a pair of meshing wooden gears (`components/karakuri.tsx`)
that turn whichever way the ocean leans, with buttons to lean it. The
recharge-and-spill rhythm is a shishi-odoshi drawn in SVG and animated in CSS.
Bamboo and sakura in `components/garden.tsx` are decoration only.

All motion lives in `app/globals.css` and collapses to nothing under
`prefers-reduced-motion`.

## Accuracy

Depths and temperatures are in the right range and the index thresholds are
NOAA's real ones, but the geometry of the drawing is exaggerated so the
mechanism reads at a glance. The ONI values are the published peaks for each
event, rounded to 0.1.

Sources: NOAA Climate Prediction Center, NOAA PSL/NCEI OISST, NOAA PMEL TAO
project, Australian Bureau of Meteorology.

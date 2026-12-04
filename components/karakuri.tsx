"use client";

import { useEffect, useRef } from "react";
import { usePacific } from "@/components/pacific-state";
import { classify, anomaly } from "@/lib/enso";

/** Outline of a spur gear with `n` teeth, centred on the origin. */
function gearPath(n: number, pitch: number, module: number): string {
  const outer = pitch + module;
  const root = pitch - 1.25 * module;
  const step = (Math.PI * 2) / n;
  const pts: string[] = [];
  for (let i = 0; i < n; i++) {
    const a = i * step;
    // Root, flank up, flat top, flank down: a trapezoid tooth.
    for (const [f, r] of [
      [0, root],
      [0.18, root],
      [0.3, outer],
      [0.58, outer],
      [0.7, root],
    ] as const) {
      const t = a + f * step;
      pts.push(`${(Math.cos(t) * r).toFixed(1)} ${(Math.sin(t) * r).toFixed(1)}`);
    }
  }
  return `M ${pts.join(" L ")} Z`;
}

const M = 9;
const A = { n: 12, x: 150, y: 150 };
const B = { n: 18, x: 150 + (M * (12 + 18)) / 2, y: 150 };
const PITCH_A = (M * A.n) / 2;
const PITCH_B = (M * B.n) / 2;
const PATH_A = gearPath(A.n, PITCH_A, M);
const PATH_B = gearPath(B.n, PITCH_B, M);

function Gear({
  path,
  pitch,
  fill,
  innerRef,
  holes = false,
}: {
  path: string;
  pitch: number;
  fill: string;
  innerRef: React.Ref<SVGGElement>;
  holes?: boolean;
}) {
  return (
    <g ref={innerRef}>
      <path d={path} fill={fill} stroke="var(--color-ink-2)" strokeWidth="1.3" strokeLinejoin="round" />
      {/* Lightening holes, cut through the bigger wheel the way karakuri makers did. */}
      {holes
        ? [45, 135, 225, 315].map((a) => (
            <circle
              key={a}
              cx={Math.cos((a * Math.PI) / 180) * pitch * 0.48}
              cy={Math.sin((a * Math.PI) / 180) * pitch * 0.48}
              r={pitch * 0.15}
              fill="var(--color-wash)"
              stroke="var(--color-ink-2)"
              strokeWidth="1.1"
            />
          ))
        : null}
      {/* Grain: a few arcs, the way a turned wooden disc shows its rings. */}
      {(holes ? [0.72] : [0.35, 0.55, 0.72]).map((k) => (
        <circle key={k} r={pitch * k} fill="none" stroke="var(--color-seam)" strokeOpacity="0.3" strokeWidth="0.8" />
      ))}
      <circle r={pitch * 0.2} fill="var(--color-ink-2)" />
      {/* The wedge that locks the gear to its axle. */}
      <rect x={-3} y={-pitch * 0.2 - 2} width={6} height={pitch * 0.4 + 4} rx={1} fill="var(--color-wood-2)" stroke="var(--color-seam)" />
    </g>
  );
}

/**
 * The Bjerknes loop as two wooden gears: the trade wind and the warm pool,
 * each turning the other. They spin whichever way the ocean is leaning and
 * faster the further it leans. The buttons lean it.
 */
export function Gears() {
  const { state, setState } = usePacific();
  const target = useRef(state);
  const a = useRef<SVGGElement>(null);
  const b = useRef<SVGGElement>(null);

  useEffect(() => {
    target.current = state;
  }, [state]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let last = 0;
    let angle = 0;
    let speed = 0;
    const tick = (t: number) => {
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016;
      last = t;
      const e = target.current;
      // Degrees per second for the small gear. A balanced ocean still turns, slowly.
      const want = (e >= 0 ? 1 : -1) * (14 + 110 * Math.abs(e));
      speed += (want - speed) * Math.min(1, dt * 2);
      angle += speed * dt;
      a.current?.setAttribute("transform", `translate(${A.x} ${A.y}) rotate(${angle})`);
      // Meshed: opposite direction, slower by the tooth ratio, offset half a tooth.
      const angleB = -angle * (A.n / B.n) + 180 / B.n;
      b.current?.setAttribute("transform", `translate(${B.x} ${B.y}) rotate(${angleB})`);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const { phase } = classify(anomaly(state));
  const reading =
    phase === "El Niño"
      ? "Weak wind, warm east. The gears are running toward El Niño."
      : phase === "La Niña"
        ? "Strong wind, cold east. The gears are running toward La Niña."
        : "Balanced. The gears tick over slowly and hold each other in place.";

  return (
    <figure>
      <svg viewBox="0 0 450 300" shapeRendering="geometricPrecision" className="mx-auto w-full max-w-[36rem]" role="img" aria-label="Two wooden gears, the trade winds and the warm pool, turning each other.">
        <Gear innerRef={a} path={PATH_A} pitch={PITCH_A} fill="var(--color-wood)" />
        <Gear innerRef={b} path={PATH_B} pitch={PITCH_B} fill="var(--color-sakura)" holes />
        <text x={A.x} y={A.y + PITCH_A + 38} textAnchor="middle" className="fill-ink font-display text-[15px] font-semibold">
          Trade wind
        </text>
        <text x={B.x} y={B.y + PITCH_B + 30} textAnchor="middle" className="fill-ink font-display text-[15px] font-semibold">
          Warm pool
        </text>
      </svg>
      <figcaption className="mt-4 flex flex-col items-center gap-4 text-center">
        <span className="min-h-[3em] max-w-[34ch] text-[1rem] leading-snug text-ink-2" aria-live="polite">
          {reading}
        </span>
        <span className="kumi" role="group" aria-label="Lean the loop">
          <button type="button" aria-pressed={state <= -0.98} onClick={() => setState(-1)}>
            Stronger wind
          </button>
          <button type="button" aria-pressed={Math.abs(state) < 0.02} onClick={() => setState(0)}>
            Let it settle
          </button>
          <button type="button" aria-pressed={state >= 0.98} onClick={() => setState(1)}>
            Weaker wind
          </button>
        </span>
      </figcaption>
    </figure>
  );
}

const KEY = "var(--color-bamboo-dark)";
const INK_LINE = "var(--color-ink-2)";

/** A ring where one length of bamboo ends and the next begins. */
function Node({ x, y, h }: { x: number; y: number; h: number }) {
  return (
    <g>
      <rect x={x - 2.5} y={y - 1.5} width={5} height={h + 3} rx={2} fill="var(--color-bamboo)" stroke={KEY} strokeWidth="1" />
      <path d={`M ${x} ${y} L ${x} ${y + h}`} stroke={KEY} strokeWidth="0.8" />
    </g>
  );
}

/**
 * A shishi-odoshi: a bamboo arm that fills from a spout, tips, empties in a
 * rush and clacks back onto its stone. Drawn like a woodblock print, a key
 * line round everything; all the motion is CSS.
 */
export function ShishiOdoshi({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 440 290"
      className={className}
      shapeRendering="geometricPrecision"
      role="img"
      aria-label="A bamboo shishi-odoshi filling with water, tipping over and swinging back."
    >
      <defs>
        <clipPath id="tube-inside">
          <rect x="192" y="151" width="134" height="18" rx="9" />
        </clipPath>
      </defs>

      {/* The pond, with ripples where the water lands. */}
      <ellipse cx="236" cy="254" rx="200" ry="15" fill="var(--color-cool)" stroke="var(--color-cool-ink)" strokeWidth="1.3" />
      <path d="M 120 252 l 40 0 M 260 258 l 56 0 M 360 251 l 26 0" stroke="var(--color-paper)" strokeWidth="1.4" strokeLinecap="round" opacity="0.6" />
      <ellipse className="ripple" cx="324" cy="249" rx="24" ry="4" fill="none" stroke="var(--color-cool-ink)" strokeWidth="1.3" />
      <ellipse className="ripple ripple-late" cx="324" cy="249" rx="24" ry="4" fill="none" stroke="var(--color-cool-ink)" strokeWidth="1" />

      {/* The stone the arm strikes, with moss on its shoulder. */}
      <path d="M 78 248 C 74 220, 104 204, 132 210 C 154 214, 162 236, 152 248 Z" fill="var(--color-ink-3)" stroke={INK_LINE} strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M 90 222 C 102 208, 124 206, 138 212 C 126 214, 106 216, 90 222 Z" fill="var(--color-bamboo)" stroke={KEY} strokeWidth="0.8" />
      <path d="M 96 236 l 10 -4 M 128 232 l 8 3" stroke="var(--color-paper)" strokeWidth="1" opacity="0.4" strokeLinecap="round" />

      {/* Clack: three short strokes that flash when the arm lands. */}
      <g className="clack" stroke="var(--color-ink)" strokeWidth="2" strokeLinecap="round">
        <path d="M 96 186 l -8 -10" />
        <path d="M 110 180 l 0 -13" />
        <path d="M 124 186 l 8 -10" />
      </g>

      {/* The spout: a thinner pipe with a node, and its trickle. */}
      <rect x="316" y="60" width="128" height="15" rx="7.5" fill="var(--color-bamboo)" stroke={KEY} strokeWidth="1.1" />
      <path d="M 322 64 L 440 64" stroke="var(--color-paper)" strokeWidth="1.6" opacity="0.45" strokeLinecap="round" />
      <Node x={392} y={60} h={15} />
      <ellipse cx="318" cy="67.5" rx="3" ry="7" fill="var(--color-wood)" stroke={KEY} strokeWidth="1" />
      <path className="trickle" d="M 320 76 L 320 126" stroke="var(--color-cool-ink)" strokeWidth="2.6" strokeLinecap="round" />

      {/* The rocking arm, pivoting on its pin. */}
      <g className="shishi-arm">
        <rect x="106" y="146" width="226" height="28" rx="14" fill="var(--color-bamboo)" stroke={KEY} strokeWidth="1.2" />
        <path d="M 120 152 L 318 152" stroke="var(--color-paper)" strokeWidth="2.4" opacity="0.45" strokeLinecap="round" />
        <path d="M 116 168 L 326 168" stroke={KEY} strokeWidth="3" opacity="0.25" strokeLinecap="round" />
        <g clipPath="url(#tube-inside)">
          <rect className="shishi-water" x="192" y="151" width="134" height="18" fill="var(--color-cool)" stroke="var(--color-cool-ink)" strokeWidth="1" />
        </g>
        <Node x={190} y={146} h={28} />
        <Node x={140} y={146} h={28} />
        {/* The mouth, sawn on a slant so the pale inside shows. */}
        <path d="M 312 146 L 332 146 L 332 174 Z" fill="var(--color-wood)" stroke={KEY} strokeWidth="1.1" strokeLinejoin="round" />
        <circle cx="220" cy="160" r="4.5" fill="var(--color-ink)" />
      </g>

      {/* Pour and splash, only while the arm is tipped. */}
      <g className="pour">
        <path d="M 324 196 C 330 214, 330 230, 326 246" fill="none" stroke="var(--color-cool)" strokeWidth="6" strokeLinecap="round" />
        <path d="M 324 196 C 330 214, 330 230, 326 246" fill="none" stroke="var(--color-cool-ink)" strokeWidth="1.2" strokeDasharray="10 5" strokeLinecap="round" />
      </g>
      <g className="splash" fill="var(--color-cool)" stroke="var(--color-cool-ink)" strokeWidth="0.8">
        <circle cx="314" cy="238" r="2.6" />
        <circle cx="336" cy="236" r="2.2" />
        <circle cx="306" cy="242" r="1.8" />
        <circle cx="344" cy="242" r="1.8" />
      </g>

      {/* Two posts holding the pin, tenoned into a sill. */}
      <rect x="205" y="160" width="10" height="84" fill="var(--color-wood-2)" stroke="var(--color-seam)" strokeWidth="1.1" />
      <rect x="225" y="160" width="10" height="84" fill="var(--color-wood-2)" stroke="var(--color-seam)" strokeWidth="1.1" />
      <path d="M 207.5 170 L 207.5 238 M 227.5 170 L 227.5 238" stroke="var(--color-paper)" strokeWidth="1" opacity="0.4" />
      <rect x="188" y="238" width="64" height="11" rx="1" fill="var(--color-wood)" stroke="var(--color-seam)" strokeWidth="1.1" />
      <rect x="206" y="236" width="8" height="4" fill="var(--color-seam)" />
      <rect x="226" y="236" width="8" height="4" fill="var(--color-seam)" />
    </svg>
  );
}

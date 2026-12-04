/**
 * Bamboo and sakura, drawn the way a woodblock print would: flat colour,
 * one shaded side, and a thin dark key line round every shape so it stays
 * crisp at any size. Pure decoration: aria-hidden, ignores the pointer.
 */

const KEY = "var(--color-bamboo-dark)";
const BLOSSOM_KEY = "var(--color-warm-ink)";
/** Oil Green a step darker, so neighbouring leaves read as separate. */
const LEAF_SHADE = "#6d7d2c";

/** A lance-shaped leaf pointing along +x, with its midrib. */
function Leaf({ length, tone }: { length: number; tone: string }) {
  const l = length;
  return (
    <>
      <path
        d={`M0 0 C ${l * 0.12} ${-l * 0.1}, ${l * 0.45} ${-l * 0.14}, ${l} ${-l * 0.01} C ${l * 0.45} ${l * 0.08}, ${l * 0.12} ${l * 0.07}, 0 0 Z`}
        fill={tone}
        stroke={KEY}
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      <path d={`M${l * 0.04} 0 L ${l * 0.9} ${-l * 0.015}`} stroke={KEY} strokeWidth="0.6" opacity="0.7" />
    </>
  );
}

/** A twig off a node with a fan of leaves at its tip. */
function Spray({ x, y, side, delay }: { x: number; y: number; side: 1 | -1; delay: number }) {
  const fan = [
    { a: -38, l: 58, tone: "var(--color-bamboo)" },
    { a: -8, l: 70, tone: LEAF_SHADE },
    { a: 22, l: 54, tone: "var(--color-bamboo)" },
    { a: 48, l: 44, tone: LEAF_SHADE },
  ];
  return (
    <g transform={`translate(${x} ${y}) scale(${side} 1)`}>
      <path d="M0 0 C 8 -6, 16 -10, 26 -12" fill="none" stroke={KEY} strokeWidth="1.6" strokeLinecap="round" />
      <g transform="translate(26 -12)">
        <g className="sway" style={{ animationDelay: `${delay}s` }}>
          {fan.map((f) => (
            <g key={f.a} transform={`rotate(${f.a})`}>
              <Leaf length={f.l} tone={f.tone} />
            </g>
          ))}
        </g>
      </g>
    </g>
  );
}

/** One culm: tapered segments, each shaded on one side, with ringed nodes. */
function Culm({ x, base, top, seg }: { x: number; base: number; top: number; seg: number }) {
  const nodes: number[] = [];
  for (let y = 1000; y > top; y -= seg) nodes.push(y);
  const width = (y: number) => base * (0.72 + 0.28 * ((y - top) / (1000 - top)));
  return (
    <g>
      {nodes.map((y0) => {
        const y1 = Math.max(top, y0 - seg);
        const w0 = width(y0);
        const w1 = width(y1);
        return (
          <g key={y0}>
            <path
              d={`M ${x - w0 / 2} ${y0} L ${x - w1 / 2} ${y1} L ${x + w1 / 2} ${y1} L ${x + w0 / 2} ${y0} Z`}
              fill="var(--color-bamboo)"
              stroke={KEY}
              strokeWidth="0.9"
            />
            {/* Shadow side, then a narrow sheen down the lit side. */}
            <path
              d={`M ${x + w0 * 0.12} ${y0} L ${x + w1 * 0.12} ${y1} L ${x + w1 / 2} ${y1} L ${x + w0 / 2} ${y0} Z`}
              fill={KEY}
              opacity="0.28"
            />
            <path
              d={`M ${x - w0 * 0.32} ${y0 - 4} L ${x - w1 * 0.32} ${y1 + 6}`}
              stroke="var(--color-paper)"
              strokeWidth={Math.max(1, w1 * 0.12)}
              strokeLinecap="round"
              opacity="0.45"
            />
          </g>
        );
      })}
      {nodes.slice(1).map((y) => {
        const w = width(y) + 3;
        return (
          <g key={`n${y}`}>
            <rect x={x - w / 2} y={y - 2.5} width={w} height={5} rx={2.5} fill="var(--color-bamboo)" stroke={KEY} strokeWidth="0.9" />
            <path d={`M ${x - w / 2 + 1} ${y} L ${x + w / 2 - 1} ${y}`} stroke={KEY} strokeWidth="0.7" />
          </g>
        );
      })}
    </g>
  );
}

/** Two culms of bamboo with sprays of leaves that sway. Stretch it tall. */
export function Bamboo({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="-70 0 250 1000"
      preserveAspectRatio="xMidYMin slice"
      shapeRendering="geometricPrecision"
      className={className}
      aria-hidden
    >
      <Culm x={78} base={11} top={40} seg={112} />
      <Culm x={38} base={16} top={-10} seg={128} />
      <Spray x={46} y={232} side={1} delay={0} />
      <Spray x={30} y={360} side={-1} delay={1.4} />
      <Spray x={84} y={440} side={1} delay={0.7} />
      <Spray x={30} y={616} side={-1} delay={2.1} />
      <Spray x={46} y={744} side={1} delay={1.1} />
    </svg>
  );
}

/** Notched petal pointing up from the origin. */
const petalPath = (r: number) =>
  `M0 0 C ${-r * 0.62} ${-r * 0.3}, ${-r * 0.56} ${-r * 0.98}, ${-r * 0.16} ${-r * 1.04} L 0 ${-r * 0.84} L ${r * 0.16} ${-r * 1.04} C ${r * 0.56} ${-r * 0.98}, ${r * 0.62} ${-r * 0.3}, 0 0 Z`;

/** One blossom: five notched petals, a flush at their base, and stamens. */
function Blossom({ x, y, r, turn = 0 }: { x: number; y: number; r: number; turn?: number }) {
  const petal = petalPath(r);
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <g key={a} transform={`rotate(${a})`}>
          <path d={petal} fill="var(--color-sakura)" stroke={BLOSSOM_KEY} strokeWidth="0.8" strokeLinejoin="round" />
          <path d={`M0 0 C ${-r * 0.22} ${-r * 0.2}, ${-r * 0.16} ${-r * 0.5}, 0 ${-r * 0.52} C ${r * 0.16} ${-r * 0.5}, ${r * 0.22} ${-r * 0.2}, 0 0 Z`} fill="var(--color-warm)" opacity="0.55" />
        </g>
      ))}
      {Array.from({ length: 10 }, (_, i) => {
        const a = (i * 36 + 18) * (Math.PI / 180);
        const len = r * (i % 2 ? 0.42 : 0.52);
        const ex = Math.cos(a) * len;
        const ey = Math.sin(a) * len;
        return (
          <g key={i}>
            <path d={`M0 0 L ${ex.toFixed(1)} ${ey.toFixed(1)}`} stroke={BLOSSOM_KEY} strokeWidth="0.6" />
            <circle cx={ex} cy={ey} r={r * 0.06} fill="var(--color-wood-2)" stroke={BLOSSOM_KEY} strokeWidth="0.4" />
          </g>
        );
      })}
      <circle r={r * 0.12} fill={BLOSSOM_KEY} />
    </g>
  );
}

/** A closed bud: a coral teardrop in a green cup. */
function Bud({ x, y, turn }: { x: number; y: number; turn: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <path d="M0 0 C -5 -4, -4 -12, 0 -15 C 4 -12, 5 -4, 0 0 Z" fill="var(--color-warm)" stroke={BLOSSOM_KEY} strokeWidth="0.7" />
      <path d="M-3.5 -1 C -2 2, 2 2, 3.5 -1 L 0 -5 Z" fill="var(--color-bamboo)" stroke={KEY} strokeWidth="0.6" />
    </g>
  );
}

const BARK = "var(--color-ink-2)";

/** A sakura branch reaching in from the top-left corner, with petals falling off it. */
export function SakuraBranch({ className = "" }: { className?: string }) {
  return (
    <div className={className} aria-hidden>
      <svg viewBox="0 0 420 260" className="w-full" shapeRendering="geometricPrecision">
        {/* Bark: a tapering limb, a lit edge along its top, and a few ticks. */}
        <path d="M -10 14 C 60 26, 120 36, 190 74" fill="none" stroke={BARK} strokeWidth="9" strokeLinecap="round" />
        <path d="M 186 72 C 230 96, 266 106, 302 106" fill="none" stroke={BARK} strokeWidth="6" strokeLinecap="round" />
        <path d="M 300 106 C 320 105, 338 104, 352 102" fill="none" stroke={BARK} strokeWidth="3.6" strokeLinecap="round" />
        <path d="M -10 11 C 60 23, 120 33, 188 70" fill="none" stroke="var(--color-paper)" strokeWidth="1.4" opacity="0.4" />
        <path d="M 150 58 C 168 94, 176 128, 170 168" fill="none" stroke={BARK} strokeWidth="3.6" strokeLinecap="round" />
        <path d="M 252 98 C 262 124, 282 138, 300 148" fill="none" stroke={BARK} strokeWidth="2.8" strokeLinecap="round" />
        <path d="M 312 106 C 330 86, 344 74, 364 70" fill="none" stroke={BARK} strokeWidth="2.2" strokeLinecap="round" />
        {[40, 82, 124, 214].map((x, i) => (
          <path key={x} d={`M ${x} ${20 + i * 9 + (x > 150 ? 24 : 0)} l 5 -3`} stroke="var(--color-paper)" strokeWidth="1" opacity="0.5" />
        ))}

        <Bud x={58} y={24} turn={-30} />
        <Bud x={208} y={84} turn={20} />
        <Bud x={366} y={70} turn={60} />
        <Bud x={172} y={168} turn={180} />
        <Blossom x={98} y={42} r={18} turn={10} />
        <Blossom x={170} y={96} r={14} turn={-20} />
        <Blossom x={166} y={150} r={12} turn={30} />
        <Blossom x={238} y={94} r={17} turn={4} />
        <Blossom x={298} y={148} r={12} turn={-12} />
        <Blossom x={340} y={98} r={13} turn={22} />
      </svg>
      <Petals />
    </div>
  );
}

/** A handful of petals tumbling down and sideways, each on its own clock. */
export function Petals({ count = 7 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className="petal"
          style={{
            left: `${12 + ((i * 37) % 80)}%`,
            animationDuration: `${10 + (i % 4) * 2.5}s`,
            animationDelay: `${-i * 2.1}s`,
          }}
        >
          <svg viewBox="-9 -15 18 16" className="petal-flutter" style={{ animationDuration: `${1.6 + (i % 3) * 0.5}s` }}>
            <path d={petalPath(13)} fill="var(--color-sakura)" stroke={BLOSSOM_KEY} strokeWidth="0.9" />
          </svg>
        </span>
      ))}
    </>
  );
}

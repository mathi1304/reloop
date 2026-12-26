const BUILDINGS = [60, 110, 80, 150, 95, 130, 70, 160, 100, 125, 85, 140];
const LEAVES = [5, 14, 27, 38, 52, 63, 74, 86, 94];

export default function Scene() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {LEAVES.map((left, i) => (
        <svg key={left} viewBox="0 0 24 24" className="leaf absolute -top-8 h-6 w-6 fill-sage"
          style={{ left: `${left}%`, animationDelay: `${-i * 2.3}s`, animationDuration: `${12 + (i % 4) * 3}s` }}>
          <path d="M21 3C10 3 3 9 3 17c0 2 1 4 1 4s2-7 10-11c-5 4-7 8-8 11 10 1 15-6 15-18z" />
        </svg>
      ))}
      <svg viewBox="0 0 1440 220" preserveAspectRatio="xMidYMax slice" className="absolute bottom-0 h-56 w-full">
        <g className="fill-sage" opacity="0.18">
          {BUILDINGS.map((h, i) => <rect key={i} x={i * 122} y={220 - h} width="80" height={h} rx="4" />)}
        </g>
        <g className="sway fill-sage" opacity="0.45">
          {Array.from({ length: 30 }, (_, i) => <circle key={i} cx={i * 50} cy={215 - (i % 3) * 8} r={30 + (i % 4) * 6} />)}
        </g>
      </svg>
    </div>
  );
}
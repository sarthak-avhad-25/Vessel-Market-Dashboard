export function formatBrushDate(value) {
  if (typeof value !== 'string') return '';
  return value.length >= 10 ? value.slice(5) : value;
}

export function renderBrushTraveller(props) {
  const { x, y, width, height } = props;
  return (
    <g className="brush-traveller">
      <rect
        x={x - 1}
        y={y - 1}
        width={width + 2}
        height={height + 2}
        rx={5}
        ry={5}
        fill="#ffffff"
        stroke="#334155"
        strokeWidth={1.5}
      />
      <line
        x1={x + width / 2}
        y1={y + 7}
        x2={x + width / 2}
        y2={y + height - 7}
        stroke="#64748b"
        strokeWidth={1.4}
        strokeLinecap="round"
      />
    </g>
  );
}

export function renderChartGradients(prefix) {
  return (
    <defs>
      <linearGradient id={`${prefix}BrushGradient`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#fde68a" stopOpacity={0.85} />
        <stop offset="35%" stopColor="#e2e8f0" stopOpacity={0.65} />
        <stop offset="100%" stopColor="#60a5fa" stopOpacity={0.78} />
      </linearGradient>
      <linearGradient id={`${prefix}HireArea`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#facc15" stopOpacity={0.22} />
        <stop offset="100%" stopColor="#facc15" stopOpacity={0.01} />
      </linearGradient>
      <linearGradient id={`${prefix}MarketArea`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#2563eb" stopOpacity={0.18} />
        <stop offset="100%" stopColor="#2563eb" stopOpacity={0.01} />
      </linearGradient>
    </defs>
  );
}

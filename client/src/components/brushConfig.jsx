const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function parseParts(value) {
  if (typeof value !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (monthIdx < 0 || monthIdx > 11) return null;
  return { year, month: MONTHS[monthIdx], day };
}

/**
 * Formats "2025-05-16" -> "May 16" (timezone-safe).
 */
export function formatShortDate(value) {
  const parts = parseParts(value);
  if (!parts) return value ?? '';
  return `${parts.month} ${parts.day}`;
}

/**
 * Formats "2025-05-16" -> "May 16, 2025" (timezone-safe).
 */
export function formatFullDate(value) {
  const parts = parseParts(value);
  if (!parts) return value ?? '';
  return `${parts.month} ${parts.day}, ${parts.year}`;
}

/**
 * Horizontal, clean X-axis date tick showing "May 16" with a subtle year
 * label on the first visible tick so the axis is easy to scan without tilting.
 */
export function DateAxisTick({ x, y, payload, index, isDark = false }) {
  const parts = parseParts(payload?.value);
  if (!parts) return null;

  const showYear = index === 0 || (parts.month === 'Jan' && parts.day <= 7);

  return (
    <g transform={`translate(${x},${y})`}>
      <line
        x1={0}
        y1={-6}
        x2={0}
        y2={0}
        stroke={isDark ? '#334155' : '#cbd5e1'}
        strokeWidth={1}
      />
      <text
        x={0}
        y={15}
        textAnchor="middle"
        fill={isDark ? '#cbd5e1' : '#334155'}
        fontSize={11.5}
        fontWeight={600}
      >
        {parts.month} {parts.day}
      </text>
      {showYear && (
        <text
          x={0}
          y={28}
          textAnchor="middle"
          fill={isDark ? '#64748b' : '#94a3b8'}
          fontSize={10}
          fontWeight={500}
        >
          {parts.year}
        </text>
      )}
    </g>
  );
}

export function createBrushTraveller(isDark = false) {
  return function BrushTraveller(props) {
    const { x, y, width, height } = props;
    const centerX = x + width / 2;

    return (
      <g className="brush-traveller">
        <rect
          x={x - 2}
          y={y - 1}
          width={width + 4}
          height={height + 2}
          rx={6}
          ry={6}
          fill={isDark ? '#1e293b' : '#ffffff'}
          stroke={isDark ? '#94a3b8' : '#1e293b'}
          strokeWidth={1.4}
        />
        <line
          x1={centerX - 1.8}
          y1={y + 8}
          x2={centerX - 1.8}
          y2={y + height - 8}
          stroke={isDark ? '#cbd5e1' : '#64748b'}
          strokeWidth={1.2}
          strokeLinecap="round"
        />
        <line
          x1={centerX + 1.8}
          y1={y + 8}
          x2={centerX + 1.8}
          y2={y + height - 8}
          stroke={isDark ? '#cbd5e1' : '#64748b'}
          strokeWidth={1.2}
          strokeLinecap="round"
        />
      </g>
    );
  };
}

export function renderChartGradients(prefix, isDark = false) {
  return (
    <defs>
      <linearGradient id={`${prefix}BrushGradient`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor={isDark ? '#facc15' : '#fde68a'} stopOpacity={isDark ? 0.55 : 0.9} />
        <stop offset="35%" stopColor={isDark ? '#334155' : '#e2e8f0'} stopOpacity={isDark ? 0.6 : 0.7} />
        <stop offset="100%" stopColor={isDark ? '#3b82f6' : '#60a5fa'} stopOpacity={isDark ? 0.65 : 0.82} />
      </linearGradient>
      <linearGradient id={`${prefix}HireArea`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={isDark ? '#facc15' : '#facc15'} stopOpacity={isDark ? 0.28 : 0.22} />
        <stop offset="100%" stopColor={isDark ? '#facc15' : '#facc15'} stopOpacity={0.01} />
      </linearGradient>
      <linearGradient id={`${prefix}MarketArea`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={isDark ? '#3b82f6' : '#2563eb'} stopOpacity={isDark ? 0.26 : 0.18} />
        <stop offset="100%" stopColor={isDark ? '#3b82f6' : '#2563eb'} stopOpacity={0.01} />
      </linearGradient>
    </defs>
  );
}

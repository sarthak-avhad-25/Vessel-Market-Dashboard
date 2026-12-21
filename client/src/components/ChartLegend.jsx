export default function ChartLegend({
  hireLabel,
  marketLabel,
  showHire = true,
  showMarket = true,
  onToggleHire,
  onToggleMarket,
}) {
  return (
    <div className="chart-legend" aria-label="Chart legend">
      <button
        type="button"
        className={`chart-legend__item chart-legend__item--hire ${
          !showHire ? 'is-muted' : ''
        }`}
        onClick={onToggleHire}
        aria-pressed={showHire}
        title={showHire ? `Hide ${hireLabel}` : `Show ${hireLabel}`}
      >
        <svg width="18" height="10" viewBox="0 0 18 10" aria-hidden="true">
          <line x1="0" y1="5" x2="18" y2="5" stroke="#eab308" strokeWidth="2" />
          <circle cx="9" cy="5" r="3" fill="#ffffff" stroke="#eab308" strokeWidth="2" />
        </svg>
        {hireLabel}
      </button>
      <button
        type="button"
        className={`chart-legend__item chart-legend__item--market ${
          !showMarket ? 'is-muted' : ''
        }`}
        onClick={onToggleMarket}
        aria-pressed={showMarket}
        title={showMarket ? `Hide ${marketLabel}` : `Show ${marketLabel}`}
      >
        <svg width="18" height="10" viewBox="0 0 18 10" aria-hidden="true">
          <line x1="0" y1="5" x2="18" y2="5" stroke="#2563eb" strokeWidth="2" />
          <circle cx="9" cy="5" r="3" fill="#ffffff" stroke="#2563eb" strokeWidth="2" />
        </svg>
        {marketLabel}
      </button>
    </div>
  );
}

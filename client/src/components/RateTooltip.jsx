import { formatFullDate } from './brushConfig.jsx';

export default function RateTooltip({
  active,
  payload,
  label,
  hireLabel = 'Hire Rate',
  marketLabel = 'Market Rate',
  hireKey = 'hireRate',
  marketKey = 'marketRate',
  showHsCode = false,
}) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const row = payload[0]?.payload ?? {};
  const hireValue = Number(row[hireKey]);
  const marketValue = Number(row[marketKey]);
  const hasNumbers = Number.isFinite(hireValue) && Number.isFinite(marketValue);
  const spread = hasNumbers ? Number((hireValue - marketValue).toFixed(2)) : null;

  return (
    <div className="rate-tooltip">
      <div className="rate-tooltip__date">
        <span>{formatFullDate(label)}</span>
        <span className="rate-tooltip__iso">{label}</span>
      </div>

      <div className="rate-tooltip__metric">
        <span className="rate-tooltip__label">
          <span className="tooltip-dot tooltip-dot--hire" aria-hidden="true" />
          {hireLabel}
        </span>
        <span className="rate-tooltip__value rate-tooltip__value--hire">
          {row[hireKey]}
        </span>
      </div>

      <div className="rate-tooltip__metric">
        <span className="rate-tooltip__label">
          <span className="tooltip-dot tooltip-dot--market" aria-hidden="true" />
          {marketLabel}
        </span>
        <span className="rate-tooltip__value rate-tooltip__value--market">
          {row[marketKey]}
        </span>
      </div>

      {spread !== null && (
        <div className="rate-tooltip__divider">
          <span className="rate-tooltip__label">Spread (H − M)</span>
          <span
            className={`rate-tooltip__spread ${
              spread >= 0 ? 'is-positive' : 'is-negative'
            }`}
          >
            {spread > 0 ? `+${spread}` : spread}
          </span>
        </div>
      )}

      {showHsCode && row.hsCode ? (
        <div className="rate-tooltip__hs">
          <span>HS Code</span>
          <code className="hs-pill">{row.hsCode}</code>
        </div>
      ) : null}
    </div>
  );
}

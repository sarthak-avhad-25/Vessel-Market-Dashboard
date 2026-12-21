export default function KpiStrip({ items }) {
  return (
    <section className="kpi-grid" aria-label="Performance summary">
      {items.map((item, index) => (
        <div
          key={item.label}
          className={`kpi-card ${item.accent ? `kpi-card--${item.accent}` : ''} ${
            item.tone ? `kpi-card--${item.tone}` : ''
          }`}
          style={{ '--stagger': `${index * 60}ms` }}
        >
          <div className="kpi-card__top">
            <span className="kpi-card__label">{item.label}</span>
            {item.accent && (
              <span
                className={`kpi-dot kpi-dot--${item.accent}`}
                aria-hidden="true"
              />
            )}
          </div>
          <div className="kpi-card__value-row">
            <span
              className={`kpi-card__value ${
                item.tone ? `kpi-value--${item.tone}` : ''
              }`}
            >
              {item.value}
            </span>
            {item.badge && (
              <span
                className={`kpi-badge kpi-badge--${item.badgeTone || 'neutral'}`}
              >
                {item.badge}
              </span>
            )}
          </div>
          {item.subtext && (
            <span className="kpi-card__subtext">{item.subtext}</span>
          )}
        </div>
      ))}
    </section>
  );
}

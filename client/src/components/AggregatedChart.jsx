import { useMemo } from 'react';
import {
  Area,
  Brush,
  CartesianGrid,
  ComposedChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import ChartLegend from './ChartLegend.jsx';
import KpiStrip from './KpiStrip.jsx';
import RateTooltip from './RateTooltip.jsx';
import {
  formatBrushDate,
  renderBrushTraveller,
  renderChartGradients,
} from './brushConfig.jsx';

export default function AggregatedChart({ data, loading, error }) {
  const brushKey = `agg-${data.length}-${data[0]?.date ?? ''}-${data[data.length - 1]?.date ?? ''}`;

  const kpis = useMemo(() => {
    if (!data.length) return [];
    const count = data.length;
    const totalHireSum = data.reduce((sum, d) => sum + Number(d.hireRateSum || 0), 0);
    const totalMarketSum = data.reduce((sum, d) => sum + Number(d.marketRateSum || 0), 0);
    const avgHireSum = totalHireSum / count;
    const avgMarketSum = totalMarketSum / count;
    const cumulativeSpread = totalHireSum - totalMarketSum;
    const latest = data[data.length - 1];

    return [
      {
        label: 'Avg Daily Hire Sum',
        value: avgHireSum.toFixed(1),
        accent: 'hire',
        subtext: 'Across all active vessels',
      },
      {
        label: 'Avg Daily Market Sum',
        value: avgMarketSum.toFixed(1),
        accent: 'market',
        subtext: 'Fleet benchmark total',
      },
      {
        label: 'Cumulative Spread',
        value: `${cumulativeSpread > 0 ? '+' : ''}${Math.round(cumulativeSpread).toLocaleString()}`,
        tone: cumulativeSpread >= 0 ? 'positive' : 'negative',
        badge: cumulativeSpread >= 0 ? 'Ahead' : 'Lagging',
        badgeTone: cumulativeSpread >= 0 ? 'positive' : 'negative',
        subtext: 'Total Hire − Market over period',
      },
      {
        label: 'Days Tracked',
        value: String(count),
        subtext: `${data[0].date} to ${latest.date}`,
      },
    ];
  }, [data]);

  return (
    <div className="view-stack">
      {!loading && !error && kpis.length > 0 && <KpiStrip items={kpis} />}

      <section className="card chart-card" aria-labelledby="aggregated-chart-title">
        <div className="chart-card__header">
          <div>
            <h2 id="aggregated-chart-title" className="card-title">
              Aggregated Hire vs Market (All Vessels)
            </h2>
            <p className="card-subtitle">
              Combined daily fleet performance — HS codes hidden in aggregated view
            </p>
          </div>
          {!loading && !error && data.length > 0 && (
            <span className="chart-chip">
              <span className="chart-chip__dot" aria-hidden="true" />
              All vessels summed
            </span>
          )}
        </div>

        {loading && <div className="chart-state">Loading aggregated rates...</div>}

        {!loading && error && (
          <div className="chart-state chart-state--error" role="alert">
            {error}
          </div>
        )}

        {!loading && !error && data.length === 0 && (
          <div className="chart-state">No aggregated rate records found.</div>
        )}

        {!loading && !error && data.length > 0 && (
          <>
            <div className="chart-wrapper">
              <ResponsiveContainer width="100%" height={375}>
                <ComposedChart
                  data={data}
                  margin={{ top: 14, right: 56, left: 6, bottom: 12 }}
                >
                  {renderChartGradients('agg')}
                  <CartesianGrid stroke="#e8edf3" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="date"
                    angle={-28}
                    textAnchor="end"
                    height={56}
                    minTickGap={24}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    stroke="#cbd5e1"
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, (max) => Math.ceil((max * 1.15) / 50) * 50 || 100]}
                    tick={{ fontSize: 12, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                    width={52}
                  />
                  <Tooltip
                    cursor={{ stroke: '#94a3b8', strokeWidth: 1, strokeDasharray: '4 4' }}
                    content={
                      <RateTooltip
                        hireLabel="Hire Rate Sum"
                        marketLabel="Market Rate Sum"
                        hireKey="hireRateSum"
                        marketKey="marketRateSum"
                        showHsCode={false}
                      />
                    }
                  />
                  <Area
                    type="monotone"
                    dataKey="hireRateSum"
                    name="Hire Rate Sum"
                    stroke="#eab308"
                    strokeWidth={2.2}
                    fill="url(#aggHireArea)"
                    dot={{ r: 2.3, fill: '#eab308', strokeWidth: 0 }}
                    activeDot={{ r: 5, fill: '#eab308', stroke: '#ffffff', strokeWidth: 2 }}
                    isAnimationActive={false}
                  />
                  <Area
                    type="monotone"
                    dataKey="marketRateSum"
                    name="Market Rate Sum"
                    stroke="#2563eb"
                    strokeWidth={2.2}
                    fill="url(#aggMarketArea)"
                    dot={{ r: 2.3, fill: '#2563eb', strokeWidth: 0 }}
                    activeDot={{ r: 5, fill: '#2563eb', stroke: '#ffffff', strokeWidth: 2 }}
                    isAnimationActive={false}
                  />
                  <Brush
                    key={brushKey}
                    dataKey="date"
                    height={30}
                    stroke="#94a3b8"
                    fill="url(#aggBrushGradient)"
                    travellerWidth={9}
                    traveller={renderBrushTraveller}
                    tickFormatter={formatBrushDate}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            <ChartLegend hireLabel="Hire Rate Sum" marketLabel="Market Rate Sum" />
          </>
        )}
      </section>
    </div>
  );
}

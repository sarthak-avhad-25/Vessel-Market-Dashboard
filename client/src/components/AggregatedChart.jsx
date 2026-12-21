import { useMemo, useState } from 'react';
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
import AnimatedNumber from './AnimatedNumber.jsx';
import ChartLegend from './ChartLegend.jsx';
import ChartSkeleton from './ChartSkeleton.jsx';
import KpiStrip from './KpiStrip.jsx';
import RateTooltip from './RateTooltip.jsx';
import {
  DateAxisTick,
  createBrushTraveller,
  formatShortDate,
  renderChartGradients,
} from './brushConfig.jsx';

export default function AggregatedChart({ data, loading, error, region, theme = 'light' }) {
  const isDark = theme === 'dark';
  const hireStroke = isDark ? '#facc15' : '#eab308';
  const marketStroke = isDark ? '#3b82f6' : '#2563eb';
  const dotOutline = isDark ? '#0f172a' : '#ffffff';
  const brushTraveller = useMemo(() => createBrushTraveller(isDark), [isDark]);
  const [showHire, setShowHire] = useState(true);
  const [showMarket, setShowMarket] = useState(true);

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
        value: <AnimatedNumber value={avgHireSum} decimals={1} />,
        accent: 'hire',
        subtext: 'Across all active vessels',
      },
      {
        label: 'Avg Daily Market Sum',
        value: <AnimatedNumber value={avgMarketSum} decimals={1} />,
        accent: 'market',
        subtext: 'Fleet benchmark total',
      },
      {
        label: 'Cumulative Spread',
        value: (
          <AnimatedNumber
            value={cumulativeSpread}
            formatLocale
            prefix={cumulativeSpread > 0 ? '+' : ''}
          />
        ),
        tone: cumulativeSpread >= 0 ? 'positive' : 'negative',
        badge: cumulativeSpread >= 0 ? 'Ahead' : 'Lagging',
        badgeTone: cumulativeSpread >= 0 ? 'positive' : 'negative',
        subtext: 'Total Hire − Market over period',
      },
      {
        label: 'Days Tracked',
        value: <AnimatedNumber value={count} decimals={0} />,
        subtext: `${data[0].date} to ${latest.date}`,
      },
    ];
  }, [data]);

  function handleToggleHire() {
    setShowHire((prev) => (prev && !showMarket ? prev : !prev));
  }

  function handleToggleMarket() {
    setShowMarket((prev) => (prev && !showHire ? prev : !prev));
  }

  if (loading) {
    return <ChartSkeleton />;
  }

  return (
    <div className="view-stack">
      {!error && kpis.length > 0 && <KpiStrip items={kpis} />}

      <section className="card chart-card reveal-up" aria-labelledby="aggregated-chart-title">
        <div className="chart-card__header">
          <div>
            <h2 id="aggregated-chart-title" className="card-title">
              Aggregated Hire vs Market (All Vessels)
            </h2>
            <p className="card-subtitle">
              {region
                ? `Combined daily fleet totals for ${region} · HS codes hidden in aggregated view`
                : 'Combined daily fleet performance · HS codes hidden in aggregated view'}
            </p>
          </div>
          {!error && data.length > 0 && (
            <span className="chart-chip">
              <span className="chart-chip__dot is-pulsing" aria-hidden="true" />
              {region ? `${region} summed` : 'All vessels summed'}
            </span>
          )}
        </div>

        {error && (
          <div className="chart-state chart-state--error" role="alert">
            {error}
          </div>
        )}

        {!error && data.length === 0 && (
          <div className="chart-state">No aggregated rate records found.</div>
        )}

        {!error && data.length > 0 && (
          <>
            <div className="chart-wrapper">
              <ResponsiveContainer width="100%" height={385}>
                <ComposedChart
                  data={data}
                  margin={{ top: 14, right: 72, left: 10, bottom: 10 }}
                >
                  {renderChartGradients('agg', isDark)}
                  <CartesianGrid
                    stroke={isDark ? '#1e2d4a' : '#e8edf3'}
                    strokeDasharray="3 3"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="date"
                    height={46}
                    minTickGap={44}
                    interval="preserveStartEnd"
                    tick={<DateAxisTick isDark={isDark} />}
                    stroke={isDark ? '#334155' : '#cbd5e1'}
                    tickLine={false}
                    padding={{ left: 12, right: 12 }}
                  />
                  <YAxis
                    domain={[0, (max) => Math.ceil((max * 1.15) / 50) * 50 || 100]}
                    tick={{ fontSize: 12, fill: isDark ? '#94a3b8' : '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                    width={52}
                  />
                  <Tooltip
                    cursor={{
                      stroke: isDark ? '#475569' : '#94a3b8',
                      strokeWidth: 1,
                      strokeDasharray: '4 4',
                    }}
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
                    hide={!showHire}
                    stroke={hireStroke}
                    strokeWidth={2.3}
                    fill="url(#aggHireArea)"
                    dot={{ r: 2.3, fill: hireStroke, strokeWidth: 0 }}
                    activeDot={{ r: 5.5, fill: hireStroke, stroke: dotOutline, strokeWidth: 2 }}
                    isAnimationActive
                    animationDuration={680}
                    animationEasing="ease-out"
                  />
                  <Area
                    type="monotone"
                    dataKey="marketRateSum"
                    name="Market Rate Sum"
                    hide={!showMarket}
                    stroke={marketStroke}
                    strokeWidth={2.3}
                    fill="url(#aggMarketArea)"
                    dot={{ r: 2.3, fill: marketStroke, strokeWidth: 0 }}
                    activeDot={{ r: 5.5, fill: marketStroke, stroke: dotOutline, strokeWidth: 2 }}
                    isAnimationActive
                    animationBegin={100}
                    animationDuration={680}
                    animationEasing="ease-out"
                  />
                  <Brush
                    key={brushKey}
                    dataKey="date"
                    height={32}
                    stroke={isDark ? '#334155' : '#94a3b8'}
                    fill="url(#aggBrushGradient)"
                    travellerWidth={10}
                    traveller={brushTraveller}
                    tickFormatter={formatShortDate}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            <ChartLegend
              hireLabel="Hire Rate Sum"
              marketLabel="Market Rate Sum"
              showHire={showHire}
              showMarket={showMarket}
              onToggleHire={handleToggleHire}
              onToggleMarket={handleToggleMarket}
            />
          </>
        )}
      </section>
    </div>
  );
}

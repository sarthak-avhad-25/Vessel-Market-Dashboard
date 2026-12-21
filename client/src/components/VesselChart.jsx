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

export default function VesselChart({ data, loading, error, vessel, region, theme = 'light' }) {
  const isDark = theme === 'dark';
  const hireStroke = isDark ? '#facc15' : '#eab308';
  const marketStroke = isDark ? '#3b82f6' : '#2563eb';
  const dotOutline = isDark ? '#0f172a' : '#ffffff';
  const brushTraveller = useMemo(() => createBrushTraveller(isDark), [isDark]);
  const [showHire, setShowHire] = useState(true);
  const [showMarket, setShowMarket] = useState(true);

  const brushKey = `${vessel}-${data.length}-${data[0]?.date ?? ''}-${data[data.length - 1]?.date ?? ''}`;

  const kpis = useMemo(() => {
    if (!data.length) return [];
    const count = data.length;
    const totalHire = data.reduce((sum, d) => sum + Number(d.hireRate || 0), 0);
    const totalMarket = data.reduce((sum, d) => sum + Number(d.marketRate || 0), 0);
    const avgHire = totalHire / count;
    const avgMarket = totalMarket / count;
    const avgSpread = avgHire - avgMarket;
    const spreadPct = avgMarket > 0 ? (avgSpread / avgMarket) * 100 : 0;
    const latest = data[data.length - 1];

    return [
      {
        label: 'Avg Hire Rate',
        value: <AnimatedNumber value={avgHire} decimals={1} />,
        accent: 'hire',
        subtext: `${count} daily entries`,
      },
      {
        label: 'Avg Market Rate',
        value: <AnimatedNumber value={avgMarket} decimals={1} />,
        accent: 'market',
        subtext: `${data[0].date} to ${latest.date}`,
      },
      {
        label: 'Avg Spread (H − M)',
        value: (
          <AnimatedNumber
            value={avgSpread}
            decimals={1}
            prefix={avgSpread > 0 ? '+' : ''}
          />
        ),
        tone: avgSpread >= 0 ? 'positive' : 'negative',
        badge: `${spreadPct > 0 ? '+' : ''}${spreadPct.toFixed(1)}%`,
        badgeTone: avgSpread >= 0 ? 'positive' : 'negative',
        subtext: avgSpread >= 0 ? 'Outperforming market' : 'Below market rate',
      },
      {
        label: 'Latest Snapshot',
        value: `${latest.hireRate} / ${latest.marketRate}`,
        badge: latest.hsCode || null,
        badgeTone: 'neutral',
        subtext: `Hire / Market on ${latest.date}`,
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

      <section className="card chart-card reveal-up" aria-labelledby="vessel-chart-title">
        <div className="chart-card__header">
          <div>
            <h2 id="vessel-chart-title" className="card-title">
              Hire vs Market Rate (Hover to see HS Code)
            </h2>
            <p className="card-subtitle">
              {vessel
                ? `Showing daily rates for ${vessel}${region ? ` · ${region}` : ''} · Click legend chips to isolate a series`
                : 'Select a vessel to inspect daily rates'}
            </p>
          </div>
          {!error && data.length > 0 && (
            <span className="chart-chip">
              <span className="chart-chip__dot is-pulsing" aria-hidden="true" />
              Drag slider to zoom
            </span>
          )}
        </div>

        {error && (
          <div className="chart-state chart-state--error" role="alert">
            {error}
          </div>
        )}

        {!error && data.length === 0 && (
          <div className="chart-state">
            No rate records found for {vessel || 'this vessel'} in the selected date range.
          </div>
        )}

        {!error && data.length > 0 && (
          <>
            <div className="chart-wrapper">
              <ResponsiveContainer width="100%" height={385}>
                <ComposedChart
                  data={data}
                  margin={{ top: 14, right: 72, left: 10, bottom: 10 }}
                >
                  {renderChartGradients('vessel', isDark)}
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
                    domain={[0, (max) => Math.ceil((max * 1.15) / 10) * 10 || 100]}
                    tick={{ fontSize: 12, fill: isDark ? '#94a3b8' : '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                    width={46}
                  />
                  <Tooltip
                    cursor={{
                      stroke: isDark ? '#475569' : '#94a3b8',
                      strokeWidth: 1,
                      strokeDasharray: '4 4',
                    }}
                    content={
                      <RateTooltip
                        hireLabel="Hire Rate"
                        marketLabel="Market Rate"
                        hireKey="hireRate"
                        marketKey="marketRate"
                        showHsCode
                      />
                    }
                  />
                  <Area
                    type="monotone"
                    dataKey="hireRate"
                    name="Hire Rate"
                    hide={!showHire}
                    stroke={hireStroke}
                    strokeWidth={2.3}
                    fill="url(#vesselHireArea)"
                    dot={{ r: 2.3, fill: hireStroke, strokeWidth: 0 }}
                    activeDot={{ r: 5.5, fill: hireStroke, stroke: dotOutline, strokeWidth: 2 }}
                    isAnimationActive
                    animationDuration={680}
                    animationEasing="ease-out"
                  />
                  <Area
                    type="monotone"
                    dataKey="marketRate"
                    name="Market Rate"
                    hide={!showMarket}
                    stroke={marketStroke}
                    strokeWidth={2.3}
                    fill="url(#vesselMarketArea)"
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
                    fill="url(#vesselBrushGradient)"
                    travellerWidth={10}
                    traveller={brushTraveller}
                    tickFormatter={formatShortDate}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            <ChartLegend
              hireLabel="Hire Rate"
              marketLabel="Market Rate"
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

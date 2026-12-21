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

export default function VesselChart({ data, loading, error, vessel }) {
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
        value: avgHire.toFixed(1),
        accent: 'hire',
        subtext: `${count} daily entries`,
      },
      {
        label: 'Avg Market Rate',
        value: avgMarket.toFixed(1),
        accent: 'market',
        subtext: `${data[0].date} to ${latest.date}`,
      },
      {
        label: 'Avg Spread (H − M)',
        value: `${avgSpread > 0 ? '+' : ''}${avgSpread.toFixed(1)}`,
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

  return (
    <div className="view-stack">
      {!loading && !error && kpis.length > 0 && <KpiStrip items={kpis} />}

      <section className="card chart-card" aria-labelledby="vessel-chart-title">
        <div className="chart-card__header">
          <div>
            <h2 id="vessel-chart-title" className="card-title">
              Hire vs Market Rate (Hover to see HS Code)
            </h2>
            <p className="card-subtitle">
              {vessel ? `Showing daily rates for ${vessel}` : 'Select a vessel to inspect daily rates'}
            </p>
          </div>
          {!loading && !error && data.length > 0 && (
            <span className="chart-chip">
              <span className="chart-chip__dot" aria-hidden="true" />
              Drag bottom slider to zoom
            </span>
          )}
        </div>

        {loading && <div className="chart-state">Loading vessel rates...</div>}

        {!loading && error && (
          <div className="chart-state chart-state--error" role="alert">
            {error}
          </div>
        )}

        {!loading && !error && data.length === 0 && (
          <div className="chart-state">
            No rate records found for {vessel || 'this vessel'} in the selected date range.
          </div>
        )}

        {!loading && !error && data.length > 0 && (
          <>
            <div className="chart-wrapper">
              <ResponsiveContainer width="100%" height={375}>
                <ComposedChart
                  data={data}
                  margin={{ top: 14, right: 56, left: 6, bottom: 12 }}
                >
                  {renderChartGradients('vessel')}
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
                    domain={[0, (max) => Math.ceil((max * 1.15) / 10) * 10 || 100]}
                    tick={{ fontSize: 12, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                    width={46}
                  />
                  <Tooltip
                    cursor={{ stroke: '#94a3b8', strokeWidth: 1, strokeDasharray: '4 4' }}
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
                    stroke="#eab308"
                    strokeWidth={2.2}
                    fill="url(#vesselHireArea)"
                    dot={{ r: 2.3, fill: '#eab308', strokeWidth: 0 }}
                    activeDot={{ r: 5, fill: '#eab308', stroke: '#ffffff', strokeWidth: 2 }}
                    isAnimationActive={false}
                  />
                  <Area
                    type="monotone"
                    dataKey="marketRate"
                    name="Market Rate"
                    stroke="#2563eb"
                    strokeWidth={2.2}
                    fill="url(#vesselMarketArea)"
                    dot={{ r: 2.3, fill: '#2563eb', strokeWidth: 0 }}
                    activeDot={{ r: 5, fill: '#2563eb', stroke: '#ffffff', strokeWidth: 2 }}
                    isAnimationActive={false}
                  />
                  <Brush
                    key={brushKey}
                    dataKey="date"
                    height={30}
                    stroke="#94a3b8"
                    fill="url(#vesselBrushGradient)"
                    travellerWidth={9}
                    traveller={renderBrushTraveller}
                    tickFormatter={formatBrushDate}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            <ChartLegend hireLabel="Hire Rate" marketLabel="Market Rate" />
          </>
        )}
      </section>
    </div>
  );
}

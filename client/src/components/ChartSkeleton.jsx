export default function ChartSkeleton() {
  return (
    <div className="skeleton-wrap" aria-label="Loading chart data" role="status">
      <div className="skeleton-kpis">
        {[0, 1, 2, 3].map((idx) => (
          <div key={idx} className="skeleton-card shimmer" />
        ))}
      </div>
      <div className="skeleton-chart card">
        <div className="skeleton-line skeleton-line--title shimmer" />
        <div className="skeleton-line skeleton-line--sub shimmer" />
        <div className="skeleton-plot shimmer" />
        <div className="skeleton-brush shimmer" />
      </div>
    </div>
  );
}

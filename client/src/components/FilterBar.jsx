export default function FilterBar({
  regions,
  selectedRegion,
  onRegionChange,
  vessels,
  selectedVessel,
  onVesselChange,
  fromDate,
  onFromDateChange,
  toDate,
  onToDateChange,
  onResetFilters,
}) {
  const isCustom =
    Boolean(selectedRegion) ||
    fromDate !== '2025-05-01' ||
    toDate !== '2025-09-30';

  return (
    <section className="filter-grid" aria-label="Chart filters">
      <div className="filter-card">
        <div className="filter-card__head">
          <label className="filter-label" htmlFor="region-select">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.9" />
              <path
                d="M3.5 12H20.5M12 3C14.5 5.6 15.8 8.7 15.8 12C15.8 15.3 14.5 18.4 12 21M12 3C9.5 5.6 8.2 8.7 8.2 12C8.2 15.3 9.5 18.4 12 21"
                stroke="currentColor"
                strokeWidth="1.6"
              />
            </svg>
            Region
          </label>
          <span className="filter-meta">{regions.length} regions</span>
        </div>
        <select
          id="region-select"
          className="filter-control"
          value={selectedRegion}
          onChange={(e) => onRegionChange(e.target.value)}
        >
          <option value="">All Regions</option>
          {regions.map((region) => (
            <option key={region} value={region}>
              {region}
            </option>
          ))}
        </select>
      </div>

      <div className="filter-card">
        <div className="filter-card__head">
          <label className="filter-label" htmlFor="vessel-select">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M3 16.5L5.2 9.5C5.45 8.7 6.2 8.15 7.05 8.15H16.95C17.8 8.15 18.55 8.7 18.8 9.5L21 16.5M2.5 19.2C4.2 19.2 4.8 18 6.5 18C8.2 18 8.8 19.2 10.5 19.2C12.2 19.2 12.8 18 14.5 18C16.2 18 16.8 19.2 18.5 19.2"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Select Vessel
          </label>
          <span className="filter-meta">{vessels.length} vessels</span>
        </div>
        <select
          id="vessel-select"
          className="filter-control"
          value={selectedVessel}
          onChange={(e) => onVesselChange(e.target.value)}
          disabled={vessels.length === 0}
        >
          {vessels.length === 0 ? (
            <option value="">No vessels in region</option>
          ) : (
            vessels.map((vessel) => (
              <option key={vessel} value={vessel}>
                {vessel}
              </option>
            ))
          )}
        </select>
      </div>

      <div className="filter-card">
        <div className="filter-card__head">
          <label className="filter-label" htmlFor="from-date">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" stroke="currentColor" strokeWidth="1.9" />
              <path d="M8 3.5V6.5M16 3.5V6.5M3.5 9.5H20.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
            </svg>
            From Date
          </label>
        </div>
        <input
          id="from-date"
          type="date"
          className="filter-control"
          value={fromDate}
          max={toDate || undefined}
          onChange={(e) => onFromDateChange(e.target.value)}
        />
      </div>

      <div className="filter-card">
        <div className="filter-card__head">
          <label className="filter-label" htmlFor="to-date">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" stroke="currentColor" strokeWidth="1.9" />
              <path d="M8 3.5V6.5M16 3.5V6.5M3.5 9.5H20.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
            </svg>
            To Date
          </label>
          {isCustom && onResetFilters && (
            <button
              type="button"
              className="filter-reset-btn"
              onClick={onResetFilters}
            >
              Reset
            </button>
          )}
        </div>
        <input
          id="to-date"
          type="date"
          className="filter-control"
          value={toDate}
          min={fromDate || undefined}
          onChange={(e) => onToDateChange(e.target.value)}
        />
      </div>
    </section>
  );
}

import { useEffect, useState } from 'react';
import { createRate } from '../api/client.js';

export default function DataEntryForm({ regions, vessels, onSaved, onAuthError }) {
  const [form, setForm] = useState({
    vessel: '',
    region: regions[0] || '',
    date: '',
    hireRate: '',
    marketRate: '',
    hsCode: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    if (!form.region && regions.length > 0) {
      setForm((prev) => ({ ...prev, region: regions[0] }));
    }
  }, [regions, form.region]);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setStatus(null);
    setSubmitting(true);

    try {
      const payload = {
        vessel: form.vessel.trim(),
        region: form.region,
        date: form.date,
        hireRate: Number(form.hireRate),
        marketRate: Number(form.marketRate),
        hsCode: form.hsCode.trim(),
      };

      const saved = await createRate(payload);
      setStatus({
        type: 'success',
        message: `Saved ${saved.vessel} (${saved.region}) on ${saved.date} — Hire: ${saved.hireRate}, Market: ${saved.marketRate}, HS: ${saved.hsCode}.`,
      });
      setForm((prev) => ({
        ...prev,
        date: '',
        hireRate: '',
        marketRate: '',
      }));
      onSaved?.(saved);
    } catch (err) {
      if (err.status === 401) {
        onAuthError?.();
        return;
      }
      setStatus({
        type: 'error',
        message: err.message || 'Could not save entry.',
        details: err.details,
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      className="card entry-card reveal-up"
      style={{ '--stagger': '160ms' }}
      aria-labelledby="entry-form-title"
    >
      <div className="entry-card__header">
        <div>
          <h2 id="entry-form-title" className="card-title">
            Daily Rate Entry
          </h2>
          <p className="entry-card__subtitle">
            Add one record per vessel per day. HS codes are only visible in the per-vessel view.
          </p>
        </div>
        <span className="admin-pill">Admin Only</span>
      </div>

      <form className="entry-form" onSubmit={handleSubmit}>
        <div className="entry-form__grid">
          <div className="form-field">
            <label htmlFor="entry-vessel">Vessel</label>
            <input
              id="entry-vessel"
              type="text"
              list="vessel-suggestions"
              placeholder="e.g. East Bangkok"
              value={form.vessel}
              onChange={(e) => updateField('vessel', e.target.value)}
              required
            />
            <datalist id="vessel-suggestions">
              {vessels.map((vessel) => (
                <option key={vessel} value={vessel} />
              ))}
            </datalist>
          </div>

          <div className="form-field">
            <label htmlFor="entry-region">Region</label>
            <select
              id="entry-region"
              value={form.region}
              onChange={(e) => updateField('region', e.target.value)}
              required
            >
              {regions.map((region) => (
                <option key={region} value={region}>
                  {region}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="entry-date">Date</label>
            <input
              id="entry-date"
              type="date"
              value={form.date}
              onChange={(e) => updateField('date', e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="entry-hire">Hire Rate</label>
            <input
              id="entry-hire"
              type="number"
              min="0"
              step="any"
              placeholder="e.g. 110"
              value={form.hireRate}
              onChange={(e) => updateField('hireRate', e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="entry-market">Market Rate</label>
            <input
              id="entry-market"
              type="number"
              min="0"
              step="any"
              placeholder="e.g. 114"
              value={form.marketRate}
              onChange={(e) => updateField('marketRate', e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="entry-hs">HS Code</label>
            <input
              id="entry-hs"
              type="text"
              placeholder="e.g. HS1_45"
              value={form.hsCode}
              onChange={(e) => updateField('hsCode', e.target.value)}
              required
            />
          </div>
        </div>

        <div className="entry-form__footer">
          <button type="submit" className="primary-btn" disabled={submitting}>
            {submitting && <span className="btn-spinner" aria-hidden="true" />}
            {submitting ? 'Saving...' : 'Save Daily Entry'}
          </button>

          {status && (
            <div
              key={`${status.type}-${status.message}`}
              className={`status-banner status-banner--${status.type}`}
              role={status.type === 'error' ? 'alert' : 'status'}
            >
              <span className="status-banner__content">
                {status.type === 'success' ? (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
                    <path d="M8.5 12.2L10.9 14.6L15.8 9.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
                    <path d="M12 8V12.5M12 16H12.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                )}
                <span>{status.message}</span>
              </span>
              {Array.isArray(status.details) && status.details.length > 0 && (
                <ul className="status-banner__list">
                  {status.details.map((detail) => (
                    <li key={detail}>{detail}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </form>
    </section>
  );
}

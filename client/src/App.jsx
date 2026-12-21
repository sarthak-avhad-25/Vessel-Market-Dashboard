import { useCallback, useEffect, useState } from 'react';
import {
  fetchAggregatedRates,
  fetchAuthMe,
  fetchRegions,
  fetchVesselRates,
  fetchVessels,
  logoutUser,
} from './api/client.js';
import AggregatedChart from './components/AggregatedChart.jsx';
import DataEntryForm from './components/DataEntryForm.jsx';
import FilterBar from './components/FilterBar.jsx';
import Header from './components/Header.jsx';
import LoginView from './components/LoginView.jsx';
import VesselChart from './components/VesselChart.jsx';

const DEFAULT_FROM = '2025-05-01';
const DEFAULT_TO = '2025-09-30';

export default function App() {
  const [user, setUser] = useState(null);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [view, setView] = useState('vessel'); // 'vessel' | 'admin'
  const [theme, setTheme] = useState(() => {
    try {
      return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [regions, setRegions] = useState([]);
  const [selectedRegion, setSelectedRegion] = useState('');
  const [vessels, setVessels] = useState([]);
  const [allVessels, setAllVessels] = useState([]);
  const [selectedVessel, setSelectedVessel] = useState('');
  const [fromDate, setFromDate] = useState(DEFAULT_FROM);
  const [toDate, setToDate] = useState(DEFAULT_TO);
  const [aggRegion, setAggRegion] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  const [vesselData, setVesselData] = useState([]);
  const [vesselLoading, setVesselLoading] = useState(false);
  const [vesselError, setVesselError] = useState('');

  const [aggData, setAggData] = useState([]);
  const [aggLoading, setAggLoading] = useState(false);
  const [aggError, setAggError] = useState('');

  const isAdmin = Boolean(user?.isAdmin);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('vmd-theme', theme);
    } catch {
      // Ignore storage errors (e.g. private browsing restrictions).
    }
  }, [theme]);

  // Subtle cursor-tracking spotlight across interactive cards (zero React re-renders).
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      !window.matchMedia?.('(pointer: fine)').matches ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return undefined;
    }

    function handlePointerMove(event) {
      const target = event.target?.closest?.('.kpi-card, .filter-card, .card');
      if (!target) return;
      const rect = target.getBoundingClientRect();
      target.style.setProperty('--mx', `${event.clientX - rect.left}px`);
      target.style.setProperty('--my', `${event.clientY - rect.top}px`);
    }

    document.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => document.removeEventListener('pointermove', handlePointerMove);
  }, []);

  const handleAuthExpired = useCallback(() => {
    setUser(null);
    setView('vessel');
    setAggData([]);
  }, []);

  // Check existing Django session quietly in the background without blocking UI.
  useEffect(() => {
    let active = true;
    fetchAuthMe()
      .then((res) => {
        if (!active) return;
        setUser(res?.authenticated && res?.user ? res.user : null);
      })
      .catch(() => {
        if (!active) return;
        setUser(null);
      });
    return () => {
      active = false;
    };
  }, []);

  // Load authoritative region list immediately for Screen 1 (read-only).
  useEffect(() => {
    let active = true;

    fetchRegions()
      .then((res) => {
        if (!active) return;
        setRegions(Array.isArray(res.regions) ? res.regions : []);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  // Load unfiltered vessels (for Admin entry suggestions) + filtered vessels (for Screen 1 dropdown).
  useEffect(() => {
    let active = true;

    fetchVessels()
      .then((res) => {
        if (!active) return;
        setAllVessels(Array.isArray(res.vessels) ? res.vessels : []);
      })
      .catch(() => {});

    fetchVessels({ region: selectedRegion })
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res.vessels) ? res.vessels : [];
        setVessels(list);
        setSelectedVessel((prev) => {
          if (prev && list.includes(prev)) return prev;
          if (list.includes('East Bangkok')) return 'East Bangkok';
          return list[0] ?? '';
        });
        if (list.length === 0) {
          setVesselData([]);
        }
      })
      .catch((err) => {
        if (!active) return;
        setVesselError(err.message || 'Failed to load vessels.');
      });

    return () => {
      active = false;
    };
  }, [selectedRegion, refreshTick]);

  // Load per-vessel daily rates for Screen 1 (read-only).
  useEffect(() => {
    if (view !== 'vessel') return undefined;
    if (!selectedVessel) {
      setVesselData([]);
      return undefined;
    }

    let active = true;
    setVesselLoading(true);
    setVesselError('');

    fetchVesselRates({
      vessel: selectedVessel,
      region: selectedRegion,
      from: fromDate,
      to: toDate,
    })
      .then((res) => {
        if (!active) return;
        setVesselData(Array.isArray(res.data) ? res.data : []);
      })
      .catch((err) => {
        if (!active) return;
        setVesselData([]);
        setVesselError(err.message || 'Failed to load vessel rates.');
      })
      .finally(() => {
        if (!active) return;
        setVesselLoading(false);
      });

    return () => {
      active = false;
    };
  }, [view, selectedVessel, selectedRegion, fromDate, toDate, refreshTick]);

  // Load aggregated daily sums for Screen 2 (Admin only).
  useEffect(() => {
    if (!isAdmin || view !== 'admin') return undefined;

    let active = true;
    setAggLoading(true);
    setAggError('');

    fetchAggregatedRates({ region: aggRegion })
      .then((res) => {
        if (!active) return;
        setAggData(Array.isArray(res.data) ? res.data : []);
      })
      .catch((err) => {
        if (!active) return;
        if (err.status === 401) {
          handleAuthExpired();
          setShowAdminLogin(true);
          return;
        }
        setAggData([]);
        setAggError(err.message || 'Failed to load aggregated rates.');
      })
      .finally(() => {
        if (!active) return;
        setAggLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isAdmin, view, aggRegion, refreshTick, handleAuthExpired]);

  function handleToggleTheme() {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }

  function handleLoginSuccess(authenticatedUser) {
    setUser(authenticatedUser);
    setShowAdminLogin(false);
    setView('admin');
    setAggError('');
  }

  async function handleLogout() {
    try {
      await logoutUser();
    } catch {
      // Clear local state even if network fails.
    }
    handleAuthExpired();
  }

  function handleNavigate(nextView) {
    if (nextView === 'admin' && !isAdmin) {
      setShowAdminLogin(true);
      return;
    }
    setView(nextView);
  }

  function handleEntrySaved() {
    setRefreshTick((tick) => tick + 1);
  }

  return (
    <div className="app-shell">
      <div className="ambient-orbs" aria-hidden="true">
        <span className="ambient-orb ambient-orb--blue" />
        <span className="ambient-orb ambient-orb--amber" />
      </div>

      <Header
        user={user}
        view={view}
        onNavigate={handleNavigate}
        onOpenAdminLogin={() => setShowAdminLogin(true)}
        onLogout={handleLogout}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      <main key={view} className="page-container view-enter">
        {view === 'vessel' ? (
          <>
            <FilterBar
              regions={regions}
              selectedRegion={selectedRegion}
              onRegionChange={setSelectedRegion}
              vessels={vessels}
              selectedVessel={selectedVessel}
              onVesselChange={setSelectedVessel}
              fromDate={fromDate}
              onFromDateChange={setFromDate}
              toDate={toDate}
              onToDateChange={setToDate}
              onResetFilters={() => {
                setSelectedRegion('');
                setFromDate(DEFAULT_FROM);
                setToDate(DEFAULT_TO);
              }}
            />
            <VesselChart
              data={vesselData}
              loading={vesselLoading}
              error={vesselError}
              vessel={selectedVessel}
              region={selectedRegion}
              theme={theme}
            />
          </>
        ) : (
          <>
            <section className="agg-filter-row" aria-label="Aggregated view region filter">
              <div className="filter-card agg-region-card">
                <div className="filter-card__head">
                  <label className="filter-label" htmlFor="agg-region-select">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.9" />
                      <path
                        d="M3.5 12H20.5M12 3C14.5 5.6 15.8 8.7 15.8 12C15.8 15.3 14.5 18.4 12 21M12 3C9.5 5.6 8.2 8.7 8.2 12C8.2 15.3 9.5 18.4 12 21"
                        stroke="currentColor"
                        strokeWidth="1.6"
                      />
                    </svg>
                    Filter Region (Optional)
                  </label>
                  {aggRegion && (
                    <button
                      type="button"
                      className="filter-reset-btn"
                      onClick={() => setAggRegion('')}
                    >
                      All Vessels
                    </button>
                  )}
                </div>
                <select
                  id="agg-region-select"
                  className="filter-control"
                  value={aggRegion}
                  onChange={(e) => setAggRegion(e.target.value)}
                >
                  <option value="">All Regions (All Vessels)</option>
                  {regions.map((region) => (
                    <option key={region} value={region}>
                      {region}
                    </option>
                  ))}
                </select>
              </div>
            </section>

            <AggregatedChart
              data={aggData}
              loading={aggLoading}
              error={aggError}
              region={aggRegion}
              theme={theme}
            />
            {isAdmin && (
              <DataEntryForm
                regions={regions}
                vessels={allVessels}
                onSaved={handleEntrySaved}
                onAuthError={() => {
                  handleAuthExpired();
                  setShowAdminLogin(true);
                }}
              />
            )}
          </>
        )}
      </main>

      {showAdminLogin && (
        <LoginView
          onSuccess={handleLoginSuccess}
          onClose={() => setShowAdminLogin(false)}
        />
      )}

      <footer className="app-footer">
        <span>Vessel Market Dashboard</span>
        <span className="app-footer__sep" aria-hidden="true">•</span>
        <span>{isAdmin ? `Office Admin (${user.username})` : 'Office User (View Only)'}</span>
      </footer>
    </div>
  );
}

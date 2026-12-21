import { useEffect, useState } from 'react';
import {
  fetchAggregatedRates,
  fetchVesselRates,
  fetchVessels,
} from './api/client.js';
import AggregatedChart from './components/AggregatedChart.jsx';
import DataEntryForm from './components/DataEntryForm.jsx';
import FilterBar from './components/FilterBar.jsx';
import Header from './components/Header.jsx';
import VesselChart from './components/VesselChart.jsx';

export default function App() {
  const [role, setRole] = useState('admin');
  const [view, setView] = useState('vessel'); // 'vessel' | 'admin'

  const [vessels, setVessels] = useState([]);
  const [selectedVessel, setSelectedVessel] = useState('');
  const [fromDate, setFromDate] = useState('2025-05-01');
  const [toDate, setToDate] = useState('2025-09-30');
  const [refreshTick, setRefreshTick] = useState(0);

  const [vesselData, setVesselData] = useState([]);
  const [vesselLoading, setVesselLoading] = useState(false);
  const [vesselError, setVesselError] = useState('');

  const [aggData, setAggData] = useState([]);
  const [aggLoading, setAggLoading] = useState(false);
  const [aggError, setAggError] = useState('');

  function handleRoleChange(nextRole) {
    setRole(nextRole);
    if (nextRole !== 'admin' && view === 'admin') {
      setView('vessel');
    }
  }

  function handleNavigate(nextView) {
    if (nextView === 'admin' && role !== 'admin') {
      return;
    }
    setView(nextView);
  }

  // Load vessel list for the dropdown and entry-form datalist.
  useEffect(() => {
    let active = true;

    async function loadVessels() {
      try {
        const res = await fetchVessels(role);
        if (!active) return;
        const list = Array.isArray(res.vessels) ? res.vessels : [];
        setVessels(list);
        setSelectedVessel((prev) => {
          if (prev && list.includes(prev)) return prev;
          if (list.includes('East Bangkok')) return 'East Bangkok';
          return list[0] ?? '';
        });
      } catch (err) {
        if (!active) return;
        setVesselError(err.message || 'Failed to load vessels.');
      }
    }

    loadVessels();
    return () => {
      active = false;
    };
  }, [role, refreshTick]);

  // Load per-vessel daily rates for Screen 1.
  useEffect(() => {
    if (view !== 'vessel' || !selectedVessel) {
      return undefined;
    }

    let active = true;
    setVesselLoading(true);
    setVesselError('');

    fetchVesselRates({
      vessel: selectedVessel,
      from: fromDate,
      to: toDate,
      role,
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
  }, [view, selectedVessel, fromDate, toDate, role, refreshTick]);

  // Load aggregated daily sums for Screen 2 (Admin only).
  useEffect(() => {
    if (view !== 'admin' || role !== 'admin') {
      return undefined;
    }

    let active = true;
    setAggLoading(true);
    setAggError('');

    fetchAggregatedRates({ role })
      .then((res) => {
        if (!active) return;
        setAggData(Array.isArray(res.data) ? res.data : []);
      })
      .catch((err) => {
        if (!active) return;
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
  }, [view, role, refreshTick]);

  function handleEntrySaved() {
    setRefreshTick((tick) => tick + 1);
  }

  return (
    <div className="app-shell">
      <Header
        role={role}
        onRoleChange={handleRoleChange}
        view={view}
        onNavigate={handleNavigate}
      />

      <main className="page-container">
        {view === 'vessel' ? (
          <>
            <FilterBar
              vessels={vessels}
              selectedVessel={selectedVessel}
              onVesselChange={setSelectedVessel}
              fromDate={fromDate}
              onFromDateChange={setFromDate}
              toDate={toDate}
              onToDateChange={setToDate}
              onResetDates={() => {
                setFromDate('2025-05-01');
                setToDate('2025-09-30');
              }}
            />
            <VesselChart
              data={vesselData}
              loading={vesselLoading}
              error={vesselError}
              vessel={selectedVessel}
            />
          </>
        ) : (
          <>
            <AggregatedChart
              data={aggData}
              loading={aggLoading}
              error={aggError}
            />
            {role === 'admin' && (
              <DataEntryForm
                role={role}
                vessels={vessels}
                onSaved={handleEntrySaved}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}

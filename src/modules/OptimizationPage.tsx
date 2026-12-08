import React, { useCallback, useEffect, useState } from 'react';
import { Cpu, RefreshCw } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { DataTable, DataTableColumn } from '../components/ui/DataTable';
import { FormField, inputBaseClass, inputErrorClass } from '../components/ui/FormField';
import { StateView } from '../components/ui/StateView';
import { useApp } from '../context/AppContext';
import { resolveDataState } from '../hooks/useApiData';
import { ApiResult } from '../services/apiClient';
import { fleetApi } from '../services/fleetApi';
import { UI_BUTTON_OUTLINE, UI_BUTTON_PRIMARY, UI_CARD } from '../theme/tokens';
import { OptimizationRun, Vessel, Voyage } from '../types/fleet';

const FOUR_OBJECTIVES = [
  'Minimize fuel consumption (kg)',
  'Minimize CO2 emissions (kg)',
  'Minimize voyage cost',
  'Minimize travel time (h)',
];

export const OptimizationPage: React.FC = () => {
  const { navigate, addToast, preferences } = useApp();
  const [voyages, setVoyages] = useState<Voyage[]>([]);
  const [vessels, setVessels] = useState<Vessel[]>([]);
  const [runsLoading, setRunsLoading] = useState(true);
  const [runsResult, setRunsResult] = useState<ApiResult<OptimizationRun[]> | null>(null);

  const [selectedVoyageId, setSelectedVoyageId] = useState('');
  const [algorithm, setAlgorithm] = useState<'QIEA' | 'MO-QPSO'>('MO-QPSO');
  const [selectedVesselIds, setSelectedVesselIds] = useState<string[]>([]);
  const [enforceCargoCapacity, setEnforceCargoCapacity] = useState(true);
  const [enforceMaxDraft, setEnforceMaxDraft] = useState(true);
  const [enforceWeatherLimits, setEnforceWeatherLimits] = useState(true);
  const [enforceDeliveryDeadline, setEnforceDeliveryDeadline] = useState(true);
  const [maxWindSpeedKnots, setMaxWindSpeedKnots] = useState('');
  const [maxWaveHeightM, setMaxWaveHeightM] = useState('');
  const [populationSize, setPopulationSize] = useState('50');
  const [maxIterations, setMaxIterations] = useState('100');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const loadWorkspace = useCallback(async () => {
    setRunsLoading(true);
    const [voyRes, vesRes, runsRes] = await Promise.all([
      fleetApi.listVoyages(),
      fleetApi.listVessels(),
      fleetApi.listOptimizationRuns(),
    ]);
    setVoyages(voyRes.ok && Array.isArray(voyRes.data) ? voyRes.data : []);
    setVessels(vesRes.ok && Array.isArray(vesRes.data) ? vesRes.data : []);
    setRunsResult(runsRes);
    setRunsLoading(false);
  }, []);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  const toggleVessel = (id: string) => {
    setSelectedVesselIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const validate = (): boolean => {
    const errors: Record<string, string> = {};
    if (!selectedVoyageId) errors.voyageId = 'Select a voyage to optimize.';
    const pop = Number(populationSize);
    if (!populationSize.trim() || Number.isNaN(pop) || pop < 5) {
      errors.populationSize = 'Population size must be at least 5.';
    }
    const iter = Number(maxIterations);
    if (!maxIterations.trim() || Number.isNaN(iter) || iter < 5) {
      errors.maxIterations = 'Max iterations must be at least 5.';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleRunOptimization = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    const res = await fleetApi.runOptimization({
      voyageId: selectedVoyageId,
      algorithm,
      selectedVesselIds,
      constraints: {
        enforceCargoCapacity,
        enforceMaxDraft,
        enforceWeatherLimits,
        enforceDeliveryDeadline,
        maxWindSpeedKnots: maxWindSpeedKnots.trim() ? Number(maxWindSpeedKnots) : null,
        maxWaveHeightM: maxWaveHeightM.trim() ? Number(maxWaveHeightM) : null,
      },
      config: {
        populationSize: Number(populationSize),
        maxIterations: Number(maxIterations),
        objectives: FOUR_OBJECTIVES,
      },
    });
    setSubmitting(false);

    if (!res.ok) {
      addToast({
        type: 'error',
        title: 'Optimization request failed',
        message: res.error || 'Optimization engine service unavailable.',
      });
      return;
    }

    addToast({
      type: 'success',
      title: 'Optimization submitted',
      message: `${algorithm} optimization run queued in backend.`,
    });
    void loadWorkspace();
  };

  const runs = runsResult?.ok && Array.isArray(runsResult.data) ? runsResult.data : [];
  const runsState = resolveDataState(runsLoading, runsResult);
  const latestRun = runs.length > 0 ? runs[0] : null;

  const columns: DataTableColumn<OptimizationRun>[] = [
    {
      key: 'id',
      label: 'Run ID',
      render: (r) => <span className="tabular-nums font-medium">{r.id}</span>,
    },
    {
      key: 'algorithm',
      label: 'Algorithm',
      sortable: true,
      sortValue: (r) => r.algorithm,
      render: (r) => r.algorithm,
    },
    {
      key: 'voyageId',
      label: 'Voyage',
      render: (r) => <span className="tabular-nums">{r.voyageId}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      sortValue: (r) => r.status,
      render: (r) => `${r.status} (${r.progressPercent}%)`,
    },
    {
      key: 'bestFuelKg',
      label: 'Fuel (kg)',
      align: 'right',
      render: (r) => (r.bestFuelKg !== null ? r.bestFuelKg.toLocaleString() : '—'),
    },
    {
      key: 'bestCo2Kg',
      label: 'CO2 (kg)',
      align: 'right',
      render: (r) => (r.bestCo2Kg !== null ? r.bestCo2Kg.toLocaleString() : '—'),
    },
    {
      key: 'bestCost',
      label: 'Cost',
      align: 'right',
      render: (r) => (r.bestCost !== null ? `${r.currency} ${r.bestCost.toLocaleString()}` : '—'),
    },
    {
      key: 'bestDurationHours',
      label: 'Duration (h)',
      align: 'right',
      render: (r) => (r.bestDurationHours !== null ? r.bestDurationHours.toFixed(1) : '—'),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fleet Optimization Workspace"
        description="Configure QIEA fleet optimization and Multi-objective QPSO runs across vessel, cargo, draft, weather, and delivery constraints."
        actions={
          <button type="button" onClick={() => void loadWorkspace()} className={UI_BUTTON_OUTLINE}>
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            Refresh
          </button>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <section className={`xl:col-span-2 ${UI_CARD} p-5`}>
          <h2 className="text-xl font-semibold text-[var(--text-primary)] mb-4">
            Optimization Configuration & Constraints
          </h2>

          <form onSubmit={handleRunOptimization} noValidate className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField id="opt-voyage" label="Target Voyage" required error={formErrors.voyageId}>
                <select
                  id="opt-voyage"
                  value={selectedVoyageId}
                  onChange={(e) => setSelectedVoyageId(e.target.value)}
                  className={`${inputBaseClass} ${formErrors.voyageId ? inputErrorClass : ''}`}
                >
                  <option value="">
                    {voyages.length === 0 ? 'No voyages loaded from backend' : 'Select voyage'}
                  </option>
                  {voyages.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.voyageId} ({v.originPort} → {v.destinationPort})
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField id="opt-algorithm" label="Optimization Algorithm" required>
                <select
                  id="opt-algorithm"
                  value={algorithm}
                  onChange={(e) => setAlgorithm(e.target.value as 'QIEA' | 'MO-QPSO')}
                  className={inputBaseClass}
                >
                  <option value="QIEA">QIEA (Quantum-Inspired Evolutionary Algorithm — Fleet Optimization)</option>
                  <option value="MO-QPSO">Multi-objective QPSO (Pareto Multi-Objective Optimization)</option>
                </select>
              </FormField>

              <FormField
                id="opt-pop-size"
                label="Population / Swarm Size"
                required
                error={formErrors.populationSize}
              >
                <input
                  id="opt-pop-size"
                  type="number"
                  min="5"
                  value={populationSize}
                  onChange={(e) => setPopulationSize(e.target.value)}
                  className={`${inputBaseClass} ${formErrors.populationSize ? inputErrorClass : ''}`}
                />
              </FormField>

              <FormField
                id="opt-iterations"
                label="Maximum Iterations"
                required
                error={formErrors.maxIterations}
              >
                <input
                  id="opt-iterations"
                  type="number"
                  min="5"
                  value={maxIterations}
                  onChange={(e) => setMaxIterations(e.target.value)}
                  className={`${inputBaseClass} ${formErrors.maxIterations ? inputErrorClass : ''}`}
                />
              </FormField>

              <FormField id="opt-max-wind" label="Weather Wind Limit Override" unit="knots">
                <input
                  id="opt-max-wind"
                  type="number"
                  min="0"
                  step="0.1"
                  value={maxWindSpeedKnots}
                  onChange={(e) => setMaxWindSpeedKnots(e.target.value)}
                  placeholder="Optional"
                  className={inputBaseClass}
                />
              </FormField>

              <FormField id="opt-max-wave" label="Weather Wave Limit Override" unit="m">
                <input
                  id="opt-max-wave"
                  type="number"
                  min="0"
                  step="0.1"
                  value={maxWaveHeightM}
                  onChange={(e) => setMaxWaveHeightM(e.target.value)}
                  placeholder="Optional"
                  className={inputBaseClass}
                />
              </FormField>
            </div>

            <div className="border-t border-[var(--border-color)] pt-4">
              <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-2.5">
                Operational Constraints
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[13px] text-[var(--text-primary)]">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enforceCargoCapacity}
                    onChange={(e) => setEnforceCargoCapacity(e.target.checked)}
                    className="w-4 h-4 rounded border-[var(--border-color)] accent-[#27AE60]"
                  />
                  <span>Enforce vessel & cargo capacity constraints</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enforceMaxDraft}
                    onChange={(e) => setEnforceMaxDraft(e.target.checked)}
                    className="w-4 h-4 rounded border-[var(--border-color)] accent-[#27AE60]"
                  />
                  <span>Enforce maximum draft constraints</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enforceWeatherLimits}
                    onChange={(e) => setEnforceWeatherLimits(e.target.checked)}
                    className="w-4 h-4 rounded border-[var(--border-color)] accent-[#27AE60]"
                  />
                  <span>Enforce vessel weather tolerance limits</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enforceDeliveryDeadline}
                    onChange={(e) => setEnforceDeliveryDeadline(e.target.checked)}
                    className="w-4 h-4 rounded border-[var(--border-color)] accent-[#27AE60]"
                  />
                  <span>Enforce required cargo delivery deadlines</span>
                </label>
              </div>
            </div>

            <div className="border-t border-[var(--border-color)] pt-4">
              <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-2">
                Candidate Vessel Availability ({vessels.length})
              </h3>
              {vessels.length === 0 ? (
                <p className="text-[13px] text-[var(--text-secondary)]">
                  No registered vessels loaded from backend. Register vessels to filter candidate pool.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto p-2 border border-[var(--border-color)] rounded-md">
                  {vessels.map((v) => (
                    <label
                      key={v.id}
                      className="flex items-center gap-2 text-[13px] text-[var(--text-primary)] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedVesselIds.includes(v.id)}
                        onChange={() => toggleVessel(v.id)}
                        className="w-4 h-4 rounded border-[var(--border-color)] accent-[#27AE60]"
                      />
                      <span>
                        {v.name} — {v.operationalStatus} ({v.cargoCapacity} {v.cargoCapacityUnit})
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button type="submit" disabled={submitting} className={UI_BUTTON_PRIMARY}>
                <Cpu className="w-4 h-4" aria-hidden="true" />
                <span>{submitting ? 'Submitting Run...' : 'Execute Optimization'}</span>
              </button>
            </div>
          </form>
        </section>

        <section className="space-y-4">
          <div className={`${UI_CARD} p-5`}>
            <h2 className="text-xl font-semibold text-[var(--text-primary)] mb-3">
              Optimization Objectives
            </h2>
            <ol className="space-y-2 text-[13px] text-[var(--text-primary)]">
              {FOUR_OBJECTIVES.map((obj, idx) => (
                <li key={obj} className="flex items-center gap-2">
                  <span className="font-semibold text-[#176B87] dark:text-[#18A999] tabular-nums">
                    0{idx + 1}.
                  </span>
                  <span>{obj}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className={`${UI_CARD} p-5 space-y-3`}>
            <h2 className="text-xl font-semibold text-[var(--text-primary)]">
              Latest Optimization Progress
            </h2>
            {latestRun ? (
              <div className="space-y-3 text-[13px]">
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">Algorithm / Status</span>
                  <span className="font-semibold text-[var(--text-primary)]">
                    {latestRun.algorithm} · {latestRun.status}
                  </span>
                </div>
                <div className="w-full h-2 bg-[var(--bg-elevated)] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#27AE60]"
                    style={{ width: `${Math.min(100, Math.max(0, latestRun.progressPercent))}%` }}
                  />
                </div>
                <p className="text-[var(--text-secondary)]">{latestRun.summaryMessage}</p>
              </div>
            ) : (
              <StateView
                compact
                state="empty"
                emptyTitle="No optimization results available"
                emptyDescription="Submit an optimization run to track QIEA / Multi-objective QPSO execution progress."
              />
            )}
          </div>
        </section>
      </div>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-[var(--text-primary)]">
          Optimization Run History
        </h2>
        <DataTable
          rows={runs}
          columns={columns}
          getRowKey={(r) => r.id}
          state={runsState}
          pageSizeDefault={preferences.defaultPageSize}
          searchPlaceholder="Search runs by ID, voyage, or algorithm..."
          searchFilter={(r, q) =>
            r.id.toLowerCase().includes(q) ||
            r.voyageId.toLowerCase().includes(q) ||
            r.algorithm.toLowerCase().includes(q)
          }
          emptyTitle="No optimization results available"
          emptyDescription="Executed QIEA and Multi-objective QPSO optimization runs returned by the backend will appear here."
          errorMessage={runsResult?.error}
          onRetry={() => void loadWorkspace()}
          onConfigureBackend={() => navigate('settings')}
        />
      </section>
    </div>
  );
};

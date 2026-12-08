import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, RefreshCw } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { BackendChart } from '../components/ui/BackendChart';
import { DataTable, DataTableColumn } from '../components/ui/DataTable';
import { StateView } from '../components/ui/StateView';
import { useApp } from '../context/AppContext';
import { resolveDataState } from '../hooks/useApiData';
import { ApiResult } from '../services/apiClient';
import { fleetApi } from '../services/fleetApi';
import { THEME_COLORS, UI_BUTTON_OUTLINE, UI_CARD } from '../theme/tokens';
import { OptimizationRun, ParetoSolution } from '../types/fleet';

export const ParetoComparisonPage: React.FC = () => {
  const { navigate, addToast, preferences } = useApp();
  const [runs, setRuns] = useState<OptimizationRun[]>([]);
  const [selectedRunId, setSelectedRunId] = useState('');
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<ApiResult<ParetoSolution[]> | null>(null);
  const [inspectedSolution, setInspectedSolution] = useState<ParetoSolution | null>(null);
  const [selectingId, setSelectingId] = useState<string | null>(null);

  const loadPareto = useCallback(async (runId?: string) => {
    setLoading(true);
    const [runsRes, solRes] = await Promise.all([
      fleetApi.listOptimizationRuns(),
      fleetApi.listParetoSolutions(runId || undefined),
    ]);
    if (runsRes.ok && Array.isArray(runsRes.data)) {
      setRuns(runsRes.data);
    }
    setResult(solRes);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadPareto(selectedRunId);
  }, [loadPareto, selectedRunId]);

  const solutions = useMemo(
    () => (result?.ok && Array.isArray(result.data) ? result.data : []),
    [result],
  );
  const dataState = resolveDataState(loading, result);

  const handleSelectSolution = async (sol: ParetoSolution) => {
    setSelectingId(sol.id);
    const res = await fleetApi.selectParetoSolution(sol.id);
    setSelectingId(null);

    if (!res.ok) {
      addToast({
        type: 'error',
        title: 'Could not select solution',
        message: res.error || 'Backend service unavailable.',
      });
      return;
    }

    addToast({
      type: 'success',
      title: 'Pareto solution selected',
      message: `Solution #${sol.solutionIndex} (${sol.vesselName}) marked as selected.`,
    });
    void loadPareto(selectedRunId);
  };

  const scatterChartConfig = useMemo(() => {
    if (solutions.length === 0) return null;
    return {
      type: 'scatter' as const,
      data: {
        datasets: [
          {
            label: 'Candidate Pareto Solutions',
            data: solutions
              .filter((s) => !s.isSelected)
              .map((s) => ({ x: s.durationHours, y: s.fuelConsumptionKg })),
            backgroundColor: THEME_COLORS.chart.fuelConsumption,
            pointRadius: 5,
          },
          {
            label: 'Selected Pareto Solution',
            data: solutions
              .filter((s) => s.isSelected)
              .map((s) => ({ x: s.durationHours, y: s.fuelConsumptionKg })),
            backgroundColor: THEME_COLORS.chart.selectedPareto,
            pointRadius: 7,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
      },
    };
  }, [solutions]);

  const barChartConfig = useMemo(() => {
    if (solutions.length === 0) return null;
    return {
      type: 'bar' as const,
      data: {
        labels: solutions.map((s) => `#${s.solutionIndex}`),
        datasets: [
          {
            label: 'CO2 Emissions (kg)',
            data: solutions.map((s) => s.co2EmissionsKg),
            backgroundColor: THEME_COLORS.chart.co2Emissions,
          },
          {
            label: 'Voyage Cost',
            data: solutions.map((s) => s.voyageCost),
            backgroundColor: THEME_COLORS.chart.fuelExpenditure,
          },
          {
            label: 'Duration (h)',
            data: solutions.map((s) => s.durationHours),
            backgroundColor: THEME_COLORS.chart.voyageDuration,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
      },
    };
  }, [solutions]);

  const columns: DataTableColumn<ParetoSolution>[] = [
    {
      key: 'solutionIndex',
      label: 'Solution',
      sortable: true,
      sortValue: (s) => s.solutionIndex,
      render: (s) => <span className="tabular-nums font-medium">#{s.solutionIndex}</span>,
    },
    {
      key: 'vesselName',
      label: 'Vessel',
      sortable: true,
      sortValue: (s) => s.vesselName,
      render: (s) => s.vesselName,
    },
    {
      key: 'fuelConsumptionKg',
      label: 'Fuel (kg)',
      align: 'right',
      sortable: true,
      sortValue: (s) => s.fuelConsumptionKg,
      render: (s) => s.fuelConsumptionKg.toLocaleString(),
    },
    {
      key: 'co2EmissionsKg',
      label: 'CO2 (kg)',
      align: 'right',
      sortable: true,
      sortValue: (s) => s.co2EmissionsKg,
      render: (s) => s.co2EmissionsKg.toLocaleString(),
    },
    {
      key: 'voyageCost',
      label: 'Cost',
      align: 'right',
      sortable: true,
      sortValue: (s) => s.voyageCost,
      render: (s) => `${s.currency} ${s.voyageCost.toLocaleString()}`,
    },
    {
      key: 'durationHours',
      label: 'Duration (h)',
      align: 'right',
      sortable: true,
      sortValue: (s) => s.durationHours,
      render: (s) => s.durationHours.toFixed(1),
    },
    {
      key: 'feasible',
      label: 'Feasibility',
      render: (s) => (s.feasible ? 'Feasible' : 'Infeasible'),
    },
    {
      key: 'actions',
      label: 'Select',
      render: (s) => (
        <button
          type="button"
          disabled={selectingId === s.id || s.isSelected}
          onClick={(e) => {
            e.stopPropagation();
            void handleSelectSolution(s);
          }}
          className={`inline-flex items-center gap-1 px-2.5 py-1 text-[13px] font-semibold rounded border transition-colors ${
            s.isSelected
              ? 'border-[#27AE60] text-[#27AE60] bg-[var(--bg-success)]'
              : 'border-[var(--border-color)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
          }`}
        >
          <Check className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{s.isSelected ? 'Selected' : selectingId === s.id ? 'Saving...' : 'Select'}</span>
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pareto Solution Comparison"
        description="Compare non-dominated multi-objective Pareto solutions across fuel consumption, CO2 emissions, voyage cost, duration, and feasibility."
        actions={
          <button
            type="button"
            onClick={() => void loadPareto(selectedRunId)}
            className={UI_BUTTON_OUTLINE}
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            Refresh
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <BackendChart
          title="Fuel Consumption vs. Duration Trade-off"
          subtitle="Non-dominated Pareto frontier from backend optimization run"
          state={dataState}
          hasData={solutions.length > 0}
          config={scatterChartConfig}
          emptyTitle="No Pareto front points available"
          emptyDescription="Pareto trade-off scatter plots render once Multi-objective QPSO returns candidate solutions."
          errorMessage={result?.error}
          onRetry={() => void loadPareto(selectedRunId)}
        />

        <BackendChart
          title="CO2 Emissions & Cost Objective Comparison"
          subtitle="Objective comparison across candidate Pareto solutions"
          state={dataState}
          hasData={solutions.length > 0}
          config={barChartConfig}
          emptyTitle="No objective comparison available"
          emptyDescription="Objective comparison charts render once Pareto solutions exist."
          errorMessage={result?.error}
          onRetry={() => void loadPareto(selectedRunId)}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2">
          <DataTable
            rows={solutions}
            columns={columns}
            getRowKey={(s) => s.id}
            state={dataState}
            pageSizeDefault={preferences.defaultPageSize}
            searchPlaceholder="Search solutions by vessel or feasibility..."
            searchFilter={(s, q) =>
              s.vesselName.toLowerCase().includes(q) ||
              (s.feasible ? 'feasible' : 'infeasible').includes(q)
            }
            filterBar={
              <select
                aria-label="Filter by optimization run"
                value={selectedRunId}
                onChange={(e) => setSelectedRunId(e.target.value)}
                className="px-2.5 py-1.5 text-[13px] rounded-md border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)]"
              >
                <option value="">All Optimization Runs</option>
                {runs.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.id} ({r.algorithm})
                  </option>
                ))}
              </select>
            }
            emptyTitle="No Pareto solutions available"
            emptyDescription="Run fleet optimization via the Optimization Workspace to populate candidate Pareto solutions."
            errorMessage={result?.error}
            onRetry={() => void loadPareto(selectedRunId)}
            onConfigureBackend={() => navigate('settings')}
            onRowClick={(s) => setInspectedSolution(s)}
          />
        </div>

        <section className={`${UI_CARD} p-5`}>
          <h2 className="text-xl font-semibold text-[var(--text-primary)] mb-3">
            Selected Solution Details
          </h2>
          {inspectedSolution ? (
            <dl className="space-y-2.5 text-[13px]">
              {[
                ['Solution Index', `#${inspectedSolution.solutionIndex}`],
                ['Vessel', inspectedSolution.vesselName],
                ['Fuel Consumption', `${inspectedSolution.fuelConsumptionKg.toLocaleString()} kg`],
                ['CO2 Emissions', `${inspectedSolution.co2EmissionsKg.toLocaleString()} kg`],
                ['Voyage Cost', `${inspectedSolution.currency} ${inspectedSolution.voyageCost.toLocaleString()}`],
                ['Duration', `${inspectedSolution.durationHours.toFixed(1)} h`],
                ['Feasibility', inspectedSolution.feasible ? 'Feasible' : 'Infeasible'],
                ['Constraint Notes', inspectedSolution.constraintNotes || 'All constraints satisfied'],
              ].map(([label, val]) => (
                <div key={label} className="flex justify-between gap-2 border-b border-[var(--border-color)] pb-2">
                  <dt className="text-[var(--text-secondary)]">{label}</dt>
                  <dd className="font-semibold text-[var(--text-primary)] text-right">{val}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <StateView
              compact
              state="empty"
              emptyTitle="No solution inspected"
              emptyDescription="Select a Pareto solution row from the table to inspect full constraint feasibility and objective trade-offs."
            />
          )}
        </section>
      </div>
    </div>
  );
};

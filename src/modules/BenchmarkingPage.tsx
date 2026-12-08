import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { BackendChart } from '../components/ui/BackendChart';
import { DataTable, DataTableColumn } from '../components/ui/DataTable';
import { useApp } from '../context/AppContext';
import { resolveDataState } from '../hooks/useApiData';
import { ApiResult } from '../services/apiClient';
import { fleetApi } from '../services/fleetApi';
import { THEME_COLORS, UI_BUTTON_OUTLINE } from '../theme/tokens';
import { BenchmarkMetric } from '../types/fleet';

const ALGORITHMS: Array<BenchmarkMetric['algorithm']> = [
  'QIEA',
  'MO-QPSO',
  'NSGA-II',
  'GA',
  'PSO',
];

const BENCHMARK_SERIES_COLORS = [
  THEME_COLORS.brand.oceanBlue,
  THEME_COLORS.brand.emeraldGreen,
  THEME_COLORS.brand.oceanTeal,
  THEME_COLORS.semantic.warning,
  THEME_COLORS.chart.baseline,
];

export const BenchmarkingPage: React.FC = () => {
  const { navigate, preferences } = useApp();
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<ApiResult<BenchmarkMetric[]> | null>(null);
  const [activeMetricTab, setActiveMetricTab] = useState<
    'hypervolume' | 'convergence' | 'runtime' | 'scalability'
  >('hypervolume');
  const [algorithmFilter, setAlgorithmFilter] = useState<string>('ALL');

  const loadBenchmarks = useCallback(async () => {
    setLoading(true);
    const res = await fleetApi.listBenchmarks();
    setResult(res);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadBenchmarks();
  }, [loadBenchmarks]);

  const rawRows = useMemo(
    () => (result?.ok && Array.isArray(result.data) ? result.data : []),
    [result],
  );
  const filteredRows = useMemo(() => {
    if (algorithmFilter === 'ALL') return rawRows;
    return rawRows.filter((r) => r.algorithm === algorithmFilter);
  }, [rawRows, algorithmFilter]);

  const dataState = resolveDataState(loading, result);

  const primaryChartConfig = useMemo(() => {
    if (filteredRows.length === 0) return null;
    if (activeMetricTab === 'convergence') {
      return {
        type: 'line' as const,
        data: {
          labels: filteredRows[0].generationalProgress.map((_, idx) => `Gen ${idx + 1}`),
          datasets: filteredRows.map((row, idx) => ({
            label: `${row.algorithm} (${row.problemScale})`,
            data: row.generationalProgress,
            borderColor: BENCHMARK_SERIES_COLORS[idx % BENCHMARK_SERIES_COLORS.length],
            tension: 0.2,
          })),
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
        },
      };
    }

    const values =
      activeMetricTab === 'hypervolume'
        ? filteredRows.map((r) => r.hypervolume)
        : activeMetricTab === 'runtime'
          ? filteredRows.map((r) => r.runtimeSeconds)
          : filteredRows.map((r) => r.paretoFrontSize);

    const datasetLabel =
      activeMetricTab === 'hypervolume'
        ? 'Hypervolume'
        : activeMetricTab === 'runtime'
          ? 'Runtime (seconds)'
          : 'Pareto Front Size (Scalability)';

    const barColor =
      activeMetricTab === 'hypervolume'
        ? THEME_COLORS.chart.co2Emissions
        : activeMetricTab === 'runtime'
          ? THEME_COLORS.chart.voyageDuration
          : THEME_COLORS.chart.fuelConsumption;

    return {
      type: 'bar' as const,
      data: {
        labels: filteredRows.map((r) => `${r.algorithm} (${r.problemScale})`),
        datasets: [
          {
            label: datasetLabel,
            data: values,
            backgroundColor: barColor,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
      },
    };
  }, [filteredRows, activeMetricTab]);

  const columns: DataTableColumn<BenchmarkMetric>[] = [
    {
      key: 'algorithm',
      label: 'Algorithm',
      sortable: true,
      sortValue: (b) => b.algorithm,
      render: (b) => <span className="font-semibold">{b.algorithm}</span>,
    },
    {
      key: 'problemScale',
      label: 'Scalability / Scale',
      sortable: true,
      sortValue: (b) => b.problemScale,
      render: (b) => b.problemScale,
    },
    {
      key: 'hypervolume',
      label: 'Hypervolume',
      align: 'right',
      sortable: true,
      sortValue: (b) => b.hypervolume,
      render: (b) => b.hypervolume.toFixed(4),
    },
    {
      key: 'convergenceRate',
      label: 'Convergence',
      align: 'right',
      sortable: true,
      sortValue: (b) => b.convergenceRate,
      render: (b) => b.convergenceRate.toFixed(4),
    },
    {
      key: 'runtimeSeconds',
      label: 'Runtime (s)',
      align: 'right',
      sortable: true,
      sortValue: (b) => b.runtimeSeconds,
      render: (b) => b.runtimeSeconds.toFixed(2),
    },
    {
      key: 'generations',
      label: 'Generations',
      align: 'right',
      sortable: true,
      sortValue: (b) => b.generations,
      render: (b) => b.generations.toLocaleString(),
    },
    {
      key: 'paretoFrontSize',
      label: 'Pareto Front Size',
      align: 'right',
      sortable: true,
      sortValue: (b) => b.paretoFrontSize,
      render: (b) => b.paretoFrontSize.toLocaleString(),
    },
    {
      key: 'summary',
      label: 'Performance Summary',
      render: (b) => b.summary,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Algorithm Benchmarking"
        description="Compare QIEA, Multi-objective QPSO, NSGA-II, GA, and PSO across hypervolume, generational convergence, runtime, Pareto front quality, and scalability."
        actions={
          <button type="button" onClick={() => void loadBenchmarks()} className={UI_BUTTON_OUTLINE}>
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            Refresh
          </button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-md">
          {[
            { id: 'hypervolume', label: 'Hypervolume' },
            { id: 'convergence', label: 'Generational Convergence' },
            { id: 'runtime', label: 'Runtime' },
            { id: 'scalability', label: 'Pareto Front & Scalability' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() =>
                setActiveMetricTab(
                  tab.id as 'hypervolume' | 'convergence' | 'runtime' | 'scalability',
                )
              }
              className={`px-3 py-1.5 text-[13px] font-semibold rounded transition-colors whitespace-nowrap shrink-0 ${
                activeMetricTab === tab.id
                  ? 'bg-[#176B87] text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <p className="text-[13px] text-[var(--text-secondary)]">
          Supported algorithms: {ALGORITHMS.join(' · ')}
        </p>
      </div>

      <BackendChart
        title={`Benchmark Comparison: ${
          activeMetricTab === 'hypervolume'
            ? 'Hypervolume Indicator'
            : activeMetricTab === 'convergence'
              ? 'Generational Progress & Convergence'
              : activeMetricTab === 'runtime'
                ? 'Execution Runtime (s)'
                : 'Pareto Front Size & Scalability'
        }`}
        subtitle="Backend-computed algorithm evaluation metrics"
        state={dataState}
        hasData={filteredRows.length > 0}
        config={primaryChartConfig}
        emptyTitle="No benchmark results available"
        emptyDescription="Benchmark comparisons across QIEA, Multi-objective QPSO, NSGA-II, GA, and PSO will display once backend benchmark experiments are available."
        errorMessage={result?.error}
        onRetry={() => void loadBenchmarks()}
      />

      <DataTable
        rows={filteredRows}
        columns={columns}
        getRowKey={(b) => b.id}
        state={dataState}
        pageSizeDefault={preferences.defaultPageSize}
        searchPlaceholder="Search benchmarks by algorithm, scale, or summary..."
        searchFilter={(b, q) =>
          b.algorithm.toLowerCase().includes(q) ||
          b.problemScale.toLowerCase().includes(q) ||
          b.summary.toLowerCase().includes(q)
        }
        filterBar={
          <select
            aria-label="Filter by algorithm"
            value={algorithmFilter}
            onChange={(e) => setAlgorithmFilter(e.target.value)}
            className="px-2.5 py-1.5 text-[13px] rounded-md border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)]"
          >
            <option value="ALL">All Algorithms</option>
            {ALGORITHMS.map((alg) => (
              <option key={alg} value={alg}>
                {alg}
              </option>
            ))}
          </select>
        }
        emptyTitle="No benchmark results available"
        emptyDescription="Execute algorithm benchmarks on the backend service to populate hypervolume, convergence, runtime, and scalability metrics."
        errorMessage={result?.error}
        onRetry={() => void loadBenchmarks()}
        onConfigureBackend={() => navigate('settings')}
      />
    </div>
  );
};

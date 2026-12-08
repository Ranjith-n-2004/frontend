import React, { useCallback, useEffect, useState } from 'react';
import { Download, FileJson, RefreshCw } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { StateView } from '../components/ui/StateView';
import { useApp } from '../context/AppContext';
import { resolveDataState } from '../hooks/useApiData';
import { ApiResult } from '../services/apiClient';
import { fleetApi } from '../services/fleetApi';
import { UI_BUTTON_OUTLINE, UI_BUTTON_SECONDARY, UI_CARD } from '../theme/tokens';
import { ReportCategory, ReportRecord } from '../types/fleet';

const CATEGORIES: Array<{ id: ReportCategory; label: string }> = [
  { id: 'voyage', label: 'Voyage Reports' },
  { id: 'fuel', label: 'Fuel Consumption Reports' },
  { id: 'co2', label: 'CO2 Emission Reports' },
  { id: 'expenditure', label: 'Fuel Expenditure Reports' },
  { id: 'optimization', label: 'Fleet Optimization Reports' },
  { id: 'benchmark', label: 'Benchmark Reports' },
];

export const ReportsPage: React.FC = () => {
  const { navigate, addToast } = useApp();
  const [category, setCategory] = useState<ReportCategory>('voyage');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<ApiResult<ReportRecord[]> | null>(null);

  const loadReports = useCallback(async () => {
    setLoading(true);
    const res = await fleetApi.listReports({
      category,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
    });
    setResult(res);
    setLoading(false);
  }, [category, startDate, endDate]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const reports = result?.ok && Array.isArray(result.data) ? result.data : [];
  const dataState = resolveDataState(loading, result);
  const activeReport = reports.length > 0 ? reports[0] : null;
  const hasExportableData = Boolean(activeReport && activeReport.rows.length > 0);

  const handleExportCsv = () => {
    if (!activeReport || activeReport.rows.length === 0) return;
    const header = activeReport.columns.join(',');
    const body = activeReport.rows
      .map((row) =>
        activeReport.columns
          .map((col) => `"${String(row[col] ?? '').replace(/"/g, '""')}"`)
          .join(','),
      )
      .join('\n');
    const blob = new Blob([`${header}\n${body}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeReport.category}-report-${activeReport.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    addToast({ type: 'success', title: 'CSV exported', message: `${activeReport.title} downloaded.` });
  };

  const handleExportJson = () => {
    if (!activeReport || activeReport.rows.length === 0) return;
    const blob = new Blob([JSON.stringify(activeReport, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeReport.category}-report-${activeReport.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
    addToast({ type: 'success', title: 'JSON exported', message: `${activeReport.title} downloaded.` });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Operational Reports & Exports"
        description="Filter and export backend-generated reports across voyages, fuel consumption, CO2 emissions, fuel expenditure, fleet optimization, and benchmarks."
        actions={
          <>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={!hasExportableData}
              className={UI_BUTTON_OUTLINE}
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              disabled={!hasExportableData}
              className={UI_BUTTON_OUTLINE}
            >
              <FileJson className="w-4 h-4" aria-hidden="true" />
              Export JSON
            </button>
          </>
        }
      />

      <div className={`${UI_CARD} p-4 flex flex-col lg:flex-row lg:items-end justify-between gap-4`}>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-3 py-1.5 text-[13px] font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                category === cat.id
                  ? 'bg-[#176B87] text-white'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void loadReports();
          }}
          className="flex flex-wrap items-end gap-2.5"
        >
          <div className="flex flex-col gap-1">
            <label htmlFor="report-start" className="text-[12px] text-[var(--text-secondary)]">
              Start Date
            </label>
            <input
              id="report-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-2.5 py-1.5 text-[13px] rounded-md border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)]"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="report-end" className="text-[12px] text-[var(--text-secondary)]">
              End Date
            </label>
            <input
              id="report-end"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-2.5 py-1.5 text-[13px] rounded-md border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)]"
            />
          </div>
          <button type="submit" className={`${UI_BUTTON_SECONDARY} py-1.5 px-3.5 text-[13px]`}>
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            Fetch Report
          </button>
        </form>
      </div>

      {dataState !== 'success' || !activeReport ? (
        <StateView
          state={dataState === 'success' ? 'empty' : dataState}
          emptyTitle="No reports generated yet"
          emptyDescription="Reports are compiled by the backend reporting service. Export controls remain disabled until actual report data is available."
          errorMessage={result?.error}
          onRetry={() => void loadReports()}
          onConfigureBackend={() => navigate('settings')}
        />
      ) : (
        <div className={`${UI_CARD} overflow-hidden`}>
          <div className="px-5 py-4 border-b border-[var(--border-color)] flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-[var(--text-primary)]">
                {activeReport.title}
              </h2>
              <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
                Generated {activeReport.generatedAt} · Period {activeReport.periodStart} to{' '}
                {activeReport.periodEnd}
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px] sm:text-sm">
              <thead>
                <tr className="border-b border-[var(--border-color)] bg-[var(--bg-elevated)]">
                  {activeReport.columns.map((col) => (
                    <th key={col} className="px-4 py-2.5 font-semibold text-[var(--text-secondary)]">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {activeReport.rows.map((row, idx) => (
                  <tr key={idx} className="h-10">
                    {activeReport.columns.map((col) => (
                      <td key={col} className="px-4 py-2 tabular-nums">
                        {row[col] ?? '—'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

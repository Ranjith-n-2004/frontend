import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { DataTable, DataTableColumn } from '../components/ui/DataTable';
import { useApp } from '../context/AppContext';
import { resolveDataState } from '../hooks/useApiData';
import { ApiResult } from '../services/apiClient';
import { fleetApi } from '../services/fleetApi';
import { UI_BUTTON_OUTLINE, UI_BUTTON_SECONDARY } from '../theme/tokens';
import { WeatherRecord } from '../types/fleet';

export const WeatherPage: React.FC = () => {
  const { navigate, preferences } = useApp();
  const [regionFilter, setRegionFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<ApiResult<WeatherRecord[]> | null>(null);

  const loadWeather = useCallback(async (region?: string) => {
    setLoading(true);
    const params = region && region.trim() ? { region: region.trim() } : undefined;
    const res = await fleetApi.listWeather(params);
    setResult(res);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadWeather();
  }, [loadWeather]);

  const rows = result?.ok && Array.isArray(result.data) ? result.data : [];
  const dataState = resolveDataState(loading, result);

  const columns: DataTableColumn<WeatherRecord>[] = [
    {
      key: 'regionOrPort',
      label: 'Region / Maritime Zone',
      sortable: true,
      sortValue: (w) => w.regionOrPort,
      render: (w) => w.regionOrPort,
    },
    {
      key: 'windSpeedKnots',
      label: 'Wind Speed (kn)',
      align: 'right',
      sortable: true,
      sortValue: (w) => w.windSpeedKnots,
      render: (w) => `${w.windSpeedKnots.toFixed(1)} kn`,
    },
    {
      key: 'waveHeightM',
      label: 'Wave Height (m)',
      align: 'right',
      sortable: true,
      sortValue: (w) => w.waveHeightM,
      render: (w) => `${w.waveHeightM.toFixed(2)} m`,
    },
    {
      key: 'recordedAt',
      label: 'Timestamp',
      sortable: true,
      sortValue: (w) => w.recordedAt,
      render: (w) => <span className="tabular-nums">{w.recordedAt}</span>,
    },
    {
      key: 'routeImpactEvaluation',
      label: 'Route Impact Evaluation',
      render: (w) => w.routeImpactEvaluation,
    },
    {
      key: 'dataSource',
      label: 'Digital Data Source',
      render: (w) => w.dataSource,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Marine Weather Information"
        description="Digital marine weather observations and forecasts (wind speed, wave height, timestamps, and route impact evaluation) retrieved from connected maritime weather services."
        actions={
          <button
            type="button"
            onClick={() => void loadWeather(regionFilter)}
            className={UI_BUTTON_OUTLINE}
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            Refresh
          </button>
        }
      />

      <DataTable
        rows={rows}
        columns={columns}
        getRowKey={(w) => w.id}
        state={dataState}
        pageSizeDefault={preferences.defaultPageSize}
        searchPlaceholder="Search by region, route impact, or data source..."
        searchFilter={(w, q) =>
          w.regionOrPort.toLowerCase().includes(q) ||
          w.routeImpactEvaluation.toLowerCase().includes(q) ||
          w.dataSource.toLowerCase().includes(q)
        }
        filterBar={
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void loadWeather(regionFilter);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
              placeholder="Query region or port..."
              aria-label="Query weather by region or port"
              className="px-2.5 py-1.5 text-[13px] rounded-md border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)]"
            />
            <button type="submit" className={`${UI_BUTTON_SECONDARY} py-1.5 px-3 text-[13px]`}>
              Query
            </button>
          </form>
        }
        emptyTitle="No weather records available"
        emptyDescription="Marine weather measurements and route evaluation timestamps will display once the digital weather service is connected."
        errorMessage={result?.error}
        onRetry={() => void loadWeather(regionFilter)}
        onConfigureBackend={() => navigate('settings')}
      />
    </div>
  );
};

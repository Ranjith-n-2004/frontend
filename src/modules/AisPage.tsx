import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { DataTable, DataTableColumn } from '../components/ui/DataTable';
import { MaritimeMap } from '../components/ui/MaritimeMap';
import { useApp } from '../context/AppContext';
import { resolveDataState } from '../hooks/useApiData';
import { ApiResult } from '../services/apiClient';
import { fleetApi } from '../services/fleetApi';
import { UI_BUTTON_OUTLINE, UI_BUTTON_SECONDARY } from '../theme/tokens';
import { AisRecord } from '../types/fleet';

export const AisPage: React.FC = () => {
  const { navigate, preferences } = useApp();
  const [mmsiQuery, setMmsiQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<ApiResult<AisRecord[]> | null>(null);

  const loadAis = useCallback(async (mmsi?: string) => {
    setLoading(true);
    const params = mmsi && mmsi.trim() ? { mmsi: mmsi.trim() } : undefined;
    const res = await fleetApi.listAisRecords(params);
    setResult(res);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadAis();
  }, [loadAis]);

  const rows = result?.ok && Array.isArray(result.data) ? result.data : [];
  const dataState = resolveDataState(loading, result);

  const columns: DataTableColumn<AisRecord>[] = [
    {
      key: 'mmsi',
      label: 'MMSI',
      sortable: true,
      sortValue: (a) => a.mmsi,
      render: (a) => <span className="tabular-nums font-medium">{a.mmsi}</span>,
    },
    {
      key: 'imo',
      label: 'IMO',
      render: (a) => <span className="tabular-nums">{a.imo}</span>,
    },
    {
      key: 'vesselName',
      label: 'Vessel Name',
      sortable: true,
      sortValue: (a) => a.vesselName,
      render: (a) => a.vesselName,
    },
    {
      key: 'coordinates',
      label: 'Lat / Lon',
      render: (a) => (
        <span className="tabular-nums">
          {a.latitude.toFixed(4)}, {a.longitude.toFixed(4)}
        </span>
      ),
    },
    {
      key: 'speedOverGroundKnots',
      label: 'SOG (kn)',
      align: 'right',
      sortable: true,
      sortValue: (a) => a.speedOverGroundKnots,
      render: (a) => a.speedOverGroundKnots.toFixed(1),
    },
    {
      key: 'courseOverGroundDeg',
      label: 'COG (°)',
      align: 'right',
      render: (a) => `${a.courseOverGroundDeg.toFixed(1)}°`,
    },
    {
      key: 'navigationStatus',
      label: 'Nav Status',
      render: (a) => a.navigationStatus,
    },
    {
      key: 'timestamp',
      label: 'Timestamp',
      sortable: true,
      sortValue: (a) => a.timestamp,
      render: (a) => <span className="tabular-nums">{a.timestamp}</span>,
    },
    {
      key: 'dataSource',
      label: 'Data Source',
      render: (a) => a.dataSource,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="AIS Information & Route History"
        description="Historical vessel positions, speed/course over ground, and maritime route history from digital AIS data sources."
        actions={
          <button
            type="button"
            onClick={() => void loadAis(mmsiQuery)}
            className={UI_BUTTON_OUTLINE}
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            Refresh
          </button>
        }
      />

      <MaritimeMap
        aisPositions={rows}
        heightClass="h-[340px]"
        emptyMessage="No AIS position coordinates loaded. Historical vessel markers will plot once the digital AIS service returns records."
      />

      <DataTable
        rows={rows}
        columns={columns}
        getRowKey={(a) => a.id}
        state={dataState}
        pageSizeDefault={preferences.defaultPageSize}
        searchPlaceholder="Search by MMSI, IMO, vessel name, or data source..."
        searchFilter={(a, q) =>
          a.mmsi.toLowerCase().includes(q) ||
          a.imo.toLowerCase().includes(q) ||
          a.vesselName.toLowerCase().includes(q) ||
          a.dataSource.toLowerCase().includes(q)
        }
        filterBar={
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void loadAis(mmsiQuery);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={mmsiQuery}
              onChange={(e) => setMmsiQuery(e.target.value)}
              placeholder="Filter by MMSI..."
              aria-label="Filter AIS records by MMSI"
              className="px-2.5 py-1.5 text-[13px] rounded-md border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)]"
            />
            <button type="submit" className={`${UI_BUTTON_SECONDARY} py-1.5 px-3 text-[13px]`}>
              Query
            </button>
          </form>
        }
        emptyTitle="No AIS position records available"
        emptyDescription="Digital AIS position logs and route history will appear here once connected to the backend AIS ingestion service."
        errorMessage={result?.error}
        onRetry={() => void loadAis(mmsiQuery)}
        onConfigureBackend={() => navigate('settings')}
      />
    </div>
  );
};

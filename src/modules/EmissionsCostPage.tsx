import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { BackendChart } from '../components/ui/BackendChart';
import { DataTable, DataTableColumn } from '../components/ui/DataTable';
import { Modal } from '../components/ui/Modal';
import { StateView } from '../components/ui/StateView';
import { useApp } from '../context/AppContext';
import { resolveDataState } from '../hooks/useApiData';
import { ApiResult } from '../services/apiClient';
import { fleetApi } from '../services/fleetApi';
import { THEME_COLORS, UI_BUTTON_OUTLINE, UI_BUTTON_SECONDARY, UI_CARD } from '../theme/tokens';
import { EmissionsAccountingSummary, VoyageAccountingRecord } from '../types/fleet';

export const EmissionsCostPage: React.FC = () => {
  const { navigate, preferences } = useApp();
  const [loading, setLoading] = useState(true);
  const [summaryRes, setSummaryRes] = useState<ApiResult<EmissionsAccountingSummary> | null>(null);
  const [voyagesRes, setVoyagesRes] = useState<ApiResult<VoyageAccountingRecord[]> | null>(null);
  const [selectedVoyage, setSelectedVoyage] = useState<VoyageAccountingRecord | null>(null);

  const loadAccounting = useCallback(async () => {
    setLoading(true);
    const [sum, voy] = await Promise.all([
      fleetApi.getEmissionsSummary(),
      fleetApi.listVoyageAccounting(),
    ]);
    setSummaryRes(sum);
    setVoyagesRes(voy);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadAccounting();
  }, [loadAccounting]);

  const summaryState = resolveDataState(loading, summaryRes);
  const voyagesState = resolveDataState(loading, voyagesRes);
  const summary = summaryState === 'success' ? summaryRes?.data ?? null : null;
  const rows = useMemo(
    () => (voyagesRes?.ok && Array.isArray(voyagesRes.data) ? voyagesRes.data : []),
    [voyagesRes],
  );

  const chartConfig = useMemo(() => {
    if (rows.length === 0) return null;
    return {
      type: 'bar' as const,
      data: {
        labels: rows.map((r) => r.voyageId),
        datasets: [
          {
            label: 'CO2 Emissions (kg)',
            data: rows.map((r) => r.co2EmissionsKg),
            backgroundColor: THEME_COLORS.chart.co2Emissions,
          },
          {
            label: 'Predicted Fuel (kg)',
            data: rows.map((r) => r.predictedFuelKg),
            backgroundColor: THEME_COLORS.chart.fuelConsumption,
          },
          {
            label: 'Fuel Expenditure',
            data: rows.map((r) => r.fuelExpenditure),
            backgroundColor: THEME_COLORS.chart.fuelExpenditure,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
      },
    };
  }, [rows]);

  const columns: DataTableColumn<VoyageAccountingRecord>[] = [
    {
      key: 'voyageId',
      label: 'Voyage ID',
      sortable: true,
      sortValue: (r) => r.voyageId,
      render: (r) => <span className="font-medium tabular-nums">{r.voyageId}</span>,
    },
    {
      key: 'vesselName',
      label: 'Vessel',
      sortable: true,
      sortValue: (r) => r.vesselName,
      render: (r) => r.vesselName,
    },
    {
      key: 'fuelType',
      label: 'Fuel Type',
      render: (r) => r.fuelType,
    },
    {
      key: 'predictedFuelKg',
      label: 'Fuel (kg)',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.predictedFuelKg,
      render: (r) => `${r.predictedFuelKg.toLocaleString()} kg`,
    },
    {
      key: 'fuelPricePerKg',
      label: 'Fuel Price',
      align: 'right',
      render: (r) => `${r.currency} ${r.fuelPricePerKg.toFixed(4)}/kg`,
    },
    {
      key: 'fuelExpenditure',
      label: 'Expenditure',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.fuelExpenditure,
      render: (r) => `${r.currency} ${r.fuelExpenditure.toLocaleString()}`,
    },
    {
      key: 'emissionFactor',
      label: 'Emission Factor',
      align: 'right',
      render: (r) => `${r.emissionFactorKgCo2PerKgFuel.toFixed(3)} kg CO2/kg`,
    },
    {
      key: 'co2EmissionsKg',
      label: 'CO2 Emissions (kg)',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.co2EmissionsKg,
      render: (r) => `${r.co2EmissionsKg.toLocaleString()} kg`,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="CO2 Emissions & Fuel Cost Accounting"
        description="Backend-calculated voyage and segment fuel expenditure, fuel-specific emission factors, and CO2 emission totals."
        actions={
          <button type="button" onClick={() => void loadAccounting()} className={UI_BUTTON_OUTLINE}>
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            Refresh
          </button>
        }
      />

      {summaryState !== 'success' && (
        <StateView
          compact
          state={summaryState}
          emptyTitle="No accounting summary available"
          emptyDescription="Accounting summaries, fuel prices, emission factors, and expenditures will display once calculated by the backend."
          errorMessage={summaryRes?.error}
          onRetry={() => void loadAccounting()}
          onConfigureBackend={() => navigate('settings')}
        />
      )}

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Total Predicted Fuel',
            value: summary ? `${summary.totalFuelKg.toLocaleString()} kg` : '—',
          },
          {
            label: 'Average Fuel Price',
            value: summary
              ? `${summary.currency} ${summary.averageFuelPricePerTonne.toLocaleString()}/t`
              : '—',
          },
          {
            label: 'Total Fuel Expenditure',
            value: summary
              ? `${summary.currency} ${summary.totalFuelExpenditure.toLocaleString()}`
              : '—',
          },
          {
            label: 'Total CO2 Emissions',
            value: summary ? `${summary.totalCo2EmissionsKg.toLocaleString()} kg` : '—',
          },
        ].map((card) => (
          <div key={card.label} className={`${UI_CARD} p-4`}>
            <p className="text-[13px] font-medium text-[var(--text-secondary)]">{card.label}</p>
            <p className="text-2xl font-bold tabular-nums text-[var(--text-primary)] mt-1.5">
              {card.value}
            </p>
          </div>
        ))}
      </section>

      <BackendChart
        title="Voyage Fuel vs. CO2 Emissions"
        subtitle="Backend accounting breakdown by voyage (kg and expenditure)"
        state={voyagesState}
        hasData={rows.length > 0}
        config={chartConfig}
        emptyTitle="No accounting chart data available"
        emptyDescription="Voyage fuel and CO2 accounting charts render when backend records exist."
        errorMessage={voyagesRes?.error}
        onRetry={() => void loadAccounting()}
      />

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-[var(--text-primary)]">
          Voyage-Level Accounting (Click a row for segment breakdown)
        </h2>
        <DataTable
          rows={rows}
          columns={columns}
          getRowKey={(r) => r.id}
          state={voyagesState}
          pageSizeDefault={preferences.defaultPageSize}
          searchPlaceholder="Search by voyage ID, vessel, or fuel type..."
          searchFilter={(r, q) =>
            r.voyageId.toLowerCase().includes(q) ||
            r.vesselName.toLowerCase().includes(q) ||
            r.fuelType.toLowerCase().includes(q)
          }
          emptyTitle="No voyage accounting records available"
          emptyDescription="Backend-computed fuel expenditure and CO2 accounting records will appear here."
          errorMessage={voyagesRes?.error}
          onRetry={() => void loadAccounting()}
          onConfigureBackend={() => navigate('settings')}
          onRowClick={(r) => setSelectedVoyage(r)}
        />
      </section>

      <Modal
        open={Boolean(selectedVoyage)}
        onClose={() => setSelectedVoyage(null)}
        title={
          selectedVoyage
            ? `Segment-Level Accounting: ${selectedVoyage.voyageId}`
            : 'Segment Accounting'
        }
        size="lg"
        footer={
          <button type="button" onClick={() => setSelectedVoyage(null)} className={UI_BUTTON_SECONDARY}>
            Close
          </button>
        }
      >
        {selectedVoyage && (
          <div className="space-y-4">
            <p className="text-[13px] text-[var(--text-secondary)]">
              Vessel: {selectedVoyage.vesselName} · Fuel: {selectedVoyage.fuelType} · Emission Factor:{' '}
              {selectedVoyage.emissionFactorKgCo2PerKgFuel} kg CO2/kg
            </p>
            {selectedVoyage.segments.length === 0 ? (
              <p className="text-[13px] text-[var(--text-secondary)]">No segment-level breakdown provided.</p>
            ) : (
              <table className="w-full text-left border-collapse text-[13px] sm:text-sm">
                <thead>
                  <tr className="border-b border-[var(--border-color)] text-[var(--text-secondary)]">
                    <th className="py-2 pr-3 font-semibold">Segment</th>
                    <th className="py-2 pr-3 font-semibold text-right">Fuel (kg)</th>
                    <th className="py-2 pr-3 font-semibold text-right">Expenditure</th>
                    <th className="py-2 font-semibold text-right">CO2 (kg)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-color)]">
                  {selectedVoyage.segments.map((seg) => (
                    <tr key={seg.id} className="h-10">
                      <td className="py-2 pr-3">{seg.segmentLabel}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">
                        {seg.predictedFuelKg.toLocaleString()}
                      </td>
                      <td className="py-2 pr-3 text-right tabular-nums">
                        {selectedVoyage.currency} {seg.fuelExpenditure.toLocaleString()}
                      </td>
                      <td className="py-2 text-right tabular-nums">
                        {seg.co2EmissionsKg.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

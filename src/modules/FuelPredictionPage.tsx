import React, { useCallback, useEffect, useState } from 'react';
import { Fuel, RefreshCw } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { DataTable, DataTableColumn } from '../components/ui/DataTable';
import { FormField, inputBaseClass, inputErrorClass } from '../components/ui/FormField';
import { StateView } from '../components/ui/StateView';
import { useApp } from '../context/AppContext';
import { resolveDataState } from '../hooks/useApiData';
import { ApiResult } from '../services/apiClient';
import { fleetApi } from '../services/fleetApi';
import { UI_BUTTON_OUTLINE, UI_BUTTON_PRIMARY, UI_CARD } from '../theme/tokens';
import { FuelPredictionResult, Vessel, Voyage } from '../types/fleet';

export const FuelPredictionPage: React.FC = () => {
  const { navigate, addToast, preferences } = useApp();
  const [vessels, setVessels] = useState<Vessel[]>([]);
  const [voyages, setVoyages] = useState<Voyage[]>([]);

  const [scope, setScope] = useState<'voyage' | 'segment'>('voyage');
  const [vesselId, setVesselId] = useState('');
  const [voyageId, setVoyageId] = useState('');
  const [routeSegmentId, setRouteSegmentId] = useState('');
  const [model, setModel] = useState<'XGBoost' | 'MLP'>('XGBoost');
  const [useQpsoFeatureSelection, setUseQpsoFeatureSelection] = useState(true);

  const [speedKnots, setSpeedKnots] = useState('');
  const [draftM, setDraftM] = useState('');
  const [cargoWeightTonnes, setCargoWeightTonnes] = useState('');
  const [distanceNm, setDistanceNm] = useState('');
  const [windSpeedKnots, setWindSpeedKnots] = useState('');
  const [waveHeightM, setWaveHeightM] = useState('');
  const [engineLoadPercent, setEngineLoadPercent] = useState('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const [submitting, setSubmitting] = useState(false);
  const [latestResult, setLatestResult] = useState<FuelPredictionResult | null>(null);

  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyResult, setHistoryResult] = useState<ApiResult<FuelPredictionResult[]> | null>(null);

  const loadDependencies = useCallback(async () => {
    setHistoryLoading(true);
    const [vesselsRes, voyagesRes, historyRes] = await Promise.all([
      fleetApi.listVessels(),
      fleetApi.listVoyages(),
      fleetApi.listFuelPredictions(),
    ]);
    setVessels(vesselsRes.ok && Array.isArray(vesselsRes.data) ? vesselsRes.data : []);
    setVoyages(voyagesRes.ok && Array.isArray(voyagesRes.data) ? voyagesRes.data : []);
    setHistoryResult(historyRes);
    setHistoryLoading(false);
  }, []);

  useEffect(() => {
    void loadDependencies();
  }, [loadDependencies]);

  const selectedVoyage = voyages.find((v) => v.id === voyageId) || null;

  const validate = (): boolean => {
    const errors: Record<string, string> = {};
    if (!vesselId) errors.vesselId = 'Select a registered vessel.';
    if (scope === 'segment' && !routeSegmentId) {
      errors.routeSegmentId = 'Select a route segment for segment-level prediction.';
    }
    const positiveNumbers: Array<[string, string, string]> = [
      ['speedKnots', speedKnots, 'Speed must be greater than 0.'],
      ['draftM', draftM, 'Draft must be greater than 0.'],
      ['distanceNm', distanceNm, 'Distance must be greater than 0.'],
      ['engineLoadPercent', engineLoadPercent, 'Engine load must be between 1 and 100%.'],
    ];
    positiveNumbers.forEach(([key, raw, msg]) => {
      const n = Number(raw);
      if (!raw.trim() || Number.isNaN(n) || n <= 0) errors[key] = msg;
    });

    const cargoVal = Number(cargoWeightTonnes);
    if (!cargoWeightTonnes.trim() || Number.isNaN(cargoVal) || cargoVal < 0) {
      errors.cargoWeightTonnes = 'Cargo weight must be 0 or greater.';
    }
    const windVal = Number(windSpeedKnots);
    if (!windSpeedKnots.trim() || Number.isNaN(windVal) || windVal < 0) {
      errors.windSpeedKnots = 'Wind speed must be 0 or greater.';
    }
    const waveVal = Number(waveHeightM);
    if (!waveHeightM.trim() || Number.isNaN(waveVal) || waveVal < 0) {
      errors.waveHeightM = 'Wave height must be 0 or greater.';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handlePredict = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    const res = await fleetApi.requestFuelPrediction({
      vesselId,
      voyageId: voyageId || undefined,
      routeSegmentId: scope === 'segment' ? routeSegmentId : undefined,
      scope,
      model,
      useQpsoFeatureSelection,
      parameters: {
        speedKnots: Number(speedKnots),
        draftM: Number(draftM),
        cargoWeightTonnes: Number(cargoWeightTonnes),
        distanceNm: Number(distanceNm),
        windSpeedKnots: Number(windSpeedKnots),
        waveHeightM: Number(waveHeightM),
        engineLoadPercent: Number(engineLoadPercent),
      },
    });
    setSubmitting(false);

    if (!res.ok || !res.data) {
      addToast({
        type: 'error',
        title: 'Prediction request failed',
        message: res.error || 'ML prediction service unavailable.',
      });
      return;
    }

    setLatestResult(res.data);
    addToast({
      type: 'success',
      title: 'Fuel prediction completed',
      message: `Predicted ${res.data.predictedFuelKg.toLocaleString()} kg (${res.data.predictedRateKgPerHour.toFixed(1)} kg/h).`,
    });
    void loadDependencies();
  };

  const historyRows =
    historyResult?.ok && Array.isArray(historyResult.data) ? historyResult.data : [];
  const historyState = resolveDataState(historyLoading, historyResult);

  const historyColumns: DataTableColumn<FuelPredictionResult>[] = [
    {
      key: 'createdAt',
      label: 'Timestamp',
      sortable: true,
      sortValue: (r) => r.createdAt,
      render: (r) => <span className="tabular-nums">{r.createdAt}</span>,
    },
    {
      key: 'vesselName',
      label: 'Vessel',
      sortable: true,
      sortValue: (r) => r.vesselName,
      render: (r) => r.vesselName,
    },
    {
      key: 'scope',
      label: 'Scope',
      render: (r) => (r.scope === 'voyage' ? 'Total Voyage' : 'Route Segment'),
    },
    {
      key: 'modelUsed',
      label: 'Model',
      render: (r) => (r.qpsoTuned ? `${r.modelUsed} + QPSO` : r.modelUsed),
    },
    {
      key: 'predictedFuelKg',
      label: 'Predicted Fuel (kg)',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.predictedFuelKg,
      render: (r) => `${r.predictedFuelKg.toLocaleString()} kg`,
    },
    {
      key: 'predictedRateKgPerHour',
      label: 'Rate (kg/h)',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.predictedRateKgPerHour,
      render: (r) => `${r.predictedRateKgPerHour.toFixed(1)} kg/h`,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fuel Consumption Prediction"
        description="Submit voyage-level or route-segment fuel prediction requests to the backend XGBoost / MLP ML pipeline with optional QPSO tuning and feature selection."
        actions={
          <button type="button" onClick={() => void loadDependencies()} className={UI_BUTTON_OUTLINE}>
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            Refresh
          </button>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <section className={`xl:col-span-2 ${UI_CARD} p-5`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <h2 className="text-xl font-semibold text-[var(--text-primary)]">
              Prediction Request Parameters
            </h2>
            <div className="flex items-center gap-1 p-1 bg-[var(--bg-elevated)] border border-[var(--border-color)] rounded-md self-start">
              <button
                type="button"
                onClick={() => setScope('voyage')}
                className={`px-3 py-1.5 text-[13px] font-semibold rounded transition-colors ${
                  scope === 'voyage'
                    ? 'bg-[#176B87] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Total Voyage
              </button>
              <button
                type="button"
                onClick={() => setScope('segment')}
                className={`px-3 py-1.5 text-[13px] font-semibold rounded transition-colors ${
                  scope === 'segment'
                    ? 'bg-[#176B87] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Route Segment
              </button>
            </div>
          </div>

          <form onSubmit={handlePredict} noValidate className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <FormField id="pred-vessel" label="Vessel" required error={formErrors.vesselId}>
                <select
                  id="pred-vessel"
                  value={vesselId}
                  onChange={(e) => setVesselId(e.target.value)}
                  className={`${inputBaseClass} ${formErrors.vesselId ? inputErrorClass : ''}`}
                >
                  <option value="">
                    {vessels.length === 0 ? 'No vessels loaded from backend' : 'Select vessel'}
                  </option>
                  {vessels.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({v.vesselId})
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField id="pred-voyage" label="Voyage (Optional)">
                <select
                  id="pred-voyage"
                  value={voyageId}
                  onChange={(e) => {
                    setVoyageId(e.target.value);
                    setRouteSegmentId('');
                  }}
                  className={inputBaseClass}
                >
                  <option value="">
                    {voyages.length === 0 ? 'No voyages loaded' : 'Manual input / none'}
                  </option>
                  {voyages.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.voyageId} ({v.originPort} → {v.destinationPort})
                    </option>
                  ))}
                </select>
              </FormField>

              {scope === 'segment' && (
                <FormField
                  id="pred-segment"
                  label="Route Segment"
                  required
                  error={formErrors.routeSegmentId}
                >
                  <select
                    id="pred-segment"
                    value={routeSegmentId}
                    onChange={(e) => setRouteSegmentId(e.target.value)}
                    className={`${inputBaseClass} ${formErrors.routeSegmentId ? inputErrorClass : ''}`}
                  >
                    <option value="">
                      {!selectedVoyage || selectedVoyage.segments.length === 0
                        ? 'No segments available'
                        : 'Select segment'}
                    </option>
                    {selectedVoyage?.segments.map((seg) => (
                      <option key={seg.segmentOrder} value={String(seg.segmentOrder)}>
                        {seg.segmentOrder}. {seg.originWaypoint} → {seg.destinationWaypoint}
                      </option>
                    ))}
                  </select>
                </FormField>
              )}

              <FormField id="pred-speed" label="Vessel Speed" unit="knots" required error={formErrors.speedKnots}>
                <input
                  id="pred-speed"
                  type="number"
                  step="0.1"
                  min="0"
                  value={speedKnots}
                  onChange={(e) => setSpeedKnots(e.target.value)}
                  className={`${inputBaseClass} ${formErrors.speedKnots ? inputErrorClass : ''}`}
                />
              </FormField>

              <FormField id="pred-draft" label="Vessel Draft" unit="m" required error={formErrors.draftM}>
                <input
                  id="pred-draft"
                  type="number"
                  step="0.01"
                  min="0"
                  value={draftM}
                  onChange={(e) => setDraftM(e.target.value)}
                  className={`${inputBaseClass} ${formErrors.draftM ? inputErrorClass : ''}`}
                />
              </FormField>

              <FormField
                id="pred-cargo-weight"
                label="Cargo Weight"
                unit="tonnes"
                required
                error={formErrors.cargoWeightTonnes}
              >
                <input
                  id="pred-cargo-weight"
                  type="number"
                  step="0.1"
                  min="0"
                  value={cargoWeightTonnes}
                  onChange={(e) => setCargoWeightTonnes(e.target.value)}
                  className={`${inputBaseClass} ${formErrors.cargoWeightTonnes ? inputErrorClass : ''}`}
                />
              </FormField>

              <FormField id="pred-distance" label="Distance" unit="nm" required error={formErrors.distanceNm}>
                <input
                  id="pred-distance"
                  type="number"
                  step="0.1"
                  min="0"
                  value={distanceNm}
                  onChange={(e) => setDistanceNm(e.target.value)}
                  className={`${inputBaseClass} ${formErrors.distanceNm ? inputErrorClass : ''}`}
                />
              </FormField>

              <FormField
                id="pred-wind"
                label="Wind Speed"
                unit="knots"
                required
                error={formErrors.windSpeedKnots}
              >
                <input
                  id="pred-wind"
                  type="number"
                  step="0.1"
                  min="0"
                  value={windSpeedKnots}
                  onChange={(e) => setWindSpeedKnots(e.target.value)}
                  className={`${inputBaseClass} ${formErrors.windSpeedKnots ? inputErrorClass : ''}`}
                />
              </FormField>

              <FormField id="pred-wave" label="Wave Height" unit="m" required error={formErrors.waveHeightM}>
                <input
                  id="pred-wave"
                  type="number"
                  step="0.1"
                  min="0"
                  value={waveHeightM}
                  onChange={(e) => setWaveHeightM(e.target.value)}
                  className={`${inputBaseClass} ${formErrors.waveHeightM ? inputErrorClass : ''}`}
                />
              </FormField>

              <FormField
                id="pred-engine-load"
                label="Engine Load"
                unit="%"
                required
                error={formErrors.engineLoadPercent}
              >
                <input
                  id="pred-engine-load"
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={engineLoadPercent}
                  onChange={(e) => setEngineLoadPercent(e.target.value)}
                  className={`${inputBaseClass} ${formErrors.engineLoadPercent ? inputErrorClass : ''}`}
                />
              </FormField>

              <FormField id="pred-model" label="Prediction Model">
                <select
                  id="pred-model"
                  value={model}
                  onChange={(e) => setModel(e.target.value as 'XGBoost' | 'MLP')}
                  className={inputBaseClass}
                >
                  <option value="XGBoost">XGBoost (Primary Model)</option>
                  <option value="MLP">MLP (Baseline Model)</option>
                </select>
              </FormField>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-[var(--border-color)]">
              <label className="inline-flex items-center gap-2 text-[13px] text-[var(--text-primary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={useQpsoFeatureSelection}
                  onChange={(e) => setUseQpsoFeatureSelection(e.target.checked)}
                  className="w-4 h-4 rounded border-[var(--border-color)] accent-[#27AE60]"
                />
                <span>Enable QPSO hyperparameter tuning and feature selection</span>
              </label>

              <button type="submit" disabled={submitting} className={UI_BUTTON_PRIMARY}>
                <Fuel className="w-4 h-4" aria-hidden="true" />
                <span>{submitting ? 'Predicting...' : 'Request Fuel Prediction'}</span>
              </button>
            </div>
          </form>
        </section>

        <section className="space-y-4">
          <div className={`${UI_CARD} p-5`}>
            <h2 className="text-xl font-semibold text-[var(--text-primary)] mb-3">
              Prediction Output
            </h2>
            {latestResult ? (
              <dl className="space-y-3 text-sm">
                <div className="flex items-baseline justify-between border-b border-[var(--border-color)] pb-2">
                  <dt className="text-[13px] text-[var(--text-secondary)]">Predicted Fuel</dt>
                  <dd className="text-lg font-bold tabular-nums text-[var(--text-primary)]">
                    {latestResult.predictedFuelKg.toLocaleString()} kg
                  </dd>
                </div>
                <div className="flex items-baseline justify-between border-b border-[var(--border-color)] pb-2">
                  <dt className="text-[13px] text-[var(--text-secondary)]">Consumption Rate</dt>
                  <dd className="text-sm font-semibold tabular-nums text-[#18A999]">
                    {latestResult.predictedRateKgPerHour.toFixed(2)} kg/h
                  </dd>
                </div>
                <div className="flex items-baseline justify-between border-b border-[var(--border-color)] pb-2">
                  <dt className="text-[13px] text-[var(--text-secondary)]">Estimated Duration</dt>
                  <dd className="text-sm tabular-nums text-[var(--text-primary)]">
                    {latestResult.estimatedDurationHours.toFixed(1)} h
                  </dd>
                </div>
                <div className="flex items-baseline justify-between">
                  <dt className="text-[13px] text-[var(--text-secondary)]">Model Executed</dt>
                  <dd className="text-[13px] font-semibold text-[var(--text-primary)]">
                    {latestResult.modelUsed} {latestResult.qpsoTuned ? '(QPSO tuned)' : ''}
                  </dd>
                </div>
              </dl>
            ) : (
              <StateView
                compact
                state="empty"
                emptyTitle="No prediction result yet"
                emptyDescription="Submit parameters to receive fuel consumption estimates (kg and kg/h) from the backend ML service."
              />
            )}
          </div>

          <div className={`${UI_CARD} p-5 space-y-2.5`}>
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              Backend ML Pipeline Reference
            </h2>
            <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">
              Primary prediction model: <strong className="text-[var(--text-primary)]">XGBoost</strong>.
              Baseline comparison model: <strong className="text-[var(--text-primary)]">MLP</strong>.
              Feature selection and hyperparameter tuning: <strong className="text-[var(--text-primary)]">QPSO</strong>.
            </p>
            <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">
              All model inference executes in the Python Django ML service. Units are reported in kg and kg/h.
            </p>
          </div>
        </section>
      </div>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-[var(--text-primary)]">
          Prediction History
        </h2>
        <DataTable
          rows={historyRows}
          columns={historyColumns}
          getRowKey={(r) => r.id}
          state={historyState}
          pageSizeDefault={preferences.defaultPageSize}
          searchPlaceholder="Search prediction history..."
          searchFilter={(r, q) =>
            r.vesselName.toLowerCase().includes(q) ||
            r.modelUsed.toLowerCase().includes(q)
          }
          emptyTitle="No fuel predictions available"
          emptyDescription="Backend prediction history will appear here once predictions are executed."
          errorMessage={historyResult?.error}
          onRetry={() => void loadDependencies()}
          onConfigureBackend={() => navigate('settings')}
        />
      </section>
    </div>
  );
};

import React, { useCallback, useEffect, useState } from 'react';
import { Compass, RefreshCw } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { FormField, inputBaseClass, inputErrorClass } from '../components/ui/FormField';
import { MaritimeMap } from '../components/ui/MaritimeMap';
import { StateView } from '../components/ui/StateView';
import { useApp } from '../context/AppContext';
import { resolveDataState } from '../hooks/useApiData';
import { ApiResult } from '../services/apiClient';
import { fleetApi } from '../services/fleetApi';
import { UI_BUTTON_PRIMARY, UI_CARD } from '../theme/tokens';
import { RoutePlanOption, Vessel } from '../types/fleet';

export const RoutePlanningPage: React.FC = () => {
  const { navigate, addToast } = useApp();
  const [originPort, setOriginPort] = useState('');
  const [destinationPort, setDestinationPort] = useState('');
  const [vesselId, setVesselId] = useState('');
  const [maxDraftM, setMaxDraftM] = useState('');
  const [avoidSevereWeather, setAvoidSevereWeather] = useState(true);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const [vessels, setVessels] = useState<Vessel[]>([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ApiResult<RoutePlanOption[]> | null>(null);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [hasRequested, setHasRequested] = useState(false);

  const loadVessels = useCallback(async () => {
    const res = await fleetApi.listVessels();
    if (res.ok && Array.isArray(res.data)) {
      setVessels(res.data);
    }
  }, []);

  useEffect(() => {
    void loadVessels();
  }, [loadVessels]);

  const validate = (): boolean => {
    const errors: Record<string, string> = {};
    if (!originPort.trim()) errors.originPort = 'Origin port is required.';
    if (!destinationPort.trim()) errors.destinationPort = 'Destination port is required.';
    if (maxDraftM.trim()) {
      const n = Number(maxDraftM);
      if (Number.isNaN(n) || n <= 0) errors.maxDraftM = 'Maximum draft must be greater than 0.';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handlePlanRoute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setHasRequested(true);
    setLoading(true);
    const res = await fleetApi.planRoute({
      originPort: originPort.trim(),
      destinationPort: destinationPort.trim(),
      vesselId: vesselId || undefined,
      avoidSevereWeather,
      maxDraftM: maxDraftM.trim() ? Number(maxDraftM) : null,
    });
    setResult(res);
    setLoading(false);

    if (res.ok && Array.isArray(res.data) && res.data.length > 0) {
      const primary = res.data.find((r) => r.isPrimary) || res.data[0];
      setSelectedRouteId(primary.id);
      addToast({
        type: 'success',
        title: 'Route plans retrieved',
        message: `${res.data.length} route option(s) returned from maritime route service.`,
      });
    } else if (!res.ok) {
      addToast({
        type: 'error',
        title: 'Route planning request failed',
        message: res.error || 'Maritime route service unavailable.',
      });
    }
  };

  const routes = result?.ok && Array.isArray(result.data) ? result.data : [];
  const selectedRoute =
    routes.find((r) => r.id === selectedRouteId) || (routes.length > 0 ? routes[0] : null);

  const dataState = hasRequested ? resolveDataState(loading, result) : 'empty';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Maritime Route Planning"
        description="Evaluate maritime route alternatives, segment distances, estimated durations, weather impacts, and navigational restrictions from the backend route service."
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <section className={`${UI_CARD} p-5`}>
          <h2 className="text-xl font-semibold text-[var(--text-primary)] mb-4">
            Route Query Parameters
          </h2>
          <form onSubmit={handlePlanRoute} noValidate className="space-y-4">
            <FormField
              id="route-origin-port"
              label="Origin Port"
              required
              error={formErrors.originPort}
            >
              <input
                id="route-origin-port"
                type="text"
                value={originPort}
                onChange={(e) => {
                  setOriginPort(e.target.value);
                  if (formErrors.originPort) setFormErrors((p) => ({ ...p, originPort: '' }));
                }}
                placeholder="Enter origin port or UN/LOCODE"
                className={`${inputBaseClass} ${formErrors.originPort ? inputErrorClass : ''}`}
              />
            </FormField>

            <FormField
              id="route-destination-port"
              label="Destination Port"
              required
              error={formErrors.destinationPort}
            >
              <input
                id="route-destination-port"
                type="text"
                value={destinationPort}
                onChange={(e) => {
                  setDestinationPort(e.target.value);
                  if (formErrors.destinationPort) {
                    setFormErrors((p) => ({ ...p, destinationPort: '' }));
                  }
                }}
                placeholder="Enter destination port or UN/LOCODE"
                className={`${inputBaseClass} ${formErrors.destinationPort ? inputErrorClass : ''}`}
              />
            </FormField>

            <FormField id="route-vessel" label="Vessel Profile (Optional)">
              <select
                id="route-vessel"
                value={vesselId}
                onChange={(e) => setVesselId(e.target.value)}
                className={inputBaseClass}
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

            <FormField
              id="route-max-draft"
              label="Draft Constraint"
              unit="m"
              error={formErrors.maxDraftM}
            >
              <input
                id="route-max-draft"
                type="number"
                step="0.01"
                min="0"
                value={maxDraftM}
                onChange={(e) => setMaxDraftM(e.target.value)}
                placeholder="Optional maximum vessel draft"
                className={`${inputBaseClass} ${formErrors.maxDraftM ? inputErrorClass : ''}`}
              />
            </FormField>

            <label className="flex items-center gap-2 text-[13px] text-[var(--text-primary)] cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={avoidSevereWeather}
                onChange={(e) => setAvoidSevereWeather(e.target.checked)}
                className="w-4 h-4 rounded border-[var(--border-color)] accent-[#27AE60]"
              />
              <span>Evaluate severe weather avoidance alternatives</span>
            </label>

            <button type="submit" disabled={loading} className={`w-full py-2.5 ${UI_BUTTON_PRIMARY}`}>
              {loading ? (
                <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Compass className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{loading ? 'Requesting Route...' : 'Request Route Plan'}</span>
            </button>
          </form>
        </section>

        <section className="xl:col-span-2 space-y-4">
          <MaritimeMap
            routes={routes}
            selectedRouteId={selectedRoute?.id ?? null}
            emptyMessage="Submit a route request once the Django maritime route service is connected to visualize route geometry and waypoints."
          />

          {dataState !== 'success' ? (
            <StateView
              compact
              state={dataState}
              emptyTitle="No route alternatives loaded"
              emptyDescription="Enter origin and destination ports and submit a route plan request to view route alternatives, distances, and safety metrics."
              errorMessage={result?.error}
              onConfigureBackend={() => navigate('settings')}
            />
          ) : (
            <div className="space-y-4">
              <div className={`${UI_CARD} p-4`}>
                <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-3">
                  Route Alternatives ({routes.length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {routes.map((route) => {
                    const active = selectedRoute?.id === route.id;
                    return (
                      <button
                        key={route.id}
                        type="button"
                        onClick={() => setSelectedRouteId(route.id)}
                        className={`text-left p-3.5 rounded-md border transition-colors ${
                          active
                            ? 'border-[#27AE60] bg-[var(--bg-success)]'
                            : 'border-[var(--border-color)] hover:bg-[var(--bg-elevated)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[var(--text-primary)]">
                            {route.name}
                          </span>
                          <span className="text-[12px] text-[var(--text-secondary)] tabular-nums">
                            {route.totalDistanceNm.toLocaleString()} nm · {route.estimatedDurationHours} h
                          </span>
                        </div>
                        <p className="text-[13px] text-[var(--text-secondary)] mt-1">
                          Weather: {route.weatherImpact} · Safety: {route.safetyAssessment}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {selectedRoute && (
                <div className={`${UI_CARD} p-4 space-y-4`}>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-[13px]">
                    <div>
                      <span className="text-[var(--text-secondary)]">Navigation Restrictions</span>
                      <p className="font-semibold text-[var(--text-primary)] mt-0.5">
                        {selectedRoute.navigationRestrictions || 'None reported'}
                      </p>
                    </div>
                    <div>
                      <span className="text-[var(--text-secondary)]">Weather Impact</span>
                      <p className="font-semibold text-[var(--text-primary)] mt-0.5">
                        {selectedRoute.weatherImpact}
                      </p>
                    </div>
                    <div>
                      <span className="text-[var(--text-secondary)]">Route Safety</span>
                      <p className="font-semibold text-[var(--text-primary)] mt-0.5">
                        {selectedRoute.safetyAssessment}
                      </p>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-[13px] sm:text-sm">
                      <thead>
                        <tr className="border-b border-[var(--border-color)] text-[var(--text-secondary)]">
                          <th className="py-2 pr-3 font-semibold">#</th>
                          <th className="py-2 pr-3 font-semibold">From → To</th>
                          <th className="py-2 pr-3 font-semibold text-right">Distance (nm)</th>
                          <th className="py-2 pr-3 font-semibold text-right">Duration (h)</th>
                          <th className="py-2 pr-3 font-semibold">Restrictions</th>
                          <th className="py-2 font-semibold">Safety</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-color)]">
                        {selectedRoute.segments.map((seg) => (
                          <tr key={seg.id} className="h-10">
                            <td className="py-2 pr-3 tabular-nums">{seg.sequence}</td>
                            <td className="py-2 pr-3">
                              {seg.fromPortOrWaypoint} → {seg.toPortOrWaypoint}
                            </td>
                            <td className="py-2 pr-3 text-right tabular-nums">
                              {seg.distanceNm.toLocaleString()}
                            </td>
                            <td className="py-2 pr-3 text-right tabular-nums">
                              {seg.estimatedDurationHours.toFixed(1)}
                            </td>
                            <td className="py-2 pr-3">{seg.navigationRestrictions || 'None'}</td>
                            <td className="py-2">{seg.safetyLevel}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

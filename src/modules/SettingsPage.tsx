import React, { useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { FormField, inputBaseClass, inputErrorClass } from '../components/ui/FormField';
import { useApp } from '../context/AppContext';
import { fleetApi } from '../services/fleetApi';
import { UI_BUTTON_OUTLINE, UI_BUTTON_PRIMARY, UI_CARD } from '../theme/tokens';

export const SettingsPage: React.FC = () => {
  const { preferences, updatePreferences, addToast } = useApp();

  const [apiBaseUrl, setApiBaseUrl] = useState(preferences.apiBaseUrl);
  const [requestTimeoutMs, setRequestTimeoutMs] = useState(String(preferences.requestTimeoutMs));
  const [defaultPageSize, setDefaultPageSize] = useState(String(preferences.defaultPageSize));
  const [distanceUnit, setDistanceUnit] = useState(preferences.distanceUnit);
  const [fuelUnit, setFuelUnit] = useState(preferences.fuelUnit);
  const [theme, setTheme] = useState(preferences.theme);

  useEffect(() => {
    setTheme(preferences.theme);
  }, [preferences.theme]);
  const [toastNotifications, setToastNotifications] = useState(preferences.toastNotifications);
  const [errorBanners, setErrorBanners] = useState(preferences.errorBanners);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [testingConnection, setTestingConnection] = useState(false);
  const [connectionResult, setConnectionResult] = useState<string | null>(null);

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (apiBaseUrl.trim()) {
      try {
        const parsed = new URL(apiBaseUrl.trim());
        if (!['http:', 'https:'].includes(parsed.protocol)) {
          nextErrors.apiBaseUrl = 'URL must use http:// or https:// protocol.';
        }
      } catch {
        nextErrors.apiBaseUrl = 'Enter a valid URL (e.g., http://localhost:8000/api).';
      }
    }
    const timeout = Number(requestTimeoutMs);
    if (Number.isNaN(timeout) || timeout < 1000 || timeout > 120000) {
      nextErrors.requestTimeoutMs = 'Timeout must be between 1000 and 120000 ms.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    updatePreferences({
      apiBaseUrl: apiBaseUrl.trim(),
      requestTimeoutMs: Number(requestTimeoutMs),
      defaultPageSize: Number(defaultPageSize),
      distanceUnit,
      fuelUnit,
      theme,
      toastNotifications,
      errorBanners,
    });

    addToast({
      type: 'success',
      title: 'Settings saved',
      message: 'API connection settings and UI preferences updated.',
    });
  };

  const handleTestConnection = async () => {
    if (!validate()) return;
    updatePreferences({
      apiBaseUrl: apiBaseUrl.trim(),
      requestTimeoutMs: Number(requestTimeoutMs),
    });

    setTestingConnection(true);
    setConnectionResult(null);
    const res = await fleetApi.checkHealth();
    setTestingConnection(false);

    if (res.ok) {
      setConnectionResult('Connected successfully to Django REST API health endpoint.');
      addToast({ type: 'success', title: 'Backend reachable', message: 'API health check passed.' });
    } else {
      setConnectionResult(res.error || 'Backend unreachable.');
      addToast({
        type: 'warning',
        title: 'Backend unavailable',
        message: res.error || 'Could not reach backend API.',
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Application Settings"
        description="Configure Django REST Framework API integration, request timeout, units, theme mode, and notification preferences."
      />

      <form onSubmit={handleSave} noValidate className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className={`${UI_CARD} p-5 space-y-4`}>
          <h2 className="text-xl font-semibold text-[var(--text-primary)]">
            Backend API Integration
          </h2>

          <FormField
            id="set-api-url"
            label="Django REST API Base URL"
            hint="Leave empty when running the frontend independently without a backend."
            error={errors.apiBaseUrl}
          >
            <input
              id="set-api-url"
              type="url"
              value={apiBaseUrl}
              onChange={(e) => setApiBaseUrl(e.target.value)}
              placeholder="http://localhost:8000/api"
              className={`${inputBaseClass} text-[13px] ${errors.apiBaseUrl ? inputErrorClass : ''}`}
            />
          </FormField>

          <FormField
            id="set-timeout"
            label="Request Timeout"
            unit="ms"
            error={errors.requestTimeoutMs}
          >
            <input
              id="set-timeout"
              type="number"
              min="1000"
              max="120000"
              step="500"
              value={requestTimeoutMs}
              onChange={(e) => setRequestTimeoutMs(e.target.value)}
              className={`${inputBaseClass} ${errors.requestTimeoutMs ? inputErrorClass : ''}`}
            />
          </FormField>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void handleTestConnection()}
              disabled={testingConnection}
              className={UI_BUTTON_OUTLINE}
            >
              <RefreshCw
                className={`w-4 h-4 ${testingConnection ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{testingConnection ? 'Testing...' : 'Test API Connection'}</span>
            </button>
          </div>

          {connectionResult && (
            <p className="text-[13px] text-[var(--text-primary)] p-3 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-color)]">
              {connectionResult}
            </p>
          )}
        </section>

        <section className={`${UI_CARD} p-5 space-y-4`}>
          <h2 className="text-xl font-semibold text-[var(--text-primary)]">
            Interface & Notification Preferences
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField id="set-theme" label="Theme Preference">
              <select
                id="set-theme"
                value={theme}
                onChange={(e) => setTheme(e.target.value as 'light' | 'dark')}
                className={inputBaseClass}
              >
                <option value="light">Light Theme</option>
                <option value="dark">Dark Theme</option>
              </select>
            </FormField>

            <FormField id="set-page-size" label="Default Table Page Size">
              <select
                id="set-page-size"
                value={defaultPageSize}
                onChange={(e) => setDefaultPageSize(e.target.value)}
                className={inputBaseClass}
              >
                <option value="5">5 rows</option>
                <option value="10">10 rows</option>
                <option value="25">25 rows</option>
                <option value="50">50 rows</option>
              </select>
            </FormField>

            <FormField id="set-distance-unit" label="Distance Display Unit">
              <select
                id="set-distance-unit"
                value={distanceUnit}
                onChange={(e) => setDistanceUnit(e.target.value as 'nm' | 'km')}
                className={inputBaseClass}
              >
                <option value="nm">Nautical Miles (nm)</option>
                <option value="km">Kilometers (km)</option>
              </select>
            </FormField>

            <FormField id="set-fuel-unit" label="Fuel Display Unit">
              <select
                id="set-fuel-unit"
                value={fuelUnit}
                onChange={(e) => setFuelUnit(e.target.value as 'kg' | 't')}
                className={inputBaseClass}
              >
                <option value="kg">Kilograms (kg)</option>
                <option value="t">Metric Tonnes (t)</option>
              </select>
            </FormField>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-[var(--border-color)] text-[13px] text-[var(--text-primary)]">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={toastNotifications}
                onChange={(e) => setToastNotifications(e.target.checked)}
                className="w-4 h-4 rounded border-[var(--border-color)] accent-[#27AE60]"
              />
              <span>Show toast notifications for UI actions</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={errorBanners}
                onChange={(e) => setErrorBanners(e.target.checked)}
                className="w-4 h-4 rounded border-[var(--border-color)] accent-[#27AE60]"
              />
              <span>Display inline backend connection error banners</span>
            </label>
          </div>

          <div className="pt-2 flex justify-end">
            <button type="submit" className={UI_BUTTON_PRIMARY}>
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>Save Settings</span>
            </button>
          </div>
        </section>
      </form>
    </div>
  );
};

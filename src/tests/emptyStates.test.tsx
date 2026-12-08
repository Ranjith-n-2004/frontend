import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppShell } from '../App';
import { apiClient } from '../services/apiClient';
import { ModuleId } from '../types/fleet';

function mockEmptyJsonBackend() {
  apiClient.setBaseUrl('http://localhost:8000/api');
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = String(input);
    const body = url.includes('/dashboard/summary/')
      ? {
          totalVessels: 0,
          activeVoyages: 0,
          registeredCargo: 0,
          predictedFuelConsumptionKg: 0,
          co2EmissionsKg: 0,
          fuelExpenditure: 0,
          currency: 'USD',
          optimizationStatus: 'Idle',
          recentVoyages: [],
          vesselAvailability: [],
          fuelAnalytics: [],
          emissionAnalytics: [],
          voyagePerformance: [],
        }
      : url.includes('/accounting/summary/')
        ? {
            totalFuelKg: 0,
            averageFuelPricePerTonne: 0,
            totalFuelExpenditure: 0,
            currency: 'USD',
            totalCo2EmissionsKg: 0,
            voyageCount: 0,
          }
        : [];

    return new Response(JSON.stringify(body), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  });
}

describe('Empty-State Verification Across Modules', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const emptyCases: Array<{ module: ModuleId; expectedText: RegExp }> = [
    { module: 'vessels', expectedText: /No vessels registered yet/i },
    { module: 'cargo', expectedText: /No cargo records available/i },
    { module: 'voyages', expectedText: /No voyages created yet/i },
    { module: 'routes', expectedText: /No route alternatives loaded/i },
    { module: 'fuel-prediction', expectedText: /No fuel predictions available/i },
    { module: 'emissions-cost', expectedText: /No voyage accounting records available/i },
    { module: 'weather', expectedText: /No weather records available/i },
    { module: 'ais', expectedText: /No AIS position records available/i },
    { module: 'optimization', expectedText: /No optimization results available/i },
    { module: 'pareto', expectedText: /No Pareto solutions available/i },
    { module: 'benchmarking', expectedText: /No benchmark results available/i },
    { module: 'reports', expectedText: /No reports generated yet/i },
  ];

  it.each(emptyCases)(
    'displays proper empty state for $module when backend returns empty arrays',
    async ({ module, expectedText }) => {
      mockEmptyJsonBackend();
      render(<AppShell initialModule={module} />);

      await waitFor(() => {
        expect(screen.getAllByText(expectedText).length).toBeGreaterThan(0);
      });
    },
  );

  it('keeps dashboard metrics strictly empty when no backend is configured', async () => {
    render(<AppShell initialModule="dashboard" />);
    await waitFor(() => {
      expect(screen.getAllByText(/Backend service unavailable/i).length).toBeGreaterThan(0);
    });
    expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(6);
  });

  it('keeps Report export buttons disabled when no report data exists', async () => {
    mockEmptyJsonBackend();
    render(<AppShell initialModule="reports" />);

    await waitFor(() => {
      expect(screen.getByText(/No reports generated yet/i)).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /Export CSV/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Export JSON/i })).toBeDisabled();
  });

  it('navigates from Dashboard Add Vessel button to Vessels create modal', async () => {
    const user = userEvent.setup();
    render(<AppShell initialModule="dashboard" />);

    await user.click(screen.getByRole('button', { name: /Add Vessel/i }));
    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });
    expect(screen.getByRole('heading', { name: /Add Cargo Vessel/i })).toBeInTheDocument();
  });
});

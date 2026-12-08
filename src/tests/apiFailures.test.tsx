import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppShell } from '../App';
import { ApiClient, apiClient } from '../services/apiClient';

describe('API Failure and Resilience Handling', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns not_configured when API base URL is empty without throwing', async () => {
    const client = new ApiClient();
    client.setBaseUrl('');
    const res = await client.request('/vessels/');
    expect(res.ok).toBe(false);
    expect(res.errorKind).toBe('not_configured');
  });

  it('handles network errors gracefully in ApiClient and UI', async () => {
    apiClient.setBaseUrl('http://localhost:8000/api');
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));

    render(<AppShell initialModule="vessels" />);
    await waitFor(() => {
      expect(screen.getByText(/Unable to reach backend API server/i)).toBeInTheDocument();
    });
  });

  it('handles HTTP 401 unauthorized responses', async () => {
    apiClient.setBaseUrl('http://localhost:8000/api');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ detail: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const res = await apiClient.request('/vessels/');
    expect(res.ok).toBe(false);
    expect(res.errorKind).toBe('unauthorized');
  });

  it('handles HTTP 500 server error responses and renders error state', async () => {
    apiClient.setBaseUrl('http://localhost:8000/api');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ detail: 'Internal database failure' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    render(<AppShell initialModule="cargo" />);
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Internal database failure/i);
    });
  });

  it('handles invalid non-JSON responses safely', async () => {
    apiClient.setBaseUrl('http://localhost:8000/api');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('<html>Bad Gateway</html>', {
        status: 502,
        headers: { 'Content-Type': 'text/html' },
      }),
    );

    const res = await apiClient.request('/voyages/');
    expect(res.ok).toBe(false);
    expect(res.errorKind).toBe('invalid_response');
  });

  it('handles request timeouts via AbortError', async () => {
    apiClient.setBaseUrl('http://localhost:8000/api');
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new DOMException('Aborted', 'AbortError'));

    const res = await apiClient.request('/benchmarks/', { timeoutMs: 1000 });
    expect(res.ok).toBe(false);
    expect(res.errorKind).toBe('timeout');
  });

  it('displays loading state while awaiting backend response', async () => {
    apiClient.setBaseUrl('http://localhost:8000/api');
    let resolveFetch!: (value: Response) => void;
    vi.spyOn(globalThis, 'fetch').mockReturnValue(
      new Promise<Response>((resolve) => {
        resolveFetch = resolve;
      }),
    );

    render(<AppShell initialModule="vessels" />);
    expect(screen.getByText(/Loading data from backend/i)).toBeInTheDocument();

    resolveFetch(
      new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    await waitFor(() => {
      expect(screen.getByText(/No vessels registered yet/i)).toBeInTheDocument();
    });
  });
});

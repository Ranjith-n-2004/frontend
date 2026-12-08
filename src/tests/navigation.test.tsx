import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AppShell } from '../App';
import { NAV_ITEMS } from '../components/layout/Sidebar';

describe('Application Structure and Navigation', () => {
  it('contains all 16 required maritime modules in navigation', () => {
    expect(NAV_ITEMS).toHaveLength(16);
    const ids = NAV_ITEMS.map((item) => item.id);
    expect(ids).toEqual(
      expect.arrayContaining([
        'login',
        'dashboard',
        'vessels',
        'cargo',
        'voyages',
        'routes',
        'fuel-prediction',
        'emissions-cost',
        'weather',
        'ais',
        'optimization',
        'pareto',
        'benchmarking',
        'reports',
        'profile',
        'settings',
      ]),
    );
  });

  it('navigates across all 16 modules via sidebar controls without errors', async () => {
    const user = userEvent.setup();
    render(<AppShell />);

    for (const item of NAV_ITEMS) {
      const buttons = screen.getAllByRole('button', { name: item.label });
      await user.click(buttons[0]);
      expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    }
  });

  it('supports opening and closing the responsive mobile navigation drawer', async () => {
    const user = userEvent.setup();
    render(<AppShell />);

    const openBtn = screen.getByRole('button', { name: /open navigation menu/i });
    await user.click(openBtn);

    const closeBtn = screen.getByRole('button', { name: /close navigation menu/i });
    expect(closeBtn).toBeInTheDocument();

    await user.click(closeBtn);
    expect(screen.queryByRole('button', { name: /close navigation menu/i })).not.toBeInTheDocument();
  });
});

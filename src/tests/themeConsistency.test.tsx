import fs from 'fs';
import path from 'path';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AppShell } from '../App';
import { NAV_ITEMS } from '../components/layout/Sidebar';
import { THEME_COLORS } from '../theme/tokens';

describe('Official Ocean Navy + Emerald Green Colour System & Theme Switching', () => {
  it('verifies official HEX colour tokens match specification exactly', () => {
    expect(THEME_COLORS.brand.oceanNavy).toBe('#102A43');
    expect(THEME_COLORS.brand.oceanBlue).toBe('#176B87');
    expect(THEME_COLORS.brand.oceanTeal).toBe('#18A999');
    expect(THEME_COLORS.brand.emeraldGreen).toBe('#27AE60');

    expect(THEME_COLORS.light.pageBg).toBe('#F4F7FA');
    expect(THEME_COLORS.light.cardBg).toBe('#FFFFFF');
    expect(THEME_COLORS.light.primaryText).toBe('#172B3A');
    expect(THEME_COLORS.light.secondaryText).toBe('#526477');
    expect(THEME_COLORS.light.border).toBe('#DCE5EC');
    expect(THEME_COLORS.light.successBg).toBe('#E8F5ED');

    expect(THEME_COLORS.dark.pageBg).toBe('#0B1726');
    expect(THEME_COLORS.dark.cardBg).toBe('#14283D');
    expect(THEME_COLORS.dark.elevatedSurface).toBe('#1B344B');
    expect(THEME_COLORS.dark.primaryText).toBe('#F4F7FA');
    expect(THEME_COLORS.dark.secondaryText).toBe('#A9BAC9');
    expect(THEME_COLORS.dark.border).toBe('#294258');

    expect(THEME_COLORS.chart.fuelConsumption).toBe('#176B87');
    expect(THEME_COLORS.chart.co2Emissions).toBe('#27AE60');
    expect(THEME_COLORS.chart.fuelExpenditure).toBe('#D99024');
    expect(THEME_COLORS.chart.voyageDuration).toBe('#18A999');
    expect(THEME_COLORS.chart.baseline).toBe('#7B8996');
    expect(THEME_COLORS.chart.selectedPareto).toBe('#27AE60');
  });

  it('defines centralized CSS theme variables and Inter typography in index.css', () => {
    const css = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');
    expect(css).toContain('@custom-variant dark');
    expect(css).toContain('"Inter", system-ui, sans-serif');
    expect(css).toContain('--bg-page: #F4F7FA');
    expect(css).toContain('--bg-card: #FFFFFF');
    expect(css).toContain('--text-primary: #172B3A');
    expect(css).toContain('--bg-page: #0B1726');
    expect(css).toContain('--bg-card: #14283D');
    expect(css).toContain('--bg-elevated: #1B344B');
    expect(css).toContain('--border-color: #294258');
  });

  it('defaults to Light Mode and preserves Dark Mode across navigation across all 16 modules', async () => {
    const user = userEvent.setup();
    document.documentElement.classList.remove('dark');
    render(<AppShell />);

    expect(document.documentElement.classList.contains('dark')).toBe(false);

    const toggleToDark = screen.getByRole('button', { name: /Switch to dark theme/i });
    await user.click(toggleToDark);
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    for (const item of NAV_ITEMS) {
      const navButtons = screen.getAllByRole('button', { name: item.label });
      await user.click(navButtons[0]);
      expect(document.documentElement.classList.contains('dark')).toBe(true);
    }

    const toggleToLight = screen.getByRole('button', { name: /Switch to light theme/i });
    await user.click(toggleToLight);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('contains zero conflicting legacy palette classes in components and modules', () => {
    const dirs = ['src/components', 'src/modules', 'src/App.tsx'];
    const files: string[] = [];

    const walk = (target: string) => {
      const full = path.resolve(process.cwd(), target);
      const stat = fs.statSync(full);
      if (stat.isDirectory()) {
        for (const entry of fs.readdirSync(full)) {
          walk(path.join(target, entry));
        }
      } else if (/\.(ts|tsx)$/.test(full)) {
        files.push(full);
      }
    };

    dirs.forEach(walk);

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      expect(content).not.toMatch(/#0A192F|#0E4D82|#0D7377|#15803D/);
      expect(content).not.toMatch(/\b(bg|text|border)-slate-\d+\b/);
      expect(content).not.toMatch(/\b(bg|text|border)-sky-\d+\b/);
    }
  });
});

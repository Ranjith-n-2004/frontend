import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AppShell } from '../App';

describe('Forms, Validation, and Modal Dialog Behavior', () => {
  it('validates Login form fields and toggles password visibility', async () => {
    const user = userEvent.setup();
    render(<AppShell initialModule="login" />);

    const main = screen.getByRole('main');
    await user.click(within(main).getByRole('button', { name: /Sign In/i }));
    expect(screen.getByText(/Enter your email address or username/i)).toBeInTheDocument();
    expect(screen.getByText(/Enter your password/i)).toBeInTheDocument();

    const passwordInput = screen.getByLabelText(/Password/i, { selector: 'input' });
    expect(passwordInput).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: /Show password/i }));
    expect(passwordInput).toHaveAttribute('type', 'text');
  });

  it('validates Vessel Add form before submission', async () => {
    const user = userEvent.setup();
    render(<AppShell initialModule="vessels" />);

    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: /Add Vessel/i }).length).toBeGreaterThan(0);
    });

    await user.click(screen.getAllByRole('button', { name: /Add Vessel/i })[0]);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Register Vessel/i }));
    expect(screen.getByText(/Vessel ID is required/i)).toBeInTheDocument();
    expect(screen.getByText(/Vessel name is required/i)).toBeInTheDocument();
    expect(screen.getByText(/Deadweight tonnage must be greater than 0/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Cancel/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('validates Cargo Add form required inputs', async () => {
    const user = userEvent.setup();
    render(<AppShell initialModule="cargo" />);

    await user.click(screen.getAllByRole('button', { name: /Add Cargo/i })[0]);
    await user.click(screen.getByRole('button', { name: /Register Cargo/i }));

    expect(screen.getByText(/Cargo ID is required/i)).toBeInTheDocument();
    expect(screen.getByText(/Cargo type is required/i)).toBeInTheDocument();
    expect(screen.getByText(/Origin port or terminal is required/i)).toBeInTheDocument();
  });

  it('validates Route Planning and Fuel Prediction required fields', async () => {
    const user = userEvent.setup();
    render(<AppShell initialModule="routes" />);

    await user.click(screen.getByRole('button', { name: /Request Route Plan/i }));
    expect(screen.getByText(/Origin port is required/i)).toBeInTheDocument();
    expect(screen.getByText(/Destination port is required/i)).toBeInTheDocument();

    const fuelNav = screen.getByRole('button', { name: /Fuel Prediction/i });
    await user.click(fuelNav);

    await user.click(screen.getByRole('button', { name: /Request Fuel Prediction/i }));
    expect(screen.getByText(/Select a registered vessel/i)).toBeInTheDocument();
    expect(screen.getByText(/Speed must be greater than 0/i)).toBeInTheDocument();
  });

  it('validates Settings URL format and updates theme class', async () => {
    const user = userEvent.setup();
    render(<AppShell initialModule="settings" />);

    const urlInput = screen.getByLabelText(/Django REST API Base URL/i);
    await user.type(urlInput, 'not-a-valid-url');
    await user.click(screen.getByRole('button', { name: /Save Settings/i }));

    expect(screen.getByText(/Enter a valid URL/i)).toBeInTheDocument();

    await user.clear(urlInput);
    await user.selectOptions(screen.getByLabelText(/Theme Preference/i), 'dark');
    await user.click(screen.getByRole('button', { name: /Save Settings/i }));

    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });
});

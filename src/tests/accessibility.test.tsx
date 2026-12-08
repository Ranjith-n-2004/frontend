import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AppShell } from '../App';

describe('Accessibility and Semantic Landmarks', () => {
  it('renders semantic header, nav, aside, and main landmarks', () => {
    render(<AppShell />);
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: /Primary Sidebar Navigation/i })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: /Breadcrumb/i })).toBeInTheDocument();
  });

  it('sets aria-current="page" on active sidebar navigation link', async () => {
    const user = userEvent.setup();
    render(<AppShell />);

    const vesselsBtn = screen.getByRole('button', { name: 'Vessel Management' });
    await user.click(vesselsBtn);
    expect(vesselsBtn).toHaveAttribute('aria-current', 'page');
  });

  it('associates validation errors with inputs via aria-invalid and aria-describedby on Login', async () => {
    const user = userEvent.setup();
    render(<AppShell initialModule="login" />);

    const main = screen.getByRole('main');
    await user.click(within(main).getByRole('button', { name: /Sign In/i }));
    const emailInput = screen.getByLabelText(/Email or Username/i);
    expect(emailInput).toHaveAttribute('aria-invalid', 'true');
    expect(emailInput).toHaveAttribute('aria-describedby', 'login-identifier-error');
  });
});

import React, { useState } from 'react';
import { Eye, EyeOff, Lock, LogIn } from 'lucide-react';
import { FormField, inputBaseClass, inputErrorClass } from '../components/ui/FormField';
import { useApp } from '../context/AppContext';
import { apiClient } from '../services/apiClient';
import { fleetApi } from '../services/fleetApi';
import { UI_BUTTON_PRIMARY, UI_CARD } from '../theme/tokens';

export const LoginPage: React.FC = () => {
  const { setUser, navigate, addToast } = useApp();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ identifier?: string; password?: string }>({});
  const [apiError, setApiError] = useState<string | null>(null);

  const validate = (): boolean => {
    const errors: { identifier?: string; password?: string } = {};
    if (!identifier.trim()) {
      errors.identifier = 'Enter your email address or username.';
    }
    if (!password) {
      errors.password = 'Enter your password.';
    } else if (password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError(null);
    if (!validate()) return;

    setSubmitting(true);
    const result = await fleetApi.login({
      identifier: identifier.trim(),
      password,
    });
    setSubmitting(false);

    if (!result.ok || !result.data) {
      setApiError(result.error || 'Authentication failed.');
      addToast({
        type: 'error',
        title: 'Sign-in request could not complete',
        message: result.error || 'Backend authentication endpoint unavailable.',
      });
      return;
    }

    apiClient.setAuthToken(result.data.token, rememberMe);
    setUser(result.data.user);
    addToast({
      type: 'success',
      title: 'Signed in',
      message: `Authenticated as ${result.data.user.fullName || result.data.user.username}.`,
    });
    navigate('dashboard');
  };

  return (
    <div className="max-w-md mx-auto py-8">
      <div className={`${UI_CARD} p-6 sm:p-8`}>
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg bg-[#102A43] flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5 text-[#F4F7FA]" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-[28px] font-bold text-[var(--text-primary)] leading-tight">
              Fleet Portal Sign In
            </h1>
            <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
              Authenticate with your Django fleet operator account
            </p>
          </div>
        </div>

        {apiError && (
          <div
            role="alert"
            className="mb-5 p-3 rounded-md border border-[#DC5252] bg-[var(--bg-error)] text-[13px] text-[#DC5252] leading-relaxed"
          >
            {apiError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <FormField
            id="login-identifier"
            label="Email or Username"
            required
            error={fieldErrors.identifier}
          >
            <input
              id="login-identifier"
              type="text"
              autoComplete="username"
              value={identifier}
              onChange={(e) => {
                setIdentifier(e.target.value);
                if (fieldErrors.identifier) {
                  setFieldErrors((prev) => ({ ...prev, identifier: undefined }));
                }
              }}
              placeholder="operator@fleet.org"
              aria-invalid={Boolean(fieldErrors.identifier)}
              aria-describedby={fieldErrors.identifier ? 'login-identifier-error' : undefined}
              className={`${inputBaseClass} ${fieldErrors.identifier ? inputErrorClass : ''}`}
            />
          </FormField>

          <FormField
            id="login-password"
            label="Password"
            required
            error={fieldErrors.password}
          >
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) {
                    setFieldErrors((prev) => ({ ...prev, password: undefined }));
                  }
                }}
                placeholder="Enter password"
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
                className={`${inputBaseClass} pr-10 ${fieldErrors.password ? inputErrorClass : ''}`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </FormField>

          <div className="flex items-center justify-between pt-1">
            <label className="inline-flex items-center gap-2 text-[13px] text-[var(--text-primary)] cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-[var(--border-color)] accent-[#27AE60]"
              />
              <span>Remember me on this browser</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className={`w-full py-2.5 ${UI_BUTTON_PRIMARY}`}
          >
            <LogIn className="w-4 h-4" aria-hidden="true" />
            <span>{submitting ? 'Signing In...' : 'Sign In'}</span>
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-[var(--border-color)] flex items-center justify-between text-[13px] text-[var(--text-secondary)]">
          <span>Backend API: {apiClient.isConfigured() ? 'Configured' : 'Not configured'}</span>
          <button
            type="button"
            onClick={() => navigate('settings')}
            className="font-semibold text-[#176B87] dark:text-[#18A999] hover:underline"
          >
            API Settings
          </button>
        </div>
      </div>
    </div>
  );
};

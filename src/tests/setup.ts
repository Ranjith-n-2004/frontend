import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';
import { apiClient } from '../services/apiClient';

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  apiClient.setBaseUrl('');
  apiClient.setAuthToken(null);
});

afterEach(() => {
  cleanup();
});

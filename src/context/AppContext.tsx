import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiClient } from '../services/apiClient';
import { AppPreferences, ModuleId, ToastMessage, UserProfile } from '../types/fleet';

const PREFS_STORAGE_KEY = 'gfms_ui_preferences';

const DEFAULT_PREFERENCES: AppPreferences = {
  apiBaseUrl: apiClient.getBaseUrl(),
  requestTimeoutMs: apiClient.getTimeoutMs(),
  defaultPageSize: 10,
  distanceUnit: 'nm',
  fuelUnit: 'kg',
  theme: 'light',
  toastNotifications: true,
  errorBanners: true,
};

function loadPreferences(): AppPreferences {
  if (typeof window === 'undefined') return DEFAULT_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<AppPreferences>;
    return {
      ...DEFAULT_PREFERENCES,
      ...parsed,
      apiBaseUrl: apiClient.getBaseUrl(),
      requestTimeoutMs: apiClient.getTimeoutMs(),
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export interface NavigationIntent {
  openCreateModal?: boolean;
}

interface AppContextValue {
  activeModule: ModuleId;
  navigate: (module: ModuleId, intent?: NavigationIntent) => void;
  navigationIntent: NavigationIntent | null;
  clearNavigationIntent: () => void;
  user: UserProfile | null;
  setUser: (user: UserProfile | null) => void;
  signOut: () => void;
  preferences: AppPreferences;
  updatePreferences: (patch: Partial<AppPreferences>) => void;
  toasts: ToastMessage[];
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{
  children: React.ReactNode;
  initialModule?: ModuleId;
}> = ({ children, initialModule = 'dashboard' }) => {
  const [activeModule, setActiveModule] = useState<ModuleId>(initialModule);
  const [navigationIntent, setNavigationIntent] = useState<NavigationIntent | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [preferences, setPreferences] = useState<AppPreferences>(loadPreferences);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    if (preferences.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [preferences.theme]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const addToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      if (!preferences.toastNotifications && toast.type !== 'error') {
        return;
      }
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { ...toast, id }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4500);
    },
    [dismissToast, preferences.toastNotifications],
  );

  const navigate = useCallback((module: ModuleId, intent?: NavigationIntent) => {
    setActiveModule(module);
    setNavigationIntent(intent ?? null);
    setMobileMenuOpen(false);
  }, []);

  const clearNavigationIntent = useCallback(() => {
    setNavigationIntent(null);
  }, []);

  const signOut = useCallback(() => {
    apiClient.setAuthToken(null);
    setUser(null);
    addToast({
      type: 'info',
      title: 'Signed out',
      message: 'Authentication token cleared from this session.',
    });
    setActiveModule('login');
  }, [addToast]);

  const updatePreferences = useCallback((patch: Partial<AppPreferences>) => {
    setPreferences((prev) => {
      const next = { ...prev, ...patch };
      if (patch.apiBaseUrl !== undefined) {
        apiClient.setBaseUrl(patch.apiBaseUrl);
        next.apiBaseUrl = apiClient.getBaseUrl();
      }
      if (patch.requestTimeoutMs !== undefined) {
        apiClient.setTimeoutMs(patch.requestTimeoutMs);
        next.requestTimeoutMs = apiClient.getTimeoutMs();
      }
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next));
      }
      return next;
    });
  }, []);

  return (
    <AppContext.Provider
      value={{
        activeModule,
        navigate,
        navigationIntent,
        clearNavigationIntent,
        user,
        setUser,
        signOut,
        preferences,
        updatePreferences,
        toasts,
        addToast,
        dismissToast,
        sidebarCollapsed,
        setSidebarCollapsed,
        mobileMenuOpen,
        setMobileMenuOpen,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return ctx;
}

import React from 'react';
import {
  Activity,
  Anchor,
  BarChart3,
  CloudSun,
  Compass,
  Cpu,
  FileText,
  Fuel,
  GitCompare,
  LayoutDashboard,
  LogIn,
  Navigation,
  Package,
  Radio,
  Settings,
  Ship,
  User,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ModuleId } from '../../types/fleet';

export interface NavItem {
  id: ModuleId;
  label: string;
  group: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', group: 'Overview', icon: LayoutDashboard },
  { id: 'vessels', label: 'Vessel Management', group: 'Fleet Operations', icon: Ship },
  { id: 'cargo', label: 'Cargo Management', group: 'Fleet Operations', icon: Package },
  { id: 'voyages', label: 'Voyage Management', group: 'Fleet Operations', icon: Navigation },
  { id: 'routes', label: 'Route Planning', group: 'Fleet Operations', icon: Compass },
  { id: 'fuel-prediction', label: 'Fuel Prediction', group: 'Analytics & Telemetry', icon: Fuel },
  { id: 'emissions-cost', label: 'CO2 & Fuel Cost', group: 'Analytics & Telemetry', icon: Activity },
  { id: 'weather', label: 'Weather Information', group: 'Analytics & Telemetry', icon: CloudSun },
  { id: 'ais', label: 'AIS Information', group: 'Analytics & Telemetry', icon: Radio },
  { id: 'optimization', label: 'Fleet Optimization', group: 'Optimization & Reports', icon: Cpu },
  { id: 'pareto', label: 'Pareto Comparison', group: 'Optimization & Reports', icon: GitCompare },
  { id: 'benchmarking', label: 'Benchmarking', group: 'Optimization & Reports', icon: BarChart3 },
  { id: 'reports', label: 'Reports', group: 'Optimization & Reports', icon: FileText },
  { id: 'profile', label: 'User Profile', group: 'Account', icon: User },
  { id: 'settings', label: 'Settings', group: 'Account', icon: Settings },
  { id: 'login', label: 'Login', group: 'Account', icon: LogIn },
];

const GROUPS = [
  'Overview',
  'Fleet Operations',
  'Analytics & Telemetry',
  'Optimization & Reports',
  'Account',
];

export const Sidebar: React.FC = () => {
  const { activeModule, navigate, mobileMenuOpen, setMobileMenuOpen } = useApp();

  const renderNavContent = (isMobileDrawer: boolean) => (
    <div className="flex flex-col h-full bg-[#102A43] text-[#F4F7FA] select-none">
      <div className="flex items-center justify-between px-5 h-14 border-b border-[#294258] shrink-0">
        <button
          type="button"
          onClick={() => navigate('dashboard')}
          className="flex items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-[#18A999] rounded"
        >
          <div className="w-7 h-7 rounded bg-[#27AE60] flex items-center justify-center shrink-0">
            <Anchor className="w-4 h-4 text-white" aria-hidden={true} />
          </div>
          <span className="text-sm font-semibold tracking-tight text-[#F4F7FA] whitespace-nowrap">
            Green Fleet
          </span>
        </button>
        {isMobileDrawer && (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="p-1.5 rounded text-[#A9BAC9] hover:text-white hover:bg-[#1B344B]"
          >
            <X className="w-4 h-4" aria-hidden={true} />
          </button>
        )}
      </div>

      <nav aria-label="Primary Sidebar Navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {GROUPS.map((group) => {
          const items = NAV_ITEMS.filter((item) => item.group === group);
          return (
            <div key={group}>
              <p className="px-2.5 mb-1.5 text-[12px] font-medium text-[#A9BAC9]">
                {group}
              </p>
              <ul className="space-y-0.5">
                {items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeModule === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => navigate(item.id)}
                        aria-current={isActive ? 'page' : undefined}
                        className={`w-full flex items-center gap-2.5 px-2.5 py-2 text-[13px] font-medium rounded-md transition-colors whitespace-nowrap ${
                          isActive
                            ? 'bg-[#176B87] text-white'
                            : 'text-[#DCE5EC] hover:bg-[#1B344B] hover:text-white'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" aria-hidden={true} />
                        <span className="truncate">{item.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[#294258] bg-[#102A43]">
        <div className="sticky top-0 h-screen">{renderNavContent(false)}</div>
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0B1726]/70"
            aria-hidden="true"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[82vw] h-full z-10 shadow-xl bg-[#102A43]">
            {renderNavContent(true)}
          </aside>
        </div>
      )}
    </>
  );
};

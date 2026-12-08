import React from 'react';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { ToastContainer } from './components/ui/ToastContainer';
import { AppProvider, useApp } from './context/AppContext';
import { AisPage } from './modules/AisPage';
import { BenchmarkingPage } from './modules/BenchmarkingPage';
import { CargoPage } from './modules/CargoPage';
import { DashboardPage } from './modules/DashboardPage';
import { EmissionsCostPage } from './modules/EmissionsCostPage';
import { FuelPredictionPage } from './modules/FuelPredictionPage';
import { LoginPage } from './modules/LoginPage';
import { OptimizationPage } from './modules/OptimizationPage';
import { ParetoComparisonPage } from './modules/ParetoComparisonPage';
import { ProfilePage } from './modules/ProfilePage';
import { ReportsPage } from './modules/ReportsPage';
import { RoutePlanningPage } from './modules/RoutePlanningPage';
import { SettingsPage } from './modules/SettingsPage';
import { VesselsPage } from './modules/VesselsPage';
import { VoyagesPage } from './modules/VoyagesPage';
import { WeatherPage } from './modules/WeatherPage';
import { ModuleId } from './types/fleet';

const ModuleRouter: React.FC = () => {
  const { activeModule } = useApp();

  switch (activeModule) {
    case 'login':
      return <LoginPage />;
    case 'dashboard':
      return <DashboardPage />;
    case 'vessels':
      return <VesselsPage />;
    case 'cargo':
      return <CargoPage />;
    case 'voyages':
      return <VoyagesPage />;
    case 'routes':
      return <RoutePlanningPage />;
    case 'fuel-prediction':
      return <FuelPredictionPage />;
    case 'emissions-cost':
      return <EmissionsCostPage />;
    case 'weather':
      return <WeatherPage />;
    case 'ais':
      return <AisPage />;
    case 'optimization':
      return <OptimizationPage />;
    case 'pareto':
      return <ParetoComparisonPage />;
    case 'benchmarking':
      return <BenchmarkingPage />;
    case 'reports':
      return <ReportsPage />;
    case 'profile':
      return <ProfilePage />;
    case 'settings':
      return <SettingsPage />;
    default:
      return <DashboardPage />;
  }
};

export const AppShell: React.FC<{ initialModule?: ModuleId }> = ({ initialModule = 'dashboard' }) => {
  return (
    <AppProvider initialModule={initialModule}>
      <div className="min-h-screen flex bg-[var(--bg-page)] text-[var(--text-primary)] transition-colors duration-150">
        <Sidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <TopBar />
          <main id="main-content" className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
            <ModuleRouter />
          </main>
        </div>
        <ToastContainer />
      </div>
    </AppProvider>
  );
};

export default function App() {
  return <AppShell />;
}

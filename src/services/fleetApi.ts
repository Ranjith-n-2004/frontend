import { apiClient, ApiResult } from './apiClient';
import {
  AisRecord,
  AuthSession,
  BenchmarkMetric,
  Cargo,
  CargoPayload,
  DashboardSummary,
  EmissionsAccountingSummary,
  FuelPredictionRequest,
  FuelPredictionResult,
  OptimizationRequest,
  OptimizationRun,
  ParetoSolution,
  ReportCategory,
  ReportRecord,
  RoutePlanOption,
  RoutePlanRequest,
  UserProfile,
  Vessel,
  VesselPayload,
  Voyage,
  VoyageAccountingRecord,
  VoyagePayload,
  WeatherRecord,
} from '../types/fleet';

export const API_ENDPOINTS = {
  health: '/health/',
  login: '/auth/login/',
  logout: '/auth/logout/',
  profile: '/auth/profile/',
  passwordChange: '/auth/password/change/',
  dashboard: '/dashboard/summary/',
  vessels: '/vessels/',
  cargo: '/cargo/',
  voyages: '/voyages/',
  routePlan: '/routes/plan/',
  fuelPredictions: '/predictions/fuel/',
  emissionsSummary: '/accounting/summary/',
  emissionsVoyages: '/accounting/voyages/',
  weather: '/weather/',
  ais: '/ais/records/',
  optimizationRuns: '/optimization/runs/',
  paretoSolutions: '/optimization/pareto/',
  benchmarks: '/benchmarks/',
  reports: '/reports/',
} as const;

export const fleetApi = {
  checkHealth(): Promise<ApiResult<{ status: string }>> {
    return apiClient.request<{ status: string }>(API_ENDPOINTS.health);
  },

  login(credentials: { identifier: string; password: string }): Promise<ApiResult<AuthSession>> {
    return apiClient.request<AuthSession>(API_ENDPOINTS.login, {
      method: 'POST',
      body: credentials,
    });
  },

  logout(): Promise<ApiResult<null>> {
    return apiClient.request<null>(API_ENDPOINTS.logout, { method: 'POST' });
  },

  getProfile(): Promise<ApiResult<UserProfile>> {
    return apiClient.request<UserProfile>(API_ENDPOINTS.profile);
  },

  updateProfile(payload: Partial<UserProfile>): Promise<ApiResult<UserProfile>> {
    return apiClient.request<UserProfile>(API_ENDPOINTS.profile, {
      method: 'PATCH',
      body: payload,
    });
  },

  changePassword(payload: {
    currentPassword: string;
    newPassword: string;
  }): Promise<ApiResult<{ detail: string }>> {
    return apiClient.request<{ detail: string }>(API_ENDPOINTS.passwordChange, {
      method: 'POST',
      body: payload,
    });
  },

  getDashboardSummary(): Promise<ApiResult<DashboardSummary>> {
    return apiClient.request<DashboardSummary>(API_ENDPOINTS.dashboard);
  },

  listVessels(params?: Record<string, string>): Promise<ApiResult<Vessel[]>> {
    const query = params ? `?${new URLSearchParams(params).toString()}` : '';
    return apiClient.request<Vessel[]>(`${API_ENDPOINTS.vessels}${query}`);
  },

  createVessel(payload: VesselPayload): Promise<ApiResult<Vessel>> {
    return apiClient.request<Vessel>(API_ENDPOINTS.vessels, {
      method: 'POST',
      body: payload,
    });
  },

  updateVessel(id: string, payload: VesselPayload): Promise<ApiResult<Vessel>> {
    return apiClient.request<Vessel>(`${API_ENDPOINTS.vessels}${id}/`, {
      method: 'PUT',
      body: payload,
    });
  },

  deleteVessel(id: string): Promise<ApiResult<null>> {
    return apiClient.request<null>(`${API_ENDPOINTS.vessels}${id}/`, {
      method: 'DELETE',
    });
  },

  listCargo(params?: Record<string, string>): Promise<ApiResult<Cargo[]>> {
    const query = params ? `?${new URLSearchParams(params).toString()}` : '';
    return apiClient.request<Cargo[]>(`${API_ENDPOINTS.cargo}${query}`);
  },

  createCargo(payload: CargoPayload): Promise<ApiResult<Cargo>> {
    return apiClient.request<Cargo>(API_ENDPOINTS.cargo, {
      method: 'POST',
      body: payload,
    });
  },

  updateCargo(id: string, payload: CargoPayload): Promise<ApiResult<Cargo>> {
    return apiClient.request<Cargo>(`${API_ENDPOINTS.cargo}${id}/`, {
      method: 'PUT',
      body: payload,
    });
  },

  deleteCargo(id: string): Promise<ApiResult<null>> {
    return apiClient.request<null>(`${API_ENDPOINTS.cargo}${id}/`, {
      method: 'DELETE',
    });
  },

  listVoyages(params?: Record<string, string>): Promise<ApiResult<Voyage[]>> {
    const query = params ? `?${new URLSearchParams(params).toString()}` : '';
    return apiClient.request<Voyage[]>(`${API_ENDPOINTS.voyages}${query}`);
  },

  createVoyage(payload: VoyagePayload): Promise<ApiResult<Voyage>> {
    return apiClient.request<Voyage>(API_ENDPOINTS.voyages, {
      method: 'POST',
      body: payload,
    });
  },

  updateVoyage(id: string, payload: VoyagePayload): Promise<ApiResult<Voyage>> {
    return apiClient.request<Voyage>(`${API_ENDPOINTS.voyages}${id}/`, {
      method: 'PUT',
      body: payload,
    });
  },

  deleteVoyage(id: string): Promise<ApiResult<null>> {
    return apiClient.request<null>(`${API_ENDPOINTS.voyages}${id}/`, {
      method: 'DELETE',
    });
  },

  planRoute(payload: RoutePlanRequest): Promise<ApiResult<RoutePlanOption[]>> {
    return apiClient.request<RoutePlanOption[]>(API_ENDPOINTS.routePlan, {
      method: 'POST',
      body: payload,
    });
  },

  listFuelPredictions(): Promise<ApiResult<FuelPredictionResult[]>> {
    return apiClient.request<FuelPredictionResult[]>(API_ENDPOINTS.fuelPredictions);
  },

  requestFuelPrediction(payload: FuelPredictionRequest): Promise<ApiResult<FuelPredictionResult>> {
    return apiClient.request<FuelPredictionResult>(API_ENDPOINTS.fuelPredictions, {
      method: 'POST',
      body: payload,
    });
  },

  getEmissionsSummary(): Promise<ApiResult<EmissionsAccountingSummary>> {
    return apiClient.request<EmissionsAccountingSummary>(API_ENDPOINTS.emissionsSummary);
  },

  listVoyageAccounting(): Promise<ApiResult<VoyageAccountingRecord[]>> {
    return apiClient.request<VoyageAccountingRecord[]>(API_ENDPOINTS.emissionsVoyages);
  },

  listWeather(params?: Record<string, string>): Promise<ApiResult<WeatherRecord[]>> {
    const query = params ? `?${new URLSearchParams(params).toString()}` : '';
    return apiClient.request<WeatherRecord[]>(`${API_ENDPOINTS.weather}${query}`);
  },

  listAisRecords(params?: Record<string, string>): Promise<ApiResult<AisRecord[]>> {
    const query = params ? `?${new URLSearchParams(params).toString()}` : '';
    return apiClient.request<AisRecord[]>(`${API_ENDPOINTS.ais}${query}`);
  },

  listOptimizationRuns(): Promise<ApiResult<OptimizationRun[]>> {
    return apiClient.request<OptimizationRun[]>(API_ENDPOINTS.optimizationRuns);
  },

  runOptimization(payload: OptimizationRequest): Promise<ApiResult<OptimizationRun>> {
    return apiClient.request<OptimizationRun>(API_ENDPOINTS.optimizationRuns, {
      method: 'POST',
      body: payload,
    });
  },

  listParetoSolutions(runId?: string): Promise<ApiResult<ParetoSolution[]>> {
    const query = runId ? `?run_id=${encodeURIComponent(runId)}` : '';
    return apiClient.request<ParetoSolution[]>(`${API_ENDPOINTS.paretoSolutions}${query}`);
  },

  selectParetoSolution(solutionId: string): Promise<ApiResult<ParetoSolution>> {
    return apiClient.request<ParetoSolution>(`${API_ENDPOINTS.paretoSolutions}${solutionId}/select/`, {
      method: 'POST',
    });
  },

  listBenchmarks(params?: Record<string, string>): Promise<ApiResult<BenchmarkMetric[]>> {
    const query = params ? `?${new URLSearchParams(params).toString()}` : '';
    return apiClient.request<BenchmarkMetric[]>(`${API_ENDPOINTS.benchmarks}${query}`);
  },

  listReports(params?: { category?: ReportCategory; startDate?: string; endDate?: string }): Promise<ApiResult<ReportRecord[]>> {
    const search = new URLSearchParams();
    if (params?.category) search.set('category', params.category);
    if (params?.startDate) search.set('start_date', params.startDate);
    if (params?.endDate) search.set('end_date', params.endDate);
    const query = search.toString() ? `?${search.toString()}` : '';
    return apiClient.request<ReportRecord[]>(`${API_ENDPOINTS.reports}${query}`);
  },
};

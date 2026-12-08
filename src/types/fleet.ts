export type ModuleId =
  | 'login'
  | 'dashboard'
  | 'vessels'
  | 'cargo'
  | 'voyages'
  | 'routes'
  | 'fuel-prediction'
  | 'emissions-cost'
  | 'weather'
  | 'ais'
  | 'optimization'
  | 'pareto'
  | 'benchmarking'
  | 'reports'
  | 'profile'
  | 'settings';

export type DataState = 'loading' | 'empty' | 'success' | 'error' | 'offline';

export type ApiErrorKind =
  | 'network'
  | 'timeout'
  | 'unauthorized'
  | 'server'
  | 'validation'
  | 'invalid_response'
  | 'not_configured';

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface UserProfile {
  id: string;
  username: string;
  email: string;
  fullName: string;
  role: string;
  organization: string;
  department: string;
  lastLogin: string | null;
}

export interface AuthSession {
  token: string;
  user: UserProfile;
}

export interface Vessel {
  id: string;
  vesselId: string;
  name: string;
  vesselType: 'Container Ship' | 'Bulk Carrier' | 'General Cargo' | 'Tanker' | 'Ro-Ro Cargo' | 'Other';
  deadweightTonnage: number;
  cargoCapacity: number;
  cargoCapacityUnit: 't' | 'TEU' | 'm3';
  maxDraft: number;
  length: number;
  breadth: number;
  serviceSpeed: number;
  fuelType: 'VLSFO' | 'MGO' | 'LNG' | 'HFO' | 'Methanol' | 'Dual-Fuel';
  sfoc: number;
  baseFuelRateKgPerHour: number;
  auxFuelRateKgPerHour: number;
  operationalStatus: 'Active' | 'Idle' | 'In Port' | 'Maintenance' | 'Dry Dock';
  maxWindSpeedToleranceKnots: number | null;
  maxWaveHeightToleranceM: number | null;
  updatedAt?: string;
}

export type VesselPayload = Omit<Vessel, 'id' | 'updatedAt'>;

export interface Cargo {
  id: string;
  cargoId: string;
  cargoType: string;
  weightTonnes: number;
  volumeM3: number | null;
  origin: string;
  destination: string;
  requiredDeliveryDate: string;
  specialHandling: string;
  maxAllowableDraftM: number | null;
  restrictions: string;
  assignedVoyageId?: string | null;
}

export type CargoPayload = Omit<Cargo, 'id'>;

export interface VoyageSegmentInput {
  segmentOrder: number;
  originWaypoint: string;
  destinationWaypoint: string;
  distanceNm: number;
  plannedSpeedKnots: number;
}

export interface Voyage {
  id: string;
  voyageId: string;
  vesselId: string | null;
  vesselName?: string;
  cargoIds: string[];
  originPort: string;
  destinationPort: string;
  departureTime: string;
  requiredDeliveryDate: string;
  status: 'Planned' | 'In Progress' | 'Completed' | 'Delayed' | 'Cancelled';
  segments: VoyageSegmentInput[];
  totalDistanceNm?: number;
  estimatedDurationHours?: number;
}

export type VoyagePayload = Omit<Voyage, 'id' | 'vesselName' | 'totalDistanceNm' | 'estimatedDurationHours'>;

export interface RouteSegment {
  id: string;
  sequence: number;
  fromPortOrWaypoint: string;
  toPortOrWaypoint: string;
  distanceNm: number;
  estimatedDurationHours: number;
  navigationRestrictions: string;
  weatherImpactSummary: string;
  safetyLevel: string;
  coordinates: [number, number][];
}

export interface RoutePlanOption {
  id: string;
  name: string;
  originPort: string;
  destinationPort: string;
  totalDistanceNm: number;
  estimatedDurationHours: number;
  navigationRestrictions: string;
  weatherImpact: string;
  safetyAssessment: string;
  isPrimary: boolean;
  segments: RouteSegment[];
}

export interface RoutePlanRequest {
  originPort: string;
  destinationPort: string;
  vesselId?: string;
  avoidSevereWeather: boolean;
  maxDraftM?: number | null;
}

export interface FuelPredictionRequest {
  vesselId: string;
  voyageId?: string;
  routeSegmentId?: string;
  scope: 'voyage' | 'segment';
  model: 'XGBoost' | 'MLP';
  useQpsoFeatureSelection: boolean;
  parameters: {
    speedKnots: number;
    draftM: number;
    cargoWeightTonnes: number;
    distanceNm: number;
    windSpeedKnots: number;
    waveHeightM: number;
    engineLoadPercent: number;
  };
}

export interface FuelPredictionResult {
  id: string;
  createdAt: string;
  vesselId: string;
  vesselName: string;
  voyageId: string | null;
  routeSegmentId: string | null;
  scope: 'voyage' | 'segment';
  modelUsed: string;
  baselineModel: string;
  qpsoTuned: boolean;
  predictedFuelKg: number;
  predictedRateKgPerHour: number;
  baselineFuelKg?: number | null;
  estimatedDurationHours: number;
}

export interface EmissionsAccountingSummary {
  totalFuelKg: number;
  averageFuelPricePerTonne: number;
  totalFuelExpenditure: number;
  currency: string;
  totalCo2EmissionsKg: number;
  voyageCount: number;
}

export interface VoyageAccountingRecord {
  id: string;
  voyageId: string;
  vesselName: string;
  fuelType: string;
  predictedFuelKg: number;
  fuelPricePerKg: number;
  fuelExpenditure: number;
  currency: string;
  emissionFactorKgCo2PerKgFuel: number;
  co2EmissionsKg: number;
  segments: SegmentAccountingRecord[];
}

export interface SegmentAccountingRecord {
  id: string;
  segmentLabel: string;
  predictedFuelKg: number;
  fuelExpenditure: number;
  co2EmissionsKg: number;
}

export interface WeatherRecord {
  id: string;
  regionOrPort: string;
  latitude: number | null;
  longitude: number | null;
  windSpeedKnots: number;
  waveHeightM: number;
  recordedAt: string;
  routeImpactEvaluation: string;
  dataSource: string;
}

export interface AisRecord {
  id: string;
  mmsi: string;
  imo: string;
  vesselName: string;
  latitude: number;
  longitude: number;
  speedOverGroundKnots: number;
  courseOverGroundDeg: number;
  headingDeg: number | null;
  navigationStatus: string;
  timestamp: string;
  dataSource: string;
}

export interface OptimizationRequest {
  voyageId: string;
  algorithm: 'QIEA' | 'MO-QPSO';
  selectedVesselIds: string[];
  constraints: {
    enforceCargoCapacity: boolean;
    enforceMaxDraft: boolean;
    enforceWeatherLimits: boolean;
    enforceDeliveryDeadline: boolean;
    maxWindSpeedKnots: number | null;
    maxWaveHeightM: number | null;
  };
  config: {
    populationSize: number;
    maxIterations: number;
    objectives: string[];
  };
}

export interface OptimizationRun {
  id: string;
  voyageId: string;
  algorithm: 'QIEA' | 'MO-QPSO';
  status: 'Pending' | 'Running' | 'Completed' | 'Failed';
  progressPercent: number;
  createdAt: string;
  completedAt: string | null;
  bestFuelKg: number | null;
  bestCo2Kg: number | null;
  bestCost: number | null;
  bestDurationHours: number | null;
  currency: string;
  assignedVesselName: string | null;
  summaryMessage: string;
}

export interface ParetoSolution {
  id: string;
  runId: string;
  solutionIndex: number;
  vesselId: string;
  vesselName: string;
  fuelConsumptionKg: number;
  co2EmissionsKg: number;
  voyageCost: number;
  currency: string;
  durationHours: number;
  feasible: boolean;
  constraintNotes: string;
  isSelected: boolean;
}

export interface BenchmarkMetric {
  id: string;
  algorithm: 'QIEA' | 'MO-QPSO' | 'NSGA-II' | 'GA' | 'PSO';
  problemScale: string;
  hypervolume: number;
  convergenceRate: number;
  runtimeSeconds: number;
  generations: number;
  paretoFrontSize: number;
  generationalProgress: number[];
  summary: string;
}

export type ReportCategory =
  | 'voyage'
  | 'fuel'
  | 'co2'
  | 'expenditure'
  | 'optimization'
  | 'benchmark';

export interface ReportRecord {
  id: string;
  category: ReportCategory;
  title: string;
  generatedAt: string;
  periodStart: string;
  periodEnd: string;
  columns: string[];
  rows: Array<Record<string, string | number | null>>;
}

export interface DashboardSummary {
  totalVessels: number;
  activeVoyages: number;
  registeredCargo: number;
  predictedFuelConsumptionKg: number;
  co2EmissionsKg: number;
  fuelExpenditure: number;
  currency: string;
  optimizationStatus: string;
  recentVoyages: Voyage[];
  vesselAvailability: Array<{ status: string; count: number }>;
  fuelAnalytics: Array<{ label: string; valueKg: number }>;
  emissionAnalytics: Array<{ label: string; valueKg: number }>;
  voyagePerformance: Array<{ label: string; plannedHours: number; actualHours: number }>;
}

export interface AppPreferences {
  apiBaseUrl: string;
  requestTimeoutMs: number;
  defaultPageSize: number;
  distanceUnit: 'nm' | 'km';
  fuelUnit: 'kg' | 't';
  theme: 'light' | 'dark';
  toastNotifications: boolean;
  errorBanners: boolean;
}

export interface ToastMessage {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message?: string;
}

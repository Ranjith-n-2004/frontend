import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Eye, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { DataTable, DataTableColumn } from '../components/ui/DataTable';
import { FormField, inputBaseClass, inputErrorClass } from '../components/ui/FormField';
import { Modal } from '../components/ui/Modal';
import { useApp } from '../context/AppContext';
import { resolveDataState } from '../hooks/useApiData';
import { ApiResult } from '../services/apiClient';
import { fleetApi } from '../services/fleetApi';
import { UI_BUTTON_OUTLINE, UI_BUTTON_PRIMARY, UI_BUTTON_SECONDARY } from '../theme/tokens';
import { Vessel, VesselPayload } from '../types/fleet';

interface VesselFormState {
  vesselId: string;
  name: string;
  vesselType: Vessel['vesselType'];
  deadweightTonnage: string;
  cargoCapacity: string;
  cargoCapacityUnit: Vessel['cargoCapacityUnit'];
  maxDraft: string;
  length: string;
  breadth: string;
  serviceSpeed: string;
  fuelType: Vessel['fuelType'];
  sfoc: string;
  baseFuelRateKgPerHour: string;
  auxFuelRateKgPerHour: string;
  operationalStatus: Vessel['operationalStatus'];
  maxWindSpeedToleranceKnots: string;
  maxWaveHeightToleranceM: string;
}

const EMPTY_FORM: VesselFormState = {
  vesselId: '',
  name: '',
  vesselType: 'Container Ship',
  deadweightTonnage: '',
  cargoCapacity: '',
  cargoCapacityUnit: 't',
  maxDraft: '',
  length: '',
  breadth: '',
  serviceSpeed: '',
  fuelType: 'VLSFO',
  sfoc: '',
  baseFuelRateKgPerHour: '',
  auxFuelRateKgPerHour: '',
  operationalStatus: 'Active',
  maxWindSpeedToleranceKnots: '',
  maxWaveHeightToleranceM: '',
};

export const VesselsPage: React.FC = () => {
  const { navigate, navigationIntent, clearNavigationIntent, addToast, preferences } = useApp();
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<ApiResult<Vessel[]> | null>(null);
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [fuelFilter, setFuelFilter] = useState<string>('ALL');

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingVessel, setEditingVessel] = useState<Vessel | null>(null);
  const [formState, setFormState] = useState<VesselFormState>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const [detailVessel, setDetailVessel] = useState<Vessel | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Vessel | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadVessels = useCallback(async () => {
    setLoading(true);
    const res = await fleetApi.listVessels();
    setResult(res);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadVessels();
  }, [loadVessels]);

  useEffect(() => {
    if (navigationIntent?.openCreateModal) {
      setEditingVessel(null);
      setFormState(EMPTY_FORM);
      setFormErrors({});
      setFormModalOpen(true);
      clearNavigationIntent();
    }
  }, [navigationIntent, clearNavigationIntent]);

  const vessels = useMemo(() => {
    const raw = result?.ok && Array.isArray(result.data) ? result.data : [];
    return raw.filter((v) => {
      if (typeFilter !== 'ALL' && v.vesselType !== typeFilter) return false;
      if (statusFilter !== 'ALL' && v.operationalStatus !== statusFilter) return false;
      if (fuelFilter !== 'ALL' && v.fuelType !== fuelFilter) return false;
      return true;
    });
  }, [result, typeFilter, statusFilter, fuelFilter]);

  const dataState = resolveDataState(loading, result);

  const openAddModal = () => {
    setEditingVessel(null);
    setFormState(EMPTY_FORM);
    setFormErrors({});
    setFormModalOpen(true);
  };

  const openEditModal = (vessel: Vessel) => {
    setEditingVessel(vessel);
    setFormState({
      vesselId: vessel.vesselId,
      name: vessel.name,
      vesselType: vessel.vesselType,
      deadweightTonnage: String(vessel.deadweightTonnage),
      cargoCapacity: String(vessel.cargoCapacity),
      cargoCapacityUnit: vessel.cargoCapacityUnit,
      maxDraft: String(vessel.maxDraft),
      length: String(vessel.length),
      breadth: String(vessel.breadth),
      serviceSpeed: String(vessel.serviceSpeed),
      fuelType: vessel.fuelType,
      sfoc: String(vessel.sfoc),
      baseFuelRateKgPerHour: String(vessel.baseFuelRateKgPerHour),
      auxFuelRateKgPerHour: String(vessel.auxFuelRateKgPerHour),
      operationalStatus: vessel.operationalStatus,
      maxWindSpeedToleranceKnots:
        vessel.maxWindSpeedToleranceKnots !== null ? String(vessel.maxWindSpeedToleranceKnots) : '',
      maxWaveHeightToleranceM:
        vessel.maxWaveHeightToleranceM !== null ? String(vessel.maxWaveHeightToleranceM) : '',
    });
    setFormErrors({});
    setFormModalOpen(true);
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!formState.vesselId.trim()) errors.vesselId = 'Vessel ID is required.';
    if (!formState.name.trim()) errors.name = 'Vessel name is required.';

    const positiveFields: Array<[keyof VesselFormState, string]> = [
      ['deadweightTonnage', 'Deadweight tonnage must be greater than 0.'],
      ['cargoCapacity', 'Cargo capacity must be greater than 0.'],
      ['maxDraft', 'Maximum draft must be greater than 0.'],
      ['length', 'Length must be greater than 0.'],
      ['breadth', 'Breadth must be greater than 0.'],
      ['serviceSpeed', 'Service speed must be greater than 0.'],
      ['sfoc', 'SFOC must be greater than 0.'],
      ['baseFuelRateKgPerHour', 'Base fuel rate must be greater than 0.'],
    ];

    positiveFields.forEach(([key, msg]) => {
      const n = Number(formState[key]);
      if (!formState[key].trim() || Number.isNaN(n) || n <= 0) {
        errors[key] = msg;
      }
    });

    const auxVal = Number(formState.auxFuelRateKgPerHour);
    if (!formState.auxFuelRateKgPerHour.trim() || Number.isNaN(auxVal) || auxVal < 0) {
      errors.auxFuelRateKgPerHour = 'Auxiliary fuel rate must be 0 or greater.';
    }

    if (formState.maxWindSpeedToleranceKnots.trim()) {
      const w = Number(formState.maxWindSpeedToleranceKnots);
      if (Number.isNaN(w) || w <= 0) errors.maxWindSpeedToleranceKnots = 'Must be greater than 0.';
    }
    if (formState.maxWaveHeightToleranceM.trim()) {
      const h = Number(formState.maxWaveHeightToleranceM);
      if (Number.isNaN(h) || h <= 0) errors.maxWaveHeightToleranceM = 'Must be greater than 0.';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    const payload: VesselPayload = {
      vesselId: formState.vesselId.trim(),
      name: formState.name.trim(),
      vesselType: formState.vesselType,
      deadweightTonnage: Number(formState.deadweightTonnage),
      cargoCapacity: Number(formState.cargoCapacity),
      cargoCapacityUnit: formState.cargoCapacityUnit,
      maxDraft: Number(formState.maxDraft),
      length: Number(formState.length),
      breadth: Number(formState.breadth),
      serviceSpeed: Number(formState.serviceSpeed),
      fuelType: formState.fuelType,
      sfoc: Number(formState.sfoc),
      baseFuelRateKgPerHour: Number(formState.baseFuelRateKgPerHour),
      auxFuelRateKgPerHour: Number(formState.auxFuelRateKgPerHour),
      operationalStatus: formState.operationalStatus,
      maxWindSpeedToleranceKnots: formState.maxWindSpeedToleranceKnots.trim()
        ? Number(formState.maxWindSpeedToleranceKnots)
        : null,
      maxWaveHeightToleranceM: formState.maxWaveHeightToleranceM.trim()
        ? Number(formState.maxWaveHeightToleranceM)
        : null,
    };

    setSaving(true);
    const res = editingVessel
      ? await fleetApi.updateVessel(editingVessel.id, payload)
      : await fleetApi.createVessel(payload);
    setSaving(false);

    if (!res.ok) {
      addToast({
        type: 'error',
        title: editingVessel ? 'Could not update vessel' : 'Could not register vessel',
        message: res.error || 'Backend service unavailable.',
      });
      return;
    }

    addToast({
      type: 'success',
      title: editingVessel ? 'Vessel updated' : 'Vessel registered',
      message: `${payload.name} (${payload.vesselId}) saved.`,
    });
    setFormModalOpen(false);
    void loadVessels();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await fleetApi.deleteVessel(deleteTarget.id);
    setDeleting(false);

    if (!res.ok) {
      addToast({
        type: 'error',
        title: 'Could not delete vessel',
        message: res.error || 'Backend service unavailable.',
      });
      return;
    }

    addToast({
      type: 'success',
      title: 'Vessel deleted',
      message: `${deleteTarget.name} removed from registry.`,
    });
    setDeleteTarget(null);
    void loadVessels();
  };

  const columns: DataTableColumn<Vessel>[] = [
    {
      key: 'vesselId',
      label: 'Vessel ID',
      sortable: true,
      sortValue: (v) => v.vesselId,
      render: (v) => <span className="font-medium tabular-nums">{v.vesselId}</span>,
    },
    {
      key: 'name',
      label: 'Vessel Name',
      sortable: true,
      sortValue: (v) => v.name,
      render: (v) => <span className="font-semibold text-[var(--text-primary)]">{v.name}</span>,
    },
    {
      key: 'vesselType',
      label: 'Type',
      sortable: true,
      sortValue: (v) => v.vesselType,
      render: (v) => v.vesselType,
    },
    {
      key: 'deadweightTonnage',
      label: 'DWT (t)',
      align: 'right',
      sortable: true,
      sortValue: (v) => v.deadweightTonnage,
      render: (v) => v.deadweightTonnage.toLocaleString(),
    },
    {
      key: 'cargoCapacity',
      label: 'Capacity',
      align: 'right',
      sortable: true,
      sortValue: (v) => v.cargoCapacity,
      render: (v) => `${v.cargoCapacity.toLocaleString()} ${v.cargoCapacityUnit}`,
    },
    {
      key: 'serviceSpeed',
      label: 'Speed (kn)',
      align: 'right',
      sortable: true,
      sortValue: (v) => v.serviceSpeed,
      render: (v) => v.serviceSpeed.toFixed(1),
    },
    {
      key: 'fuelType',
      label: 'Fuel Type',
      sortable: true,
      sortValue: (v) => v.fuelType,
      render: (v) => v.fuelType,
    },
    {
      key: 'operationalStatus',
      label: 'Status',
      sortable: true,
      sortValue: (v) => v.operationalStatus,
      render: (v) => v.operationalStatus,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (v) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => setDetailVessel(v)}
            aria-label={`View details for ${v.name}`}
            className="p-1.5 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
          >
            <Eye className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => openEditModal(v)}
            aria-label={`Edit ${v.name}`}
            className="p-1.5 rounded text-[var(--text-secondary)] hover:text-[#176B87] dark:hover:text-[#18A999] hover:bg-[var(--bg-elevated)]"
          >
            <Pencil className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(v)}
            aria-label={`Delete ${v.name}`}
            className="p-1.5 rounded text-[var(--text-secondary)] hover:text-[#DC5252] hover:bg-[var(--bg-elevated)]"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      ),
    },
  ];

  const updateField = <K extends keyof VesselFormState>(key: K, value: VesselFormState[K]) => {
    setFormState((prev) => ({ ...prev, [key]: value }));
    if (formErrors[key]) {
      setFormErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const selectFilterClass =
    'px-2.5 py-1.5 text-[13px] rounded-md border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)]';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vessel Management"
        description="Register, inspect, and maintain cargo ship technical specifications, fuel parameters, and weather tolerances."
        actions={
          <>
            <button type="button" onClick={() => void loadVessels()} className={UI_BUTTON_OUTLINE}>
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              Refresh
            </button>
            <button type="button" onClick={openAddModal} className={UI_BUTTON_PRIMARY}>
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add Vessel
            </button>
          </>
        }
      />

      <DataTable
        rows={vessels}
        columns={columns}
        getRowKey={(v) => v.id}
        state={dataState}
        pageSizeDefault={preferences.defaultPageSize}
        searchPlaceholder="Search by vessel ID, name, or type..."
        searchFilter={(v, q) =>
          v.vesselId.toLowerCase().includes(q) ||
          v.name.toLowerCase().includes(q) ||
          v.vesselType.toLowerCase().includes(q) ||
          v.fuelType.toLowerCase().includes(q)
        }
        filterBar={
          <>
            <select
              aria-label="Filter by vessel type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className={selectFilterClass}
            >
              <option value="ALL">All Types</option>
              <option value="Container Ship">Container Ship</option>
              <option value="Bulk Carrier">Bulk Carrier</option>
              <option value="General Cargo">General Cargo</option>
              <option value="Tanker">Tanker</option>
              <option value="Ro-Ro Cargo">Ro-Ro Cargo</option>
              <option value="Other">Other</option>
            </select>
            <select
              aria-label="Filter by fuel type"
              value={fuelFilter}
              onChange={(e) => setFuelFilter(e.target.value)}
              className={selectFilterClass}
            >
              <option value="ALL">All Fuels</option>
              <option value="VLSFO">VLSFO</option>
              <option value="MGO">MGO</option>
              <option value="LNG">LNG</option>
              <option value="HFO">HFO</option>
              <option value="Methanol">Methanol</option>
              <option value="Dual-Fuel">Dual-Fuel</option>
            </select>
            <select
              aria-label="Filter by operational status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className={selectFilterClass}
            >
              <option value="ALL">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Idle">Idle</option>
              <option value="In Port">In Port</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Dry Dock">Dry Dock</option>
            </select>
          </>
        }
        emptyTitle="No vessels registered yet"
        emptyDescription="Add a cargo vessel to configure capacity, draft limits, fuel parameters, and optimization eligibility."
        emptyActionLabel="Add Vessel"
        onEmptyAction={openAddModal}
        errorMessage={result?.error}
        onRetry={() => void loadVessels()}
        onConfigureBackend={() => navigate('settings')}
        onRowClick={(v) => setDetailVessel(v)}
      />

      <Modal
        open={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        title={editingVessel ? `Edit Vessel: ${editingVessel.name}` : 'Add Cargo Vessel'}
        subtitle="Enter technical vessel parameters. All numeric fields require valid units."
        size="xl"
        footer={
          <>
            <button type="button" onClick={() => setFormModalOpen(false)} className={UI_BUTTON_OUTLINE}>
              Cancel
            </button>
            <button
              type="submit"
              form="vessel-form"
              disabled={saving}
              className={UI_BUTTON_PRIMARY}
            >
              {saving ? 'Saving...' : editingVessel ? 'Save Changes' : 'Register Vessel'}
            </button>
          </>
        }
      >
        <form id="vessel-form" onSubmit={handleSave} noValidate className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <FormField id="vessel-id" label="Vessel ID" required error={formErrors.vesselId}>
              <input
                id="vessel-id"
                type="text"
                value={formState.vesselId}
                onChange={(e) => updateField('vesselId', e.target.value)}
                placeholder="IMO or internal vessel ID"
                className={`${inputBaseClass} ${formErrors.vesselId ? inputErrorClass : ''}`}
              />
            </FormField>

            <FormField id="vessel-name" label="Vessel Name" required error={formErrors.name}>
              <input
                id="vessel-name"
                type="text"
                value={formState.name}
                onChange={(e) => updateField('name', e.target.value)}
                placeholder="Registered vessel name"
                className={`${inputBaseClass} ${formErrors.name ? inputErrorClass : ''}`}
              />
            </FormField>

            <FormField id="vessel-type" label="Vessel Type" required>
              <select
                id="vessel-type"
                value={formState.vesselType}
                onChange={(e) => updateField('vesselType', e.target.value as Vessel['vesselType'])}
                className={inputBaseClass}
              >
                <option value="Container Ship">Container Ship</option>
                <option value="Bulk Carrier">Bulk Carrier</option>
                <option value="General Cargo">General Cargo</option>
                <option value="Tanker">Tanker</option>
                <option value="Ro-Ro Cargo">Ro-Ro Cargo</option>
                <option value="Other">Other</option>
              </select>
            </FormField>

            <FormField
              id="vessel-dwt"
              label="Deadweight Tonnage (DWT)"
              unit="tonnes"
              required
              error={formErrors.deadweightTonnage}
            >
              <input
                id="vessel-dwt"
                type="number"
                step="any"
                min="0"
                value={formState.deadweightTonnage}
                onChange={(e) => updateField('deadweightTonnage', e.target.value)}
                className={`${inputBaseClass} ${formErrors.deadweightTonnage ? inputErrorClass : ''}`}
              />
            </FormField>

            <FormField
              id="vessel-capacity"
              label="Cargo Capacity"
              required
              error={formErrors.cargoCapacity}
            >
              <div className="flex gap-2">
                <input
                  id="vessel-capacity"
                  type="number"
                  step="any"
                  min="0"
                  value={formState.cargoCapacity}
                  onChange={(e) => updateField('cargoCapacity', e.target.value)}
                  className={`${inputBaseClass} ${formErrors.cargoCapacity ? inputErrorClass : ''}`}
                />
                <select
                  aria-label="Cargo capacity unit"
                  value={formState.cargoCapacityUnit}
                  onChange={(e) =>
                    updateField('cargoCapacityUnit', e.target.value as Vessel['cargoCapacityUnit'])
                  }
                  className="w-24 px-2 py-2 text-sm rounded-md border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)]"
                >
                  <option value="t">t</option>
                  <option value="TEU">TEU</option>
                  <option value="m3">m³</option>
                </select>
              </div>
            </FormField>

            <FormField
              id="vessel-draft"
              label="Maximum Draft"
              unit="m"
              required
              error={formErrors.maxDraft}
            >
              <input
                id="vessel-draft"
                type="number"
                step="0.01"
                min="0"
                value={formState.maxDraft}
                onChange={(e) => updateField('maxDraft', e.target.value)}
                className={`${inputBaseClass} ${formErrors.maxDraft ? inputErrorClass : ''}`}
              />
            </FormField>

            <FormField id="vessel-length" label="Length Overall" unit="m" required error={formErrors.length}>
              <input
                id="vessel-length"
                type="number"
                step="0.1"
                min="0"
                value={formState.length}
                onChange={(e) => updateField('length', e.target.value)}
                className={`${inputBaseClass} ${formErrors.length ? inputErrorClass : ''}`}
              />
            </FormField>

            <FormField id="vessel-breadth" label="Breadth" unit="m" required error={formErrors.breadth}>
              <input
                id="vessel-breadth"
                type="number"
                step="0.1"
                min="0"
                value={formState.breadth}
                onChange={(e) => updateField('breadth', e.target.value)}
                className={`${inputBaseClass} ${formErrors.breadth ? inputErrorClass : ''}`}
              />
            </FormField>

            <FormField
              id="vessel-speed"
              label="Service Speed"
              unit="knots"
              required
              error={formErrors.serviceSpeed}
            >
              <input
                id="vessel-speed"
                type="number"
                step="0.1"
                min="0"
                value={formState.serviceSpeed}
                onChange={(e) => updateField('serviceSpeed', e.target.value)}
                className={`${inputBaseClass} ${formErrors.serviceSpeed ? inputErrorClass : ''}`}
              />
            </FormField>

            <FormField id="vessel-fuel-type" label="Primary Fuel Type" required>
              <select
                id="vessel-fuel-type"
                value={formState.fuelType}
                onChange={(e) => updateField('fuelType', e.target.value as Vessel['fuelType'])}
                className={inputBaseClass}
              >
                <option value="VLSFO">VLSFO</option>
                <option value="MGO">MGO</option>
                <option value="LNG">LNG</option>
                <option value="HFO">HFO</option>
                <option value="Methanol">Methanol</option>
                <option value="Dual-Fuel">Dual-Fuel</option>
              </select>
            </FormField>

            <FormField id="vessel-sfoc" label="Specific Fuel Consumption (SFOC)" unit="g/kWh" required error={formErrors.sfoc}>
              <input
                id="vessel-sfoc"
                type="number"
                step="0.1"
                min="0"
                value={formState.sfoc}
                onChange={(e) => updateField('sfoc', e.target.value)}
                className={`${inputBaseClass} ${formErrors.sfoc ? inputErrorClass : ''}`}
              />
            </FormField>

            <FormField
              id="vessel-base-fuel"
              label="Base Fuel Consumption Rate"
              unit="kg/h"
              required
              error={formErrors.baseFuelRateKgPerHour}
            >
              <input
                id="vessel-base-fuel"
                type="number"
                step="0.1"
                min="0"
                value={formState.baseFuelRateKgPerHour}
                onChange={(e) => updateField('baseFuelRateKgPerHour', e.target.value)}
                className={`${inputBaseClass} ${formErrors.baseFuelRateKgPerHour ? inputErrorClass : ''}`}
              />
            </FormField>

            <FormField
              id="vessel-aux-fuel"
              label="Auxiliary Fuel Rate"
              unit="kg/h"
              required
              error={formErrors.auxFuelRateKgPerHour}
            >
              <input
                id="vessel-aux-fuel"
                type="number"
                step="0.1"
                min="0"
                value={formState.auxFuelRateKgPerHour}
                onChange={(e) => updateField('auxFuelRateKgPerHour', e.target.value)}
                className={`${inputBaseClass} ${formErrors.auxFuelRateKgPerHour ? inputErrorClass : ''}`}
              />
            </FormField>

            <FormField id="vessel-status" label="Operational Status" required>
              <select
                id="vessel-status"
                value={formState.operationalStatus}
                onChange={(e) =>
                  updateField('operationalStatus', e.target.value as Vessel['operationalStatus'])
                }
                className={inputBaseClass}
              >
                <option value="Active">Active</option>
                <option value="Idle">Idle</option>
                <option value="In Port">In Port</option>
                <option value="Maintenance">Maintenance</option>
                <option value="Dry Dock">Dry Dock</option>
              </select>
            </FormField>

            <FormField
              id="vessel-wind-tolerance"
              label="Max Wind Speed Tolerance"
              unit="knots"
              error={formErrors.maxWindSpeedToleranceKnots}
            >
              <input
                id="vessel-wind-tolerance"
                type="number"
                step="0.1"
                min="0"
                value={formState.maxWindSpeedToleranceKnots}
                onChange={(e) => updateField('maxWindSpeedToleranceKnots', e.target.value)}
                placeholder="Optional"
                className={`${inputBaseClass} ${formErrors.maxWindSpeedToleranceKnots ? inputErrorClass : ''}`}
              />
            </FormField>

            <FormField
              id="vessel-wave-tolerance"
              label="Max Wave Height Tolerance"
              unit="m"
              error={formErrors.maxWaveHeightToleranceM}
            >
              <input
                id="vessel-wave-tolerance"
                type="number"
                step="0.1"
                min="0"
                value={formState.maxWaveHeightToleranceM}
                onChange={(e) => updateField('maxWaveHeightToleranceM', e.target.value)}
                placeholder="Optional"
                className={`${inputBaseClass} ${formErrors.maxWaveHeightToleranceM ? inputErrorClass : ''}`}
              />
            </FormField>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(detailVessel)}
        onClose={() => setDetailVessel(null)}
        title={detailVessel ? `${detailVessel.name} (${detailVessel.vesselId})` : 'Vessel Details'}
        size="lg"
        footer={
          <button type="button" onClick={() => setDetailVessel(null)} className={UI_BUTTON_SECONDARY}>
            Close
          </button>
        }
      >
        {detailVessel && (
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            {[
              ['Vessel Type', detailVessel.vesselType],
              ['Operational Status', detailVessel.operationalStatus],
              ['Deadweight Tonnage', `${detailVessel.deadweightTonnage.toLocaleString()} t`],
              ['Cargo Capacity', `${detailVessel.cargoCapacity.toLocaleString()} ${detailVessel.cargoCapacityUnit}`],
              ['Dimensions (L × B)', `${detailVessel.length} m × ${detailVessel.breadth} m`],
              ['Maximum Draft', `${detailVessel.maxDraft} m`],
              ['Service Speed', `${detailVessel.serviceSpeed} knots`],
              ['Fuel Type', detailVessel.fuelType],
              ['SFOC', `${detailVessel.sfoc} g/kWh`],
              ['Base Fuel Rate', `${detailVessel.baseFuelRateKgPerHour} kg/h`],
              ['Auxiliary Fuel Rate', `${detailVessel.auxFuelRateKgPerHour} kg/h`],
              [
                'Weather Tolerance',
                detailVessel.maxWindSpeedToleranceKnots || detailVessel.maxWaveHeightToleranceM
                  ? `Wind ${detailVessel.maxWindSpeedToleranceKnots ?? '—'} kn · Wave ${detailVessel.maxWaveHeightToleranceM ?? '—'} m`
                  : 'Not specified',
              ],
            ].map(([label, val]) => (
              <div key={label} className="border-b border-[var(--border-color)] pb-2">
                <dt className="text-[12px] text-[var(--text-secondary)]">{label}</dt>
                <dd className="text-sm font-medium text-[var(--text-primary)] mt-0.5 tabular-nums">
                  {val}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
        title="Delete Vessel"
        message={
          deleteTarget
            ? `Are you sure you want to remove "${deleteTarget.name}" (${deleteTarget.vesselId}) from the fleet registry? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Vessel"
        busy={deleting}
      />
    </div>
  );
};

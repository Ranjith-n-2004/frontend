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
import { Cargo, CargoPayload } from '../types/fleet';

interface CargoFormState {
  cargoId: string;
  cargoType: string;
  weightTonnes: string;
  volumeM3: string;
  origin: string;
  destination: string;
  requiredDeliveryDate: string;
  specialHandling: string;
  maxAllowableDraftM: string;
  restrictions: string;
}

const EMPTY_FORM: CargoFormState = {
  cargoId: '',
  cargoType: '',
  weightTonnes: '',
  volumeM3: '',
  origin: '',
  destination: '',
  requiredDeliveryDate: '',
  specialHandling: '',
  maxAllowableDraftM: '',
  restrictions: '',
};

export const CargoPage: React.FC = () => {
  const { navigate, navigationIntent, clearNavigationIntent, addToast, preferences } = useApp();
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<ApiResult<Cargo[]> | null>(null);
  const [typeFilter, setTypeFilter] = useState('ALL');

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingCargo, setEditingCargo] = useState<Cargo | null>(null);
  const [formState, setFormState] = useState<CargoFormState>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const [detailCargo, setDetailCargo] = useState<Cargo | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Cargo | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadCargo = useCallback(async () => {
    setLoading(true);
    const res = await fleetApi.listCargo();
    setResult(res);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadCargo();
  }, [loadCargo]);

  useEffect(() => {
    if (navigationIntent?.openCreateModal) {
      setEditingCargo(null);
      setFormState(EMPTY_FORM);
      setFormErrors({});
      setFormModalOpen(true);
      clearNavigationIntent();
    }
  }, [navigationIntent, clearNavigationIntent]);

  const rawCargo = useMemo(
    () => (result?.ok && Array.isArray(result.data) ? result.data : []),
    [result],
  );

  const cargoTypes = useMemo(() => {
    const types = new Set(rawCargo.map((c) => c.cargoType).filter(Boolean));
    return Array.from(types);
  }, [rawCargo]);

  const filteredCargo = useMemo(() => {
    if (typeFilter === 'ALL') return rawCargo;
    return rawCargo.filter((c) => c.cargoType === typeFilter);
  }, [rawCargo, typeFilter]);

  const dataState = resolveDataState(loading, result);

  const openAddModal = () => {
    setEditingCargo(null);
    setFormState(EMPTY_FORM);
    setFormErrors({});
    setFormModalOpen(true);
  };

  const openEditModal = (cargo: Cargo) => {
    setEditingCargo(cargo);
    setFormState({
      cargoId: cargo.cargoId,
      cargoType: cargo.cargoType,
      weightTonnes: String(cargo.weightTonnes),
      volumeM3: cargo.volumeM3 !== null ? String(cargo.volumeM3) : '',
      origin: cargo.origin,
      destination: cargo.destination,
      requiredDeliveryDate: cargo.requiredDeliveryDate,
      specialHandling: cargo.specialHandling,
      maxAllowableDraftM: cargo.maxAllowableDraftM !== null ? String(cargo.maxAllowableDraftM) : '',
      restrictions: cargo.restrictions,
    });
    setFormErrors({});
    setFormModalOpen(true);
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!formState.cargoId.trim()) errors.cargoId = 'Cargo ID is required.';
    if (!formState.cargoType.trim()) errors.cargoType = 'Cargo type is required.';
    const w = Number(formState.weightTonnes);
    if (!formState.weightTonnes.trim() || Number.isNaN(w) || w <= 0) {
      errors.weightTonnes = 'Cargo weight must be greater than 0.';
    }
    if (formState.volumeM3.trim()) {
      const vol = Number(formState.volumeM3);
      if (Number.isNaN(vol) || vol <= 0) errors.volumeM3 = 'Cargo volume must be greater than 0.';
    }
    if (!formState.origin.trim()) errors.origin = 'Origin port or terminal is required.';
    if (!formState.destination.trim()) errors.destination = 'Destination port or terminal is required.';
    if (!formState.requiredDeliveryDate) {
      errors.requiredDeliveryDate = 'Required delivery date is required.';
    }
    if (formState.maxAllowableDraftM.trim()) {
      const d = Number(formState.maxAllowableDraftM);
      if (Number.isNaN(d) || d <= 0) {
        errors.maxAllowableDraftM = 'Maximum allowable draft must be greater than 0.';
      }
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    const payload: CargoPayload = {
      cargoId: formState.cargoId.trim(),
      cargoType: formState.cargoType.trim(),
      weightTonnes: Number(formState.weightTonnes),
      volumeM3: formState.volumeM3.trim() ? Number(formState.volumeM3) : null,
      origin: formState.origin.trim(),
      destination: formState.destination.trim(),
      requiredDeliveryDate: formState.requiredDeliveryDate,
      specialHandling: formState.specialHandling.trim(),
      maxAllowableDraftM: formState.maxAllowableDraftM.trim()
        ? Number(formState.maxAllowableDraftM)
        : null,
      restrictions: formState.restrictions.trim(),
    };

    setSaving(true);
    const res = editingCargo
      ? await fleetApi.updateCargo(editingCargo.id, payload)
      : await fleetApi.createCargo(payload);
    setSaving(false);

    if (!res.ok) {
      addToast({
        type: 'error',
        title: editingCargo ? 'Could not update cargo' : 'Could not add cargo',
        message: res.error || 'Backend service unavailable.',
      });
      return;
    }

    addToast({
      type: 'success',
      title: editingCargo ? 'Cargo updated' : 'Cargo registered',
      message: `${payload.cargoId} saved.`,
    });
    setFormModalOpen(false);
    void loadCargo();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await fleetApi.deleteCargo(deleteTarget.id);
    setDeleting(false);

    if (!res.ok) {
      addToast({
        type: 'error',
        title: 'Could not delete cargo',
        message: res.error || 'Backend service unavailable.',
      });
      return;
    }

    addToast({
      type: 'success',
      title: 'Cargo deleted',
      message: `${deleteTarget.cargoId} removed.`,
    });
    setDeleteTarget(null);
    void loadCargo();
  };

  const columns: DataTableColumn<Cargo>[] = [
    {
      key: 'cargoId',
      label: 'Cargo ID',
      sortable: true,
      sortValue: (c) => c.cargoId,
      render: (c) => <span className="font-medium tabular-nums">{c.cargoId}</span>,
    },
    {
      key: 'cargoType',
      label: 'Type',
      sortable: true,
      sortValue: (c) => c.cargoType,
      render: (c) => c.cargoType,
    },
    {
      key: 'weightTonnes',
      label: 'Weight (t)',
      align: 'right',
      sortable: true,
      sortValue: (c) => c.weightTonnes,
      render: (c) => c.weightTonnes.toLocaleString(),
    },
    {
      key: 'origin',
      label: 'Origin',
      sortable: true,
      sortValue: (c) => c.origin,
      render: (c) => c.origin,
    },
    {
      key: 'destination',
      label: 'Destination',
      sortable: true,
      sortValue: (c) => c.destination,
      render: (c) => c.destination,
    },
    {
      key: 'requiredDeliveryDate',
      label: 'Required Delivery',
      sortable: true,
      sortValue: (c) => c.requiredDeliveryDate,
      render: (c) => <span className="tabular-nums">{c.requiredDeliveryDate}</span>,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (c) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => setDetailCargo(c)}
            aria-label={`View cargo ${c.cargoId}`}
            className="p-1.5 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
          >
            <Eye className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => openEditModal(c)}
            aria-label={`Edit cargo ${c.cargoId}`}
            className="p-1.5 rounded text-[var(--text-secondary)] hover:text-[#176B87] dark:hover:text-[#18A999] hover:bg-[var(--bg-elevated)]"
          >
            <Pencil className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(c)}
            aria-label={`Delete cargo ${c.cargoId}`}
            className="p-1.5 rounded text-[var(--text-secondary)] hover:text-[#DC5252] hover:bg-[var(--bg-elevated)]"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      ),
    },
  ];

  const updateField = <K extends keyof CargoFormState>(key: K, value: CargoFormState[K]) => {
    setFormState((prev) => ({ ...prev, [key]: value }));
    if (formErrors[key]) {
      setFormErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cargo Management"
        description="Manage cargo manifests, tonnage, volume, delivery deadlines, draft constraints, and handling restrictions."
        actions={
          <>
            <button type="button" onClick={() => void loadCargo()} className={UI_BUTTON_OUTLINE}>
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              Refresh
            </button>
            <button type="button" onClick={openAddModal} className={UI_BUTTON_PRIMARY}>
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add Cargo
            </button>
          </>
        }
      />

      <DataTable
        rows={filteredCargo}
        columns={columns}
        getRowKey={(c) => c.id}
        state={dataState}
        pageSizeDefault={preferences.defaultPageSize}
        searchPlaceholder="Search by cargo ID, type, origin, or destination..."
        searchFilter={(c, q) =>
          c.cargoId.toLowerCase().includes(q) ||
          c.cargoType.toLowerCase().includes(q) ||
          c.origin.toLowerCase().includes(q) ||
          c.destination.toLowerCase().includes(q)
        }
        filterBar={
          <select
            aria-label="Filter by cargo type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-2.5 py-1.5 text-[13px] rounded-md border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)]"
          >
            <option value="ALL">All Cargo Types</option>
            {cargoTypes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        }
        emptyTitle="No cargo records available"
        emptyDescription="Register cargo shipments with tonnage, origin, destination, and delivery deadlines."
        emptyActionLabel="Add Cargo"
        onEmptyAction={openAddModal}
        errorMessage={result?.error}
        onRetry={() => void loadCargo()}
        onConfigureBackend={() => navigate('settings')}
        onRowClick={(c) => setDetailCargo(c)}
      />

      <Modal
        open={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        title={editingCargo ? `Edit Cargo: ${editingCargo.cargoId}` : 'Add Cargo Manifest'}
        size="lg"
        footer={
          <>
            <button type="button" onClick={() => setFormModalOpen(false)} className={UI_BUTTON_OUTLINE}>
              Cancel
            </button>
            <button type="submit" form="cargo-form" disabled={saving} className={UI_BUTTON_PRIMARY}>
              {saving ? 'Saving...' : editingCargo ? 'Save Changes' : 'Register Cargo'}
            </button>
          </>
        }
      >
        <form id="cargo-form" onSubmit={handleSave} noValidate className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField id="cargo-id" label="Cargo ID" required error={formErrors.cargoId}>
              <input
                id="cargo-id"
                type="text"
                value={formState.cargoId}
                onChange={(e) => updateField('cargoId', e.target.value)}
                placeholder="Manifest reference ID"
                className={`${inputBaseClass} ${formErrors.cargoId ? inputErrorClass : ''}`}
              />
            </FormField>

            <FormField id="cargo-type" label="Cargo Type" required error={formErrors.cargoType}>
              <input
                id="cargo-type"
                type="text"
                value={formState.cargoType}
                onChange={(e) => updateField('cargoType', e.target.value)}
                placeholder="e.g. Containerized, Dry Bulk, Liquid"
                className={`${inputBaseClass} ${formErrors.cargoType ? inputErrorClass : ''}`}
              />
            </FormField>

            <FormField
              id="cargo-weight"
              label="Cargo Weight"
              unit="tonnes"
              required
              error={formErrors.weightTonnes}
            >
              <input
                id="cargo-weight"
                type="number"
                step="0.01"
                min="0"
                value={formState.weightTonnes}
                onChange={(e) => updateField('weightTonnes', e.target.value)}
                className={`${inputBaseClass} ${formErrors.weightTonnes ? inputErrorClass : ''}`}
              />
            </FormField>

            <FormField
              id="cargo-volume"
              label="Cargo Volume"
              unit="m³"
              error={formErrors.volumeM3}
            >
              <input
                id="cargo-volume"
                type="number"
                step="0.01"
                min="0"
                value={formState.volumeM3}
                onChange={(e) => updateField('volumeM3', e.target.value)}
                placeholder="Optional"
                className={`${inputBaseClass} ${formErrors.volumeM3 ? inputErrorClass : ''}`}
              />
            </FormField>

            <FormField id="cargo-origin" label="Origin" required error={formErrors.origin}>
              <input
                id="cargo-origin"
                type="text"
                value={formState.origin}
                onChange={(e) => updateField('origin', e.target.value)}
                placeholder="Origin port or UN/LOCODE"
                className={`${inputBaseClass} ${formErrors.origin ? inputErrorClass : ''}`}
              />
            </FormField>

            <FormField id="cargo-destination" label="Destination" required error={formErrors.destination}>
              <input
                id="cargo-destination"
                type="text"
                value={formState.destination}
                onChange={(e) => updateField('destination', e.target.value)}
                placeholder="Destination port or UN/LOCODE"
                className={`${inputBaseClass} ${formErrors.destination ? inputErrorClass : ''}`}
              />
            </FormField>

            <FormField
              id="cargo-delivery-date"
              label="Required Delivery Date"
              required
              error={formErrors.requiredDeliveryDate}
            >
              <input
                id="cargo-delivery-date"
                type="date"
                value={formState.requiredDeliveryDate}
                onChange={(e) => updateField('requiredDeliveryDate', e.target.value)}
                className={`${inputBaseClass} ${formErrors.requiredDeliveryDate ? inputErrorClass : ''}`}
              />
            </FormField>

            <FormField
              id="cargo-max-draft"
              label="Maximum Allowable Draft"
              unit="m"
              error={formErrors.maxAllowableDraftM}
            >
              <input
                id="cargo-max-draft"
                type="number"
                step="0.01"
                min="0"
                value={formState.maxAllowableDraftM}
                onChange={(e) => updateField('maxAllowableDraftM', e.target.value)}
                placeholder="Optional"
                className={`${inputBaseClass} ${formErrors.maxAllowableDraftM ? inputErrorClass : ''}`}
              />
            </FormField>

            <FormField id="cargo-handling" label="Special Handling Requirements">
              <input
                id="cargo-handling"
                type="text"
                value={formState.specialHandling}
                onChange={(e) => updateField('specialHandling', e.target.value)}
                placeholder="Temperature control, IMDG class, etc."
                className={inputBaseClass}
              />
            </FormField>

            <FormField id="cargo-restrictions" label="Operational Restrictions">
              <input
                id="cargo-restrictions"
                type="text"
                value={formState.restrictions}
                onChange={(e) => updateField('restrictions', e.target.value)}
                placeholder="Port, beam, or tidal restrictions"
                className={inputBaseClass}
              />
            </FormField>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(detailCargo)}
        onClose={() => setDetailCargo(null)}
        title={detailCargo ? `Cargo Details: ${detailCargo.cargoId}` : 'Cargo Details'}
        size="md"
        footer={
          <button type="button" onClick={() => setDetailCargo(null)} className={UI_BUTTON_SECONDARY}>
            Close
          </button>
        }
      >
        {detailCargo && (
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            {[
              ['Cargo ID', detailCargo.cargoId],
              ['Cargo Type', detailCargo.cargoType],
              ['Weight', `${detailCargo.weightTonnes.toLocaleString()} t`],
              ['Volume', detailCargo.volumeM3 !== null ? `${detailCargo.volumeM3.toLocaleString()} m³` : '—'],
              ['Origin', detailCargo.origin],
              ['Destination', detailCargo.destination],
              ['Required Delivery', detailCargo.requiredDeliveryDate],
              [
                'Max Allowable Draft',
                detailCargo.maxAllowableDraftM !== null ? `${detailCargo.maxAllowableDraftM} m` : '—',
              ],
              ['Special Handling', detailCargo.specialHandling || 'None specified'],
              ['Restrictions', detailCargo.restrictions || 'None specified'],
            ].map(([label, val]) => (
              <div key={label} className="border-b border-[var(--border-color)] pb-2">
                <dt className="text-[12px] text-[var(--text-secondary)]">{label}</dt>
                <dd className="text-sm font-medium text-[var(--text-primary)] mt-0.5">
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
        onConfirm={() => void handleDelete()}
        title="Delete Cargo Record"
        message={
          deleteTarget
            ? `Delete cargo manifest ${deleteTarget.cargoId}? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Cargo"
        busy={deleting}
      />
    </div>
  );
};

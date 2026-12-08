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
import { Cargo, Vessel, Voyage, VoyagePayload, VoyageSegmentInput } from '../types/fleet';

interface VoyageFormState {
  voyageId: string;
  vesselId: string;
  cargoIds: string[];
  originPort: string;
  destinationPort: string;
  departureTime: string;
  requiredDeliveryDate: string;
  status: Voyage['status'];
  segments: VoyageSegmentInput[];
}

const EMPTY_FORM: VoyageFormState = {
  voyageId: '',
  vesselId: '',
  cargoIds: [],
  originPort: '',
  destinationPort: '',
  departureTime: '',
  requiredDeliveryDate: '',
  status: 'Planned',
  segments: [],
};

export const VoyagesPage: React.FC = () => {
  const { navigate, navigationIntent, clearNavigationIntent, addToast, preferences } = useApp();
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<ApiResult<Voyage[]> | null>(null);
  const [vessels, setVessels] = useState<Vessel[]>([]);
  const [cargoList, setCargoList] = useState<Cargo[]>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingVoyage, setEditingVoyage] = useState<Voyage | null>(null);
  const [formState, setFormState] = useState<VoyageFormState>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const [detailVoyage, setDetailVoyage] = useState<Voyage | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Voyage | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    const [voyagesRes, vesselsRes, cargoRes] = await Promise.all([
      fleetApi.listVoyages(),
      fleetApi.listVessels(),
      fleetApi.listCargo(),
    ]);
    setResult(voyagesRes);
    setVessels(vesselsRes.ok && Array.isArray(vesselsRes.data) ? vesselsRes.data : []);
    setCargoList(cargoRes.ok && Array.isArray(cargoRes.data) ? cargoRes.data : []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (navigationIntent?.openCreateModal) {
      setEditingVoyage(null);
      setFormState(EMPTY_FORM);
      setFormErrors({});
      setFormModalOpen(true);
      clearNavigationIntent();
    }
  }, [navigationIntent, clearNavigationIntent]);

  const filteredVoyages = useMemo(() => {
    const raw = result?.ok && Array.isArray(result.data) ? result.data : [];
    if (statusFilter === 'ALL') return raw;
    return raw.filter((v) => v.status === statusFilter);
  }, [result, statusFilter]);

  const dataState = resolveDataState(loading, result);

  const openCreateModal = () => {
    setEditingVoyage(null);
    setFormState(EMPTY_FORM);
    setFormErrors({});
    setFormModalOpen(true);
  };

  const openEditModal = (voyage: Voyage) => {
    setEditingVoyage(voyage);
    setFormState({
      voyageId: voyage.voyageId,
      vesselId: voyage.vesselId || '',
      cargoIds: voyage.cargoIds,
      originPort: voyage.originPort,
      destinationPort: voyage.destinationPort,
      departureTime: voyage.departureTime,
      requiredDeliveryDate: voyage.requiredDeliveryDate,
      status: voyage.status,
      segments: voyage.segments,
    });
    setFormErrors({});
    setFormModalOpen(true);
  };

  const addSegmentRow = () => {
    setFormState((prev) => ({
      ...prev,
      segments: [
        ...prev.segments,
        {
          segmentOrder: prev.segments.length + 1,
          originWaypoint: '',
          destinationWaypoint: '',
          distanceNm: 0,
          plannedSpeedKnots: 0,
        },
      ],
    }));
  };

  const removeSegmentRow = (index: number) => {
    setFormState((prev) => ({
      ...prev,
      segments: prev.segments
        .filter((_, idx) => idx !== index)
        .map((seg, idx) => ({ ...seg, segmentOrder: idx + 1 })),
    }));
  };

  const validate = (): boolean => {
    const errors: Record<string, string> = {};
    if (!formState.voyageId.trim()) errors.voyageId = 'Voyage ID is required.';
    if (!formState.originPort.trim()) errors.originPort = 'Origin port is required.';
    if (!formState.destinationPort.trim()) errors.destinationPort = 'Destination port is required.';
    if (!formState.departureTime) errors.departureTime = 'Departure date and time is required.';
    if (!formState.requiredDeliveryDate) {
      errors.requiredDeliveryDate = 'Required delivery date is required.';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const payload: VoyagePayload = {
      voyageId: formState.voyageId.trim(),
      vesselId: formState.vesselId || null,
      cargoIds: formState.cargoIds,
      originPort: formState.originPort.trim(),
      destinationPort: formState.destinationPort.trim(),
      departureTime: formState.departureTime,
      requiredDeliveryDate: formState.requiredDeliveryDate,
      status: formState.status,
      segments: formState.segments,
    };

    setSaving(true);
    const res = editingVoyage
      ? await fleetApi.updateVoyage(editingVoyage.id, payload)
      : await fleetApi.createVoyage(payload);
    setSaving(false);

    if (!res.ok) {
      addToast({
        type: 'error',
        title: editingVoyage ? 'Could not update voyage' : 'Could not create voyage',
        message: res.error || 'Backend service unavailable.',
      });
      return;
    }

    addToast({
      type: 'success',
      title: editingVoyage ? 'Voyage updated' : 'Voyage created',
      message: `${payload.voyageId} saved.`,
    });
    setFormModalOpen(false);
    void loadAll();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await fleetApi.deleteVoyage(deleteTarget.id);
    setDeleting(false);

    if (!res.ok) {
      addToast({
        type: 'error',
        title: 'Could not delete voyage',
        message: res.error || 'Backend service unavailable.',
      });
      return;
    }

    addToast({
      type: 'success',
      title: 'Voyage deleted',
      message: `${deleteTarget.voyageId} removed.`,
    });
    setDeleteTarget(null);
    void loadAll();
  };

  const columns: DataTableColumn<Voyage>[] = [
    {
      key: 'voyageId',
      label: 'Voyage ID',
      sortable: true,
      sortValue: (v) => v.voyageId,
      render: (v) => <span className="font-medium tabular-nums">{v.voyageId}</span>,
    },
    {
      key: 'vesselName',
      label: 'Assigned Vessel',
      sortable: true,
      sortValue: (v) => v.vesselName || '',
      render: (v) => v.vesselName || 'Unassigned',
    },
    {
      key: 'route',
      label: 'Origin → Destination',
      render: (v) => `${v.originPort} → ${v.destinationPort}`,
    },
    {
      key: 'departureTime',
      label: 'Departure',
      sortable: true,
      sortValue: (v) => v.departureTime,
      render: (v) => <span className="tabular-nums">{v.departureTime}</span>,
    },
    {
      key: 'requiredDeliveryDate',
      label: 'Delivery Target',
      sortable: true,
      sortValue: (v) => v.requiredDeliveryDate,
      render: (v) => <span className="tabular-nums">{v.requiredDeliveryDate}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      sortValue: (v) => v.status,
      render: (v) => v.status,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (v) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => setDetailVoyage(v)}
            aria-label={`View voyage ${v.voyageId}`}
            className="p-1.5 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
          >
            <Eye className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => openEditModal(v)}
            aria-label={`Edit voyage ${v.voyageId}`}
            className="p-1.5 rounded text-[var(--text-secondary)] hover:text-[#176B87] dark:hover:text-[#18A999] hover:bg-[var(--bg-elevated)]"
          >
            <Pencil className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(v)}
            aria-label={`Delete voyage ${v.voyageId}`}
            className="p-1.5 rounded text-[var(--text-secondary)] hover:text-[#DC5252] hover:bg-[var(--bg-elevated)]"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      ),
    },
  ];

  const toggleCargoSelection = (cargoId: string) => {
    setFormState((prev) => ({
      ...prev,
      cargoIds: prev.cargoIds.includes(cargoId)
        ? prev.cargoIds.filter((id) => id !== cargoId)
        : [...prev.cargoIds, cargoId],
    }));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Voyage Management"
        description="Coordinate vessel assignments, cargo allocations, departure schedules, delivery targets, and voyage segments."
        actions={
          <>
            <button type="button" onClick={() => void loadAll()} className={UI_BUTTON_OUTLINE}>
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              Refresh
            </button>
            <button type="button" onClick={openCreateModal} className={UI_BUTTON_PRIMARY}>
              <Plus className="w-4 h-4" aria-hidden="true" />
              Create Voyage
            </button>
          </>
        }
      />

      <DataTable
        rows={filteredVoyages}
        columns={columns}
        getRowKey={(v) => v.id}
        state={dataState}
        pageSizeDefault={preferences.defaultPageSize}
        searchPlaceholder="Search by voyage ID, vessel, or port..."
        searchFilter={(v, q) =>
          v.voyageId.toLowerCase().includes(q) ||
          (v.vesselName || '').toLowerCase().includes(q) ||
          v.originPort.toLowerCase().includes(q) ||
          v.destinationPort.toLowerCase().includes(q)
        }
        filterBar={
          <select
            aria-label="Filter by voyage status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 text-[13px] rounded-md border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)]"
          >
            <option value="ALL">All Statuses</option>
            <option value="Planned">Planned</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
            <option value="Delayed">Delayed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        }
        emptyTitle="No voyages created yet"
        emptyDescription="Create a voyage to assign a vessel, bind cargo manifests, and configure route segments."
        emptyActionLabel="Create Voyage"
        onEmptyAction={openCreateModal}
        errorMessage={result?.error}
        onRetry={() => void loadAll()}
        onConfigureBackend={() => navigate('settings')}
        onRowClick={(v) => setDetailVoyage(v)}
      />

      <Modal
        open={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        title={editingVoyage ? `Edit Voyage: ${editingVoyage.voyageId}` : 'Create Voyage'}
        size="xl"
        footer={
          <>
            <button type="button" onClick={() => setFormModalOpen(false)} className={UI_BUTTON_OUTLINE}>
              Cancel
            </button>
            <button type="submit" form="voyage-form" disabled={saving} className={UI_BUTTON_PRIMARY}>
              {saving ? 'Saving...' : editingVoyage ? 'Save Changes' : 'Create Voyage'}
            </button>
          </>
        }
      >
        <form id="voyage-form" onSubmit={handleSave} noValidate className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <FormField id="voyage-id" label="Voyage ID" required error={formErrors.voyageId}>
              <input
                id="voyage-id"
                type="text"
                value={formState.voyageId}
                onChange={(e) => setFormState((p) => ({ ...p, voyageId: e.target.value }))}
                placeholder="Voyage identifier"
                className={`${inputBaseClass} ${formErrors.voyageId ? inputErrorClass : ''}`}
              />
            </FormField>

            <FormField id="voyage-vessel" label="Assigned Vessel">
              <select
                id="voyage-vessel"
                value={formState.vesselId}
                onChange={(e) => setFormState((p) => ({ ...p, vesselId: e.target.value }))}
                className={inputBaseClass}
              >
                <option value="">
                  {vessels.length === 0 ? 'No vessels loaded from backend' : 'Unassigned'}
                </option>
                {vessels.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.vesselId})
                  </option>
                ))}
              </select>
            </FormField>

            <FormField id="voyage-status" label="Voyage Status" required>
              <select
                id="voyage-status"
                value={formState.status}
                onChange={(e) =>
                  setFormState((p) => ({ ...p, status: e.target.value as Voyage['status'] }))
                }
                className={inputBaseClass}
              >
                <option value="Planned">Planned</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
                <option value="Delayed">Delayed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </FormField>

            <FormField id="voyage-origin" label="Origin Port" required error={formErrors.originPort}>
              <input
                id="voyage-origin"
                type="text"
                value={formState.originPort}
                onChange={(e) => setFormState((p) => ({ ...p, originPort: e.target.value }))}
                placeholder="Departure port"
                className={`${inputBaseClass} ${formErrors.originPort ? inputErrorClass : ''}`}
              />
            </FormField>

            <FormField
              id="voyage-destination"
              label="Destination Port"
              required
              error={formErrors.destinationPort}
            >
              <input
                id="voyage-destination"
                type="text"
                value={formState.destinationPort}
                onChange={(e) => setFormState((p) => ({ ...p, destinationPort: e.target.value }))}
                placeholder="Arrival port"
                className={`${inputBaseClass} ${formErrors.destinationPort ? inputErrorClass : ''}`}
              />
            </FormField>

            <FormField
              id="voyage-departure"
              label="Departure Date & Time"
              required
              error={formErrors.departureTime}
            >
              <input
                id="voyage-departure"
                type="datetime-local"
                value={formState.departureTime}
                onChange={(e) => setFormState((p) => ({ ...p, departureTime: e.target.value }))}
                className={`${inputBaseClass} ${formErrors.departureTime ? inputErrorClass : ''}`}
              />
            </FormField>

            <FormField
              id="voyage-delivery"
              label="Required Delivery Date"
              required
              error={formErrors.requiredDeliveryDate}
            >
              <input
                id="voyage-delivery"
                type="date"
                value={formState.requiredDeliveryDate}
                onChange={(e) =>
                  setFormState((p) => ({ ...p, requiredDeliveryDate: e.target.value }))
                }
                className={`${inputBaseClass} ${formErrors.requiredDeliveryDate ? inputErrorClass : ''}`}
              />
            </FormField>
          </div>

          <div className="border-t border-[var(--border-color)] pt-4">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-2">
              Cargo Assignment
            </h3>
            {cargoList.length === 0 ? (
              <p className="text-[13px] text-[var(--text-secondary)]">
                No cargo records available from the backend. Register cargo manifests first to assign them here.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto p-2 border border-[var(--border-color)] rounded-md">
                {cargoList.map((c) => (
                  <label
                    key={c.id}
                    className="flex items-center gap-2 text-[13px] text-[var(--text-primary)] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={formState.cargoIds.includes(c.id)}
                      onChange={() => toggleCargoSelection(c.id)}
                      className="w-4 h-4 rounded border-[var(--border-color)] accent-[#27AE60]"
                    />
                    <span>
                      {c.cargoId} — {c.cargoType} ({c.weightTonnes} t)
                    </span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-[var(--border-color)] pt-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Voyage Segments
              </h3>
              <button
                type="button"
                onClick={addSegmentRow}
                className="text-[13px] font-semibold text-[#176B87] dark:text-[#18A999] hover:underline"
              >
                + Add Segment
              </button>
            </div>
            {formState.segments.length === 0 ? (
              <p className="text-[13px] text-[var(--text-secondary)]">
                No segments defined yet. Add route segments if splitting the voyage into waypoints.
              </p>
            ) : (
              <div className="space-y-2">
                {formState.segments.map((seg, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 sm:grid-cols-5 gap-2 items-center p-2 border border-[var(--border-color)] rounded-md"
                  >
                    <input
                      type="text"
                      placeholder="From waypoint"
                      aria-label={`Segment ${idx + 1} origin waypoint`}
                      value={seg.originWaypoint}
                      onChange={(e) => {
                        const next = [...formState.segments];
                        next[idx] = { ...seg, originWaypoint: e.target.value };
                        setFormState((p) => ({ ...p, segments: next }));
                      }}
                      className={inputBaseClass}
                    />
                    <input
                      type="text"
                      placeholder="To waypoint"
                      aria-label={`Segment ${idx + 1} destination waypoint`}
                      value={seg.destinationWaypoint}
                      onChange={(e) => {
                        const next = [...formState.segments];
                        next[idx] = { ...seg, destinationWaypoint: e.target.value };
                        setFormState((p) => ({ ...p, segments: next }));
                      }}
                      className={inputBaseClass}
                    />
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      placeholder="Distance (nm)"
                      aria-label={`Segment ${idx + 1} distance in nautical miles`}
                      value={seg.distanceNm || ''}
                      onChange={(e) => {
                        const next = [...formState.segments];
                        next[idx] = { ...seg, distanceNm: Number(e.target.value) };
                        setFormState((p) => ({ ...p, segments: next }));
                      }}
                      className={inputBaseClass}
                    />
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      placeholder="Speed (kn)"
                      aria-label={`Segment ${idx + 1} speed in knots`}
                      value={seg.plannedSpeedKnots || ''}
                      onChange={(e) => {
                        const next = [...formState.segments];
                        next[idx] = { ...seg, plannedSpeedKnots: Number(e.target.value) };
                        setFormState((p) => ({ ...p, segments: next }));
                      }}
                      className={inputBaseClass}
                    />
                    <button
                      type="button"
                      onClick={() => removeSegmentRow(idx)}
                      className="text-[13px] font-semibold text-[#DC5252] hover:underline text-left sm:text-center"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(detailVoyage)}
        onClose={() => setDetailVoyage(null)}
        title={detailVoyage ? `Voyage Details: ${detailVoyage.voyageId}` : 'Voyage Details'}
        size="lg"
        footer={
          <button type="button" onClick={() => setDetailVoyage(null)} className={UI_BUTTON_SECONDARY}>
            Close
          </button>
        }
      >
        {detailVoyage && (
          <div className="space-y-4">
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              {[
                ['Voyage ID', detailVoyage.voyageId],
                ['Status', detailVoyage.status],
                ['Assigned Vessel', detailVoyage.vesselName || 'Unassigned'],
                ['Cargo Assigned', `${detailVoyage.cargoIds.length} manifest(s)`],
                ['Origin Port', detailVoyage.originPort],
                ['Destination Port', detailVoyage.destinationPort],
                ['Departure', detailVoyage.departureTime],
                ['Required Delivery', detailVoyage.requiredDeliveryDate],
              ].map(([label, val]) => (
                <div key={label} className="border-b border-[var(--border-color)] pb-2">
                  <dt className="text-[12px] text-[var(--text-secondary)]">{label}</dt>
                  <dd className="text-sm font-medium text-[var(--text-primary)] mt-0.5">
                    {val}
                  </dd>
                </div>
              ))}
            </dl>
            <div>
              <h4 className="text-sm font-semibold text-[var(--text-primary)] mb-2">
                Segments ({detailVoyage.segments.length})
              </h4>
              {detailVoyage.segments.length === 0 ? (
                <p className="text-[13px] text-[var(--text-secondary)]">No segments recorded.</p>
              ) : (
                <ul className="space-y-1 text-[13px] text-[var(--text-primary)] tabular-nums">
                  {detailVoyage.segments.map((seg) => (
                    <li key={seg.segmentOrder}>
                      {seg.segmentOrder}. {seg.originWaypoint} → {seg.destinationWaypoint} ({seg.distanceNm} nm @ {seg.plannedSpeedKnots} kn)
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
        title="Delete Voyage"
        message={
          deleteTarget
            ? `Delete voyage ${deleteTarget.voyageId}? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Voyage"
        busy={deleting}
      />
    </div>
  );
};

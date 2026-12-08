import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { UI_BUTTON_OUTLINE, UI_BUTTON_PRIMARY } from '../../theme/tokens';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = true,
  busy = false,
}) => {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="md"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className={UI_BUTTON_OUTLINE}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={
              destructive
                ? 'inline-flex items-center justify-center px-4 py-2 text-sm font-semibold rounded-md bg-[#DC5252] hover:bg-[#c34141] text-white transition-colors whitespace-nowrap shrink-0 disabled:opacity-60'
                : UI_BUTTON_PRIMARY
            }
          >
            {busy ? 'Processing...' : confirmLabel}
          </button>
        </>
      }
    >
      <div className="flex items-start gap-3">
        <div
          className={`w-9 h-9 rounded-md flex items-center justify-center shrink-0 ${
            destructive
              ? 'bg-[var(--bg-error)] text-[#DC5252]'
              : 'bg-[var(--bg-warning)] text-[#D99024]'
          }`}
        >
          <AlertTriangle className="w-5 h-5" aria-hidden="true" />
        </div>
        <p className="text-sm text-[var(--text-primary)] leading-relaxed pt-0.5">{message}</p>
      </div>
    </Modal>
  );
};

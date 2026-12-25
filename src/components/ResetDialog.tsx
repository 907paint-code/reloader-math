interface ResetDialogProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ResetDialog({ open, onCancel, onConfirm }: ResetDialogProps) {
  if (!open) return null;

  return (
    <div className="dialog-backdrop" role="presentation" onClick={onCancel}>
      <div
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="reset-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="reset-title">Reset the bench?</h2>
        <p>
          This wipes cash, dies, presses, supplies, loaded ammo, and the bench log.
          Auto-save will start over from $150.00.
        </p>
        <div className="dialog-actions">
          <button type="button" className="btn" onClick={onCancel}>
            Keep Progress
          </button>
          <button type="button" className="btn btn-danger" onClick={onConfirm}>
            Reset Bench
          </button>
        </div>
      </div>
    </div>
  );
}

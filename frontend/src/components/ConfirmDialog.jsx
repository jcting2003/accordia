import { useEffect, useId, useRef } from "react";

export default function ConfirmDialog({ title, message, confirmLabel, onCancel, onConfirm }) {
  const dialogRef = useRef(null);
  const labelId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();

    return () => dialog.close();
  }, []);

  function close(action) {
    dialogRef.current.close();
    action();
  }

  return (
    <dialog
      ref={dialogRef}
      className="confirm-dialog"
      aria-labelledby={labelId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault();
        close(onCancel);
      }}
    >
      <h2 id={labelId}>{title}</h2>
      <p id={descriptionId}>{message}</p>
      <div className="confirm-actions">
        <button type="button" className="secondary-button compact-button" onClick={() => close(onCancel)}>
          Cancel
        </button>
        <button type="button" className="confirm-danger compact-button" onClick={() => close(onConfirm)}>
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}

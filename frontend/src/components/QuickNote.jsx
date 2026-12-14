import { useEffect, useId, useRef, useState } from "react";
import { requestNotes } from "../api/notes";
import { NOTE_LENGTH_LIMIT } from "./noteFormatting";

export default function QuickNote({ onSaved }) {
  const dialog = useRef(null);
  const field = useRef(null);
  const id = useId();
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(false), 4500);
    return () => clearTimeout(timer);
  }, [saved]);

  function openNote() {
    setError("");
    setSaved(false);
    dialog.current.showModal();
    field.current.focus();
  }

  async function saveNote(event) {
    event.preventDefault();
    const body = draft.trim();
    if (!body || saving) return;

    const firstLine = body.split(/\r?\n/, 1)[0].trim();
    const title = firstLine.length > 120 ? firstLine.slice(0, 119).trimEnd() + "…" : firstLine;
    setSaving(true);
    setError("");

    try {
      await requestNotes("", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, body, folder: "Quick notes", tags: ["quicknote"] }),
      });
    } catch (saveError) {
      setError(saveError.message);
      return;
    } finally {
      setSaving(false);
    }

    setDraft("");
    dialog.current.close();
    setSaved(true);
    onSaved();
  }

  return (
    <>
      <div className="quick-note-dock">
        <div role="status">{saved && <p className="quick-note-saved">Saved to Quick notes.</p>}</div>
        <button type="button" className="quick-note-trigger" aria-haspopup="dialog" onClick={openNote}>
          <span aria-hidden="true">+</span> Quick note
        </button>
      </div>

      <dialog
        ref={dialog}
        className="confirm-dialog quick-note-dialog"
        aria-labelledby={id + "-title"}
        onCancel={(event) => {
          if (saving) event.preventDefault();
        }}
      >
        <h2 id={id + "-title"}>Quick note</h2>
        <p>Saved in Notebook under Quick notes.</p>

        <form className="quick-note-form" onSubmit={saveNote}>
          <label className="sr-only" htmlFor={id + "-text"}>Note text</label>
          <textarea
            ref={field}
            id={id + "-text"}
            rows={6}
            maxLength={NOTE_LENGTH_LIMIT}
            placeholder="Write a quick note…"
            value={draft}
            disabled={saving}
            onChange={(event) => setDraft(event.target.value)}
            required
          />
          {error && <p role="alert" className="error">{error}</p>}
          <div className="confirm-actions">
            <button
              className="secondary-button compact-button"
              type="button"
              disabled={saving}
              onClick={() => dialog.current.close()}
            >
              Cancel
            </button>
            <button className="compact-button" type="submit" disabled={saving || !draft.trim()}>
              {saving ? "Saving…" : "Save note"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}

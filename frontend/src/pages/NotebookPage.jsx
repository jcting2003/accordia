import { useEffect, useState } from "react";
import NoteBodyEditor from "../components/NoteBodyEditor";
import ConfirmDialog from "../components/ConfirmDialog";
import NoteOrganization from "../components/NoteOrganization";
import { parseNote } from "../components/noteFormatting";

const NOTES_URL = "http://localhost:5000/api/notes";
const blankNote = { title: "", body: "", folder: "", tags: [] };

function noteDraft(note) {
  return { title: note.title, body: note.body, folder: note.folder ?? "", tags: note.tags ?? [] };
}

function formatDate(date) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(date));
}

async function requestNotes(path = "", options = {}) {
  const response = await fetch(NOTES_URL + path, {
    ...options,
    credentials: "include",
  });

  if (response.status === 204) return null;

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || "Unable to complete the notebook request.");
  }
  return data;
}

export default function NotebookPage() {
  const [notes, setNotes] = useState([]);
  const [confirmation, setConfirmation] = useState(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [folderFilter, setFolderFilter] = useState(null);
  const [tagFilter, setTagFilter] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [draft, setDraft] = useState(blankNote);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);

  const savedNote = notes.find((note) => note._id === selectedId) ?? blankNote;
  const savedDraft = noteDraft(savedNote);
  const dirty = draft.title !== savedDraft.title ||
    draft.body !== savedDraft.body ||
    draft.folder !== savedDraft.folder ||
    draft.tags.length !== savedDraft.tags.length ||
    draft.tags.some((tag, index) => tag !== savedDraft.tags[index]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadNotes() {
      try {
        const { notes } = await requestNotes("", { signal: controller.signal });
        if (!controller.signal.aborted) setNotes(notes);
      } catch (loadError) {
        if (!controller.signal.aborted) setError(loadError.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadNotes();
    return () => controller.abort();
  }, [loadAttempt]);

  function discardDraft(action) {
    if (!dirty) {
      action();
      return;
    }

    setConfirmation({
      title: "Discard unsaved changes?",
      message: "Changes made since the last save will be lost.",
      confirmLabel: "Discard changes",
      action,
    });
  }

  function openNote(note) {
    if (editorOpen && (note?._id ?? null) === selectedId) return;

    discardDraft(() => {
      setEditorOpen(true);
      setSelectedId(note?._id ?? null);
      setDraft(note ? noteDraft(note) : { ...blankNote, folder: folders.get(folderFilter)?.label ?? "" });
      setError("");
      setNotice("");
    });
  }

  function closeEditor() {
    discardDraft(() => {
      setEditorOpen(false);
      setSelectedId(null);
      setDraft(blankNote);
      setError("");
      setNotice("");
    });
  }

  function exportNote() {
    const title = draft.title.trim() || "Untitled note";
    const filename = title.replace(/[<>:"/\\|?*]/g, "-");
    const blob = new Blob([title, "\n\n", draft.body], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename + ".md";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function saveNote(event) {
    event.preventDefault();
    const title = draft.title.trim();
    setError("");
    setNotice("");

    if (!title) {
      setError("Enter a title for your note.");
      return;
    }

    setBusy(true);
    try {
      const { note } = await requestNotes(selectedId ? "/" + selectedId : "", {
        method: selectedId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          body: draft.body,
          folder: draft.folder,
          tags: draft.tags,
        }),
      });

      setNotes((current) => [note, ...current.filter((item) => item._id !== note._id)]);
      setSelectedId(note._id);
      setDraft(noteDraft(note));

    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setBusy(false);
    }
  }

  async function deleteNote() {
    setBusy(true);
    setError("");
    setNotice("");

    try {
      await requestNotes("/" + selectedId, { method: "DELETE" });
      setNotes((current) => current.filter((item) => item._id !== selectedId));
      setSelectedId(null);
      setDraft(blankNote);
      setEditorOpen(false);
      setNotice("Note deleted.");
    } catch (deleteError) {
      setError(deleteError.message);
    } finally {
      setBusy(false);
    }
  }

  const folders = new Map();
  const tags = new Set();
  let unfiled = 0;

  for (const note of notes) {
    if (note.folder) {
      const key = note.folder.toLowerCase();
      const folder = folders.get(key);
      folders.set(key, { label: folder?.label ?? note.folder, count: (folder?.count ?? 0) + 1 });
    } else {
      unfiled++;
    }
    for (const tag of note.tags ?? []) tags.add(tag);
  }

  const folderOptions = [...folders.values()].sort((a, b) => a.label.localeCompare(b.label));
  const tagOptions = [...tags].sort((a, b) => a.localeCompare(b));
  const query = search.trim().toLowerCase().replace(/^#/, "");
  const visibleNotes = notes.filter((note) => {
    const folder = (note.folder ?? "").toLowerCase();
    const noteTags = note.tags ?? [];
    const searchable = [note.title.toLowerCase(), note.body.toLowerCase(), folder, ...noteTags];

    return (folderFilter === null || folder === folderFilter) &&
      (!tagFilter || noteTags.includes(tagFilter)) &&
      searchable.some((value) => value.includes(query));
  });
  const filtering = folderFilter !== null || Boolean(tagFilter);
  const latestNote = notes[0];
  const wordCount = parseNote(draft.body).map((line) => line.text).join(" ").trim().split(/\s+/).filter(Boolean).length;

  return (
    <main className={"workspace-main notebook-page" + (editorOpen ? "" : " is-shelf")}>
      {editorOpen ? (
        <>
          <header className="notebook-topbar">
            <button type="button" className="secondary-button compact-button" onClick={closeEditor} disabled={busy}>
              ← All notes
            </button>
            <span className="writing-status" role="status">
              {busy ? "Working…" : dirty ? "Unsaved changes" : selectedId ? "Saved" : "New note"}
            </span>
          </header>

          {error && <p className="error" role="alert">{error}</p>}

          <div className="notebook-writing">
            <form className="note-editor" onSubmit={saveNote}>
              <fieldset disabled={busy}>
                <legend className="sr-only">{selectedId ? "Edit note" : "New note"}</legend>
                <label className="sr-only" htmlFor="note-title">Title</label>
                <input
                  className="writing-title"
                  id="note-title"
                  placeholder="Untitled note"
                  required
                  maxLength={120}
                  value={draft.title}
                  onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                />

                <NoteBodyEditor
                  value={draft.body}
                  onChange={(body) => setDraft((current) => ({ ...current, body }))}
                />

                <div className="task-actions">
                  <button type="submit" disabled={!dirty}>Save note</button>
                  {selectedId && (
                    <button type="button" className="danger-button" onClick={() => setConfirmation({
                      title: "Delete note?",
                      message: '“' + savedNote.title + '” will be permanently deleted.',
                      confirmLabel: "Delete note",
                      action: deleteNote,
                    })}>
                      Delete note
                    </button>
                  )}
                </div>
              </fieldset>
            </form>

            <aside className="note-details" aria-label="Note details">
              <h2>Note details</h2>
              <dl>
                <div><dt>Words</dt><dd>{wordCount}</dd></div>
                <div><dt>Last saved</dt><dd>{selectedId ? formatDate(savedNote.updatedAt) : "New note"}</dd></div>
              </dl>
              <NoteOrganization
                folder={draft.folder}
                tags={draft.tags}
                folders={folderOptions}
                availableTags={tagOptions}
                busy={busy}
                onChange={(fields) => setDraft((current) => ({ ...current, ...fields }))}
              />
              <button
                type="button"
                className="secondary-button"
                onClick={exportNote}
                disabled={busy || (!draft.title.trim() && !draft.body.trim())}
              >
                Export Markdown
              </button>
            </aside>
          </div>
        </>
      ) : (
        <>
          <header className="notebook-shelf-header">
            <h1>Notebook</h1>
            <button
              type="button"
              className="compact-button"
              onClick={() => openNote(null)}
              disabled={loading}
            >
              + New note
            </button>
          </header>

          {error && <p className="error" role="alert">{error}</p>}
          {notice && <p className="notice" role="status">{notice}</p>}

          {latestNote && !query && !filtering && (
            <section className="recent-note" aria-labelledby="recent-note-title">
              <div>
                <p>Last edited <time dateTime={latestNote.updatedAt}>{formatDate(latestNote.updatedAt)}</time></p>
                <h2 id="recent-note-title">{latestNote.title}</h2>
              </div>
              <span className="recent-note-art" aria-hidden="true" />
              <button type="button" className="secondary-button compact-button" onClick={() => openNote(latestNote)}>
                Continue writing →
              </button>
            </section>
          )}

          <div className="notebook-search">
            <label className="sr-only" htmlFor="note-search">Search notes</label>
            <input
              id="note-search"
              type="search"
              placeholder="Search notes or #tags…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="notebook-shelf-layout">
            <h2 className="folders-heading">Folders</h2>
            <aside className="note-filters" aria-label="Organize notes">
              <div className="note-folder-list" role="group" aria-label="Filter by folder">
                <button type="button" aria-pressed={folderFilter === null} onClick={() => setFolderFilter(null)}>
                  All folders <span>{notes.length}</span>
                </button>
                {folderOptions.map(({ label, count }) => (
                  <button
                    type="button"
                    key={label.toLowerCase()}
                    aria-pressed={folderFilter === label.toLowerCase()}
                    onClick={() => setFolderFilter(label.toLowerCase())}
                  >
                    {label} <span>{count}</span>
                  </button>
                ))}
                {(unfiled > 0 || folderFilter === "") && (
                  <button type="button" aria-pressed={folderFilter === ""} onClick={() => setFolderFilter("")}>
                    Unfiled <span>{unfiled}</span>
                  </button>
                )}
                {folderOptions.length === 0 && <small>Assign a folder from a note’s details.</small>}
              </div>

              <h2>Tags</h2>
              <div className="note-tags" role="group" aria-label="Filter by tag">
                {tagOptions.map((tag) => (
                  <button
                    type="button"
                    className="note-tag"
                    key={tag}
                    aria-pressed={tagFilter === tag}
                    onClick={() => setTagFilter(tagFilter === tag ? "" : tag)}
                  >
                    #{tag}
                  </button>
                ))}
                {tagOptions.length === 0 && <small>No tags yet.</small>}
              </div>

              {filtering && (
                <button type="button" className="secondary-button" onClick={() => {
                  setFolderFilter(null);
                  setTagFilter("");
                }}>
                  Clear filters
                </button>
              )}
            </aside>

            <h2 id="notes-heading" className="notes-heading">
              {folderFilter === "" ? "Unfiled notes" : folders.get(folderFilter)?.label ?? "All notes"}
              <span>{visibleNotes.length} {visibleNotes.length === 1 ? "note" : "notes"}</span>
            </h2>

            <section className="note-results" aria-labelledby="notes-heading">

              {loading ? (
                <p role="status">Loading notes…</p>
              ) : error && notes.length === 0 ? (
                <button type="button" className="secondary-button compact-button" onClick={() => {
                  setLoading(true);
                  setError("");
                  setLoadAttempt((attempt) => attempt + 1);
                }}>
                  Reload notes
                </button>
              ) : visibleNotes.length === 0 ? (
                <p className="notebook-empty">{(query || filtering) ? "No matching notes." : "No saved notes yet."}</p>
              ) : (
                <ul className="note-shelf">
                  {visibleNotes.map((note) => (
                    <li key={note._id}>
                      <button type="button" className="note-card" onClick={() => openNote(note)}>
                        <strong className="note-card-title">{note.title}</strong>
                        <span className="note-preview">{parseNote(note.body).map((line) => line.text).join(" ").trim() || "Empty note"}</span>
                        {(note.folder || note.tags?.length > 0) && (
                          <span className="note-card-meta">
                            {note.folder && <span className="note-folder-label">{note.folder}</span>}
                            {note.tags?.map((tag) => <span key={tag} className="note-tag">#{tag}</span>)}
                          </span>
                        )}
                        <span className="note-card-footer">
                          <time dateTime={note.updatedAt}>{formatDate(note.updatedAt)}</time>
                          <span aria-hidden="true">Open →</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
      {confirmation && (
        <ConfirmDialog
          title={confirmation.title}
          message={confirmation.message}
          confirmLabel={confirmation.confirmLabel}
          onCancel={() => setConfirmation(null)}
          onConfirm={() => {
            setConfirmation(null);
            confirmation.action();
          }}
        />
      )}
    </main>
  );
}

import { useState } from "react";

const TAG_LIMIT = 12;
const CREATE = "create";

export default function NoteOrganization({ folder, tags, folders, availableTags, busy, onChange }) {
  const [creating, setCreating] = useState(null);
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  const folderNames = folders.map(({ label }) => label);
  if (folder && !folderNames.some((name) => name.toLowerCase() === folder.toLowerCase())) {
    folderNames.push(folder);
  }

  function startCreating(type) {
    setCreating(type);
    setName("");
    setError("");
  }

  function addTag(tag) {
    if (tags.length < TAG_LIMIT && !tags.includes(tag)) {
      onChange({ tags: [...tags, tag] });
    }
  }

  function createOption(event) {
    event.preventDefault();
    const value = name.trim();
    const tag = value.replace(/^#+\s*/, "").toLowerCase();

    if (!value || (creating === "tag" && !tag)) {
      setError("Enter a " + creating + " name.");
      return;
    }

    if (creating === "tag") {
      addTag(tag);
    } else {
      const existing = folderNames.find((label) => label.toLowerCase() === value.toLowerCase());
      onChange({ folder: existing ?? value });
    }
    setCreating(null);
  }

  return (
    <div className="note-organization">
      <label htmlFor="note-folder">Folder</label>
      <select
        id="note-folder"
        value={folder ? "folder:" + folder.toLowerCase() : ""}
        disabled={busy}
        onChange={(event) => {
          const value = event.target.value;
          if (value === CREATE) {
            startCreating("folder");
            return;
          }
          setCreating(null);
          onChange({ folder: folderNames.find((label) => "folder:" + label.toLowerCase() === value) ?? "" });
        }}
      >
        <option value="">Unfiled</option>
        {folderNames.map((name) => (
          <option key={name} value={"folder:" + name.toLowerCase()}>{name}</option>
        ))}
        <option value={CREATE}>+ Create folder</option>
      </select>

      <label htmlFor="note-tags">Tags</label>
      <select
        id="note-tags"
        value=""
        disabled={busy || tags.length >= TAG_LIMIT}
        onChange={(event) => {
          const value = event.target.value;
          if (value === CREATE) {
            startCreating("tag");
            return;
          }
          setCreating(null);
          if (value) addTag(value.slice(4));
        }}
      >
        <option value="" disabled>{tags.length >= TAG_LIMIT ? "Tag limit reached" : "Add a tag"}</option>
        {availableTags.filter((tag) => !tags.includes(tag)).map((tag) => (
          <option key={tag} value={"tag:" + tag}>#{tag}</option>
        ))}
        <option value={CREATE}>+ Create tag</option>
      </select>

      {tags.length > 0 && (
        <ul className="note-tags selected-note-tags" aria-label="Selected tags">
          {tags.map((tag) => (
            <li key={tag}>
              <button
                type="button"
                className="note-tag"
                aria-label={"Remove tag " + tag}
                disabled={busy}
                onClick={() => onChange({ tags: tags.filter((item) => item !== tag) })}
              >
                #{tag} <span aria-hidden="true">×</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {creating && (
        <form className="note-option-editor" onSubmit={createOption}>
          <label htmlFor="note-option-name">New {creating} name</label>
          <input
            id="note-option-name"
            autoFocus
            required
            maxLength={creating === "tag" ? 32 : 60}
            value={name}
            disabled={busy}
            onChange={(event) => {
              setName(event.target.value);
              setError("");
            }}
          />
          {error && <p className="error" role="alert">{error}</p>}
          <div className="task-actions">
            <button type="submit" disabled={busy}>Add {creating}</button>
            <button type="button" className="secondary-button" onClick={() => setCreating(null)}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

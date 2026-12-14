import { useId, useRef, useState } from "react";

const API_URL = "http://localhost:5000";

export default function TaskForm({ task = null, onSaved, onCancel }) {
  const formId = useId();
  const isEditing = Boolean(task);

  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [status, setStatus] = useState(task?.status ?? "todo");
  const [dueDate, setDueDate] = useState(
    task?.dueDate ? task.dueDate.slice(0, 10) : ""
  );
  const [subtasks, setSubtasks] = useState(task?.subtasks ?? []);
  const nextDraftId = useRef(0);
  const hasOpenSubtasks = subtasks.some((item) => !item.completed);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (!title.trim()) {
      setError("Enter a task title.");
      return;
    }

    if (subtasks.some((item) => !item.title.trim())) {
      setError("Enter a title for every subtask.");
      return;
    }

    setSubmitting(true);

    try {
      const url = isEditing
        ? `${API_URL}/api/tasks/${task._id}`
        : `${API_URL}/api/tasks`;

      const response = await fetch(url, {
        method: isEditing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          status,
          subtasks: subtasks.map(({ _id, title, completed }) => ({
            _id,
            title: title.trim(),
            completed,
          })),
          dueDate: dueDate || null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Unable to save task.");
        return;
      }

      if (!isEditing) {
        setTitle("");
        setDescription("");
        setStatus("todo");
        setDueDate("");
        setSubtasks([]);
        setNotice("Task created successfully.");
      }

      onSaved(data.task);
    } catch {
      setError("Cannot reach the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="task-form" onSubmit={handleSubmit}>
      <h2>{isEditing ? "Edit task" : "Create a task"}</h2>

      <fieldset className="task-form-fields" disabled={submitting}>
        <legend className="sr-only">Task details</legend>

        <label htmlFor={`${formId}-title`}>Title</label>
        <input
          id={`${formId}-title`}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={200}
          required
        />

        <label htmlFor={`${formId}-description`}>
          Description (optional)
        </label>
        <textarea
          id={`${formId}-description`}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={5000}
          rows={4}
        />

        <label htmlFor={`${formId}-status`}>Status</label>
        <select
          id={`${formId}-status`}
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option value="todo">To do</option>
          <option value="in-progress">In progress</option>
          <option value="done" disabled={hasOpenSubtasks}>Done</option>
        </select>

        <label htmlFor={`${formId}-due-date`}>Due date (optional)</label>
        <input
          id={`${formId}-due-date`}
          type="date"
          value={dueDate}
          onChange={(event) => setDueDate(event.target.value)}
        />

        <div className="checklist-editor">
          <p className="checklist-title">Subtasks</p>

          {subtasks.map((item, index) => (
            <div className="checklist-editor-row" key={item._id ?? item.draftId}>
              <input
                aria-label={"Subtask " + (index + 1)}
                placeholder="Subtask title"
                value={item.title}
                maxLength={200}
                required
                onChange={(event) => {
                  const title = event.target.value;
                  setSubtasks((items) => items.map((entry, position) =>
                    position === index ? { ...entry, title } : entry
                  ));
                }}
              />
              <button
                type="button"
                className="secondary-button compact-button"
                aria-label={"Remove subtask " + (index + 1)}
                onClick={() => setSubtasks((items) => items.filter((_, position) => position !== index))}
              >
                Remove
              </button>
            </div>
          ))}

          {subtasks.length < 20 && (
            <button
              type="button"
              className="secondary-button compact-button"
              onClick={() => {
                const draftId = nextDraftId.current++;
                setSubtasks((items) => [...items, { draftId, title: "", completed: false }]);
              }}
            >
              + Add subtask
            </button>
          )}
        </div>

        <div className="task-actions">
          <button type="submit">
            {submitting
              ? "Saving…"
              : isEditing
                ? "Save changes"
                : "Create task"}
          </button>

          {onCancel && (
            <button
              type="button"
              className="secondary-button"
              onClick={onCancel}
            >
              Cancel
            </button>
          )}
        </div>
      </fieldset>

      {error && <p className="error" role="alert">{error}</p>}
      {notice && <p className="notice" role="status">{notice}</p>}
    </form>
  );
}

import { useState } from "react";
import TaskForm from "./TaskForm";
import ConfirmDialog from "./ConfirmDialog";

const API_URL = "http://localhost:5000";

const statusLabels = {
  todo: "To do",
  "in-progress": "In progress",
  done: "Done",
};

const statusActions = {
  todo: { label: "Start", nextStatus: "in-progress" },
  "in-progress": { label: "Finish", nextStatus: "done" },
};

export default function TaskItem({ task, onChanged }) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [changingStatus, setChangingStatus] = useState(false);
  const [error, setError] = useState("");


  const subtasks = task.subtasks ?? [];
  const completedCount = subtasks.filter((item) => item.completed).length;
  const statusAction = subtasks.length && task.status === "in-progress"
    ? null
    : statusActions[task.status];
  const busy = deleting || changingStatus;

  async function updateTask(updates) {
    setError("");
    setChangingStatus(true);

    try {
      const response = await fetch(`${API_URL}/api/tasks/${task._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(updates),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Unable to update task.");
        return;
      }

      onChanged(data.task);
    } catch {
      setError("Cannot reach the server. Please try again.");
    } finally {
      setChangingStatus(false);
    }
  }

  async function handleDelete() {
    setError("");
    setDeleting(true);

    try {
      const response = await fetch(`${API_URL}/api/tasks/${task._id}`, {
        method: "DELETE",
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Unable to delete task.");
        return;
      }

      onChanged();
    } catch {
      setError("Cannot reach the server. Please try again.");
    } finally {
      setDeleting(false);
    }
  }

  if (isEditing) {
    return (
      <li className="task-item">
        <TaskForm
          task={task}
          onSaved={(updatedTask) => {
            setIsEditing(false);
            onChanged(updatedTask);
          }}
          onCancel={() => setIsEditing(false)}
        />
      </li>
    );
  }

  return (
    <li className="task-item">
      <div className="task-heading">
        <h3>{task.title}</h3>
        <span className={`task-status status-${task.status}`}>
          {statusLabels[task.status] || task.status}
        </span>
      </div>

      {task.description && (
        <p className="task-description">{task.description}</p>
      )}

      {subtasks.length > 0 && (
        <fieldset className="task-checklist" disabled={busy}>
          <legend className="checklist-title">
            Subtasks <span>{completedCount} of {subtasks.length} complete</span>
          </legend>
          <ul>
            {subtasks.map((item) => (
              <li key={item._id}>
                <label>
                  <input
                    type="checkbox"
                    checked={item.completed}
                    onChange={(event) => updateTask({
                      subtaskCompletion: { id: item._id, completed: event.target.checked },
                    })}
                  />
                  <span>{item.title}</span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
      )}

      <p className="task-date">
        {task.dueDate
          ? `Due: ${new Date(task.dueDate).toLocaleDateString(
              undefined,
              { timeZone: "UTC" }
            )}`
          : "No due date"}
      </p>

      {error && <p className="error" role="alert">{error}</p>}

      <div className="task-actions">
        {statusAction && (
          <button type="button" onClick={() => updateTask({ status: statusAction.nextStatus })} disabled={busy}>
            {changingStatus ? "Saving…" : statusAction.label}
          </button>
        )}

        <button
          type="button"
          className="secondary-button"
          disabled={busy}
          onClick={() => {
            setError("");
            setIsEditing(true);
          }}
        >
          Edit
        </button>

        <button
          type="button"
          className="danger-button"
          onClick={() => setConfirmDelete(true)}
          disabled={busy}
        >
          {deleting ? "Deleting…" : "Delete"}
        </button>
      </div>
      {confirmDelete && (
        <ConfirmDialog
          title="Delete task?"
          message={'“' + task.title + '” will be permanently deleted.'}
          confirmLabel="Delete task"
          onCancel={() => setConfirmDelete(false)}
          onConfirm={() => {
            setConfirmDelete(false);
            handleDelete();
          }}
        />
      )}
    </li>
  );
}

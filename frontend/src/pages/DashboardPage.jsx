import { useEffect, useRef, useState } from "react";
import TaskForm from "../components/TaskForm";
import TaskItem from "../components/TaskItem";

const API_URL = "http://localhost:5000";

const columns = [
  { status: "todo", label: "To do" },
  { status: "in-progress", label: "In progress" },
  { status: "done", label: "Done" },
];

export default function DashboardPage({ user }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [taskError, setTaskError] = useState("");
  const [refreshCount, setRefreshCount] = useState(0);

  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const createButton = useRef(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadTasks() {
      setLoading(true);
      setTaskError("");

      try {
        const response = await fetch(`${API_URL}/api/tasks`, {
          credentials: "include",
          signal: controller.signal,
        });

        if (response.status === 401) {
          throw new Error("Your session has expired. Sign out and sign in again.");
        }

        if (!response.ok) {
          throw new Error("Unable to load your tasks. Please try again.");
        }

        const data = await response.json();
        setTasks(data.tasks);
      } catch (error) {
        if (error.name !== "AbortError") {
          setTaskError(
            error instanceof TypeError
              ? "Cannot reach the server. Check that the backend is running."
              : error.message
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadTasks();

    return () => controller.abort();
  }, [refreshCount]);

  function closeCreateForm() {
    setCreating(false);
    createButton.current?.focus();
  }

  function reloadTasks() {
    setRefreshCount((count) => count + 1);
  }


  function handleTaskChanged(updatedTask) {
    if (updatedTask) {
      setTasks((currentTasks) =>
        currentTasks.map((task) => task._id === updatedTask._id ? updatedTask : task)
      );
    }

    reloadTasks();
  }

  const completedCount = tasks.filter((task) => task.status === "done").length;
  const completionPercent = tasks.length ? Math.round(completedCount / tasks.length * 100) : 0;
  const query = search.trim().toLowerCase();
  const visibleTasks = tasks.filter((task) =>
    task.title.toLowerCase().includes(query) ||
    (task.description ?? "").toLowerCase().includes(query)
  );

  return (
    <main className="workspace-main" id="task-board">
      <header className="board-header">
        <div>
          <h1>{user.role === "admin" ? "All tasks" : "My tasks"}</h1>

        </div>
        <div className="board-account">
          <span className="account-initial" aria-hidden="true">
            {user.name.trim().slice(0, 1).toUpperCase()}
          </span>
          <div>
            <strong>{user.name}</strong>
            <small>{user.email}</small>
          </div>
        </div>
      </header>

      {!taskError && (!loading || tasks.length > 0) && (
        <section className="board-summary" aria-labelledby="board-summary-title">
          <div>
            <h2 id="board-summary-title">Board progress</h2>
            <p><strong>{completedCount} of {tasks.length}</strong> tasks completed</p>
          </div>
          <div className="board-progress">
            <progress
              aria-label="Completed tasks"
              value={completedCount}
              max={Math.max(tasks.length, 1)}
            />
            <span>{completionPercent}%</span>
          </div>
        </section>
      )}

      <div className="board-toolbar">
        <div className="board-search">
          <label className="sr-only" htmlFor="task-search">Search tasks</label>
          <input
            id="task-search"
            type="search"
            placeholder="Search tasks by title or description…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <div className="board-buttons">
          <button
            type="button"
            className="secondary-button compact-button"
            onClick={reloadTasks}
            disabled={loading}
          >
            Refresh
          </button>
          <button
            type="button"
            className="compact-button"
            ref={createButton}
            aria-expanded={creating}
            aria-controls="new-task"
            onClick={() => setCreating((open) => !open)}
          >
            + New task
          </button>
        </div>
      </div>

      <div id="new-task" hidden={!creating}>
        {creating && (
          <TaskForm
            onSaved={() => {
              setSearch("");
              closeCreateForm();
              reloadTasks();
            }}
            onCancel={closeCreateForm}
          />
        )}
      </div>

      {loading && <p className="board-feedback" role="status">Loading tasks…</p>}
      {taskError && <p className="error" role="alert">{taskError}</p>}
      {((!loading && !taskError) || tasks.length > 0) && (
        <div className="kanban-board">
          {columns.map(({ status, label }) => {
            const columnTasks = visibleTasks.filter((task) => task.status === status);

            return (
              <section key={status} className={"kanban-column kanban-" + status} aria-labelledby={status + "-heading"}>
                <header className="kanban-heading">
                  <h2 id={status + "-heading"}>
                    <span className={"column-dot status-" + status} aria-hidden="true" />
                    {label}
                  </h2>
                  <span className="column-count" aria-label={columnTasks.length + " tasks"}>
                    {columnTasks.length}
                  </span>
                </header>

                {columnTasks.length === 0 ? (
                  <p className="kanban-empty">{query ? "No matching tasks" : "No tasks yet"}</p>
                ) : (
                  <ul className="task-list">
                    {columnTasks.map((task) => (
                      <TaskItem key={task._id} task={task} onChanged={handleTaskChanged} />
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
    </main>
  );
}

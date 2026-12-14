import { useState } from "react";
import DashboardPage from "../pages/DashboardPage";
import NotebookPage from "../pages/NotebookPage";

export default function Workspace({ user, onLogout, busy, error }) {
  const [page, setPage] = useState("tasks");
  const [openedNotebook, setOpenedNotebook] = useState(false);

  function showNotebook() {
    setOpenedNotebook(true);
    setPage("notebook");
  }

  return (
    <div className="workspace">
      <aside className="workspace-sidebar" aria-label="Dayleaf workspace">
        <p className="brand">Dayleaf</p>
        <nav className="workspace-nav" aria-label="Workspace navigation">
          <button
            className="workspace-link"
            type="button"
            aria-current={page === "tasks" ? "page" : undefined}
            onClick={() => setPage("tasks")}
          >
            Task board
          </button>
          <button
            className="workspace-link"
            type="button"
            aria-current={page === "notebook" ? "page" : undefined}
            onClick={showNotebook}
          >
            Notebook
          </button>
        </nav>

        <button
          type="button"
          className="secondary-button workspace-signout"
          onClick={onLogout}
          disabled={busy}
        >
          {busy ? "Signing out…" : "Sign out"}
        </button>
      </aside>

      <div className="workspace-content">
        {error && <p className="error workspace-error" role="alert">{error}</p>}
        <div hidden={page !== "tasks"}>
          <DashboardPage user={user} />
        </div>
        {openedNotebook && (
          <div hidden={page !== "notebook"}>
            <NotebookPage />
          </div>
        )}
      </div>
    </div>
  );
}

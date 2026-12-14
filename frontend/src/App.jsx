import { useEffect, useState } from "react";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import Workspace from "./components/Workspace";

const API_URL = "http://localhost:5000";

export default function App() {
  const [user, setUser] = useState(null);
  const [page, setPage] = useState("login");
  const [checkingSession, setCheckingSession] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function checkSession() {
      try {
        const response = await fetch(`${API_URL}/api/auth/me`, {
          credentials: "include",
          signal: controller.signal,
        });

        if (response.status === 401) return;

        if (!response.ok) {
          throw new Error("Session check failed.");
        }

        const data = await response.json();
        setUser(data.user);
      } catch (error) {
        if (error.name !== "AbortError") {
          setError("Cannot check your session. Make sure the backend is running.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setCheckingSession(false);
        }
      }
    }

    checkSession();

    return () => controller.abort();
  }, []);

  function switchPage(nextPage) {
    setPage(nextPage);
    setError("");
    setNotice("");
  }

  async function submitAuth(endpoint, values) {
    setError("");
    setNotice("");
    setBusy(true);

    try {
      const response = await fetch(`${API_URL}/api/auth/${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(values),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Unable to complete your request.");
        return;
      }

      if (endpoint === "register") {
        setPage("login");
        setNotice("Account created. Sign in with your new credentials.");
      } else {
        setUser(data.user);
      }
    } catch {
      setError("Cannot reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    setError("");
    setNotice("");
    setBusy(true);

    try {
      const response = await fetch(`${API_URL}/api/auth/logout`, {
        method: "POST",
        credentials: "include",
      });

      if (!response.ok) {
        setError("Unable to log out. Please try again.");
        return;
      }

      setUser(null);
      setPage("login");
      setNotice("You have been signed out.");
    } catch {
      setError("Cannot reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (checkingSession) {
    return (
      <main className="page">
        <p role="status">Checking your session…</p>
      </main>
    );
  }

  if (user) {
    return (
      <Workspace
        user={user}
        onLogout={handleLogout}
        busy={busy}
        error={error}
      />
    );
  }

  if (page === "register") {
    return (
      <RegisterPage
        onSubmit={(values) => submitAuth("register", values)}
        onSwitch={() => switchPage("login")}
        busy={busy}
        error={error}
        notice={notice}
      />
    );
  }

  return (
    <LoginPage
      onSubmit={(values) => submitAuth("login", values)}
      onSwitch={() => switchPage("register")}
      busy={busy}
      error={error}
      notice={notice}
    />
  );
}

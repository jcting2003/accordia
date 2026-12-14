import { useState } from "react";
import dayleafLogo from "../assets/dayleaf-logo.png";

export default function AuthForm({
  isRegistering = false,
  onSubmit,
  onSwitch,
  busy,
  error,
  notice,
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  function handleSubmit(event) {
    event.preventDefault();

    onSubmit(
      isRegistering
        ? { name, email, password }
        : { email, password }
    );
  }

  return (
    <main className="page auth-page">
      <section className="auth-card" aria-labelledby="auth-heading">
        <div className="auth-brand-panel">
          <img className="auth-logo" src={dayleafLogo} width="512" height="512" alt="" />
          <p className="auth-brand-name">Dayleaf</p>
        </div>
        <div className="auth-form-panel">
          <h1 id="auth-heading">{isRegistering ? "Create your account" : "Welcome back"}</h1>
          <p>
            {isRegistering
              ? "Create an account to start organizing your tasks."
              : "Sign in to manage your tasks."}
          </p>

          {notice && (
            <p className="notice" role="status">{notice}</p>
          )}

          <form onSubmit={handleSubmit}>
            {isRegistering && (
              <>
                <label htmlFor="name">Name</label>
                <input
                  id="name"
                  autoComplete="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={100}
                  required
                />
              </>
            )}

            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              maxLength={254}
              required
            />

            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              autoComplete={
                isRegistering ? "new-password" : "current-password"
              }
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={isRegistering ? 8 : undefined}
              aria-describedby={isRegistering ? "password-help" : undefined}
              required
            />

            {isRegistering && (
              <small id="password-help">
                Use at least 8 characters and at most 72 bytes.
              </small>
            )}

            {error && (
              <p className="error" role="alert">{error}</p>
            )}

            <button type="submit" disabled={busy}>
              {busy
                ? "Please wait…"
                : isRegistering
                  ? "Create account"
                  : "Sign in"}
            </button>
          </form>

          <button
            type="button"
            className="secondary-button"
            onClick={onSwitch}
            disabled={busy}
          >
            {isRegistering
              ? "Already have an account? Sign in"
              : "New to Dayleaf? Create an account"}
          </button>
        </div>
      </section>
    </main>
  );
}
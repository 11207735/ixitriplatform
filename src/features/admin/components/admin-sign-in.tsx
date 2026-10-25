"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export function AdminSignIn({ configured }: { configured: boolean }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const password = String(
      new FormData(event.currentTarget).get("password") ?? "",
    );
    try {
      const response = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!response.ok) throw new Error((await response.json()).error);
      router.refresh();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="admin-app ad-sign-in">
      <form onSubmit={submit} className="ad-panel ad-form ad-form-padded">
        <h1>Sign in to Admin</h1>
        <p>Manage the products and guide shops on this server.</p>
        {!configured && (
          <p role="alert">
            Set IXITRI_ADMIN_PASSWORD and IXITRI_SESSION_SECRET on the server
            before signing in.
          </p>
        )}
        <label className="ad-field">
          Admin password
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            required
            disabled={!configured || busy}
          />
        </label>
        {error && (
          <p className="ad-form-error" role="alert">
            {error}
          </p>
        )}
        <button className="ad-button ad-primary" disabled={!configured || busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}

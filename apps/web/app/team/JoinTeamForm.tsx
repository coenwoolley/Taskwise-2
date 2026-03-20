"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function JoinTeamForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/team/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim().toUpperCase() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to join team");
        return;
      }
      router.push("/teamspace");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card p-6 max-w-md">
      {error && (
        <p className="text-sm mb-4" style={{ color: "var(--error)" }}>{error}</p>
      )}
      <label className="label" htmlFor="invite-code">Invite code</label>
      <input
        id="invite-code"
        type="text"
        className="input mb-4 mono uppercase"
        placeholder="e.g. ABC12X"
        value={code}
        onChange={(e) => setCode(e.target.value)}
      />
      <button type="submit" className="btn btn-primary" disabled={loading}>
        {loading ? "Joining…" : "Join team"}
      </button>
    </form>
  );
}

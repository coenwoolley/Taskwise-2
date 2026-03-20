"use client";

import { useEffect, useMemo, useState } from "react";
import { Circle, CircleCheck, Loader2, Users, UserPlus, Trash2 } from "lucide-react";

type Todo = {
  id: string;
  title: string;
  status: string;
  dueDate: string | null;
};

type Member = {
  id: string;
  name: string;
  email: string;
  todos: Todo[];
};

type Team = {
  id: string;
  name: string;
  inviteCode: string;
  members: Member[];
};

export function TeamSpaceClient({ isBoss }: { isBoss: boolean }) {
  const [team, setTeam] = useState<Team | null>(null);
  const [loading, setLoading] = useState(true);
  const [memberEmail, setMemberEmail] = useState("");
  const [memberError, setMemberError] = useState("");
  const [memberBusy, setMemberBusy] = useState(false);

  async function refresh() {
    const d = await fetch("/api/team/overview").then((r) => r.json());
    setTeam(d.team || null);
  }

  useEffect(() => {
    refresh()
      .catch(() => setTeam(null))
      .finally(() => setLoading(false));
  }, []);

  async function addMember(e: React.FormEvent) {
    e.preventDefault();
    if (!isBoss || memberBusy) return;
    setMemberError("");
    setMemberBusy(true);
    try {
      const res = await fetch("/api/team/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: memberEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMemberError(data.error || "Failed to add member");
        return;
      }
      setMemberEmail("");
      await refresh();
    } catch {
      setMemberError("Something went wrong");
    } finally {
      setMemberBusy(false);
    }
  }

  async function removeMember(userId: string) {
    if (!isBoss || memberBusy) return;
    if (!confirm("Remove this member from the team?")) return;
    setMemberError("");
    setMemberBusy(true);
    try {
      const res = await fetch(`/api/team/members/${userId}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        setMemberError(data.error || "Failed to remove member");
        return;
      }
      await refresh();
    } catch {
      setMemberError("Something went wrong");
    } finally {
      setMemberBusy(false);
    }
  }

  const allTodos = useMemo(() => {
    if (!team) return [];
    const rows: Array<{ memberName: string; memberEmail: string; todo: Todo }> = [];
    for (const m of team.members) {
      for (const t of m.todos) {
        rows.push({ memberName: m.name, memberEmail: m.email, todo: t });
      }
    }
    return rows;
  }, [team]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-8 h-8 animate-spin text-accent" />
      </div>
    );
  }

  if (!team) {
    return (
      <div className="card p-8 bg-[var(--surface)]">
        <h1 className="text-2xl font-bold text-default mb-2">Team tasks</h1>
        <p className="text-muted">
          You’re not in a team yet. Join a team from your dashboard using the invite code your boss gives you.
        </p>
      </div>
    );
  }

  const members = team.members.slice().sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="space-y-8">
      <section className="mb-6">
        <h1 className="hero-title text-3xl tracking-tight text-default leading-tighter sm:text-4xl mb-3">
          {team.name}
        </h1>
        <p className="text-muted text-lg">
          Team roster and tasks in one place.
        </p>
      </section>

      <section className="card p-6 sm:p-8 bg-[var(--surface)]">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-default mb-4">
          <Users className="w-5 h-5 text-accent" />
          Members
        </h2>
        {isBoss && (
          <div className="mb-6">
            <form onSubmit={addMember} className="flex gap-2 flex-wrap items-end">
              <div style={{ flex: "1 1 260px" }}>
                <label className="label" htmlFor="memberEmail">Add member by email</label>
                <input
                  id="memberEmail"
                  type="email"
                  className="input"
                  placeholder="member@company.com"
                  value={memberEmail}
                  onChange={(e) => setMemberEmail(e.target.value)}
                  disabled={memberBusy}
                />
              </div>
              <button type="submit" className="btn btn-primary" disabled={memberBusy || !memberEmail.trim()}>
                <UserPlus className="w-4 h-4" />
                Add
              </button>
            </form>
            {memberError && (
              <p className="text-sm mt-3" style={{ color: "var(--error)" }}>{memberError}</p>
            )}
            <p className="text-sm text-muted mt-2">
              Tip: Members can also join with the invite code:{" "}
              <span className="text-default font-semibold">{team.inviteCode}</span>
            </p>
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          {members.map((m) => (
            <div
              key={m.id}
              className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/50 p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-semibold text-default truncate">{m.name}</div>
                  <div className="text-sm text-muted truncate">{m.email}</div>
                </div>
                {isBoss && (
                  <button
                    type="button"
                    className="btn btn-ghost p-2 text-muted hover:text-[var(--error)]"
                    onClick={() => removeMember(m.id)}
                    disabled={memberBusy}
                    aria-label={`Remove ${m.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              <div className="text-sm text-muted mt-2">
                {m.todos.filter((t) => t.status !== "done").length} pending ·{" "}
                <span className="text-success">{m.todos.filter((t) => t.status === "done").length} done</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card p-6 sm:p-8 bg-[var(--surface)]">
        <h2 className="text-lg font-semibold text-default mb-4">Team tasks</h2>
        {allTodos.length === 0 ? (
          <p className="text-muted">No tasks yet.</p>
        ) : (
          <div className="space-y-2">
            {allTodos.map(({ memberName, memberEmail, todo }) => (
              <div
                key={todo.id}
                className="flex items-center gap-3 rounded-xl border border-[var(--border)] bg-white p-3"
              >
                {todo.status === "done" ? (
                  <CircleCheck className="w-5 h-5 text-success shrink-0" />
                ) : (
                  <Circle className="w-5 h-5 text-muted shrink-0" />
                )}
                <div className="min-w-0">
                  <div className={todo.status === "done" ? "text-muted line-through font-medium" : "text-default font-medium"}>
                    {todo.title}
                  </div>
                  <div className="text-xs text-muted">
                    {memberName} · {memberEmail}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}


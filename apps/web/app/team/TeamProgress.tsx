"use client";

import { useState, useEffect } from "react";
import { Circle, CircleCheck, Loader2, User, Calendar, Bell } from "lucide-react";

type Completion = {
  id: string;
  title: string;
  userName: string;
  completedAt: string;
};

function formatTimeAgo(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return d.toLocaleDateString();
}

type Todo = {
  id: string;
  title: string;
  description: string | null;
  status: string;
  dueDate: string | null;
};

type Member = {
  id: string;
  name: string;
  email: string;
  todos: Todo[];
};

type TeamProgressData = {
  id: string;
  name: string;
  inviteCode: string;
  members: Member[];
};

export function TeamProgress() {
  const [data, setData] = useState<TeamProgressData | null>(null);
  const [completions, setCompletions] = useState<Completion[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/team/progress")
      .then((res) => res.json())
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetch("/api/team/completions")
      .then((res) => res.json())
      .then((r) => setCompletions(r.completions || []))
      .catch(() => setCompletions([]));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-8 h-8 animate-spin text-[var(--accent)]" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="card p-6 text-[var(--text-muted)]">
        Could not load team progress.
      </div>
    );
  }

  const memberStats = data.members.map((m) => ({
    ...m,
    pending: m.todos.filter((t) => t.status !== "done").length,
    done: m.todos.filter((t) => t.status === "done").length,
    total: m.todos.length,
  }));

  return (
    <div className="space-y-8">
      {completions.length > 0 && (
        <div className="card p-5 sm:p-6 bg-[var(--surface)]">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-default mb-4">
            <Bell className="w-5 h-5 text-accent" />
            Recent completions
          </h2>
          <p className="text-sm text-muted mb-4">
            Your team members completed these tasks. Updates when they mark items done.
          </p>
          <ul className="space-y-2">
            {completions.slice(0, 10).map((c) => (
              <li
                key={c.id}
                className="flex items-center justify-between gap-3 py-2 px-3 rounded-lg bg-[var(--bg-subtle)]/50"
              >
                <span className="font-medium text-default">{c.title}</span>
                <span className="text-sm text-muted shrink-0">
                  {c.userName} · {formatTimeAgo(c.completedAt)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {memberStats.map((m) => (
          <div key={m.id} className="card p-4">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-9 h-9 rounded-full bg-[var(--accent)]/20 flex items-center justify-center">
                <User className="w-4 h-4 text-[var(--accent)]" />
              </div>
              <div className="min-w-0">
                <p className="font-medium truncate">{m.name}</p>
                <p className="text-xs text-[var(--text-muted)] truncate">{m.email}</p>
              </div>
            </div>
            <div className="flex gap-4 text-sm text-[var(--text-muted)]">
              <span>{m.pending} pending</span>
              <span className="text-[var(--success)]">{m.done} done</span>
            </div>
          </div>
        ))}
      </div>

      {data.members.length === 0 ? (
        <div className="card p-8 text-center text-[var(--text-muted)]">
          <p>No team members yet. Share the invite code so they can join.</p>
        </div>
      ) : (
        <div className="space-y-6">
          <h2 className="text-lg font-semibold">All team to-dos</h2>
          {data.members.map((member) => (
            <div key={member.id} className="card overflow-hidden">
              <div className="px-4 py-3 border-b border-[var(--border)] bg-[var(--surface)]/50 flex items-center gap-2">
                <User className="w-4 h-4 text-[var(--accent)]" />
                <span className="font-medium">{member.name}</span>
                <span className="text-sm text-[var(--text-muted)]">({member.email})</span>
              </div>
              <ul className="divide-y divide-[var(--border)]/50">
                {member.todos.length === 0 ? (
                  <li className="px-4 py-6 text-sm text-[var(--text-muted)]">No to-dos</li>
                ) : (
                  member.todos.map((t) => (
                    <li key={t.id} className="flex items-center gap-3 px-4 py-3">
                      {t.status === "done" ? (
                        <CircleCheck className="w-5 h-5 text-[var(--success)] shrink-0" />
                      ) : (
                        <Circle className="w-5 h-5 text-[var(--text-muted)] shrink-0" />
                      )}
                      <span className={t.status === "done" ? "line-through text-[var(--text-muted)]" : ""}>
                        {t.title}
                      </span>
                      {t.dueDate && (
                        <span className="flex items-center gap-1 text-xs text-[var(--text-muted)] ml-auto shrink-0">
                          <Calendar className="w-3 h-3" />
                          {new Date(t.dueDate).toLocaleDateString()}
                        </span>
                      )}
                    </li>
                  ))
                )}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

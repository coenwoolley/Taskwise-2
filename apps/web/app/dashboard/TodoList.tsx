"use client";

import { useState } from "react";
import {
  Plus,
  Trash2,
  Circle,
  CircleCheck,
  Loader2,
  Calendar,
  ChevronDown,
  ChevronRight,
} from "lucide-react";

type Todo = {
  id: string;
  title: string;
  description: string | null;
  status: string;
  dueDate: string | null;
  createdAt: string;
};

export function TodoList({ initialTodos }: { initialTodos: Todo[] }) {
  const [todos, setTodos] = useState(initialTodos);
  const [newTitle, setNewTitle] = useState("");
  const [adding, setAdding] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");

  async function addTodo(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim() || adding) return;
    setAdding(true);
    try {
      const res = await fetch("/api/todos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: newTitle.trim() }),
      });
      if (res.ok) {
        const todo = await res.json();
        setTodos((prev) => [todo, ...prev]);
        setNewTitle("");
      }
    } finally {
      setAdding(false);
    }
  }

  async function toggleStatus(todo: Todo) {
    const next = todo.status === "done" ? "pending" : "done";
    const res = await fetch(`/api/todos/${todo.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    if (res.ok) {
      const updated = await res.json();
      setTodos((prev) => prev.map((t) => (t.id === todo.id ? updated : t)));
    }
  }

  async function saveEdit(id: string) {
    const res = await fetch(`/api/todos/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: editTitle.trim(), description: editDesc.trim() || null }),
    });
    if (res.ok) {
      const updated = await res.json();
      setTodos((prev) => prev.map((t) => (t.id === id ? updated : t)));
      setEditing(null);
      setExpanded(null);
    }
  }

  function startEdit(t: Todo) {
    setEditing(t.id);
    setEditTitle(t.title);
    setEditDesc(t.description || "");
  }

  async function deleteTodo(id: string) {
    if (!confirm("Delete this to-do?")) return;
    const res = await fetch(`/api/todos/${id}`, { method: "DELETE" });
    if (res.ok) setTodos((prev) => prev.filter((t) => t.id !== id));
  }

  const pending = todos.filter((t) => t.status !== "done");
  const done = todos.filter((t) => t.status === "done");

  return (
    <div className="space-y-6">
      <form onSubmit={addTodo} className="flex gap-2">
        <input
          type="text"
          className="input flex-1"
          placeholder="Add a to-do..."
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          disabled={adding}
        />
        <button type="submit" className="btn btn-primary gap-2" disabled={adding || !newTitle.trim()}>
          {adding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          Add
        </button>
      </form>

      <div className="space-y-4">
        {pending.map((t) => (
          <div key={t.id} className="card overflow-hidden">
            <div className="flex items-center gap-3 p-4">
              <button
                type="button"
                onClick={() => toggleStatus(t)}
                className="text-muted hover:text-accent shrink-0 transition-colors rounded p-1 -m-1"
                aria-label={t.status === "done" ? "Mark pending" : "Mark done"}
              >
                <Circle className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setExpanded(expanded === t.id ? null : t.id)}
                className="flex-1 text-left flex items-center gap-2 min-w-0"
              >
                {expanded === t.id ? (
                  <ChevronDown className="w-4 h-4 shrink-0 text-muted" />
                ) : (
                  <ChevronRight className="w-4 h-4 shrink-0 text-muted" />
                )}
                {editing === t.id ? (
                  <input
                    className="input flex-1 py-1 text-base"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    onClick={(e) => e.stopPropagation()}
                    onBlur={() => saveEdit(t.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") saveEdit(t.id);
                      if (e.key === "Escape") setEditing(null);
                    }}
                    autoFocus
                  />
                ) : (
                  <span className="truncate font-medium">{t.title}</span>
                )}
              </button>
              {t.dueDate && (
                <span className="flex items-center gap-1 text-sm text-muted shrink-0">
                  <Calendar className="w-4 h-4" />
                  {new Date(t.dueDate).toLocaleDateString()}
                </span>
              )}
              <div className="flex items-center gap-1 shrink-0">
                {editing !== t.id && (
                  <button
                    type="button"
                    onClick={() => startEdit(t)}
                    className="btn btn-ghost p-2 text-muted"
                    aria-label="Edit"
                  >
                    Edit
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => deleteTodo(t.id)}
                    className="btn btn-ghost p-2 text-muted hover:text-[var(--error)]"
                  aria-label="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
            {(expanded === t.id || (t.description && expanded === t.id)) && (
              <div className="px-4 pb-4 pt-0 pl-14 border-t border-[var(--border)]/50 mt-0 pt-3">
                {editing === t.id ? (
                  <textarea
                    className="input min-h-[80px] w-full"
                    placeholder="Description"
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    onBlur={() => saveEdit(t.id)}
                  />
                ) : (
                  <p className="text-sm text-[var(--text-muted)] whitespace-pre-wrap">
                    {t.description || "No description."}
                  </p>
                )}
              </div>
            )}
          </div>
        ))}

        {done.length > 0 && (
          <div className="pt-4 border-t border-[var(--border)]">
            <h3 className="text-sm font-medium text-[var(--text-muted)] mb-3">Done</h3>
            <div className="space-y-2">
              {done.map((t) => (
                <div key={t.id} className="card flex items-center gap-3 p-3 opacity-80">
                  <button
                    type="button"
                    onClick={() => toggleStatus(t)}
                    className="text-success shrink-0"
                    aria-label="Mark pending"
                  >
                    <CircleCheck className="w-5 h-5" />
                  </button>
                  <span className="flex-1 truncate line-through text-muted">{t.title}</span>
                  <button
                    type="button"
                    onClick={() => deleteTodo(t.id)}
                    className="btn btn-ghost p-2 text-[var(--text-muted)] hover:text-[var(--error)] shrink-0"
                    aria-label="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {todos.length === 0 && (
          <div className="p-10 text-center text-muted rounded-xl border border-dashed border-[var(--border)]">
            <p>No to-dos yet. Add one above or sync from your MindStudio agent. Tasks from the AI agent will appear here.</p>
          </div>
        )}
      </div>
    </div>
  );
}

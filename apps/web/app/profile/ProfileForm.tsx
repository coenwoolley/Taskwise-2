"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";

type Profile = {
  id: string;
  name: string;
  email: string;
  role: string;
  teamId: string | null;
  avatarUrl: string | null;
};

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

export function ProfileForm() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/profile")
      .then((r) => r.json())
      .then((d) => {
        const u = d.user as Profile | null;
        setProfile(u);
        if (u) {
          setName(u.name);
          setEmail(u.email);
          setAvatarUrl(u.avatarUrl);
        }
      })
      .catch(() => setProfile(null))
      .finally(() => setLoading(false));
  }, []);

  const needsPassword = useMemo(() => {
    if (!profile) return false;
    return (email.trim().toLowerCase() !== profile.email) || newPassword.length > 0;
  }, [email, newPassword, profile]);

  async function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setSuccess("");

    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file");
      return;
    }
    if (file.size > 1_500_000) {
      setError("Please use an image under 1.5MB");
      return;
    }

    const dataUrl = await fileToDataUrl(file);
    setAvatarUrl(dataUrl);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!profile || saving) return;
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          avatarUrl,
          currentPassword: needsPassword ? currentPassword : undefined,
          newPassword: newPassword || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save profile");
        return;
      }
      setProfile(data.user);
      setCurrentPassword("");
      setNewPassword("");
      setSuccess("Saved.");
    } catch {
      setError("Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-8 h-8 animate-spin text-accent" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="card p-8 bg-[var(--surface)]">
        <h1 className="text-2xl font-bold text-default mb-2">Profile</h1>
        <p className="text-muted">Could not load your profile.</p>
      </div>
    );
  }

  return (
    <form onSubmit={save} className="card p-6 sm:p-8 bg-[var(--surface)] max-w-3xl mx-auto">
      <div className="mb-8">
        <h1 className="hero-title text-3xl tracking-tight text-default leading-tighter mb-2">Profile</h1>
        <p className="text-muted">Update your info and profile picture.</p>
      </div>

      {error && (
        <div className="mb-5 p-3 rounded-lg border" style={{ borderColor: "rgba(220,38,38,0.35)", background: "rgba(220,38,38,0.06)", color: "var(--error)" }}>
          {error}
        </div>
      )}
      {success && (
        <div className="mb-5 p-3 rounded-lg border" style={{ borderColor: "rgba(22,163,74,0.35)", background: "rgba(22,163,74,0.06)", color: "var(--success)" }}>
          {success}
        </div>
      )}

      <div className="flex items-center gap-4 mb-8">
        <div
          className="rounded-full border bg-white"
          style={{ width: 72, height: 72, overflow: "hidden", borderColor: "var(--border)" }}
        >
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarUrl} alt="Avatar" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          ) : (
            <div className="flex items-center justify-center text-muted" style={{ width: "100%", height: "100%", fontWeight: 700 }}>
              {profile.name.slice(0, 1).toUpperCase()}
            </div>
          )}
        </div>
        <div>
          <div className="text-default font-semibold">{profile.name}</div>
          <div className="text-sm text-muted">{profile.email}</div>
          <label className="btn btn-outline mt-3" style={{ padding: "0.5rem 0.9rem" }}>
            Change photo
            <input type="file" accept="image/*" onChange={onPickFile} style={{ display: "none" }} />
          </label>
          {avatarUrl && (
            <button
              type="button"
              className="btn btn-ghost mt-3"
              style={{ padding: "0.5rem 0.9rem" }}
              onClick={() => setAvatarUrl(null)}
            >
              Remove
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 mb-8">
        <div>
          <label className="label" htmlFor="name">Name</label>
          <input id="name" className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
      </div>

      <div className="card p-5 bg-[var(--bg-subtle)]/40 mb-8">
        <h2 className="text-lg font-semibold text-default mb-2">Security</h2>
        <p className="text-sm text-muted mb-4">
          To change your email or password, we’ll ask for your current password.
        </p>
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="currentPassword">Current password</label>
            <input
              id="currentPassword"
              type="password"
              className="input"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder={needsPassword ? "Required" : "Only needed for email/password changes"}
            />
          </div>
          <div>
            <label className="label" htmlFor="newPassword">New password</label>
            <input
              id="newPassword"
              type="password"
              className="input"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Leave blank to keep current"
              minLength={6}
            />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="text-sm text-muted">
          Role: <span className="text-default font-medium">{profile.role}</span>
        </div>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Saving…
            </>
          ) : (
            "Save changes"
          )}
        </button>
      </div>
    </form>
  );
}


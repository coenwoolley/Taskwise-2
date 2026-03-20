"use client";

import { useMemo, useState } from "react";

type MeetingPayload = {
  id: string;
  title: string | null;
  platform: string | null;
  meetingUrl: string | null;
  transcript: string;
  consentedAt: string | null;
  endedAt: string | null;
  createdAt: string;
  participants: { id: string; name: string; email: string }[];
  actionItems: {
    id: string;
    title: string;
    description: string | null;
    evidence: string;
    assigneeName: string | null;
    assigneeEmail: string | null;
    createdTodoId: string | null;
    emails: {
      id: string;
      toEmail: string;
      subject: string;
      body: string;
      status: string;
      sentAt: string | null;
    }[];
  }[];
};

export function MeetingReviewClient({ meeting }: { meeting: MeetingPayload }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState(meeting);

  const queuedEmails = useMemo(() => {
    const emails = data.actionItems.flatMap((ai) => ai.emails.map((e) => ({ ...e, actionItemId: ai.id })));
    return emails.filter((e) => e.status === "queued");
  }, [data.actionItems]);

  async function runExtraction() {
    setError(null);
    setBusy("extract");
    try {
      const res = await fetch(`/api/meetings/${data.id}/extract`, { method: "POST" });
      const json = (await res.json()) as { meeting: MeetingPayload; error?: string };
      if (!res.ok) throw new Error(json.error || "Extraction failed");
      setData(json.meeting);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Extraction failed");
    } finally {
      setBusy(null);
    }
  }

  async function sendEmailsAndSync() {
    setError(null);
    setBusy("send");
    try {
      const res = await fetch(`/api/meetings/${data.id}/send`, { method: "POST" });
      const json = (await res.json()) as { meeting: MeetingPayload; error?: string };
      if (!res.ok) throw new Error(json.error || "Send failed");
      setData(json.meeting);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Send failed");
    } finally {
      setBusy(null);
    }
  }

  async function updateEmail(emailId: string, patch: { subject?: string; body?: string; toEmail?: string }) {
    setError(null);
    setBusy("save");
    try {
      const res = await fetch(`/api/meeting-emails/${emailId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(patch),
      });
      const json = (await res.json()) as { meeting: MeetingPayload; error?: string };
      if (!res.ok) throw new Error(json.error || "Save failed");
      setData(json.meeting);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <section className="mb-10 sm:mb-14">
        <h1 className="hero-title text-3xl tracking-tight text-default leading-tighter sm:text-4xl md:text-5xl mb-3">
          {data.title?.trim() ? data.title : "Meeting review"}
        </h1>
        <p className="text-lg text-muted max-w-2xl">
          Review extracted action items and emails before sending. Transcript is stored for now (v1).
        </p>
        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      </section>

      <div className="grid gap-6">
        <section className="card p-6 sm:p-8 bg-[var(--surface)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-default font-semibold">Status</div>
              <div className="text-sm text-muted">
                {data.endedAt ? "Meeting ended" : "Meeting in progress (or not marked ended)"} ·{" "}
                {queuedEmails.length} queued email{queuedEmails.length === 1 ? "" : "s"}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button className="btn-secondary" onClick={runExtraction} disabled={!!busy}>
                {busy === "extract" ? "Extracting..." : "Re-extract from transcript"}
              </button>
              <button className="btn-primary" onClick={sendEmailsAndSync} disabled={!!busy || queuedEmails.length === 0}>
                {busy === "send" ? "Sending..." : "Send emails + sync todos"}
              </button>
            </div>
          </div>
        </section>

        <section className="card p-6 sm:p-8 bg-[var(--surface)]">
          <h2 className="text-2xl font-bold text-default mb-2">Participants</h2>
          <div className="text-sm text-muted mb-4">Used to resolve assignees and email recipients.</div>
          {data.participants.length === 0 ? (
            <p className="text-muted">No participants were provided.</p>
          ) : (
            <div className="grid sm:grid-cols-2 gap-3">
              {data.participants.map((p) => (
                <div key={p.id} className="rounded-xl border border-[var(--border)] p-4 bg-[var(--surface)]">
                  <div className="text-default font-semibold">{p.name}</div>
                  <div className="text-sm text-muted">{p.email}</div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card p-6 sm:p-8 bg-[var(--surface)]">
          <h2 className="text-2xl font-bold text-default mb-2">Outgoing emails</h2>
          <div className="text-sm text-muted mb-4">Edit these before sending.</div>

          {queuedEmails.length === 0 ? (
            <p className="text-muted">No queued emails. (Extraction may not have found any items with emails.)</p>
          ) : (
            <div className="space-y-5">
              {data.actionItems.map((ai) =>
                ai.emails.map((e) => (
                  <div key={e.id} className="rounded-xl border border-[var(--border)] p-4 bg-[var(--surface)]">
                    <div className="text-sm text-muted mb-2">Action item: <span className="text-default font-medium">{ai.title}</span></div>
                    <div className="grid gap-3">
                      <label className="grid gap-1">
                        <span className="text-xs text-muted">To</span>
                        <input
                          className="input"
                          defaultValue={e.toEmail}
                          onBlur={(ev) => updateEmail(e.id, { toEmail: ev.target.value })}
                        />
                      </label>
                      <label className="grid gap-1">
                        <span className="text-xs text-muted">Subject</span>
                        <input
                          className="input"
                          defaultValue={e.subject}
                          onBlur={(ev) => updateEmail(e.id, { subject: ev.target.value })}
                        />
                      </label>
                      <label className="grid gap-1">
                        <span className="text-xs text-muted">Body</span>
                        <textarea
                          className="input min-h-[140px]"
                          defaultValue={e.body}
                          onBlur={(ev) => updateEmail(e.id, { body: ev.target.value })}
                        />
                      </label>
                      <div className="text-xs text-muted">
                        Status: <span className="text-default">{e.status}</span>
                        {e.sentAt ? ` · sent at ${new Date(e.sentAt).toLocaleString()}` : ""}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
          {busy === "save" && <p className="mt-3 text-sm text-muted">Saving…</p>}
        </section>

        <section className="card p-6 sm:p-8 bg-[var(--surface)]">
          <h2 className="text-2xl font-bold text-default mb-2">Transcript</h2>
          <div className="text-sm text-muted mb-4">Stored for v1. We can later support redaction/retention controls.</div>
          <pre className="whitespace-pre-wrap text-sm leading-relaxed text-default/90 bg-[var(--surface-2)] border border-[var(--border)] rounded-xl p-4 max-h-[420px] overflow-auto">
            {data.transcript}
          </pre>
        </section>
      </div>
    </div>
  );
}


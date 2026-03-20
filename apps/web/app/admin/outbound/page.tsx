import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

type SearchParams = {
  status?: string;
  channel?: string;
  q?: string;
};

function pick<T extends string>(value: string | undefined, allowed: readonly T[], fallback: T) {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

export default async function OutboundAdminPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "boss") redirect("/dashboard");

  const status = pick(searchParams.status, ["queued", "sent", "failed"] as const, "queued");
  const channel = pick(searchParams.channel, ["email"] as const, "email");
  const q = (searchParams.q ?? "").trim();

  const messages = await prisma.outboundMessage.findMany({
    where: {
      status,
      channel,
      ...(q
        ? {
            OR: [
              { to: { contains: q, mode: "insensitive" } },
              { subject: { contains: q, mode: "insensitive" } },
              { body: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  function href(next: Partial<SearchParams>) {
    const sp = new URLSearchParams();
    const nextStatus = next.status ?? status;
    const nextChannel = next.channel ?? channel;
    const nextQ = next.q ?? q;
    if (nextStatus) sp.set("status", nextStatus);
    if (nextChannel) sp.set("channel", nextChannel);
    if (nextQ) sp.set("q", nextQ);
    return `/admin/outbound?${sp.toString()}`;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text)]">Admin · Outbound</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Review queued/sent/failed emails created by follow-ups and automation.
          </p>
        </div>
        <Link href="/dashboard" className="btn btn-ghost">
          Back to dashboard
        </Link>
      </div>

      <div className="card p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[var(--text-muted)] mr-1">Status</span>
          {(["queued", "sent", "failed"] as const).map((s) => (
            <Link
              key={s}
              href={href({ status: s })}
              className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                s === status
                  ? "bg-[var(--accent)] text-white border-transparent"
                  : "bg-white/60 border-white/60 hover:bg-white"
              }`}
            >
              {s}
            </Link>
          ))}
          <span className="text-xs text-[var(--text-muted)] ml-3 mr-1">Channel</span>
          {(["email"] as const).map((c) => (
            <Link
              key={c}
              href={href({ channel: c })}
              className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                c === channel
                  ? "bg-[var(--accent)] text-white border-transparent"
                  : "bg-white/60 border-white/60 hover:bg-white"
              }`}
            >
              {c}
            </Link>
          ))}
        </div>

        <form action={href({})} className="flex gap-2">
          <input
            className="input flex-1"
            name="q"
            defaultValue={q}
            placeholder="Search to / subject / body…"
          />
          <input type="hidden" name="status" value={status} />
          <input type="hidden" name="channel" value={channel} />
          <button className="btn btn-primary" type="submit">
            Search
          </button>
        </form>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-white/60 border-b border-white/60">
              <tr className="text-left">
                <th className="px-4 py-3 font-medium text-[var(--text)]">Created</th>
                <th className="px-4 py-3 font-medium text-[var(--text)]">To</th>
                <th className="px-4 py-3 font-medium text-[var(--text)]">Subject</th>
                <th className="px-4 py-3 font-medium text-[var(--text)]">Status</th>
                <th className="px-4 py-3 font-medium text-[var(--text)]">Sent</th>
              </tr>
            </thead>
            <tbody>
              {messages.map((m) => (
                <tr key={m.id} className="border-b border-white/60 last:border-0">
                  <td className="px-4 py-3 text-[var(--text-muted)] whitespace-nowrap">
                    {new Date(m.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-[var(--text)]">{m.to}</td>
                  <td className="px-4 py-3 text-[var(--text)]">
                    <div className="font-medium">{m.subject ?? "(no subject)"}</div>
                    {m.lastError ? (
                      <div className="mt-1 text-xs text-[var(--error)]">Error: {m.lastError}</div>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-[var(--text)]">{m.status}</td>
                  <td className="px-4 py-3 text-[var(--text-muted)] whitespace-nowrap">
                    {m.sentAt ? new Date(m.sentAt).toLocaleString() : "—"}
                  </td>
                </tr>
              ))}
              {!messages.length && (
                <tr>
                  <td className="px-4 py-10 text-center text-[var(--text-muted)]" colSpan={5}>
                    No outbound messages found for this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="text-xs text-[var(--text-muted)]">
        Tip: Vercel cron will hit <code className="font-mono">/api/cron/send-outbound</code> and drain queued messages.
      </div>
    </div>
  );
}


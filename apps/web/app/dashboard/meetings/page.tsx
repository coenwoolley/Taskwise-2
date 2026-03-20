import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import Link from "next/link";

export default async function MeetingsPage() {
  const session = await getSession();
  if (!session || session.role !== "boss") return null;

  const meetings = await prisma.meeting.findMany({
    where: { createdById: session.id },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      title: true,
      platform: true,
      meetingUrl: true,
      createdAt: true,
      endedAt: true,
      _count: { select: { actionItems: true, participants: true } },
    },
  });

  return (
    <div>
      <section className="mb-10 sm:mb-14">
        <h1 className="hero-title text-3xl tracking-tight text-default leading-tighter sm:text-4xl md:text-5xl mb-3">
          Meetings
        </h1>
        <p className="text-lg text-muted max-w-2xl">
          Review extracted action items, edit outgoing emails, and sync tasks to your team.
        </p>
      </section>

      <section className="card p-6 sm:p-8 bg-[var(--surface)]">
        {meetings.length === 0 ? (
          <p className="text-muted">No meetings yet. Run the Chrome extension during a call to create one.</p>
        ) : (
          <div className="space-y-4">
            {meetings.map((m) => (
              <Link
                key={m.id}
                href={`/dashboard/meetings/${m.id}`}
                className="block rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-2)] transition-colors p-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-default font-semibold">
                      {m.title?.trim() ? m.title : "Untitled meeting"}
                    </div>
                    <div className="text-sm text-muted">
                      {m.platform ? m.platform : "platform unknown"} ·{" "}
                      {m.createdAt.toLocaleString()}
                      {m.endedAt ? ` · ended ${m.endedAt.toLocaleString()}` : ""}
                    </div>
                  </div>
                  <div className="text-sm text-muted text-right whitespace-nowrap">
                    {m._count.actionItems} items · {m._count.participants} people
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}


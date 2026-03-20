import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

/**
 * Vercel Cron entrypoint (scaffolding).
 *
 * Long-term approach:
 * - Query for due reminders/status requests.
 * - Enqueue sends via QStash (or provider webhooks).
 * - Record delivery attempts in DB (idempotent).
 *
 * Security:
 * - Protect with CRON_SECRET header so it's not public.
 */
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const got = request.headers.get("x-cron-secret");
    if (got !== secret) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const due = await prisma.todoFollowUp.findMany({
    where: { state: "scheduled", nextRunAt: { lte: now } },
    take: 50,
    select: { id: true, todoId: true, attempts: true },
  });

  // Best-effort: mark due followups as processed and queue outbound messages.
  // This stays minimal until you pick a provider (Postmark/Resend/Slack).
  let queued = 0;

  for (const f of due) {
    const todo = await prisma.todo.findUnique({
      where: { id: f.todoId },
      select: {
        id: true,
        title: true,
        status: true,
        user: { select: { id: true, email: true, name: true } },
      },
    });
    if (!todo) continue;

    // If done, complete the follow-up.
    if (todo.status === "done") {
      await prisma.todoFollowUp.update({
        where: { id: f.id },
        data: { state: "completed", lastRunAt: now, nextRunAt: now },
      });
      continue;
    }

    await prisma.todoFollowUp.update({
      where: { id: f.id },
      data: {
        attempts: { increment: 1 },
        lastRunAt: now,
        nextRunAt: new Date(now.getTime() + 24 * 60 * 60 * 1000), // next day
      },
    });

    await prisma.notification.create({
      data: {
        userId: todo.user.id,
        type: "followup",
        title: "Quick update?",
        body: `How is this going: "${todo.title}"`,
        url: "/dashboard",
      },
    });

    await prisma.outboundMessage.create({
      data: {
        channel: "email",
        to: todo.user.email,
        subject: `Taskwise follow-up: ${todo.title}`,
        body:
          `Hi ${todo.user.name},\n\n` +
          `Quick check-in on this task:\n- ${todo.title}\n\n` +
          `Reply with a short status update, or mark it in Taskwise.\n\n` +
          `— Taskwise`,
      },
    });

    queued += 1;
  }

  return NextResponse.json({ ok: true, now: now.toISOString(), due: due.length, queued });
}


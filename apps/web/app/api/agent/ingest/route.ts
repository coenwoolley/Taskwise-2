import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import type { AgentIngestRequest, AgentIngestResponse, ExtractedActionItem, MeetingExtractionResult } from "@taskwise/shared";
import { getRateLimiter } from "@/lib/ratelimit";

function extractActionItems(transcript: string): MeetingExtractionResult {
  const lines = transcript
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const items: ExtractedActionItem[] = [];

  for (const line of lines) {
    // Expected formats:
    // - "Alex: I'll send the deck by Friday"
    // - "Priya: I will review the PR"
    const m = line.match(/^(?<speaker>[^:]{2,80}):\s*(?<text>.+)$/);
    if (!m?.groups) continue;
    const speaker = m.groups.speaker.trim();
    const text = m.groups.text.trim();

    const commit = text.match(/^(?:i\s+will|i'll|we\s+will|we'll)\s+(?<task>.+)$/i);
    if (!commit?.groups?.task) continue;

    const task = commit.groups.task.trim().replace(/[.]+$/, "");

    items.push({
      localId: `ai_${items.length + 1}`,
      title: task.length > 120 ? `${task.slice(0, 117)}...` : task,
      description: task,
      assignee: { name: speaker },
      evidence: line,
    });
  }

  return { items };
}

export async function POST(request: Request) {
  const rl = getRateLimiter();
  if (rl) {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const { success } = await rl.limit(`agent_ingest:${ip}`);
    if (!success) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const apiKey = request.headers.get("x-agent-key");
  const session = await getSession();

  const keyAuthOk =
    !!process.env.AGENT_INGEST_KEY && !!apiKey && apiKey === process.env.AGENT_INGEST_KEY;

  const sessionAuthOk = !!session;

  const body = (await request.json()) as AgentIngestRequest;
  if (!body?.transcript?.trim()) {
    return NextResponse.json({ error: "transcript is required" }, { status: 400 });
  }

  const actingBoss =
    sessionAuthOk && session!.role === "boss"
      ? session!
      : keyAuthOk && body.hostEmail
        ? await prisma.user.findUnique({
            where: { email: body.hostEmail.trim().toLowerCase() },
            select: { id: true, email: true, name: true, role: true, teamId: true },
          })
        : null;

  if (!actingBoss) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (actingBoss.role !== "boss") {
    return NextResponse.json({ error: "Only team leads can ingest meeting items" }, { status: 403 });
  }

  const extracted = extractActionItems(body.transcript);

  const team = await prisma.team.findUnique({
    where: { bossId: actingBoss.id },
    include: { members: { select: { id: true, name: true, email: true } } },
  });

  const meeting = await prisma.meeting.create({
    data: {
      platform: body.meetingPlatform ?? null,
      meetingUrl: body.meetingUrl ?? null,
      title: extracted.meetingTitle ?? null,
      hostEmail: body.hostEmail ?? actingBoss.email,
      transcript: body.transcript,
      createdById: actingBoss.id,
    },
    select: { id: true },
  });

  const createdTodoIds: string[] = [];

  for (const item of extracted.items) {
    let assigneeUserId: string | null = null;

    if (team) {
      const assigneeEmail = item.assignee.email?.trim().toLowerCase();
      const assigneeName = item.assignee.name?.trim().toLowerCase();

      const byEmail = assigneeEmail
        ? team.members.find((m) => m.email.toLowerCase() === assigneeEmail)
        : undefined;
      const byName =
        !byEmail && assigneeName
          ? team.members.find((m) => m.name.trim().toLowerCase() === assigneeName)
          : undefined;

      assigneeUserId = (byEmail ?? byName)?.id ?? null;
    }

    const createdTodo = assigneeUserId
      ? await prisma.todo.create({
          data: {
            title: item.title,
            description: item.description ?? null,
            dueDate: item.dueDateISO ? new Date(item.dueDateISO) : null,
            userId: assigneeUserId,
            followups: {
              create: {
                nextRunAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
              },
            },
          },
          select: { id: true },
        })
      : null;

    if (createdTodo) createdTodoIds.push(createdTodo.id);

    const actionItem = await prisma.meetingActionItem.create({
      data: {
        meetingId: meeting.id,
        title: item.title,
        description: item.description ?? null,
        evidence: item.evidence,
        priority: item.priority ?? null,
        dueDate: item.dueDateISO ? new Date(item.dueDateISO) : null,
        assigneeName: item.assignee.name ?? null,
        assigneeEmail: item.assignee.email ?? null,
        createdTodoId: createdTodo?.id ?? null,
      },
      select: { id: true },
    });

    // Email sending is implemented later; for now we just queue a record.
    const toEmail = item.assignee.email ?? null;
    if (toEmail) {
      await prisma.meetingActionItemEmail.create({
        data: {
          actionItemId: actionItem.id,
          toEmail,
          subject: `Action item: ${item.title}`,
          body:
            `Hi ${item.assignee.name ?? ""},\n\n` +
            `Action item from the meeting:\n- ${item.title}\n\n` +
            `Evidence:\n"${item.evidence}"\n\n` +
            `Thanks,\nTaskwise`,
          status: "queued",
        },
      });
    }
  }

  const response: AgentIngestResponse = {
    extracted,
    createdTodoIds: createdTodoIds.length ? createdTodoIds : undefined,
  };

  return NextResponse.json(response);
}


import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

function extractActionItemsFromTranscript(transcript: string) {
  const lines = transcript
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const items: Array<{
    title: string;
    description: string;
    assigneeName?: string;
    evidence: string;
  }> = [];

  for (const line of lines) {
    const m = line.match(/^(?<speaker>[^:]{2,80}):\s*(?<text>.+)$/);
    if (!m?.groups) continue;
    const speaker = m.groups.speaker.trim();
    const text = m.groups.text.trim();

    const commit = text.match(/^(?:i\s+will|i'll|we\s+will|we'll)\s+(?<task>.+)$/i);
    if (!commit?.groups?.task) continue;

    const task = commit.groups.task.trim().replace(/[.]+$/, "");
    const title = task.length > 120 ? `${task.slice(0, 117)}...` : task;
    items.push({ title, description: task, assigneeName: speaker, evidence: line });
  }

  return items;
}

async function serializeMeeting(meetingId: string) {
  const meeting = await prisma.meeting.findUnique({
    where: { id: meetingId },
    include: {
      participants: { orderBy: { createdAt: "asc" } },
      actionItems: {
        orderBy: { createdAt: "asc" },
        include: { emails: { orderBy: { createdAt: "asc" } } },
      },
    },
  });
  if (!meeting) return null;
  return {
    ...meeting,
    createdAt: meeting.createdAt.toISOString(),
    startedAt: meeting.startedAt?.toISOString() ?? null,
    endedAt: meeting.endedAt?.toISOString() ?? null,
    consentedAt: meeting.consentedAt?.toISOString() ?? null,
    participants: meeting.participants.map((p) => ({
      id: p.id,
      name: p.name,
      email: p.email,
      createdAt: p.createdAt.toISOString(),
    })),
    actionItems: meeting.actionItems.map((ai) => ({
      id: ai.id,
      title: ai.title,
      description: ai.description,
      evidence: ai.evidence,
      priority: ai.priority,
      dueDate: ai.dueDate?.toISOString() ?? null,
      assigneeName: ai.assigneeName,
      assigneeEmail: ai.assigneeEmail,
      createdTodoId: ai.createdTodoId,
      createdAt: ai.createdAt.toISOString(),
      emails: ai.emails.map((e) => ({
        id: e.id,
        toEmail: e.toEmail,
        subject: e.subject,
        body: e.body,
        status: e.status,
        sentAt: e.sentAt?.toISOString() ?? null,
        createdAt: e.createdAt.toISOString(),
      })),
    })),
  };
}

export async function POST(_request: Request, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.role !== "boss") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const meeting = await prisma.meeting.findUnique({
    where: { id: params.id },
    include: { participants: true },
  });
  if (!meeting) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (meeting.createdById !== session.id) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Clear existing extracted items/emails (so "re-extract" is deterministic)
  await prisma.meetingActionItemEmail.deleteMany({
    where: { actionItem: { meetingId: meeting.id } },
  });
  await prisma.meetingActionItem.deleteMany({ where: { meetingId: meeting.id } });

  const extracted = extractActionItemsFromTranscript(meeting.transcript);

  const participants = meeting.participants.map((p) => ({
    name: p.name.trim().toLowerCase(),
    email: p.email.trim().toLowerCase(),
  }));

  for (const item of extracted) {
    const assigneeEmail =
      item.assigneeName?.trim()
        ? participants.find((p) => p.name === item.assigneeName!.trim().toLowerCase())?.email ?? null
        : null;

    const actionItem = await prisma.meetingActionItem.create({
      data: {
        meetingId: meeting.id,
        title: item.title,
        description: item.description,
        evidence: item.evidence,
        assigneeName: item.assigneeName ?? null,
        assigneeEmail,
      },
      select: { id: true },
    });

    if (assigneeEmail) {
      await prisma.meetingActionItemEmail.create({
        data: {
          actionItemId: actionItem.id,
          toEmail: assigneeEmail,
          subject: `Action item: ${item.title}`,
          body:
            `Hi ${item.assigneeName ?? ""},\n\n` +
            `Action item from the meeting:\n- ${item.title}\n\n` +
            `Evidence:\n"${item.evidence}"\n\n` +
            `Thanks,\nTaskwise`,
          status: "queued",
        },
      });
    }
  }

  const serialized = await serializeMeeting(meeting.id);
  return NextResponse.json({ meeting: serialized });
}


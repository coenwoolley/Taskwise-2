import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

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
    include: {
      participants: true,
      actionItems: { include: { emails: true } },
    },
  });
  if (!meeting) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (meeting.createdById !== session.id) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const team = await prisma.team.findUnique({
    where: { bossId: session.id },
    include: { members: { select: { id: true, name: true, email: true } } },
  });

  // V1: We "send" by marking queued → sent (no external email provider yet).
  // Also sync todos into Taskwise for matched team members.
  for (const ai of meeting.actionItems) {
    const email = ai.emails.find((e) => e.status === "queued") ?? null;

    // Sync todo only at send-time (approval gate)
    if (!ai.createdTodoId && team) {
      const assigneeEmail = (ai.assigneeEmail || email?.toEmail || "").trim().toLowerCase();
      const assigneeName = (ai.assigneeName || "").trim().toLowerCase();
      const member =
        (assigneeEmail && team.members.find((m) => m.email.toLowerCase() === assigneeEmail)) ||
        (assigneeName && team.members.find((m) => m.name.trim().toLowerCase() === assigneeName)) ||
        null;

      if (member) {
        const todo = await prisma.todo.create({
          data: {
            title: ai.title,
            description: ai.description ?? null,
            dueDate: ai.dueDate ?? null,
            userId: member.id,
          },
          select: { id: true },
        });
        await prisma.meetingActionItem.update({
          where: { id: ai.id },
          data: { createdTodoId: todo.id },
        });
      }
    }

    if (email) {
      await prisma.meetingActionItemEmail.update({
        where: { id: email.id },
        data: { status: "sent", sentAt: new Date() },
      });
    }
  }

  const serialized = await serializeMeeting(meeting.id);
  return NextResponse.json({ meeting: serialized });
}


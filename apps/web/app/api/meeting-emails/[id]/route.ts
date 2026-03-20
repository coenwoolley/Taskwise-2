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

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.role !== "boss") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = (await request.json()) as { toEmail?: string; subject?: string; body?: string };

  const email = await prisma.meetingActionItemEmail.findUnique({
    where: { id: params.id },
    select: { id: true, actionItem: { select: { meetingId: true, meeting: { select: { createdById: true } } } } },
  });
  if (!email) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (email.actionItem.meeting.createdById !== session.id) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.meetingActionItemEmail.update({
    where: { id: params.id },
    data: {
      ...(body.toEmail !== undefined && { toEmail: body.toEmail.trim().toLowerCase() }),
      ...(body.subject !== undefined && { subject: body.subject }),
      ...(body.body !== undefined && { body: body.body }),
    },
  });

  const meeting = await serializeMeeting(email.actionItem.meetingId);
  return NextResponse.json({ meeting });
}


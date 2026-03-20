import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { notFound } from "next/navigation";
import { MeetingReviewClient } from "./review-client";

export default async function MeetingDetailPage({ params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session || session.role !== "boss") return null;

  const meeting = await prisma.meeting.findUnique({
    where: { id: params.id },
    include: {
      participants: { orderBy: { createdAt: "asc" } },
      actionItems: {
        orderBy: { createdAt: "asc" },
        include: { emails: { orderBy: { createdAt: "asc" } } },
      },
    },
  });

  if (!meeting) return notFound();
  if (meeting.createdById !== session.id) return notFound();

  const serializable = {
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

  return <MeetingReviewClient meeting={serializable} />;
}


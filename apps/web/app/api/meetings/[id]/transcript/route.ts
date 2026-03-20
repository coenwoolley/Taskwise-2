import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function POST(request: Request, { params }: { params: { id: string } }) {
  const apiKey = request.headers.get("x-agent-key");
  const keyAuthOk =
    !!process.env.AGENT_INGEST_KEY && !!apiKey && apiKey === process.env.AGENT_INGEST_KEY;
  if (!keyAuthOk) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json()) as {
    append?: string;
    endedAtISO?: string;
  };

  if (!body.append?.trim() && !body.endedAtISO) {
    return NextResponse.json({ error: "append or endedAtISO required" }, { status: 400 });
  }

  const meeting = await prisma.meeting.findUnique({
    where: { id: params.id },
    select: { id: true, transcript: true },
  });
  if (!meeting) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const nextTranscript = body.append?.trim()
    ? (meeting.transcript ? `${meeting.transcript}\n${body.append.trim()}` : body.append.trim())
    : meeting.transcript;

  const updated = await prisma.meeting.update({
    where: { id: params.id },
    data: {
      transcript: nextTranscript,
      ...(body.endedAtISO ? { endedAt: new Date(body.endedAtISO) } : {}),
    },
    select: {
      id: true,
      transcript: true,
      endedAt: true,
    },
  });

  return NextResponse.json({
    id: updated.id,
    transcriptLength: updated.transcript.length,
    endedAt: updated.endedAt?.toISOString() ?? null,
  });
}


import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getRateLimiter } from "@/lib/ratelimit";

export async function POST(request: Request) {
  const rl = getRateLimiter();
  if (rl) {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const { success } = await rl.limit(`meetings_create:${ip}`);
    if (!success) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const apiKey = request.headers.get("x-agent-key");
  const keyAuthOk =
    !!process.env.AGENT_INGEST_KEY && !!apiKey && apiKey === process.env.AGENT_INGEST_KEY;

  const session = await getSession();
  const sessionAuthOk = !!session && session.role === "boss";

  const body = (await request.json()) as {
    hostEmail?: string;
    title?: string;
    meetingUrl?: string;
    platform?: string;
    consentedAtISO?: string;
    startedAtISO?: string;
    participants?: { name: string; email: string }[];
  };

  const actingBoss =
    sessionAuthOk
      ? session!
      : keyAuthOk && body.hostEmail
        ? await prisma.user.findUnique({
            where: { email: body.hostEmail.trim().toLowerCase() },
            select: { id: true, email: true, name: true, role: true, teamId: true },
          })
        : null;

  if (!actingBoss) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (actingBoss.role !== "boss") return NextResponse.json({ error: "Only bosses can create meetings" }, { status: 403 });

  const meeting = await prisma.meeting.create({
    data: {
      title: body.title?.trim() || null,
      meetingUrl: body.meetingUrl?.trim() || null,
      platform: body.platform?.trim() || null,
      transcript: "",
      hostEmail: actingBoss.email,
      consentedAt: body.consentedAtISO ? new Date(body.consentedAtISO) : null,
      startedAt: body.startedAtISO ? new Date(body.startedAtISO) : null,
      createdById: actingBoss.id,
      participants: {
        create:
          body.participants?.map((p) => ({
            name: p.name.trim(),
            email: p.email.trim().toLowerCase(),
          })) ?? [],
      },
    },
    select: { id: true },
  });

  return NextResponse.json({ id: meeting.id });
}


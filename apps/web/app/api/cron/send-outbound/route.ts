import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getPostmarkClient, getPostmarkFromEmail } from "@/lib/email/postmark";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const got = request.headers.get("x-cron-secret");
    if (got !== secret) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const fromEmail = getPostmarkFromEmail();
  const postmark = getPostmarkClient();

  const batch = await prisma.outboundMessage.findMany({
    where: { status: "queued", channel: "email" },
    orderBy: { createdAt: "asc" },
    take: 25,
  });

  let sent = 0;
  let failed = 0;

  for (const msg of batch) {
    try {
      await postmark.sendEmail({
        From: fromEmail,
        To: msg.to,
        Subject: msg.subject ?? "Taskwise update",
        TextBody: msg.body,
      });

      await prisma.outboundMessage.update({
        where: { id: msg.id },
        data: { status: "sent", sentAt: new Date(), lastError: null },
      });
      sent += 1;
    } catch (e) {
      const message = e instanceof Error ? e.message : "Unknown error";
      await prisma.outboundMessage.update({
        where: { id: msg.id },
        data: { status: "failed", lastError: message },
      });
      failed += 1;
    }
  }

  return NextResponse.json({ ok: true, attempted: batch.length, sent, failed });
}


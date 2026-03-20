import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.role !== "boss") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const team = await prisma.team.findUnique({ where: { bossId: session.id } });
  if (!team) return NextResponse.json({ error: "No team found" }, { status: 404 });

  const { userId } = await params;
  const member = await prisma.user.findUnique({ where: { id: userId } });
  if (!member) return NextResponse.json({ error: "User not found" }, { status: 404 });
  if (member.teamId !== team.id) return NextResponse.json({ error: "User is not in your team" }, { status: 400 });

  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { teamId: null },
    }),
    prisma.teamMembership.updateMany({
      where: { teamId: team.id, userId },
      data: { status: "removed" },
    }),
  ]);

  return NextResponse.json({ ok: true });
}


import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.role === "boss") {
    return NextResponse.json({ error: "Team leads don't join other teams" }, { status: 400 });
  }
  if (session.teamId) {
    return NextResponse.json({ error: "You are already in a team" }, { status: 400 });
  }

  const body = await request.json();
  const code = (body.code as string)?.trim()?.toUpperCase();
  if (!code) return NextResponse.json({ error: "Invite code is required" }, { status: 400 });

  const team = await prisma.team.findUnique({ where: { inviteCode: code } });
  if (!team) return NextResponse.json({ error: "Invalid invite code" }, { status: 404 });

  await prisma.$transaction([
    prisma.user.update({
      where: { id: session.id },
      data: { teamId: team.id },
    }),
    prisma.teamMembership.upsert({
      where: { teamId_userId: { teamId: team.id, userId: session.id } },
      create: { teamId: team.id, userId: session.id, role: "member", status: "active" },
      update: { status: "active", role: "member" },
    }),
  ]);

  return NextResponse.json({ team: { id: team.id, name: team.name } });
}

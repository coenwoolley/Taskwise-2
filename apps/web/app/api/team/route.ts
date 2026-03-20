import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

function randomCode() {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (session.role === "boss") {
    const team = await prisma.team.findUnique({
      where: { bossId: session.id },
      include: {
        members: {
          select: { id: true, name: true, email: true },
        },
      },
    });
    return NextResponse.json(team);
  }

  if (session.teamId) {
    const team = await prisma.team.findUnique({
      where: { id: session.teamId },
      select: { id: true, name: true, inviteCode: true },
    });
    return NextResponse.json(team);
  }

  return NextResponse.json(null);
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.role !== "boss") {
    return NextResponse.json({ error: "Only team leads can create a team" }, { status: 403 });
  }

  const existing = await prisma.team.findUnique({ where: { bossId: session.id } });
  if (existing) return NextResponse.json({ error: "You already have a team" }, { status: 400 });

  const body = await request.json();
  const name = (body.name as string)?.trim() || "My Team";
  let inviteCode = randomCode();
  while (await prisma.team.findUnique({ where: { inviteCode } })) {
    inviteCode = randomCode();
  }

  const team = await prisma.team.create({
    data: { name, inviteCode, bossId: session.id },
    include: { members: { select: { id: true, name: true, email: true } } },
  });
  await prisma.teamMembership.upsert({
    where: { teamId_userId: { teamId: team.id, userId: session.id } },
    create: { teamId: team.id, userId: session.id, role: "owner", status: "active" },
    update: { status: "active", role: "owner" },
  });
  return NextResponse.json(team);
}

import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.role !== "boss") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const team = await prisma.team.findUnique({ where: { bossId: session.id } });
  if (!team) return NextResponse.json({ error: "No team found" }, { status: 404 });

  const body = (await request.json()) as { email?: string };
  const email = body.email?.trim().toLowerCase();
  if (!email) return NextResponse.json({ error: "Email is required" }, { status: 400 });

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return NextResponse.json({ error: "No user found with that email" }, { status: 404 });
  if (user.role !== "member") return NextResponse.json({ error: "Only members can be added" }, { status: 400 });

  if (user.teamId && user.teamId !== team.id) {
    return NextResponse.json({ error: "That user is already in another team" }, { status: 400 });
  }

  const [updated] = await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: { teamId: team.id },
      select: { id: true, name: true, email: true, teamId: true },
    }),
    prisma.teamMembership.upsert({
      where: { teamId_userId: { teamId: team.id, userId: user.id } },
      create: { teamId: team.id, userId: user.id, role: "member", status: "active" },
      update: { status: "active", role: "member" },
    }),
  ]);

  return NextResponse.json({ member: updated });
}


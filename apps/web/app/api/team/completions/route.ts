import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.role !== "boss") {
    return NextResponse.json({ error: "Only team leads can view completions" }, { status: 403 });
  }

  const team = await prisma.team.findUnique({
    where: { bossId: session.id },
    select: { id: true },
  });
  if (!team) return NextResponse.json({ completions: [] });

  const memberIds = await prisma.user.findMany({
    where: { teamId: team.id },
    select: { id: true },
  }).then((users) => users.map((u) => u.id));

  const completedTodos = await prisma.todo.findMany({
    where: {
      userId: { in: memberIds },
      status: "done",
    },
    orderBy: { updatedAt: "desc" },
    take: 20,
    include: {
      user: { select: { id: true, name: true } },
    },
  });

  const completions = completedTodos.map((t) => ({
    id: t.id,
    title: t.title,
    userName: t.user.name,
    completedAt: t.updatedAt.toISOString(),
  }));

  return NextResponse.json({ completions });
}

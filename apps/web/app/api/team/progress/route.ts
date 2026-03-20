import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.role !== "boss") {
    return NextResponse.json({ error: "Only team leads can view progress" }, { status: 403 });
  }

  const team = await prisma.team.findUnique({
    where: { bossId: session.id },
    include: {
      members: {
        select: {
          id: true,
          name: true,
          email: true,
          todos: {
            orderBy: [{ status: "asc" }, { dueDate: "asc" }],
          },
        },
      },
    },
  });

  if (!team) return NextResponse.json({ error: "No team found" }, { status: 404 });

  return NextResponse.json(team);
}

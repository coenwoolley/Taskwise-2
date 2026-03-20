import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const team =
    session.role === "boss"
      ? await prisma.team.findUnique({
          where: { bossId: session.id },
          include: {
            members: {
              select: {
                id: true,
                name: true,
                email: true,
                todos: { orderBy: [{ status: "asc" }, { dueDate: "asc" }, { updatedAt: "desc" }] },
              },
            },
          },
        })
      : session.teamId
        ? await prisma.team.findUnique({
            where: { id: session.teamId },
            include: {
              members: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  todos: { orderBy: [{ status: "asc" }, { dueDate: "asc" }, { updatedAt: "desc" }] },
                },
              },
            },
          })
        : null;

  if (!team) return NextResponse.json({ team: null });

  return NextResponse.json({ team });
}


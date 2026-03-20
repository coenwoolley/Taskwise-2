import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: { id: true, name: true, email: true, role: true, teamId: true, avatarUrl: true, createdAt: true },
  });

  return NextResponse.json({ user });
}

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json()) as {
    name?: string;
    email?: string;
    avatarUrl?: string | null;
  };

  const name = body.name?.trim();
  const email = body.email?.trim().toLowerCase();
  const avatarUrl = body.avatarUrl;

  if (email && !email.includes("@")) {
    return NextResponse.json({ error: "Please enter a valid email" }, { status: 400 });
  }

  // Email/password changes are handled by Supabase Auth settings flows.
  const wantsEmailChange = email !== undefined && email !== session.email;
  const existing = await prisma.user.findUnique({ where: { id: session.id } });
  if (!existing) return NextResponse.json({ error: "User not found" }, { status: 404 });

  if (wantsEmailChange && email) {
    const emailTaken = await prisma.user.findUnique({ where: { email } });
    if (emailTaken && emailTaken.id !== session.id) {
      return NextResponse.json({ error: "That email is already in use" }, { status: 400 });
    }
  }

  if (wantsEmailChange && email) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.updateUser({ email });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const updated = await prisma.user.update({
    where: { id: session.id },
    data: {
      ...(name !== undefined && name.length > 0 && { name }),
      ...(email !== undefined && { email: email || existing.email }),
      ...(avatarUrl !== undefined && { avatarUrl }),
    },
    select: { id: true, name: true, email: true, role: true, teamId: true, avatarUrl: true },
  });

  return NextResponse.json({ user: updated });
}


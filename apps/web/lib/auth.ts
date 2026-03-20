import bcrypt from "bcryptjs";
import { prisma } from "./db";
import { createSupabaseServerClient } from "./supabase/server";

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: string;
  teamId: string | null;
};

export async function getSession(): Promise<SessionUser | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;

  // Map Supabase auth user -> app user row (by authUserId).
  const user = await prisma.user.findUnique({
    where: { authUserId: data.user.id },
    select: { id: true, email: true, name: true, role: true, teamId: true },
  });
  return user ?? null;
}

export async function destroySession() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

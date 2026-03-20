import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password } = body as { email?: string; password?: string };

    if (!email?.trim() || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error || !data.user) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    // Ensure we have an app user row linked to Supabase auth user.
    const appUser =
      (await prisma.user.findUnique({
        where: { authUserId: data.user.id },
      })) ??
      (await prisma.user.create({
        data: {
          authUserId: data.user.id,
          email: data.user.email ?? email.trim().toLowerCase(),
          // NOTE: Name/role can be completed in onboarding if missing.
          name: data.user.user_metadata?.name ?? "New user",
          role: (data.user.user_metadata?.role === "boss" ? "boss" : "member") as "boss" | "member",
        },
      }));

    return NextResponse.json({
      user: {
        id: appUser.id,
        email: appUser.email,
        name: appUser.name,
        role: appUser.role,
        teamId: appUser.teamId,
      },
    });
  } catch (e) {
    console.error("Login error:", e);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}

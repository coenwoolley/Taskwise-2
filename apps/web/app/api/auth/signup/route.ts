import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password, name, role } = body as {
      email?: string;
      password?: string;
      name?: string;
      role?: string;
    };

    if (!email?.trim() || !password || !name?.trim()) {
      return NextResponse.json(
        { error: "Email, password, and name are required" },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        data: {
          name: name.trim(),
          role: role === "boss" ? "boss" : "member",
        },
      },
    });

    if (error || !data.user) {
      // If user already exists in Supabase, this is a clean message.
      return NextResponse.json({ error: error?.message ?? "Sign up failed" }, { status: 400 });
    }

    // Create linked app user row (id is internal; authUserId is Supabase UUID).
    const appUser = await prisma.user.create({
      data: {
        authUserId: data.user.id,
        email: email.trim().toLowerCase(),
        name: name.trim(),
        role: role === "boss" ? "boss" : "member",
      },
    });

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
    console.error("Signup error:", e);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}

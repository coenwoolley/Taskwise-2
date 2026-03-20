import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import Link from "next/link";
import { LayoutDashboard, Users, LogOut, ListChecks, UserRound, Mic } from "lucide-react";
import { Logo } from "@/components/Logo";
import { logout } from "@/app/actions";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <div className="min-h-screen bg-page">
      <div
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 50% -10%, rgba(23, 106, 229, 0.06), transparent 50%), radial-gradient(ellipse 60% 40% at 80% 50%, rgba(249, 239, 228, 0.8), transparent), radial-gradient(ellipse 50% 30% at 20% 80%, rgba(255,255,255,0.5), transparent)",
        }}
        aria-hidden
      />
      <header className="sticky top-0 z-50 header-bar backdrop-blur-md">
        <div className="relative z-10 max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <Logo href="/" />
          <nav className="flex items-center gap-1">
            <Link
              href="/dashboard"
              className="nav-link rounded-lg px-3 py-2 text-sm font-medium transition-colors flex items-center gap-2"
            >
              <LayoutDashboard className="w-4 h-4" />
              My to-dos
            </Link>
            {session.role === "boss" && (
              <Link
                href="/dashboard/meetings"
                className="nav-link rounded-lg px-3 py-2 text-sm font-medium transition-colors flex items-center gap-2"
              >
                <Mic className="w-4 h-4" />
                Meetings
              </Link>
            )}
            {session.role === "boss" && (
              <Link
                href="/team"
                className="nav-link rounded-lg px-3 py-2 text-sm font-medium transition-colors flex items-center gap-2"
              >
                <Users className="w-4 h-4" />
                Team progress
              </Link>
            )}
            {session.teamId && (
              <Link
                href="/teamspace"
                className="nav-link rounded-lg px-3 py-2 text-sm font-medium transition-colors flex items-center gap-2"
              >
                <ListChecks className="w-4 h-4" />
                Team tasks
              </Link>
            )}
            {session.role === "member" && session.teamId && (
              <Link
                href="/team"
                className="nav-link rounded-lg px-3 py-2 text-sm font-medium transition-colors flex items-center gap-2"
              >
                <Users className="w-4 h-4" />
                My team
              </Link>
            )}
            <Link
              href="/profile"
              className="nav-link rounded-lg px-3 py-2 text-sm font-medium transition-colors flex items-center gap-2"
            >
              <UserRound className="w-4 h-4" />
              Profile
            </Link>
            <form action={logout} className="inline">
              <button
                type="submit"
                className="nav-link rounded-lg px-3 py-2 text-sm font-medium transition-colors flex items-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                Log out
              </button>
            </form>
          </nav>
        </div>
      </header>
      <main className="relative z-10 max-w-5xl mx-auto px-6 py-8 sm:py-12">
        {children}
      </main>
    </div>
  );
}

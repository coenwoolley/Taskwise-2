import Link from "next/link";
import { Download, Users, LayoutDashboard, Shield, Mic2, CheckCircle2 } from "lucide-react";
import { Logo } from "@/components/Logo";
import { HeroPreview } from "@/components/HeroPreview";
import { getSession } from "@/lib/auth";
import { AboutPreview } from "@/components/AboutPreview";

export default async function MarketingPage() {
  const session = await getSession();
  return (
    <div className="min-h-screen bg-page">
      {/* Subtle background depth */}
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
          <Logo />
          <nav className="flex items-center gap-1">
            <a
              href="#about"
              className="nav-link rounded-lg px-3 py-2 text-sm font-medium transition-colors"
            >
              About
            </a>
            <Link
              href="/download"
              className="nav-link rounded-lg px-3 py-2 text-sm font-medium transition-colors"
            >
              Download
            </Link>
            {session ? (
              <>
                <Link
                  href="/dashboard"
                  className="nav-link rounded-lg px-3 py-2 text-sm font-medium transition-colors flex items-center gap-2"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  My to-dos
                </Link>
                {session.role === "boss" && (
                  <Link
                    href="/team"
                    className="nav-link rounded-lg px-3 py-2 text-sm font-medium transition-colors flex items-center gap-2"
                  >
                    <Users className="w-4 h-4" />
                    Team
                  </Link>
                )}
                <Link
                  href="/dashboard"
                  className="btn btn-primary ml-1 text-sm"
                >
                  Dashboard
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="nav-link rounded-lg px-3 py-2 text-sm font-medium transition-colors"
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  className="btn btn-primary ml-1 text-sm"
                >
                  Get started
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="relative z-10">
        {/* Hero */}
        <section className="max-w-5xl mx-auto px-6 pt-16 pb-12 sm:pt-24 sm:pb-16 md:pt-28 md:pb-20 text-center">
          <h1 className="hero-title text-4xl tracking-tight text-default leading-tighter sm:text-5xl md:text-6xl lg:text-7xl mb-6">
            Where to-dos
            <br />
            go to get done
          </h1>
          <p className="text-lg sm:text-xl text-muted max-w-2xl mx-auto mb-10 sm:mb-12 leading-relaxed">
            Skip the chaos: Taskwise listens to your virtual meetings, turns talk into clear to-dos, sends them out to the right people, and keeps following up until the work is actually done.
          </p>
          <div className="flex flex-wrap gap-3 justify-center mb-14 sm:mb-16">
            <Link
              href="/signup"
              className="btn btn-primary text-base px-6 py-3.5 font-semibold"
            >
              Start for free
            </Link>
            <Link
              href="/download"
              className="btn btn-outline text-base px-6 py-3.5 gap-2 font-medium"
            >
              <Download className="w-4 h-4" />
              Get the agent
            </Link>
          </div>
          <div className="flex justify-center">
            <HeroPreview />
          </div>
        </section>

        {/* About - simple explanation for first-time visitors */}
        <section id="about" className="max-w-6xl mx-auto px-6 pb-16 sm:pb-20 md:pb-24">
          <div className="max-w-3xl mx-auto text-center mb-10 sm:mb-12">
            <h2 className="text-3xl font-bold tracking-tight text-default sm:text-4xl mb-4">
              What Taskwise does, in plain language
            </h2>
            <p className="text-lg text-muted leading-relaxed">
              Taskwise is like a careful note-taker that sits quietly in your online meetings.
              It writes down who promised to do what, automatically sends those to-dos to each
              person, and gives team leads a clear view of what&apos;s moving and what needs attention.
            </p>
          </div>

          <div className="grid gap-10 lg:gap-14 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] items-start">
            <div className="space-y-6">
              <div className="card p-6 sm:p-7 bg-[var(--surface)]">
                <div className="flex items-start gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-[var(--accent)]/10 flex items-center justify-center">
                    <Mic2 className="w-5 h-5 text-accent" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg text-default mb-1.5">
                      During your meeting
                    </h3>
                    <p className="text-muted text-sm leading-relaxed">
                      Turn on the Taskwise meeting agent in your browser. It listens quietly and
                      focuses only on the moments where work is agreed: &quot;I&apos;ll take that,&quot;
                      &quot;Can you own this?&quot;, &quot;Let&apos;s do it next week.&quot;
                    </p>
                  </div>
                </div>
              </div>

              <div className="card p-6 sm:p-7 bg-[var(--surface)]">
                <div className="flex items-start gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-[var(--accent)]/10 flex items-center justify-center">
                    <CheckCircle2 className="w-5 h-5 text-accent" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg text-default mb-1.5">
                      After the call, nothing is lost
                    </h3>
                    <p className="text-muted text-sm leading-relaxed">
                      Taskwise turns talk into written to-dos: who is responsible, what they need
                      to do, and when it should happen. Then it shares those tasks with each person
                      so nobody has to copy notes or send recap emails.
                    </p>
                  </div>
                </div>
              </div>

              <div className="card p-6 sm:p-7 bg-[var(--surface)]">
                <div className="flex items-start gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-[var(--accent)]/10 flex items-center justify-center">
                    <LayoutDashboard className="w-5 h-5 text-accent" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg text-default mb-1.5">
                      Leads and managers see real progress
                    </h3>
                    <p className="text-muted text-sm leading-relaxed">
                      Teammates get their own checklists and automatic follow-ups. Leads get a clean,
                      shared picture of what&apos;s done, what&apos;s late, and what might be stuck, with
                      Taskwise handling the nudges and reminders instead of long email threads.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <AboutPreview />
          </div>
        </section>

        {/* Features - stronger section heading */}
        <section className="max-w-6xl mx-auto px-6 py-20 sm:py-28">
          <h2 className="text-3xl font-bold tracking-tight text-default text-center sm:text-4xl mb-4">
            To-dos get messy.
            <br />
            <span className="text-accent">Taskwise doesn&apos;t.</span>
          </h2>
          <p className="text-muted text-center max-w-xl mx-auto mb-16 sm:mb-20 text-lg">
            One place for your tasks, your team&apos;s progress, and your lead&apos;s visibility—without the learning curve.
          </p>
          <div className="grid sm:grid-cols-3 gap-6 lg:gap-8">
            <div className="card p-6 sm:p-7 bg-[var(--surface)]">
              <div className="w-12 h-12 rounded-xl bg-[var(--accent)]/10 flex items-center justify-center mb-5">
                <LayoutDashboard className="w-6 h-6 text-accent" />
              </div>
              <h3 className="font-semibold text-lg text-default mb-2.5">
                Your to-dos, everywhere
              </h3>
              <p className="text-muted text-sm leading-relaxed">
                Sign in once. All tasks from the AI agent live in your account so you can view and edit them on any device.
              </p>
            </div>
            <div className="card p-6 sm:p-7 bg-[var(--surface)]">
              <div className="w-12 h-12 rounded-xl bg-[var(--accent)]/10 flex items-center justify-center mb-5">
                <Users className="w-6 h-6 text-accent" />
              </div>
              <h3 className="font-semibold text-lg text-default mb-2.5">
                Team progress at a glance
              </h3>
              <p className="text-muted text-sm leading-relaxed">
                Team leads see who&apos;s working on what, what&apos;s done, and what&apos;s stuck—without chasing updates.
              </p>
            </div>
            <div className="card p-6 sm:p-7 bg-[var(--surface)]">
              <div className="w-12 h-12 rounded-xl bg-[var(--accent)]/10 flex items-center justify-center mb-5">
                <Shield className="w-6 h-6 text-accent" />
              </div>
              <h3 className="font-semibold text-lg text-default mb-2.5">
                Secure and private
              </h3>
              <p className="text-muted text-sm leading-relaxed">
                Your data stays yours. Boss view is limited to your team only.
              </p>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="max-w-3xl mx-auto px-6 py-20 sm:py-28 text-center">
          <h2 className="text-2xl font-bold text-default mb-3 sm:text-3xl">
            Ready to get started?
          </h2>
          <p className="text-muted mb-8 text-lg">
            Create a free account, then add the Taskwise meeting agent in your browser. Your meeting to-dos will sync here automatically.
          </p>
          <div className="flex flex-wrap gap-4 justify-center">
            <Link href="/signup" className="btn btn-primary px-6 py-3.5 font-semibold">
              Start for free
            </Link>
            <Link
              href="/login"
              className="btn btn-ghost px-6 py-3.5 text-muted nav-link"
            >
              I already have an account
            </Link>
          </div>
        </section>
      </main>

      <footer className="relative z-10 py-8 footer-bar">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted">
          <span>Taskwise · Powered by MindStudio</span>
          <div className="flex gap-6">
            <Link href="/download" className="footer-link transition-colors">Download</Link>
            <Link href="/login" className="footer-link transition-colors">Log in</Link>
            <Link href="/signup" className="footer-link transition-colors">Sign up</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

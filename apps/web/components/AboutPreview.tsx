"use client";

import { Bell, ListChecks, UserCircle2 } from "lucide-react";
import { useState } from "react";

type View = "team" | "my" | "reminders";

const teamRows = [
  { name: "Alex (Design)", status: "On track", color: "text-emerald-500", pill: "3 open · 5 done" },
  { name: "Jordan (Engineering)", status: "Needs attention", color: "text-amber-500", pill: "2 blocked · 4 in progress" },
  { name: "Priya (Marketing)", status: "Catching up", color: "text-sky-500", pill: "1 due today · 6 scheduled" },
];

export function AboutPreview() {
  const [view, setView] = useState<View>("team");

  return (
    <div className="hero-preview about-preview" aria-hidden>
      <div className="hero-preview-chrome flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="hero-preview-dots">
            <span />
            <span />
            <span />
          </div>
          <span className="hero-preview-label">Taskwise · Team view</span>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full bg-[var(--surface)] px-2 py-1 text-[11px] text-muted">
          <Bell className="w-3 h-3 text-accent" />
          Smart reminders on
        </div>
      </div>

      <div className="p-3 sm:p-4 bg-[var(--surface)]/90 rounded-b-2xl border border-[var(--border)] border-t-0">
        <div className="inline-flex gap-1 rounded-full bg-[color-mix(in_oklab,var(--surface) 92%,var(--accent))] p-1 mb-3">
          <button
            type="button"
            onClick={() => setView("team")}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              view === "team" ? "bg-[var(--bg)] text-default shadow-sm" : "text-muted hover:text-default"
            }`}
          >
            Team
          </button>
          <button
            type="button"
            onClick={() => setView("my")}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              view === "my" ? "bg-[var(--bg)] text-default shadow-sm" : "text-muted hover:text-default"
            }`}
          >
            My to-dos
          </button>
          <button
            type="button"
            onClick={() => setView("reminders")}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              view === "reminders" ? "bg-[var(--bg)] text-default shadow-sm" : "text-muted hover:text-default"
            }`}
          >
            Reminders
          </button>
        </div>

        {view === "team" && (
          <div className="space-y-2.5">
            {teamRows.map((row) => (
              <div
                key={row.name}
                className="flex items-center justify-between gap-3 rounded-xl bg-[var(--bg)]/80 px-3.5 py-2.5"
              >
                <div className="flex items-center gap-2.5">
                  <UserCircle2 className="w-6 h-6 text-muted" />
                  <div>
                    <div className="text-[13px] font-medium text-default">{row.name}</div>
                    <div className={`text-[11px] ${row.color}`}>{row.status}</div>
                  </div>
                </div>
                <div className="text-[11px] text-muted bg-[var(--surface)] px-2 py-1 rounded-full">
                  {row.pill}
                </div>
              </div>
            ))}
          </div>
        )}

        {view === "my" && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-3 rounded-xl bg-[var(--bg)]/80 px-3.5 py-2.5">
              <div className="flex items-center gap-2.5">
                <ListChecks className="w-5 h-5 text-accent" />
                <div>
                  <div className="text-[13px] font-medium text-default">Today&apos;s focus</div>
                  <div className="text-[11px] text-muted">
                    Tasks sent from yesterday&apos;s meeting · We&apos;ll remind you if anything slips.
                  </div>
                </div>
              </div>
              <span className="text-[11px] text-muted">3 of 5 done</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-[11px]">
              <div className="rounded-lg bg-[var(--bg)]/80 px-3 py-2">
                <div className="text-muted mb-1">From last meeting</div>
                <div className="text-default font-medium">Finish Q2 roadmap draft</div>
              </div>
              <div className="rounded-lg bg-[var(--bg)]/80 px-3 py-2">
                <div className="text-muted mb-1">For your lead</div>
                <div className="text-default font-medium">Status update before Friday</div>
              </div>
            </div>
          </div>
        )}

        {view === "reminders" && (
          <div className="space-y-2.5 text-[11px]">
            <div className="rounded-xl bg-[var(--bg)]/80 px-3.5 py-2.5 flex items-start gap-2.5">
              <Bell className="w-4 h-4 text-accent mt-[2px]" />
              <div>
                <div className="text-default font-medium">Automatic follow-up sent</div>
                <div className="text-muted">
                  Alex hasn&apos;t checked off &quot;Ship landing page&quot; yet. Taskwise reminded them,
                  and added a short update request to today&apos;s standup.
                </div>
              </div>
            </div>
            <div className="rounded-xl bg-[var(--bg)]/80 px-3.5 py-2.5">
              <div className="flex items-center justify-between mb-1">
                <span className="text-default font-medium">Upcoming this week</span>
                <span className="text-muted">4 items</span>
              </div>
              <div className="flex justify-between text-muted">
                <span>2 automatic owner reminders</span>
                <span>2 manager check-ins queued</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}


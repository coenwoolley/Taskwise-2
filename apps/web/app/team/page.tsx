import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { CreateTeamForm } from "./CreateTeamForm";
import { JoinTeamForm } from "./JoinTeamForm";
import { TeamProgress } from "./TeamProgress";

export default async function TeamPage() {
  const session = await getSession();
  if (!session) return null;

  const team =
    session.role === "boss"
      ? await prisma.team.findUnique({
          where: { bossId: session.id },
          include: {
            members: { select: { id: true, name: true, email: true } },
          },
        })
      : session.teamId
        ? await prisma.team.findUnique({
            where: { id: session.teamId },
            select: { id: true, name: true, inviteCode: true },
          })
        : null;

  if (session.role === "boss") {
    if (!team) {
      return (
        <div>
          <h1 className="text-2xl font-bold mb-2 text-[var(--text)]">Team progress</h1>
          <p className="text-[var(--text-muted)] mb-8">
            Create a team to invite members and see their to-do progress.
          </p>
          <CreateTeamForm />
        </div>
      );
    }
    return (
      <div>
        <h1 className="text-2xl font-bold mb-2 text-[var(--text)]">{team.name}</h1>
        <p className="text-[var(--text-muted)] mb-8">
          Invite code: <code className="mono bg-[var(--surface)] px-2 py-1 rounded">{team.inviteCode}</code>
        </p>
        <TeamProgress />
      </div>
    );
  }

  if (!team) {
    return (
      <div>
        <h1 className="text-2xl font-bold mb-2 text-[var(--text)]">Join a team</h1>
        <p className="text-[var(--text-muted)] mb-8">
          Enter the invite code from your team lead to join.
        </p>
        <JoinTeamForm />
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-2 text-[var(--text)]">My team</h1>
      <p className="text-[var(--text-muted)] mb-8">
        You&apos;re in <strong>{team.name}</strong>. Your team lead can see your to-do progress here.
      </p>
      <div className="card p-6">
        <p className="text-[var(--text-muted)]">
          Team: <strong className="text-[var(--text)]">{team.name}</strong>
        </p>
        <p className="text-sm text-[var(--text-muted)] mt-2">
          Add and complete to-dos in your dashboard—they&apos;re visible to your team lead on this page.
        </p>
      </div>
    </div>
  );
}

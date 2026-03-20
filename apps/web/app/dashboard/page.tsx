import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { TodoList } from "./TodoList";
import { JoinTeamForm } from "@/app/team/JoinTeamForm";

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) return null;

  const todos = await prisma.todo.findMany({
    where: { userId: session.id },
    orderBy: [{ status: "asc" }, { dueDate: "asc" }, { createdAt: "desc" }],
  });

  const serialized = todos.map((t) => ({
    ...t,
    dueDate: t.dueDate?.toISOString() ?? null,
    createdAt: t.createdAt.toISOString(),
  }));

  return (
    <div>
      {/* Hero-style section matching marketing page */}
      <section className="mb-10 sm:mb-14">
        <h1 className="hero-title text-3xl tracking-tight text-default leading-tighter sm:text-4xl md:text-5xl mb-3">
          Your to-dos
        </h1>
        <p className="text-lg text-muted max-w-2xl">
          Hi, {session.name}. Tasks from the MindStudio AI agent will appear here. Add your own below or mark items done—your team lead will see when you complete them.
        </p>
      </section>

      {session.role === "member" && !session.teamId && (
        <section className="card p-6 sm:p-8 mb-10 bg-[var(--surface)]">
          <h2 className="text-2xl font-bold text-default mb-3">Join your team</h2>
          <p className="text-muted mb-6">
            Paste the invite code your boss gives you. Once you join, they’ll be able to track your progress.
          </p>
          <JoinTeamForm />
        </section>
      )}

      {/* Main todo list - primary focus */}
      <section className="card p-6 sm:p-8 bg-[var(--surface)]">
        <TodoList initialTodos={serialized} />
      </section>
    </div>
  );
}

import Link from "next/link";
import { Download, ArrowLeft, Clock } from "lucide-react";
import { Logo } from "@/components/Logo";

const AGENT_DOWNLOAD_URL = "/taskwise-extension.zip";

export default function DownloadPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)]">
      <header className="sticky top-0 z-50 bg-[var(--bg)]/95 backdrop-blur-sm border-b border-[var(--border)]">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <Logo />
          <nav className="flex items-center gap-2">
            <Link href="/download" className="btn btn-ghost">Download</Link>
            <Link href="/login" className="btn btn-ghost">Log in</Link>
            <Link href="/signup" className="btn btn-primary">Get started</Link>
          </nav>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-16 sm:py-24">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-[var(--text-muted)] hover:text-[var(--text)] mb-12 text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to home
        </Link>

        {AGENT_DOWNLOAD_URL ? (
          <div className="card p-10 text-center bg-[var(--surface)]">
            <div className="w-14 h-14 rounded-xl bg-[var(--accent)]/10 flex items-center justify-center mx-auto mb-6">
              <Download className="w-7 h-7 text-[var(--accent)]" />
            </div>
            <h1 className="text-2xl font-bold mb-3 text-[var(--text)]">Download the Taskwise Meeting Agent</h1>
            <p className="text-[var(--text-muted)] mb-8">
              Get the AI agent on MindStudio to capture and organize your to-dos in natural language. They’ll sync to your account here.
            </p>
            <a
              href={AGENT_DOWNLOAD_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary gap-2"
            >
              <Download className="w-4 h-4" />
              Download Taskwise Meeting Agent (.zip)
            </a>
          </div>
        ) : (
          <div className="card p-10 text-center bg-[var(--surface)]">
            <div className="w-14 h-14 rounded-xl bg-[var(--accent)]/10 flex items-center justify-center mx-auto mb-6">
              <Clock className="w-7 h-7 text-[var(--accent)]" />
            </div>
            <h1 className="text-2xl font-bold mb-3 text-[var(--text)]">Download coming soon</h1>
            <p className="text-[var(--text-muted)] mb-8">
              The Taskwise AI agent for MindStudio is still in the works. Check back here soon—when it’s ready, you’ll be able to download it from this page and sync your to-dos to your account.
            </p>
            <p className="text-sm text-[var(--text-muted)]">
              In the meantime, you can{" "}
              <Link href="/signup" className="text-[var(--accent)] hover:underline font-medium">create an account</Link>
              {" "}and start adding to-dos from the dashboard.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Taskwise | AI-Powered To-Do & Team Progress",
  description: "Download the MindStudio AI agent. Manage your to-dos, sync across devices, and let your team lead track progress.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

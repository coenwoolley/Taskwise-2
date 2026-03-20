# Taskwise

A marketing site and web app for your MindStudio AI to-do agent. Users can create accounts, manage to-dos, and team leads can view their team’s progress.

## Features

- **Marketing page** – Landing page with download CTA for your MindStudio agent
- **Accounts** – Sign up / log in with email and password
- **My to-dos** – Add, edit, complete, and delete to-dos on the dashboard
- **Teams** – Team leads create a team and get an invite code; members join with the code
- **Team progress** – Bosses see all team members and their to-dos (pending vs done)

## Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Database**

   A SQLite file is used by default. Create it and run migrations:

   ```bash
   npx prisma generate
   npx prisma db push
   ```

3. **Run the app**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Environment

Copy `.env.example` to `.env` if you need to change anything. Default:

- `DATABASE_URL="file:./dev.db"` – SQLite database path

## Logo

The site uses a **Taskwise** wordmark with a sparkles icon by default. To use your own logo:

1. Add your image as `public/logo.png` or `public/logo.svg`.
2. In `components/Logo.tsx`, set `HAS_LOGO_IMAGE = true` and, if using SVG, change the `src` to `"/logo.svg"` (and use a sensible `width`/`height` or layout for SVGs).

## Updating the download link

On the marketing page, the “Download from MindStudio” button points to `https://mindstudio.ai`. Replace that link in `app/page.tsx` with your actual MindStudio agent URL when you have it.

## Roles

- **Team member** – Can join one team via invite code, manage their own to-dos; their progress is visible to their team lead.
- **Team lead / Boss** – Can create a team, share the invite code, and view the “Team progress” page with all members and their to-dos.

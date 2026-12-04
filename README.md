# Veltrix AI

Build AI agents by dragging "brains" onto a canvas, then chat with the agent you built.
Stack: Next.js 14 · TypeScript · Tailwind · React Flow · Supabase (Auth + Postgres + RLS) · Anthropic API.

## What is real, what is not
- **Real:** auth, database + RLS, agent builder, preview chat with tool-calling, assistant, workflows, history, settings, encrypted webhook integrations.
- **Ready brains:** Calculator, Memory, API Connector, Web Scraper, and all "skill" brains (Coding, Writing, Translation, ...).
- **Demo until you add a key:** Web Research (needs `TAVILY_API_KEY`).
- **Needs setup (clearly labelled in the UI, not faked):** Email, Browser, File/PDF/Image, Image Generation, Drive/Sheets/Calendar, Database, Knowledge Base, Code Execution (needs an isolated sandbox like E2B), Automation. OAuth integrations (Gmail, Drive, Notion, GitHub, Outlook, Teams) need you to register OAuth apps.
- **Not included yet:** Stripe billing, file uploads, OAuth flows. Plans/limits are enforced in the database, upgrades are manual (`update profiles set plan='pro'`).

## 1. Run locally
```bash
npm install
cp .env.example .env.local     # fill in values (see below)
npm run dev                    # http://localhost:3000
```

## 2. Supabase
1. Create a project at supabase.com.
2. SQL Editor → paste `supabase/schema.sql` → Run.
3. Settings → API: copy the Project URL and `anon` key into `.env.local`.
4. Authentication → URL Configuration: Site URL = your site (e.g. `http://localhost:3000`), add redirect URL `http://localhost:3000/auth/callback` (and your Vercel URL later).

## 3. Google sign-in
1. console.cloud.google.com → APIs & Services → Credentials → Create OAuth client ID (Web).
2. Authorized redirect URI: `https://YOUR-PROJECT.supabase.co/auth/v1/callback`.
3. Supabase → Authentication → Providers → Google → paste Client ID + Secret → enable.

## 4. Anthropic
Create a key at console.anthropic.com and set `ANTHROPIC_API_KEY` (server-only). Set `ANTHROPIC_MODEL` if you want a different default. Model ids in the builder dropdown are in `src/components/AgentBuilder.tsx`.

## 5. Encryption key
`openssl rand -hex 32` → `ENCRYPTION_KEY`. Integration URLs are AES-256-GCM encrypted before storage.

## 6. GitHub → Vercel
```bash
git init && git add . && git commit -m "Veltrix AI"
git branch -M main
git remote add origin https://github.com/YOU/veltrix-ai.git
git push -u origin main
```
vercel.com → Add New Project → import the repo → add every variable from `.env.example` → Deploy.
Then add your `https://your-app.vercel.app/auth/callback` to Supabase redirect URLs and set `NEXT_PUBLIC_SITE_URL`.
(GitHub Pages cannot run this app; it needs a server.)

## Security notes
RLS on every table · API keys only on the server · zod validation · per-user rate limit (in-memory; use Upstash Redis for multi-instance production) · SSRF guard on fetch tools · no code execution on the web server.

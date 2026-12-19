<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

<!-- AGENT-MEMORY:BEGIN -->
- Frontend is pure HTML/CSS + jQuery 3.7.1 + AJAX (`$.ajax`) in `public/` (`index.html`, `login.html`, `produksi.html`, `js/api.js`, `js/admin.js`, `js/produksi.js`, `css/styles.css`).
- Backend is an Express REST API mounted at `api/index.ts` for Vercel Serverless (`server/app.ts`, `server/routes/*`, `server/lib/*`) with local dev entrypoint `server/dev.ts`.
- Database is Neon PostgreSQL via Prisma (`prisma/schema.prisma`, `DATABASE_URL`), with automatic in-memory fallback demo data (`server/lib/fallback-data.ts`) when `DATABASE_URL` is unconfigured.
<!-- AGENT-MEMORY:END -->

# Lornet

Lornet is a Vite and React project hub hosted on GitHub Pages. Supabase provides shared email/password accounts, project data, admin roles, activity logs, bookmarks, and realtime updates.

## Local development

1. Copy `.env.example` to `.env.local`.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from the Supabase project.
3. Run `npm install` and `npm run dev`.

The publishable key is designed for browser use. Database access is protected by the policies in `supabase/migrations/20270101000000_lornet_backend.sql`; never add a service-role key to the frontend.

## Supabase setup

The Supabase project is connected to this GitHub repository. The migration in `supabase/migrations/` creates the shared tables and access policies and seeds the initial project list. Merging it to `main` applies it to the production database.

In Supabase, set **Authentication → URL Configuration → Site URL** and add `https://swisdev.github.io/lornetweb/` to the redirect URLs so email confirmation returns to Lornet.

The account `lolfaw99@gmail.com` receives Owner permissions based on the authenticated email claim. Create that account through Lornet’s sign-up form after the migration is applied. The old browser-local account cannot be migrated; its password hash is not a Supabase account.

## Build and deploy

`npm run build` creates the static app in `dist/`. GitHub Actions publishes that folder to GitHub Pages on pushes to `main`.

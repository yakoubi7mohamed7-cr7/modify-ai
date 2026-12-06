# MOODIFY AI — Intelligent Music Analysis & Immersive Experience Platform

MOODIFY AI transforms listening into an interactive emotional and musical intelligence experience. Search official music catalogs, stream authorized previews, run multimodal Gemini AI audio analysis, explore reactive mood visualizations, and track daily listening patterns with scheduled reports.

## Architecture Overview

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Recharts, Lucide React, and HTML5 Canvas + Web Audio API (`AnalyserNode`) visualizations.
- **Backend**: Node.js + Express (`server.ts`) serving Vite in development and static assets in production, with a strict SSRF-safe allowlisted audio preview proxy for CORS-clean Web Audio spectrum analysis.
- **Database**: PostgreSQL (Cloud SQL) managed via Drizzle ORM (`src/db/schema.ts`, `src/db/index.ts`).
- **Authentication**: Firebase Authentication (Google Sign-In + optional Email/Password) verified on every protected API endpoint via `firebase-admin`.
- **AI Engine**: `@google/genai` (`gemini-4-hydrogen`) running server-side to inspect audio previews and structured musical traits (mood, 0–100 energy score, BPM tempo, rhythm, danceability, acousticness, vocal intensity, and recommendations).
- **Music Catalog**: Legal iTunes Search API & Top Songs RSS feed providing official 30-second audio previews and Apple Music catalog links.

## Environment Variables

Configure these in `.env` (or in AI Studio **Settings > Secrets**):

- `GEMINI_API_KEY`: Required for live multimodal AI audio analysis and daily mood report summaries. When omitted, real AI calls do not run and users can explicitly opt into Demo Mode (marked clearly as catalog genre estimates).
- `APP_URL`: Application base URL.
- `SQL_HOST`, `SQL_DB_NAME`, `SQL_USER`, `SQL_PASSWORD`, `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD`: PostgreSQL connection details (automatically injected in Cloud SQL environments).

## Scripts

- `npm run dev` — Starts the full-stack Express + Vite dev server on port 3000.
- `npm run build` — Compiles the Vite production frontend bundle into `dist/`.
- `npm run start` — Starts the production server (`node server.ts`).
- `npm run lint` — Runs TypeScript type-checking (`tsc --noEmit`).

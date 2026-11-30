# Pleadings — Real cases. Told like stories.

A modern Next.js 16 + React 19 + TypeScript + Tailwind CSS application bringing Indian landmark legal judgments into humanized, verifiable English narratives with zero AI hallucination.

## Features

- **Editorial Story Engine**: Landmark cases structured into The 60-Second Verdict, 3-Act Narrative (Dispute, Decision, Impact), and full court dossiers.
- **Zero-Hallucination OCR Ingestion Pipeline**: Ingests official Supreme Court PDF judgments, extracts structured ratio decidendi, and strictly validates all quotes and numbers against original judgment text.
- **Catalog Blurb & Timeline Integration**: Direct fields for quick reels/search cards and chronological evolution.
- **Curated Legal Catalog**: Filter by 8 core categories (Constitutional, Criminal, Family, Civil, Property, Consumer, Service, Commercial) with search, sorting, and situation discovery cards.
- **Personal Library**: Offline reading list saved to localStorage with bookmark counters and WhatsApp sharing.
- **Backoffice Editor Studio**: Drag-and-drop PDF ingestion, live quote verification scoring, draft/publish lifecycle with reviewing advocate signoff.
- **Hybrid Data Layer**: Real-time Supabase PostgreSQL integration (`cases` table with `data` JSONB) with local in-memory pre-seeded fallback containing 9 verified landmark judgments.

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **UI Library**: React 19
- **Styling**: Tailwind CSS v4 + Newsreader Serif & Inter Sans typography
- **Database**: Supabase PostgreSQL / in-memory fallback
- **Validation**: Zod & custom verbatim quote verification
- **Deployment**: Vercel

## Environment Variables

Copy `.env.example` to `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```

If Supabase credentials are not provided, the app runs smoothly with the pre-seeded verified landmark judgments.

## Running Locally

```bash
npm install
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) or [http://localhost:3001](http://localhost:3001).

## Testing

```bash
npm test
```
Runs the strict evidence and quote-matching unit tests.

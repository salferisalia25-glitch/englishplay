# English Play — FKIP PBI UNSUB

Full-stack interactive educational game platform built with **Next.js (App Router)**, **React**, **TypeScript**, **Tailwind CSS**, and **Supabase**.

## Features

- **Google Sites Visual Parity**
  - Bright yellow announcement bar (`#FFEB00`) with configurable **Whatsapp Admin** button (env var or Supabase `app_settings`).
  - Sticky dark charcoal header (`#222222`) with hamburger menu toggle and live instant search across title, topic, and grade level.
  - Slide-out dark drawer with **Home**, expandable **Our Product** accordion (`TK / Kindergarten`, `SD / Elementary School`, `SMP / Junior High School`), **Our Team**, **Make Your Own Game**, **Leaderboard**, and **Teacher Dashboard / Login**.
  - Vibrant kid-friendly hero section: **"ENGLISH PLAY — FUN ENGLISH SITES"**.
  - Full-width rounded teal/blue level CTAs optimized for both mobile phones and classroom Interactive Flat Panels (IFP) / Smartboards.
  - Footer attribution: `FKIP PBI UNSUB @2026`.
- **Live Split-Screen Classroom Games** (`/play/[id]`)
  - Flagship **Time Race (Telling Time & Pronouns)** with 40 seeded questions (20 quiz/pronoun + 20 interactive analog clock challenges).
  - Customize **Team A (Red / Left)** and **Team B (Blue / Right)** names.
  - Mode selector: **All Questions**, **Multiple Choice Speed Quiz**, **Interactive Analog Clock (Drag-and-Drop / Nudge)**.
  - Question count selector: **10**, **20**, or **40**.
  - Live timer, streaks, keyboard shortcuts (`A/S/D/F` vs `J/K/L/;`), Web Audio sound effects toggle, confetti victory screen, and automatic Supabase `game_sessions` leaderboard saving.
- **Game Builder Wizard** (`/builder`)
  - Teachers and students can create custom games (level, topic, game type, cover image upload to Supabase Storage `game-assets`, multiple-choice/pronoun/analog clock questions) and save directly to Supabase.
- **Product Descriptions & Detail Pages** (`/products`, `/games/[id]`)
  - Clean modal and dedicated detail page with learning objectives, target grade, how to play, curriculum tags, recent match scores, and **Play Now**.

## Environment Variables

Copy `.env.example` to `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY
NEXT_PUBLIC_WHATSAPP_ADMIN=6281234567890
NEXT_PUBLIC_WHATSAPP_MESSAGE=Halo Admin English Play FKIP PBI UNSUB!
```

## Development

```bash
npm install
npm run dev
```

Build & type-check:

```bash
npm run typecheck
npm run build
```

## Supabase Tables

- `profiles` (linked to `auth.users`, role: `teacher` | `admin` | `student`)
- `levels` (`tk`, `sd`, `smp`)
- `games` (`time_race` | `quiz` | `clock`, `config` jsonb, `is_published`)
- `questions` (`mcq`, `pronoun`, `clock`, `fill_blank`, `pair`)
- `game_sessions` (classroom split-screen leaderboard)
- `team_members` (`Our Team` page)
- `app_settings` (configurable public WhatsApp Admin number/message)
- Storage bucket: `game-assets` (public read, owner-scoped authenticated uploads)

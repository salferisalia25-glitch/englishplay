import Link from "next/link";
import {
  Play,
  Sparkles,
  ChevronRight,
  Baby,
  BookOpen,
  GraduationCap,
  Clock,
  Trophy,
  Users,
} from "lucide-react";
import { getPublishedGames } from "@/lib/data";
import { GameCard } from "@/components/GameCard";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const games = await getPublishedGames();
  const timeRaceGame =
    games.find((g) => g.game_type === "time_race") ?? games[0] ?? null;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 sm:pt-8">
      {/* Hero Banner — Bright, Playful, Kid-Friendly */}
      <section className="relative overflow-hidden rounded-[2rem] border-2 border-sky-200/80 bg-gradient-to-br from-sky-400 via-cyan-300 to-yellow-200 shadow-xl">
        <img
          src="/images/hero-english-play.jpg"
          alt="Diverse Indonesian children learning English happily with an alarm clock, ABC blocks, and picture books"
          className="h-[340px] w-full object-cover object-right sm:h-[420px] lg:h-[460px]"
        />
        {/* Gentle readability scrim on the left side */}
        <div className="absolute inset-0 bg-gradient-to-r from-sky-900/75 via-sky-800/40 to-transparent sm:from-sky-900/65 sm:via-sky-800/25" />

        <div className="absolute inset-0 flex flex-col justify-center px-6 py-8 sm:px-10 lg:max-w-[60%] lg:px-14">
          <div className="inline-flex w-fit items-center gap-2 rounded-full bg-[#FFEB00] px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-[#1A1A1A] shadow-md sm:text-sm">
            <Sparkles className="h-4 w-4" />
            FKIP PBI UNSUB Interactive Hub
          </div>
          <h1 className="mt-4 font-display text-4xl font-bold leading-[1.08] tracking-tight text-white drop-shadow-[0_3px_10px_rgba(0,0,0,0.28)] sm:text-5xl lg:text-6xl">
            ENGLISH PLAY
          </h1>
          <p className="mt-2 font-display text-lg font-semibold uppercase tracking-[0.14em] text-[#FFEB00] drop-shadow sm:text-2xl">
            — Fun English Sites —
          </p>
          <p className="mt-3 max-w-md text-sm font-semibold leading-relaxed text-white/95 drop-shadow sm:text-base">
            Playful classroom games for Kindergarten, Elementary, and Junior
            High — built for phones, laptops, and Interactive Flat Panels (IFP).
          </p>

          {timeRaceGame && (
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href={`/play/${timeRaceGame.id}`}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#FFEB00] px-6 py-3 text-base font-extrabold text-[#1A1A1A] shadow-lg transition-transform hover:scale-[1.03] active:scale-95"
              >
                <Play className="h-5 w-5 fill-current" />
                Launch Time Race
              </Link>
              <Link
                href="/products"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full border-2 border-white bg-white/15 px-6 py-3 text-base font-bold text-white backdrop-blur-sm transition-colors hover:bg-white hover:text-sky-900"
              >
                Browse All Games
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Primary Full-Width Rounded Teal/Blue CTAs (Google Sites Parity + Smartboard Touch Targets) */}
      <section className="mx-auto mt-10 max-w-4xl" aria-label="Choose education level">
        <div className="mb-5 text-center">
          <h2 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            Choose Your Learning Level
          </h2>
          <p className="mt-1 text-sm font-medium text-slate-600 sm:text-base">
            Tap any grade level below to explore ready-to-play classroom games.
          </p>
        </div>

        <div className="flex flex-col gap-4">
          <Link
            href="/products?level=tk"
            className="group flex min-h-[72px] w-full items-center justify-between rounded-full bg-gradient-to-r from-teal-500 to-cyan-500 px-6 py-4 text-white shadow-lg shadow-teal-500/25 transition-all hover:scale-[1.015] hover:from-teal-600 hover:to-cyan-600 active:scale-[0.99] sm:px-8"
          >
            <span className="flex items-center gap-4">
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/20">
                <Baby className="h-6 w-6" />
              </span>
              <span className="text-left">
                <span className="block font-display text-xl font-bold sm:text-2xl">
                  Kindergarten (TK)
                </span>
                <span className="block text-xs font-semibold text-teal-50 sm:text-sm">
                  Colors, animals, counting &amp; first steps with clocks
                </span>
              </span>
            </span>
            <ChevronRight className="h-7 w-7 shrink-0 transition-transform group-hover:translate-x-1" />
          </Link>

          <Link
            href="/products?level=sd"
            className="group flex min-h-[72px] w-full items-center justify-between rounded-full bg-gradient-to-r from-sky-600 to-cyan-500 px-6 py-4 text-white shadow-lg shadow-sky-500/25 transition-all hover:scale-[1.015] hover:from-sky-700 hover:to-cyan-600 active:scale-[0.99] sm:px-8"
          >
            <span className="flex items-center gap-4">
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/20">
                <BookOpen className="h-6 w-6" />
              </span>
              <span className="text-left">
                <span className="block font-display text-xl font-bold sm:text-2xl">
                  Elementary School (SD)
                </span>
                <span className="block text-xs font-semibold text-sky-50 sm:text-sm">
                  Telling time, pronouns, daily routines &amp; team races
                </span>
              </span>
            </span>
            <ChevronRight className="h-7 w-7 shrink-0 transition-transform group-hover:translate-x-1" />
          </Link>

          <Link
            href="/products?level=smp"
            className="group flex min-h-[72px] w-full items-center justify-between rounded-full bg-gradient-to-r from-blue-600 to-teal-500 px-6 py-4 text-white shadow-lg shadow-blue-500/25 transition-all hover:scale-[1.015] hover:from-blue-700 hover:to-teal-600 active:scale-[0.99] sm:px-8"
          >
            <span className="flex items-center gap-4">
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/20">
                <GraduationCap className="h-6 w-6" />
              </span>
              <span className="text-left">
                <span className="block font-display text-xl font-bold sm:text-2xl">
                  Junior High School (SMP)
                </span>
                <span className="block text-xs font-semibold text-blue-50 sm:text-sm">
                  Grammar sprints, tenses, prepositions &amp; everyday idioms
                </span>
              </span>
            </span>
            <ChevronRight className="h-7 w-7 shrink-0 transition-transform group-hover:translate-x-1" />
          </Link>

          <Link
            href="/builder"
            className="group flex min-h-[72px] w-full items-center justify-between rounded-full border-2 border-[#0284C7] bg-gradient-to-r from-sky-50 via-cyan-50 to-yellow-50 px-6 py-4 text-sky-950 shadow-md transition-all hover:scale-[1.015] hover:border-sky-700 hover:shadow-lg active:scale-[0.99] sm:px-8"
          >
            <span className="flex items-center gap-4">
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#FFEB00] text-[#1A1A1A] shadow-sm">
                <Sparkles className="h-6 w-6" />
              </span>
              <span className="text-left">
                <span className="block font-display text-xl font-bold sm:text-2xl">
                  Try To Make Your Own Game!
                </span>
                <span className="block text-xs font-semibold text-slate-600 sm:text-sm">
                  Create custom quizzes &amp; save them straight to English Play
                </span>
              </span>
            </span>
            <ChevronRight className="h-7 w-7 shrink-0 text-sky-700 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </section>

      {/* Flagship Split-Screen Feature Highlight */}
      {timeRaceGame && (
        <section className="mt-14 overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-lg">
          <div className="grid items-center lg:grid-cols-12">
            <div className="relative aspect-[16/10] w-full overflow-hidden lg:col-span-6 lg:aspect-auto lg:h-full">
              <img
                src="/images/cover-time-race.jpg"
                alt="Red rocket and blue rocket racing toward a smiling analog clock"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="p-6 sm:p-10 lg:col-span-6">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-rose-700">
                <Clock className="h-3.5 w-3.5" />
                Live Split-Screen Classroom Mode
              </span>
              <h2 className="mt-3 font-display text-3xl font-bold text-slate-900 sm:text-4xl">
                {timeRaceGame.title}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-slate-600">
                Turn your classroom Smartboard into an exciting two-team race!
                Customize <strong className="text-red-600">Team A (Red)</strong>{" "}
                and <strong className="text-blue-600">Team B (Blue)</strong>,
                switch between Speed Quiz and Interactive Analog Clock hands,
                and celebrate winners with live leaderboards and sound effects.
              </p>

              <div className="mt-5 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-2xl bg-slate-50 p-3">
                  <Users className="mx-auto h-5 w-5 text-sky-600" />
                  <p className="mt-1 text-xs font-bold text-slate-800">
                    2 Teams Live
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-3">
                  <Clock className="mx-auto h-5 w-5 text-amber-500" />
                  <p className="mt-1 text-xs font-bold text-slate-800">
                    10 / 20 / 40 Qs
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-3">
                  <Trophy className="mx-auto h-5 w-5 text-emerald-600" />
                  <p className="mt-1 text-xs font-bold text-slate-800">
                    Leaderboard
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href={`/play/${timeRaceGame.id}`}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-gradient-to-r from-sky-600 to-teal-500 px-7 py-3 text-base font-extrabold text-white shadow-lg shadow-sky-500/25 transition-transform hover:scale-[1.03] active:scale-95"
                >
                  <Play className="h-5 w-5 fill-current" />
                  Start Split-Screen Game
                </Link>
                <Link
                  href={`/games/${timeRaceGame.id}`}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-full border-2 border-slate-200 bg-white px-6 py-3 text-sm font-bold text-slate-700 hover:border-sky-300 hover:bg-sky-50"
                >
                  Product Description
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Featured Published Games */}
      <section className="mt-14">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
              Featured Classroom Games
            </h2>
            <p className="mt-1 text-sm font-medium text-slate-600 sm:text-base">
              Live games powered directly by Supabase across TK, SD, and SMP.
            </p>
          </div>
          <Link
            href="/products"
            className="inline-flex items-center gap-1 text-sm font-extrabold text-sky-700 hover:underline"
          >
            See all {games.length} games
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {games.slice(0, 6).map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      </section>
    </div>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Play,
  Target,
  ListChecks,
  GraduationCap,
  Tag,
  Trophy,
  HelpCircle,
} from "lucide-react";
import { getGameById } from "@/lib/data";
import {
  formatGameTypeLabel,
  formatLevelBadge,
  getGameCoverFallback,
} from "@/lib/game-utils";
import { ShareGameButton } from "@/components/ShareGameButton";

export const dynamic = "force-dynamic";

interface GameDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function GameDetailPage({ params }: GameDetailPageProps) {
  const { id } = await params;
  const { game, questions, sessions } = await getGameById(id);

  if (!game) notFound();

  const badge = formatLevelBadge(game.levels?.slug);
  const coverSrc = getGameCoverFallback(game);
  const clockCount = questions.filter((q) => q.question_type === "clock").length;
  const quizCount = questions.length - clockCount;

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-6 sm:px-6 sm:pt-8">
      <Link
        href={
          game.levels?.slug ? `/products?level=${game.levels.slug}` : "/products"
        }
        className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-600 hover:text-sky-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to {game.levels?.name ?? "All"} Games
      </Link>

      {/* Hero Card */}
      <section className="mt-4 overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-xl">
        <div className="relative h-60 w-full overflow-hidden bg-sky-100 sm:h-80">
          <img
            src={coverSrc}
            alt={game.title}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/25 to-transparent" />
          <div className="absolute bottom-6 left-6 right-6">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full border px-3 py-1 text-xs font-extrabold ${badge.classes}`}
              >
                {badge.label}
              </span>
              <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-slate-800">
                {formatGameTypeLabel(game.game_type)}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FFEB00] px-3 py-1 text-xs font-extrabold text-[#1A1A1A]">
                <HelpCircle className="h-3.5 w-3.5" />
                {questions.length} Questions
              </span>
            </div>
            <h1 className="font-display text-3xl font-bold text-white drop-shadow sm:text-5xl">
              {game.config.emoji ? `${game.config.emoji} ` : ""}
              {game.title}
            </h1>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-6 border-b border-slate-100 pb-6 md:flex-row md:items-center">
            <p className="max-w-2xl text-base leading-relaxed text-slate-700 sm:text-lg">
              {game.description}
            </p>
            <div className="flex shrink-0 flex-wrap items-center gap-2.5">
              <ShareGameButton gameId={game.id} gameTitle={game.title} />
              <Link
                href={`/play/${game.id}`}
                className="inline-flex min-h-[56px] shrink-0 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-sky-600 to-teal-500 px-8 py-3.5 text-lg font-extrabold text-white shadow-lg shadow-sky-500/25 transition-transform hover:scale-[1.03] active:scale-95"
              >
                <Play className="h-5 w-5 fill-current" />
                Play Now
              </Link>
            </div>
          </div>

          {/* Info Grid */}
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-sky-100 bg-sky-50/70 p-4">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-sky-800">
                <GraduationCap className="h-4 w-4 text-sky-600" />
                Target Grade
              </div>
              <p className="mt-1.5 text-sm font-bold text-slate-900">
                {game.config.target_grade || badge.label}
              </p>
            </div>
            <div className="rounded-2xl border border-amber-100 bg-amber-50/70 p-4">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-800">
                <Tag className="h-4 w-4 text-amber-600" />
                Topic
              </div>
              <p className="mt-1.5 text-sm font-bold text-slate-900">
                {game.topic}
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-800">
                <HelpCircle className="h-4 w-4 text-emerald-600" />
                Question Bank
              </div>
              <p className="mt-1.5 text-sm font-bold text-slate-900">
                {quizCount} Quiz · {clockCount} Analog Clock
              </p>
            </div>
          </div>

          {/* Objectives & How to Play */}
          <div className="mt-8 grid gap-8 md:grid-cols-2">
            <div>
              <h2 className="flex items-center gap-2 font-display text-xl font-bold text-slate-900">
                <Target className="h-5 w-5 text-emerald-600" />
                Learning Objectives
              </h2>
              <ul className="mt-3 space-y-2.5 text-sm text-slate-700 sm:text-base">
                {(
                  game.config.learning_objectives ?? [
                    "Build vocabulary and grammar confidence through team-based interactive play.",
                  ]
                ).map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="flex items-center gap-2 font-display text-xl font-bold text-slate-900">
                <ListChecks className="h-5 w-5 text-sky-600" />
                How to Play
              </h2>
              <ol className="mt-3 space-y-2.5 text-sm text-slate-700 sm:text-base">
                {(
                  game.config.how_to_play ?? [
                    "Form two teams: Team A (Red / Left) and Team B (Blue / Right).",
                    "Choose game mode and question count, then race to answer!",
                  ]
                ).map((step, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-100 text-xs font-extrabold text-sky-800">
                      {idx + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {/* Curriculum Tags */}
          {game.config.curriculum_tags &&
            game.config.curriculum_tags.length > 0 && (
              <div className="mt-8 border-t border-slate-100 pt-6">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Curriculum Tags
                </h2>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {game.config.curriculum_tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-slate-100 px-3.5 py-1.5 text-xs font-bold text-slate-700"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
        </div>
      </section>

      {/* Classroom Leaderboard */}
      <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center justify-between gap-4">
          <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-slate-900">
            <Trophy className="h-6 w-6 text-amber-500" />
            Recent Classroom Matches
          </h2>
          <Link
            href="/leaderboard"
            className="text-sm font-bold text-sky-700 hover:underline"
          >
            Full Leaderboard →
          </Link>
        </div>

        {sessions.length > 0 ? (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  <th className="py-3 pr-4">Matchup</th>
                  <th className="py-3 pr-4">Score</th>
                  <th className="py-3 pr-4">Mode</th>
                  <th className="py-3 pr-4">Questions</th>
                  <th className="py-3">Played</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sessions.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="py-3 pr-4 font-bold text-slate-900">
                      <span className="text-red-600">{s.team_a_name}</span>
                      <span className="mx-2 text-slate-400">vs</span>
                      <span className="text-blue-600">{s.team_b_name}</span>
                    </td>
                    <td className="py-3 pr-4 font-extrabold">
                      <span className="text-red-600">{s.team_a_score}</span>
                      <span className="mx-1.5 text-slate-400">-</span>
                      <span className="text-blue-600">{s.team_b_score}</span>
                    </td>
                    <td className="py-3 pr-4 uppercase text-xs font-bold text-slate-600">
                      {s.mode}
                    </td>
                    <td className="py-3 pr-4 text-slate-600">
                      {s.question_count}
                    </td>
                    <td className="py-3 text-slate-500">
                      {new Date(s.played_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-4 rounded-2xl bg-slate-50 p-5 text-sm text-slate-600">
            No matches recorded yet — be the first class to play and claim the
            top spot!
          </p>
        )}
      </section>
    </div>
  );
}

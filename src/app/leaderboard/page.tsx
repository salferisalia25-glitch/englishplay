import Link from "next/link";
import {
  Trophy,
  Play,
  BarChart3,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  Target,
  Gamepad2,
} from "lucide-react";
import { getRecentSessions } from "@/lib/data";
import { formatDuration, formatLevelBadge } from "@/lib/game-utils";

export const dynamic = "force-dynamic";

interface AggregatedTopic {
  topic: string;
  correct: number;
  attempts: number;
  accuracy: number;
}

function parseTopicStats(raw: unknown): Array<{
  topic: string;
  correct: number;
  attempts: number;
}> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return [];
  const entries: Array<{ topic: string; correct: number; attempts: number }> =
    [];
  for (const [topic, val] of Object.entries(raw as Record<string, unknown>)) {
    if (!val || typeof val !== "object" || Array.isArray(val)) continue;
    const obj = val as Record<string, unknown>;
    const correct = typeof obj.correct === "number" ? obj.correct : 0;
    const attempts = typeof obj.attempts === "number" ? obj.attempts : 0;
    if (attempts > 0) {
      entries.push({ topic, correct, attempts });
    }
  }
  return entries;
}

export default async function LeaderboardPage() {
  const sessions = await getRecentSessions(60);

  // Aggregate topic accuracy across all recorded matches
  const topicMap = new Map<string, { correct: number; attempts: number }>();
  let totalQuestionsPlayed = 0;
  let totalCorrectAll = 0;
  let totalAttemptsAll = 0;

  for (const s of sessions) {
    totalQuestionsPlayed += s.question_count;
    const parsedStats = parseTopicStats(s.topic_stats);

    if (parsedStats.length > 0) {
      for (const entry of parsedStats) {
        const prev = topicMap.get(entry.topic) ?? { correct: 0, attempts: 0 };
        topicMap.set(entry.topic, {
          correct: prev.correct + entry.correct,
          attempts: prev.attempts + entry.attempts,
        });
        totalCorrectAll += entry.correct;
        totalAttemptsAll += entry.attempts;
      }
    } else {
      // Fallback for legacy rows without topic_stats
      const topicName = s.games?.topic || "General English";
      const approxCorrect = Math.min(
        s.question_count,
        s.team_a_score + s.team_b_score
      );
      const approxAttempts = Math.max(s.question_count, approxCorrect);
      const prev = topicMap.get(topicName) ?? { correct: 0, attempts: 0 };
      topicMap.set(topicName, {
        correct: prev.correct + approxCorrect,
        attempts: prev.attempts + approxAttempts,
      });
      totalCorrectAll += approxCorrect;
      totalAttemptsAll += approxAttempts;
    }
  }

  const topicInsights: AggregatedTopic[] = [...topicMap.entries()]
    .map(([topic, { correct, attempts }]) => ({
      topic,
      correct,
      attempts,
      accuracy: attempts > 0 ? Math.round((correct / attempts) * 100) : 0,
    }))
    .sort((a, b) => a.accuracy - b.accuracy); // Lowest accuracy first so teachers spot review needs immediately!

  const overallAccuracy =
    totalAttemptsAll > 0
      ? Math.round((totalCorrectAll / totalAttemptsAll) * 100)
      : 0;

  const weakestTopic = topicInsights[0] ?? null;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-amber-800">
            <Trophy className="h-3.5 w-3.5" />
            Classroom Analytics &amp; Results
          </span>
          <h1 className="mt-2 font-display text-3xl font-bold text-slate-900 sm:text-4xl">
            Leaderboard &amp; Topic Insights
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track team scores alongside topic accuracy so teachers know what to
            review next.
          </p>
        </div>

        <Link
          href="/products"
          className="inline-flex min-h-[44px] w-fit items-center gap-2 rounded-full bg-gradient-to-r from-sky-600 to-teal-500 px-5 py-2.5 text-sm font-extrabold text-white shadow hover:scale-[1.02]"
        >
          <Play className="h-4 w-4 fill-current" />
          Start a New Match
        </Link>
      </div>

      {/* Summary KPI Cards */}
      <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Total Matches
            </span>
            <Gamepad2 className="h-5 w-5 text-sky-600" />
          </div>
          <p className="mt-2 font-display text-4xl font-bold text-slate-900">
            {sessions.length}
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Questions Played
            </span>
            <HelpCircle className="h-5 w-5 text-violet-600" />
          </div>
          <p className="mt-2 font-display text-4xl font-bold text-slate-900">
            {totalQuestionsPlayed}
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Class Accuracy
            </span>
            <Target className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="mt-2 font-display text-4xl font-bold text-emerald-600">
            {overallAccuracy}%
          </p>
        </div>

        <div className="rounded-3xl border border-amber-200 bg-amber-50/70 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-amber-800">
              Review Priority
            </span>
            <AlertTriangle className="h-5 w-5 text-amber-600" />
          </div>
          <p className="mt-2 truncate font-display text-xl font-bold text-amber-950">
            {weakestTopic ? weakestTopic.topic : "—"}
          </p>
          {weakestTopic && (
            <p className="text-xs font-bold text-amber-700">
              {weakestTopic.accuracy}% accuracy ({weakestTopic.correct}/
              {weakestTopic.attempts})
            </p>
          )}
        </div>
      </div>

      {/* Topic & Accuracy Breakdown */}
      <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-slate-900">
              <BarChart3 className="h-6 w-6 text-sky-600" />
              Topic Accuracy Breakdown
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              Topics are ordered from lowest to highest accuracy to highlight
              areas needing extra classroom review.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-[11px] font-bold">
            <span className="rounded-full bg-rose-100 px-2.5 py-1 text-rose-800">
              &lt; 65% Needs Review
            </span>
            <span className="rounded-full bg-amber-100 px-2.5 py-1 text-amber-800">
              65–79% Developing
            </span>
            <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-emerald-800">
              80%+ Mastered
            </span>
          </div>
        </div>

        {topicInsights.length > 0 ? (
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {topicInsights.map((item) => {
              const barColor =
                item.accuracy < 65
                  ? "bg-rose-500"
                  : item.accuracy < 80
                    ? "bg-amber-400"
                    : "bg-emerald-500";
              const statusBadge =
                item.accuracy < 65 ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-extrabold text-rose-800">
                    <AlertTriangle className="h-3 w-3" />
                    Needs Review
                  </span>
                ) : item.accuracy < 80 ? (
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-900">
                    Developing
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800">
                    <CheckCircle2 className="h-3 w-3" />
                    Mastered
                  </span>
                );

              return (
                <div
                  key={item.topic}
                  className="rounded-2xl border border-slate-100 bg-slate-50 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-display text-base font-bold text-slate-900">
                      {item.topic}
                    </span>
                    {statusBadge}
                  </div>
                  <div className="mt-2.5 flex items-center gap-3">
                    <div className="h-3.5 flex-1 overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={`h-full rounded-full transition-all ${barColor}`}
                        style={{ width: `${Math.max(4, item.accuracy)}%` }}
                      />
                    </div>
                    <span className="w-12 text-right font-display text-lg font-bold text-slate-900">
                      {item.accuracy}%
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs font-semibold text-slate-500">
                    {item.correct} correct out of {item.attempts} recorded
                    attempts
                  </p>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="mt-4 rounded-2xl bg-slate-50 p-6 text-center text-sm text-slate-500">
            Play a classroom game to generate live topic &amp; accuracy
            insights!
          </p>
        )}
      </section>

      {/* Recent Match History */}
      <section className="mt-8 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Recent Match History
          </h2>
        </div>

        {sessions.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">#</th>
                  <th className="px-5 py-3.5">Game</th>
                  <th className="px-5 py-3.5">Teams</th>
                  <th className="px-5 py-3.5">Score</th>
                  <th className="px-5 py-3.5">Accuracy</th>
                  <th className="px-5 py-3.5">Winner</th>
                  <th className="px-5 py-3.5">Mode / Time</th>
                  <th className="px-5 py-3.5">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sessions.map((s, idx) => {
                  const badge = formatLevelBadge(s.games?.levels?.slug);
                  const winner =
                    s.team_a_score > s.team_b_score
                      ? s.team_a_name
                      : s.team_b_score > s.team_a_score
                        ? s.team_b_name
                        : "Tie!";
                  const acc =
                    s.total_attempts > 0
                      ? Math.round((s.correct_count / s.total_attempts) * 100)
                      : null;

                  return (
                    <tr key={s.id} className="hover:bg-sky-50/40">
                      <td className="px-5 py-4 font-bold text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-col gap-1">
                          {s.games ? (
                            <Link
                              href={`/games/${s.games.id}`}
                              className="font-bold text-slate-900 hover:text-sky-700 hover:underline"
                            >
                              {s.games.title}
                            </Link>
                          ) : (
                            <span className="font-bold text-slate-500">
                              Custom Game
                            </span>
                          )}
                          <span
                            className={`w-fit rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${badge.classes}`}
                          >
                            {badge.short}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-4 font-bold">
                        <span className="text-red-600">{s.team_a_name}</span>
                        <span className="mx-2 text-slate-400">vs</span>
                        <span className="text-blue-600">{s.team_b_name}</span>
                      </td>
                      <td className="px-5 py-4 font-display text-lg font-bold">
                        <span className="text-red-600">{s.team_a_score}</span>
                        <span className="mx-1.5 text-slate-400">-</span>
                        <span className="text-blue-600">{s.team_b_score}</span>
                      </td>
                      <td className="px-5 py-4">
                        {acc !== null ? (
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                              acc < 65
                                ? "bg-rose-100 text-rose-800"
                                : acc < 80
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            {acc}%
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-extrabold text-amber-800">
                          🏆 {winner}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-xs font-bold text-slate-600">
                        <span className="uppercase">{s.mode}</span> ·{" "}
                        {s.question_count} Qs
                        {s.duration_seconds !== null && (
                          <span className="block text-[11px] font-medium text-slate-400">
                            {formatDuration(s.duration_seconds)}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-slate-500">
                        {new Date(s.played_at).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center text-slate-600">
            No sessions recorded yet. Launch a game to see scores appear here!
          </div>
        )}
      </section>
    </div>
  );
}

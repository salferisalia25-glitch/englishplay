"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import Link from "next/link";
import {
  Play,
  Volume2,
  VolumeX,
  RotateCcw,
  ArrowLeft,
  Trophy,
  Timer,
  Flame,
  Clock,
  Zap,
  Layers,
  CheckCircle2,
  XCircle,
  SkipForward,
  Sparkles,
  Maximize2,
  Minimize2,
  Hourglass,
  QrCode,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { ParsedGame, ParsedQuestion, TopicStatMap } from "@/types/database";
import {
  formatDuration,
  formatLevelBadge,
  shuffleArray,
  timesMatch,
} from "@/lib/game-utils";
import {
  playCorrectSound,
  playStartSound,
  playTickSound,
  playVictorySound,
  playWrongSound,
} from "@/lib/sound";
import { AnalogClock } from "./AnalogClock";
import { ShareQrModal } from "./ShareQrModal";

interface SplitScreenGameProps {
  game: ParsedGame;
  questions: ParsedQuestion[];
}

type GameMode = "all" | "mcq" | "clock";
type GamePhase = "setup" | "playing" | "victory";
type TeamId = "a" | "b";
type RoundTimerOption = 0 | 15 | 30;

interface RoundFeedback {
  winner: TeamId | "none";
  wrongTeams: TeamId[];
  message: string;
}

const CONFETTI_COLORS = [
  "#FFEB00",
  "#0EA5E9",
  "#EF4444",
  "#2563EB",
  "#22C55E",
  "#EC4899",
  "#F97316",
];

const RED_KEYS = ["A", "S", "D", "F"];
const BLUE_KEYS = ["J", "K", "L", ";"];

function getQuestionTopicLabel(q: ParsedQuestion, gameTopic: string): string {
  if (q.question_type === "clock") return "Telling Time (Clock)";
  if (q.question_type === "pronoun") return "Pronouns";
  return gameTopic || "General English";
}

export function SplitScreenGame({ game, questions }: SplitScreenGameProps) {
  const arenaRef = useRef<HTMLDivElement>(null);
  const advancingRef = useRef(false);
  const roundResolvedRef = useRef(false);
  const topicStatsRef = useRef<TopicStatMap>({});
  const totalAttemptsRef = useRef(0);
  const correctCountRef = useRef(0);

  const clockQuestions = useMemo(
    () => questions.filter((q) => q.question_type === "clock"),
    [questions]
  );
  const mcqQuestions = useMemo(
    () => questions.filter((q) => q.question_type !== "clock"),
    [questions]
  );

  // Setup state
  const [phase, setPhase] = useState<GamePhase>("setup");
  const [teamAName, setTeamAName] = useState("Red Rockets");
  const [teamBName, setTeamBName] = useState("Blue Comets");
  const [mode, setMode] = useState<GameMode>(() => {
    if (game.config.default_mode === "clock" && clockQuestions.length > 0) {
      return "clock";
    }
    if (game.config.default_mode === "mcq" && mcqQuestions.length > 0) {
      return "mcq";
    }
    if (clockQuestions.length === 0) return "mcq";
    if (mcqQuestions.length === 0) return "clock";
    return "all";
  });
  const [targetCount, setTargetCount] = useState<10 | 20 | 40>(
    game.config.default_question_count ?? 10
  );
  const [roundSeconds, setRoundSeconds] = useState<RoundTimerOption>(30);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenHint, setFullscreenHint] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);

  // Active gameplay state
  const [deck, setDeck] = useState<ParsedQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [scoreA, setScoreA] = useState(0);
  const [scoreB, setScoreB] = useState(0);
  const [streakA, setStreakA] = useState(0);
  const [streakB, setStreakB] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [timeLeft, setTimeLeft] = useState<number>(30);
  const [feedback, setFeedback] = useState<RoundFeedback | null>(null);
  const [lockedOut, setLockedOut] = useState<Record<TeamId, boolean>>({
    a: false,
    b: false,
  });
  const [clockA, setClockA] = useState({ hours: 12, minutes: 0 });
  const [clockB, setClockB] = useState({ hours: 12, minutes: 0 });
  const [savingSession, setSavingSession] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saved" | "error">(
    "idle"
  );

  const availableForMode = useMemo(() => {
    if (mode === "clock") return clockQuestions;
    if (mode === "mcq") return mcqQuestions;
    return questions;
  }, [mode, clockQuestions, mcqQuestions, questions]);

  const currentQuestion = deck[currentIndex] ?? null;

  // Keep fullscreen state synchronized with browser / Escape key
  useEffect(() => {
    const onFsChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (active) setFullscreenHint(null);
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  // Lock page scrolling during active fullscreen or IFP rounds
  useEffect(() => {
    if (phase === "playing" && isFullscreen) {
      document.body.style.overflow = "hidden";
      document.documentElement.style.overscrollBehavior = "none";
    } else {
      document.body.style.overflow = "";
      document.documentElement.style.overscrollBehavior = "";
    }
    return () => {
      document.body.style.overflow = "";
      document.documentElement.style.overscrollBehavior = "";
    };
  }, [phase, isFullscreen]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        const el = arenaRef.current ?? document.documentElement;
        if (!el.requestFullscreen) {
          setFullscreenHint("Fullscreen is not supported on this browser.");
          return;
        }
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      setFullscreenHint("Could not enter fullscreen mode in this view.");
      window.setTimeout(() => setFullscreenHint(null), 3000);
    }
  };

  // Match elapsed timer
  useEffect(() => {
    if (phase !== "playing") return;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  const recordTopicAttempt = useCallback(
    (q: ParsedQuestion, wasCorrect: boolean) => {
      const label = getQuestionTopicLabel(q, game.topic);
      const current = topicStatsRef.current[label] ?? {
        correct: 0,
        attempts: 0,
      };
      topicStatsRef.current[label] = {
        correct: current.correct + (wasCorrect ? 1 : 0),
        attempts: current.attempts + 1,
      };
      totalAttemptsRef.current += 1;
      if (wasCorrect) correctCountRef.current += 1;
    },
    [game.topic]
  );

  const saveGameSession = useCallback(
    async (
      finalA: number,
      finalB: number,
      playedCount: number,
      totalSecs: number
    ) => {
      setSavingSession(true);
      setSaveStatus("idle");
      try {
        const supabase = createClient();
        const { error } = await supabase.from("game_sessions").insert({
          game_id: game.id,
          team_a_name: teamAName.trim() || "Team A",
          team_b_name: teamBName.trim() || "Team B",
          team_a_score: finalA,
          team_b_score: finalB,
          mode,
          question_count: playedCount,
          duration_seconds: totalSecs,
          total_attempts: totalAttemptsRef.current,
          correct_count: correctCountRef.current,
          topic_stats: topicStatsRef.current,
        });
        setSaveStatus(error ? "error" : "saved");
      } catch {
        setSaveStatus("error");
      } finally {
        setSavingSession(false);
      }
    },
    [game.id, teamAName, teamBName, mode]
  );

  const startGame = () => {
    if (availableForMode.length === 0) return;
    const shuffled = shuffleArray(availableForMode);
    const chosen = shuffled.slice(0, Math.min(targetCount, shuffled.length));
    topicStatsRef.current = {};
    totalAttemptsRef.current = 0;
    correctCountRef.current = 0;
    advancingRef.current = false;
    roundResolvedRef.current = false;
    setDeck(chosen);
    setCurrentIndex(0);
    setScoreA(0);
    setScoreB(0);
    setStreakA(0);
    setStreakB(0);
    setElapsedSeconds(0);
    setTimeLeft(roundSeconds);
    setFeedback(null);
    setLockedOut({ a: false, b: false });
    setClockA({ hours: 12, minutes: 0 });
    setClockB({ hours: 12, minutes: 0 });
    setSaveStatus("idle");
    setPhase("playing");
    if (soundEnabled) playStartSound();
  };

  const advanceRound = useCallback(
    (finalA: number, finalB: number) => {
      advancingRef.current = false;
      roundResolvedRef.current = false;
      setCurrentIndex((prev) => {
        if (prev + 1 >= deck.length) {
          setPhase("victory");
          if (soundEnabled) playVictorySound();
          void saveGameSession(finalA, finalB, deck.length, elapsedSeconds);
          return prev;
        }
        setFeedback(null);
        setLockedOut({ a: false, b: false });
        setClockA({ hours: 12, minutes: 0 });
        setClockB({ hours: 12, minutes: 0 });
        setTimeLeft(roundSeconds);
        return prev + 1;
      });
    },
    [deck.length, elapsedSeconds, roundSeconds, saveGameSession, soundEnabled]
  );

  // Per-question countdown timer (when enabled: 15s or 30s)
  useEffect(() => {
    if (phase !== "playing" || roundSeconds === 0 || !currentQuestion) return;
    if (feedback?.winner === "a" || feedback?.winner === "b") return;
    if (advancingRef.current) return;

    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (roundResolvedRef.current || advancingRef.current) return prev;
        const next = prev - 1;
        if (next <= 5 && next > 0 && soundEnabled) {
          playTickSound();
        }
        if (next <= 0) {
          roundResolvedRef.current = true;
          advancingRef.current = true;
          recordTopicAttempt(currentQuestion, false);
          if (soundEnabled) playWrongSound();
          setStreakA(0);
          setStreakB(0);
          setLockedOut({ a: true, b: true });
          setFeedback({
            winner: "none",
            wrongTeams: ["a", "b"],
            message: `Time's up! Answer: ${currentQuestion.correct_answer}`,
          });
          window.setTimeout(() => {
            advanceRound(scoreA, scoreB);
          }, 1500);
          return 0;
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [
    phase,
    roundSeconds,
    currentIndex,
    currentQuestion,
    feedback?.winner,
    soundEnabled,
    recordTopicAttempt,
    advanceRound,
    scoreA,
    scoreB,
  ]);

  const handleCorrect = useCallback(
    (team: TeamId) => {
      if (roundResolvedRef.current || !currentQuestion) return;
      roundResolvedRef.current = true;
      advancingRef.current = true;
      recordTopicAttempt(currentQuestion, true);

      const nextA = team === "a" ? scoreA + 1 : scoreA;
      const nextB = team === "b" ? scoreB + 1 : scoreB;
      setScoreA(nextA);
      setScoreB(nextB);
      if (team === "a") {
        setStreakA((s) => s + 1);
        setStreakB(0);
      } else {
        setStreakB((s) => s + 1);
        setStreakA(0);
      }
      setFeedback({
        winner: team,
        wrongTeams: [],
        message: `${team === "a" ? teamAName : teamBName} got it! +1 Point`,
      });
      if (soundEnabled) playCorrectSound();

      window.setTimeout(() => {
        advanceRound(nextA, nextB);
      }, 1150);
    },
    [
      currentQuestion,
      recordTopicAttempt,
      scoreA,
      scoreB,
      teamAName,
      teamBName,
      soundEnabled,
      advanceRound,
    ]
  );

  const handleWrong = useCallback(
    (team: TeamId) => {
      if (roundResolvedRef.current || !currentQuestion) return;
      recordTopicAttempt(currentQuestion, false);
      if (soundEnabled) playWrongSound();
      if (team === "a") setStreakA(0);
      else setStreakB(0);

      setLockedOut((prev) => {
        if (prev[team]) return prev;
        const next = { ...prev, [team]: true };
        const wrongList: TeamId[] = [];
        if (next.a) wrongList.push("a");
        if (next.b) wrongList.push("b");

        setFeedback({
          winner: "none",
          wrongTeams: wrongList,
          message:
            next.a && next.b
              ? `Answer: ${currentQuestion.correct_answer}`
              : `${team === "a" ? teamAName : teamBName} missed — other team can steal!`,
        });

        if (next.a && next.b && !advancingRef.current) {
          roundResolvedRef.current = true;
          advancingRef.current = true;
          window.setTimeout(() => {
            advanceRound(scoreA, scoreB);
          }, 1450);
        }
        return next;
      });
    },
    [
      currentQuestion,
      recordTopicAttempt,
      soundEnabled,
      teamAName,
      teamBName,
      advanceRound,
      scoreA,
      scoreB,
    ]
  );

  const submitMcqAnswer = useCallback(
    (team: TeamId, answer: string) => {
      if (
        phase !== "playing" ||
        !currentQuestion ||
        roundResolvedRef.current ||
        lockedOut[team]
      ) {
        return;
      }
      const isCorrect =
        answer.trim().toLowerCase() ===
        currentQuestion.correct_answer.trim().toLowerCase();
      if (isCorrect) {
        handleCorrect(team);
      } else {
        handleWrong(team);
      }
    },
    [phase, currentQuestion, lockedOut, handleCorrect, handleWrong]
  );

  const submitClockAnswer = useCallback(
    (team: TeamId) => {
      if (
        phase !== "playing" ||
        !currentQuestion ||
        roundResolvedRef.current ||
        lockedOut[team]
      ) {
        return;
      }
      const value = team === "a" ? clockA : clockB;
      if (timesMatch(value, currentQuestion.correct_answer)) {
        handleCorrect(team);
      } else {
        handleWrong(team);
      }
    },
    [
      phase,
      currentQuestion,
      lockedOut,
      clockA,
      clockB,
      handleCorrect,
      handleWrong,
    ]
  );

  // Keyboard shortcuts for classroom presenter laptops / keyboards
  useEffect(() => {
    if (
      phase !== "playing" ||
      !currentQuestion ||
      currentQuestion.question_type === "clock"
    ) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) {
        return;
      }
      const key = e.key.toUpperCase();
      const redIdx = RED_KEYS.indexOf(key);
      if (redIdx !== -1 && currentQuestion.options[redIdx] !== undefined) {
        e.preventDefault();
        submitMcqAnswer("a", currentQuestion.options[redIdx]);
        return;
      }
      const blueIdx = BLUE_KEYS.indexOf(e.key === ";" ? ";" : key);
      if (blueIdx !== -1 && currentQuestion.options[blueIdx] !== undefined) {
        e.preventDefault();
        submitMcqAnswer("b", currentQuestion.options[blueIdx]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phase, currentQuestion, submitMcqAnswer]);

  const badge = formatLevelBadge(game.levels?.slug);

  // ======================== SETUP SCREEN ========================
  if (phase === "setup") {
    const modeOptions: Array<{
      id: GameMode;
      label: string;
      desc: string;
      count: number;
      icon: typeof Layers;
    }> = [
      {
        id: "all",
        label: "All Questions",
        desc: "Mix of quiz prompts, pronouns & clock challenges",
        count: questions.length,
        icon: Layers,
      },
      {
        id: "mcq",
        label: "Multiple Choice Speed Quiz",
        desc: "Fast side-by-side tap buttons (keys A/S/D/F vs J/K/L/;)",
        count: mcqQuestions.length,
        icon: Zap,
      },
      {
        id: "clock",
        label: "Interactive Analog Clock",
        desc: "Drag clock hands to match the target time!",
        count: clockQuestions.length,
        icon: Clock,
      },
    ];

    return (
      <div
        ref={arenaRef}
        className={`mx-auto max-w-4xl px-4 pb-16 pt-6 sm:px-6 sm:pt-8 ${
          isFullscreen ? "h-screen max-w-none overflow-y-auto bg-slate-50" : ""
        }`}
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <Link
            href={`/games/${game.id}`}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-600 hover:text-sky-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Game Details
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-sky-50"
            >
              <QrCode className="h-4 w-4 text-sky-600" />
              Share / QR
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="h-4 w-4 text-sky-600" /> Exit Fullscreen
                </>
              ) : (
                <>
                  <Maximize2 className="h-4 w-4 text-sky-600" /> Smartboard Fullscreen
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              {soundEnabled ? (
                <>
                  <Volume2 className="h-4 w-4 text-emerald-600" /> Sound ON
                </>
              ) : (
                <>
                  <VolumeX className="h-4 w-4 text-slate-400" /> Sound OFF
                </>
              )}
            </button>
          </div>
        </div>

        {fullscreenHint && (
          <p className="mb-3 rounded-xl bg-amber-50 px-3.5 py-2 text-center text-xs font-bold text-amber-800">
            {fullscreenHint}
          </p>
        )}

        <div className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-xl">
          <div className="bg-gradient-to-r from-[#222222] via-slate-800 to-sky-900 px-6 py-7 text-white sm:px-8">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-extrabold ${badge.classes}`}
              >
                {badge.short}
              </span>
              <span className="rounded-full bg-[#FFEB00] px-2.5 py-0.5 text-xs font-extrabold text-[#1A1A1A]">
                Two-Team Split-Screen Setup
              </span>
            </div>
            <h1 className="mt-3 font-display text-3xl font-bold sm:text-4xl">
              {game.config.emoji ? `${game.config.emoji} ` : ""}
              {game.title}
            </h1>
            <p className="mt-1.5 text-sm text-slate-200 sm:text-base">
              Customize team names, mode, question count, and round timer for
              your Smartboard or laptop!
            </p>
          </div>

          <div className="space-y-7 p-6 sm:p-8">
            {/* Step 1: Team Names */}
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">
                1. Team Names
              </h2>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border-2 border-red-200 bg-red-50/70 p-4">
                  <label
                    htmlFor="team-a-name"
                    className="block text-xs font-extrabold uppercase tracking-wider text-red-700"
                  >
                    Team A (Red / Left)
                  </label>
                  <input
                    id="team-a-name"
                    type="text"
                    maxLength={40}
                    value={teamAName}
                    onChange={(e) => setTeamAName(e.target.value)}
                    placeholder="Red Rockets"
                    className="mt-2 h-12 w-full rounded-xl border-2 border-red-200 bg-white px-4 font-display text-lg font-bold text-red-800 focus:border-red-500 focus:outline-none"
                  />
                </div>
                <div className="rounded-2xl border-2 border-blue-200 bg-blue-50/70 p-4">
                  <label
                    htmlFor="team-b-name"
                    className="block text-xs font-extrabold uppercase tracking-wider text-blue-700"
                  >
                    Team B (Blue / Right)
                  </label>
                  <input
                    id="team-b-name"
                    type="text"
                    maxLength={40}
                    value={teamBName}
                    onChange={(e) => setTeamBName(e.target.value)}
                    placeholder="Blue Comets"
                    className="mt-2 h-12 w-full rounded-xl border-2 border-blue-200 bg-white px-4 font-display text-lg font-bold text-blue-800 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Step 2: Game Mode */}
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">
                2. Game Mode
              </h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                {modeOptions.map((opt) => {
                  const Icon = opt.icon;
                  const disabled = opt.count === 0;
                  const selected = mode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => setMode(opt.id)}
                      className={`flex flex-col items-start rounded-2xl border-2 p-4 text-left transition-all ${
                        disabled
                          ? "cursor-not-allowed border-slate-200 bg-slate-50 opacity-50"
                          : selected
                            ? "border-sky-600 bg-sky-50 shadow-md"
                            : "border-slate-200 bg-white hover:border-sky-300"
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span
                          className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${
                            selected
                              ? "bg-sky-600 text-white"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          <Icon className="h-5 w-5" />
                        </span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-extrabold text-slate-600">
                          {opt.count} Qs
                        </span>
                      </div>
                      <p className="mt-3 font-display text-base font-bold text-slate-900">
                        {opt.label}
                      </p>
                      <p className="mt-1 text-xs leading-snug text-slate-600">
                        {opt.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 3 & 4: Question Count & Countdown Timer */}
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900">
                  3. Question Count
                </h2>
                <div className="mt-3 grid grid-cols-3 gap-2.5">
                  {([10, 20, 40] as const).map((count) => {
                    const selected = targetCount === count;
                    return (
                      <button
                        key={count}
                        type="button"
                        onClick={() => setTargetCount(count)}
                        className={`min-h-[58px] rounded-2xl border-2 px-3 py-3 font-display text-xl font-bold transition-all ${
                          selected
                            ? "border-sky-600 bg-gradient-to-r from-sky-600 to-teal-500 text-white shadow-md"
                            : "border-slate-200 bg-white text-slate-800 hover:border-sky-300"
                        }`}
                      >
                        {count}
                        <span className="ml-1 font-sans text-[11px] font-bold opacity-85">
                          Qs
                        </span>
                      </button>
                    );
                  })}
                </div>
                {availableForMode.length < targetCount && (
                  <p className="mt-2 text-xs font-semibold text-amber-700">
                    Plays all {availableForMode.length} available questions in
                    this mode.
                  </p>
                )}
              </div>

              <div>
                <h2 className="flex items-center gap-1.5 font-display text-xl font-bold text-slate-900">
                  <Hourglass className="h-5 w-5 text-amber-500" />
                  4. Round Timer
                </h2>
                <div className="mt-3 grid grid-cols-3 gap-2.5">
                  {(
                    [
                      { value: 0, label: "Off" },
                      { value: 15, label: "15s" },
                      { value: 30, label: "30s" },
                    ] as const
                  ).map((opt) => {
                    const selected = roundSeconds === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setRoundSeconds(opt.value)}
                        className={`min-h-[58px] rounded-2xl border-2 px-3 py-3 font-display text-lg font-bold transition-all ${
                          selected
                            ? "border-amber-500 bg-amber-400 text-[#1A1A1A] shadow-md"
                            : "border-slate-200 bg-white text-slate-800 hover:border-amber-300"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  Countdown per question for exciting classroom pacing.
                </p>
              </div>
            </div>

            {/* Launch Button */}
            <div className="pt-2">
              <button
                type="button"
                disabled={availableForMode.length === 0}
                onClick={startGame}
                className="flex min-h-[68px] w-full touch-manipulation items-center justify-center gap-3 rounded-full bg-gradient-to-r from-sky-600 via-teal-500 to-emerald-500 px-8 py-4 font-display text-2xl font-bold text-white shadow-xl shadow-sky-500/25 transition-transform hover:scale-[1.015] active:scale-[0.99] disabled:opacity-40"
              >
                <Play className="h-7 w-7 fill-current" />
                Start Live Classroom Battle!
              </button>
            </div>
          </div>
        </div>

        <ShareQrModal
          open={shareOpen}
          onClose={() => setShareOpen(false)}
          gameId={game.id}
          gameTitle={game.title}
        />
      </div>
    );
  }

  // ======================== VICTORY SCREEN ========================
  if (phase === "victory") {
    const accuracy =
      totalAttemptsRef.current > 0
        ? Math.round((correctCountRef.current / totalAttemptsRef.current) * 100)
        : 0;
    const winner =
      scoreA > scoreB
        ? {
            name: teamAName,
            color: "from-red-500 to-rose-600",
            badge: "Team A Wins!",
          }
        : scoreB > scoreA
          ? {
              name: teamBName,
              color: "from-blue-600 to-sky-500",
              badge: "Team B Wins!",
            }
          : {
              name: "It's a Tie!",
              color: "from-amber-400 to-teal-500",
              badge: "Double Champions!",
            };

    return (
      <div
        ref={arenaRef}
        className={`relative mx-auto max-w-4xl overflow-hidden px-4 pb-16 pt-10 sm:px-6 ${
          isFullscreen ? "h-screen max-w-none overflow-y-auto bg-slate-50" : ""
        }`}
      >
        {/* Confetti Particles */}
        {Array.from({ length: 32 }).map((_, i) => (
          <div
            key={i}
            className="confetti-piece"
            style={{
              left: `${(i * 3.1 + 2) % 98}%`,
              backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
              animationDuration: `${2.4 + (i % 5) * 0.45}s`,
              animationDelay: `${(i % 8) * 0.12}s`,
            }}
          />
        ))}

        <div className="animate-pop-in overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-2xl">
          <div
            className={`bg-gradient-to-r ${winner.color} px-6 py-10 text-center text-white`}
          >
            <Trophy className="mx-auto h-16 w-16 text-[#FFEB00] drop-shadow-lg" />
            <p className="mt-3 text-xs font-extrabold uppercase tracking-[0.2em] text-white/90">
              {winner.badge}
            </p>
            <h1 className="mt-1 font-display text-4xl font-bold drop-shadow sm:text-5xl">
              {winner.name}
            </h1>
            <p className="mt-2 text-sm font-semibold text-white/90">
              {game.title} · {deck.length} Qs · {formatDuration(elapsedSeconds)}{" "}
              · {accuracy}% accuracy
            </p>
          </div>

          <div className="p-6 sm:p-10">
            <div className="grid grid-cols-2 gap-4 sm:gap-6">
              <div className="rounded-3xl border-2 border-red-200 bg-red-50 p-5 text-center">
                <p className="text-xs font-extrabold uppercase tracking-wider text-red-700">
                  Team A (Red)
                </p>
                <p className="mt-1 truncate font-display text-lg font-bold text-red-900 sm:text-xl">
                  {teamAName}
                </p>
                <p className="mt-2 font-display text-5xl font-bold text-red-600 sm:text-6xl">
                  {scoreA}
                </p>
              </div>
              <div className="rounded-3xl border-2 border-blue-200 bg-blue-50 p-5 text-center">
                <p className="text-xs font-extrabold uppercase tracking-wider text-blue-700">
                  Team B (Blue)
                </p>
                <p className="mt-1 truncate font-display text-lg font-bold text-blue-900 sm:text-xl">
                  {teamBName}
                </p>
                <p className="mt-2 font-display text-5xl font-bold text-blue-600 sm:text-6xl">
                  {scoreB}
                </p>
              </div>
            </div>

            <div className="mt-5 text-center text-sm font-semibold">
              {savingSession && (
                <span className="text-slate-500">
                  Saving match &amp; topic insights to leaderboard...
                </span>
              )}
              {saveStatus === "saved" && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-4 py-1.5 font-bold text-emerald-800">
                  <Sparkles className="h-4 w-4" />
                  Saved to Classroom Leaderboard &amp; Insights!
                </span>
              )}
              {saveStatus === "error" && (
                <span className="text-amber-700">
                  Match finished! (Could not save to leaderboard right now.)
                </span>
              )}
            </div>

            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={startGame}
                className="inline-flex min-h-[52px] items-center gap-2 rounded-full bg-gradient-to-r from-sky-600 to-teal-500 px-7 py-3 text-base font-extrabold text-white shadow-lg transition-transform hover:scale-[1.03]"
              >
                <RotateCcw className="h-5 w-5" />
                Play Again
              </button>
              <button
                type="button"
                onClick={() => setPhase("setup")}
                className="inline-flex min-h-[52px] items-center gap-2 rounded-full border-2 border-slate-300 bg-white px-6 py-3 text-base font-bold text-slate-700 hover:bg-slate-50"
              >
                Change Settings
              </button>
              <Link
                href="/leaderboard"
                className="inline-flex min-h-[52px] items-center gap-2 rounded-full bg-[#FFEB00] px-6 py-3 text-base font-extrabold text-[#1A1A1A] hover:bg-yellow-300"
              >
                <Trophy className="h-5 w-5" />
                View Insights
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ======================== LIVE SPLIT-SCREEN GAMEPLAY ========================
  if (!currentQuestion) return null;

  const progressPct = Math.round(((currentIndex + 1) / deck.length) * 100);
  const timerPct =
    roundSeconds > 0 ? Math.max(0, Math.round((timeLeft / roundSeconds) * 100)) : 100;
  const isClockRound = currentQuestion.question_type === "clock";

  return (
    <div
      ref={arenaRef}
      className={`select-none overscroll-none touch-manipulation ${
        isFullscreen
          ? "flex h-screen w-screen flex-col justify-between overflow-hidden bg-slate-100 p-3 sm:p-5"
          : "mx-auto max-w-[1600px] px-3 pb-8 pt-3 sm:px-5 sm:pt-4"
      }`}
    >
      {/* Compact Smartboard HUD Bar */}
      <div className="mb-2.5 flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#222222] px-3.5 py-2 text-white shadow-md sm:px-5">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => setPhase("setup")}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Setup
          </button>
          <span className="font-display text-sm font-bold text-[#FFEB00] sm:text-base">
            Q {currentIndex + 1} / {deck.length}
          </span>
          <div className="hidden h-2.5 w-28 overflow-hidden rounded-full bg-white/20 sm:block">
            <div
              className="h-full rounded-full bg-[#FFEB00] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5">
          {roundSeconds > 0 && (
            <span
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1 font-mono text-sm font-extrabold transition-colors sm:text-base ${
                timeLeft <= 5
                  ? "animate-pulse bg-red-600 text-white"
                  : timeLeft <= 10
                    ? "bg-amber-400 text-[#1A1A1A]"
                    : "bg-sky-600 text-white"
              }`}
              aria-label={`${timeLeft} seconds left`}
            >
              <Hourglass className="h-4 w-4" />
              {timeLeft}s
            </span>
          )}
          <span className="inline-flex min-h-[38px] items-center gap-1 rounded-full bg-white/10 px-3 py-1 font-mono text-xs font-bold sm:text-sm">
            <Timer className="h-4 w-4 text-sky-300" />
            {formatDuration(elapsedSeconds)}
          </span>
          <button
            type="button"
            onClick={() => advanceRound(scoreA, scoreB)}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-bold hover:bg-white/20"
            title="Skip to next question"
          >
            <SkipForward className="h-4 w-4" />
            <span className="hidden sm:inline">Skip</span>
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFEB00] text-[#1A1A1A] shadow hover:bg-yellow-300"
            aria-label={
              isFullscreen ? "Exit fullscreen mode" : "Enter Smartboard fullscreen mode"
            }
            title={isFullscreen ? "Exit Fullscreen" : "Smartboard Fullscreen"}
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 hover:bg-white/20"
            aria-label={soundEnabled ? "Mute sound" : "Enable sound"}
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-emerald-400" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-400" />
            )}
          </button>
        </div>
      </div>

      {fullscreenHint && (
        <p className="mb-2 rounded-xl bg-amber-100 px-3 py-1.5 text-center text-xs font-bold text-amber-900">
          {fullscreenHint}
        </p>
      )}

      {/* Shared Question Prompt Banner + Countdown Progress Strip */}
      <div className="mb-2.5 shrink-0 overflow-hidden rounded-3xl border-2 border-slate-200 bg-white shadow-sm">
        {roundSeconds > 0 && (
          <div className="h-2 w-full bg-slate-100">
            <div
              className={`h-full transition-all duration-1000 ease-linear ${
                timeLeft <= 5
                  ? "bg-red-500"
                  : timeLeft <= 10
                    ? "bg-amber-400"
                    : "bg-sky-500"
              }`}
              style={{ width: `${timerPct}%` }}
            />
          </div>
        )}
        <div className="px-5 py-3.5 text-center sm:px-8 sm:py-4">
          <div className="mb-1 flex items-center justify-center gap-2">
            <span className="rounded-full bg-sky-100 px-3 py-0.5 text-xs font-extrabold uppercase tracking-wider text-sky-800">
              {isClockRound ? "⏰ Interactive Clock" : "⚡ Speed Quiz"}
            </span>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold capitalize text-slate-600">
              {currentQuestion.difficulty}
            </span>
          </div>
          <h2 className="font-display text-xl font-bold leading-snug text-slate-900 sm:text-3xl lg:text-4xl">
            {currentQuestion.prompt}
          </h2>

          {feedback && (
            <div
              className={`animate-pop-in mx-auto mt-2.5 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-extrabold ${
                feedback.winner === "a"
                  ? "bg-red-100 text-red-800"
                  : feedback.winner === "b"
                    ? "bg-blue-100 text-blue-800"
                    : "bg-amber-100 text-amber-900"
              }`}
            >
              {feedback.winner !== "none" ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <XCircle className="h-4 w-4" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}
        </div>
      </div>

      {/* SPLIT SCREEN ARENA — Simultaneous Multi-Touch Ready */}
      <div
        className={`grid gap-3 md:grid-cols-2 md:gap-4 ${
          isFullscreen ? "min-h-0 flex-1" : ""
        }`}
      >
        {/* LEFT SIDE: TEAM A (RED) */}
        <section
          className={`flex flex-col rounded-3xl border-4 p-4 transition-all sm:p-6 ${
            feedback?.winner === "a"
              ? "border-emerald-500 bg-emerald-50 shadow-xl"
              : lockedOut.a
                ? "animate-shake-soft border-red-300 bg-red-50/50 opacity-75"
                : "border-red-500 bg-gradient-to-b from-red-50 to-white shadow-md"
          }`}
        >
          <div className="mb-3 flex shrink-0 items-center justify-between gap-2 sm:mb-4">
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-red-600">
                Team A · Red
              </p>
              <h3 className="truncate font-display text-xl font-bold text-red-900 sm:text-2xl lg:text-3xl">
                {teamAName}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              {streakA >= 2 && (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-400 px-2.5 py-1 text-xs font-extrabold text-[#1A1A1A]">
                  <Flame className="h-3.5 w-3.5" /> {streakA}
                </span>
              )}
              <div className="min-w-[68px] rounded-2xl bg-red-600 px-4 py-2 text-center font-display text-3xl font-bold text-white shadow sm:text-4xl lg:text-5xl">
                {scoreA}
              </div>
            </div>
          </div>

          {isClockRound ? (
            <div className="flex flex-1 flex-col items-center justify-center py-1">
              <AnalogClock
                hours={clockA.hours}
                minutes={clockA.minutes}
                onChange={setClockA}
                onSubmit={() => submitClockAnswer("a")}
                accent="red"
                disabled={lockedOut.a || roundResolvedRef.current}
                submitLabel={`${teamAName}: Check!`}
              />
            </div>
          ) : (
            <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-3.5">
              {currentQuestion.options.map((opt, idx) => {
                const isWinnerAnswer =
                  feedback?.winner === "a" &&
                  opt.trim().toLowerCase() ===
                    currentQuestion.correct_answer.trim().toLowerCase();
                return (
                  <button
                    key={`${opt}-${idx}`}
                    type="button"
                    disabled={
                      lockedOut.a ||
                      feedback?.winner === "a" ||
                      feedback?.winner === "b"
                    }
                    onPointerDown={(e) => {
                      // Respond immediately on multi-touch IFPs (prevents 300ms click delay)
                      if (e.pointerType === "touch") {
                        e.preventDefault();
                        submitMcqAnswer("a", opt);
                      }
                    }}
                    onClick={() => submitMcqAnswer("a", opt)}
                    className={`flex min-h-[88px] touch-manipulation select-none items-center justify-between gap-2 rounded-2xl border-2 px-5 py-4 text-left font-display text-xl font-bold transition-all active:scale-95 disabled:opacity-55 sm:min-h-[108px] lg:min-h-[124px] lg:text-2xl ${
                      isWinnerAnswer
                        ? "border-emerald-600 bg-emerald-500 text-white shadow-lg"
                        : "border-red-200 bg-white text-red-950 shadow-sm hover:border-red-500 hover:bg-red-100/70"
                    }`}
                  >
                    <span className="leading-tight">{opt}</span>
                    <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-100 font-sans text-xs font-extrabold text-red-700 lg:inline-flex">
                      {RED_KEYS[idx] ?? ""}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* RIGHT SIDE: TEAM B (BLUE) */}
        <section
          className={`flex flex-col rounded-3xl border-4 p-4 transition-all sm:p-6 ${
            feedback?.winner === "b"
              ? "border-emerald-500 bg-emerald-50 shadow-xl"
              : lockedOut.b
                ? "animate-shake-soft border-blue-300 bg-blue-50/50 opacity-75"
                : "border-blue-600 bg-gradient-to-b from-blue-50 to-white shadow-md"
          }`}
        >
          <div className="mb-3 flex shrink-0 items-center justify-between gap-2 sm:mb-4">
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-blue-600">
                Team B · Blue
              </p>
              <h3 className="truncate font-display text-xl font-bold text-blue-900 sm:text-2xl lg:text-3xl">
                {teamBName}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              {streakB >= 2 && (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-400 px-2.5 py-1 text-xs font-extrabold text-[#1A1A1A]">
                  <Flame className="h-3.5 w-3.5" /> {streakB}
                </span>
              )}
              <div className="min-w-[68px] rounded-2xl bg-blue-600 px-4 py-2 text-center font-display text-3xl font-bold text-white shadow sm:text-4xl lg:text-5xl">
                {scoreB}
              </div>
            </div>
          </div>

          {isClockRound ? (
            <div className="flex flex-1 flex-col items-center justify-center py-1">
              <AnalogClock
                hours={clockB.hours}
                minutes={clockB.minutes}
                onChange={setClockB}
                onSubmit={() => submitClockAnswer("b")}
                accent="blue"
                disabled={lockedOut.b || roundResolvedRef.current}
                submitLabel={`${teamBName}: Check!`}
              />
            </div>
          ) : (
            <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-3.5">
              {currentQuestion.options.map((opt, idx) => {
                const isWinnerAnswer =
                  feedback?.winner === "b" &&
                  opt.trim().toLowerCase() ===
                    currentQuestion.correct_answer.trim().toLowerCase();
                return (
                  <button
                    key={`${opt}-${idx}`}
                    type="button"
                    disabled={
                      lockedOut.b ||
                      feedback?.winner === "a" ||
                      feedback?.winner === "b"
                    }
                    onPointerDown={(e) => {
                      if (e.pointerType === "touch") {
                        e.preventDefault();
                        submitMcqAnswer("b", opt);
                      }
                    }}
                    onClick={() => submitMcqAnswer("b", opt)}
                    className={`flex min-h-[88px] touch-manipulation select-none items-center justify-between gap-2 rounded-2xl border-2 px-5 py-4 text-left font-display text-xl font-bold transition-all active:scale-95 disabled:opacity-55 sm:min-h-[108px] lg:min-h-[124px] lg:text-2xl ${
                      isWinnerAnswer
                        ? "border-emerald-600 bg-emerald-500 text-white shadow-lg"
                        : "border-blue-200 bg-white text-blue-950 shadow-sm hover:border-blue-500 hover:bg-blue-100/70"
                    }`}
                  >
                    <span className="leading-tight">{opt}</span>
                    <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-100 font-sans text-xs font-extrabold text-blue-700 lg:inline-flex">
                      {BLUE_KEYS[idx] ?? ""}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

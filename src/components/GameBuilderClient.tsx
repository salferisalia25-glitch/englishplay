"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  Plus,
  Trash2,
  Upload,
  CheckCircle2,
  LogIn,
  ArrowRight,
  ArrowLeft,
  Save,
  Loader2,
  AlertCircle,
  Clock,
  HelpCircle,
  QrCode,
  Play,
  ExternalLink,
  LayoutDashboard,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type {
  DifficultyLevel,
  GameType,
  LevelRow,
  ParsedGame,
  ParsedQuestion,
  QuestionType,
} from "@/types/database";
import { ShareQrModal } from "./ShareQrModal";

interface DraftQuestion {
  id: string;
  isExisting?: boolean;
  prompt: string;
  question_type: QuestionType;
  difficulty: DifficultyLevel;
  options: [string, string, string, string];
  correct_answer: string;
}

interface GameBuilderClientProps {
  levels: LevelRow[];
  userId: string | null;
  userEmail: string | null;
  initialGame?: ParsedGame | null;
  initialQuestions?: ParsedQuestion[];
}

const DRAFT_STORAGE_KEY = "english-play-game-builder-draft-v1";

function createBlankQuestion(): DraftQuestion {
  return {
    id: crypto.randomUUID(),
    isExisting: false,
    prompt: "",
    question_type: "mcq",
    difficulty: "easy",
    options: ["", "", "", ""],
    correct_answer: "",
  };
}

function toDraftQuestions(rows: ParsedQuestion[]): DraftQuestion[] {
  return rows.map((q) => {
    const padded: [string, string, string, string] = [
      q.options[0] ?? "",
      q.options[1] ?? "",
      q.options[2] ?? "",
      q.options[3] ?? "",
    ];
    return {
      id: q.id,
      isExisting: true,
      prompt: q.prompt,
      question_type: (q.question_type as QuestionType) || "mcq",
      difficulty: (q.difficulty as DifficultyLevel) || "easy",
      options: padded,
      correct_answer: q.correct_answer,
    };
  });
}

export function GameBuilderClient({
  levels,
  userId,
  userEmail,
  initialGame = null,
  initialQuestions = [],
}: GameBuilderClientProps) {
  const router = useRouter();
  const isEditing = Boolean(initialGame);
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Game info
  const [title, setTitle] = useState(initialGame?.title ?? "");
  const [levelId, setLevelId] = useState(
    initialGame?.level_id ?? levels[1]?.id ?? levels[0]?.id ?? ""
  );
  const [topic, setTopic] = useState(initialGame?.topic ?? "");
  const [description, setDescription] = useState(
    initialGame?.description ?? ""
  );
  const [gameType, setGameType] = useState<GameType>(
    (initialGame?.game_type as GameType) ?? "time_race"
  );
  const [targetGrade, setTargetGrade] = useState(
    initialGame?.config.target_grade ?? ""
  );
  const [emoji, setEmoji] = useState(initialGame?.config.emoji ?? "🎯");
  const [tagsText, setTagsText] = useState(
    initialGame?.config.curriculum_tags?.join(", ") ?? "Classroom Quiz, Speaking"
  );
  const [isPublished, setIsPublished] = useState(
    initialGame ? initialGame.is_published : true
  );
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(
    initialGame?.cover_image_url ?? null
  );

  // Questions
  const [questions, setQuestions] = useState<DraftQuestion[]>(() => {
    if (initialQuestions.length > 0) {
      return toDraftQuestions(initialQuestions);
    }
    return [
      {
        id: "starter-1",
        isExisting: false,
        prompt: "___ is my English teacher. She always smiles.",
        question_type: "pronoun",
        difficulty: "easy",
        options: ["She", "He", "They", "It"],
        correct_answer: "She",
      },
      {
        id: "starter-2",
        isExisting: false,
        prompt: "Set the clock to half past three (03:30)",
        question_type: "clock",
        difficulty: "easy",
        options: ["03:30", "03:15", "03:45", "04:30"],
        correct_answer: "03:30",
      },
    ];
  });

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedGame, setSavedGame] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);

  // Restore local draft only when creating a brand-new game
  useEffect(() => {
    if (isEditing) return;
    try {
      const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as Partial<{
        title: string;
        levelId: string;
        topic: string;
        description: string;
        gameType: GameType;
        targetGrade: string;
        emoji: string;
        tagsText: string;
        isPublished: boolean;
        questions: DraftQuestion[];
      }>;
      if (saved.title) setTitle(saved.title);
      if (saved.levelId && levels.some((l) => l.id === saved.levelId)) {
        setLevelId(saved.levelId);
      }
      if (saved.topic) setTopic(saved.topic);
      if (saved.description) setDescription(saved.description);
      if (saved.gameType) setGameType(saved.gameType);
      if (saved.targetGrade) setTargetGrade(saved.targetGrade);
      if (saved.emoji) setEmoji(saved.emoji);
      if (saved.tagsText) setTagsText(saved.tagsText);
      if (typeof saved.isPublished === "boolean") {
        setIsPublished(saved.isPublished);
      }
      if (Array.isArray(saved.questions) && saved.questions.length > 0) {
        setQuestions(saved.questions);
      }
    } catch {
      // Ignore invalid draft
    }
  }, [isEditing, levels]);

  // Auto-save draft when creating new game
  useEffect(() => {
    if (isEditing || savedGame) return;
    try {
      window.localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({
          title,
          levelId,
          topic,
          description,
          gameType,
          targetGrade,
          emoji,
          tagsText,
          isPublished,
          questions,
        })
      );
    } catch {
      // Ignore quota errors
    }
  }, [
    isEditing,
    savedGame,
    title,
    levelId,
    topic,
    description,
    gameType,
    targetGrade,
    emoji,
    tagsText,
    isPublished,
    questions,
  ]);

  const handleCoverChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg("Cover image must be under 5 MB.");
      return;
    }
    setErrorMsg(null);
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
  };

  const updateQuestion = (id: string, patch: Partial<DraftQuestion>) => {
    setQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, ...patch } : q))
    );
  };

  const updateOption = (id: string, idx: number, value: string) => {
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== id) return q;
        const nextOpts = [...q.options] as [string, string, string, string];
        const prevVal = nextOpts[idx];
        nextOpts[idx] = value;
        const nextCorrect =
          q.correct_answer === prevVal ? value : q.correct_answer;
        return { ...q, options: nextOpts, correct_answer: nextCorrect };
      })
    );
  };

  const addQuestion = (type: QuestionType = "mcq") => {
    const blank = createBlankQuestion();
    blank.question_type = type;
    if (type === "clock") {
      blank.prompt = "Set the clock to 4 o'clock (04:00)";
      blank.options = ["04:00", "04:30", "08:00", "03:00"];
      blank.correct_answer = "04:00";
    }
    setQuestions((prev) => [...prev, blank]);
  };

  const removeQuestion = (id: string) => {
    setQuestions((prev) =>
      prev.length > 1 ? prev.filter((q) => q.id !== id) : prev
    );
  };

  const validateStep1 = () => {
    if (!title.trim()) {
      setErrorMsg("Please enter a game title.");
      return false;
    }
    if (!topic.trim()) {
      setErrorMsg("Please enter a topic.");
      return false;
    }
    if (!levelId) {
      setErrorMsg("Please choose an education level (TK, SD, or SMP).");
      return false;
    }
    setErrorMsg(null);
    return true;
  };

  const validateStep2 = () => {
    if (questions.length === 0) {
      setErrorMsg("Please add at least one question.");
      return false;
    }
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.prompt.trim()) {
        setErrorMsg(`Question #${i + 1} needs a prompt.`);
        return false;
      }
      if (!q.correct_answer.trim()) {
        setErrorMsg(`Question #${i + 1} needs a correct answer.`);
        return false;
      }
      if (q.question_type === "clock") {
        if (!/^\d{1,2}:\d{2}$/.test(q.correct_answer.trim())) {
          setErrorMsg(
            `Question #${i + 1} (Analog Clock) needs a time like "03:30" or "07:00".`
          );
          return false;
        }
      } else {
        const filledOptions = q.options.map((o) => o.trim()).filter(Boolean);
        if (filledOptions.length < 2) {
          setErrorMsg(`Question #${i + 1} needs at least 2 answer choices.`);
          return false;
        }
      }
    }
    setErrorMsg(null);
    return true;
  };

  const buildQuestionPayload = (q: DraftQuestion, idx: number, gameId: string) => {
    const cleanOpts = q.options.map((o) => o.trim()).filter(Boolean);
    const finalAnswer = q.correct_answer.trim();
    if (!cleanOpts.includes(finalAnswer)) {
      cleanOpts.unshift(finalAnswer);
    }
    return {
      game_id: gameId,
      prompt: q.prompt.trim(),
      correct_answer: finalAnswer,
      options: cleanOpts.slice(0, 4),
      question_type: q.question_type,
      difficulty: q.difficulty,
      sort_order: idx + 1,
    };
  };

  const handleSave = async () => {
    if (!userId) {
      setErrorMsg("Please sign in first to save your game to Supabase.");
      return;
    }
    if (!validateStep1() || !validateStep2()) return;

    setSaving(true);
    setErrorMsg(null);

    try {
      const supabase = createClient();
      let coverImageUrl: string | null = initialGame?.cover_image_url ?? null;

      if (coverFile) {
        const ext = coverFile.name.split(".").pop()?.toLowerCase() || "png";
        const filePath = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("game-assets")
          .upload(filePath, coverFile, { upsert: true });
        if (uploadError) {
          throw new Error(`Cover upload failed: ${uploadError.message}`);
        }
        const { data: pubData } = supabase.storage
          .from("game-assets")
          .getPublicUrl(filePath);
        coverImageUrl = pubData.publicUrl;
      }

      const tags = tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const gameConfig = {
        ...(initialGame?.config ?? {}),
        emoji: emoji.trim() || "🎮",
        target_grade:
          targetGrade.trim() ||
          levels.find((l) => l.id === levelId)?.name ||
          "All Grades",
        curriculum_tags: tags,
        learning_objectives: initialGame?.config.learning_objectives ?? [
          `Practice and master ${topic.trim()} through collaborative team gameplay.`,
        ],
        how_to_play: initialGame?.config.how_to_play ?? [
          "Split the class into Team A (Red / Left) and Team B (Blue / Right).",
          "Choose your preferred mode and race to answer each question accurately!",
        ],
        default_mode:
          gameType === "clock" ? "clock" : gameType === "quiz" ? "mcq" : "all",
        default_question_count:
          initialGame?.config.default_question_count ?? 10,
      };

      let targetGameId = initialGame?.id ?? "";

      if (isEditing && initialGame) {
        // Update existing game metadata
        const { error: updateError } = await supabase
          .from("games")
          .update({
            level_id: levelId,
            title: title.trim(),
            topic: topic.trim(),
            description:
              description.trim() ||
              `Custom interactive English game about ${topic.trim()} created with English Play Game Builder.`,
            cover_image_url: coverImageUrl,
            game_type: gameType,
            is_published: isPublished,
            config: gameConfig,
          })
          .eq("id", initialGame.id);

        if (updateError) throw new Error(updateError.message);

        // Sync questions: delete removed, update existing, insert new
        const originalIds = new Set(initialQuestions.map((q) => q.id));
        const keptExistingIds = new Set(
          questions.filter((q) => q.isExisting && originalIds.has(q.id)).map((q) => q.id)
        );
        const idsToDelete = [...originalIds].filter(
          (id) => !keptExistingIds.has(id)
        );

        if (idsToDelete.length > 0) {
          const { error: delErr } = await supabase
            .from("questions")
            .delete()
            .in("id", idsToDelete);
          if (delErr) throw new Error(delErr.message);
        }

        const existingUpdates = questions
          .map((q, idx) => ({ q, idx }))
          .filter(({ q }) => q.isExisting && originalIds.has(q.id));

        for (const { q, idx } of existingUpdates) {
          const payload = buildQuestionPayload(q, idx, initialGame.id);
          const { error: updErr } = await supabase
            .from("questions")
            .update({
              prompt: payload.prompt,
              correct_answer: payload.correct_answer,
              options: payload.options,
              question_type: payload.question_type,
              difficulty: payload.difficulty,
              sort_order: payload.sort_order,
            })
            .eq("id", q.id);
          if (updErr) throw new Error(updErr.message);
        }

        const newInserts = questions
          .map((q, idx) => ({ q, idx }))
          .filter(({ q }) => !q.isExisting || !originalIds.has(q.id))
          .map(({ q, idx }) => buildQuestionPayload(q, idx, initialGame.id));

        if (newInserts.length > 0) {
          const { error: insErr } = await supabase
            .from("questions")
            .insert(newInserts);
          if (insErr) throw new Error(insErr.message);
        }
      } else {
        // Insert new game
        const { data: insertedGame, error: gameError } = await supabase
          .from("games")
          .insert({
            level_id: levelId,
            title: title.trim(),
            topic: topic.trim(),
            description:
              description.trim() ||
              `Custom interactive English game about ${topic.trim()} created with English Play Game Builder.`,
            cover_image_url: coverImageUrl,
            game_type: gameType,
            is_published: isPublished,
            created_by: userId,
            config: gameConfig,
          })
          .select("id")
          .single();

        if (gameError || !insertedGame) {
          throw new Error(gameError?.message || "Failed to create game.");
        }
        targetGameId = insertedGame.id;

        const questionRows = questions.map((q, idx) =>
          buildQuestionPayload(q, idx, insertedGame.id)
        );
        const { error: qError } = await supabase
          .from("questions")
          .insert(questionRows);
        if (qError) throw new Error(qError.message);

        try {
          window.localStorage.removeItem(DRAFT_STORAGE_KEY);
        } catch {
          // Ignore
        }
      }

      setSavedGame({ id: targetGameId, title: title.trim() });
      setSaving(false);
      router.refresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not save game right now."
      );
      setSaving(false);
    }
  };

  // ======================== SAVED SUCCESS SCREEN (with Share / QR) ========================
  if (savedGame) {
    return (
      <div className="mx-auto max-w-2xl px-4 pb-16 pt-12 sm:px-6">
        <div className="animate-pop-in overflow-hidden rounded-[2rem] border border-emerald-200 bg-white text-center shadow-2xl">
          <div className="bg-gradient-to-r from-emerald-500 to-teal-500 px-6 py-10 text-white">
            <CheckCircle2 className="mx-auto h-16 w-16 text-[#FFEB00]" />
            <h1 className="mt-3 font-display text-3xl font-bold sm:text-4xl">
              {isEditing ? "Changes Saved!" : "Game Published!"}
            </h1>
            <p className="mt-1.5 text-sm font-semibold text-emerald-50 sm:text-base">
              &ldquo;{savedGame.title}&rdquo; is saved live in Supabase and ready
              to play.
            </p>
          </div>

          <div className="space-y-4 p-6 sm:p-8">
            <button
              type="button"
              onClick={() => setShareModalOpen(true)}
              className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full bg-[#FFEB00] px-6 py-3 text-base font-extrabold text-[#1A1A1A] shadow-md transition-transform hover:scale-[1.02]"
            >
              <QrCode className="h-5 w-5" />
              Share Link &amp; Scannable QR Code
            </button>

            <div className="grid gap-3 sm:grid-cols-2">
              <Link
                href={`/play/${savedGame.id}`}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-sky-600 to-teal-500 px-5 py-2.5 text-sm font-extrabold text-white shadow"
              >
                <Play className="h-4 w-4 fill-current" />
                Play Now
              </Link>
              <Link
                href={`/games/${savedGame.id}`}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border-2 border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50"
              >
                <ExternalLink className="h-4 w-4" />
                Open Game Details
              </Link>
            </div>

            <div className="flex flex-wrap justify-center gap-4 pt-2 text-sm font-bold">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 text-sky-700 hover:underline"
              >
                <LayoutDashboard className="h-4 w-4" />
                Go to Dashboard
              </Link>
              <button
                type="button"
                onClick={() => {
                  setSavedGame(null);
                  if (!isEditing) {
                    setTitle("");
                    setTopic("");
                    setDescription("");
                    setQuestions([createBlankQuestion()]);
                    setStep(1);
                  }
                }}
                className="text-slate-600 hover:text-slate-900 hover:underline"
              >
                {isEditing ? "Keep Editing" : "Create Another Game"}
              </button>
            </div>
          </div>
        </div>

        <ShareQrModal
          open={shareModalOpen}
          onClose={() => setShareModalOpen(false)}
          gameId={savedGame.id}
          gameTitle={savedGame.title}
        />
      </div>
    );
  }

  const selectedLevel = levels.find((l) => l.id === levelId);

  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 pt-8 sm:px-6">
      <div className="text-center">
        <span className="inline-flex items-center gap-2 rounded-full bg-[#FFEB00] px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-[#1A1A1A]">
          <Sparkles className="h-4 w-4" />
          {isEditing ? "Edit Custom Game" : "Interactive Game Builder"}
        </span>
        <h1 className="mt-3 font-display text-3xl font-bold text-slate-900 sm:text-4xl">
          {isEditing ? `Editing: ${initialGame?.title}` : "Try To Make Your Own Game!"}
        </h1>
        <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
          {isEditing
            ? "Update your game details, edit existing questions, or add new challenges."
            : "Teachers and students can design custom quizzes, pronoun drills, or analog clock challenges and save them straight to Supabase."}
        </p>
      </div>

      {!userId && (
        <div className="mt-6 flex flex-col items-center justify-between gap-4 rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 sm:flex-row sm:px-6">
          <div className="text-sm text-amber-950">
            <p className="font-extrabold">
              Sign in required to save directly to Supabase
            </p>
            <p className="mt-0.5 text-xs text-amber-800 sm:text-sm">
              You can draft your whole game right now — your progress is saved
              locally in your browser while you log in!
            </p>
          </div>
          <Link
            href="/login?next=/builder"
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#222222] px-5 py-2.5 text-sm font-extrabold text-[#FFEB00] hover:bg-slate-800"
          >
            <LogIn className="h-4 w-4" />
            Sign In / Register
          </Link>
        </div>
      )}

      {userId && (
        <p className="mt-4 text-center text-xs font-semibold text-emerald-700">
          ✓ Signed in as <span className="font-bold">{userEmail}</span> — ready
          to {isEditing ? "save changes" : "publish to English Play"}!
        </p>
      )}

      {/* Stepper */}
      <div className="mt-6 grid grid-cols-3 gap-2">
        {[
          { num: 1 as const, label: "1. Game Info" },
          { num: 2 as const, label: "2. Questions" },
          { num: 3 as const, label: "3. Review & Save" },
        ].map((item) => (
          <button
            key={item.num}
            type="button"
            onClick={() => setStep(item.num)}
            className={`rounded-2xl border-2 px-3 py-3 text-xs font-extrabold transition-all sm:text-sm ${
              step === item.num
                ? "border-sky-600 bg-sky-600 text-white shadow-md"
                : step > item.num
                  ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                  : "border-slate-200 bg-white text-slate-500"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mt-4 flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-800"
        >
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="mt-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-lg sm:p-8">
        {step === 1 && (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-12">
              <div className="sm:col-span-9">
                <label className="block text-sm font-extrabold text-slate-800">
                  Game Title *
                </label>
                <input
                  type="text"
                  maxLength={140}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Classroom Pronoun Battle"
                  className="mt-1.5 h-12 w-full rounded-xl border-2 border-slate-200 px-4 text-base font-semibold focus:border-sky-500 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-sm font-extrabold text-slate-800">
                  Icon / Emoji
                </label>
                <input
                  type="text"
                  maxLength={4}
                  value={emoji}
                  onChange={(e) => setEmoji(e.target.value)}
                  className="mt-1.5 h-12 w-full rounded-xl border-2 border-slate-200 px-4 text-center text-2xl focus:border-sky-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-sm font-extrabold text-slate-800">
                  Education Level *
                </label>
                <select
                  value={levelId}
                  onChange={(e) => setLevelId(e.target.value)}
                  className="mt-1.5 h-12 w-full rounded-xl border-2 border-slate-200 bg-white px-3 text-sm font-bold focus:border-sky-500 focus:outline-none"
                >
                  {levels.map((lvl) => (
                    <option key={lvl.id} value={lvl.id}>
                      {lvl.slug.toUpperCase()} — {lvl.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-extrabold text-slate-800">
                  Topic *
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g., Pronouns & Time"
                  className="mt-1.5 h-12 w-full rounded-xl border-2 border-slate-200 px-4 text-sm font-semibold focus:border-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-extrabold text-slate-800">
                  Game Type
                </label>
                <select
                  value={gameType}
                  onChange={(e) => setGameType(e.target.value as GameType)}
                  className="mt-1.5 h-12 w-full rounded-xl border-2 border-slate-200 bg-white px-3 text-sm font-bold focus:border-sky-500 focus:outline-none"
                >
                  <option value="time_race">Time Race (Mixed)</option>
                  <option value="quiz">Speed Quiz (MCQ)</option>
                  <option value="clock">Interactive Analog Clock</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-extrabold text-slate-800">
                Description
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tell teachers and students what this game teaches and how to play..."
                className="mt-1.5 w-full rounded-xl border-2 border-slate-200 px-4 py-3 text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-extrabold text-slate-800">
                  Target Grade
                </label>
                <input
                  type="text"
                  value={targetGrade}
                  onChange={(e) => setTargetGrade(e.target.value)}
                  placeholder="e.g., Elementary Grade 4"
                  className="mt-1.5 h-11 w-full rounded-xl border-2 border-slate-200 px-4 text-sm font-semibold focus:border-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-extrabold text-slate-800">
                  Curriculum Tags (comma separated)
                </label>
                <input
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="Vocabulary, Speaking, SD"
                  className="mt-1.5 h-11 w-full rounded-xl border-2 border-slate-200 px-4 text-sm font-semibold focus:border-sky-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-extrabold text-slate-800">
                Custom Cover Banner (optional, stored in Supabase Storage)
              </label>
              <div className="mt-2 flex flex-wrap items-center gap-4">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border-2 border-dashed border-sky-300 bg-sky-50 px-5 py-2.5 text-sm font-bold text-sky-800 hover:bg-sky-100">
                  <Upload className="h-4 w-4" />
                  {coverPreview ? "Replace Image" : "Choose Image (PNG/JPG/WebP)"}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleCoverChange}
                    className="sr-only"
                  />
                </label>
                {coverPreview && (
                  <img
                    src={coverPreview}
                    alt="Cover preview"
                    className="h-16 w-28 rounded-xl border border-slate-200 object-cover"
                  />
                )}
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-sm font-bold text-slate-800">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-sky-600"
              />
              Publish immediately so students and classes can play right away
            </label>

            <div className="flex justify-end pt-3">
              <button
                type="button"
                onClick={() => {
                  if (validateStep1()) setStep(2);
                }}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-gradient-to-r from-sky-600 to-teal-500 px-7 py-3 text-base font-extrabold text-white shadow-lg hover:scale-[1.02]"
              >
                Next: {isEditing ? "Edit Questions" : "Add Questions"}
                <ArrowRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-2xl font-bold text-slate-900">
                Questions ({questions.length})
              </h2>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => addQuestion("mcq")}
                  className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-4 py-2 text-xs font-extrabold text-sky-800 hover:bg-sky-200"
                >
                  <Plus className="h-4 w-4" />
                  <HelpCircle className="h-3.5 w-3.5" />
                  Add Quiz Q
                </button>
                <button
                  type="button"
                  onClick={() => addQuestion("clock")}
                  className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-4 py-2 text-xs font-extrabold text-amber-900 hover:bg-amber-200"
                >
                  <Plus className="h-4 w-4" />
                  <Clock className="h-3.5 w-3.5" />
                  Add Clock Q
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {questions.map((q, idx) => (
                <div
                  key={q.id}
                  className="rounded-2xl border-2 border-slate-200 bg-slate-50/60 p-4 sm:p-5"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-[#222222] px-3 py-1 text-xs font-extrabold text-[#FFEB00]">
                      Question #{idx + 1}
                    </span>
                    <div className="flex items-center gap-2">
                      <select
                        value={q.question_type}
                        onChange={(e) =>
                          updateQuestion(q.id, {
                            question_type: e.target.value as QuestionType,
                          })
                        }
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold"
                      >
                        <option value="mcq">Multiple Choice</option>
                        <option value="pronoun">Pronoun Drill</option>
                        <option value="clock">Analog Clock</option>
                      </select>
                      <select
                        value={q.difficulty}
                        onChange={(e) =>
                          updateQuestion(q.id, {
                            difficulty: e.target.value as DifficultyLevel,
                          })
                        }
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold"
                      >
                        <option value="easy">Easy</option>
                        <option value="medium">Medium</option>
                        <option value="hard">Hard</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => removeQuestion(q.id)}
                        disabled={questions.length === 1}
                        className="rounded-lg p-1.5 text-red-600 hover:bg-red-100 disabled:opacity-30"
                        aria-label={`Remove question ${idx + 1}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <input
                    type="text"
                    value={q.prompt}
                    onChange={(e) =>
                      updateQuestion(q.id, { prompt: e.target.value })
                    }
                    placeholder={
                      q.question_type === "clock"
                        ? "e.g., Set the clock to quarter past seven (07:15)"
                        : "e.g., Sarah loves painting. ___ uses bright colors."
                    }
                    className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold focus:border-sky-500 focus:outline-none"
                  />

                  {q.question_type === "clock" ? (
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <label className="text-xs font-extrabold text-slate-700">
                        Target Time (HH:MM, 12-hour):
                      </label>
                      <input
                        type="text"
                        value={q.correct_answer}
                        onChange={(e) =>
                          updateQuestion(q.id, {
                            correct_answer: e.target.value,
                            options: [
                              e.target.value,
                              q.options[1] || "06:00",
                              q.options[2] || "09:00",
                              q.options[3] || "12:00",
                            ],
                          })
                        }
                        placeholder="03:30"
                        className="h-10 w-28 rounded-xl border border-amber-300 bg-white px-3 font-mono text-sm font-bold focus:border-amber-500 focus:outline-none"
                      />
                      <span className="text-xs text-slate-500">
                        Players will drag the analog clock hands to match!
                      </span>
                    </div>
                  ) : (
                    <div className="mt-3">
                      <p className="mb-1.5 text-xs font-bold text-slate-600">
                        Answer choices (tap the radio circle to mark the correct
                        answer):
                      </p>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {q.options.map((opt, optIdx) => {
                          const isCorrect =
                            opt.trim() !== "" && q.correct_answer === opt;
                          return (
                            <div
                              key={optIdx}
                              className={`flex items-center gap-2 rounded-xl border-2 px-3 py-1.5 ${
                                isCorrect
                                  ? "border-emerald-500 bg-emerald-50"
                                  : "border-slate-200 bg-white"
                              }`}
                            >
                              <input
                                type="radio"
                                name={`correct-${q.id}`}
                                checked={isCorrect}
                                onChange={() =>
                                  updateQuestion(q.id, { correct_answer: opt })
                                }
                                aria-label={`Mark choice ${optIdx + 1} as correct`}
                                className="h-4 w-4 accent-emerald-600"
                              />
                              <input
                                type="text"
                                value={opt}
                                onChange={(e) =>
                                  updateOption(q.id, optIdx, e.target.value)
                                }
                                placeholder={`Choice ${optIdx + 1}`}
                                className="h-8 w-full bg-transparent text-sm font-semibold focus:outline-none"
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="flex flex-wrap justify-between gap-3 pt-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full border-2 border-slate-300 bg-white px-6 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>
              <button
                type="button"
                onClick={() => {
                  if (validateStep2()) setStep(3);
                }}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-gradient-to-r from-sky-600 to-teal-500 px-7 py-3 text-base font-extrabold text-white shadow-lg hover:scale-[1.02]"
              >
                Review &amp; Save
                <ArrowRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-sky-600 px-3 py-0.5 text-xs font-extrabold text-white">
                  {selectedLevel
                    ? `${selectedLevel.slug.toUpperCase()} · ${selectedLevel.name}`
                    : "Level"}
                </span>
                <span className="rounded-full bg-white px-3 py-0.5 text-xs font-bold text-slate-700">
                  {questions.length} Questions
                </span>
                <span className="rounded-full bg-white px-3 py-0.5 text-xs font-bold text-slate-700">
                  {isPublished ? "Published" : "Draft"}
                </span>
              </div>
              <h2 className="mt-2 font-display text-2xl font-bold text-slate-900">
                {emoji} {title || "Untitled Game"}
              </h2>
              <p className="mt-1 text-sm font-bold text-sky-800">{topic}</p>
              {description && (
                <p className="mt-2 text-sm text-slate-700">{description}</p>
              )}
            </div>

            <div>
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-500">
                Question Preview
              </h3>
              <ul className="mt-2 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
                {questions.map((q, idx) => (
                  <li
                    key={q.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
                  >
                    <span className="font-semibold text-slate-800">
                      <span className="mr-2 font-extrabold text-sky-700">
                        {idx + 1}.
                      </span>
                      {q.prompt}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-extrabold text-emerald-800">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {q.correct_answer}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full border-2 border-slate-300 bg-white px-6 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft className="h-4 w-4" />
                Edit Questions
              </button>

              {userId ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSave}
                  className="inline-flex min-h-[52px] items-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-teal-500 px-8 py-3 text-base font-extrabold text-white shadow-lg transition-transform hover:scale-[1.02] disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      Saving to Supabase...
                    </>
                  ) : (
                    <>
                      <Save className="h-5 w-5" />
                      {isEditing ? "Save Changes" : "Save & Publish Game"}
                    </>
                  )}
                </button>
              ) : (
                <Link
                  href="/login?next=/builder"
                  className="inline-flex min-h-[52px] items-center gap-2 rounded-full bg-[#222222] px-7 py-3 text-base font-extrabold text-[#FFEB00] shadow-lg hover:bg-slate-800"
                >
                  <LogIn className="h-5 w-5" />
                  Sign In to Save Game
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

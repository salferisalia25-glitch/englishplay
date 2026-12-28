import type {
  GameConfig,
  GameWithLevel,
  ParsedGame,
  ParsedQuestion,
  QuestionRow,
} from "@/types/database";

export function parseGameConfig(raw: unknown): GameConfig {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {};
  }
  const obj = raw as Record<string, unknown>;
  const toStringArray = (val: unknown): string[] | undefined => {
    if (!Array.isArray(val)) return undefined;
    return val.filter((item): item is string => typeof item === "string");
  };

  return {
    learning_objectives: toStringArray(obj.learning_objectives),
    target_grade:
      typeof obj.target_grade === "string" ? obj.target_grade : undefined,
    how_to_play: toStringArray(obj.how_to_play),
    curriculum_tags: toStringArray(obj.curriculum_tags),
    default_mode:
      obj.default_mode === "all" ||
      obj.default_mode === "mcq" ||
      obj.default_mode === "clock"
        ? obj.default_mode
        : undefined,
    default_question_count:
      obj.default_question_count === 10 ||
      obj.default_question_count === 20 ||
      obj.default_question_count === 40
        ? obj.default_question_count
        : undefined,
    accent_color:
      typeof obj.accent_color === "string" ? obj.accent_color : undefined,
    emoji: typeof obj.emoji === "string" ? obj.emoji : undefined,
  };
}

export function parseGame(row: GameWithLevel): ParsedGame {
  return {
    ...row,
    config: parseGameConfig(row.config),
  };
}

export function parseQuestion(row: QuestionRow): ParsedQuestion {
  const options = Array.isArray(row.options)
    ? row.options.filter((v): v is string => typeof v === "string")
    : [];
  return { ...row, options };
}

export function getGameCoverFallback(game: ParsedGame): string {
  if (game.cover_image_url) return game.cover_image_url;
  const slug = game.levels?.slug;
  if (game.game_type === "time_race" && slug !== "smp") {
    return "/images/cover-time-race.jpg";
  }
  if (slug === "tk") return "/images/cover-tk.jpg";
  if (slug === "smp") return "/images/cover-smp.jpg";
  return "/images/cover-time-race.jpg";
}

export function formatLevelBadge(slug?: string | null): {
  label: string;
  short: string;
  classes: string;
} {
  switch (slug) {
    case "tk":
      return {
        label: "TK · Kindergarten",
        short: "TK",
        classes: "bg-emerald-100 text-emerald-800 border-emerald-200",
      };
    case "sd":
      return {
        label: "SD · Elementary School",
        short: "SD",
        classes: "bg-sky-100 text-sky-800 border-sky-200",
      };
    case "smp":
      return {
        label: "SMP · Junior High School",
        short: "SMP",
        classes: "bg-violet-100 text-violet-800 border-violet-200",
      };
    default:
      return {
        label: "English Play",
        short: "ALL",
        classes: "bg-slate-100 text-slate-700 border-slate-200",
      };
  }
}

export function formatGameTypeLabel(type: string): string {
  switch (type) {
    case "time_race":
      return "Time Race (Split-Screen)";
    case "clock":
      return "Interactive Clock";
    case "quiz":
    default:
      return "Speed Quiz";
  }
}

export function parseTimeString(value: string): {
  hours: number;
  minutes: number;
} {
  const match = value.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return { hours: 12, minutes: 0 };
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  hours = hours % 12;
  if (hours === 0) hours = 12;
  return {
    hours,
    minutes: Math.max(0, Math.min(59, minutes)),
  };
}

export function formatTime12h(hours: number, minutes: number): string {
  const h = ((hours % 12) + 12) % 12 || 12;
  const m = Math.max(0, Math.min(59, Math.round(minutes)));
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function timesMatch(
  a: { hours: number; minutes: number },
  targetStr: string
): boolean {
  const target = parseTimeString(targetStr);
  const aH = ((a.hours % 12) + 12) % 12 || 12;
  const tH = ((target.hours % 12) + 12) % 12 || 12;
  return aH === tH && a.minutes === target.minutes;
}

export function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildWhatsAppUrl(phone: string, message?: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  const cleanPhone = digits || "6281234567890";
  const text = encodeURIComponent(
    message ||
      "Halo Admin English Play FKIP PBI UNSUB! Saya ingin bertanya tentang media pembelajaran interaktif."
  );
  return `https://wa.me/${cleanPhone}?text=${text}`;
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

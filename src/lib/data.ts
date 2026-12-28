import { createClient } from "@/lib/supabase/server";
import { buildWhatsAppUrl, parseGame, parseQuestion } from "@/lib/game-utils";
import type {
  GameSessionRow,
  GameWithLevel,
  LevelRow,
  ParsedGame,
  ParsedQuestion,
  TeamMemberRow,
} from "@/types/database";

export async function getWhatsAppConfig(): Promise<{
  phone: string;
  message: string;
  url: string;
}> {
  const envPhone = process.env.NEXT_PUBLIC_WHATSAPP_ADMIN?.trim();
  const envMessage = process.env.NEXT_PUBLIC_WHATSAPP_MESSAGE?.trim();

  let dbPhone = "";
  let dbMessage = "";

  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("app_settings")
      .select("key, value")
      .in("key", ["whatsapp_admin_number", "whatsapp_admin_message"]);

    if (data) {
      for (const row of data) {
        if (row.key === "whatsapp_admin_number") dbPhone = row.value.trim();
        if (row.key === "whatsapp_admin_message") dbMessage = row.value.trim();
      }
    }
  } catch {
    // Fall back gracefully to env/default
  }

  // Database app_settings take precedence so Dashboard edits reflect live everywhere;
  // env vars serve as fallback defaults.
  const phone = dbPhone || envPhone || "6281234567890";
  const message =
    dbMessage ||
    envMessage ||
    "Halo Admin English Play FKIP PBI UNSUB! Saya ingin bertanya tentang media pembelajaran interaktif.";

  return {
    phone,
    message,
    url: buildWhatsAppUrl(phone, message),
  };
}

export async function getLevels(): Promise<LevelRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("levels")
    .select("*")
    .order("sort_order", { ascending: true });

  if (error || !data) return [];
  return data;
}

export async function getPublishedGames(options?: {
  levelSlug?: string;
  search?: string;
}): Promise<ParsedGame[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("games")
    .select("*, levels(*)")
    .eq("is_published", true)
    .order("created_at", { ascending: true });

  if (error || !data) return [];

  // Count questions per game cleanly
  const gameIds = data.map((g) => g.id);
  const counts = new Map<string, number>();

  if (gameIds.length > 0) {
    const { data: qRows } = await supabase
      .from("questions")
      .select("game_id")
      .in("game_id", gameIds);

    if (qRows) {
      for (const q of qRows) {
        counts.set(q.game_id, (counts.get(q.game_id) ?? 0) + 1);
      }
    }
  }

  let games = (data as unknown as GameWithLevel[]).map((row) =>
    parseGame({
      ...row,
      question_count: counts.get(row.id) ?? 0,
    })
  );

  if (options?.levelSlug && options.levelSlug !== "all") {
    games = games.filter((g) => g.levels?.slug === options.levelSlug);
  }

  if (options?.search?.trim()) {
    const term = options.search.trim().toLowerCase();
    games = games.filter(
      (g) =>
        g.title.toLowerCase().includes(term) ||
        g.topic.toLowerCase().includes(term) ||
        g.description.toLowerCase().includes(term) ||
        (g.levels?.slug ?? "").toLowerCase().includes(term) ||
        (g.levels?.name ?? "").toLowerCase().includes(term) ||
        (g.config.curriculum_tags ?? []).some((t) =>
          t.toLowerCase().includes(term)
        )
    );
  }

  return games;
}

export async function getGameById(id: string): Promise<{
  game: ParsedGame | null;
  questions: ParsedQuestion[];
  sessions: GameSessionRow[];
}> {
  const supabase = await createClient();

  const { data: gameData, error: gameError } = await supabase
    .from("games")
    .select("*, levels(*)")
    .eq("id", id)
    .maybeSingle();

  if (gameError || !gameData) {
    return { game: null, questions: [], sessions: [] };
  }

  const [{ data: qData }, { data: sData }] = await Promise.all([
    supabase
      .from("questions")
      .select("*")
      .eq("game_id", id)
      .order("sort_order", { ascending: true }),
    supabase
      .from("game_sessions")
      .select("*")
      .eq("game_id", id)
      .order("played_at", { ascending: false })
      .limit(12),
  ]);

  const parsedQuestions = (qData ?? []).map(parseQuestion);
  const parsedGame = parseGame({
    ...(gameData as unknown as GameWithLevel),
    question_count: parsedQuestions.length,
  });

  return {
    game: parsedGame,
    questions: parsedQuestions,
    sessions: sData ?? [],
  };
}

export async function getTeamMembers(): Promise<TeamMemberRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("team_members")
    .select("*")
    .order("sort_order", { ascending: true });

  if (error || !data) return [];
  return data;
}

export async function getRecentSessions(limit = 30): Promise<
  Array<
    GameSessionRow & {
      games: {
        id: string;
        title: string;
        topic: string;
        levels: { slug: string; name: string } | null;
      } | null;
    }
  >
> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("game_sessions")
    .select("*, games(id, title, topic, levels(slug, name))")
    .order("played_at", { ascending: false })
    .limit(limit);

  if (error || !data) return [];
  return data as unknown as Array<
    GameSessionRow & {
      games: {
        id: string;
        title: string;
        topic: string;
        levels: { slug: string; name: string } | null;
      } | null;
    }
  >;
}

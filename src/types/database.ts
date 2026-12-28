export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "17.2";
  };
  public: {
    Tables: {
      app_settings: {
        Row: {
          description: string;
          key: string;
          updated_at: string;
          value: string;
        };
        Insert: {
          description?: string;
          key: string;
          updated_at?: string;
          value: string;
        };
        Update: {
          description?: string;
          key?: string;
          updated_at?: string;
          value?: string;
        };
        Relationships: [];
      };
      game_sessions: {
        Row: {
          correct_count: number;
          duration_seconds: number | null;
          game_id: string;
          id: string;
          mode: string;
          played_at: string;
          question_count: number;
          team_a_name: string;
          team_a_score: number;
          team_b_name: string;
          team_b_score: number;
          topic_stats: Json;
          total_attempts: number;
        };
        Insert: {
          correct_count?: number;
          duration_seconds?: number | null;
          game_id: string;
          id?: string;
          mode?: string;
          played_at?: string;
          question_count: number;
          team_a_name: string;
          team_a_score?: number;
          team_b_name: string;
          team_b_score?: number;
          topic_stats?: Json;
          total_attempts?: number;
        };
        Update: {
          correct_count?: number;
          duration_seconds?: number | null;
          game_id?: string;
          id?: string;
          mode?: string;
          played_at?: string;
          question_count?: number;
          team_a_name?: string;
          team_a_score?: number;
          team_b_name?: string;
          team_b_score?: number;
          topic_stats?: Json;
          total_attempts?: number;
        };
        Relationships: [
          {
            foreignKeyName: "game_sessions_game_id_fkey";
            columns: ["game_id"];
            isOneToOne: false;
            referencedRelation: "games";
            referencedColumns: ["id"];
          },
        ];
      };
      games: {
        Row: {
          config: Json;
          cover_image_url: string | null;
          created_at: string;
          created_by: string | null;
          description: string;
          game_type: string;
          id: string;
          is_published: boolean;
          level_id: string;
          title: string;
          topic: string;
        };
        Insert: {
          config?: Json;
          cover_image_url?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string;
          game_type: string;
          id?: string;
          is_published?: boolean;
          level_id: string;
          title: string;
          topic: string;
        };
        Update: {
          config?: Json;
          cover_image_url?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string;
          game_type?: string;
          id?: string;
          is_published?: boolean;
          level_id?: string;
          title?: string;
          topic?: string;
        };
        Relationships: [
          {
            foreignKeyName: "games_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "games_level_id_fkey";
            columns: ["level_id"];
            isOneToOne: false;
            referencedRelation: "levels";
            referencedColumns: ["id"];
          },
        ];
      };
      levels: {
        Row: {
          id: string;
          name: string;
          slug: string;
          sort_order: number;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          sort_order?: number;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          created_at: string;
          full_name: string;
          id: string;
          role: string;
        };
        Insert: {
          created_at?: string;
          full_name?: string;
          id: string;
          role?: string;
        };
        Update: {
          created_at?: string;
          full_name?: string;
          id?: string;
          role?: string;
        };
        Relationships: [];
      };
      questions: {
        Row: {
          correct_answer: string;
          difficulty: string;
          game_id: string;
          id: string;
          options: Json;
          prompt: string;
          question_type: string;
          sort_order: number;
        };
        Insert: {
          correct_answer: string;
          difficulty?: string;
          game_id: string;
          id?: string;
          options?: Json;
          prompt: string;
          question_type?: string;
          sort_order?: number;
        };
        Update: {
          correct_answer?: string;
          difficulty?: string;
          game_id?: string;
          id?: string;
          options?: Json;
          prompt?: string;
          question_type?: string;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: "questions_game_id_fkey";
            columns: ["game_id"];
            isOneToOne: false;
            referencedRelation: "games";
            referencedColumns: ["id"];
          },
        ];
      };
      team_members: {
        Row: {
          avatar_url: string | null;
          bio: string;
          id: string;
          name: string;
          role: string;
          sort_order: number;
        };
        Insert: {
          avatar_url?: string | null;
          bio?: string;
          id?: string;
          name: string;
          role: string;
          sort_order?: number;
        };
        Update: {
          avatar_url?: string | null;
          bio?: string;
          id?: string;
          name?: string;
          role?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

export type LevelRow = Database["public"]["Tables"]["levels"]["Row"];
export type GameRow = Database["public"]["Tables"]["games"]["Row"];
export type QuestionRow = Database["public"]["Tables"]["questions"]["Row"];
export type GameSessionRow = Database["public"]["Tables"]["game_sessions"]["Row"];
export type TeamMemberRow = Database["public"]["Tables"]["team_members"]["Row"];
export type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
export type AppSettingRow = Database["public"]["Tables"]["app_settings"]["Row"];

export type GameType = "time_race" | "quiz" | "clock";
export type LevelSlug = "tk" | "sd" | "smp";
export type QuestionType = "mcq" | "clock" | "pronoun" | "fill_blank" | "pair";
export type DifficultyLevel = "easy" | "medium" | "hard";

export interface GameConfig {
  learning_objectives?: string[];
  target_grade?: string;
  how_to_play?: string[];
  curriculum_tags?: string[];
  default_mode?: "all" | "mcq" | "clock";
  default_question_count?: 10 | 20 | 40;
  accent_color?: string;
  emoji?: string;
}

export interface GameWithLevel extends GameRow {
  levels: LevelRow | null;
  question_count?: number;
}

export interface ParsedGame extends Omit<GameWithLevel, "config"> {
  config: GameConfig;
}

export interface ParsedQuestion extends Omit<QuestionRow, "options"> {
  options: string[];
}

export type TopicStatEntry = {
  correct: number;
  attempts: number;
};

export type TopicStatMap = Record<string, TopicStatEntry>;

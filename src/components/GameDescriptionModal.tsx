"use client";

import { useEffect } from "react";
import Link from "next/link";
import {
  X,
  Play,
  Target,
  GraduationCap,
  ListChecks,
  Tag,
  HelpCircle,
  ExternalLink,
} from "lucide-react";
import type { ParsedGame } from "@/types/database";
import {
  formatGameTypeLabel,
  formatLevelBadge,
  getGameCoverFallback,
} from "@/lib/game-utils";

interface GameDescriptionModalProps {
  game: ParsedGame | null;
  onClose: () => void;
}

export function GameDescriptionModal({
  game,
  onClose,
}: GameDescriptionModalProps) {
  useEffect(() => {
    if (!game) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [game, onClose]);

  if (!game) return null;

  const badge = formatLevelBadge(game.levels?.slug);
  const coverSrc = getGameCoverFallback(game);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="game-modal-title"
    >
      <div
        className="fixed inset-0 bg-slate-950/65 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="animate-pop-in relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        {/* Banner Header */}
        <div className="relative h-44 shrink-0 overflow-hidden bg-sky-100 sm:h-52">
          <img
            src={coverSrc}
            alt={game.title}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-slate-900 shadow-md transition-transform hover:scale-105"
            aria-label="Close product description"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="absolute bottom-4 left-5 right-5">
            <div className="mb-1.5 flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-extrabold ${badge.classes}`}
              >
                {badge.label}
              </span>
              <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-bold text-slate-800">
                {formatGameTypeLabel(game.game_type)}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FFEB00] px-2.5 py-0.5 text-xs font-extrabold text-[#1A1A1A]">
                <HelpCircle className="h-3.5 w-3.5" />
                {game.question_count ?? 0} Questions
              </span>
            </div>
            <h2
              id="game-modal-title"
              className="font-display text-2xl font-bold text-white drop-shadow sm:text-3xl"
            >
              {game.config.emoji ? `${game.config.emoji} ` : ""}
              {game.title}
            </h2>
          </div>
        </div>

        {/* Scrollable Details */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
          <p className="text-base leading-relaxed text-slate-700">
            {game.description}
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-sky-100 bg-sky-50/70 p-4">
              <div className="flex items-center gap-2 text-sm font-extrabold text-sky-900">
                <GraduationCap className="h-4 w-4 text-sky-600" />
                Target Grade
              </div>
              <p className="mt-1 text-sm font-semibold text-slate-700">
                {game.config.target_grade || badge.label}
              </p>
            </div>
            <div className="rounded-2xl border border-amber-100 bg-amber-50/70 p-4">
              <div className="flex items-center gap-2 text-sm font-extrabold text-amber-900">
                <Tag className="h-4 w-4 text-amber-600" />
                Topic
              </div>
              <p className="mt-1 text-sm font-semibold text-slate-700">
                {game.topic}
              </p>
            </div>
          </div>

          {game.config.learning_objectives &&
            game.config.learning_objectives.length > 0 && (
              <div>
                <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
                  <Target className="h-5 w-5 text-emerald-600" />
                  Learning Objectives
                </h3>
                <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
                  {game.config.learning_objectives.map((obj, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

          {game.config.how_to_play && game.config.how_to_play.length > 0 && (
            <div>
              <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
                <ListChecks className="h-5 w-5 text-sky-600" />
                How to Play
              </h3>
              <ol className="mt-2 space-y-1.5 text-sm text-slate-700">
                {game.config.how_to_play.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sky-100 text-xs font-extrabold text-sky-800">
                      {idx + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {game.config.curriculum_tags &&
            game.config.curriculum_tags.length > 0 && (
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Curriculum Tags
                </h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {game.config.curriculum_tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
        </div>

        {/* Sticky Footer Actions */}
        <div className="flex flex-col-reverse gap-2.5 border-t border-slate-100 bg-slate-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <Link
            href={`/games/${game.id}`}
            onClick={onClose}
            className="inline-flex items-center justify-center gap-1.5 rounded-full border-2 border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-100"
          >
            <ExternalLink className="h-4 w-4" />
            Full Detail Page
          </Link>
          <Link
            href={`/play/${game.id}`}
            onClick={onClose}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-sky-600 to-teal-500 px-7 py-3 text-base font-extrabold text-white shadow-lg shadow-sky-500/25 transition-transform hover:scale-[1.02] active:scale-95"
          >
            <Play className="h-5 w-5 fill-current" />
            Play Now
          </Link>
        </div>
      </div>
    </div>
  );
}

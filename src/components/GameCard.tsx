"use client";

import { useState } from "react";
import Link from "next/link";
import { Play, Info, HelpCircle } from "lucide-react";
import type { ParsedGame } from "@/types/database";
import {
  formatGameTypeLabel,
  formatLevelBadge,
  getGameCoverFallback,
} from "@/lib/game-utils";
import { GameDescriptionModal } from "./GameDescriptionModal";

interface GameCardProps {
  game: ParsedGame;
}

export function GameCard({ game }: GameCardProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const badge = formatLevelBadge(game.levels?.slug);
  const coverSrc = getGameCoverFallback(game);

  return (
    <>
      <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-xl">
        {/* Cover Image */}
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-sky-100">
          <img
            src={coverSrc}
            alt={game.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/45 via-transparent to-transparent" />
          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            <span
              className={`rounded-full border px-2.5 py-0.5 text-xs font-extrabold shadow-sm ${badge.classes}`}
            >
              {badge.short}
            </span>
            <span className="rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-bold text-slate-800 shadow-sm">
              {formatGameTypeLabel(game.game_type)}
            </span>
          </div>
          {game.question_count !== undefined && (
            <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-[#FFEB00] px-2.5 py-0.5 text-xs font-extrabold text-[#1A1A1A] shadow">
              <HelpCircle className="h-3.5 w-3.5" />
              {game.question_count} Qs
            </span>
          )}
        </div>

        {/* Content */}
        <div className="flex flex-1 flex-col p-5">
          <p className="text-xs font-extrabold uppercase tracking-wider text-sky-700">
            {game.topic}
          </p>
          <h3 className="mt-1 font-display text-xl font-bold leading-snug text-slate-900">
            {game.config.emoji ? `${game.config.emoji} ` : ""}
            {game.title}
          </h3>
          <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-600">
            {game.description}
          </p>

          {/* Tags */}
          {game.config.curriculum_tags &&
            game.config.curriculum_tags.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {game.config.curriculum_tags.slice(0, 3).map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

          {/* Actions */}
          <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border-2 border-sky-200 bg-sky-50 px-3.5 py-2 text-sm font-bold text-sky-800 transition-colors hover:border-sky-400 hover:bg-sky-100 active:scale-95"
            >
              <Info className="h-4 w-4 shrink-0" />
              <span>Product Description</span>
            </button>
            <Link
              href={`/play/${game.id}`}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-sky-600 to-teal-500 px-4 py-2 text-sm font-extrabold text-white shadow-md shadow-sky-500/20 transition-transform hover:scale-[1.02] active:scale-95"
            >
              <Play className="h-4 w-4 fill-current shrink-0" />
              <span>Play Now</span>
            </Link>
          </div>
        </div>
      </article>

      <GameDescriptionModal
        game={modalOpen ? game : null}
        onClose={() => setModalOpen(false)}
      />
    </>
  );
}

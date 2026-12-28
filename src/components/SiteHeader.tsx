"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Menu,
  X,
  Search,
  ChevronDown,
  ChevronRight,
  Home,
  Gamepad2,
  Users,
  Sparkles,
  Trophy,
  LayoutDashboard,
  LogIn,
  LogOut,
  Play,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatLevelBadge } from "@/lib/game-utils";

export interface SearchableGame {
  id: string;
  title: string;
  topic: string;
  levelSlug: string;
  levelName: string;
  gameType: string;
  emoji?: string;
}

interface SiteHeaderProps {
  games: SearchableGame[];
  userEmail: string | null;
}

export function SiteHeader({ games, userEmail }: SiteHeaderProps) {
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [productAccordionOpen, setProductAccordionOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return games
      .filter(
        (g) =>
          g.title.toLowerCase().includes(q) ||
          g.topic.toLowerCase().includes(q) ||
          g.levelSlug.toLowerCase().includes(q) ||
          g.levelName.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [games, searchQuery]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDrawerOpen(false);
        setSearchFocused(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setSearchFocused(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, []);

  useEffect(() => {
    if (drawerOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchFocused(false);
    setDrawerOpen(false);
    if (q) {
      router.push(`/products?q=${encodeURIComponent(q)}`);
    } else {
      router.push("/products");
    }
  };

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    setDrawerOpen(false);
    router.push("/");
    router.refresh();
  };

  const closeDrawer = () => setDrawerOpen(false);

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-[#222222] text-white shadow-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:gap-4 sm:px-6">
          {/* Hamburger Menu Toggle */}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-white transition-colors hover:bg-white/10 active:scale-95"
            aria-label="Open navigation menu"
            aria-expanded={drawerOpen}
          >
            <Menu className="h-6 w-6" />
          </button>

          {/* Brand Wordmark */}
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2 rounded-lg py-1 pr-2 transition-opacity hover:opacity-90"
          >
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#FFEB00] to-amber-400 text-lg font-extrabold text-[#1A1A1A] shadow-sm">
              E
            </span>
            <div className="hidden flex-col leading-none sm:flex">
              <span className="font-display text-lg font-bold tracking-wide text-white">
                ENGLISH PLAY
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-yellow-300">
                FKIP PBI UNSUB
              </span>
            </div>
          </Link>

          {/* Live Search Bar */}
          <div
            ref={searchContainerRef}
            className="relative ml-auto flex-1 max-w-md"
          >
            <form onSubmit={handleSearchSubmit} role="search">
              <label htmlFor="site-search" className="sr-only">
                Search games by title, topic, or grade level
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="site-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchFocused(true);
                  }}
                  onFocus={() => setSearchFocused(true)}
                  placeholder="Search games, topics, TK / SD / SMP..."
                  className="h-10 w-full rounded-full border border-white/15 bg-white/10 pl-10 pr-4 text-sm text-white placeholder:text-slate-300 transition-colors focus:border-[#FFEB00] focus:bg-white focus:text-slate-900 focus:placeholder:text-slate-500 focus:outline-none"
                />
              </div>
            </form>

            {/* Instant Search Results Dropdown */}
            {searchFocused && searchQuery.trim().length > 0 && (
              <div className="absolute left-0 right-0 top-12 z-50 overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl">
                {filteredGames.length > 0 ? (
                  <ul className="divide-y divide-slate-100">
                    {filteredGames.map((game) => {
                      const badge = formatLevelBadge(game.levelSlug);
                      return (
                        <li key={game.id}>
                          <div className="flex items-center justify-between gap-2 px-4 py-3 transition-colors hover:bg-sky-50">
                            <Link
                              href={`/games/${game.id}`}
                              onClick={() => setSearchFocused(false)}
                              className="min-w-0 flex-1"
                            >
                              <div className="flex items-center gap-2">
                                <span aria-hidden="true">
                                  {game.emoji || "🎮"}
                                </span>
                                <span className="truncate text-sm font-bold text-slate-900">
                                  {game.title}
                                </span>
                              </div>
                              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                                <span
                                  className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${badge.classes}`}
                                >
                                  {badge.short}
                                </span>
                                <span className="truncate">{game.topic}</span>
                              </div>
                            </Link>
                            <Link
                              href={`/play/${game.id}`}
                              onClick={() => setSearchFocused(false)}
                              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-sky-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-700"
                            >
                              <Play className="h-3 w-3 fill-current" />
                              Play
                            </Link>
                          </div>
                        </li>
                      );
                    })}
                    <li className="bg-slate-50 px-4 py-2.5 text-center">
                      <button
                        type="button"
                        onClick={handleSearchSubmit}
                        className="text-xs font-bold text-sky-700 hover:underline"
                      >
                        View all results for &ldquo;{searchQuery.trim()}&rdquo;
                      </button>
                    </li>
                  </ul>
                ) : (
                  <div className="px-4 py-5 text-center text-sm text-slate-500">
                    No games found matching &ldquo;{searchQuery.trim()}&rdquo;.
                    <div className="mt-2">
                      <Link
                        href="/builder"
                        onClick={() => setSearchFocused(false)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-sky-700 hover:underline"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        Make your own game instead!
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Desktop Quick Account Button */}
          <div className="hidden shrink-0 items-center gap-2 md:flex">
            {userEmail ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-white/20"
              >
                <LayoutDashboard className="h-4 w-4 text-[#FFEB00]" />
                Dashboard
              </Link>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/25 px-3.5 py-2 text-xs font-bold text-white transition-colors hover:border-[#FFEB00] hover:text-[#FFEB00]"
              >
                <LogIn className="h-4 w-4" />
                Teacher Login
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Slide-out Dark Sidebar Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
        >
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px] transition-opacity"
            onClick={closeDrawer}
          />

          {/* Drawer Panel */}
          <aside className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col bg-[#1C1C1C] text-white shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#FFEB00] to-amber-400 text-lg font-extrabold text-[#1A1A1A]">
                  E
                </span>
                <div className="leading-tight">
                  <p className="font-display text-base font-bold text-white">
                    English Play
                  </p>
                  <p className="text-[11px] font-medium text-yellow-300">
                    FKIP PBI UNSUB
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-4">
              <ul className="space-y-1">
                <li>
                  <Link
                    href="/"
                    onClick={closeDrawer}
                    className="flex items-center gap-3 rounded-xl px-4 py-3 text-base font-bold text-white transition-colors hover:bg-white/10"
                  >
                    <Home className="h-5 w-5 text-[#FFEB00]" />
                    Home
                  </Link>
                </li>

                {/* Expandable "Our Product" Accordion */}
                <li>
                  <button
                    type="button"
                    onClick={() => setProductAccordionOpen((prev) => !prev)}
                    aria-expanded={productAccordionOpen}
                    className="flex w-full items-center justify-between rounded-xl px-4 py-3 text-base font-bold text-white transition-colors hover:bg-white/10"
                  >
                    <span className="flex items-center gap-3">
                      <Gamepad2 className="h-5 w-5 text-sky-400" />
                      Our Product
                    </span>
                    {productAccordionOpen ? (
                      <ChevronDown className="h-5 w-5 text-slate-400" />
                    ) : (
                      <ChevronRight className="h-5 w-5 text-slate-400" />
                    )}
                  </button>

                  {productAccordionOpen && (
                    <ul className="mt-1 space-y-1 border-l-2 border-white/10 pl-4 ml-6">
                      <li>
                        <Link
                          href="/products?level=tk"
                          onClick={closeDrawer}
                          className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:bg-emerald-500/20 hover:text-emerald-200"
                        >
                          <span>TK / Kindergarten</span>
                          <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                            TK
                          </span>
                        </Link>
                      </li>
                      <li>
                        <Link
                          href="/products?level=sd"
                          onClick={closeDrawer}
                          className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:bg-sky-500/20 hover:text-sky-200"
                        >
                          <span>SD / Elementary School</span>
                          <span className="rounded-full bg-sky-500/20 px-2 py-0.5 text-[10px] font-bold text-sky-300">
                            SD
                          </span>
                        </Link>
                      </li>
                      <li>
                        <Link
                          href="/products?level=smp"
                          onClick={closeDrawer}
                          className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:bg-violet-500/20 hover:text-violet-200"
                        >
                          <span>SMP / Junior High School</span>
                          <span className="rounded-full bg-violet-500/20 px-2 py-0.5 text-[10px] font-bold text-violet-300">
                            SMP
                          </span>
                        </Link>
                      </li>
                      <li>
                        <Link
                          href="/products"
                          onClick={closeDrawer}
                          className="block rounded-lg px-3 py-2 text-xs font-semibold text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
                        >
                          View All Games →
                        </Link>
                      </li>
                    </ul>
                  )}
                </li>

                <li>
                  <Link
                    href="/team"
                    onClick={closeDrawer}
                    className="flex items-center gap-3 rounded-xl px-4 py-3 text-base font-bold text-white transition-colors hover:bg-white/10"
                  >
                    <Users className="h-5 w-5 text-pink-400" />
                    Our Team
                  </Link>
                </li>

                <li className="pt-2 border-t border-white/10">
                  <Link
                    href="/builder"
                    onClick={closeDrawer}
                    className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-bold text-[#FFEB00] transition-colors hover:bg-white/10"
                  >
                    <Sparkles className="h-5 w-5" />
                    Make Your Own Game!
                  </Link>
                </li>
                <li>
                  <Link
                    href="/leaderboard"
                    onClick={closeDrawer}
                    className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-bold text-slate-200 transition-colors hover:bg-white/10"
                  >
                    <Trophy className="h-5 w-5 text-amber-400" />
                    Classroom Leaderboard
                  </Link>
                </li>
              </ul>
            </nav>

            <div className="border-t border-white/10 p-4">
              {userEmail ? (
                <div className="space-y-2">
                  <p className="truncate px-2 text-xs text-slate-400">
                    Signed in as{" "}
                    <span className="font-semibold text-white">{userEmail}</span>
                  </p>
                  <Link
                    href="/dashboard"
                    onClick={closeDrawer}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-sky-700"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    My Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 px-4 py-2.5 text-sm font-bold text-slate-200 hover:bg-white/10"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </div>
              ) : (
                <Link
                  href="/login"
                  onClick={closeDrawer}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FFEB00] px-4 py-3 text-sm font-extrabold text-[#1A1A1A] hover:bg-yellow-300"
                >
                  <LogIn className="h-4 w-4" />
                  Teacher / Student Login
                </Link>
              )}
              <p className="mt-3 text-center text-[11px] text-slate-500">
                FKIP PBI UNSUB @2026
              </p>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}

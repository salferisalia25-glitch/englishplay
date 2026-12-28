import Link from "next/link";
import { Sparkles, SearchX } from "lucide-react";
import { getLevels, getPublishedGames } from "@/lib/data";
import { GameCard } from "@/components/GameCard";

export const dynamic = "force-dynamic";

interface ProductsPageProps {
  searchParams: Promise<{ level?: string; q?: string }>;
}

export default async function ProductsPage({
  searchParams,
}: ProductsPageProps) {
  const params = await searchParams;
  const activeLevel = (params.level || "all").toLowerCase();
  const searchQuery = params.q || "";

  const [levels, games] = await Promise.all([
    getLevels(),
    getPublishedGames({ levelSlug: activeLevel, search: searchQuery }),
  ]);

  const activeLevelObj = levels.find((l) => l.slug === activeLevel);
  const heading = activeLevelObj
    ? `${activeLevelObj.slug.toUpperCase()} — ${activeLevelObj.name}`
    : "All English Play Games";

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-widest text-sky-700">
            Our Product Catalog
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-slate-900 sm:text-4xl">
            {heading}
          </h1>
          {searchQuery && (
            <p className="mt-1 text-sm font-medium text-slate-600">
              Showing {games.length} result{games.length === 1 ? "" : "s"} for{" "}
              <span className="font-bold text-slate-900">
                &ldquo;{searchQuery}&rdquo;
              </span>
              .{" "}
              <Link
                href={
                  activeLevel !== "all"
                    ? `/products?level=${activeLevel}`
                    : "/products"
                }
                className="font-bold text-sky-700 hover:underline"
              >
                Clear search
              </Link>
            </p>
          )}
        </div>

        <Link
          href="/builder"
          className="inline-flex min-h-[44px] w-fit items-center gap-2 rounded-full bg-[#FFEB00] px-5 py-2.5 text-sm font-extrabold text-[#1A1A1A] shadow transition-transform hover:scale-[1.03]"
        >
          <Sparkles className="h-4 w-4" />
          Make Your Own Game
        </Link>
      </div>

      {/* Level Filter Pills */}
      <div className="mt-6 flex flex-wrap gap-2.5">
        <Link
          href={
            searchQuery
              ? `/products?q=${encodeURIComponent(searchQuery)}`
              : "/products"
          }
          className={`inline-flex min-h-[42px] items-center rounded-full px-5 py-2 text-sm font-bold transition-all ${
            activeLevel === "all"
              ? "bg-[#222222] text-white shadow-md"
              : "border border-slate-300 bg-white text-slate-700 hover:border-sky-400 hover:text-sky-800"
          }`}
        >
          All Levels
        </Link>
        {levels.map((level) => {
          const isActive = activeLevel === level.slug;
          const href = searchQuery
            ? `/products?level=${level.slug}&q=${encodeURIComponent(searchQuery)}`
            : `/products?level=${level.slug}`;
          return (
            <Link
              key={level.id}
              href={href}
              className={`inline-flex min-h-[42px] items-center rounded-full px-5 py-2 text-sm font-bold transition-all ${
                isActive
                  ? "bg-gradient-to-r from-sky-600 to-teal-500 text-white shadow-md"
                  : "border border-slate-300 bg-white text-slate-700 hover:border-sky-400 hover:text-sky-800"
              }`}
            >
              {level.slug.toUpperCase()} / {level.name}
            </Link>
          );
        })}
      </div>

      {/* Results Grid */}
      {games.length > 0 ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {games.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      ) : (
        <div className="mt-12 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <SearchX className="mx-auto h-12 w-12 text-slate-400" />
          <h2 className="mt-4 font-display text-2xl font-bold text-slate-800">
            No matching games found
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            Try switching the education level filter, searching another topic,
            or create a brand-new custom game for your class!
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/products"
              className="rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
            >
              Reset Filters
            </Link>
            <Link
              href="/builder"
              className="rounded-full bg-sky-600 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-sky-700"
            >
              Create Custom Game
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-6 text-sm text-slate-600 sm:flex-row sm:px-6">
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 font-semibold">
          <Link href="/" className="hover:text-sky-700">
            Home
          </Link>
          <Link href="/products" className="hover:text-sky-700">
            Our Product
          </Link>
          <Link href="/builder" className="hover:text-sky-700">
            Make a Game
          </Link>
          <Link href="/leaderboard" className="hover:text-sky-700">
            Leaderboard
          </Link>
          <Link href="/team" className="hover:text-sky-700">
            Our Team
          </Link>
        </div>
        <p className="font-bold tracking-wide text-slate-500">
          FKIP PBI UNSUB @2026
        </p>
      </div>
    </footer>
  );
}

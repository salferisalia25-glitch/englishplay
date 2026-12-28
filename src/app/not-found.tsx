import Link from "next/link";
import { Home, Gamepad2 } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center">
      <div className="inline-flex h-20 w-20 items-center justify-center rounded-3xl bg-[#FFEB00] font-display text-4xl font-bold text-[#1A1A1A] shadow-md">
        404
      </div>
      <h1 className="mt-6 font-display text-3xl font-bold text-slate-900">
        Oops! Page Not Found
      </h1>
      <p className="mt-2 text-sm text-slate-600 sm:text-base">
        The game or page you&apos;re looking for may have moved or been
        unpublished.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full bg-[#222222] px-6 py-3 text-sm font-bold text-white hover:bg-slate-800"
        >
          <Home className="h-4 w-4" />
          Back Home
        </Link>
        <Link
          href="/products"
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-sky-600 to-teal-500 px-6 py-3 text-sm font-extrabold text-white shadow"
        >
          <Gamepad2 className="h-4 w-4" />
          Browse Games
        </Link>
      </div>
    </div>
  );
}

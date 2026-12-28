"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogIn, UserPlus, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface LoginFormProps {
  nextPath: string;
}

export function LoginForm({ nextPath }: LoginFormProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<"teacher" | "student">("teacher");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const safeNext = nextPath.startsWith("/") ? nextPath : "/dashboard";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setInfo(null);

    try {
      const supabase = createClient();

      if (mode === "signin") {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) throw signInError;
        router.push(safeNext);
        router.refresh();
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim() || email.split("@")[0],
              role,
            },
          },
        });
        if (signUpError) throw signUpError;

        if (data.session) {
          router.push(safeNext);
          router.refresh();
        } else {
          setInfo(
            "Account created! Check your email to confirm your address, then sign in."
          );
          setMode("signin");
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Authentication failed. Try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 pb-16 pt-12 sm:px-6">
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl">
        <div className="bg-[#222222] px-6 py-7 text-center text-white">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFEB00] font-display text-2xl font-bold text-[#1A1A1A]">
            E
          </span>
          <h1 className="mt-3 font-display text-2xl font-bold">
            {mode === "signin"
              ? "Welcome Back to English Play"
              : "Create Your Account"}
          </h1>
          <p className="mt-1 text-xs text-slate-300">
            Save custom classroom games and manage your quizzes in Supabase.
          </p>
        </div>

        <div className="p-6">
          <div className="mb-5 grid grid-cols-2 rounded-full bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setError(null);
              }}
              className={`rounded-full py-2 text-sm font-bold transition-colors ${
                mode === "signin"
                  ? "bg-white text-slate-900 shadow"
                  : "text-slate-600"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setError(null);
              }}
              className={`rounded-full py-2 text-sm font-bold transition-colors ${
                mode === "signup"
                  ? "bg-white text-slate-900 shadow"
                  : "text-slate-600"
              }`}
            >
              Sign Up
            </button>
          </div>

          {error && (
            <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div className="mb-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{info}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <>
                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ibu / Pak Teacher Name"
                    className="mt-1 h-11 w-full rounded-xl border-2 border-slate-200 px-3.5 text-sm font-semibold focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600">
                    I am a
                  </label>
                  <select
                    value={role}
                    onChange={(e) =>
                      setRole(e.target.value as "teacher" | "student")
                    }
                    className="mt-1 h-11 w-full rounded-xl border-2 border-slate-200 bg-white px-3 text-sm font-bold focus:border-sky-500 focus:outline-none"
                  >
                    <option value="teacher">Teacher</option>
                    <option value="student">Student</option>
                  </select>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="teacher@unsub.ac.id"
                className="mt-1 h-11 w-full rounded-xl border-2 border-slate-200 px-3.5 text-sm font-semibold focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="mt-1 h-11 w-full rounded-xl border-2 border-slate-200 px-3.5 text-sm font-semibold focus:border-sky-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-sky-600 to-teal-500 text-base font-extrabold text-white shadow-lg transition-transform hover:scale-[1.01] disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : mode === "signin" ? (
                <>
                  <LogIn className="h-5 w-5" />
                  Sign In
                </>
              ) : (
                <>
                  <UserPlus className="h-5 w-5" />
                  Create Account
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

import { Users } from "lucide-react";
import { getTeamMembers } from "@/lib/data";

export const dynamic = "force-dynamic";

const AVATAR_GRADIENTS = [
  "from-sky-500 to-teal-400",
  "from-amber-400 to-orange-500",
  "from-rose-500 to-pink-500",
  "from-violet-500 to-indigo-500",
  "from-emerald-500 to-green-400",
];

function getInitials(name: string): string {
  const cleaned = name.replace(/^(Dr\.|Prof\.|Mr\.|Mrs\.|Ms\.)\s+/i, "");
  return cleaned
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export default async function TeamPage() {
  const members = await getTeamMembers();

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
      <div className="text-center">
        <span className="inline-flex items-center gap-2 rounded-full bg-[#FFEB00] px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-[#1A1A1A]">
          <Users className="h-4 w-4" />
          FKIP PBI UNSUB
        </span>
        <h1 className="mt-3 font-display text-4xl font-bold text-slate-900 sm:text-5xl">
          Our Team
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-base text-slate-600 sm:text-lg">
          Educators, curriculum designers, illustrators, and student developers
          from the English Education Department (PBI) FKIP Universitas Subang
          making English joyful for every learner.
        </p>
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {members.map((member, index) => (
          <article
            key={member.id}
            className="flex flex-col items-center rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg"
          >
            {member.avatar_url ? (
              <img
                src={member.avatar_url}
                alt={member.name}
                className="h-24 w-24 rounded-full border-4 border-sky-100 object-cover shadow"
              />
            ) : (
              <div
                className={`flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br text-2xl font-extrabold text-white shadow-md ${
                  AVATAR_GRADIENTS[index % AVATAR_GRADIENTS.length]
                }`}
                aria-hidden="true"
              >
                {getInitials(member.name)}
              </div>
            )}

            <h2 className="mt-4 font-display text-xl font-bold text-slate-900">
              {member.name}
            </h2>
            <p className="mt-1 rounded-full bg-sky-50 px-3 py-1 text-xs font-extrabold text-sky-800">
              {member.role}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              {member.bio}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getTeamMembers, getWhatsAppConfig } from "@/lib/data";
import { parseGame } from "@/lib/game-utils";
import type { GameWithLevel } from "@/types/database";
import { DashboardClient } from "@/components/DashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/dashboard");
  }

  const [{ data: profile }, { data: myGames }, teamMembers, whatsapp] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("full_name, role")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("games")
        .select("*, levels(*)")
        .eq("created_by", user.id)
        .order("created_at", { ascending: false }),
      getTeamMembers(),
      getWhatsAppConfig(),
    ]);

  const parsedGames = ((myGames ?? []) as unknown as GameWithLevel[]).map(
    parseGame
  );

  return (
    <DashboardClient
      userEmail={user.email ?? ""}
      fullName={profile?.full_name || user.email?.split("@")[0] || "Teacher"}
      role={profile?.role || "teacher"}
      initialGames={parsedGames}
      initialTeamMembers={teamMembers}
      initialWhatsAppNumber={whatsapp.phone}
      initialWhatsAppMessage={whatsapp.message}
    />
  );
}

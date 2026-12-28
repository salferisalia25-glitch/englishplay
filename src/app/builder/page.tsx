import { getLevels } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { GameBuilderClient } from "@/components/GameBuilderClient";

export const dynamic = "force-dynamic";

export default async function BuilderPage() {
  const [levels, user] = await Promise.all([
    getLevels(),
    (async () => {
      try {
        const supabase = await createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        return user;
      } catch {
        return null;
      }
    })(),
  ]);

  return (
    <GameBuilderClient
      levels={levels}
      userId={user?.id ?? null}
      userEmail={user?.email ?? null}
    />
  );
}

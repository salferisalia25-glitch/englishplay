import { notFound, redirect } from "next/navigation";
import { getGameById, getLevels } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { GameBuilderClient } from "@/components/GameBuilderClient";

export const dynamic = "force-dynamic";

interface EditGamePageProps {
  params: Promise<{ id: string }>;
}

export default async function EditGamePage({ params }: EditGamePageProps) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=/builder/${id}`);
  }

  const [levels, { game, questions }] = await Promise.all([
    getLevels(),
    getGameById(id),
  ]);

  if (!game) notFound();

  // Only allow the owner (checked again by Supabase RLS on every write)
  if (game.created_by !== user.id) {
    redirect("/dashboard");
  }

  return (
    <GameBuilderClient
      levels={levels}
      userId={user.id}
      userEmail={user.email ?? null}
      initialGame={game}
      initialQuestions={questions}
    />
  );
}

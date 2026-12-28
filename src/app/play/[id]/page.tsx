import { notFound } from "next/navigation";
import { getGameById } from "@/lib/data";
import { SplitScreenGame } from "@/components/SplitScreenGame";

export const dynamic = "force-dynamic";

interface PlayPageProps {
  params: Promise<{ id: string }>;
}

export default async function PlayPage({ params }: PlayPageProps) {
  const { id } = await params;
  const { game, questions } = await getGameById(id);

  if (!game) notFound();

  return <SplitScreenGame game={game} questions={questions} />;
}

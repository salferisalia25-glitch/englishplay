import type { Metadata } from "next";
import { Fredoka, Nunito } from "next/font/google";
import "./globals.css";
import { AnnouncementBar } from "@/components/AnnouncementBar";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { getPublishedGames, getWhatsAppConfig } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";

const fredoka = Fredoka({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-fredoka",
  display: "swap",
});

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-nunito",
  display: "swap",
});

export const metadata: Metadata = {
  title: "English Play — Fun English Sites | FKIP PBI UNSUB",
  description:
    "Interactive English learning games for TK (Kindergarten), SD (Elementary School), and SMP (Junior High School) designed for classrooms, mobile devices, and Smartboards.",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [whatsapp, games, userResult] = await Promise.all([
    getWhatsAppConfig(),
    getPublishedGames(),
    (async () => {
      try {
        const supabase = await createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        return user?.email ?? null;
      } catch {
        return null;
      }
    })(),
  ]);

  const searchableGames = games.map((g) => ({
    id: g.id,
    title: g.title,
    topic: g.topic,
    levelSlug: g.levels?.slug ?? "",
    levelName: g.levels?.name ?? "",
    gameType: g.game_type,
    emoji: g.config.emoji,
  }));

  return (
    <html lang="en" className={`${fredoka.variable} ${nunito.variable}`}>
      <body className="flex min-h-screen flex-col bg-slate-50 text-slate-900 antialiased">
        <AnnouncementBar whatsappUrl={whatsapp.url} />
        <SiteHeader games={searchableGames} userEmail={userResult} />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}

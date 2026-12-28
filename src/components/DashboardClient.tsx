"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Play,
  Trash2,
  Eye,
  EyeOff,
  ExternalLink,
  LogOut,
  Pencil,
  QrCode,
  Users,
  Settings,
  Gamepad2,
  ArrowUp,
  ArrowDown,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  MessageCircle,
  ShieldAlert,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { ParsedGame, TeamMemberRow } from "@/types/database";
import { buildWhatsAppUrl, formatLevelBadge } from "@/lib/game-utils";
import { ShareQrModal } from "./ShareQrModal";

interface DashboardClientProps {
  userEmail: string;
  fullName: string;
  role: string;
  initialGames: ParsedGame[];
  initialTeamMembers: TeamMemberRow[];
  initialWhatsAppNumber: string;
  initialWhatsAppMessage: string;
}

type DashboardTab = "games" | "team" | "settings";

export function DashboardClient({
  userEmail,
  fullName,
  role,
  initialGames,
  initialTeamMembers,
  initialWhatsAppNumber,
  initialWhatsAppMessage,
}: DashboardClientProps) {
  const router = useRouter();
  const canManageSite = role === "teacher" || role === "admin";
  const [activeTab, setActiveTab] = useState<DashboardTab>("games");

  // My Games state
  const [games, setGames] = useState(initialGames);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [shareTarget, setShareTarget] = useState<{
    id: string;
    title: string;
  } | null>(null);

  // Team Members CMS state
  const [members, setMembers] = useState<TeamMemberRow[]>(initialTeamMembers);
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [memberForm, setMemberForm] = useState({
    name: "",
    role: "",
    bio: "",
    avatar_url: "",
  });
  const [teamBusy, setTeamBusy] = useState(false);
  const [teamNotice, setTeamNotice] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // App Settings (WhatsApp) state
  const [waNumber, setWaNumber] = useState(initialWhatsAppNumber);
  const [waMessage, setWaMessage] = useState(initialWhatsAppMessage);
  const [settingsBusy, setSettingsBusy] = useState(false);
  const [settingsNotice, setSettingsNotice] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const togglePublish = async (game: ParsedGame) => {
    setBusyId(game.id);
    const supabase = createClient();
    const { error } = await supabase
      .from("games")
      .update({ is_published: !game.is_published })
      .eq("id", game.id);
    if (!error) {
      setGames((prev) =>
        prev.map((g) =>
          g.id === game.id ? { ...g, is_published: !g.is_published } : g
        )
      );
    }
    setBusyId(null);
    router.refresh();
  };

  const deleteGame = async (game: ParsedGame) => {
    if (!window.confirm(`Delete "${game.title}" and all its questions?`)) {
      return;
    }
    setBusyId(game.id);
    const supabase = createClient();
    const { error } = await supabase.from("games").delete().eq("id", game.id);
    if (!error) {
      setGames((prev) => prev.filter((g) => g.id !== game.id));
    }
    setBusyId(null);
    router.refresh();
  };

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  };

  // ---------------- Team Members CRUD ----------------
  const startEditMember = (member: TeamMemberRow) => {
    setEditingMemberId(member.id);
    setMemberForm({
      name: member.name,
      role: member.role,
      bio: member.bio,
      avatar_url: member.avatar_url ?? "",
    });
    setTeamNotice(null);
  };

  const resetMemberForm = () => {
    setEditingMemberId(null);
    setMemberForm({ name: "", role: "", bio: "", avatar_url: "" });
  };

  const handleSaveMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageSite) return;
    if (!memberForm.name.trim() || !memberForm.role.trim()) {
      setTeamNotice({ type: "err", text: "Name and role are required." });
      return;
    }

    setTeamBusy(true);
    setTeamNotice(null);
    try {
      const supabase = createClient();
      const avatarUrl = memberForm.avatar_url.trim() || null;

      if (editingMemberId) {
        const { data, error } = await supabase
          .from("team_members")
          .update({
            name: memberForm.name.trim(),
            role: memberForm.role.trim(),
            bio: memberForm.bio.trim(),
            avatar_url: avatarUrl,
          })
          .eq("id", editingMemberId)
          .select("*")
          .single();
        if (error) throw error;
        setMembers((prev) => prev.map((m) => (m.id === data.id ? data : m)));
        setTeamNotice({
          type: "ok",
          text: `Updated "${data.name}" — live on /team!`,
        });
      } else {
        const nextOrder =
          members.length > 0
            ? Math.max(...members.map((m) => m.sort_order)) + 1
            : 1;
        const { data, error } = await supabase
          .from("team_members")
          .insert({
            name: memberForm.name.trim(),
            role: memberForm.role.trim(),
            bio: memberForm.bio.trim(),
            avatar_url: avatarUrl,
            sort_order: nextOrder,
          })
          .select("*")
          .single();
        if (error) throw error;
        setMembers((prev) => [...prev, data]);
        setTeamNotice({
          type: "ok",
          text: `Added "${data.name}" — live on /team!`,
        });
      }
      resetMemberForm();
      router.refresh();
    } catch (err) {
      setTeamNotice({
        type: "err",
        text: err instanceof Error ? err.message : "Could not save team member.",
      });
    } finally {
      setTeamBusy(false);
    }
  };

  const handleDeleteMember = async (member: TeamMemberRow) => {
    if (!canManageSite) return;
    if (!window.confirm(`Remove "${member.name}" from Our Team?`)) return;
    setTeamBusy(true);
    setTeamNotice(null);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("team_members")
        .delete()
        .eq("id", member.id);
      if (error) throw error;
      setMembers((prev) => prev.filter((m) => m.id !== member.id));
      if (editingMemberId === member.id) resetMemberForm();
      setTeamNotice({ type: "ok", text: `Removed "${member.name}".` });
      router.refresh();
    } catch (err) {
      setTeamNotice({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to remove member.",
      });
    } finally {
      setTeamBusy(false);
    }
  };

  const handleMoveMember = async (index: number, direction: -1 | 1) => {
    if (!canManageSite) return;
    const swapIdx = index + direction;
    if (swapIdx < 0 || swapIdx >= members.length) return;

    const current = members[index];
    const target = members[swapIdx];
    const nextList = [...members];
    nextList[index] = { ...target, sort_order: current.sort_order };
    nextList[swapIdx] = { ...current, sort_order: target.sort_order };

    // Handle equal sort_order edge case
    if (nextList[index].sort_order === nextList[swapIdx].sort_order) {
      nextList[index].sort_order = index + 1;
      nextList[swapIdx].sort_order = swapIdx + 1;
    }

    setMembers(nextList);
    setTeamBusy(true);
    setTeamNotice(null);
    try {
      const supabase = createClient();
      const [r1, r2] = await Promise.all([
        supabase
          .from("team_members")
          .update({ sort_order: nextList[index].sort_order })
          .eq("id", nextList[index].id),
        supabase
          .from("team_members")
          .update({ sort_order: nextList[swapIdx].sort_order })
          .eq("id", nextList[swapIdx].id),
      ]);
      if (r1.error) throw r1.error;
      if (r2.error) throw r2.error;
      router.refresh();
    } catch (err) {
      setMembers(members);
      setTeamNotice({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to reorder.",
      });
    } finally {
      setTeamBusy(false);
    }
  };

  // ---------------- App Settings (WhatsApp Admin) ----------------
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageSite) return;
    const digits = waNumber.replace(/[^\d]/g, "");
    if (!digits || digits.length < 8) {
      setSettingsNotice({
        type: "err",
        text: "Please enter a valid international WhatsApp number (digits only, e.g. 6281234567890).",
      });
      return;
    }

    setSettingsBusy(true);
    setSettingsNotice(null);
    try {
      const supabase = createClient();
      const nowIso = new Date().toISOString();
      const { error } = await supabase.from("app_settings").upsert(
        [
          {
            key: "whatsapp_admin_number",
            value: digits,
            description:
              "WhatsApp Admin phone number in international format (digits only, no +)",
            updated_at: nowIso,
          },
          {
            key: "whatsapp_admin_message",
            value:
              waMessage.trim() ||
              "Halo Admin English Play FKIP PBI UNSUB! Saya ingin bertanya tentang media pembelajaran interaktif.",
            description: "Default pre-filled WhatsApp message",
            updated_at: nowIso,
          },
        ],
        { onConflict: "key" }
      );
      if (error) throw error;
      setWaNumber(digits);
      setSettingsNotice({
        type: "ok",
        text: "Saved! The top yellow announcement bar now uses your updated WhatsApp Admin link.",
      });
      router.refresh();
    } catch (err) {
      setSettingsNotice({
        type: "err",
        text:
          err instanceof Error ? err.message : "Could not save settings.",
      });
    } finally {
      setSettingsBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <span className="rounded-full bg-sky-100 px-3 py-0.5 text-xs font-extrabold uppercase tracking-wider text-sky-800">
            {role} Dashboard
          </span>
          <h1 className="mt-2 font-display text-3xl font-bold text-slate-900">
            Hello, {fullName}!
          </h1>
          <p className="text-sm text-slate-600">{userEmail}</p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/builder"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-gradient-to-r from-sky-600 to-teal-500 px-5 py-2.5 text-sm font-extrabold text-white shadow hover:scale-[1.02]"
          >
            <Plus className="h-4 w-4" />
            Create New Game
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {(
          [
            {
              id: "games" as const,
              label: `My Games (${games.length})`,
              icon: Gamepad2,
            },
            {
              id: "team" as const,
              label: `Our Team (${members.length})`,
              icon: Users,
            },
            {
              id: "settings" as const,
              label: "WhatsApp & Site Settings",
              icon: Settings,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2 text-sm font-extrabold transition-all ${
                active
                  ? "bg-[#222222] text-[#FFEB00] shadow"
                  : "border border-slate-200 bg-white text-slate-700 hover:border-sky-300 hover:text-sky-800"
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ==================== TAB 1: MY GAMES ==================== */}
      {activeTab === "games" && (
        <section className="mt-6">
          {games.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {games.map((game) => {
                const badge = formatLevelBadge(game.levels?.slug);
                return (
                  <article
                    key={game.id}
                    className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-extrabold ${badge.classes}`}
                      >
                        {badge.short}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                          game.is_published
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {game.is_published ? "Published" : "Draft"}
                      </span>
                    </div>

                    <h3 className="mt-3 font-display text-lg font-bold text-slate-900">
                      {game.config.emoji ? `${game.config.emoji} ` : ""}
                      {game.title}
                    </h3>
                    <p className="mt-1 text-xs font-semibold text-sky-700">
                      {game.topic}
                    </p>
                    <p className="mt-2 line-clamp-2 flex-1 text-xs text-slate-600">
                      {game.description}
                    </p>

                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <Link
                        href={`/play/${game.id}`}
                        className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-full bg-sky-600 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-sky-700"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        Play
                      </Link>
                      <button
                        type="button"
                        onClick={() =>
                          setShareTarget({ id: game.id, title: game.title })
                        }
                        className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-full bg-[#FFEB00] px-3 py-1.5 text-xs font-extrabold text-[#1A1A1A] hover:bg-yellow-300"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        Share / QR
                      </button>
                    </div>

                    <div className="mt-2 flex items-center gap-1.5">
                      <Link
                        href={`/builder/${game.id}`}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-100"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Link>
                      <Link
                        href={`/games/${game.id}`}
                        className="inline-flex items-center justify-center rounded-full border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
                        title="Open detail page"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                      <button
                        type="button"
                        disabled={busyId === game.id}
                        onClick={() => togglePublish(game)}
                        className="inline-flex items-center justify-center rounded-full border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
                        title={game.is_published ? "Unpublish" : "Publish"}
                      >
                        {game.is_published ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === game.id}
                        onClick={() => deleteGame(game)}
                        className="inline-flex items-center justify-center rounded-full border border-red-200 p-2 text-red-600 hover:bg-red-50"
                        title="Delete game"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <p className="font-display text-xl font-bold text-slate-800">
                You haven&apos;t created any custom games yet.
              </p>
              <p className="mt-1 text-sm text-slate-600">
                Build your first classroom quiz or analog clock race in under 2
                minutes!
              </p>
              <Link
                href="/builder"
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#FFEB00] px-6 py-3 text-sm font-extrabold text-[#1A1A1A] shadow hover:bg-yellow-300"
              >
                <Plus className="h-4 w-4" />
                Open Game Builder
              </Link>
            </div>
          )}
        </section>
      )}

      {/* ==================== TAB 2: OUR TEAM CMS ==================== */}
      {activeTab === "team" && (
        <section className="mt-6 space-y-6">
          {!canManageSite && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-900">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
              <span>
                Only <strong>teacher</strong> or <strong>admin</strong> accounts
                can add, edit, reorder, or remove team profiles.
              </span>
            </div>
          )}

          {teamNotice && (
            <div
              className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm font-bold ${
                teamNotice.type === "ok"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-red-200 bg-red-50 text-red-800"
              }`}
            >
              {teamNotice.type === "ok" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{teamNotice.text}</span>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Form */}
            {canManageSite && (
              <form
                onSubmit={handleSaveMember}
                className="h-fit space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-xl font-bold text-slate-900">
                    {editingMemberId ? "Edit Team Member" : "Add Team Member"}
                  </h2>
                  {editingMemberId && (
                    <button
                      type="button"
                      onClick={resetMemberForm}
                      className="text-xs font-bold text-slate-500 hover:text-slate-900"
                    >
                      Cancel
                    </button>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={memberForm.name}
                    onChange={(e) =>
                      setMemberForm((f) => ({ ...f, name: e.target.value }))
                    }
                    placeholder="e.g., Dr. Siti Rahmawati, M.Pd."
                    className="mt-1 h-11 w-full rounded-xl border-2 border-slate-200 px-3.5 text-sm font-semibold focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600">
                    Role / Position *
                  </label>
                  <input
                    type="text"
                    required
                    value={memberForm.role}
                    onChange={(e) =>
                      setMemberForm((f) => ({ ...f, role: e.target.value }))
                    }
                    placeholder="e.g., Program Advisor"
                    className="mt-1 h-11 w-full rounded-xl border-2 border-slate-200 px-3.5 text-sm font-semibold focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600">
                    Short Bio
                  </label>
                  <textarea
                    rows={3}
                    value={memberForm.bio}
                    onChange={(e) =>
                      setMemberForm((f) => ({ ...f, bio: e.target.value }))
                    }
                    placeholder="Brief introduction displayed on /team..."
                    className="mt-1 w-full rounded-xl border-2 border-slate-200 px-3.5 py-2.5 text-sm focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600">
                    Avatar Image URL (optional)
                  </label>
                  <input
                    type="url"
                    value={memberForm.avatar_url}
                    onChange={(e) =>
                      setMemberForm((f) => ({
                        ...f,
                        avatar_url: e.target.value,
                      }))
                    }
                    placeholder="https://..."
                    className="mt-1 h-11 w-full rounded-xl border-2 border-slate-200 px-3.5 text-sm focus:border-sky-500 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={teamBusy}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-sky-600 to-teal-500 px-6 py-2.5 text-sm font-extrabold text-white shadow disabled:opacity-50"
                >
                  {teamBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  {editingMemberId ? "Update Profile" : "Add to Our Team"}
                </button>
              </form>
            )}

            {/* Members List */}
            <div
              className={`space-y-3 ${canManageSite ? "lg:col-span-7" : "lg:col-span-12"}`}
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-slate-900">
                  Team Directory ({members.length})
                </h2>
                <Link
                  href="/team"
                  className="text-xs font-bold text-sky-700 hover:underline"
                >
                  View live /team page →
                </Link>
              </div>

              {members.map((member, idx) => (
                <div
                  key={member.id}
                  className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-extrabold text-slate-500">
                        #{idx + 1}
                      </span>
                      <p className="font-display text-base font-bold text-slate-900">
                        {member.name}
                      </p>
                      <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-bold text-sky-800">
                        {member.role}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                      {member.bio}
                    </p>
                  </div>

                  {canManageSite && (
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        disabled={teamBusy || idx === 0}
                        onClick={() => handleMoveMember(idx, -1)}
                        className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                        title="Move up"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={teamBusy || idx === members.length - 1}
                        onClick={() => handleMoveMember(idx, 1)}
                        className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                        title="Move down"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={teamBusy}
                        onClick={() => startEditMember(member)}
                        className="rounded-lg border border-slate-200 p-2 text-sky-700 hover:bg-sky-50"
                        title="Edit profile"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={teamBusy}
                        onClick={() => handleDeleteMember(member)}
                        className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50"
                        title="Delete profile"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ==================== TAB 3: WHATSAPP & APP SETTINGS ==================== */}
      {activeTab === "settings" && (
        <section className="mt-6 max-w-2xl space-y-5">
          {!canManageSite && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-900">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
              <span>
                Only <strong>teacher</strong> or <strong>admin</strong> accounts
                can modify the school&apos;s WhatsApp Admin contact settings.
              </span>
            </div>
          )}

          {settingsNotice && (
            <div
              className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm font-bold ${
                settingsNotice.type === "ok"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-red-200 bg-red-50 text-red-800"
              }`}
            >
              {settingsNotice.type === "ok" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{settingsNotice.text}</span>
            </div>
          )}

          <form
            onSubmit={handleSaveSettings}
            className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
          >
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900">
                WhatsApp Admin Banner
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Changes saved here are stored in Supabase{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-bold">
                  app_settings
                </code>{" "}
                and update the yellow announcement bar across the entire site
                immediately.
              </p>
            </div>

            <div>
              <label
                htmlFor="wa-number-input"
                className="block text-xs font-extrabold uppercase tracking-wider text-slate-600"
              >
                WhatsApp Admin Number (international digits, no +)
              </label>
              <input
                id="wa-number-input"
                type="text"
                disabled={!canManageSite}
                value={waNumber}
                onChange={(e) => setWaNumber(e.target.value)}
                placeholder="6281234567890"
                className="mt-1.5 h-12 w-full rounded-xl border-2 border-slate-200 px-4 font-mono text-base font-bold focus:border-sky-500 focus:outline-none disabled:bg-slate-50"
              />
            </div>

            <div>
              <label
                htmlFor="wa-msg-input"
                className="block text-xs font-extrabold uppercase tracking-wider text-slate-600"
              >
                Pre-filled WhatsApp Message
              </label>
              <textarea
                id="wa-msg-input"
                rows={3}
                disabled={!canManageSite}
                value={waMessage}
                onChange={(e) => setWaMessage(e.target.value)}
                className="mt-1.5 w-full rounded-xl border-2 border-slate-200 px-4 py-3 text-sm focus:border-sky-500 focus:outline-none disabled:bg-slate-50"
              />
            </div>

            {/* Live Preview */}
            <div className="rounded-2xl border border-yellow-300 bg-[#FFEB00] px-4 py-3 text-center">
              <p className="mb-1 text-[10px] font-extrabold uppercase tracking-widest text-yellow-900/70">
                Live Banner Preview
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5 text-sm font-bold text-[#1A1A1A]">
                <span>Contact Us:</span>
                <a
                  href={buildWhatsAppUrl(waNumber, waMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border-2 border-[#1A1A1A] px-3 py-1 text-xs font-bold hover:bg-[#1A1A1A] hover:text-[#FFEB00]"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Whatsapp Admin
                </a>
              </div>
            </div>

            {canManageSite && (
              <button
                type="submit"
                disabled={settingsBusy}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-teal-500 px-7 py-3 text-sm font-extrabold text-white shadow disabled:opacity-50"
              >
                {settingsBusy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save WhatsApp Settings
              </button>
            )}
          </form>
        </section>
      )}

      <ShareQrModal
        open={Boolean(shareTarget)}
        onClose={() => setShareTarget(null)}
        gameId={shareTarget?.id ?? ""}
        gameTitle={shareTarget?.title ?? ""}
      />
    </div>
  );
}

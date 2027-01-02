"use client";

import LoadingBar from "@/components/LoadingBar";
import { useRefreshOnReturn } from "@/lib/use-refresh-on-return";
import { useEffect, useState } from "react";
import ConfirmModal from "@/components/ConfirmModal";
import { apiErrorText, useI18n } from "@/lib/i18n";
import { formatStoredWib } from "@/lib/event-time";

interface PlayerRow {
  id: string;
  username: string;
  nickname: string;
  birthMonth: number;
  birthYear: number;
  age: number;
  createdAt: string;
}

export default function PlayersPage() {
  const { t } = useI18n();
  const [players, setPlayers] = useState<PlayerRow[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [search, setSearch] = useState("");
  const [edit, setEdit] = useState<{ id: string; nickname: string; error: string } | null>(null);
  const [toDelete, setToDelete] = useState<PlayerRow | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = () => fetch("/api/players").then((r) => r.json())
    .then((d) => { if (d.data) setPlayers(d.data); else setLoadFailed(true); })
    .catch(() => setLoadFailed(true));
  useEffect(() => { load(); }, []);
  useRefreshOnReturn(load);

  async function handleRename(e: React.FormEvent) {
    e.preventDefault();
    if (!edit) return;
    setSaving(true);
    const data = await fetch(`/api/players/${edit.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nickname: edit.nickname }),
    }).then((r) => r.json()).catch(() => ({ error: "somethingWrong" }));
    setSaving(false);
    if (data.success) {
      setPlayers((list) => list && list.map((p) => (p.id === edit.id ? { ...p, nickname: data.data.nickname } : p)));
      setEdit(null);
    } else {
      setEdit({ ...edit, error: data.error || "somethingWrong" });
    }
  }

  async function handleDelete() {
    if (!toDelete) return;
    const { id } = toDelete;
    setToDelete(null);
    setDeleteError("");
    const res = await fetch(`/api/players/${id}`, { method: "DELETE" }).catch(() => null);
    // 404: someone else already deleted it
    if (res?.ok || res?.status === 404) setPlayers((list) => list && list.filter((p) => p.id !== id));
    else setDeleteError("somethingWrong");
  }

  const query = search.trim().toLowerCase();
  const shown = (players ?? []).filter((p) => p.username.toLowerCase().includes(query) || p.nickname.toLowerCase().includes(query));

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-6">{t("navPlayers")}{players && ` (${players.length})`}</h1>
      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder={t("searchPlayer")}
        aria-label={t("searchPlayer")}
        className="w-full max-w-md px-4 py-2 mb-4 bg-gray-700 text-white rounded-lg border border-gray-600 admin-input"
      />
      {deleteError && <p role="alert" className="text-red-400 text-sm mb-4">{apiErrorText(t, deleteError, "somethingWrong")}</p>}

      {!players ? (
        loadFailed ? <p className="text-red-400">{t("somethingWrong")}</p> : <LoadingBar />
      ) : shown.length === 0 ? (
        <p className="text-white">{t("noPlayers")}</p>
      ) : (
        <div className="bg-gray-800 rounded-xl overflow-x-auto">
          <table className="w-full text-sm text-left text-white whitespace-nowrap">
            <thead className="text-white border-b border-gray-700">
              <tr>
                {[t("nickname"), t("username"), t("birth"), t("age"), t("dateCol"), ""].map((label, i) => (
                  <th key={i} className="px-4 py-3 font-medium">{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((p) => (
                <tr key={p.id} className="border-b border-gray-700 last:border-0 align-top">
                  <td className="px-4 py-3 text-white font-medium">
                    {edit?.id === p.id ? (
                      <form onSubmit={handleRename}>
                        <div className="flex gap-2">
                          <input
                            autoFocus
                            aria-label={t("nickname")}
                            value={edit.nickname}
                            onChange={(e) => setEdit({ ...edit, nickname: e.target.value, error: "" })}
                            className="w-40 px-2 py-1 bg-gray-700 text-white rounded border border-gray-600 admin-input"
                          />
                          <button type="submit" disabled={saving} className="px-3 py-1 admin-btn-primary rounded disabled:opacity-50">{t("save")}</button>
                          <button type="button" onClick={() => setEdit(null)} className="px-3 py-1 bg-gray-600 hover:bg-gray-500 rounded">{t("cancel")}</button>
                        </div>
                        {edit.error && <p role="alert" className="text-red-400 text-xs mt-1">{apiErrorText(t, edit.error, "somethingWrong")}</p>}
                      </form>
                    ) : p.nickname}
                  </td>
                  <td className="px-4 py-3">{p.username}</td>
                  <td className="px-4 py-3">{p.birthYear}/{String(p.birthMonth).padStart(2, "0")}</td>
                  <td className="px-4 py-3">{p.age}</td>
                  <td className="px-4 py-3">{formatStoredWib(p.createdAt, "yyyy/MM/dd")}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2 justify-end">
                      <button onClick={() => setEdit({ id: p.id, nickname: p.nickname, error: "" })} className="px-3 py-1 bg-gray-600 hover:bg-gray-500 text-white rounded">{t("edit")}</button>
                      <button onClick={() => setToDelete(p)} className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded">{t("delete")}</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmModal
        open={!!toDelete}
        title={`${t("delete")} ${toDelete?.nickname ?? ""}?`}
        message={t("deletePlayerNote")}
        confirmText={t("delete")}
        cancelText={t("cancel")}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}

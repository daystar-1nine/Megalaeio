"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { AnnouncementRecord } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { ErrorState, LoadingState } from "@/components/ui/DataState";

export default function AdminAnnouncementsPage() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission("announcements:manage");

  const [items, setItems] = useState<AnnouncementRecord[]>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [audience, setAudience] = useState<"all" | "participants">("all");
  const [status, setStatus] = useState<"draft" | "published">("draft");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ announcements: AnnouncementRecord[] }>(
        "/api/admin/announcements",
        { cache: "no-store" }
      );
      setItems(res.announcements);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiFetch<{ announcements: AnnouncementRecord[] }>("/api/admin/announcements", {
      cache: "no-store",
    })
      .then((res) => {
        if (!active) return;
        setItems(res.announcements);
        setError(null);
      })
      .catch((err) => {
        if (active) setError((err as Error).message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    try {
      await apiFetch("/api/admin/announcements", {
        method: "POST",
        body: { title: title.trim(), content: content.trim(), audience, status },
      });
      setTitle("");
      setContent("");
      setNotice(`Announcement saved as ${status}.`);
      await load();
    } catch (err) {
      setNotice((err as Error).message);
    }
  };

  if (loading) return <LoadingState label="Loading announcements..." />;
  if (error) return <ErrorState description={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-charcoal">Announcements</h1>
        <p className="text-sm text-ink-muted mt-1">Draft notices stay hidden until published.</p>
      </div>
      {notice && <NoticeBanner variant="info">{notice}</NoticeBanner>}

      {canManage && (
        <form onSubmit={(e) => void handleSubmit(e)} className="bg-surface border-2 border-charcoal rounded-[4px] p-5 space-y-3">
          <h2 className="font-display text-lg font-bold text-charcoal">Create Announcement</h2>
          <input
            type="text"
            required
            placeholder="Announcement title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full h-10 px-3 text-sm bg-off-white border border-border rounded-[3px]"
          />
          <textarea
            required
            rows={3}
            placeholder="Notice content..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full p-3 text-sm bg-off-white border border-border rounded-[3px]"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-3">
              <select value={audience} onChange={(e) => setAudience(e.target.value as "all" | "participants")} className="h-9 px-2.5 text-xs bg-off-white border border-border rounded-[3px]">
                <option value="all">Public &amp; Participants</option>
                <option value="participants">Signed-in Participants only</option>
              </select>
              <select value={status} onChange={(e) => setStatus(e.target.value as "draft" | "published")} className="h-9 px-2.5 text-xs bg-off-white border border-border rounded-[3px]">
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </div>
            <Button type="submit" variant="primary" size="sm">Save Notice</Button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {items.map((a) => (
          <div key={a.id} className="bg-surface border-2 border-charcoal rounded-[4px] p-5 space-y-1.5">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-display text-lg font-bold text-charcoal">{a.title}</h3>
              <StatusBadge status={a.status} label={a.status} />
            </div>
            <p className="text-sm text-ink-muted whitespace-pre-line">{a.content}</p>
            <p className="text-xs text-ink-subtle">Audience: {a.audience}</p>
          </div>
        ))}
        {items.length === 0 && (
          <div className="border-2 border-dashed border-border bg-surface p-8 text-center text-sm text-ink-muted rounded-[4px]">
            No announcements created yet.
          </div>
        )}
      </div>
    </div>
  );
}

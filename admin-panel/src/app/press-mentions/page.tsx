"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { Plus } from "lucide-react";
import { api } from "@/lib/api";
import { Dropzone, DropzoneValue } from "@/modules/treatments/components/Dropzone";
import { SpinnerCustom } from "@/components/ui/spinner";
import { toast } from "sonner";
import { MediaKitCard } from "./MediaKitCard";

type Mention = {
  _id: string;
  type: string;
  title: string;
  publication: string;
  date: string;
  url: string;
  excerpt?: string;
  featured: boolean;
  status: "draft" | "published";
  image?: { _id: string; url: string; optimizedUrl?: string } | null;
};

const TYPES = [
  { value: "article", label: "Article" },
  { value: "podcast", label: "Podcast" },
  { value: "magazine", label: "Magazine" },
  { value: "video", label: "Video / TV" },
  { value: "award", label: "Award" },
];

const EMPTY = { type: "article", title: "", publication: "", date: "", url: "", excerpt: "", featured: false, status: "published" };

const inputClass = "w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-white";
const labelClass = "mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300";

function errorMessage(e: unknown) {
  const err = e as { response?: { data?: { error?: string; details?: { field: string; message: string }[] } }; message?: string };
  const data = err.response?.data;
  return data?.details?.map((d) => `${d.field}: ${d.message}`).join(", ") || data?.error || err.message || "Request failed";
}

export default function PressMentionsPage() {
  const [items, setItems] = useState<Mention[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [image, setImage] = useState<DropzoneValue>({ id: null, url: "" });

  const load = useCallback(async () => {
    try {
      const res = await api.get("/api/press-mentions", { params: { limit: 100 } });
      setItems(res.data.items ?? []);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const set = (key: keyof typeof EMPTY, value: string | boolean) => setForm((f) => ({ ...f, [key]: value }));

  const close = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY);
    setImage({ id: null, url: "" });
  };

  const edit = (m: Mention) => {
    setEditingId(m._id);
    setForm({ type: m.type, title: m.title, publication: m.publication, date: m.date.slice(0, 10), url: m.url, excerpt: m.excerpt || "", featured: m.featured, status: m.status });
    setImage(m.image ? { id: m.image._id, url: m.image.optimizedUrl || m.image.url } : { id: null, url: "" });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const save = async () => {
    if (!form.title.trim() || !form.publication.trim() || !form.date || !form.url.trim()) {
      toast.error("Title, publication, date and link are required");
      return;
    }
    if (image.url && !image.id) {
      toast.error("Upload the image or pick it from the Library. Pasted links are not saved.");
      return;
    }
    setSaving(true);
    try {
      const payload = { ...form, image: image.id };
      if (editingId) await api.put(`/api/press-mentions/${editingId}`, payload);
      else await api.post("/api/press-mentions", payload);
      toast.success(editingId ? "Mention updated" : "Mention added");
      close();
      await load();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (m: Mention) => {
    if (!window.confirm(`Delete "${m.title}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/api/press-mentions/${m._id}`);
      toast.success("Mention deleted");
      if (editingId === m._id) close();
      await load();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-zinc-900 dark:text-white">Press Mentions</h2>
            <p className="text-sm text-zinc-500">Articles, podcasts, TV and awards shown on the website&apos;s Media page</p>
          </div>
          <button onClick={() => (showForm ? close() : setShowForm(true))} className="flex shrink-0 items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700">
            <Plus size={16} />{showForm ? "Cancel" : "Add Mention"}
          </button>
        </div>

        <MediaKitCard />

        {showForm && (
          <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            <h3 className="mb-4 font-semibold text-zinc-900 dark:text-white">{editingId ? "Edit Mention" : "Add Mention"}</h3>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className={labelClass}>Title *</label>
                <input value={form.title} maxLength={250} onChange={(e) => set("title", e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Publication / Show / Awarding body *</label>
                <input value={form.publication} maxLength={120} onChange={(e) => set("publication", e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Type *</label>
                <select value={form.type} onChange={(e) => set("type", e.target.value)} className={inputClass}>
                  {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
              <div>
                <label className={labelClass}>Date *</label>
                <input type="date" value={form.date} onChange={(e) => set("date", e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Link *</label>
                <input value={form.url} onChange={(e) => set("url", e.target.value)} placeholder="https://..." className={inputClass} />
                <p className="mt-1 text-xs text-zinc-500">A YouTube link on a Podcast also shows a player on the Media page.</p>
              </div>
              <div className="md:col-span-2">
                <label className={labelClass}>Short description</label>
                <textarea rows={3} value={form.excerpt} maxLength={600} onChange={(e) => set("excerpt", e.target.value)} className={inputClass} />
              </div>
              <div className="md:col-span-2">
                <Dropzone label="Thumbnail" value={image} onChange={setImage} hint="Optional. Upload or pick from the Media Library" />
              </div>
              <div>
                <label className={labelClass}>Status</label>
                <select value={form.status} onChange={(e) => set("status", e.target.value)} className={inputClass}>
                  <option value="published">Published</option>
                  <option value="draft">Draft (hidden from website)</option>
                </select>
              </div>
              <label className="flex items-center gap-2 self-end pb-2 text-sm text-zinc-700 dark:text-zinc-300">
                <input type="checkbox" checked={form.featured} onChange={(e) => set("featured", e.target.checked)} />
                Featured (highlighted at the top)
              </label>
            </div>
            <div className="mt-4 flex gap-2">
              <button onClick={save} disabled={saving} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60">{saving ? "Saving…" : editingId ? "Update" : "Save"}</button>
              <button onClick={close} className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-400">Cancel</button>
            </div>
          </div>
        )}

        {loading && <SpinnerCustom />}
        <div className="space-y-3">
          {items.map((m) => (
            <div key={m._id} className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
              {m.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.image.optimizedUrl || m.image.url} alt="" className="h-16 w-16 shrink-0 rounded-lg object-cover" />
              ) : (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-[10px] text-zinc-400 dark:bg-zinc-800">No image</div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-zinc-900 dark:text-white">{m.title}</p>
                <p className="text-xs text-zinc-500">
                  {m.publication} • {TYPES.find((t) => t.value === m.type)?.label} • {m.date.slice(0, 10)} • {m.status === "draft" ? "Draft" : "Published"}{m.featured ? " • Featured" : ""}
                </p>
              </div>
              <button onClick={() => edit(m)} className="rounded-lg border border-zinc-200 px-3 py-1 text-xs font-medium text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-400">Edit</button>
              <button onClick={() => remove(m)} className="rounded-lg border border-zinc-200 px-3 py-1 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-zinc-700 dark:hover:bg-red-900/20">Delete</button>
            </div>
          ))}
        </div>
        {!loading && items.length === 0 && <p className="py-8 text-center text-sm text-zinc-500">No press mentions yet.</p>}
      </div>
    </AdminLayout>
  );
}

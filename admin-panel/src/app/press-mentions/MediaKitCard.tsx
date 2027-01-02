"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { toast } from "sonner";

const MAX_BYTES = 4 * 1024 * 1024 - 1;
// The website's bundled PDF, which it serves until one is uploaded here.
const DEFAULT_PDF = `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/media-kit.pdf`;
const linkClass = "rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800";

type Info = { exists: boolean; filename?: string; size?: number; updatedAt?: string };

function errorMessage(e: unknown) {
  const err = e as { response?: { data?: { error?: string } }; message?: string };
  return err.response?.data?.error || err.message || "Request failed";
}

function formatSize(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export function MediaKitCard() {
  const [info, setInfo] = useState<Info | null>(null);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api.get("/api/media-kit").then((res) => setInfo(res.data)).catch((e) => toast.error(errorMessage(e)));
  }, []);

  const upload = async (file: File) => {
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      toast.error("Please choose a PDF file");
      return;
    }
    if (file.size > MAX_BYTES) {
      toast.error(`The PDF must be smaller than 4 MB (this one is ${(file.size / 1024 / 1024).toFixed(2)} MB)`);
      return;
    }
    setBusy(true);
    try {
      const res = await api.put("/api/media-kit", file, {
        params: { filename: file.name },
        headers: { "Content-Type": "application/pdf" },
      });
      setInfo(res.data);
      toast.success("Media kit updated");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm("Remove the uploaded media kit? The website will go back to its default PDF.")) return;
    setBusy(true);
    try {
      const res = await api.delete("/api/media-kit");
      setInfo(res.data);
      toast.success("Media kit removed");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="min-w-0">
        <h3 className="font-semibold text-zinc-900 dark:text-white">Media kit (PDF)</h3>
        <p className="text-sm text-zinc-500">
          {info === null
            ? "Loading…"
            : info.exists
              ? `${info.filename} • ${formatSize(info.size ?? 0)} • updated ${info.updatedAt?.slice(0, 10)}`
              : "The website is using its default PDF."}
        </p>
        <p className="text-xs text-zinc-400">PDF only, smaller than 4 MB.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {info !== null && (
          <>
            {/* The version query stops the browser showing a replaced file from its cache. */}
            <a href={info.exists ? `/api/media-kit/file?v=${info.updatedAt}` : DEFAULT_PDF} target="_blank" rel="noopener noreferrer" className={linkClass}>
              View current
            </a>
            <a href={info.exists ? `/api/media-kit/file?download=1&v=${info.updatedAt}` : DEFAULT_PDF} download target="_blank" rel="noopener noreferrer" className={linkClass}>
              Download
            </a>
          </>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void upload(file);
            e.target.value = "";
          }}
        />
        <button onClick={() => inputRef.current?.click()} disabled={busy} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60">
          {busy ? "Working…" : info?.exists ? "Replace PDF" : "Upload PDF"}
        </button>
        {info?.exists && (
          <button onClick={remove} disabled={busy} className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-60 dark:border-zinc-700">
            Remove
          </button>
        )}
      </div>
    </div>
  );
}

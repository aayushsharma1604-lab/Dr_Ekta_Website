"use client";

import { useEffect, useRef, useState } from "react";
import { UserPlus, Upload, User, Phone, Stethoscope, CalendarDays, StickyNote, X } from "lucide-react";
import { patientFileToCsv, PATIENT_FILE_TYPES } from "./patientFile";
import { toast } from "sonner";
import { api } from "@/lib/api";

export const SOURCE_LABELS: Record<string, string> = {
  practo: "Practo",
  enquiry_form: "Website Enquiry",
  practo_click: "Practo Click",
  phone_click: "Phone Click",
};
export const sourceLabel = (source: string) => SOURCE_LABELS[source] || source;

const EMPTY = { name: "", phone: "", treatment: "", date: "", notes: "" };
const inputClass = "w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2.5 pl-10 pr-3 text-sm text-zinc-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white";

// "ROOT CANAL TREATMENT" -> "Root Canal Treatment"
const titleCase = (title: string) => title.toLowerCase().replace(/(^|[\s(/-])([a-z])/g, (_, gap, letter) => gap + letter.toUpperCase())
  .replace(/ (And|In|For) /g, (word) => word.toLowerCase());

function Field({ label, icon: Icon, required, wide, children }: { label: string; icon: React.ElementType; required?: boolean; wide?: boolean; children: React.ReactNode }) {
  return (
    <label className={`block ${wide ? "sm:col-span-2" : ""}`}>
      <span className="mb-1.5 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
        {label} {required ? <span className="text-red-500">*</span> : <span className="font-normal text-zinc-400">(optional)</span>}
      </span>
      <span className="relative block">
        <Icon size={16} className="pointer-events-none absolute left-3 top-3 text-zinc-400" />
        {children}
      </span>
    </label>
  );
}
const errorText = (e: unknown) => (e as { response?: { data?: { error?: string } } })?.response?.data?.error || (e as Error).message;

type ImportResult = { imported: number; skipped: number; failed: number; errors: { row: number; reason: string }[] };

export function AddPatients({ onAdded }: { onAdded: () => void }) {
  const [form, setForm] = useState<typeof EMPTY | null>(null);
  const [treatments, setTreatments] = useState<{ _id: string; title: string }[]>([]);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const formOpen = form !== null;

  useEffect(() => {
    if (!formOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setForm(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [formOpen]);

  const openForm = async () => {
    setForm(EMPTY);
    try {
      const res = await api.get("/api/treatments", { params: { limit: 100 } });
      const items: { _id: string; title: string }[] = res.data.items || [];
      setTreatments([...items].sort((a, b) => a.title.localeCompare(b.title)));
    } catch {
      setTreatments([]);
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post("/api/leads", form);
      toast.success("Patient added");
      setForm(null);
      onAdded();
    } catch (err) {
      toast.error(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  const importFile = async (file: File) => {
    setBusy(true);
    try {
      if (file.size > 2 * 1024 * 1024) throw new Error("The file must be under 2 MB");
      const csv = await patientFileToCsv(file);
      if (new Blob([csv]).size > 500 * 1024) throw new Error("The list is too large; import it in smaller parts");
      const res = await api.post("/api/leads/import", { csv });
      setResult(res.data);
      onAdded();
    } catch (err) {
      toast.error(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  const field = (key: keyof typeof EMPTY) => ({
    value: form?.[key] ?? "",
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm((f) => (f ? { ...f, [key]: e.target.value } : f)),
    className: inputClass,
  });

  return (
    <>
      <button onClick={openForm} className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
        <UserPlus size={16} /> Add Patient
      </button>
      <button onClick={() => fileRef.current?.click()} disabled={busy} title="Excel (.xlsx), OpenDocument (.ods, .odt) or CSV with Name and Phone columns; Treatment, Date and Notes are optional" className="flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white">
        <Upload size={16} /> Import File
      </button>
      <input ref={fileRef} type="file" accept={`${PATIENT_FILE_TYPES},.xls`} hidden onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) importFile(file); }} />

      {form && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <form onSubmit={save} role="dialog" aria-modal="true" aria-labelledby="add-patient-title" className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-zinc-900">
            <div className="flex items-center gap-3 border-b border-zinc-100 px-6 py-4 dark:border-zinc-800">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white"><UserPlus size={18} /></span>
              <div className="flex-1">
                <h3 id="add-patient-title" className="font-semibold text-zinc-900 dark:text-white">Add Patient</h3>
                <p className="text-xs text-zinc-500">Saved to Leads with the source Practo</p>
              </div>
              <button type="button" aria-label="Close" onClick={() => setForm(null)} className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 dark:hover:bg-zinc-800"><X size={18} /></button>
            </div>

            <div className="grid gap-4 overflow-y-auto px-6 py-5 sm:grid-cols-2">
              <Field label="Full name" icon={User} required><input autoFocus required maxLength={100} placeholder="Patient's name" {...field("name")} /></Field>
              <Field label="Phone number" icon={Phone} required><input required type="tel" placeholder="+91 98765 43210" {...field("phone")} /></Field>
              <Field label="Treatment" icon={Stethoscope}>
                <select {...field("treatment")}>
                  <option value="">Select a treatment</option>
                  {treatments.map((t) => <option key={t._id} value={t.title}>{titleCase(t.title)}</option>)}
                </select>
              </Field>
              <Field label="Visit date" icon={CalendarDays}><input type="date" {...field("date")} /></Field>
              <Field label="Notes" icon={StickyNote} wide><textarea rows={3} maxLength={1000} placeholder="Anything the clinic should remember" {...field("notes")} /></Field>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-zinc-100 bg-zinc-50 px-6 py-4 dark:border-zinc-800 dark:bg-zinc-900">
              <p className="text-xs text-zinc-400">Today is used if no date is picked.</p>
              <div className="flex gap-2">
                <button type="button" onClick={() => setForm(null)} className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">Cancel</button>
                <button type="submit" disabled={busy} className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700 disabled:opacity-50">{busy ? "Saving..." : "Save Patient"}</button>
              </div>
            </div>
          </form>
        </div>
      )}

      {result && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[80vh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-6 text-sm text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
            <h3 className="mb-3 font-semibold text-zinc-900 dark:text-white">Import finished</h3>
            <p>{result.imported} added, {result.skipped} already in the list, {result.failed} could not be read.</p>
            {result.errors.length > 0 && (
              <ul className="mt-3 list-disc space-y-1 pl-5 text-red-600">
                {result.errors.map((e) => <li key={e.row}>Row {e.row}: {e.reason}</li>)}
              </ul>
            )}
            <button onClick={() => setResult(null)} className="mt-4 rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700">Close</button>
          </div>
        </div>
      )}
    </>
  );
}

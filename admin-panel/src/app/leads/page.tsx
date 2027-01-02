"use client";

import { useEffect, useState } from "react";
import { AddPatients, SOURCE_LABELS, sourceLabel } from "./AddPatients";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { Search, Download, Pencil, Trash2 } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchListRequest, fetchStatsRequest, updateRequest } from "@/modules/leads/leads.slice";
import { api } from "@/lib/api";
import { SpinnerCustom } from "@/components/ui/spinner";
import { toast } from "sonner";

export default function LeadsPage() {
  const dispatch = useAppDispatch();
  const { items, loading, stats } = useAppSelector((s) => (s as unknown as { leads: { items: never[]; loading: boolean; stats: unknown } }).leads);
  const [status, setStatus] = useState("");
  const [source, setSource] = useState("");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<null | { _id: string; leadStatus: string; appointmentStatus: string; notes: string }>(null);
  const [editLeadStatus, setEditLeadStatus] = useState("new");
  const [editAppointmentStatus, setEditAppointmentStatus] = useState("none");
  const [editNotes, setEditNotes] = useState("");
  const [page, setPage] = useState(1);
  const [added, setAdded] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [toDelete, setToDelete] = useState<{ ids: string[]; name?: string } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const pagination = useAppSelector((s) => (s as unknown as { leads: { pagination: { pages: number; total: number } | null } }).leads.pagination);

  useEffect(() => { dispatch(fetchListRequest({ page, status: status || undefined, source: source || undefined, search: search || undefined } as never)); }, [dispatch, page, status, source, search, added]);
  useEffect(() => { dispatch(fetchStatsRequest({} as never)); }, [dispatch, added]);

  // A selection only makes sense for the rows on screen
  useEffect(() => { setSelected([]); }, [page, status, source, search]);

  const toggle = (id: string) => setSelected((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  const confirmDelete = async () => {
    if (!toDelete) return;
    const { ids } = toDelete;
    setDeleting(true);
    try {
      if (ids.length === 1) await api.delete(`/api/leads/${ids[0]}`);
      else await api.post('/api/leads/bulk-delete', { ids });
      toast.success(ids.length === 1 ? 'Lead deleted' : `${ids.length} leads deleted`);
      setToDelete(null);
      setSelected((current) => current.filter((id) => !ids.includes(id)));
      // Step back if this emptied the last page
      if (ids.length >= list.length && page > 1) setPage(page - 1);
      setAdded((n) => n + 1);
    } catch (e: unknown) {
      toast.error((e as { response?: { data?: { error?: string } } })?.response?.data?.error || (e as Error).message);
    } finally {
      setDeleting(false);
    }
  };

  const handleExport = async () => {
    try {
      const res = await api.get('/api/leads/export', { params: { status: status || undefined, source: source || undefined }, responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a'); a.href = url; a.download = `leads-${new Date().toISOString().slice(0,10)}.csv`; document.body.appendChild(a); a.click(); a.remove(); window.URL.revokeObjectURL(url);
      toast.success('CSV downloaded');
    } catch (e: unknown) { toast.error((e as { response?: { data?: { error?: string } } })?.response?.data?.error || (e as Error).message); }
  };

  const openEdit = (lead: { _id: string; leadStatus: string; appointmentStatus: string; notes: string }) => {
    setEditing(lead);
    setEditLeadStatus(lead.leadStatus || "new");
    setEditAppointmentStatus(lead.appointmentStatus || "none");
    setEditNotes(lead.notes || "");
  };

  const handleUpdate = () => {
    if (!editing) return;
    dispatch(updateRequest({ id: editing._id, leadStatus: editLeadStatus, appointmentStatus: editAppointmentStatus, notes: editNotes } as never));
    setEditing(null);
  };

  const list = (items as unknown as { _id: string; name: string; phone: string; treatmentInterest?: { title: string }; source: string; date: string; leadStatus: string; appointmentStatus: string; notes: string }[]) || [];
  const statData = stats as unknown as { total?: number; byStatus?: Record<string, number>; bySource?: Record<string, number>; last7Days?: number } | null;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-zinc-900 dark:text-white">Leads</h2>
            <p className="text-sm text-zinc-500">Patients, enquiries and booking clicks</p>
          </div>
          <div className="flex flex-wrap gap-2">
          <AddPatients onAdded={() => { setPage(1); setAdded((n) => n + 1); }} />
          <button onClick={handleExport} className="flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white">
            <Download size={16} /> Export CSV
          </button>
          </div>
        </div>

        {statData && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"><p className="text-xs text-zinc-500">Total</p><p className="text-xl font-bold text-zinc-900 dark:text-white">{statData.total ?? "-"}</p></div>
            <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"><p className="text-xs text-zinc-500">Last 7 Days</p><p className="text-xl font-bold text-zinc-900 dark:text-white">{statData.last7Days ?? "-"}</p></div>
            <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"><p className="text-xs text-zinc-500">By Status</p><p className="text-xs text-zinc-600 dark:text-zinc-400">{statData.byStatus ? Object.entries(statData.byStatus).map(([k,v])=>`${k}:${v}`).join(" • ") : "-"}</p></div>
            <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"><p className="text-xs text-zinc-500">By Source</p><p className="text-xs text-zinc-600 dark:text-zinc-400">{statData.bySource ? Object.entries(statData.bySource).map(([k,v])=>`${sourceLabel(k)}: ${v}`).join(" • ") : "-"}</p></div>
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search name/phone..." className="w-64 rounded-lg border border-zinc-300 py-2 pl-10 pr-4 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-white" />
          </div>
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-white">
            <option value="">All Status</option><option value="new">new</option><option value="contacted">contacted</option><option value="scheduled">scheduled</option><option value="completed">completed</option><option value="lost">lost</option>
          </select>
          <select value={source} onChange={(e) => { setSource(e.target.value); setPage(1); }} className="rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-white">
            <option value="">All Sources</option>{Object.entries(SOURCE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>

        {selected.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm dark:border-blue-900 dark:bg-blue-950/40">
            <span className="font-medium text-blue-800 dark:text-blue-300">{selected.length} selected</span>
            <button onClick={() => setSelected([])} className="text-zinc-500 underline-offset-2 hover:underline">Clear</button>
            <button onClick={() => setToDelete({ ids: selected })} className="ml-auto flex items-center gap-2 rounded-lg bg-red-600 px-3 py-1.5 font-medium text-white hover:bg-red-700">
              <Trash2 size={14} /> Delete selected
            </button>
          </div>
        )}

        <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800">
                <th className="w-10 px-4 py-3"><span className="sr-only">Select</span></th><th className="px-4 py-3 font-medium text-zinc-500">Name</th><th className="px-4 py-3 font-medium text-zinc-500">Phone</th><th className="px-4 py-3 font-medium text-zinc-500">Treatment</th><th className="px-4 py-3 font-medium text-zinc-500">Source</th><th className="px-4 py-3 font-medium text-zinc-500">Lead Status</th><th className="px-4 py-3 font-medium text-zinc-500">Appointment</th><th className="px-4 py-3 font-medium text-zinc-500">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={8} className="px-4 py-8 text-center"><SpinnerCustom /></td></tr>}
              {!loading && list.length === 0 && <tr><td colSpan={8} className="px-4 py-8 text-center text-sm text-zinc-500">No leads yet — add a patient or import a file.</td></tr>}
              {list.map((lead) => (
                <tr key={lead._id} className="border-b border-zinc-50 last:border-0 dark:border-zinc-800">
                  <td className="px-4 py-3"><input type="checkbox" aria-label={`Select ${lead.name}`} checked={selected.includes(lead._id)} onChange={() => toggle(lead._id)} className="h-4 w-4 cursor-pointer accent-blue-600" /></td>
                  <td className="px-4 py-3 font-medium text-zinc-900 dark:text-white">{lead.name}</td>
                  <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">{lead.phone}</td>
                  <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">{lead.treatmentInterest?.title || "-"}</td>
                  <td className="px-4 py-3"><span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">{sourceLabel(lead.source)}</span></td>
                  <td className="px-4 py-3 text-xs">{lead.leadStatus}</td>
                  <td className="px-4 py-3 text-xs">{lead.appointmentStatus}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-4">
                      <button onClick={() => openEdit(lead as unknown as never)} title="Edit lead" aria-label={`Edit ${lead.name}`} className="flex h-8 w-8 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 text-blue-600 transition hover:bg-blue-600 hover:text-white dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-400"><Pencil size={14} /></button>
                      <button onClick={() => setToDelete({ ids: [lead._id], name: lead.name })} title="Delete lead" aria-label={`Delete ${lead.name}`} className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-600 transition hover:bg-red-600 hover:text-white dark:border-red-900 dark:bg-red-950/40 dark:text-red-400"><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {pagination && pagination.pages > 1 && (
          <div className="flex items-center justify-end gap-3 text-sm text-zinc-500">
            <span>Page {page} of {pagination.pages} ({pagination.total} leads)</span>
            <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-lg border border-zinc-300 px-3 py-1.5 disabled:opacity-40 dark:border-zinc-700">Previous</button>
            <button disabled={page >= pagination.pages} onClick={() => setPage(page + 1)} className="rounded-lg border border-zinc-300 px-3 py-1.5 disabled:opacity-40 dark:border-zinc-700">Next</button>
          </div>
        )}

        {toDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div role="alertdialog" aria-modal="true" aria-labelledby="delete-title" onKeyDown={(e) => { if (e.key === "Escape") setToDelete(null); }} className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl dark:bg-zinc-900">
              <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-950/60"><Trash2 size={20} /></span>
              <h3 id="delete-title" className="font-semibold text-zinc-900 dark:text-white">{toDelete.ids.length === 1 ? "Delete this lead?" : `Delete ${toDelete.ids.length} leads?`}</h3>
              <p className="mt-1 text-sm text-zinc-500">
                {toDelete.name ? `"${toDelete.name}" will be` : "The selected leads will be"} permanently deleted. This cannot be undone.
              </p>
              <div className="mt-5 flex justify-end gap-3">
                <button autoFocus onClick={() => setToDelete(null)} className="rounded-xl border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800">Cancel</button>
                <button onClick={confirmDelete} disabled={deleting} className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50">{deleting ? "Deleting..." : "Delete"}</button>
              </div>
            </div>
          </div>
        )}

        {editing && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="w-full max-w-md rounded-xl bg-white p-6 dark:bg-zinc-900">
              <h3 className="mb-4 font-semibold text-zinc-900 dark:text-white">Edit Lead — {editing._id}</h3>
              <div className="grid gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">Lead Status</label>
                  <select value={editLeadStatus} onChange={(e) => setEditLeadStatus(e.target.value)} className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-white">
                    <option value="new">new</option><option value="contacted">contacted</option><option value="scheduled">scheduled</option><option value="completed">completed</option><option value="lost">lost</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">Appointment Status</label>
                  <select value={editAppointmentStatus} onChange={(e) => setEditAppointmentStatus(e.target.value)} className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-white">
                    <option value="none">none</option><option value="booked">booked</option><option value="completed">completed</option><option value="cancelled">cancelled</option><option value="no_show">no_show</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300">Notes (max 1000)</label>
                  <textarea value={editNotes} onChange={(e) => setEditNotes(e.target.value)} rows={3} className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-white" />
                </div>
              </div>
              <div className="mt-4 flex gap-2">
                <button onClick={handleUpdate} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">Save</button>
                <button onClick={() => setEditing(null)} className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-400">Cancel</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

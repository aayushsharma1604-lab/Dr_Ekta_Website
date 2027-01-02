"use client";

import { FormEvent, useCallback, useEffect, useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { api, clearTokens } from "@/lib/api";
import { toast } from "sonner";

type Account = { id: string; name: string; email: string; lastLogin: string | null; isCurrent: boolean };

const cardClass = "rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900";
const inputClass = "w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-white";
const labelClass = "mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300";
const buttonClass = "rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60";

const NO_PASSWORD_CHANGE = { currentPassword: "", newPassword: "", confirm: "" };
const NO_NEW_ACCOUNT = { name: "", email: "", password: "", currentPassword: "" };

function errorMessage(e: unknown) {
  const err = e as { response?: { data?: { error?: string; details?: { message: string }[] } }; message?: string };
  const data = err.response?.data;
  return data?.details?.map((d) => d.message).join(", ") || data?.error || err.message || "Request failed";
}

// Validation errors (422) are already shown by the shared API client.
function showError(e: unknown) {
  const response = (e as { response?: { status?: number; data?: { details?: unknown } } }).response;
  if (!(response?.status === 422 && response.data?.details)) toast.error(errorMessage(e), { id: "account-error" });
}

function signOutToLogin() {
  clearTokens();
  window.location.href = "/login";
}

function Field({ label, type = "text", value, onChange, autoComplete }: { label: string; type?: string; value: string; onChange: (v: string) => void; autoComplete: string }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const isPassword = type === "password";

  return (
    <div>
      <label htmlFor={id} className={labelClass}>{label}</label>
      <div className="relative">
        <input id={id} required type={isPassword && visible ? "text" : type} value={value} autoComplete={autoComplete} onChange={(e) => onChange(e.target.value)} className={isPassword ? `${inputClass} pr-10` : inputClass} />
        {isPassword && (
          <button type="button" onClick={() => setVisible((v) => !v)} aria-label={visible ? "Hide password" : "Show password"} aria-pressed={visible} className="absolute inset-y-0 right-0 flex items-center px-3 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200">
            {visible ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        )}
      </div>
    </div>
  );
}

export function AccountSettings() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [passwords, setPasswords] = useState(NO_PASSWORD_CHANGE);
  const [newAccount, setNewAccount] = useState(NO_NEW_ACCOUNT);
  const [deleting, setDeleting] = useState<Account | null>(null);
  const [deletePassword, setDeletePassword] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get("/api/account/users");
      setAccounts(res.data.items);
    } catch (e) {
      showError(e);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (e) {
      showError(e);
    } finally {
      setBusy(false);
    }
  };

  const changePassword = (event: FormEvent) => {
    event.preventDefault();
    if (passwords.newPassword !== passwords.confirm) {
      toast.error("The new passwords do not match");
      return;
    }
    void run(async () => {
      await api.put("/api/account/password", { currentPassword: passwords.currentPassword, newPassword: passwords.newPassword });
      toast.success("Password changed. Sign in with the new one.");
      setTimeout(signOutToLogin, 1500);
    });
  };

  const addAccount = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      await api.post("/api/account/users", newAccount);
      toast.success("Account added");
      setNewAccount(NO_NEW_ACCOUNT);
      await load();
    });
  };

  const deleteAccount = (event: FormEvent) => {
    event.preventDefault();
    if (!deleting) return;
    void run(async () => {
      await api.delete(`/api/account/users/${deleting.id}`, { data: { currentPassword: deletePassword } });
      toast.success("Account deleted");
      if (deleting.isCurrent) {
        signOutToLogin();
        return;
      }
      setDeleting(null);
      setDeletePassword("");
      await load();
    });
  };

  const onlyOne = accounts.length < 2;

  return (
    <>
      <div className={cardClass}>
        <h3 className="font-semibold text-zinc-900 dark:text-white">Admin Accounts</h3>
        <p className="mb-4 text-sm text-zinc-500">Everyone listed here can sign in and has full access.</p>
        <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
          {accounts.map((account) => (
            <li key={account.id} className="py-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-zinc-900 dark:text-white">
                    {account.name}
                    {account.isCurrent && <span className="ml-2 rounded-full bg-blue-50 px-2 py-0.5 text-xs text-blue-600 dark:bg-blue-900/20">You</span>}
                  </p>
                  <p className="truncate text-sm text-zinc-500">{account.email}</p>
                </div>
                <button
                  type="button"
                  disabled={onlyOne}
                  title={onlyOne ? "Add another account before deleting this one" : undefined}
                  onClick={() => { setDeleting(account); setDeletePassword(""); }}
                  className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-700"
                >
                  Delete
                </button>
              </div>
              {deleting?.id === account.id && (
                <form onSubmit={deleteAccount} className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 dark:border-red-900 dark:bg-red-900/10">
                  <p className="mb-2 text-sm text-red-700 dark:text-red-300">
                    {account.isCurrent ? "This is the account you are signed in with. You will be signed out." : `${account.email} will no longer be able to sign in.`} This cannot be undone.
                  </p>
                  <Field label="Your current password" type="password" value={deletePassword} onChange={setDeletePassword} autoComplete="current-password" />
                  <div className="mt-2 flex gap-2">
                    <button type="submit" disabled={busy} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60">Delete account</button>
                    <button type="button" onClick={() => setDeleting(null)} className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">Cancel</button>
                  </div>
                </form>
              )}
            </li>
          ))}
        </ul>
      </div>

      <form onSubmit={changePassword} className={cardClass}>
        <h3 className="mb-4 font-semibold text-zinc-900 dark:text-white">Change Password</h3>
        <div className="grid gap-4 md:grid-cols-3">
          <Field label="Current password" type="password" autoComplete="current-password" value={passwords.currentPassword} onChange={(v) => setPasswords({ ...passwords, currentPassword: v })} />
          <Field label="New password (8+ characters)" type="password" autoComplete="new-password" value={passwords.newPassword} onChange={(v) => setPasswords({ ...passwords, newPassword: v })} />
          <Field label="Confirm new password" type="password" autoComplete="new-password" value={passwords.confirm} onChange={(v) => setPasswords({ ...passwords, confirm: v })} />
        </div>
        <button type="submit" disabled={busy} className={`mt-4 ${buttonClass}`}>Update Password</button>
      </form>

      <form onSubmit={addAccount} className={cardClass}>
        <h3 className="mb-4 font-semibold text-zinc-900 dark:text-white">Add Account</h3>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Full name" autoComplete="off" value={newAccount.name} onChange={(v) => setNewAccount({ ...newAccount, name: v })} />
          <Field label="Email" type="email" autoComplete="off" value={newAccount.email} onChange={(v) => setNewAccount({ ...newAccount, email: v })} />
          <Field label="Password for the new account (8+ characters)" type="password" autoComplete="new-password" value={newAccount.password} onChange={(v) => setNewAccount({ ...newAccount, password: v })} />
          <Field label="Your current password" type="password" autoComplete="current-password" value={newAccount.currentPassword} onChange={(v) => setNewAccount({ ...newAccount, currentPassword: v })} />
        </div>
        <button type="submit" disabled={busy} className={`mt-4 ${buttonClass}`}>Add Account</button>
      </form>
    </>
  );
}

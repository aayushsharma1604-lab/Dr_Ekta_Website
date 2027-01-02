"use client";

import { useEffect, useState } from "react";
import { clearTokens, isSessionOver } from "@/lib/api";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  // Sign out once the session has run out, even if the page is just left open
  useEffect(() => {
    const check = () => {
      if (!isSessionOver()) return;
      clearTokens();
      window.location.replace("/login");
    };
    check();
    const timer = setInterval(check, 30_000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <div className="lg:pl-56">
        <Header onMenuClick={() => setOpen(true)} />
        <main className="p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}

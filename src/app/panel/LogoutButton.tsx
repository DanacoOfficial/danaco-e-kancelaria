"use client";

import { useState } from "react";
import { LogOut, Loader2 } from "lucide-react";

const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";

export default function LogoutButton() {
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    try {
      await fetch(`${WORKER_URL}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } finally {
      window.location.href = "/";
    }
  }

  return (
    <button
      onClick={handleLogout}
      disabled={loading}
      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[var(--radius-button)] border border-[var(--color-border-default)] text-sm hover:bg-[var(--color-bg-surface-2)] transition-colors disabled:opacity-50"
    >
      {loading ? <Loader2 size={14} className="animate-spin" /> : <LogOut size={14} />}
      Wyloguj
    </button>
  );
}

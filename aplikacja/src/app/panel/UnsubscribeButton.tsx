"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";

export default function UnsubscribeButton() {
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function handleUnsubscribe() {
    if (!confirm("Wypisać z newslettera?")) return;
    setLoading(true);
    try {
      const res = await fetch(`${WORKER_URL}/users/me/unsubscribe-newsletter`, {
        method: "POST",
        credentials: "include",
      });
      if (res.ok) setDone(true);
    } finally {
      setLoading(false);
    }
  }

  if (done) return <span className="text-[var(--color-text-muted)] text-xs">wypisany</span>;

  return (
    <button
      onClick={handleUnsubscribe}
      disabled={loading}
      className="text-xs text-[var(--color-text-link)] hover:text-[var(--color-text-link-hover)] underline disabled:opacity-50 inline-flex items-center gap-1"
    >
      {loading && <Loader2 size={10} className="animate-spin" />}
      wypisz
    </button>
  );
}

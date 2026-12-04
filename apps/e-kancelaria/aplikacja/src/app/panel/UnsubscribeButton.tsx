// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";

export default function UnsubscribeButton() {
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [blad, setBlad] = useState<string | null>(null);

  async function handleUnsubscribe() {
    if (!confirm("Wypisać z newslettera?")) return;
    setLoading(true);
    setBlad(null);
    try {
      const res = await fetch(`${WORKER_URL}/users/me/unsubscribe-newsletter`, {
        method: "POST",
        credentials: "include",
      });
      if (res.ok) setDone(true);
      else setBlad("Nie udało się wypisać. Spróbuj ponownie.");
    } catch {
      setBlad("Brak połączenia z serwerem. Spróbuj ponownie.");
    } finally {
      setLoading(false);
    }
  }

  if (done) return <span className="text-[var(--color-text-muted)] text-xs">wypisany</span>;

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        onClick={handleUnsubscribe}
        disabled={loading}
        className="text-xs text-[var(--color-text-link)] hover:text-[var(--color-text-link-hover)] underline disabled:opacity-50 inline-flex items-center gap-1"
      >
        {loading && <Loader2 size={10} className="animate-spin" />}
        wypisz
      </button>
      {blad && <span role="alert" className="text-xs text-[var(--color-error)]">{blad}</span>}
    </span>
  );
}

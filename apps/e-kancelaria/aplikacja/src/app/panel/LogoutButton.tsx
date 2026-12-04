// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useState } from "react";
import { LogOut, Loader2 } from "lucide-react";
import { wylogujWWorkerze } from "./wylogowanie";
import { adresSerwisu } from "@/lib/strefa-klienta";

/**
 * Wylogowanie z potwierdzeniem Workera (UI08): przejście na stronę główną dopiero po odpowiedzi 2xx.
 * Wcześniej `finally` przekierowywał także po błędzie, a sesja na serwerze mogła nadal działać.
 */
export default function LogoutButton() {
  const [loading, setLoading] = useState(false);
  const [blad, setBlad] = useState<string | null>(null);

  async function handleLogout() {
    setLoading(true);
    setBlad(null);
    const komunikat = await wylogujWWorkerze();
    if (komunikat === null) {
      window.location.assign(adresSerwisu("/"));
      return;
    }
    setBlad(komunikat);
    setLoading(false);
  }

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        onClick={handleLogout}
        disabled={loading}
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[var(--radius-button)] border border-[var(--color-border-default)] text-sm hover:bg-[var(--color-bg-surface-2)] transition-colors disabled:opacity-50"
      >
        {loading ? <Loader2 size={14} className="animate-spin" /> : <LogOut size={14} />}
        Wyloguj
      </button>
      {blad && <span role="alert" className="text-xs text-[var(--color-error)]">{blad}</span>}
    </span>
  );
}

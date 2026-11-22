// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { User, LogIn } from "lucide-react";
import { adresStrefy } from "@/lib/strefa-klienta";

const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";

type AuthState = "loading" | "anon" | "authed";

// Wspólne zapytanie w toku dla wariantu desktop i mobile paska (jedno zamiast dwóch).
let stanSesji: Promise<boolean> | null = null;
function pobierzStan(): Promise<boolean> {
  stanSesji ??= fetch(`${WORKER_URL}/auth/stan`, { credentials: "include" })
    .then((r) => r.json().catch(() => ({})))
    .then((d: { zalogowany?: boolean }) => !!d.zalogowany)
    .catch(() => false)
    .finally(() => {
      stanSesji = null;
    });
  return stanSesji;
}

export function useAuthState(): AuthState {
  const [state, setState] = useState<AuthState>("loading");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      // Lekki punkt „czy jestem zalogowany” zamiast /users/me: ten drugi
      // odpowiada gościowi 401 i zapalał błąd w konsoli przy każdej stronie.
      const zalogowany = await pobierzStan();
      if (!cancelled) setState(zalogowany ? "authed" : "anon");
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}

interface AuthNavLinkProps {
  variant?: "desktop" | "mobile";
}

export default function AuthNavLink({ variant = "desktop" }: AuthNavLinkProps) {
  const state = useAuthState();

  // W trakcie sprawdzania sesji pokazujemy stan anonimowy, a nie pusty
  // placeholder: to jedyne wejscie do sekcji klienta w pasku, wiec musi byc
  // widoczne od pierwszej klatki i dostepne bez JavaScriptu. Szerokosc obu
  // wariantow jest zbliżona, wiec uklad i tak nie skacze.
  // Etykieta nazywa strefe, nie czynnosc — tak samo jak „Strefa Kancelarii”
  // po stronie B2B. Klient ma widziec, ze ma wlasne miejsce w serwisie,
  // niezaleznie od tego, czy akurat jest zalogowany.
  const isAuthed = state === "authed";
  const href = adresStrefy(isAuthed ? "/panel" : "/zaloguj");
  const label = "Strefa Użytkownika";
  const Icon = isAuthed ? User : LogIn;

  if (variant === "mobile") {
    return (
      <Link
        href={href}
        className="flex items-center gap-2 py-3 px-4 rounded-xl text-base font-medium text-[var(--color-text-light-secondary)] hover:text-[var(--color-text-light)] hover:bg-white/[0.04] transition-colors"
      >
        <Icon size={16} />
        {label}
      </Link>
    );
  }

  return (
    <Link
      href={href}
      className="hidden lg:inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-white/[0.12] text-sm font-medium text-[var(--color-text-light-secondary)] hover:text-[var(--color-text-light)] hover:border-white/[0.25] transition-all duration-300 whitespace-nowrap"
    >
      <Icon size={14} />
      {label}
    </Link>
  );
}

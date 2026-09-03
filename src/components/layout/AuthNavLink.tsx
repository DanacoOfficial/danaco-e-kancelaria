"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { User, LogIn } from "lucide-react";

const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";

type AuthState = "loading" | "anon" | "authed";

export function useAuthState(): AuthState {
  const [state, setState] = useState<AuthState>("loading");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        // Lekki punkt „czy jestem zalogowany" zamiast /users/me: ten drugi
        // odpowiada gościowi 401 i zapalal blad w konsoli przy kazdym
        // otwarciu dowolnej strony (zgloszone przez kontrole diagnostyczna).
        const res = await fetch(`${WORKER_URL}/auth/stan`, { credentials: "include" });
        if (cancelled) return;
        const d = (await res.json().catch(() => ({}))) as { zalogowany?: boolean };
        setState(d.zalogowany ? "authed" : "anon");
      } catch {
        if (!cancelled) setState("anon");
      }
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
  const href = isAuthed ? "/panel" : "/zaloguj";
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

// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useEffect, useRef } from "react";

const FOKUSOWALNE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Indeks elementu, na który przechodzi fokus po Tab (lub Shift+Tab) w obrębie okna.
 * Fokus poza listą (indeks -1) wraca na pierwszy element, a przy Shift+Tab na ostatni.
 */
export function nastepnyIndeksFokusu(liczba: number, aktualny: number, wstecz: boolean): number {
  if (liczba <= 0) return -1;
  if (aktualny < 0) return wstecz ? liczba - 1 : 0;
  return wstecz ? (aktualny - 1 + liczba) % liczba : (aktualny + 1) % liczba;
}

/** Okno modalne: pułapka fokusu (Tab/Shift+Tab), blokada przewijania strony, Escape i powrót fokusu na wywołujący element. */
export function useModal<T extends HTMLElement = HTMLDivElement>(otwarte: boolean, zamknij: () => void) {
  const kontenerRef = useRef<T>(null);
  const zamknijRef = useRef(zamknij);
  useEffect(() => {
    zamknijRef.current = zamknij;
  });

  useEffect(() => {
    if (!otwarte) return;
    const wywolujacy = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const poprzedniOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const lista = () => Array.from(kontenerRef.current?.querySelectorAll<HTMLElement>(FOKUSOWALNE) ?? []);
    (lista()[0] ?? kontenerRef.current)?.focus();

    const naKlawisz = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        zamknijRef.current();
        return;
      }
      if (e.key === "Tab") {
        const elementy = lista();
        e.preventDefault();
        if (elementy.length === 0) return;
        const i = nastepnyIndeksFokusu(elementy.length, elementy.indexOf(document.activeElement as HTMLElement), e.shiftKey);
        elementy[i].focus();
      }
    };
    document.addEventListener("keydown", naKlawisz);
    return () => {
      document.removeEventListener("keydown", naKlawisz);
      document.body.style.overflow = poprzedniOverflow;
      if (wywolujacy?.isConnected) wywolujacy.focus();
    };
  }, [otwarte]);

  return kontenerRef;
}

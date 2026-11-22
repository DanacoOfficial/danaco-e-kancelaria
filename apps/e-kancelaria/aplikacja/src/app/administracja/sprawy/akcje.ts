// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use server";

import { revalidatePath } from "next/cache";
import { adresAdministratora } from "@/lib/admin";

const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";

/**
 * Ponowne uruchomienie analizy. Uprawnienie sprawdzane tu jeszcze raz —
 * czynnosc serwerowa jest osobnym wejsciem i nie dziedziczy straznika ukladu.
 */
export async function ponowAnalize(formularz: FormData): Promise<void> {
  const admin = await adresAdministratora();
  if (!admin) return;

  const sprawa = String(formularz.get("sprawa") ?? "");
  const sekret = process.env.WORKER_SECRET;
  if (!sekret || !sprawa) return;

  try {
    await fetch(`${WORKER_URL}/internal/ponow`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Worker-Secret": sekret },
      body: JSON.stringify({ sprawa }),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    // Niepowodzenie zobaczy administrator po odswiezeniu — stan sprawy sie nie zmieni.
  }
  revalidatePath("/administracja/sprawy");
}

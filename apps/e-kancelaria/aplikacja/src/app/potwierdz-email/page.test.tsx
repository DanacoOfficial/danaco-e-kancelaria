// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const ciastka = vi.hoisted(() => ({ sesja: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (n: string) => (n === "ek_session" && ciastka.sesja ? { value: ciastka.sesja } : undefined) }),
}));

import PotwierdzEmailPage from "./page";

const strona = async (sp: Record<string, string>) =>
  renderToStaticMarkup(await PotwierdzEmailPage({ searchParams: Promise.resolve(sp) }));

describe("/potwierdz-email (SEC-03)", () => {
  it("odsyłacz z tokenem pokazuje potwierdzenie z formularzem POST zamiast logować przekierowaniem", async () => {
    const html = await strona({ token: "abc123", purpose: "login" });
    expect(html).toContain('method="post"');
    expect(html).toContain('action="https://api.e-kancelaria.app/auth/verify"');
    expect(html).toContain('name="token" value="abc123"');
    expect(html).toContain("Zaloguj się");
    expect(html).not.toContain("już zalogowana");
  });

  it("przy istniejącej sesji ostrzega o przełączeniu konta", async () => {
    ciastka.sesja = "s";
    const html = await strona({ token: "abc123", purpose: "login" });
    expect(html).toContain("już zalogowana");
    ciastka.sesja = undefined;
  });

  it("zmiana adresu ma własny tytuł i przycisk, a błąd z Workera — komunikat", async () => {
    expect(await strona({ token: "t", purpose: "email-change" })).toContain("Potwierdź zmianę adresu");
    expect(await strona({ blad: "uzyty" })).toContain("Ten link został już użyty");
  });
});

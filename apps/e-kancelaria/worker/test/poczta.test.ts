// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { afterEach, describe, expect, it, vi } from "vitest";
import { REPLY_TO_DEFAULT, sendEmail } from "../src/lib/resend";

afterEach(() => vi.unstubAllGlobals());

function przechwyc() {
  const wyslane: Array<Record<string, unknown>> = [];
  vi.stubGlobal("fetch", vi.fn(async (_adres: string, opcje: RequestInit) => {
    wyslane.push(JSON.parse(String(opcje.body)));
    return new Response(JSON.stringify({ id: "re_1" }), { status: 200 });
  }));
  return wyslane;
}

describe("Poczta: Reply-To (ZAKUP-POCZTA-9)", () => {
  it("wiadomość bez własnego Reply-To odsyła odpowiedzi do obsługi", async () => {
    const wyslane = przechwyc();
    await sendEmail("re_test", { to: "klient@example.com", subject: "Temat", html: "<p>x</p>" });
    expect(wyslane[0].reply_to).toBe("support@e-kancelaria.app");
    expect(wyslane[0].from).toContain("no-reply@e-kancelaria.app");
  });

  it("własny Reply-To ma pierwszeństwo (konsultacja: odpowiedź do klienta)", async () => {
    const wyslane = przechwyc();
    await sendEmail("re_test", { to: "ekspert@example.com", subject: "Temat", html: "<p>x</p>", replyTo: "klient@example.com" });
    expect(wyslane[0].reply_to).toBe("klient@example.com");
  });

  it("domyślny adres jest tym samym, który szablony podają jako kontakt", () => {
    expect(REPLY_TO_DEFAULT).toBe("support@e-kancelaria.app");
  });
});

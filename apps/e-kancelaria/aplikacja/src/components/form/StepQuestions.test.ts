// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Question } from "@/types";
import StepQuestions, { indeksPoKlawiszu } from "./StepQuestions";

const PYTANIA: Question[] = [
  { id: "tryb", type: "radio", label: "Tryb", options: ["Polubowny", "Sądowy", "Nie wiem"] },
  { id: "dowody", type: "checkbox", label: "Dowody", options: ["Umowa", "Faktura", "Świadkowie"], required: false },
  { id: "opis", type: "textarea", label: "Opis" },
];

const render = (answers: Record<string, string>, bledy: string[] = []) =>
  renderToStaticMarkup(createElement(StepQuestions, {
    questions: PYTANIA, answers, onAnswer: () => {}, showErrors: bledy.length > 0, missingIds: bledy,
  }));

/** Znaczniki elementów o danej roli, w kolejności z dokumentu. */
const elementy = (html: string, rola: string) => [...html.matchAll(new RegExp(`<[a-z]+[^>]*role="${rola}"[^>]*>`, "g"))].map((m) => m[0]);

describe("StepQuestions — semantyka opcji dla technologii asystujących", () => {
  it("pytanie jednokrotnego wyboru to radiogroup z opcjami role=radio i aria-checked", () => {
    const html = render({ tryb: "Sądowy" });
    const grupa = elementy(html, "radiogroup");
    expect(grupa).toHaveLength(1);
    expect(grupa[0]).toContain('aria-labelledby="pytanie-etykieta-tryb"');
    // Pytania są zalecane, nie wymagane (polecenie Danaco Official 27.10.2026): bez aria-required i bez „*”.
    expect(grupa[0]).not.toContain("aria-required");
    const opcje = elementy(html, "radio");
    expect(opcje.map((o) => /aria-checked="(true|false)"/.exec(o)?.[1])).toEqual(["false", "true", "false"]);
    expect(html).not.toContain("aria-pressed");
  });

  it("pytania dotąd wymagane mają dopisek „(zalecane)”, opcjonalne „(opcjonalne)”, nigdzie „*”", () => {
    const html = render({});
    expect(html.match(/\(zalecane\)/g)).toHaveLength(2);
    expect(html.match(/\(opcjonalne\)/g)).toHaveLength(1);
    expect(html).not.toMatch(/>\s*\*\s*</);
    expect(html).toContain("Żadne pytanie nie jest obowiązkowe");
  });

  it("w grupie radio tylko zaznaczona opcja jest w kolejności Tab (roving tabindex)", () => {
    const opcje = elementy(render({ tryb: "Sądowy" }), "radio");
    expect(opcje.map((o) => /tabindex="(-?\d)"/i.exec(o)?.[1])).toEqual(["-1", "0", "-1"]);
  });

  it("bez odpowiedzi do grupy radio wchodzi się Tabem na pierwszą opcję", () => {
    const opcje = elementy(render({}), "radio");
    expect(opcje.map((o) => /tabindex="(-?\d)"/i.exec(o)?.[1])).toEqual(["0", "-1", "-1"]);
  });

  it("pytanie wielokrotnego wyboru ma opcje role=checkbox z aria-checked zgodnym z odpowiedzią", () => {
    const html = render({ dowody: "Umowa|||Świadkowie" });
    const opcje = elementy(html, "checkbox");
    expect(opcje.map((o) => /aria-checked="(true|false)"/.exec(o)?.[1])).toEqual(["true", "false", "true"]);
    expect(elementy(html, "group")[0]).toContain('aria-labelledby="pytanie-etykieta-dowody"');
  });

  it("brak wymaganej odpowiedzi oznacza grupę aria-invalid i wiąże komunikat przez aria-describedby", () => {
    const html = render({}, ["tryb"]);
    const grupa = elementy(html, "radiogroup")[0];
    expect(grupa).toContain('aria-invalid="true"');
    expect(grupa).toContain('aria-describedby="pytanie-podpowiedz-tryb pytanie-blad-tryb"');
    expect(html).toContain('id="pytanie-blad-tryb"');
  });
});

describe("indeksPoKlawiszu — klawiatura w grupie radio", () => {
  it("strzałki przechodzą do sąsiedniej opcji z zawijaniem", () => {
    expect(indeksPoKlawiszu("ArrowDown", 0, 3)).toBe(1);
    expect(indeksPoKlawiszu("ArrowRight", 2, 3)).toBe(0);
    expect(indeksPoKlawiszu("ArrowUp", 0, 3)).toBe(2);
    expect(indeksPoKlawiszu("ArrowLeft", 1, 3)).toBe(0);
  });

  it("Home i End przechodzą na pierwszą i ostatnią opcję", () => {
    expect(indeksPoKlawiszu("Home", 2, 3)).toBe(0);
    expect(indeksPoKlawiszu("End", 0, 3)).toBe(2);
  });

  it("inne klawisze (Tab, Spacja, Enter) zostają przy domyślnej obsłudze przycisku", () => {
    expect(indeksPoKlawiszu("Tab", 0, 3)).toBeNull();
    expect(indeksPoKlawiszu(" ", 0, 3)).toBeNull();
    expect(indeksPoKlawiszu("Enter", 0, 3)).toBeNull();
  });
});

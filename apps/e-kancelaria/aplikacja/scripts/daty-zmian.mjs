#!/usr/bin/env node
// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Prawdziwe daty zmian treści dla mapy witryny i widoku „Ostatnia aktualizacja” (P-14).
// Uruchamiany przed budową (npm run prebuild). Data = ostatni commit pliku, który niesie treść
// danej grupy stron; poza gitem (np. wydanie bez historii) zostaje plik z poprzedniej budowy.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const APP = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const WYJSCIE = path.join(APP, "src/data/daty-zmian.json");

const git = (...a) => {
  try {
    return execFileSync("git", a, { cwd: APP, encoding: "utf8" }).trim();
  } catch {
    return "";
  }
};
// Commit scalenia repozytoriów (git subtree add) dotyka każdego pliku — pomijamy commity scalające,
// a dla plików niezmienionych od scalenia bierzemy historię sprzed niego (tag źródła, ścieżki od korzenia).
const TAG_ZRODLA = git("tag", "-l", "zrodlo/aplikacja-*").split("\n")[0];
const niezatwierdzone = new Set();

function dataCommitu(...pliki) {
  const istniejace = pliki.filter((p) => existsSync(path.join(APP, p)));
  if (!istniejace.length) return null;
  // Budowa z drzewa roboczego nie podbija dat: niezatwierdzona zmiana nie jest jeszcze treścią wydania
  // (SEO-GOOGLE-7 — tak lastmod całej mapy dostał datę budowy). Liczy się ostatni commit.
  if (git("status", "--porcelain", "--", ...istniejace)) niezatwierdzone.add(istniejace.join(", "));
  // Przeniesienie katalogów (P11.7, git mv do apps/e-kancelaria) nie jest zmianą treści: historia każdego pliku przez
  // --follow, bez commitów samej zmiany nazwy (status R pomija --diff-filter=AM).
  const po = istniejace
    .map((p) => git("log", "-1", "--no-merges", "--follow", "--diff-filter=AM", "--format=%cs", "--", p))
    .filter(Boolean).sort().pop() || "";
  const przed = TAG_ZRODLA ? git("log", "-1", "--format=%cs", TAG_ZRODLA, "--", ...istniejace.map((p) => `:(top)${p}`)) : "";
  return [po, przed].filter(Boolean).sort().pop() || null;
}

const plikiKatalogu = (kat) =>
  existsSync(path.join(APP, kat)) ? readdirSync(path.join(APP, kat)).map((f) => path.join(kat, f)) : [];

const daty = {
  // Strony statyczne i poradniki: plik strony.
  strony: {},
  // Strefa przepisów: dane źródłowe kodeksu + szablon strony artykułu.
  przepisy: {},
  // Strony miasto×temat: plik treści tematu + szablon.
  miastaTematy: {},
  wygenerowano: new Date().toISOString().slice(0, 10),
};

// Treść strony artykułu: szablon, lista jawna, opisy z doboru ręcznego i oczyszczanie brzmienia.
const trescArtykulu = [
  "src/app/przepisy/[akt]/[artykul]/page.tsx",
  "src/data/przepisy.ts",
  "src/data/przepisy-tematu.ts",
  "src/data/przepisy-porad.ts",
  "src/data/przepisy-kontekst.ts",
  "src/lib/tekst-przepisu.ts",
  "src/lib/przepisy-tresc.ts",
  "src/lib/przepisy-akt.ts",
  "src/components/przepisy/SekcjeArtykulu.tsx",
  "src/data/przepisy-praktyka/akty.ts",
];
for (const f of plikiKatalogu("src/data/przepisy-zrodla")) {
  const slug = path.basename(f, ".ts");
  if (slug === "typ" || slug === "index") continue;
  // Orzecznictwo z bazy (przepisy-zrodla) i komentarz praktyczny (przepisy-praktyka) tego kodeksu.
  daty.przepisy[slug] = dataCommitu(f, `src/data/przepisy-praktyka/${slug}.ts`, ...trescArtykulu);
}

const szablonMiasta = "src/app/[topic]/[miasto]/page.tsx";
// Sekcja „Gdzie złożyć…”: migawka sądów i reguły tematów są wspólne dla wszystkich tematów.
const sadyMiast = ["src/data/tresci-miejskie/sady-lokalne.json", "src/lib/sady-tematu.ts"];
for (const f of plikiKatalogu("src/data/tresci-miejskie")) {
  if (!f.endsWith(".ts")) continue;
  const temat = path.basename(f, ".ts");
  if (temat === "typ" || temat === "index") continue;
  daty.miastaTematy[temat] = dataCommitu(f, szablonMiasta, ...sadyMiast);
}

for (const kat of readdirSync(path.join(APP, "src/app"), { withFileTypes: true })) {
  if (!kat.isDirectory() || kat.name.startsWith("[") || kat.name.startsWith("(") || kat.name === "api") continue;
  const strona = path.join("src/app", kat.name, "page.tsx");
  if (existsSync(path.join(APP, strona))) daty.strony[`/${kat.name}`] = dataCommitu(strona);
  for (const pod of plikiKatalogu(path.join("src/app", kat.name))) {
    const p = path.join(pod, "page.tsx");
    if (!pod.includes("[") && existsSync(path.join(APP, p))) daty.strony[`/${kat.name}/${path.basename(pod)}`] = dataCommitu(p);
  }
}
daty.strony["/"] = dataCommitu("src/app/page.tsx");

// Strony prawne: treść jest w pliku markdown, nie w page.tsx.
const mapaPrawna = readFileSync(path.join(APP, "src/data/legal/url-mapping.ts"), "utf8");
for (const [, url, klucz] of mapaPrawna.matchAll(/url:\s*"([^"]+)",\s*panelKey:\s*"([^"]+)"/g)) {
  daty.strony[`/${url}`] = dataCommitu(`src/app/${url}/page.tsx`, `src/data/legal/md/${klucz}.md`, "src/components/legal/LegalDocPage.tsx");
}
// Strony miast: szablon + dane miast.
daty.strony["/miasta/[miasto]"] = dataCommitu("src/app/miasta/[miasto]/page.tsx", "src/data/cities.ts", "src/data/cityProfiles.ts");
// Strony tematów /pomoc/<temat>: szablon + teksty stron.
daty.strony["/pomoc/[temat]"] = dataCommitu("src/app/pomoc/[temat]/page.tsx", "src/data/landing-pomoc.ts");
// Strony wzorów pism /wzory/<pismo>: szablon + rejestr treści i źródeł (architektura 12.10.2026).
daty.strony["/wzory/[pismo]"] = dataCommitu("src/app/wzory/[pismo]/page.tsx", ...plikiKatalogu("src/data/tresci").filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts")));
// Strony precedensów: data zmiany strony, a nie data orzeczenia (orzeczenia z 2024 r. wyglądały na porzucone).
daty.strony["/precedensy/[slug]"] = dataCommitu("src/app/precedensy/[slug]/page.tsx", "src/data/precedensy.ts");
if (niezatwierdzone.size) console.warn(`daty-zmian: niezatwierdzone zmiany (liczy się ostatni commit): ${[...niezatwierdzone].join("; ")}`);

const brak = Object.values(daty.strony).every((d) => d === null);
if (brak && existsSync(WYJSCIE)) {
  console.log("daty-zmian: brak historii git — zostaje poprzedni plik");
} else {
  writeFileSync(WYJSCIE, JSON.stringify(daty, null, 1) + "\n");
  console.log(`daty-zmian: ${Object.keys(daty.strony).length} stron, ${Object.keys(daty.przepisy).length} kodeksów, ${Object.keys(daty.miastaTematy).length} tematów`);
}

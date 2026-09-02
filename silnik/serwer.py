#!/usr/bin/env python3
"""Silnik analizy e-kancelaria.app — Claude Code CLI (konto support@danaco-core.pl).

Nasluch wylacznie na adresie tunelu WireGuard. Kontrakt wyniku zgodny z
analiza API (findings/action/layers/rulings/pismo/_meta).
"""

import json
import hmac
import os
import subprocess
import threading
import time
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

KATALOG = os.path.dirname(os.path.abspath(__file__))

ADRES = os.environ.get("SILNIK_ADRES", "10.66.0.1")
PORT = int(os.environ.get("SILNIK_PORT", "8792"))
SEKRET = os.environ.get("SILNIK_SEKRET", "")
PROFIL = os.environ.get("SILNIK_PROFIL", "/home/ubuntu/.claude")
KATALOG_PRACY = os.environ.get("SILNIK_KATALOG_PRACY", "/opt/danaco/ekancelaria-silnik/praca")
KATALOG_WYNIKOW = os.environ.get("SILNIK_KATALOG_WYNIKOW", "/srv/danaco/ekancelaria-cli/wyniki")
LIMIT_ROWNOLEGLYCH = int(os.environ.get("SILNIK_ROWNOLEGLE", "2"))
LIMIT_CZASU_S = int(os.environ.get("SILNIK_LIMIT_CZASU", "600"))
MCP_KONFIGURACJA = os.environ.get("SILNIK_MCP", "")

# Decyzja Operatora 02.09.2026: cala e-kancelaria liczy na claude-opus-5
# z wysilkiem "medium". Model zapasowy sluzy wylacznie na wypadek
# niedostepnosci opusa — nie jest wyborem jakosciowym.
MODEL_PLANU = {
    "demo": "claude-opus-5",
    "basic": "claude-opus-5",
    "standard": "claude-opus-5",
    "enterprise": "claude-opus-5",
    "pro": "claude-opus-5",
    "pakiet-sprawy": "claude-opus-5",
}
NARZEDZIA_LEX = [
    "mcp__lex-baza-prawa__lex_szukaj",
    "mcp__lex-baza-prawa__lex_pakiet",
    "mcp__lex-baza-prawa__lex_artykul",
    "mcp__lex-baza-prawa__lex_orzecznictwo",
    "mcp__lex-baza-prawa__lex_komentarz",
    "mcp__lex-baza-prawa__lex_wiernosc_cytatu",
]

MODEL_ZAPASOWY = "claude-sonnet-5"
WYSILEK = os.environ.get("SILNIK_WYSILEK", "medium")

KATEGORIE = {
    "pismo-sad": "pismo z sadu",
    "umowa-podpis": "umowa do podpisu",
    "sprawa-umowa": "sprawa z umowa",
    "rozwod": "sprawa rozwodowa",
    "windykacja": "windykacja",
    "wyrok-odwolanie": "odwolanie od wyroku",
    "podejrzany": "sprawa karna",
    "praca": "prawo pracy",
    "firma": "sprawa firmowa",
    "spadek": "sprawa spadkowa",
    "konsument": "sprawa konsumencka",
    "inne": "sprawa prawna",
}

SCHEMAT = {
    "type": "object",
    "properties": {
        "findings": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "number": {"type": "string"},
                    "legalBasis": {"type": "string"},
                    "description": {"type": "string"},
                    "ruling": {"type": ["string", "null"]},
                },
                "required": ["number", "legalBasis", "description"],
            },
        },
        "action": {
            "type": "object",
            "properties": {
                "title": {"type": "string"},
                "description": {"type": "string"},
                "deadline": {"type": ["string", "null"]},
            },
            "required": ["title", "description"],
        },
        "layers": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "name": {"type": "string"},
                    "items": {"type": "array", "items": {"type": "string"}},
                },
                "required": ["name", "items"],
            },
        },
        "rulings": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "signature": {"type": "string"},
                    "court": {"type": "string"},
                    "date": {"type": "string"},
                    "relevance": {"type": "string"},
                },
                "required": ["signature", "relevance"],
            },
        },
        "pismo": {"type": ["object", "null"]},
    },
    "required": ["findings", "action", "layers", "rulings"],
}

_bramka = threading.Semaphore(LIMIT_ROWNOLEGLYCH)
_licznik = {"w_toku": 0, "wykonane": 0, "bledy": 0, "limit_konta": 0}
_zamek = threading.Lock()


def wczytaj_prompt(z_pismem: bool) -> str:
    nazwa = "prompt-systemowy-pismo.md" if z_pismem else "prompt-systemowy.md"
    with open(os.path.join(KATALOG, nazwa), encoding="utf-8") as f:
        return f.read()


def zbuduj_polecenie(dane: dict) -> str:
    kategoria = KATEGORIE.get(dane.get("kategoria", ""), dane.get("kategoria", "sprawa prawna"))
    podtyp = dane.get("podtyp") or "brak"
    plan = dane.get("plan") or "basic"
    dodatki = ", ".join(dane.get("dodatki") or []) or "brak"
    odpowiedzi = dane.get("odpowiedzi") or {}
    opis = "\n".join(f"- {k}: {v}" for k, v in odpowiedzi.items())
    kontekst = dane.get("kontekst_prawny") or ""
    czesci = [
        f"KATEGORIA SPRAWY: {kategoria}",
        f"PODTYP: {podtyp}",
        f"PAKIET: {plan}",
        f"DODATKI: {dodatki}",
        "",
        "DANE OD KLIENTA:",
        opis or "- brak danych szczegolowych",
    ]
    if kontekst:
        czesci += ["", "KONTEKST PRAWNY (zrodla LEX — cytuj wylacznie stad):", kontekst]
    czesci += ["", "Przeanalizuj sprawe i zwroc JSON zgodny ze schematem. Minimum 3 ustalenia w findings."]
    return "\n".join(czesci)


def uruchom_cli(dane: dict) -> dict:
    plan = dane.get("plan") or "basic"
    dodatki = dane.get("dodatki") or []
    z_pismem = plan in ("pro", "pakiet-sprawy") or "lex-boost-plus" in dodatki
    model = MODEL_PLANU.get(plan, MODEL_ZAPASOWY)

    polecenie = [
        "claude", "-p", zbuduj_polecenie(dane),
        "--model", model,
        "--effort", WYSILEK,
        "--fallback-model", MODEL_ZAPASOWY,
        "--system-prompt", wczytaj_prompt(z_pismem),
        "--output-format", "json",
        "--json-schema", json.dumps(SCHEMAT, ensure_ascii=False),
        "--no-session-persistence",
    ]
    # Biala lista narzedzi. Sprawdzone 02.09.2026: "--tools \"\"" NIE blokuje
    # narzedzi wbudowanych, blokuje je dopiero jawna lista dozwolonych.
    if MCP_KONFIGURACJA:
        polecenie += ["--mcp-config", MCP_KONFIGURACJA, "--strict-mcp-config"]
        polecenie += ["--allowed-tools"] + NARZEDZIA_LEX
    else:
        polecenie += ["--tools", "", "--disallowed-tools",
                      "Bash", "Write", "Edit", "Read", "Glob", "Grep", "WebFetch", "WebSearch"]

    srodowisko = dict(os.environ)
    srodowisko["CLAUDE_CONFIG_DIR"] = PROFIL
    plik_tokenu = os.path.join(PROFIL, "oauth-token")
    if os.path.isfile(plik_tokenu):
        with open(plik_tokenu, encoding="utf-8") as f:
            srodowisko["CLAUDE_CODE_OAUTH_TOKEN"] = f.read().strip()

    start = time.time()
    proces = subprocess.run(
        polecenie, cwd=KATALOG_PRACY, env=srodowisko,
        capture_output=True, text=True, timeout=LIMIT_CZASU_S,
    )
    czas_ms = int((time.time() - start) * 1000)
    surowe = (proces.stdout or "") + (proces.stderr or "")

    if "session limit" in surowe.lower() or "usage limit" in surowe.lower():
        return {"ok": False, "kod": "limit_konta", "opis": surowe.strip()[:300], "czas_ms": czas_ms}
    if "could not be refreshed" in surowe.lower() or "Failed to authenticate" in surowe:
        return {"ok": False, "kod": "brak_autoryzacji", "opis": surowe.strip()[:300], "czas_ms": czas_ms}
    if proces.returncode != 0:
        return {"ok": False, "kod": "blad_cli", "opis": surowe.strip()[:500], "czas_ms": czas_ms}

    try:
        koperta = json.loads(proces.stdout)
    except json.JSONDecodeError:
        return {"ok": False, "kod": "zla_koperta", "opis": proces.stdout[:500], "czas_ms": czas_ms}

    tresc = koperta.get("result") or ""
    wynik = wytnij_json(tresc)
    if wynik is None:
        return {"ok": False, "kod": "brak_json", "opis": tresc[:500], "czas_ms": czas_ms}

    wynik["_meta"] = {
        "silnik": "code-cli",
        "konto": os.path.basename(PROFIL),
        "model": model,
        "modele_uzyte": sorted((koperta.get("modelUsage") or {}).keys()),
        "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "hasRag": bool(dane.get("kontekst_prawny")),
        "sesja": koperta.get("session_id"),
    }
    return {"ok": True, "wynik": wynik, "czas_ms": czas_ms, "model": model}


def wytnij_json(tresc: str):
    tresc = (tresc or "").strip()
    if not tresc:
        return None
    for kandydat in (tresc, _miedzy_plotkami(tresc), _pierwszy_obiekt(tresc)):
        if not kandydat:
            continue
        try:
            dane = json.loads(kandydat)
        except json.JSONDecodeError:
            continue
        if isinstance(dane, dict) and any(k in dane for k in ("findings", "action", "layers", "rulings", "pismo")):
            return dane
    return None


def _miedzy_plotkami(tresc: str):
    if "```" not in tresc:
        return None
    czesci = tresc.split("```")
    if len(czesci) < 2:
        return None
    blok = czesci[1]
    if blok.startswith("json"):
        blok = blok[4:]
    return blok.strip()


def _pierwszy_obiekt(tresc: str):
    poczatek = tresc.find("{")
    koniec = tresc.rfind("}")
    if poczatek == -1 or koniec <= poczatek:
        return None
    return tresc[poczatek:koniec + 1]


def zapisz_wynik(sprawa_id: str, ladunek: dict) -> None:
    try:
        os.makedirs(KATALOG_WYNIKOW, exist_ok=True)
        nazwa = f"{time.strftime('%Y%m%d-%H%M%S')}-{sprawa_id or uuid.uuid4().hex[:8]}.json"
        with open(os.path.join(KATALOG_WYNIKOW, nazwa), "w", encoding="utf-8") as f:
            json.dump(ladunek, f, ensure_ascii=False, indent=2)
    except OSError:
        pass


class Obsluga(BaseHTTPRequestHandler):
    server_version = "DanacoEkancelariaSilnik/1.0"

    def log_message(self, format, *args):
        print("silnik %s - %s" % (self.address_string(), format % args), flush=True)

    def _odpowiedz(self, kod: int, ladunek: dict):
        tresc = json.dumps(ladunek, ensure_ascii=False).encode("utf-8")
        self.send_response(kod)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(tresc)))
        self.end_headers()
        self.wfile.write(tresc)

    def _upowazniony(self) -> bool:
        podany = self.headers.get("X-Silnik-Sekret", "")
        return bool(SEKRET) and hmac.compare_digest(podany, SEKRET)

    def do_GET(self):
        if self.path != "/stan":
            self._odpowiedz(404, {"ok": False, "kod": "nieznana_sciezka"})
            return
        with _zamek:
            stan = dict(_licznik)
        self._odpowiedz(200, {
            "ok": True, "usluga": "ekancelaria-silnik-cli", "profil": PROFIL,
            "limit_rownoleglych": LIMIT_ROWNOLEGLYCH, "licznik": stan,
        })

    def do_POST(self):
        if self.path != "/analiza":
            self._odpowiedz(404, {"ok": False, "kod": "nieznana_sciezka"})
            return
        if not self._upowazniony():
            self._odpowiedz(401, {"ok": False, "kod": "brak_upowaznienia"})
            return
        dlugosc = int(self.headers.get("Content-Length") or 0)
        if dlugosc <= 0 or dlugosc > 2_000_000:
            self._odpowiedz(413, {"ok": False, "kod": "zly_rozmiar"})
            return
        try:
            dane = json.loads(self.rfile.read(dlugosc))
        except json.JSONDecodeError:
            self._odpowiedz(400, {"ok": False, "kod": "zly_json"})
            return
        if not dane.get("kategoria"):
            self._odpowiedz(400, {"ok": False, "kod": "brak_kategorii"})
            return

        sprawa_id = str(dane.get("sprawa_id") or uuid.uuid4())
        with _zamek:
            _licznik["w_toku"] += 1
        with _bramka:
            try:
                wynik = uruchom_cli(dane)
            except subprocess.TimeoutExpired:
                wynik = {"ok": False, "kod": "przekroczony_czas", "czas_ms": LIMIT_CZASU_S * 1000}
            except Exception as blad:  # noqa: BLE001 — kazdy blad ma wrocic kontraktem
                wynik = {"ok": False, "kod": "blad_silnika", "opis": str(blad)[:300]}
        with _zamek:
            _licznik["w_toku"] -= 1
            if wynik.get("ok"):
                _licznik["wykonane"] += 1
            elif wynik.get("kod") == "limit_konta":
                _licznik["limit_konta"] += 1
            else:
                _licznik["bledy"] += 1

        wynik["sprawa_id"] = sprawa_id
        zapisz_wynik(sprawa_id, {"zadanie": dane, "odpowiedz": wynik})
        kod = 200 if wynik.get("ok") else (429 if wynik.get("kod") == "limit_konta" else 502)
        self._odpowiedz(kod, wynik)


def main():
    if not SEKRET:
        raise SystemExit("Brak SILNIK_SEKRET — usluga nie startuje.")
    os.makedirs(KATALOG_PRACY, exist_ok=True)
    serwer = ThreadingHTTPServer((ADRES, PORT), Obsluga)
    print(f"silnik e-kancelaria: nasluch {ADRES}:{PORT}, profil {PROFIL}", flush=True)
    serwer.serve_forever()


if __name__ == "__main__":
    main()

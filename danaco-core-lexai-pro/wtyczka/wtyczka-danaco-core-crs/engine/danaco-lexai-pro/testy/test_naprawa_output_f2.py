"""
test_naprawa_output_f2.py — DRUGA FALA, klaster OUTPUT (droga REDAKCJA→PISMO).

Domyka ustalenia warstwy językowo-stylistycznej na drodze szablon→treść, których
fala 1 nie ruszyła w plikach draft.py / generator_pism.py:

  W-jezyk-2 (krytyczne): styl PROWADZI redakcję z konsekwencją — bramka draftu
      konsumuje realny katalog DanacoStyl (severity=BLOK: hedging POSTAWY +
      przerzucanie weryfikacji), nie tylko 13 literałów lokalnych. Styl przestaje
      być bezzębnym audytem końcowym, staje się bramką nakładaną na redakcję.

  W-jezyk-7 (średnie): szablon (A–G) to nie tylko pure substitution — na drodze
      szablon→treść mierzymy GĘSTOŚĆ sekcji F (czy rozdziały domykają most
      argumentacyjny przez realny walidator), z uczciwym pomiarem (krótki rozdział
      = POMINIĘTY, nie FAIL; brak modułu stylu = dostepne:False, bez blokady).

Re-baza: NIE dubluje fali 1. bramka4_narracyjnosc (most norma→skutek lokalnie)
i strukturalny transfer kotwicy pozostają — tu egzekwujemy DODATKOWĄ, bogatszą
warstwę stylu (katalog + pełny most teza→norma→autorytet→subsumpcja→skutek).
"""
from danaco_draft import draft as D
from danaco_draft import generator_pism as G


# ── W-jezyk-2: katalog DanacoStyl prowadzi redakcję (BLOK), nie tylko 13 literałów ──

def test_hedging_katalog_lapie_postawe_spoza_listy_lokalnej():
    # 'można przyjąć' / 'nie można wykluczyć' to POSTAWA niepewności wyrażona
    # inaczej niż 13 literałów SLOWA_HEDGINGU — wcześniej przechodziła niewykryta.
    znal = D.wykryj_hedging("Można przyjąć, że roszczenie powoda jest zasadne.")
    assert any("przyj" in z for z in znal), znal


def test_hedging_katalog_lapie_przerzucanie_weryfikacji():
    znal = D.wykryj_hedging("Podstawę należy zweryfikować w LEX przed powołaniem.")
    assert any("zweryfikowa" in z and "lex" in z.lower() for z in znal), znal


def test_hedging_lokalne_literaly_nadal_dzialaja():
    znal = D.wykryj_hedging("To prawdopodobnie słuszne stanowisko, być może trafne.")
    assert "prawdopodobnie" in znal
    assert "być może" in znal


def test_hedging_brak_falszywych_alarmow_na_czystym_tekscie():
    znal = D.wykryj_hedging(
        "Sąd naruszył art. 233 § 1 KPC, co uzasadnia zasądzenie kwoty na rzecz powoda."
    )
    assert znal == []


def test_bramka4_blokuje_hedging_katalogowy_w_drafcie():
    # uzasadnienie >=100 zn., domknięty most (norma+skutek lokalnie OK),
    # ale POSTAWA hedgingu z katalogu -> bramka 4 nie przechodzi.
    tekst = (
        "Można przyjąć, że sąd naruszył art. 233 § 1 KPC dokonując dowolnej oceny, "
        "co uzasadnia, aby zasądzić dochodzoną kwotę na rzecz powoda w całości."
    )
    draft = {"uzasadnienie": [{"tytul": "X", "tresc": tekst}]}
    r = D.bramka4_narracyjnosc(draft)
    assert r["ok"] is False
    assert any("przyj" in h for h in r["hedging_znaleziony"]), r["hedging_znaleziony"]


def test_hedging_lagodna_degradacja_bez_katalogu(monkeypatch):
    # Gdy warstwa katalogu stylu zawiedzie, wykryj_hedging musi i tak zwrócić
    # literały lokalne (draft nie pada na braku opcjonalnego modułu stylu).
    monkeypatch.setattr(D, "_hedging_z_katalogu_stylu", lambda t: [])
    znal = D.wykryj_hedging("To prawdopodobnie słuszne, chyba.")
    assert "prawdopodobnie" in znal
    assert "chyba" in znal


# ── W-jezyk-7: bramka gęstości sekcji F (most argumentacyjny), nie pure substitution ──

def test_diagnoza_wykrywa_plaskie_uzasadnienie():
    plaski = [{
        "tytul": "Wstęp",
        "tresc": ("Strona pozwana zachowała się nagannie wobec powoda i wyrządziła mu "
                  "dotkliwą szkodę w wielu aspektach jego działalności gospodarczej "
                  "oraz prywatnej, co jest dla niego krzywdzące."),
    }]
    d = G.diagnoza_gestosci_uzasadnienia(plaski)
    assert d["dostepne"] is True
    assert d["ocenialne"] == 1
    assert d["domkniete"] == 0
    assert d["plaskie"] is True
    assert d["braki_per_rozdzial"], "płaski rozdział musi raportować brakujące ogniwa"


def test_diagnoza_domkniety_most_nie_plaski():
    dobry = [{
        "tytul": "Subsumpcja",
        "tresc": ("Sąd naruszył art. 233 § 1 KPC dokonując dowolnej oceny dowodu, co "
                  "potwierdza wyrok SN I CSK 234/22; odnosząc powyższe na grunt "
                  "niniejszej sprawy, należy zasądzić dochodzoną kwotę na rzecz powoda."),
    }]
    d = G.diagnoza_gestosci_uzasadnienia(dobry)
    assert d["domkniete"] == 1
    assert d["plaskie"] is False


def test_diagnoza_krotki_rozdzial_pomijany_nie_fail():
    # Uczciwość pomiaru: <100 zn. nie jest oceniany (POMINIĘTY), nie FAIL ani PASS.
    krotki = [{"tytul": "X", "tresc": "Krótko."}]
    d = G.diagnoza_gestosci_uzasadnienia(krotki)
    assert d["ocenialne"] == 0
    assert d["plaskie"] is False


def test_diagnoza_w_zwrocie_generuj_pismo(tmp_path):
    # most_diagnoza jest wystawiona w wyniku generuj_pismo (additive — nie zmienia 'ok').
    import pytest
    pytest.importorskip("docx")
    vault = {
        "naglowek_sprawy": {"rezim": "cywilny", "sygnatura": "I C 1/26",
                            "sad_organ": {"nazwa": "Sąd Okręgowy w Warszawie",
                                          "wydzial": "I Wydział Cywilny"}},
        "draft_pisma": {
            "profil_pisma": "pozew",
            "komparycja": {"strony": "Jan Kowalski przeciwko ACME"},
            "petitum": [{"tresc": "zasądzić 10 000 zł"}],
            "uzasadnienie": [{
                "tytul": "Subsumpcja",
                "tresc": ("Sąd naruszył art. 233 § 1 KPC dokonując dowolnej oceny, co "
                          "potwierdza wyrok SN I CSK 234/22; odnosząc powyższe na grunt "
                          "niniejszej sprawy, należy zasądzić dochodzoną kwotę."),
            }],
        },
    }
    out = str(tmp_path / "pismo.docx")
    wynik = G.generuj_pismo(vault.get("brief_pisma") or {}, vault, out_path=out)
    assert "most_diagnoza" in wynik
    assert wynik["most_diagnoza"]["dostepne"] is True
    assert wynik["most_diagnoza"]["domkniete"] >= 1

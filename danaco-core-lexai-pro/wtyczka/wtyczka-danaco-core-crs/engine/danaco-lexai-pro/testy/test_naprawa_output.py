"""
test_naprawa_output.py — klaster OUTPUT (droga ANALIZA→PISMO).

Egzekwuje NOWE zachowanie napraw wierności prawniczej:
  W-degradacja-output-1: policzona głębia (kotwica subsumpcji z material_do_pisma)
      jest STRUKTURALNIE przenoszona do uzasadnienia pisma, nie tylko jako proza.
  W-degradacja-output-2: bramka 4 wykrywa 'przeskok przez subsumpcję' (norma bez
      domknięcia skutkiem / żądanie bez normy), nie tylko próg długości.
  W-degradacja-output-3 / W-lex-6: sygnatura 'w formacie', ale bez śladu w LEX_TRACE
      (cytat zmyślony) jest BLOKOWANA przez walidator bibliografii.
  W-degradacja-output-6/7: pusta sekcja tabelaryczna daje pusty_komunikat,
      nie atrapowy wiersz '— — —'.
"""
import pytest

from danaco_draft import draft as D
from danaco_draft import generator_pism as G


# ── W-degradacja-output-1: strukturalny transfer kotwicy subsumpcji ──

def _material_z_kotwica():
    return {
        "kotwice_subsumpcji": [
            {
                "przedmiot": "Naruszenie art. 233 KPC",
                "norma_prawna": "art. 233 § 1 KPC",
                "prog_uznania": "swobodna, a nie dowolna ocena dowodów",
                "fakty": "sąd pominął dowód z dokumentu D-12 mimo jego doniosłości",
                "zrodla_dokumenty": ["D-12"],
                "skutek": "zasądzić na rzecz powoda dochodzoną kwotę",
            }
        ]
    }


def test_kotwica_renderuje_caly_most():
    rozdz = G.kotwice_jako_rozdzialy(_material_z_kotwica())
    assert len(rozdz) == 1
    tresc = rozdz[0]["tresc"]
    # most NIESIE wszystkie ogniwa: norma → próg → fakt → dowód → skutek
    assert "art. 233 § 1 KPC" in tresc
    assert "swobodna" in tresc
    assert "D-12" in tresc
    assert "zasądzić" in tresc
    assert rozdz[0]["_zrodlo"] == "subsumpcja"


def test_scal_dokłada_glebie_gdy_proza_jej_nie_niesie():
    proza = [{"tytul": "Wstęp", "tresc": "Strona pozwana nie spełniła świadczenia."}]
    out = G.scal_uzasadnienie_z_glebia(proza, _material_z_kotwica())
    # proza zachowana + rozdział subsumpcyjny dołożony
    assert len(out) == 2
    assert out[0]["tytul"] == "Wstęp"
    assert out[1]["_zrodlo"] == "subsumpcja"
    assert "art. 233 § 1 KPC" in out[1]["tresc"]


def test_scal_idempotentne_gdy_juz_niesie_subsumpcje():
    juz = [{"tytul": "Subsumpcja klasyczna", "tresc": "art. 233 KPC ..."}]
    out = G.scal_uzasadnienie_z_glebia(juz, _material_z_kotwica())
    # nie dubluje — uzasadnienie już deklaruje subsumpcję
    assert len(out) == 1


def test_scal_bez_materialu_nie_zmienia():
    proza = [{"tytul": "Wstęp", "tresc": "x"}]
    assert G.scal_uzasadnienie_z_glebia(proza, {}) == proza


# ── W-degradacja-output-2: most subsumpcyjny w bramce 4 ──

def test_bramka4_blokuje_przeskok_brak_normy():
    # sekcje >=100 znaków, bez hedgingu, ale BEZ powołania normy — przeskok
    tekst = ("Powód poniósł szkodę i domaga się jej naprawienia. " * 4)
    draft = {"uzasadnienie": [{"tytul": "X", "tresc": tekst}]}
    r = D.bramka4_narracyjnosc(draft)
    assert r["ok"] is False
    assert r["przeskok_subsumpcji"] is True
    assert r["subsumpcja"]["ma_norme"] is False


def test_bramka4_blokuje_przeskok_norma_bez_skutku():
    # cytuje przepis, ale nie wiąże go z żadnym żądaniem/konsekwencją
    tekst = ("Przepis ten figuruje w kodeksie. " * 4) + "Tekst ogólny bez wniosku."
    # brak art. + brak performatywu -> niedomknięty
    draft = {"uzasadnienie": [{"tytul": "X", "tresc": tekst}]}
    r = D.bramka4_narracyjnosc(draft)
    assert r["przeskok_subsumpcji"] is True


def test_bramka4_przechodzi_gdy_most_domkniety():
    tekst = ("Sąd naruszył art. 233 § 1 KPC dokonując dowolnej oceny, co "
             "uzasadnia, aby zasądzić dochodzoną kwotę na rzecz powoda. " * 2)
    draft = {"uzasadnienie": [{"tytul": "X", "tresc": tekst}]}
    r = D.bramka4_narracyjnosc(draft)
    assert r["subsumpcja"]["domkniety"] is True
    assert r["przeskok_subsumpcji"] is False


# ── W-degradacja-output-3 / W-lex-6: prowenancja cytatu vs LEX_TRACE ──

def test_cytat_bez_prowenancji_blokowany():
    # sygnatura 'w formacie', ale spoza śladu LEX -> BLOK
    draft = {
        "profil_pisma": "apelacja",
        "uzasadnienie": [
            {"tytul": "Z", "tresc": "Stosownie do art. 233 KPC; por. wyrok SN I CSK 999/99."}
        ],
    }
    vault = {"lex_trace": [{"argument": "art. 233 KPC", "zrodla": ["I CSK 234/22"]}]}
    problemy = D.waliduj_bibliografie_obowiazkowa(draft, vault)
    assert any("BEZ_PROWENANCJI" in p and "I CSK 999/99" in p for p in problemy)


def test_cytat_z_prowenancja_przechodzi():
    draft = {
        "profil_pisma": "apelacja",
        "uzasadnienie": [
            {"tytul": "Z", "tresc": "Stosownie do art. 233 KPC; por. wyrok SN I CSK 234/22."}
        ],
    }
    vault = {"lex_trace": [{"argument": "art. 233 KPC", "zrodla": ["I CSK 234/22"]}]}
    problemy = D.waliduj_bibliografie_obowiazkowa(draft, vault)
    assert not any("BEZ_PROWENANCJI" in p for p in problemy)


def test_prowenancja_pominieta_bez_trace():
    # brak warstwy lex_trace w vault -> nie pozorujemy BLOKU tutaj (Gate 3 osobno)
    draft = {
        "profil_pisma": "apelacja",
        "uzasadnienie": [
            {"tytul": "Z", "tresc": "art. 233 KPC; wyrok SN I CSK 999/99."}
        ],
    }
    problemy = D.waliduj_bibliografie_obowiazkowa(draft, {})
    assert not any("BEZ_PROWENANCJI" in p for p in problemy)


# ── W-degradacja-output-6/7: pusty_komunikat zamiast atrapy '— — —' ──

docx = pytest.importorskip("docx")
from danaco_studio import generatory_artefaktow as GA  # noqa: E402


def _zbierz_teksty(doc):
    out = [p.text for p in doc.paragraphs]
    for t in doc.tables:
        for row in t.rows:
            for c in row.cells:
                out.append(c.text)
    return out


def test_headed_table_pusty_komunikat_nie_atrapa():
    doc = GA._setup_doc("T", "I C 1/26", "2026-06-26")
    GA._headed_table(doc, ["A", "B", "C"], [], [1, 1, 1],
                     pusty_komunikat="Brak danych — uruchom analizę.")
    teksty = _zbierz_teksty(doc)
    assert any("Brak danych" in t for t in teksty)
    # NIE wstawiono wiersza atrapy '—'
    assert not any(t.strip() == "—" for t in teksty)


def test_mapa_pusta_daje_komunikaty_nie_myslniki(monkeypatch):
    # Kanon re-wire 29.06: mapa sprawy czyta vault.akta (7 sekcji). Pusty akta ->
    # kazda sekcja tabelaryczna niesie KOMUNIKAT braku (pusty_komunikat), nie atrapowy
    # wiersz samych myslnikow '— — —'. To egzekwuje niezmiennik W-degradacja-output-6/7.
    ctx = {"meta": {"sygnatura": "I C 1/26", "data_gen": "2026-06-26"}, "akta": {}}
    import tempfile, os
    # wymuszamy zapis do DOCX (niezależnie od dostępności silnika składu PDF),
    # by zinspekować treść tabel bez parsowania PDF
    def _save_docx(doc, sciezka_pdf):
        p = os.path.splitext(sciezka_pdf)[0] + ".docx"
        doc.save(p)
        return p
    monkeypatch.setattr(GA, "_zapisz_pdf", _save_docx)
    out = os.path.join(tempfile.mkdtemp(), "mapa.pdf")
    sciezka = GA.generuj_mape_sprawy(ctx, out)
    doc = docx.Document(sciezka)
    teksty = _zbierz_teksty(doc)
    # puste sekcje tabelaryczne niosą komunikat braku, nie atrapę '—'
    assert any("brak osi czasu" in t for t in teksty)
    assert any("brak mapy faktow" in t for t in teksty)
    assert any("brak dekompozycji" in t for t in teksty)
    # NIE ma atrapowego wiersza zlozonego z samych myslnikow
    assert not any(t.strip() == "—" for t in teksty)

import shutil
import importlib.util
import pytest
import studio
from rejestr import DanacoRejestr

LO = shutil.which("libreoffice") or shutil.which("soffice")
HAS_PDF = importlib.util.find_spec("pdfplumber") is not None

@pytest.mark.skipif(not (LO and HAS_PDF), reason="brak LibreOffice/pdfplumber")
def test_analiza_pdf_ma_naglowki(tmp_path):
    kat = str(tmp_path); syg = "II K 1/26"
    DanacoRejestr(kat, syg).init(metryka={"rezim": "karny"})
    w = studio.analiza_prawna(kat, syg, {
        "streszczenie": "Linia obrony oparta na braku zamiaru.",
        "lex": {"artykuly": [("art. 286 § 1 KK", "oszustwo")], "linie": [], "komentarze": [], "trace": "pakiet KK:286", "rygor": "rygor"},
        "wnioski": "Wniosek o uniewinnienie."})
    import pdfplumber
    with pdfplumber.open(w["pdf"]) as pdf:
        tekst = "\n".join((p.extract_text() or "") for p in pdf.pages)
    assert "analiza prawna" in tekst.lower()
    assert "II K 1/26" in tekst
    assert "Streszczenie" in tekst or "streszcz" in tekst.lower()

@pytest.mark.skipif(not (LO and HAS_PDF), reason="brak LibreOffice/pdfplumber")
def test_analiza_pdf_zawiera_sygnature_w_stopce(tmp_path):
    kat = str(tmp_path); syg = "III CZP 9/26"
    DanacoRejestr(kat, syg).init(metryka={"rezim": "cywilny"})
    w = studio.analiza_prawna(kat, syg, {"streszczenie": "x"})
    import pdfplumber
    with pdfplumber.open(w["pdf"]) as pdf:
        tekst = "\n".join((p.extract_text() or "") for p in pdf.pages)
    assert "III CZP 9/26" in tekst


# ── W-jezyk-7: bramka jakości treści na drodze szablon→treść (most argumentacyjny) ──
# Szablon (układ A–G) gwarantuje ramę, ale nie wymusza jakości merytoryczno-językowej
# wstawianej treści. Mierzymy GĘSTOŚĆ mostu (teza→norma→autorytet→subsumpcja→skutek)
# przez kanoniczny walidator DanacoStyl — z uczciwym pomiarem (krótki/brak = POMINIĘTY,
# nie FAIL; brak modułu stylu = dostepne:False, bez blokady) i RAPORTOWANIEM (nie blokada).

_MOST_DOMKNIETY = (
    "Sąd naruszył art. 233 § 1 KPC dokonując dowolnej oceny dowodu D-12, co potwierdza "
    "wyrok SN I CSK 234/22; odnosząc powyższe do realiów niniejszej sprawy, in concreto "
    "należy zasądzić na rzecz powoda dochodzoną kwotę. ") * 2
_MOST_PLASKI = (
    "Strona pozwana nie spełniła świadczenia w terminie, a powodowi należy się "
    "rekompensata, co jest oczywiste i bezsporne w niniejszej sytuacji procesowej. ") * 2


def test_jakosc_pusta_warstwa_pominieta_nie_fail():
    # brak treści prozatorskiej → ocenialne=0, plaskie=False (POMINIĘTY, nie FAIL)
    d = studio.diagnoza_jakosci_tresci("analiza_prawna", {"analiza": {}})
    assert d["dostepne"] is True
    assert d["ocenialne"] == 0 and d["plaskie"] is False


def test_jakosc_krotki_akapit_pominiety():
    # <100 znaków → POMINIĘTY (nie pozorny FAIL ani PASS)
    d = studio.diagnoza_jakosci_tresci("analiza_prawna", {"analiza": {"streszczenie": "krótko"}})
    assert d["ocenialne"] == 0 and d["plaskie"] is False


def test_jakosc_wykrywa_tresc_plaska():
    d = studio.diagnoza_jakosci_tresci("analiza_prawna", {"analiza": {"streszczenie": _MOST_PLASKI}})
    assert d["dostepne"] is True and d["ocenialne"] >= 1
    assert d["domkniete"] == 0 and d["plaskie"] is True
    braki = {b["pole"]: b["brakujace_elementy"] for b in d["braki_per_pole"]}
    assert "analiza.streszczenie" in braki
    assert "norma" in braki["analiza.streszczenie"]


def test_jakosc_domkniety_most_nie_plaski():
    d = studio.diagnoza_jakosci_tresci(
        "analiza_prawna", {"analiza": {"streszczenie": _MOST_DOMKNIETY}})
    assert d["domkniete"] == 1 and d["plaskie"] is False
    assert d["braki_per_pole"] == []


def test_jakosc_dokument_bez_warstwy_prozatorskiej():
    # mapa/karta to syntezy tabelaryczne — nie nośniki mostu
    d = studio.diagnoza_jakosci_tresci("mapa_sprawy", {"state": {}})
    assert d["dostepne"] is False and d["powod"] == "dokument_bez_warstwy_prozatorskiej"


def test_jakosc_lista_akapitow_sprowadzona_do_tekstu():
    # wnioski jako lista akapitów → sprowadzone do tekstu, oceniane jak proza
    d = studio.diagnoza_jakosci_tresci(
        "analiza_prawna", {"analiza": {"wnioski": [_MOST_DOMKNIETY]}})
    assert d["ocenialne"] == 1 and d["domkniete"] == 1


@pytest.mark.skipif(not LO, reason="brak LibreOffice/Word do złożenia artefaktu")
def test_jakosc_wpieta_w_raport_walidacji(tmp_path):
    # generuj() RAPORTUJE jakość treści do walidacji (nie blokuje produkcji artefaktu).
    kat = str(tmp_path); syg = "II C 7/26"
    DanacoRejestr(kat, syg).init(metryka={"rezim": "cywilny"})
    w = studio.analiza_prawna(kat, syg, {"streszczenie": _MOST_PLASKI})
    jt = w["walidacja"]["jakosc_tresci"]
    assert jt["dostepne"] is True and jt["plaskie"] is True
    # sygnał płaskości trafił do braków miękkich (jawny ślad, nie cisza)
    assert any("W-jezyk-7" in b and "plaska" in b for b in w["walidacja"]["braki_miekkie"])
    # produkcja artefaktu NIE zablokowana (powstał plik wyjściowy)
    from pathlib import Path as _P
    assert _P(w["pdf"]).exists()

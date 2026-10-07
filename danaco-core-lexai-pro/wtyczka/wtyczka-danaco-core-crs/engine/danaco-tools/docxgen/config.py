"""
Danaco Docx MCP — konfiguracja.

UWAGA: moduł standalone „danaco-docx" — NIE jest podpięty do serwera danaco-core.
Aktywne szablony pisma danaco-core: danaco-lexai-pro/danaco_draft/assets/ (generator B3)
oraz danaco-lexai-pro/danaco_studio/szablony_docx/ (artefakty DanacoStudio).
"""
from pathlib import Path
import os

# ═══ ŚCIEŻKI ═══
BASE_DIR = Path(__file__).parent
SZABLONY_DIR = BASE_DIR / "szablony"
TEMPLATE_PISMO = SZABLONY_DIR / "pismo_procesowe.docx"

# Domyślny katalog wyjściowy (Danaco_Cowork_Edition/dane/tmp/docx-generated/)
_DEFAULT_OUT = BASE_DIR.parent / "dane" / "tmp" / "docx-generated"
OUTPUT_DIR = Path(os.environ.get("DANACO_DOCX_OUTPUT", _DEFAULT_OUT))

# ═══ FORMATOWANIE (wg szablonu) ═══
FONT_MAIN = "Cambria"
FONT_SIZE_BODY_PT = 11
FONT_SIZE_HEADING_L1_PT = 14  # A., B., C. itd.
FONT_SIZE_HEADING_L2_PT = 11.5  # TYLKO tytuły rozdziałów uzasadnienia (1., 2., …); treść rozdziału = FONT_SIZE_BODY_PT (11)
FONT_SIZE_TITLE_PT = 16  # TYTUŁ pisma (wyśrodkowany)
LINE_SPACING = 1.15
PARA_SPACING_AFTER_PT = 6
CHAPTER_SPACING_BEFORE_PT = 9
CHAPTER_SPACING_AFTER_PT = 3

# ═══ MCP ═══
MCP_SERVER_NAME = "danaco-docx"
MCP_SERVER_VERSION = "1.0.0"

# ═══ TYPY PISM obsługiwane ═══
# UWAGA (R1): Pole `role` jest tylko fallbackiem dla wywołań które nie przekazują
# pola `role` w `dane` z docx_bridge. Pełna logika ról per reżim znajduje się w
# danaco-lexai-pro/danaco_wspolne/role_stron.py — generator preferuje to co
# dostał w `dane.role` nad to co tu jest. Domyślne wartości tu są zachowawcze
# (cywilne) żeby nie psuć starych integracji.
TYPY_PISM = {
    "pozew": {
        "tytul_domyslny": "POZEW",
        "podtytul": "o zapłatę",
        "role": {"wnoszący": "POWÓD", "przeciwna": "POZWANY"},
        "sad_typ": "sąd cywilny",
    },
    "apelacja": {
        "tytul_domyslny": "APELACJA",
        "podtytul": "od wyroku Sądu [instancja]",
        "role": {"wnoszący": "POWÓD", "przeciwna": "POZWANY"},  # fallback cywilny
        "sad_typ": "sąd II instancji",
    },
    "zazalenie": {
        "tytul_domyslny": "ZAŻALENIE",
        "podtytul": "na postanowienie",
        "role": {"wnoszący": "POWÓD", "przeciwna": "POZWANY"},  # fallback cywilny
        "sad_typ": "sąd II instancji",
    },
    "sprzeciw": {
        "tytul_domyslny": "SPRZECIW",
        "podtytul": "od nakazu zapłaty / wyroku zaocznego",
        "role": {"wnoszący": "POZWANY", "przeciwna": "POWÓD"},
        "sad_typ": "sąd cywilny",
    },
    "odpowiedz-na-pozew": {
        "tytul_domyslny": "ODPOWIEDŹ NA POZEW",
        "podtytul": "",
        "role": {"wnoszący": "POZWANY", "przeciwna": "POWÓD"},
        "sad_typ": "sąd cywilny",
    },
    "wniosek": {
        "tytul_domyslny": "WNIOSEK",
        "podtytul": "o [przedmiot]",
        "role": {"wnoszący": "WNIOSKODAWCA", "przeciwna": "UCZESTNIK"},
        "sad_typ": "sąd",
    },
    "skarga": {
        "tytul_domyslny": "SKARGA",
        "podtytul": "na [przedmiot]",
        "role": {"wnoszący": "SKARŻĄCY", "przeciwna": "ORGAN"},
        "sad_typ": "WSA",
    },
    "zawiadomienie": {
        "tytul_domyslny": "ZAWIADOMIENIE",
        "podtytul": "o popełnieniu przestępstwa",
        "role": {"wnoszący": "POKRZYWDZONY", "przeciwna": "PODEJRZANY"},
        "sad_typ": "prokuratura",
    },
    "akt-oskarzenia-prywatny": {
        "tytul_domyslny": "PRYWATNY AKT OSKARŻENIA",
        "podtytul": "",
        "role": {"wnoszący": "OSKARŻYCIEL PRYWATNY", "przeciwna": "OSKARŻONY"},
        "sad_typ": "sąd karny",
    },
    "replika": {
        "tytul_domyslny": "REPLIKA",
        "podtytul": "na pismo procesowe [strony]",
        "role": {"wnoszący": "POWÓD", "przeciwna": "POZWANY"},
        "sad_typ": "sąd cywilny",
    },
}

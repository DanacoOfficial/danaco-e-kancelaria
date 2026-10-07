"""
DanacoStyl — diagnostyka_jezykowa_rozszerzona.py

Wzmocnienie warstwy językowej silnika ekosystemu Danaco Core CRS w wersji 7.0.
Wprowadza klasę DiagnostykaJezykowaRozszerzona realizującą walidację stylistyczną
w trzech poziomach rygoru (liberalny / rygor / sciezka_sn) z progami liczbowymi
per rygor wymuszanymi w warstwie audytowej.
"""
from __future__ import annotations
import re
from dataclasses import dataclass, field
from enum import Enum
from typing import Optional


# ── W-jezyk-6: maskowanie cytatów (cudzysłowów) ─────────────────────────────
# Fraza zakazana w cudzysłowie to CYTAT z orzeczenia/przepisu, nie postawa autora.
# Karanie jej daje fałszywy alarm (kanon: hedging to ZAKAZ POSTAWY, nie ciągu
# znaków). Maskujemy spany cytowane przed liczeniem hedgingu/formuł osłabiających.
_WZORZEC_CYTATU = re.compile(
    r'„[^”]{0,600}”'        # cudzysłów drukarski polski
    r'|»[^«]{0,600}«'        # guillemety
    r'|"[^"]{0,600}"',       # proste cudzysłowy
    re.DOTALL,
)


def _maskuj_cytaty(tekst: str) -> str:
    """Zastępuje treść cytowaną (w cudzysłowie) spacjami, zachowując długość.

    Dzięki temu fraza hedgingowa w cytacie z orzeczenia nie generuje fałszywego
    alarmu, a pozycje znaków poza cytatem pozostają niezmienione.
    """
    if not tekst:
        return tekst
    return _WZORZEC_CYTATU.sub(lambda m: ' ' * (m.end() - m.start()), tekst)


class RygorPisma(str, Enum):
    """Poziomy rygoru językowego stosowane w toku redakcji pisma procesowego."""
    LIBERALNY = 'liberalny'
    RYGOR = 'rygor'
    SCIEZKA_SN = 'sciezka_sn'


@dataclass
class ProgiJezykoweRygoru:
    """Progi liczbowe wymuszane w toku diagnostyki językowej pisma per rygor."""
    rygor: RygorPisma
    
    # Maksymalna dopuszczalna liczba zwrotów zakazanych
    max_zwroty_zakazane: int = 0
    
    # Minimalna liczba zwrotów merytorycznie wzmacniających (introductores fortes)
    min_introductores_fortes: int = 0

    # Maksymalna dopuszczalna liczba formuł kategorycznych/osłabiających
    # (Legal Style zasada 3: "to oczywiste, sąd musi uznać" OSŁABIAJĄ — sygnalizują
    # nacisk zamiast argumentu). Domyślnie 0 — każde wystąpienie to naruszenie.
    max_formuly_oslabiajace: int = 0

    # Maksymalna dopuszczalna liczba zwrotów hedgingowych (wydaje się, być może)
    max_hedging: int = 0
    
    # Minimalna gęstość formuł procesowych per 1000 znaków
    min_gestosc_formul: float = 0.0
    
    # Minimalny most argumentacyjny - liczba akapitów ze schematem TEZA→NORMA→AUTORYTET→SKUTEK
    min_mosty_argumentacyjne: int = 0
    
    # Minimalna skala siły zarzutu (1-5) dla pism zaskarżeniowych
    min_skala_sily_zarzutu: int = 0
    
    # Wymóg pełnego pinpointowania dowodów (D-XX/karty)
    wymaga_pinpoint_pelny: bool = False
    
    # Wymóg obecności tezy w petitum
    wymaga_teza_w_petitum: bool = False


# Konfiguracja progów per rygor
PROGI_PER_RYGOR = {
    RygorPisma.LIBERALNY: ProgiJezykoweRygoru(
        rygor=RygorPisma.LIBERALNY,
        max_zwroty_zakazane=3,
        min_introductores_fortes=2,
        max_formuly_oslabiajace=2,
        max_hedging=5,
        min_gestosc_formul=0.5,
        min_mosty_argumentacyjne=2,
        min_skala_sily_zarzutu=2,
        wymaga_pinpoint_pelny=False,
        wymaga_teza_w_petitum=True
    ),
    RygorPisma.RYGOR: ProgiJezykoweRygoru(
        rygor=RygorPisma.RYGOR,
        max_zwroty_zakazane=1,
        min_introductores_fortes=5,
        max_formuly_oslabiajace=1,
        max_hedging=2,
        min_gestosc_formul=1.5,
        min_mosty_argumentacyjne=5,
        min_skala_sily_zarzutu=3,
        wymaga_pinpoint_pelny=True,
        wymaga_teza_w_petitum=True
    ),
    RygorPisma.SCIEZKA_SN: ProgiJezykoweRygoru(
        rygor=RygorPisma.SCIEZKA_SN,
        max_zwroty_zakazane=0,
        min_introductores_fortes=10,
        max_formuly_oslabiajace=0,
        max_hedging=0,
        min_gestosc_formul=3.0,
        min_mosty_argumentacyjne=10,
        min_skala_sily_zarzutu=4,
        wymaga_pinpoint_pelny=True,
        wymaga_teza_w_petitum=True
    )
}


@dataclass
class WynikDiagnostykiJezykowej:
    """Wynik diagnostyki językowej rozszerzonej pisma procesowego."""
    rygor: RygorPisma
    status: str  # PASS / FAIL
    znaleziska_zwroty_zakazane: list = field(default_factory=list)
    # W-jezyk-6: hedging wykryty PARAFRAZĄ (postawa niepewności spoza listy
    # dosłownych zwrotów) — odróżniony od trafień napisowych.
    znaleziska_hedging_postawa: list = field(default_factory=list)
    liczba_introductores_fortes: int = 0
    liczba_formul_oslabiajacych: int = 0
    znaleziska_formuly_oslabiajace: list = field(default_factory=list)
    liczba_hedging: int = 0
    gestosc_formul: float = 0.0
    liczba_mostow_argumentacyjnych: int = 0
    srednia_skala_sily_zarzutu: float = 0.0
    pinpoint_pelny: bool = False
    teza_w_petitum: bool = False
    # W-jezyk-5: mikroredakcja potoczne->prawnicze i 5-poziomowa skala jakości
    znaleziska_potocyzmy: list = field(default_factory=list)
    poziom_jakosci: str = 'poprawny'
    naruszenia: list = field(default_factory=list)
    # W-bramki-4: jawny, samodzielny status głębi językowej (most + gęstość)
    # konsumowany przez Gate 6 (most i gęstość jako twarda przesłanka werdyktu).
    status_glebi: str = 'PASS'
    powod_glebi: list = field(default_factory=list)

    def jest_dopuszczalne(self) -> bool:
        return self.status == 'PASS'


class DiagnostykaJezykowaRozszerzona:
    """
    Klasa konstytutywna diagnostyki językowej rozszerzonej.
    Realizuje siedmiowymiarową walidację stylistyczną pisma procesowego
    z wymuszeniami liczbowymi per rygor.
    """
    
    # Katalog zwrotów hedgingowych zakazanych w warstwie językowej
    ZWROTY_HEDGING = [
        'wydaje się', 'być może', 'prawdopodobnie', 'możliwe',
        'chyba', 'raczej', 'przypuszczalnie', 'zapewne',
        'pozornie', 'jak gdyby', 'jak się zdaje'
    ]

    # W-jezyk-6: WZORCE POSTAWY niepewności — hedging wyrażony PARAFRAZĄ spoza
    # listy dosłownych zwrotów. Kanon (Legal Style §2): hedging to zakaz POSTAWY
    # ("sygnalizują niepewność tam, gdzie ma być przekonanie"), nie konkretnego
    # ciągu znaków. Linter mierzący tylko ~11 napisów jest trywialnie omijalny
    # ("nie sposób wykluczyć", "istnieje pewne prawdopodobieństwo", "zdaje się
    # wskazywać"). Wzorce poniżej wychwytują RODZINĘ konstrukcji modalno-
    # spekulacyjnych, nie pojedyncze frazy. Każdy wzorzec = jedno trafienie typu
    # hedging-postawa (raportowane osobno, by odróżnić od listy dosłownej).
    WZORCE_HEDGING_POSTAWA = [
        # negacja możliwości wykluczenia = ukryta niepewność
        (r'nie\s+(?:sposób|można|da\s+się|sposob)\s+(?:wykluczyć|wykluczyc|stwierdzić|stwierdzic|przesądzić|przesadzic|zaprzeczyć)',
         'hedging_przez_negacje_wykluczenia'),
        # "istnieje (pewne/duże) prawdopodobieństwo/ryzyko/możliwość"
        (r'istnieje\s+(?:pewne|pewna|pewien|duże|znaczne|realne|wysokie)?\s*(?:prawdopodobieństwo|prawdopodobienstwo|ryzyko|możliwość|mozliwosc|szansa)',
         'hedging_przez_prawdopodobienstwo'),
        # "zdaje się / zdają się + wskazywać/sugerować/świadczyć"
        (r'zdaj[eą]\s+się\s+(?:wskazywać|wskazywac|sugerować|sugerowac|świadczyć|swiadczyc|przemawiać|potwierdzać)',
         'hedging_przez_zdaje_sie'),
        # "można (by) przypuszczać / sądzić / domniemywać / założyć"
        (r'można\s+(?:by\s+)?(?:przypuszczać|przypuszczac|sądzić|sadzic|domniemywać|domniemywac|założyć|przyjąć,?\s+że)',
         'hedging_przez_mozna_przypuszczac'),
        # "trudno (jednoznacznie) przesądzić / stwierdzić / orzec"
        (r'trudno\s+(?:jednoznacznie\s+)?(?:przesądzić|przesadzic|stwierdzić|stwierdzic|orzec|wykluczyć|ocenić)',
         'hedging_przez_trudno_przesadzic'),
        # "nie jest wykluczone / nie jest pewne / nie jest jasne"
        (r'nie\s+jest\s+(?:wykluczone|pewne|jasne|przesądzone|przesadzone|oczywiste,?\s+czy)',
         'hedging_przez_nie_jest_pewne'),
        # tryb przypuszczający spekulacji: "mogłoby/mógłby/mogłaby się okazać/wydawać"
        (r'(?:mogł[oa]by|mógłby|mogliby)\s+(?:się\s+)?(?:okazać|wydawać|sugerować|wskazywać|świadczyć)',
         'hedging_przez_tryb_przypuszczajacy'),
        # "z pewnym prawdopodobieństwem / z dużą dozą ostrożności"
        (r'z\s+(?:pewnym|dużą\s+dozą|znaczną\s+dozą|ostrożnością)\s*(?:prawdopodobieństwem|prawdopodobienstwem|ostrożności|ostroznosci)?',
         'hedging_przez_doze_ostroznosci'),
        # "nie da się jednoznacznie ..." (już pokryte częściowo, tu wariant z 'ustalić')
        (r'(?:wszystko|to)\s+wskazuj[eą]\s+na\s+to,?\s+że',
         'hedging_przez_poszlaki'),
    ]
    _WZORCE_HEDGING_COMPILED = None

    # Introductores fortes — zwroty wzmacniające merytorycznie tezę.
    # WAŻNE (W-jezyk-4): zawiera WYŁĄCZNIE formuły niosące treść jurydyczną
    # (łacińskie zwroty techniczne, sygnały struktury argumentu). Formuły
    # KATEGORYCZNE ("oczywistym jest", "bezsprzecznie", "nie ulega wątpliwości")
    # zostały STĄD USUNIĘTE i przeniesione do FORMULY_OSLABIAJACE, bo Legal Style
    # zasada 3 traktuje je jako OSŁABIAJĄCE (nacisk zamiast argumentu).
    INTRODUCTORES_FORTES = [
        'expressis verbis', 'prima facie', 'ex natura rei', 'a contrario',
        'in concreto', 'ratione decidendi', 'mutatis mutandis', 'pro foro externo',
        'sine qua non', 'ex lege', 'lex specialis', 'lex generalis',
        'należy podkreślić', 'godzi się zaznaczyć', 'trzeba zauważyć',
        'wskazać należy'
    ]

    # Formuły kategoryczne/osłabiające — wg Legal Style zasada 3 sygnalizują
    # nacisk zamiast argumentu i OSŁABIAJĄ pozycję strony. Karane (max_formuly_oslabiajace),
    # NIGDY nie liczone jako wzmocnienie (odwrócenie inwersji kanonu — W-jezyk-4).
    FORMULY_OSLABIAJACE = [
        'bezsprzecznie', 'jednoznacznie', 'kategorycznie',
        'nie ulega wątpliwości', 'nie ulega najmniejszej wątpliwości',
        'wynika wprost', 'oczywistym jest', 'jest oczywiste',
        'to oczywiste', 'rzecz jasna', 'sąd musi uznać', 'sąd musi przyjąć',
        'w sposób niebudzący wątpliwości', 'sprawa jest prosta', 'jest bezsporne'
    ]
    
    # Matryca mikroredakcji potoczne -> prawnicze (Legal Style matryca-i-poziomy.md §1).
    # Klucz: sformułowanie potoczne (wykrywane substringiem, lower); wartość: zamiennik jurydyczny.
    # Wykrycie potocznego = obniżenie poziomu jakości językowej (W-jezyk-5).
    MATRYCA_POTOCZNE_PRAWNICZE = {
        'nie zapłacił': 'nie spełnił wymagalnego świadczenia',
        'nie zapłacono': 'nie spełniono wymagalnego świadczenia',
        'nie oddał': 'nie zwrócił przedmiotu świadczenia',
        'nie udowodnił': 'nie sprostał ciężarowi dowodu',
        'nie udowodniono': 'nie sprostano ciężarowi dowodu',
        'sąd się pomylił': 'sąd dopuścił się naruszenia',
        'sąd pomylił się': 'sąd dopuścił się naruszenia',
        'kłamie': 'składa oświadczenie niezgodne z prawdą',
        'kłamał': 'złożył oświadczenie niezgodne z prawdą',
        'oszukał': 'wprowadził w błąd w rozumieniu art. 86 k.c.',
        'złamał umowę': 'nienależycie wykonał zobowiązanie',
        'nie dotrzymał umowy': 'nienależycie wykonał zobowiązanie',
        'zabrał': 'objął w posiadanie bez podstawy prawnej',
        'wziął sobie': 'objął w posiadanie bez podstawy prawnej',
    }

    # Pięciopoziomowa skala jakości językowej (matryca-i-poziomy.md §2).
    POZIOMY_JAKOSCI = [
        'niedopuszczalny', 'poprawny', 'profesjonalny', 'ekspercki', 'elitarny',
    ]

    # Formuły procesowe wyznaczające gęstość warstwy proceduralnej
    FORMULY_PROCESOWE = [
        'na podstawie art.', 'zgodnie z art.', 'w myśl art.',
        'stosownie do art.', 'wnoszę o', 'wnosi o',
        'mając na uwadze', 'powyższe okoliczności', 'stan faktyczny',
        'pozytywnie ocenić', 'błąd w ustaleniach faktycznych',
        'obraza prawa materialnego', 'obraza prawa procesowego',
        'naruszenie art.', 'zaskarżam', 'wnoszę zarzut'
    ]
    
    def __init__(self, rygor: RygorPisma):
        self.rygor = rygor
        self.progi = PROGI_PER_RYGOR[rygor]

    @classmethod
    def _wzorce_hedging(cls):
        """Lazy-skompilowane wzorce postawy hedgingowej (W-jezyk-6)."""
        if cls._WZORCE_HEDGING_COMPILED is None:
            cls._WZORCE_HEDGING_COMPILED = [
                (re.compile(wz, re.IGNORECASE), etykieta)
                for wz, etykieta in cls.WZORCE_HEDGING_POSTAWA
            ]
        return cls._WZORCE_HEDGING_COMPILED

    def diagnozuj(self, tresc_pisma: str, metadata: Optional[dict] = None) -> WynikDiagnostykiJezykowej:
        """
        Wykonuje pełną diagnostykę językową pisma w siedmiu wymiarach.
        
        Args:
            tresc_pisma: pełna treść tekstowa pisma procesowego.
            metadata: opcjonalne metadane (np. zarzuty z skala_sily, petitum).
        
        Returns:
            Obiekt WynikDiagnostykiJezykowej z pełnym raportem walidacyjnym.
        """
        metadata = metadata or {}
        wynik = WynikDiagnostykiJezykowej(rygor=self.rygor, status='PASS')
        # W-jezyk-6: licz hedging/formuły osłabiające na treści Z ZAMASKOWANYMI
        # CYTATAMI — fraza zakazana w cudzysłowie to cytat z orzeczenia/przepisu,
        # nie postawa autora. Introductores fortes liczymy na pełnej treści (cytat
        # techniczny też jest sygnałem jurydycznym, więc go nie karzemy ani nie
        # gubimy). tresc_lower (pełna) służy pozostałym wymiarom (most, gęstość).
        tresc_lower = tresc_pisma.lower()
        tresc_bez_cytatow = _maskuj_cytaty(tresc_pisma)
        tresc_bez_cytatow_lower = tresc_bez_cytatow.lower()

        # Wymiar 1: zwroty hedgingowe zakazane (poza cytatami)
        for fraza in self.ZWROTY_HEDGING:
            ile = tresc_bez_cytatow_lower.count(fraza)
            if ile > 0:
                wynik.znaleziska_zwroty_zakazane.append((fraza, ile))
                wynik.liczba_hedging += ile

        # Wymiar 1b (W-jezyk-6): hedging POSTAWY wyrażony parafrazą spoza listy.
        # Kanon: zakaz dotyczy postawy niepewności, nie zamkniętej listy napisów.
        # Każde dopasowanie wzorca = jedno trafienie hedgingu (poza cytatami).
        for wzorzec, etykieta in self._wzorce_hedging():
            for m in wzorzec.finditer(tresc_bez_cytatow_lower):
                wynik.znaleziska_hedging_postawa.append({
                    'etykieta': etykieta,
                    'fragment': m.group(0).strip(),
                    'pozycja': m.start(),
                })
                wynik.liczba_hedging += 1

        # Wymiar 2: introductores fortes (tylko formuły niosące treść jurydyczną)
        for fraza in self.INTRODUCTORES_FORTES:
            wynik.liczba_introductores_fortes += tresc_lower.count(fraza.lower())

        # Wymiar 2b (W-jezyk-4): formuły kategoryczne/osłabiające — KARANE, nie
        # nagradzane. Liczone poza cytatami (W-jezyk-6): "nie ulega wątpliwości"
        # zacytowane z uzasadnienia sądu nie jest postawą nacisku autora pisma.
        for fraza in self.FORMULY_OSLABIAJACE:
            ile = tresc_bez_cytatow_lower.count(fraza.lower())
            if ile > 0:
                wynik.liczba_formul_oslabiajacych += ile
                wynik.znaleziska_formuly_oslabiajace.append((fraza, ile))
        
        # Wymiar 3: gęstość formuł procesowych per 1000 znaków
        liczba_formul = sum(tresc_lower.count(f.lower()) for f in self.FORMULY_PROCESOWE)
        if len(tresc_pisma) > 0:
            wynik.gestosc_formul = (liczba_formul / len(tresc_pisma)) * 1000
        
        # Wymiar 4: mosty argumentacyjne (TEZA→NORMA→AUTORYTET→SKUTEK)
        # Heurystyka: akapit zawiera słowa kluczowe wszystkich czterech elementów schematu
        akapity = [a.strip() for a in tresc_pisma.split('\n\n') if len(a.strip()) >= 200]
        for akapit in akapity:
            akapit_lower = akapit.lower()
            ma_norme = 'art.' in akapit_lower or 'norma' in akapit_lower or 'przepis' in akapit_lower
            ma_autorytet = ('wyrok' in akapit_lower or 'uchwa' in akapit_lower or
                            'orzecz' in akapit_lower or 'sn ' in akapit_lower or 'sa ' in akapit_lower)
            ma_skutek = ('skutek' in akapit_lower or 'konsekwen' in akapit_lower or
                         'wynika' in akapit_lower or 'wpływ' in akapit_lower or 'powoduje' in akapit_lower)
            ma_teze = ('teza' in akapit_lower or 'należy' in akapit_lower or
                       'wnoszę' in akapit_lower or 'wnosi' in akapit_lower or 'twierdzę' in akapit_lower)
            # W-jezyk-3: most domknięty wymaga AKTU SUBSUMPCJI — zastosowania normy
            # do faktu niniejszej sprawy, nie tylko sąsiedztwa słów norma+autorytet+skutek.
            ma_subsumpcje = ('odnosząc' in akapit_lower or 'przekładając' in akapit_lower or
                             'niniejszej' in akapit_lower or 'w realiach' in akapit_lower or
                             'subsum' in akapit_lower or 'in concreto' in akapit_lower or
                             'stosując powyż' in akapit_lower or 'na grunt' in akapit_lower)
            if ma_norme and ma_autorytet and ma_skutek and ma_teze and ma_subsumpcje:
                wynik.liczba_mostow_argumentacyjnych += 1
        
        # Wymiar 5: skala siły zarzutu (z metadanych)
        zarzuty = metadata.get('zarzuty', [])
        if zarzuty:
            sily = [z.get('skala_sily', 0) for z in zarzuty if isinstance(z, dict)]
            if sily:
                wynik.srednia_skala_sily_zarzutu = sum(sily) / len(sily)
        
        # Wymiar 6: pełny pinpoint (D-XX, karta)
        import re
        ma_pinpointy = bool(re.search(r'D-?\d+', tresc_pisma)) or bool(re.search(r'karta\s*\d+', tresc_lower))
        wynik.pinpoint_pelny = ma_pinpointy
        
        # Wymiar 7: teza w petitum
        petitum = metadata.get('petitum', '')
        if not petitum:
            # Heurystyka — szukaj sekcji petitum w tekście
            for marker in ['petitum', 'wnoszę o', 'wnoszę:', 'wniosek końcowy']:
                if marker in tresc_lower:
                    idx = tresc_lower.find(marker)
                    petitum = tresc_pisma[idx:idx+500]
                    break
        wynik.teza_w_petitum = bool(petitum and ('teza' in petitum.lower() or 'wnoszę' in petitum.lower()))

        # Wymiar 8 (W-jezyk-5): mikroredakcja potoczne -> prawnicze
        for potocz, zamiennik in self.MATRYCA_POTOCZNE_PRAWNICZE.items():
            ile = tresc_lower.count(potocz)
            if ile > 0:
                wynik.znaleziska_potocyzmy.append({
                    'potoczne': potocz, 'zamiennik': zamiennik, 'wystapienia': ile,
                })

        # Ocena ostateczna względem progów
        naruszenia = []
        
        if wynik.liczba_hedging > self.progi.max_hedging:
            postawa = ''
            if wynik.znaleziska_hedging_postawa:
                etykiety = ', '.join(
                    sorted({z['etykieta'] for z in wynik.znaleziska_hedging_postawa})[:4]
                )
                postawa = (f' (w tym {len(wynik.znaleziska_hedging_postawa)} parafraz '
                           f'postawy niepewności: {etykiety})')
            naruszenia.append(
                f'HEDGING_PRZEKROCZONY: znaleziono {wynik.liczba_hedging} zwrotów hedgingowych{postawa}, '
                f'limit dla rygoru {self.rygor.value}: {self.progi.max_hedging}'
            )
        
        if wynik.liczba_introductores_fortes < self.progi.min_introductores_fortes:
            naruszenia.append(
                f'INTRODUCTORES_NIEWYSTARCZAJACE: znaleziono {wynik.liczba_introductores_fortes} zwrotów '
                f'wzmacniających, minimum dla rygoru {self.rygor.value}: {self.progi.min_introductores_fortes}'
            )

        # W-jezyk-4: formuły kategoryczne/osłabiające — naruszenie, nie wzmocnienie
        if wynik.liczba_formul_oslabiajacych > self.progi.max_formuly_oslabiajace:
            przyklady = ', '.join(f for f, _ in wynik.znaleziska_formuly_oslabiajace[:5])
            naruszenia.append(
                f'FORMULY_OSLABIAJACE_PRZEKROCZONE: znaleziono {wynik.liczba_formul_oslabiajacych} '
                f'formuł kategorycznych ({przyklady}), limit dla rygoru {self.rygor.value}: '
                f'{self.progi.max_formuly_oslabiajace}. Stanowczość ma płynąć z materiału, nie z nacisku.'
            )

        # W-jezyk-5: potocyzmy obniżające poziom języka
        if wynik.znaleziska_potocyzmy:
            przyklady = ', '.join(
                f"{p['potoczne']}->{p['zamiennik']}" for p in wynik.znaleziska_potocyzmy[:3]
            )
            naruszenia.append(
                f'POTOCYZMY_WYKRYTE: {len(wynik.znaleziska_potocyzmy)} sformułowań potocznych '
                f'do mikroredakcji ({przyklady})'
            )
        
        if wynik.gestosc_formul < self.progi.min_gestosc_formul:
            naruszenia.append(
                f'GESTOSC_FORMUL_NIEDOSTATECZNA: {wynik.gestosc_formul:.2f} formuł/1000 znaków, '
                f'minimum dla rygoru {self.rygor.value}: {self.progi.min_gestosc_formul}'
            )
        
        if wynik.liczba_mostow_argumentacyjnych < self.progi.min_mosty_argumentacyjne:
            naruszenia.append(
                f'MOSTY_ARGUMENTACYJNE_NIEWYSTARCZAJACE: znaleziono {wynik.liczba_mostow_argumentacyjnych} '
                f'akapitów ze schematem TEZA→NORMA→AUTORYTET→SKUTEK, '
                f'minimum dla rygoru {self.rygor.value}: {self.progi.min_mosty_argumentacyjne}'
            )
        
        if zarzuty and wynik.srednia_skala_sily_zarzutu < self.progi.min_skala_sily_zarzutu:
            naruszenia.append(
                f'SKALA_SILY_ZARZUTOW_NIEDOSTATECZNA: średnia siła {wynik.srednia_skala_sily_zarzutu:.2f}, '
                f'minimum dla rygoru {self.rygor.value}: {self.progi.min_skala_sily_zarzutu}'
            )
        
        if self.progi.wymaga_pinpoint_pelny and not wynik.pinpoint_pelny:
            naruszenia.append(
                f'PINPOINT_PELNY_WYMAGANY: brak referencji do dokumentów (D-XX) lub kart akt, '
                f'wymóg obligatoryjny dla rygoru {self.rygor.value}'
            )
        
        if self.progi.wymaga_teza_w_petitum and not wynik.teza_w_petitum:
            naruszenia.append(
                f'TEZA_W_PETITUM_WYMAGANA: petitum nie zawiera tezy końcowej, '
                f'wymóg obligatoryjny dla rygoru {self.rygor.value}'
            )
        
        wynik.naruszenia = naruszenia
        wynik.status = 'PASS' if not naruszenia else 'FAIL'

        # ── W-bramki-4: jawny STATUS GŁĘBI (most + gęstość) jako samodzielny wynik ──
        # Gate 6 ma egzekwować rdzeń kanonu: pismo musi "działać prawem" (most
        # argumentacyjny) i mieć gęstość funkcjonalną. To NIEZALEŻNE od listy
        # zakazanych fraz. Status głębi = FAIL gdy brak wymaganych mostów lub
        # gęstość poniżej progu — Gate 6 może go skonsumować jako twardą przesłankę.
        powody_glebi = []
        if wynik.liczba_mostow_argumentacyjnych < self.progi.min_mosty_argumentacyjne:
            powody_glebi.append(
                f'MOST_NIEDOMKNIETY: {wynik.liczba_mostow_argumentacyjnych} mostów '
                f'(wymóg {self.progi.min_mosty_argumentacyjne} dla rygoru {self.rygor.value})'
            )
        if wynik.gestosc_formul < self.progi.min_gestosc_formul:
            powody_glebi.append(
                f'GESTOSC_NISKA: {wynik.gestosc_formul:.2f}/1000 zn. '
                f'(wymóg {self.progi.min_gestosc_formul} dla rygoru {self.rygor.value})'
            )
        wynik.powod_glebi = powody_glebi
        wynik.status_glebi = 'PASS' if not powody_glebi else 'FAIL'

        # ── W-jezyk-5: klasyfikacja na 5-poziomową skalę jakości językowej ──
        wynik.poziom_jakosci = self._klasyfikuj_poziom(wynik)

        return wynik

    def _klasyfikuj_poziom(self, wynik: 'WynikDiagnostykiJezykowej') -> str:
        """
        Klasyfikuje tekst na 5-poziomową skalę jakości (matryca-i-poziomy.md §2):
        niedopuszczalny / poprawny / profesjonalny / ekspercki / elitarny.

        Reguła: dyskwalifikatory (hedging ponad limit, formuły osłabiające,
        potocyzmy) spychają w dół; domknięty most + gęstość + introductores
        windują w górę. Celem domyślnym kanonu jest ekspercki/elitarny.
        """
        # Dyskwalifikator twardy -> niedopuszczalny
        if (wynik.liczba_hedging > self.progi.max_hedging
                or wynik.liczba_formul_oslabiajacych > self.progi.max_formuly_oslabiajace):
            return 'niedopuszczalny'
        if wynik.znaleziska_potocyzmy:
            return 'poprawny'
        # Brak głębi (most/gęstość) -> co najwyżej profesjonalny
        if wynik.status_glebi == 'FAIL':
            return 'profesjonalny'
        # Most domknięty + gęstość + brak naruszeń + introductores -> ekspercki/elitarny
        if (wynik.liczba_introductores_fortes >= self.progi.min_introductores_fortes
                and wynik.liczba_mostow_argumentacyjnych >= self.progi.min_mosty_argumentacyjne
                and not wynik.naruszenia):
            return 'elitarny'
        return 'ekspercki'

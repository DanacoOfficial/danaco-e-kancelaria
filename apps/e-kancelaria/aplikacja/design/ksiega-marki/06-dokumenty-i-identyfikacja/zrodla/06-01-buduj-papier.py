# -*- coding: utf-8 -*-
"""Papier firmowy i pismo procesowe — wersja druga. Znak bez kafla na wszystkich arkuszach."""
import pathlib
from znak import sygnet

ARKUSZ_A = f'''<div class="ark">
  <div class="etykieta">WARIANT A · PAPIER FIRMOWY</div>
  <div class="pole">
    <div class="glowa">
      <div class="znak">{sygnet(42, "jasne")}
        <div><div class="nazwa">e-kancelaria<i>.app</i></div>
        <div class="desk">Kancelaria pomocy prawnej online</div></div>
      </div>
      <div class="kontakt">support@e-kancelaria.app<br>e-kancelaria.app<br>Dostępni całą dobę</div>
    </div>
    <div class="data">Kraków, 12 kwietnia 2026 r.</div>
    <div class="adresat"><strong>Jan Kowalski</strong><br>ul. Długa 14/3<br>31-147 Kraków</div>
    <div class="tytul-listu">Potwierdzenie przyjęcia zgłoszenia</div>
    <div class="tresc">
      <p>Potwierdzamy przyjęcie zgłoszenia w sprawie sprzeciwu od nakazu zapłaty wydanego przez Sąd Rejonowy
      w Krakowie w sprawie o sygnaturze I Nc 387/26. Zgłoszenie zostało zarejestrowane pod numerem EK-2026/04/0847.</p>
      <p>Analiza obejmuje ocenę zasadności sprzeciwu, wskazanie podstaw zaskarżenia wraz z przepisami
      i orzecznictwem oraz przygotowanie pisma procesowego w formacie PDF i DOCX. Wynik zostanie przesłany
      na wskazany adres poczty elektronicznej w ciągu piętnastu minut od zaksięgowania opłaty.</p>
      <p>Termin na wniesienie sprzeciwu upływa 26 kwietnia 2026 r. i biegnie od dnia doręczenia nakazu,
      nie od daty jego wydania. Prosimy o zachowanie potwierdzenia nadania przesyłki — stanowi ono jedyny
      dowód dochowania terminu.</p>
      <p>W razie pytań pozostajemy do dyspozycji pod adresem support@e-kancelaria.app.</p>
    </div>
    <div class="podpis"><div class="linia">e-kancelaria.app</div></div>
  </div>
  <div class="stopka">
    <div>e-kancelaria.app · support@e-kancelaria.app · EK-2026/04/0847</div>
    <div>Serwis nie jest kancelarią adwokacką ani radcowską.</div>
  </div>
</div>'''

ARKUSZ_B1 = f'''<div class="ark b">
  <div class="etykieta">WARIANT B · PISMO PROCESOWE — UKŁAD WG ART. 126 KPC</div>
  <div class="pole">
    <div class="glowa">
      <div class="znak">{sygnet(26, "jasne")}
        <div><div class="nazwa" style="font-size:11pt">e-kancelaria<i>.app</i></div></div>
      </div>
      <div class="kontakt" style="font-size:7pt">Pismo przygotowane w serwisie e-kancelaria.app<br>EK-2026/04/0847 · 12.04.2026</div>
    </div>
    <div class="data">Kraków, 12 kwietnia 2026 r.</div>
    <div class="strony">
      <div>
        <div class="etyk">Pozwany</div>
        <div class="osoba"><strong>Jan Kowalski</strong><br>ul. Długa 14/3, 31-147 Kraków<br>PESEL 78050512345</div>
        <div class="etyk" style="margin-top:6mm">Powód</div>
        <div class="osoba"><strong>PROFI Inkasso sp. z o.o.</strong><br>ul. Powstańców Śląskich 72, 53-333 Wrocław<br>KRS 0000412389</div>
      </div>
      <div>
        <div class="etyk">Sąd</div>
        <div class="osoba"><strong>Sąd Rejonowy w Krakowie</strong><br>I Wydział Cywilny<br>ul. Przy Rondzie 7, 31-547 Kraków</div>
        <div class="syg">sygn. akt I Nc 387/26</div>
      </div>
    </div>
    <div class="tytul-pisma">Sprzeciw od nakazu zapłaty</div>
    <div class="wartosc">wartość przedmiotu sporu: 4 287 zł</div>
    <p style="margin-top:8mm">Działając w imieniu własnym, na podstawie art. 503 § 1 ustawy z dnia
    17 listopada 1964 r. — Kodeks postępowania cywilnego, wnoszę sprzeciw od nakazu zapłaty wydanego
    w dniu 9 kwietnia 2026 r. w niniejszej sprawie i zaskarżam go w całości. Wnoszę o:</p>
    <ol class="zadania">
      <li>oddalenie powództwa w całości;</li>
      <li>zasądzenie od powoda na rzecz pozwanego kosztów procesu według norm przepisanych;</li>
      <li>przeprowadzenie dowodu z dokumentów wskazanych w uzasadnieniu na okoliczność przedawnienia
      roszczenia oraz braku legitymacji czynnej powoda.</li>
    </ol>
    <div class="uzasadnienie">
      <h3>Uzasadnienie</h3>
      <p>Roszczenie dochodzone pozwem wynika z umowy zawartej w 2021 roku. Zgodnie z art. 118 KC
      w związku z art. 120 § 1 KC roszczenia związane z prowadzeniem działalności gospodarczej przedawniają się
      z upływem trzech lat, przy czym bieg terminu liczy się osobno dla każdej raty. Roszczenie stało się
      wymagalne 12 czerwca 2021 r., a zatem przedawniło się w zakresie kwoty 2 841 zł z dniem 12 marca 2025 r.
      Powód nie wykazał czynności przerywającej bieg terminu (art. 123 § 1 KC).</p>
      <p>Niezależnie od powyższego powód nie wykazał skutecznego nabycia wierzytelności. Do pozwu załączono
      wyłącznie umowę cesji, bez zawiadomienia dłużnika w trybie art. 512 KC oraz bez wyciągu z ksiąg funduszu
      sekurytyzacyjnego. Ciężar dowodu nabycia wierzytelności spoczywa na powodzie zgodnie z art. 6 KC.</p>
    </div>
  </div>
  <div class="numer-strony">strona 1 z 2</div>
</div>'''

ARKUSZ_B2 = '''<div class="ark b">
  <div class="etykieta">WARIANT B · STRONA DALSZA — NAGŁÓWEK ZREDUKOWANY</div>
  <div class="pole">
    <div class="glowa" style="border-bottom-color:var(--linia)">
      <div class="znak">
        <div class="kontakt" style="text-align:left;font-size:7pt">Sprzeciw od nakazu zapłaty · sygn. akt I Nc 387/26</div>
      </div>
      <div class="kontakt" style="font-size:7pt">EK-2026/04/0847</div>
    </div>
    <div class="uzasadnienie" style="margin-top:8mm">
      <p style="text-indent:6mm">Po przekazaniu sprawy z elektronicznego postępowania upominawczego powód
      nie uzupełnił pozwu o oryginały dokumentów w terminie wynikającym z art. 505<sup>37</sup> § 1 KPC.
      Stanowi to podstawę do wniosku o zawieszenie postępowania lub odrzucenie pozwu. Ponadto powód nie
      złożył odpisu pozwu dla strony pozwanej (art. 128 § 1 KPC).</p>
      <p style="text-indent:6mm">Mając na uwadze powyższe, wniesienie sprzeciwu i oddalenie powództwa jest
      w pełni uzasadnione. Wskazane zarzuty mają charakter samodzielny — uwzględnienie któregokolwiek z nich
      prowadzi do oddalenia powództwa w całości lub w części.</p>
      <p style="text-indent:6mm">Sprzeciw wniesiono w terminie czternastu dni od doręczenia nakazu zapłaty
      (doręczenie 12 kwietnia 2026 r., termin 26 kwietnia 2026 r.).</p>
    </div>
    <div class="podpis" style="margin-top:20mm"><div class="linia">podpis pozwanego</div></div>
    <div class="zalaczniki" style="margin-top:16mm">
      <strong>Załączniki:</strong>
      <ol>
        <li>odpis sprzeciwu wraz z załącznikami dla powoda;</li>
        <li>kopia nakazu zapłaty z dnia 9 kwietnia 2026 r.;</li>
        <li>potwierdzenie doręczenia nakazu zapłaty.</li>
      </ol>
    </div>
  </div>
  <div class="numer-strony">strona 2 z 2</div>
</div>'''

STYL = pathlib.Path("styl-papieru.css").read_text(encoding="utf-8")
DOK = f'''<!doctype html>
<html lang="pl" data-arkusz="A4"><head><meta charset="utf-8">
<title>Papier firmowy i wzór pisma procesowego — e-kancelaria.app</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap">
<style>{STYL}</style></head><body>
{ARKUSZ_A}
{ARKUSZ_B1}
{ARKUSZ_B2}
</body></html>'''
pathlib.Path("papier-firmowy.html").write_text(DOK, encoding="utf-8")
print("papier firmowy przebudowany · znak bez kafla na wszystkich arkuszach")

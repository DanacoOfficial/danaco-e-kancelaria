---
name: audyt-ekancelaria-20260901
description: >-
  Audyt techniczny witryny e-kancelaria.app przeprowadzony 01.09.2026 — dostępność usług,
  poprawność ścieżki zakupowej i analitycznej, bezpieczeństwo, SEO, dostępność WCAG,
  zgodność RODO oraz stan utrzymania. Zawiera plan naprawy w kolejności pilności.
  Dokument obiegu wewnętrznego.
product: Danaco Core CRS
version: v0.1.0
date: 01.09.2026
mark: Danaco Core CRS
---

# Audyt witryny e-kancelaria.app — 01.09.2026

## 1. Zakres i metoda

Badano stan produkcyjny z zewnątrz (165 adresów z map witryny, nagłówki, certyfikat, przekierowania, ścieżki API) oraz od środka (`danaco-web` 137.74.41.149 — nginx, usługa `e-kancelaria.service`, build Next.js 16.2.3, dzienniki; `api.e-kancelaria.app` — Cloudflare Worker). Kod Workera czytano z kopii `/srv/danaco/wzorzec-ekancelaria` (15.07.2026), zachowanie potwierdzano na żywo.

Nie badano: warstwy przeglądarkowej (brak zainstalowanej przeglądarki sterowanej — bez pomiaru Core Web Vitals, kontrastu i błędów JavaScript po stronie klienta) oraz zawartości baz Cloudflare D1, R2 i Vectorize (brak poświadczeń Cloudflare na serwerach Danaco).

Stan zastany różni się od zapisu w pamięci projektu: **front nie jest już na Vercelu** — działa na `danaco-web` jako Next.js standalone za nginx, z certyfikatem Let's Encrypt. Na Cloudflare pozostał Worker `api.e-kancelaria.app` z D1, R2, Vectorize i DNS.

## 2. Ocena ogólna

Warstwa treści i prezentacji jest w dobrym stanie: wszystkie 165 adresów z map witryny odpowiadają kodem 200, nie ma duplikatów tytułów ani opisów, każda strona ma kanoniczny adres, jeden nagłówek H1, język `pl` i odnośnik pomijający nawigację. Komplet nagłówków bezpieczeństwa jest ustawiony, CORS Workera zamknięty na domenę witryny, czas odpowiedzi stron 40–220 ms.

Zawodzi warstwa transakcyjna. **Most między witryną a Workerem jest zerwany** — po opłaceniu sprawy analiza nie rusza, a klient ogląda animację postępu bez końca. Do tego ścieżka wgrywania plików jest otwarta bez uwierzytelnienia, a zadeklarowany limit żądań w praktyce nie działa.

## 3. Ustalenia krytyczne

### K-1. Sekret mostu Next → Worker jest odrzucany: opłacona sprawa nigdy nie trafia do analizy

`WORKER_SECRET` zapisany w `/srv/e-kancelaria/.env.production` (64 znaki) nie jest tym sekretem, którego oczekuje Worker.

Dowód:
- odtworzenie schematu podpisu używanego przez wdrożony build (`HMAC-SHA256(sekret, "znacznik.treść")`, nagłówki `X-Worker-Timestamp` i `X-Worker-Signature`) → `POST /webhook` odpowiada `401 Nieautoryzowany dostęp`;
- `POST /analyze/<id>` z nagłówkiem `X-Worker-Secret` → `401 Nieautoryzowany`;
- `POST /internal/loyalty-discount` z tym samym sekretem → `401 Unauthorized`;
- zegary `danaco-data`, `danaco-web` i Workera zgodne co do sekundy, więc odrzucenie z powodu dryfu czasu jest wykluczone.

Skutki:
1. Stripe → `/api/stripe/webhook` na witrynie → Worker: odpowiedź 401 jest powtarzana trzy razy, a następnie **połykana** (`catch(e){}`), po czym witryna odpowiada Stripe `{"received":true}`. Płatność przechodzi, sprawa zostaje w stanie `pending`, klient widzi „Analizujemy Twoją sprawę… Krok 1 z 8" bez końca. Potwierdzone na sprawie kontrolnej.
2. Rabat lojalnościowy pobierany przed płatnością nigdy się nie nalicza — błąd jest wyciszony (`if (!res.ok) return null`).
3. Ręczne wznowienie analizy (`/analyze/<id>`) jest niedostępne, więc nie da się odratować sprawy po awarii.

W dziennikach `danaco-web` z całego zachowanego okresu **nie ma ani jednego wywołania Stripe** poza kontrolnymi z tego audytu. Oznacza to, że albo adres zwrotny w panelu Stripe nadal wskazuje poprzednie wdrożenie, albo od przenosin nikt nie dokończył zakupu. Obie odpowiedzi wymagają sprawdzenia w panelu Stripe.

Naprawa: ustalić jedną wartość sekretu, wpisać ją równocześnie w `wrangler secret put WORKER_SECRET` i w `/srv/e-kancelaria/.env.production`, zrestartować `e-kancelaria.service`, potwierdzić testem podpisu, a następnie sprawdzić w panelu Stripe adres zwrotny i listę nieudanych zdarzeń.

## 4. Ustalenia wysokiej wagi

### W-1. Wgrywanie plików bez uwierzytelnienia, limit żądań nie działa

`POST /files` przyjmuje plik do 20 MB, sprawdza jedynie typ MIME i format identyfikatora sprawy — nie sprawdza, czy sprawa istnieje i czy należy do wysyłającego. Limit żądań w Workerze jest trzymany w pamięci pojedynczej instancji, więc rozkłada się na wiele izolatów: 40 równoległych żądań `POST /cases` przeszło bez jednej odpowiedzi 429. Nieuwierzytelniony ruch może zapełniać R2 i tabelę `cases`, a przez ścieżkę porzuconych zgłoszeń wysyłać wiadomości na dowolne adresy.

Naprawa: reguły Cloudflare Rate Limiting na `/cases`, `/files`, `/abandonment/register`; powiązanie wgrywania z tokenem dostępu sprawy; potwierdzenie adresu przed pierwszą wiadomością.

### W-2. Podtyp i odpowiedzi trafiają do modelu bez kontroli treści

Pole `subtype` jest wolnym tekstem do 100 znaków bez listy dozwolonych wartości — przyjęty został ładunek `<script>alert(1)</script>`. Wartość ta razem z odpowiedziami klienta trafia wprost do polecenia dla modelu i do wiadomości e-mail. Ryzyko to nie jest XSS w Reakcie (ten domyślnie ucieka znaki), lecz przejęcie polecenia modelu i treść wiadomości.

Naprawa: lista dozwolonych podtypów po stronie Workera, oddzielenie danych od instrukcji w promptcie, kontrola przy generowaniu pism i wiadomości.

### W-3. `/apple-icon` zwraca 502 na każdej stronie

Każda strona ma w nagłówku `<link rel="apple-touch-icon" href="/apple-icon?...">`, a ten adres kończy się kodem 502. W dzienniku aplikacji: `<text> nodes are not currently supported, please convert them to <path>` — generator ikony rysuje tekst, którego mechanizm renderowania nie obsługuje. W dziennikach nginx widać żądania rzeczywistych użytkowników z odsyłaczami z podstron.

Naprawa: statyczny plik `apple-icon.png` 180×180 w katalogu `public/` zamiast trasy generującej obraz.

### W-4. Polityka prywatności nie wymienia procesorów, którym powierzane są dane spraw

§ 14 wymienia wyłącznie Stripe i Cloudflare. Nie ma **Anthropic** — odbiorcy treści zgłoszeń i dokumentów, przetwarzającego dane poza EOG — ani dostawcy poczty (Resend), ani hostingu (OVH). Dla produktu, w którym klient wgrywa pisma sądowe i opisuje sprawę, brak tej informacji jest brakiem w wykonaniu obowiązku informacyjnego i w rejestrze powierzeń.

### W-5. Deklaracja „Serwery w UE" nie ma pokrycia w warstwie danych

Oznaczenie „Serwery w UE" widnieje na stronie zgłoszenia. Front rzeczywiście stoi na OVH, ale `wrangler.toml` nie nakłada żadnego ograniczenia lokalizacji na D1, R2 ani Vectorize. Do czasu ustawienia ograniczenia lokalizacji albo przeniesienia warstwy danych deklaracja jest nieścisła.

## 5. Ustalenia średniej wagi

| Nr | Ustalenie | Skutek |
|---|---|---|
| S-1 | Brak HTTP/2 — vhost ma `listen 443 ssl` bez `http2 on` | 18 zasobów strony głównej (407 KB po kompresji) idzie po HTTP/1.1 |
| S-2 | `hero-bg.jpg` i `subpage-bg.jpg` po 315 KB, bez WebP/AVIF, obraz LCP wczytywany priorytetowo | wolne pierwsze wyświetlenie na łączu komórkowym |
| S-3 | 142 ze 165 tytułów dłuższe niż 65 znaków (strony miejskie 82–89), 18 opisów ponad 165 znaków | ucinanie w wynikach wyszukiwania |
| S-4 | `lastmod` w mapach witryny generowany z czasu żądania | wyszukiwarki widzą stałą zmianę wszystkich adresów |
| S-5 | Brak rekordu AAAA, choć serwer ma adres IPv6, a nginx na nim nasłuchuje | witryna niedostępna po IPv6 |
| S-6 | Pole e-mail zapisu na newsletter bez etykiety; pięć przycisków karuzeli bez dostępnej nazwy — na wszystkich stronach | naruszenie WCAG 2.2 AA (1.3.1, 4.1.2) |
| S-7 | Wspólny dziennik dostępu dla wszystkich witryn na `danaco-web` | brak możliwości rozliczenia ruchu i incydentu per witryna |
| S-8 | Brak fail2ban i limitu żądań w nginx; w dziennikach seria skanów `/.env`, `/.aws/credentials`, `/admin/.git/config` | hałas i ryzyko przy pierwszym niedopatrzeniu konfiguracji |
| S-9 | Podwójny nagłówek `Cache-Control` na `/_next/static/` (nginx i Next.js) | nieprzewidywalne zachowanie pośredników |
| S-10 | Brak kopii zapasowej katalogu aplikacji i brak monitoringu usługi | powrót po awarii tylko z katalogu `prev` |
| S-11 | Brak repozytorium — na serwerze leży wyłącznie build, a kopia źródeł na `danaco-data` (15.07) jest starsza niż produkcja i różni się zakresem tras | odtworzenie produkcji ze źródeł jest dziś niemożliwe |
| S-12 | Worker używa modeli `claude-haiku-4-5` i `claude-sonnet-4-5` | poprzednia generacja modeli przy dostępnej rodzinie Claude 5 |
| S-13 | Brak działającej analityki — polityka CSP dopuszcza Google Analytics, ale nic się nie ładuje. W zachowanych dziennikach 690 wejść na `/zgloszenie` i zero prób zapłaty | lej sprzedażowy jest nieobserwowalny |
| S-14 | `gzip on` bez `gzip_types` — kompresję ratuje sam Next.js | krucha konfiguracja |

## 6. Ustalenia niskiej wagi

`/sitemap.xml` odpowiada 404 (mapy są pod `/sitemap-index.xml`, część robotów pyta o adres domyślny) · brak `manifest.json`, nigdzie nie wskazywanego · DMARC w trybie `p=none` z raportami na obcą domenę, brak rekordu CAA · przekierowanie z `www` nie niesie nagłówka HSTS · `NoFallbackError` zaśmieca dziennik przy skanach · interfejs deklaruje „do 15 str. / 10 MB", a API przyjmuje 20 MB · nagłówek `Server` ujawnia wersję nginx.

## 7. Co działa poprawnie

Certyfikat ECDSA Let's Encrypt ważny do 26.10.2026, odnawianie przez `certbot.timer` czynne · przekierowania `http → https` i `www → apex` zachowują ścieżkę i parametry · komplet nagłówków: HSTS z `preload`, CSP, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` · CORS Workera zamknięty na `https://e-kancelaria.app` także przy obcym `Origin` · walidacja adresu e-mail i kategorii sprawy odrzuca dane niepoprawne · token dostępu do wyniku porównywany w stałym czasie · brak map źródłowych na produkcji · utworzenie sesji płatności Stripe działa (potwierdzone) · `/api/health` odpowiada · usługa `e-kancelaria.service` z automatycznym restartem działa nieprzerwanie od 01.08.2026, zajmuje 496 MB przy 11 GB pamięci i 8 % zajętości dysku.

## 8. Plan naprawy w kolejności pilności

> Stan na 02.09.2026: pozycje możliwe do wykonania z serwerów Danaco zostały zrealizowane — zob. [naprawy-2026-09-02.md](naprawy-2026-09-02.md). Pozostałe wymagają poświadczeń Cloudflare albo źródeł aplikacji — zob. [do-wykonania-przez-operatora.md](do-wykonania-przez-operatora.md).

1. **K-1** — uzgodnić `WORKER_SECRET` po obu stronach, potwierdzić testem podpisu, sprawdzić w panelu Stripe adres zwrotny i nieudane zdarzenia, odratować sprawy zawieszone w stanie `pending`.
2. **W-3** — statyczna ikona `apple-icon.png` (jedna zmiana w `public/`, usuwa 502 z każdej strony).
3. **W-1** — reguły Cloudflare Rate Limiting i powiązanie wgrywania plików z tokenem sprawy.
4. **W-4, W-5** — uzupełnić § 14 polityki o Anthropic, Resend i OVH wraz z informacją o przekazaniu poza EOG; ustawić ograniczenie lokalizacji dla D1 i R2 albo skorygować deklarację na stronie.
5. **W-2** — lista dozwolonych podtypów, rozdział danych od instrukcji w poleceniu dla modelu.
6. **S-11** — założyć repozytorium źródeł i wdrożenie z gita; bez tego każda kolejna naprawa jest ręczna.
7. **S-1, S-2** — `http2 on` w vhoście, obrazy tła w WebP/AVIF.
8. **S-3, S-4** — skrócić tytuły stron miejskich, ustalić `lastmod` na datę zmiany treści.
9. **S-6** — etykieta pola newslettera i nazwy przycisków karuzeli.
10. **S-7, S-8, S-10, S-13** — dziennik per witryna, fail2ban, kopia katalogu aplikacji, monitoring usługi, włączenie analityki.

## 9. Ślad po audycie

W systemie produkcyjnym pozostały trzy elementy do usunięcia przez Operatora:

- sprawa `b4406dba-231c-4c4f-a470-4c20e26051fd` — kontrola walidacji, pole `subtype` zawiera `<script>alert(1)</script>`, adres `a@b.pl`;
- sprawa `aca3c520-040c-409c-8f19-0723ca18369a` — sprawa kontrolna na adres `support@danaco-core.pl`, stan `pending`;
- trzy nieopłacone sesje Stripe utworzone przy sprawdzaniu ścieżki płatności (wygasają samoczynnie po 24 godzinach).

Usunięcie spraw wymaga `wrangler d1`, do którego audyt nie ma dostępu. Konfiguracja serwerów, nginx, usług i sekretów **nie była zmieniana**.

*Danaco Core CRS v0.1.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE), Dariusz Naharnowicz*

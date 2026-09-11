---
name: ekancelaria-procedura-wdrozenia
description: >-
  Procedura wydania nowej wersji witryny e-kancelaria.app oraz Workera, spisana
  po czterech wdrozeniach wykonanych 02.09.2026. Zawiera kolejnosc krokow,
  kontrole powdrozeniowe i pulapki, ktore realnie wystapily. Dokument obiegu wewnetrznego.
product: Danaco Core CRS
version: v0.1.0
date: 02.09.2026
mark: Danaco Core CRS
---

# Procedura wdrozenia

## Witryna

> **Aktualizacja 10.09.2026 (scalenie repozytoriów):** ścieżki `/srv/danaco/e-kancelaria/aplikacja/…`
> i `/srv/danaco/e-kancelaria/serwis/…` nie istnieją. Źródła witryny: `/srv/danaco/e-kancelaria/aplikacja/`
> (repozytorium główne), wydania: `/srv/danaco/e-kancelaria/serwis/releases/`, dowiązania
> `serwis/current` i `serwis/prev`. Wydanie wykonuje skrypt `skrypty/wdroz-witryne.sh`.

Zrodla: `danaco-web:/srv/danaco/e-kancelaria/aplikacja` (repozytorium główne). Nigdy nie edytowac w `serwis/current` ani w `serwis/releases/*` — to katalogi wydan i zmiana przepadnie.

```bash
cd /srv/danaco/e-kancelaria
skrypty/wdroz-witryne.sh                          # podgląd kroków, niczego nie zmienia
skrypty/wdroz-witryne.sh --proba                  # budowa + instancja próbna 127.0.0.1:4001
skrypty/wdroz-witryne.sh --wykonaj <nazwa>        # wydanie serwis/releases/<data>-<nazwa>, plik WYDANIE z SHA
skrypty/wdroz-witryne.sh --wycofaj                # current -> prev, restart usługi
```

Zapis w gicie robic **przed** budowa, osobnym zapisem na kazda grupe zmian — skrypt odmawia wydania,
gdy `aplikacja/` ma niezapisane zmiany. Każde wydanie ma plik `WYDANIE` (commit, gałąź, czas UTC):
na produkcji zawsze wiadomo, który kod działa.

**Dwa pliki srodowiska, dwie role.** Zmienne `NEXT_PUBLIC_*` sa wtapiane w budowe ze `.env.production` w drzewie zrodel
(`/srv/danaco/e-kancelaria/aplikacja/.env.production` — m.in. `NEXT_PUBLIC_GOOGLE_ADS_ID`); zmienne serwerowe usluga
czyta w czasie dzialania z `/srv/danaco/e-kancelaria/serwis/.env.production` (`EnvironmentFile` jednostki). Nowa zmienna publiczna bez wpisu
w pliku zrodel nie trafi do wydania mimo poprawnego wpisu w pliku uslugi. Oba pliki poza gitem.

## Kontrola powdrozeniowa — lista zamknieta

```bash
sudo grep -ro "payment_method_types" /srv/danaco/e-kancelaria/serwis/current/.next/server/ | wc -l   # 0
/srv/danaco/pakiet-ekancelaria-cli/sprawdz.sh                                          # 12/12
curl -sS -o /dev/null -w "%{http_code}\n" https://e-kancelaria.app/silnik/stan          # 200
curl -sS -o /dev/null -w "%{http_code}\n" https://e-kancelaria.app/apple-icon           # 200
```

Do tego: tla i ikona w `public/` musza byc zgodne z plikami w `/srv/danaco/e-kancelaria/infrastruktura/statyczne` — nginx serwuje je **z pominieciem aplikacji**, wiec rozjazd jest niewidoczny w przegladarce. Blok `location /silnik/` i nadpisania obrazow w vhoscie sa czescia dzialajacej witryny; wdrozenie, ktore nadpisze vhost, przywroci bledy usuniete 01.09.

## Worker

Zrodla: `danaco-web:/srv/danaco/e-kancelaria/worker` (repozytorium główne; do 10.09.2026 osobne repozytorium w `~/naprawa-worker/lexai-worker`).
Zależności (`node_modules`) instaluje się w `worker/` przed pierwszym wdrożeniem: `npm ci`.

```bash
cd /srv/danaco/e-kancelaria/worker
npx tsc --noEmit
CLOUDFLARE_API_TOKEN=<token roboczy> \
CLOUDFLARE_ACCOUNT_ID=c3deb1c3e1edbbc79a9dc39dc470e5e3 \
  npx wrangler deploy
```

Wdrozenie Workera **nie koliduje** z wydaniem witryny — mozna je robic niezaleznie.

## Pulapki, ktore wystapily

1. **Proba na porcie 3999 potrafi pokazac stary proces.** Jesli poprzedni proces probny nie zostal ubity, `curl` trafia w niego i wynik jest mylacy. Ubijac **po PID** odczytanym z `ss -ltnp`; `pkill -f "PORT=3999"` trafia we wlasna sesje SSH i zrywa polaczenie w polowie wdrozenia. Rozstrzygajaca jest kontrola na produkcji, nie na porcie probnym.
2. **`wrangler deploy` nadpisuje zmienne jawne**, sekrety przezywaja. `SILNIK_TRYB` i `SILNIK_URL` zmieniac w `wrangler.toml`.
3. **Blok `routes` w kopii `wrangler.toml` jest wylaczony celowo** — produkcja stoi na domenie wlasnej. Nie odkomentowywac.
4. **Zmiana kontraktu miedzy Workerem a witryna idzie w dwoch krokach.** Najpierw luzniejsza strona, potem scislejsza. Przyklad z 02.09: wgrywanie plikow wymaga dzis istniejacej sprawy; wymog tokenu dostepu mozna dolozyc dopiero po wydaniu witryny, ktora ten token wysyla — odwrotna kolejnosc zerwalaby wgrywanie u wszystkich.
5. **Zgodnosc wyrenderowanych stron nie dowodzi zgodnosci zrodel.** Trasy API nie generuja HTML.

## Sprzatanie wydan

Kazde wdrozenie tworzy katalog w `serwis/releases/` po ~110-150 MB (z `node_modules`).
**Usuwanie wydań wymaga zgody Operatora** (decyzja z 10.09.2026: pozostałości usuwane wyłącznie
po osobnej zgodzie). Po jej uzyskaniu, gdy bieżące wydanie działa, usun posrednie — zachowujac cztery:

```bash
S=/srv/danaco/e-kancelaria/serwis
BIEZACE=$(readlink -f $S/current | xargs basename)
POPRZEDNIE=$(readlink -f $S/prev | xargs basename)
ZACHOWAJ="live $POPRZEDNIE $BIEZACE"
for d in $(ls -1 $S/releases/); do
  case " $ZACHOWAJ " in *" $d "*) ;; *) sudo rm -rf "$S/releases/$d";; esac
done
```

**`live` (29.07) nie usuwac nigdy** — to kanoniczny punkt powrotu sprzed wszystkich
zmian. Zostaw tez `prev`, biezace i jedno poprzednie wydanie.

## Wycofanie

```bash
cd /srv/danaco/e-kancelaria
skrypty/wdroz-witryne.sh --wycofaj                                   # current -> prev (poprzednie wydanie)
# stan sprzed wszystkich zmian (29.07):
sudo ln -sfn /srv/danaco/e-kancelaria/serwis/releases/live /srv/danaco/e-kancelaria/serwis/current
sudo systemctl restart e-kancelaria
```

Worker: `POST /accounts/<konto>/workers/scripts/lexai-worker/deployments` z identyfikatorem wersji. Wersje zapisane w `PRZEKAZANIE.md` § 8.

*Danaco Core CRS v0.1.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — Dariusz Naharnowicz*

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

Zrodla: `danaco-web:/srv/danaco/budowa-ekancelaria/e-kancelaria` (git). Nigdy nie edytowac w `/srv/e-kancelaria/current` ani w `releases/*` — to katalogi wydan i zmiana przepadnie.

```bash
cd /srv/danaco/budowa-ekancelaria/e-kancelaria
npx tsc --noEmit          # musi przejsc bez wyjscia
npm run kontrola:tokeny   # brama: wartosci wpisanych wprost nie moze przybywac
npm run build             # oczekiwane "Compiled successfully"

Z=/srv/danaco/budowa-ekancelaria/e-kancelaria
W=/srv/e-kancelaria/releases/$(date +%Y-%m-%d)-<nazwa>
sudo rm -rf "$W"; sudo mkdir -p "$W"
sudo cp -r "$Z/.next/standalone/." "$W/"
sudo mkdir -p "$W/.next"
sudo cp -r "$Z/.next/static" "$W/.next/static"
sudo cp -r "$Z/public" "$W/public"
sudo rm -f "$W/.env.production"          # zmienne podaje usluga, nie wydanie
sudo chown -R ekancelaria:ekancelaria "$W"

sudo ln -sfn "$W" /srv/e-kancelaria/current
sudo systemctl restart e-kancelaria
```

Zapis w gicie robic **przed** budowa, osobnym zapisem na kazda grupe zmian.

**Dwa pliki srodowiska, dwie role.** Zmienne `NEXT_PUBLIC_*` sa wtapiane w budowe ze `.env.production` w drzewie zrodel
(`/srv/danaco/budowa-ekancelaria/e-kancelaria/.env.production` — m.in. `NEXT_PUBLIC_GOOGLE_ADS_ID`); zmienne serwerowe usluga
czyta w czasie dzialania z `/srv/e-kancelaria/.env.production` (`EnvironmentFile` jednostki). Nowa zmienna publiczna bez wpisu
w pliku zrodel nie trafi do wydania mimo poprawnego wpisu w pliku uslugi. Oba pliki poza gitem.

## Kontrola powdrozeniowa — lista zamknieta

```bash
sudo grep -ro "payment_method_types" /srv/e-kancelaria/current/.next/server/ | wc -l   # 0
/srv/danaco/pakiet-ekancelaria-cli/sprawdz.sh                                          # 12/12
curl -sS -o /dev/null -w "%{http_code}\n" https://e-kancelaria.app/silnik/stan          # 200
curl -sS -o /dev/null -w "%{http_code}\n" https://e-kancelaria.app/apple-icon           # 200
```

Do tego: tla i ikona w `public/` musza byc zgodne z plikami w `/var/www/e-kancelaria-statyczne` — nginx serwuje je **z pominieciem aplikacji**, wiec rozjazd jest niewidoczny w przegladarce. Blok `location /silnik/` i nadpisania obrazow w vhoscie sa czescia dzialajacej witryny; wdrozenie, ktore nadpisze vhost, przywroci bledy usuniete 01.09.

## Worker

Zrodla: `danaco-web:~/naprawa-worker/lexai-worker` (git od 02.09.2026).

```bash
cd ~/naprawa-worker/lexai-worker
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

Kazde wdrozenie tworzy katalog w `releases/` po ~30-90 MB (z `node_modules`). Przy
serii wdrozen jednego dnia katalog rosnie do gigabajtow i puchnie kopia zapasowa.
Po potwierdzeniu, ze biezace wydanie dziala, usun posrednie — zachowujac cztery:

```bash
BIEZACE=$(sudo readlink /srv/e-kancelaria/current | xargs basename)
ZACHOWAJ="live prev $BIEZACE <jedno-poprzednie>"
for d in $(sudo ls -1 /srv/e-kancelaria/releases/); do
  case " $ZACHOWAJ " in *" $d "*) ;; *) sudo rm -rf "/srv/e-kancelaria/releases/$d";; esac
done
```

**`live` (29.07) nie usuwac nigdy** — to kanoniczny punkt powrotu sprzed wszystkich
zmian. Zostaw tez `prev`, biezace i jedno poprzednie wydanie.

## Wycofanie

```bash
sudo ln -sfn /srv/e-kancelaria/releases/live /srv/e-kancelaria/current   # stan z 29.07
sudo systemctl restart e-kancelaria
```

Worker: `POST /accounts/<konto>/workers/scripts/lexai-worker/deployments` z identyfikatorem wersji. Wersje zapisane w `PRZEKAZANIE.md` § 8.

*Danaco Core CRS v0.1.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — Dariusz Naharnowicz*

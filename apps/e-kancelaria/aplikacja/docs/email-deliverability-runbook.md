<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# Email Deliverability — Runbook

**Domain:** e-kancelaria.app
**Audit date:** 2026-05-30
**Owner:** Dariusz Naharnowicz

---

## Stan aktualny (30.05.2026 — sprawdzony przez `nslookup -type=TXT`)

| Rekord | Wartość | Status |
|---|---|---|
| **SPF** (`e-kancelaria.app` TXT) | `v=spf1 include:_spf.mx.cloudflare.net ~all` | 🔴 **Brak Resend** |
| **DMARC** (`_dmarc.e-kancelaria.app` TXT) | `v=DMARC1; p=none; rua=mailto:dnaharnowicz@naharnowicz.com.pl` | 🟡 monitor-only |
| **DKIM Resend** (`resend._domainkey...` TXT) | Wpisany, klucz publiczny RSA-1024 | ✅ OK |

**Diagnoza:** SPF nie autoryzuje Resend (główny dostawca emaili transakcyjnych dla naszego Workera).
Resend wysyła emaile z `no-reply@e-kancelaria.app`, ale otrzymujące serwery widzą:

- ✅ DKIM signature (Resend dokleja, walidacja OK przez `resend._domainkey`)
- ❌ SPF FAIL (envelope-from `bounces+...@resend.com` nie matchuje naszego SPF `_spf.mx.cloudflare.net`)
- 🟡 DMARC = `none` → przejdzie nawet z SPF fail, ALE...

**Konsekwencje:** Gmail/Outlook DOWNGRADE'ują reputation gdy SPF nie matchuje, nawet jeśli DKIM jest OK.
**Efekt biznesowy:** magic linki demo + receipts + abandonment recovery mogą trafiać do SPAM = `~15-30% utracona konwersja od skrzynki pocztowej`.

---

## P0 — DO ZROBIENIA NATYCHMIAST (10 min, Cloudflare DNS)

### Krok 1 — Zaktualizować SPF

W **Cloudflare DNS** → `e-kancelaria.app` → znajdź wpis TXT `@` z `v=spf1`:

**ZAMIENIĆ:**
```
v=spf1 include:_spf.mx.cloudflare.net ~all
```

**NA:**
```
v=spf1 include:_spf.mx.cloudflare.net include:_spf.resend.com ~all
```

> ℹ️ Limit SPF to 10 DNS lookups. Mamy obecnie 2 — bezpieczny margines.
> ℹ️ `~all` (softfail) zachowane — nie zmieniamy na `-all` jeszcze (zostawiamy ruch
> z forwarderów typu mailing list, dopóki DMARC w trybie monitorowania).

### Krok 2 — Weryfikacja po 5 minutach

```bash
nslookup -type=TXT e-kancelaria.app 8.8.8.8 | grep spf
# Powinno zwrócić: v=spf1 include:_spf.mx.cloudflare.net include:_spf.resend.com ~all
```

### Krok 3 — Test live

Wyślij testowy email przez Resend (np. demo-link na własny Gmail) i sprawdź w
„Original message" → `Received-SPF: pass` i `dmarc=pass`.

---

## P1 — DO ZROBIENIA W CIĄGU 14 DNI (po monitoring period)

### Krok 4 — Podnieś DMARC z `p=none` do `p=quarantine`

Po 7-14 dniach obserwacji DMARC reports (dostajesz je na
`dnaharnowicz@naharnowicz.com.pl`), jeśli widzisz że:
- 100% legitimate maili dostaje SPF/DKIM pass
- Wszystkie 3rd party (Stripe, GSC etc.) są autoryzowane przez SPF lub
  alignmentem DKIM

**Zaktualizuj DMARC TXT:**
```
v=DMARC1; p=quarantine; pct=25; rua=mailto:dnaharnowicz@naharnowicz.com.pl; sp=quarantine; adkim=r; aspf=r;
```

Co znaczy:
- `p=quarantine; pct=25` — kwarantanna dla **25%** failujących maili (postępne rolloutowanie)
- `sp=quarantine` — ta sama polityka dla subdomen
- `adkim=r; aspf=r` — relaxed alignment (matchuje subdomenę)

### Krok 5 — Pełna kwarantanna po kolejnych 14 dniach

```
v=DMARC1; p=quarantine; pct=100; rua=mailto:dnaharnowicz@naharnowicz.com.pl; sp=quarantine; adkim=r; aspf=r;
```

### Krok 6 — `p=reject` (cel docelowy)

Dopiero po 30+ dniach `p=quarantine` na 100% i ZERO regresji:

```
v=DMARC1; p=reject; rua=mailto:dnaharnowicz@naharnowicz.com.pl; sp=reject; adkim=r; aspf=r;
```

---

## P2 — Opcjonalne (po stabilizacji)

### DMARC Forensic Reports (`ruf=`)

Dostajesz pełne kopie failujących maili (debug):
```
v=DMARC1; p=reject; rua=mailto:..; ruf=mailto:dmarc-forensic@e-kancelaria.app; ...
```

⚠️ Niewiele serwerów ich wysyła (privacy concerns). Niski impact.

### BIMI (Brand Indicators for Message Identification)

Twoje logo wyświetla się obok nadawcy w Gmail/Yahoo. Wymaga:
1. DMARC `p=quarantine` lub `p=reject` na 100%
2. Verified Mark Certificate (VMC) — koszt ~1500 EUR/rok
3. Logo SVG w formacie BIMI

**ROI:** ~10% lift w open rate dla maili marketingowych. Niski priorytet dla
transakcyjnych emaili — ale warto rozważyć dla newslettera po dotarciu do 1000+
subskrybentów.

---

## Monitoring & alerts

### DMARC Aggregate Reports

Reports trafiają na `dnaharnowicz@naharnowicz.com.pl` jako XML.
**Tooling:**
- [Postmark DMARC Digests](https://dmarc.postmarkapp.com) — free, weekly digest
- [Dmarcian](https://dmarcian.com) — bardziej zaawansowane, free do 100 domen

### Sender Score / Reputation

- **Google Postmaster Tools** — [postmaster.google.com](https://postmaster.google.com/u/0/managedomains)
  Zarejestruj `e-kancelaria.app` żeby widzieć reputation w Gmailu (kluczowe — 65%+ klientów ma Gmail).
- **Microsoft SNDS** — [postmaster.live.com](https://postmaster.live.com) — dla Outlook/Hotmail.

### Alerts kiedy reagować

| Symptom | Akcja |
|---|---|
| Reputation w GPT spada poniżej 0,8 | Sprawdzić abuse rate, unsubscribe reasons |
| DMARC % SPF/DKIM pass spada poniżej 95% | Nowy provider wprowadzony bez autoryzacji? |
| Magic linki Reportowane jako spam | Sprawdzić treść, zmienić subject/preheader |

---

## Historia zmian

| Data | Zmiana | Kto |
|---|---|---|
| 2026-05-30 | Runbook utworzony, audyt początkowy | Audyt |
| TBD | Dodać `include:_spf.resend.com` do SPF | User |
| TBD | Podnieść DMARC do p=quarantine pct=25 | User |
| TBD | DMARC p=quarantine pct=100 | User |
| TBD | DMARC p=reject | User |

---

## Test checklist po każdej zmianie DNS

- [ ] `nslookup -type=TXT e-kancelaria.app 8.8.8.8` — wartość się propagowała?
- [ ] [mxtoolbox.com/SuperTool.aspx](https://mxtoolbox.com/SuperTool.aspx?action=spf%3Ae-kancelaria.app) — SPF parser bez błędów?
- [ ] [dmarcian.com/dmarc-inspector](https://dmarcian.com/dmarc-inspector/?domain=e-kancelaria.app) — DMARC syntax OK?
- [ ] Wyślij testowy email demo-link na osobiste konto Gmail
- [ ] Otwórz „Original" → SPF pass, DKIM pass, DMARC pass?

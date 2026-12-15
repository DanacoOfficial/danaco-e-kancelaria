# e-kancelaria.app: Przegląd architektury

Schemat pokazuje główne części produktu i kierunek żądań. Pomija hosty, adresy i szczegóły realizacji. Opis części zawiera [wersja angielska](architecture.md).

```mermaid
flowchart LR
    U([Użytkownik])
    C0["Witryna"]
    C1["Zaplecze brzegowe"]
    C2["Analiza"]
    C3["Dane prawne"]
    C4["Dokumenty"]
    U --> C0
    C0 --> C1
    C0 --> C2
    C0 --> C3
    C0 --> C4
```

Części produktu:

- Witryna
- Zaplecze brzegowe
- Analiza
- Dane prawne
- Dokumenty

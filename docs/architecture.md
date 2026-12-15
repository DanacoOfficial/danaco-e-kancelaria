# e-kancelaria.app: Architecture overview

The diagram shows the main parts of the product and the direction of requests. It omits hosts, addresses and implementation details.

```mermaid
flowchart LR
    U([User])
    C0["Website<br/><small>case wizard, payments, documents</small>"]
    C1["Edge backend<br/><small>cases, accounts, products, retention</small>"]
    C2["Analysis<br/><small>LexAI Pro and LexArena engines</small>"]
    C3["Law data<br/><small>Danaco LEX and LEX Institutions</small>"]
    C4["Documents<br/><small>PDF generator</small>"]
    U --> C0
    C0 --> C1
    C0 --> C2
    C0 --> C3
    C0 --> C4
```

| Part | Role |
|---|---|
| Website | case wizard, payments, documents |
| Edge backend | cases, accounts, products, retention |
| Analysis | LexAI Pro and LexArena engines |
| Law data | Danaco LEX and LEX Institutions |
| Documents | PDF generator |

// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Reguła druku ukrywa .fixed i [role="dialog"], więc kopia dokumentu idzie na czas druku do kontenera w <body>.

export const ID_DRUKU = "druk-dokumentu-prawnego";

export const STYL_DRUKU = `
@media screen { #${ID_DRUKU} { display: none !important; } }
@media print {
  body > *:not(#${ID_DRUKU}) { display: none !important; }
  #${ID_DRUKU} { display: block !important; position: static !important; }
  #${ID_DRUKU} * { overflow: visible !important; max-height: none !important; height: auto !important; }
}
`;

export function drukujWezel(wezel: HTMLElement, dokument: Document = document, okno: Window = window): void {
  dokument.getElementById(ID_DRUKU)?.remove();
  const kontener = dokument.createElement("div");
  kontener.id = ID_DRUKU;
  kontener.appendChild(wezel.cloneNode(true));
  const styl = dokument.createElement("style");
  styl.textContent = STYL_DRUKU;
  dokument.head.appendChild(styl);
  dokument.body.appendChild(kontener);
  const sprzatnij = () => {
    kontener.remove();
    styl.remove();
    okno.removeEventListener("afterprint", sprzatnij);
  };
  okno.addEventListener("afterprint", sprzatnij);
  okno.print();
}

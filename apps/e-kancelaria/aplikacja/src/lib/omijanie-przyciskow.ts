// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Pływające elementy (czat, „na górę”) ustępują przyciskom kreatora i kasy (decyzja właściciela z 09.10.2026).

export const SELEKTOR_CHRONIONYCH =
  "[data-czat-omija] :is(button, a[href], input, select, textarea, label, [role='button'])";

type Prostokat = Pick<DOMRect, "left" | "right" | "top" | "bottom" | "width" | "height">;

export function czyNachodzi(obszary: Prostokat[], chronione: Prostokat[], odstep = 8): boolean {
  return obszary.some((o) => o.width > 0 && o.height > 0 && chronione.some((c) =>
    c.width > 0 && c.height > 0 &&
    c.left < o.right + odstep && c.right > o.left - odstep &&
    c.top < o.bottom + odstep && c.bottom > o.top - odstep));
}

export function prostokatyChronionych(): DOMRect[] {
  return [...document.querySelectorAll<HTMLElement>(SELEKTOR_CHRONIONYCH)].map((el) => el.getBoundingClientRect());
}

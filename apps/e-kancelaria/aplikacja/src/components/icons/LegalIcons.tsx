// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Custom SVG icons for legal context — sygnatura wizualna marki.
 *
 * Trzy ikony:
 * - ParagraphIcon (§) — symbol paragrafu, dla sekcji prawnych / KC / KPC
 * - StampIcon — stylizowana pieczęć urzędowa
 * - JusticeIcon — uproszczona Temida (waga sprawiedliwości)
 *
 * Wszystkie używają `currentColor` więc można je stylować Tailwindem (`text-...`).
 * Domyślne strokeWidth 1.5 pasuje do lucide-react style.
 *
 * Interfejs zgodny z lucide-react — można używać wymiennie.
 */

import * as React from "react";

export interface IconProps extends React.SVGProps<SVGSVGElement> {
  size?: number | string;
  strokeWidth?: number;
  "aria-label"?: string;
}

const DEFAULT_SIZE = 24;
const DEFAULT_STROKE = 1.5;

function withDefaults<T extends IconProps>(props: T) {
  const { size = DEFAULT_SIZE, strokeWidth = DEFAULT_STROKE, ...rest } = props;
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": props["aria-label"] ? undefined : true,
    role: props["aria-label"] ? "img" : undefined,
    ...rest,
  };
}

/**
 * ParagraphIcon — klasyczny symbol paragrafu §.
 * Stylizowany na wzór polskich druków prawnych.
 */
export function ParagraphIcon(props: IconProps) {
  return (
    <svg {...withDefaults(props)}>
      <path d="M14.5 5.5c0-1.38-1.12-2.5-2.5-2.5-1.93 0-3.5 1.57-3.5 3.5 0 1.38 1.12 2.5 2.5 2.5 1.38 0 2.5 1.12 2.5 2.5 0 1.38-1.12 2.5-2.5 2.5" />
      <path d="M9.5 18.5c0 1.38 1.12 2.5 2.5 2.5 1.93 0 3.5-1.57 3.5-3.5 0-1.38-1.12-2.5-2.5-2.5-1.38 0-2.5-1.12-2.5-2.5" />
    </svg>
  );
}

/**
 * StampIcon — stylizowana pieczęć urzędowa.
 * Okrągła z wewnętrzną gwiazdą/ozdobnikiem, sugerująca autentykę.
 */
export function StampIcon(props: IconProps) {
  return (
    <svg {...withDefaults(props)}>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="6" />
      <path d="M12 7v10" />
      <path d="M7 12h10" />
      <path d="M8.5 8.5l7 7" />
      <path d="M15.5 8.5l-7 7" />
    </svg>
  );
}

/**
 * JusticeIcon — uproszczona Temida (waga sprawiedliwości).
 * Pionowy słup z poprzecznicą i dwiema szalami.
 */
export function JusticeIcon(props: IconProps) {
  return (
    <svg {...withDefaults(props)}>
      {/* Podstawa */}
      <path d="M6 21h12" />
      {/* Słup */}
      <path d="M12 21V6" />
      {/* Poprzecznica */}
      <path d="M5 8h14" />
      {/* Lewa szala — trójkąt */}
      <path d="M5 8l-2 5h6l-2-5" />
      {/* Prawa szala */}
      <path d="M19 8l-2 5h6l-2-5" />
      {/* Węzeł na szczycie */}
      <circle cx="12" cy="5" r="1.5" />
    </svg>
  );
}

/**
 * GavelIcon — młotek sędziowski (alternatywa dla lucide Gavel, bardziej prawniczy styl).
 */
export function GavelIcon(props: IconProps) {
  return (
    <svg {...withDefaults(props)}>
      {/* Rękojeść */}
      <path d="M15 5l-8 8" />
      {/* Głowica młotka */}
      <rect x="14" y="2" width="7" height="6" rx="1" transform="rotate(45 17.5 5)" />
      {/* Rezonator podstawa */}
      <path d="M4 20h10" />
      <rect x="6" y="16" width="6" height="4" rx="0.5" />
    </svg>
  );
}

/**
 * ScrollIcon — zwinięty zwój / dokument procesowy (wygląd klasycznego pergaminu).
 */
export function ScrollIcon(props: IconProps) {
  return (
    <svg {...withDefaults(props)}>
      <path d="M8 3h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2h13" />
      <path d="M8 3v14" />
      <path d="M3 17a2 2 0 0 1 2-2h3" />
      <path d="M12 8h5" />
      <path d="M12 12h5" />
    </svg>
  );
}

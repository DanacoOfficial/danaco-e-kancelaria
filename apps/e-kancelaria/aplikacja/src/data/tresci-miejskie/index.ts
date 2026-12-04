// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { TresciTematu } from "./typ";
import { TRESCI as ROZWOD } from "./rozwod";
import { TRESCI as ALIMENTY } from "./alimenty";
import { TRESCI as NAKAZ_ZAPLATY } from "./nakaz-zaplaty";
import { TRESCI as WINDYKACJA } from "./windykacja";
import { TRESCI as PRAWO_PRACY } from "./prawo-pracy";
import { TRESCI as SPADKI } from "./spadki";
import { TRESCI as PISMA_PROCESOWE } from "./pisma-procesowe";

/** Klucz: slug tematu z src/data/topics.ts. */
export const TRESCI_MIEJSKIE: Record<string, TresciTematu> = {
  "rozwod": ROZWOD,
  "alimenty": ALIMENTY,
  "nakaz-zaplaty": NAKAZ_ZAPLATY,
  "windykacja": WINDYKACJA,
  "prawo-pracy": PRAWO_PRACY,
  "spadki": SPADKI,
  "pisma-procesowe": PISMA_PROCESOWE,
};

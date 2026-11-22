// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { defineConfig } from "vitest/config";

// Testy Workera biegną w Node bez sieci: D1 na node:sqlite (schemat produkcji
// z test/schemat-d1-production.sql), fetch podmieniony w test/mocks.ts.
export default defineConfig({
  test: {
    environment: "node",
    include: ["test/**/*.test.ts"],
    restoreMocks: true,
    // Dzienniki Workera (console.log) tylko przy nieudanym teście.
    silent: "passed-only",
  },
});

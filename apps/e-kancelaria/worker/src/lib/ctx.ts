// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/** Część ExecutionContext, której potrzebują handlery: przekazywana jawnie, nie przez env. */
export type KontekstWykonania = Pick<ExecutionContext, "waitUntil">;

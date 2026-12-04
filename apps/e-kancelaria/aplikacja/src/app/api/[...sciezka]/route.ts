// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { NextResponse } from "next/server";

// Trasa zbiorcza dla nieistniejacych adresow /api/*: klienci API dostaja JSON 404,
// nie strone HTML „Nie znaleziono strony” (04.09.2026). Trasy statyczne maja pierwszenstwo.
function nieZnaleziono() {
  return NextResponse.json({ error: "Nie znaleziono", status: 404 }, { status: 404 });
}
export const GET = nieZnaleziono;
export const POST = nieZnaleziono;
export const PUT = nieZnaleziono;
export const PATCH = nieZnaleziono;
export const DELETE = nieZnaleziono;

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

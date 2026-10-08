import { describe, expect, it } from "vitest";
import { decyzjaAdministratora } from "./admin";

const ROZRUCH = ["szef@example.pl"];

describe("decyzjaAdministratora (SEC-07)", () => {
  it("adres z listy rozruchowej z jawną rolą klienta nie dostaje administracji", () => {
    expect(decyzjaAdministratora({ email: "szef@example.pl", rola: "klient" }, ROZRUCH)).toBeNull();
  });

  it("rola admin w bazie daje dostęp niezależnie od listy", () => {
    expect(decyzjaAdministratora({ email: "Inny@Example.pl", rola: "admin" }, ROZRUCH)).toBe("inny@example.pl");
  });

  it("lista rozruchowa działa tylko dla konta bez roli w odpowiedzi", () => {
    expect(decyzjaAdministratora({ email: "szef@example.pl" }, ROZRUCH)).toBe("szef@example.pl");
    expect(decyzjaAdministratora({ email: "obcy@example.pl" }, ROZRUCH)).toBeNull();
  });

  it("odpowiedź bez adresu odmawia", () => {
    expect(decyzjaAdministratora({ rola: "admin" }, ROZRUCH)).toBeNull();
  });
});

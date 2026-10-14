import { describe, expect, it } from "vitest";
import { kluczDoSegmentu, segmentDoKlucza } from "./przepisy-proxy";

describe("klucz aktu w adresie", () => {
  it("tylda wraca do ukośnika, kodowanie procentowe jest zdejmowane", () => {
    expect(segmentDoKlucza(kluczDoSegmentu("DU/2023/1610"))).toBe("DU/2023/1610");
    expect(segmentDoKlucza("K%C5%BCH")).toBe("KżH");
  });

  it("samotny znak procentu nie rzuca URIError (wcześniej 500 strony aktu i zapisu LEX)", () => {
    expect(() => segmentDoKlucza("KC%")).not.toThrow();
    expect(segmentDoKlucza("KC%")).toBe("KC%");
    expect(segmentDoKlucza("%E0%A4%A~1")).toBe("%E0%A4%A/1");
  });
});

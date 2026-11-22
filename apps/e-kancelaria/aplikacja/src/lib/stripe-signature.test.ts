// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, it, expect } from "vitest";
import {
  verifyStripeSignature,
  generateStripeSignatureForTest,
  TOLERANCJA_PODPISU_S,
} from "./stripe-signature";

const TEST_SECRET = "whsec_test_abcdef1234567890abcdef1234567890abcdef12";
const TEST_PAYLOAD = '{"id":"evt_123","type":"checkout.session.completed"}';

describe("verifyStripeSignature", () => {
  describe("prawidlowe podpisy", () => {
    it("weryfikuje poprawny podpis", () => {
      const sig = generateStripeSignatureForTest(TEST_PAYLOAD, TEST_SECRET);
      expect(verifyStripeSignature(TEST_PAYLOAD, sig, TEST_SECRET)).toBe(true);
    });

    it("weryfikuje podpis z wielokrotnymi v1 (retry scenario)", () => {
      const ts = Math.floor(Date.now() / 1000);
      const validSig = generateStripeSignatureForTest(TEST_PAYLOAD, TEST_SECRET, ts);
      const sigMatch = validSig.match(/v1=([a-f0-9]+)/);
      const extractedSig = sigMatch![1];
      // Dodaj dodatkowy invalid v1 — powinien i tak przejść bo jeden jest OK
      const multiSig = `t=${ts},v1=invalid123,v1=${extractedSig}`;
      expect(verifyStripeSignature(TEST_PAYLOAD, multiSig, TEST_SECRET, ts)).toBe(true);
    });
  });

  describe("odrzucanie nieprawidlowych", () => {
    it("odrzuca poprawny podpis starszy niz tolerancja (powtorka)", () => {
      const stary = Math.floor(Date.now() / 1000) - 600;
      const sig = generateStripeSignatureForTest(TEST_PAYLOAD, TEST_SECRET, stary);
      expect(verifyStripeSignature(TEST_PAYLOAD, sig, TEST_SECRET)).toBe(false);
    });

    it("przyjmuje podpis w granicy tolerancji", () => {
      const ts = Math.floor(Date.now() / 1000) - 120;
      const sig = generateStripeSignatureForTest(TEST_PAYLOAD, TEST_SECRET, ts);
      expect(verifyStripeSignature(TEST_PAYLOAD, sig, TEST_SECRET)).toBe(true);
    });

    it("odrzuca pusty header", () => {
      expect(verifyStripeSignature(TEST_PAYLOAD, "", TEST_SECRET)).toBe(false);
    });

    it("odrzuca header bez t=", () => {
      expect(verifyStripeSignature(TEST_PAYLOAD, "v1=abc", TEST_SECRET)).toBe(false);
    });

    it("odrzuca header bez v1=", () => {
      expect(verifyStripeSignature(TEST_PAYLOAD, "t=12345", TEST_SECRET)).toBe(false);
    });

    it("odrzuca niepoprawny podpis", () => {
      const fakeSig = "t=1700000000,v1=0000000000000000000000000000000000000000000000000000000000000000";
      expect(verifyStripeSignature(TEST_PAYLOAD, fakeSig, TEST_SECRET)).toBe(false);
    });

    it("odrzuca podpis z innym secretem", () => {
      const sig = generateStripeSignatureForTest(TEST_PAYLOAD, TEST_SECRET);
      expect(verifyStripeSignature(TEST_PAYLOAD, sig, "whsec_DIFFERENT")).toBe(false);
    });

    it("odrzuca podpis dla zmienionego payload (tampering)", () => {
      const sig = generateStripeSignatureForTest(TEST_PAYLOAD, TEST_SECRET);
      const tampered = TEST_PAYLOAD.replace("evt_123", "evt_HACKED");
      expect(verifyStripeSignature(tampered, sig, TEST_SECRET)).toBe(false);
    });

    it("odrzuca podpis o zlej dlugosci (different length than expected)", () => {
      // Krótszy niż hex hash
      const shortSig = "t=1700000000,v1=short";
      expect(verifyStripeSignature(TEST_PAYLOAD, shortSig, TEST_SECRET)).toBe(false);
    });

    it("odrzuca zepsuty format headera", () => {
      expect(verifyStripeSignature(TEST_PAYLOAD, "zupelnie losowy tekst", TEST_SECRET)).toBe(false);
      expect(verifyStripeSignature(TEST_PAYLOAD, "=,=,", TEST_SECRET)).toBe(false);
    });
  });

  describe("edge cases parsera", () => {
    it("ignoruje nieznane klucze (np. v0=)", () => {
      const ts = Math.floor(Date.now() / 1000);
      const validSig = generateStripeSignatureForTest(TEST_PAYLOAD, TEST_SECRET, ts);
      const sigMatch = validSig.match(/v1=([a-f0-9]+)/);
      const extractedSig = sigMatch![1];
      const headerWithNoise = `t=${ts},v0=legacy_sig,v1=${extractedSig}`;
      expect(verifyStripeSignature(TEST_PAYLOAD, headerWithNoise, TEST_SECRET, ts)).toBe(true);
    });

    it("obsluguje podpis z = w wartosci (jesli sig zawiera =)", () => {
      // Pierwszy = wyznacza klucz/wartość, reszta jest częścią wartości
      const ts = Math.floor(Date.now() / 1000);
      const validSig = generateStripeSignatureForTest(TEST_PAYLOAD, TEST_SECRET, ts);
      expect(verifyStripeSignature(TEST_PAYLOAD, validSig, TEST_SECRET, ts)).toBe(true);
    });
  });
});

describe("tolerancja czasu podpisu", () => {
  const ts = 1700000000;
  const sig = generateStripeSignatureForTest(TEST_PAYLOAD, TEST_SECRET, ts);

  it("przyjmuje podpis w granicy tolerancji", () => {
    expect(verifyStripeSignature(TEST_PAYLOAD, sig, TEST_SECRET, ts + TOLERANCJA_PODPISU_S)).toBe(true);
    expect(verifyStripeSignature(TEST_PAYLOAD, sig, TEST_SECRET, ts - TOLERANCJA_PODPISU_S)).toBe(true);
  });

  it("odrzuca odtworzone stare zdarzenie", () => {
    expect(verifyStripeSignature(TEST_PAYLOAD, sig, TEST_SECRET, ts + TOLERANCJA_PODPISU_S + 1)).toBe(false);
  });

  it("odrzuca znacznik czasu z przyszłości", () => {
    expect(verifyStripeSignature(TEST_PAYLOAD, sig, TEST_SECRET, ts - TOLERANCJA_PODPISU_S - 1)).toBe(false);
  });

  it("odrzuca nieliczbowy znacznik czasu", () => {
    const zly = sig.replace(`t=${ts}`, "t=abc");
    expect(verifyStripeSignature(TEST_PAYLOAD, zly, TEST_SECRET, ts)).toBe(false);
  });
});

describe("generateStripeSignatureForTest", () => {
  it("generuje prawidlowy format t=X,v1=Y", () => {
    const sig = generateStripeSignatureForTest(TEST_PAYLOAD, TEST_SECRET);
    expect(sig).toMatch(/^t=\d+,v1=[a-f0-9]+$/);
  });

  it("uzywa podanego timestampu", () => {
    const sig = generateStripeSignatureForTest(TEST_PAYLOAD, TEST_SECRET, 1234567890);
    expect(sig).toMatch(/^t=1234567890,v1=/);
  });

  it("generuje rozne podpisy dla roznych payloadow", () => {
    const ts = 1700000000;
    const sig1 = generateStripeSignatureForTest("payload1", TEST_SECRET, ts);
    const sig2 = generateStripeSignatureForTest("payload2", TEST_SECRET, ts);
    expect(sig1).not.toBe(sig2);
  });

  it("generuje rozne podpisy dla roznych secretow", () => {
    const ts = 1700000000;
    const sig1 = generateStripeSignatureForTest(TEST_PAYLOAD, "secret1", ts);
    const sig2 = generateStripeSignatureForTest(TEST_PAYLOAD, "secret2", ts);
    expect(sig1).not.toBe(sig2);
  });
});

// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, it, expect } from "vitest";
import {
  breadcrumbSchema,
  articleSchema,
  faqPageSchema,
  localBusinessSchema,
  jsonLdString,
} from "./schema";

describe("breadcrumbSchema", () => {
  it("generuje BreadcrumbList z pozycjami", () => {
    const s = breadcrumbSchema([
      { name: "Start", url: "/" },
      { name: "Porady", url: "/porady" },
    ]);
    expect(s["@type"]).toBe("BreadcrumbList");
    expect(s.itemListElement).toHaveLength(2);
    expect(s.itemListElement[0].position).toBe(1);
    expect(s.itemListElement[1].position).toBe(2);
    expect(s.itemListElement[0].name).toBe("Start");
  });

  it("dodaje SITE_URL do relatywnych URL", () => {
    const s = breadcrumbSchema([{ name: "X", url: "/x" }]);
    expect(s.itemListElement[0].item).toMatch(/^https?:\/\//);
  });

  it("nie zmienia absolutnych URL", () => {
    const s = breadcrumbSchema([
      { name: "Ext", url: "https://example.com/foo" },
    ]);
    expect(s.itemListElement[0].item).toBe("https://example.com/foo");
  });

  it("obsluguje pusta liste", () => {
    const s = breadcrumbSchema([]);
    expect(s.itemListElement).toEqual([]);
  });

  it("ma @context schema.org", () => {
    const s = breadcrumbSchema([{ name: "x", url: "/x" }]);
    expect(s["@context"]).toBe("https://schema.org");
  });
});

describe("articleSchema", () => {
  const baseInput = {
    headline: "Test Article",
    description: "Desc",
    url: "/porady/test",
    datePublished: "2026-01-01T00:00:00+00:00",
    dateModified: "2026-01-02T00:00:00+00:00",
  };

  it("generuje Article z wymaganymi polami", () => {
    const s = articleSchema(baseInput);
    expect(s["@type"]).toBe("Article");
    expect(s.headline).toBe("Test Article");
    expect(s.datePublished).toBe(baseInput.datePublished);
    expect(s.dateModified).toBe(baseInput.dateModified);
  });

  it("domyslny author to Zespół e-kancelaria.app", () => {
    const s = articleSchema(baseInput);
    expect(s.author.name).toBe("Zespół e-kancelaria.app");
    expect(s.author["@type"]).toBe("Organization");
  });

  it("pozwala nadpisac authorName", () => {
    const s = articleSchema({ ...baseInput, authorName: "Jan Kowalski" });
    expect(s.author.name).toBe("Jan Kowalski");
  });

  it("mainEntityOfPage ma URL", () => {
    const s = articleSchema(baseInput);
    expect(s.mainEntityOfPage["@type"]).toBe("WebPage");
    expect(s.mainEntityOfPage["@id"]).toContain("/porady/test");
  });

  it("domyslny image to og-image.png", () => {
    const s = articleSchema(baseInput);
    expect(s.image).toContain("og-image.png");
  });

  it("pozwala nadpisac image", () => {
    const s = articleSchema({ ...baseInput, image: "https://example.com/x.jpg" });
    expect(s.image).toBe("https://example.com/x.jpg");
  });
});

describe("faqPageSchema", () => {
  it("generuje FAQPage z listą pytań", () => {
    const s = faqPageSchema([
      { question: "Q1?", answer: "A1" },
      { question: "Q2?", answer: "A2" },
    ]);
    expect(s["@type"]).toBe("FAQPage");
    expect(s.mainEntity).toHaveLength(2);
    expect(s.mainEntity[0]["@type"]).toBe("Question");
    expect(s.mainEntity[0].name).toBe("Q1?");
    expect(s.mainEntity[0].acceptedAnswer["@type"]).toBe("Answer");
    expect(s.mainEntity[0].acceptedAnswer.text).toBe("A1");
  });

  it("obsluguje pusta liste", () => {
    const s = faqPageSchema([]);
    expect(s.mainEntity).toEqual([]);
  });
});

describe("localBusinessSchema", () => {
  const base = {
    cityName: "Warszawa",
    cityUrl: "/miasta/warszawa",
    serviceType: "Pomoc prawna",
    description: "Analiza prawna online",
  };

  it("generuje LocalBusiness (lokalna obecność, oddzielona od globalnego LegalService)", () => {
    const s = localBusinessSchema(base);
    // Celowo Service, nie LocalBusiness: platforma nie ma placowki w kazdym
    // miescie, a adres z Cieszyna przy 120 stronach bylby falszywym sygnalem.
    expect(s["@type"]).toBe("Service");
    expect(s.name).toContain("Warszawa");
    expect(s.serviceType).toBe("Pomoc prawna");
  });

  it("dodaje GeoCoordinates gdy podane lat/lng", () => {
    const s = localBusinessSchema({ ...base, latitude: 52.22, longitude: 21.01 });
    const areaServed = s.areaServed as {
      "@type": string;
      name: string;
      geo?: { "@type": string; latitude: number; longitude: number };
    };
    expect(areaServed.geo).toBeDefined();
    expect(areaServed.geo?.latitude).toBe(52.22);
    expect(areaServed.geo?.longitude).toBe(21.01);
  });

  it("nie dodaje geo gdy brak koordynatow", () => {
    const s = localBusinessSchema(base);
    const areaServed = s.areaServed as { geo?: unknown };
    expect(areaServed.geo).toBeUndefined();
  });

  it("ma priceRange i openingHours 24/7", () => {
    const s = localBusinessSchema(base);
    expect(s.priceRange).toContain("149");
    expect(s.openingHoursSpecification.opens).toBe("00:00");
    expect(s.openingHoursSpecification.dayOfWeek).toHaveLength(7);
  });

  it("availableLanguage to pl", () => {
    const s = localBusinessSchema(base);
    expect(s.availableLanguage).toBe("pl");
  });
});

describe("jsonLdString", () => {
  it("serializuje obiekt do JSON string", () => {
    const result = jsonLdString({ a: 1, b: "test" });
    expect(result).toBe('{"a":1,"b":"test"}');
  });

  it("obsluguje zagniezdzone obiekty", () => {
    const result = jsonLdString({ nested: { deep: true } });
    expect(result).toContain("deep");
    expect(JSON.parse(result)).toEqual({ nested: { deep: true } });
  });
});

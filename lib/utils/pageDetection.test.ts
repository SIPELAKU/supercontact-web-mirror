import { describe, expect, it } from "vitest";
import { id } from "@/lib/constants/i18n/id";
import { MAX_PAGE_URLS, pageMarkerConflict, pageUrlError, toPageDetectionMode } from "./pageDetection";

describe("toPageDetectionMode", () => {
  it("keeps the known modes", () => {
    expect(toPageDetectionMode("off")).toBe("off");
    expect(toPageDetectionMode("url")).toBe("url");
  });

  it("reads absent (older API) or unknown values as off", () => {
    expect(toPageDetectionMode(undefined)).toBe("off");
    expect(toPageDetectionMode("element")).toBe("off");
  });
});

describe("pageUrlError", () => {
  const url = "https://kreasiweb.id/layanan/paket-ecommerce?utm_source=ig";

  it("accepts a full URL with its query", () => {
    expect(pageUrlError(url, [])).toBeNull();
    expect(pageUrlError(`  ${url}  `, [])).toBeNull();
  });

  it("asks for the full URL", () => {
    expect(pageUrlError("kreasiweb.id/layanan", [])).toMatch(/full URL/);
    expect(pageUrlError("https://kreasi web.id", [])).toMatch(/full URL/);
    expect(pageUrlError("", [])).toMatch(/Enter a URL/);
  });

  it("treats a different query as a different URL, but rejects the same one twice", () => {
    const plain = "https://kreasiweb.id/layanan/paket-ecommerce";
    expect(pageUrlError(plain, [url])).toBeNull();
    expect(pageUrlError(url, [url])).toMatch(/already on this article/);
  });

  it("stops at the maximum", () => {
    const full = Array.from({ length: MAX_PAGE_URLS }, (_, i) => `https://a.id/p${i}`);
    expect(pageUrlError("https://a.id/new", full)).toMatch(/at most/);
  });

  it("speaks the language given", () => {
    const text = id.knowledgeEditor.pageUrls.errors;
    expect(pageUrlError("", [], text)).toBe("Masukkan URL.");
    expect(pageUrlError(url, [url], text)).toBe("URL ini sudah ada di artikel ini.");
    const full = Array.from({ length: MAX_PAGE_URLS }, (_, i) => `https://a.id/p${i}`);
    expect(pageUrlError("https://a.id/new", full, text)).toBe(`Satu artikel maksimal punya ${MAX_PAGE_URLS} URL.`);
  });
});

describe("pageMarkerConflict", () => {
  it("reads the BE's 409 details", () => {
    const err = {
      error: {
        details: {
          reason: "page_marker_taken",
          mode: "url",
          value: "https://a.id/p",
          article_id: "9",
          article_title: "Paket Website eCommerce",
        },
      },
    };
    expect(pageMarkerConflict(err)).toEqual({
      mode: "url",
      value: "https://a.id/p",
      articleId: "9",
      articleTitle: "Paket Website eCommerce",
    });
  });

  it("ignores any other error", () => {
    expect(pageMarkerConflict({ error: { details: { reason: "unfilled_placeholders" } } })).toBeNull();
    expect(pageMarkerConflict(new Error("x"))).toBeNull();
    expect(pageMarkerConflict(null)).toBeNull();
  });
});

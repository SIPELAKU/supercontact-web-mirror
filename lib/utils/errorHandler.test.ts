import { afterEach, describe, expect, it } from "vitest";
import { getErrorMessage, setErrorLanguage } from "./errorHandler";

describe("the fallback message", () => {
  afterEach(() => setErrorLanguage("en"));

  it("is English until the app's language is set, then follows it", () => {
    expect(getErrorMessage(null)).toBe("An error occurred");
    setErrorLanguage("id");
    expect(getErrorMessage(null)).toBe("Terjadi kesalahan");
    expect(getErrorMessage(new Error("GET /x failed (500)"))).toBe("Terjadi kesalahan");
    setErrorLanguage("en");
    expect(getErrorMessage(null)).toBe("An error occurred");
  });

  it("never replaces the API's message or a caller's own fallback", () => {
    setErrorLanguage("id");
    expect(getErrorMessage({ data: { detail: "Email already used" } })).toBe("Email already used");
    expect(getErrorMessage(null, "Custom fallback")).toBe("Custom fallback");
  });
});

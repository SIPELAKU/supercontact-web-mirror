import { describe, expect, it } from "vitest";
import {
  CONTACT_SOURCES,
  contactSourceLabel,
  contactSourceOptions,
  contactSourceQuery,
} from "./contact-source";
import { id } from "./i18n/id";

describe("contactSourceLabel", () => {
  it("labels every API value", () => {
    expect(contactSourceLabel("web_widget")).toBe("Web Widget");
    expect(contactSourceLabel("crm_company")).toBe("Company");
    expect(contactSourceLabel("wa_marketing")).toBe("WA Marketing");
  });

  it("reads a contact without a source as Unknown", () => {
    expect(contactSourceLabel(null)).toBe("Unknown");
    expect(contactSourceLabel(undefined)).toBe("Unknown");
    expect(contactSourceLabel("")).toBe("Unknown");
  });

  it("shows a value this build does not know yet as-is", () => {
    expect(contactSourceLabel("tiktok")).toBe("tiktok");
    expect(contactSourceLabel("tiktok", id.contacts.sources)).toBe("tiktok");
  });

  it("labels in Indonesian with t.contacts.sources", () => {
    expect(contactSourceLabel("ticket", id.contacts.sources)).toBe("Tiket");
    expect(contactSourceLabel("crm_company", id.contacts.sources)).toBe("Perusahaan");
    expect(contactSourceLabel(null, id.contacts.sources)).toBe("Tidak diketahui");
  });
});

describe("contactSourceOptions", () => {
  it("offers the 14 API sources plus Unknown, last", () => {
    const options = contactSourceOptions();
    expect(CONTACT_SOURCES).toHaveLength(14);
    expect(options).toHaveLength(15);
    expect(options[0]).toEqual({ value: "manual", label: "Manual" });
    expect(options.at(-1)).toEqual({ value: "unknown", label: "Unknown" });
  });

  it("keeps the API values in Indonesian, only the labels change", () => {
    const options = contactSourceOptions(id.contacts.sources);
    expect(options.map((o) => o.value)).toEqual(contactSourceOptions().map((o) => o.value));
    expect(options.at(-1)).toEqual({ value: "unknown", label: "Tidak diketahui" });
  });
});

describe("contactSourceQuery", () => {
  it("joins several picks with commas (the API ORs them)", () => {
    expect(contactSourceQuery(["web_widget", "whatsapp"])).toBe("web_widget,whatsapp");
  });

  it("reads ONE pick restored from the URL, which arrives as a plain string", () => {
    expect(contactSourceQuery("unknown")).toBe("unknown");
  });

  it("is undefined when nothing is picked", () => {
    expect(contactSourceQuery(undefined)).toBeUndefined();
    expect(contactSourceQuery([])).toBeUndefined();
    expect(contactSourceQuery("")).toBeUndefined();
    expect(contactSourceQuery(["", ""])).toBeUndefined();
  });
});

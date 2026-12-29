import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { NOTE_MAX_CHARS, noteFieldLimit } from "./noteLimits";
import { id } from "@/lib/constants/i18n/id";
import { en } from "@/lib/constants/i18n/en";

// Notes, fixes asked by BE (29 Dec 2026):
// - the list loads again after the assistant saved, changed or deleted a note;
// - the API takes at most 255 characters for the title and the content (422);
// - the search looks at titles only.
const read = (path: string) => readFileSync(path, "utf8");
const PAGE = read("app/(app)/notes/page.tsx");
const FORMS = {
  add: read("components/modal/AddNote.tsx"),
  edit: read("components/modal/EditNote.tsx"),
};

const fieldOf = (code: string, placeholder: string) => {
  const at = code.indexOf(`placeholder={text.${placeholder}}`);
  expect(at).toBeGreaterThan(-1);
  return code.slice(code.lastIndexOf("<App", at), code.indexOf("/>", at));
};

describe("Notes page after the assistant", () => {
  it("loads the list again when the assistant saved a note", () => {
    expect(PAGE).toContain('useSalesChanged(["note"], loadDataAgain);');
  });
});

describe("255 characters for the title and the content", () => {
  it("is the API's limit", () => {
    expect(NOTE_MAX_CHARS).toBe(255);
  });

  it("stops the typing at the limit and counts it", () => {
    expect(noteFieldLimit("abc")).toEqual({ inputProps: { maxLength: 255 }, error: false, helperText: "3/255" });
    expect(noteFieldLimit("a".repeat(255))).toMatchObject({ error: false, helperText: "255/255" });
  });

  it("turns the counter red on an older, longer note", () => {
    expect(noteFieldLimit("a".repeat(256))).toMatchObject({ error: true, helperText: "256/255" });
  });

  it.each(Object.entries(FORMS))("the %s form limits both fields", (_, code) => {
    expect(fieldOf(code, "titlePlaceholder")).toContain("{...noteFieldLimit(local.title)}");
    expect(fieldOf(code, "contentPlaceholder")).toContain("{...noteFieldLimit(local.content)}");
  });
});

describe("Search box", () => {
  it("says that it searches the title", () => {
    expect(PAGE).toContain("placeholder={text.search}");
    expect(id.notes.search).toBe("Cari berdasarkan judul");
    expect(en.notes.search).toBe("Search by title");
  });
});

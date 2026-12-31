import { readFileSync } from "node:fs";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { LanguageProvider } from "@/lib/context/LanguageContext";
import { NOTE_FORMS, NOTE_PREVIEWS } from "./NotePreviews";
import { between, checkNoRecordData, checkPreviews } from "./previewChecks";

// Vitest compiles JSX to React.createElement, and the components do not import React.
vi.stubGlobal("React", React);

const read = (file: string) => readFileSync(file, "utf8").replace(/\r\n/g, "\n");
const PAGE_CODE = read("app/(app)/notes/page.tsx");
const ADD_CODE = read("components/modal/AddNote.tsx");
const EDIT_CODE = read("components/modal/EditNote.tsx");
const PREVIEW_CODE = read("components/tour/previews/NotePreviews.tsx");

/** The `t.notes.form` texts a window shows, in its order (its form, before its saving code). */
const formTexts = (code: string) =>
  Array.from(between(code, "const ModalContent", "\ninterface ").matchAll(/\{text\.(\w+)\}/g), (m) => m[1]);

const render = (Preview: React.ComponentType) =>
  renderToStaticMarkup(React.createElement(LanguageProvider, null, React.createElement(Preview)));

describe("the pictures of the Notes guide", () => {
  // They are drawn, not photographed: a new field or button has to be added to the picture too.
  it.each(["add", "edit"] as const)("have the %s window's title, fields and buttons, in its order", (mode) => {
    const form = NOTE_FORMS[mode];
    expect(formTexts(mode === "add" ? ADD_CODE : EDIT_CODE)).toEqual([
      form.title, form.intro, "title", "titlePlaceholder", "content", "contentPlaceholder", "reminder", "cancel", form.save,
    ]);
  });

  it("draw the reminder as the windows do: a calendar and a 24-hour clock", () => {
    for (const code of [ADD_CODE, EDIT_CODE]) {
      expect(code).toContain("<DateCalendar");
      expect(code).toContain("<StaticTimePicker");
      expect(code).toContain("ampm={false}");
    }
  });

  it("draw the note card as the page does: purple edge, yellow reminder label, bin", () => {
    expect(PAGE_CODE).toContain("border-l-8 border-[#6739EC]");
    expect(PAGE_CODE).toContain("bg-amber-200 text-amber-500");
    expect(PREVIEW_CODE).toContain("border-[#6739EC]");
    expect(PREVIEW_CODE).toContain("bg-amber-200");
    expect(between(PAGE_CODE, 'data-tour="note-row"', "</Stack>")).toContain("<DeleteButton");
  });

  it("show the Edit window with the note's title and content as grey bars", () => {
    const html = render(NOTE_PREVIEWS.row!);
    expect(html).not.toContain("Masukkan judul catatan");
    expect(html).not.toContain("Tulis catatan Anda di sini");
    expect(html).toContain("Ubah Catatan");
  });

  it("show an example without a single word: every value of a note is the user's own", () => {
    const texts = render(NOTE_PREVIEWS.empty!).split(/<[^>]*>/).map((text) => text.trim()).filter(Boolean);
    expect(texts).toEqual([]);
  });

  checkPreviews("notes", NOTE_PREVIEWS);
  checkNoRecordData(NOTE_PREVIEWS, ["add", "row"]);
});

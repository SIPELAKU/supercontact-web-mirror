import { readFileSync } from "node:fs";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { DICTIONARIES } from "@/lib/constants/i18n";
import { LanguageProvider } from "@/lib/context/LanguageContext";
import { HistoryWindow, ImportWindow } from "./ImportPreviews";
import { checkNoRecordData } from "./previewChecks";

// Vitest compiles JSX to React.createElement, and the components do not import React.
vi.stubGlobal("React", React);

const IMPORT_CODE = readFileSync("components/import-history/ImportFileModal.tsx", "utf8");

const render = (element: React.ReactElement) =>
  renderToStaticMarkup(React.createElement(LanguageProvider, null, element));

// The pictures each guide draws; a new guide adds its module here.
const PICTURES = {
  contactsImport: () => React.createElement(ImportWindow, { module: "contacts" }),
  contactsHistory: () => React.createElement(HistoryWindow, { view: "contacts" }),
  recipientsImport: () => React.createElement(ImportWindow, { module: "recipients" }),
  recipientsHistory: () => React.createElement(HistoryWindow, { view: "recipients" }),
};

describe("the shared import pictures", () => {
  it("have the import steps in the real order", () => {
    const steps = IMPORT_CODE.match(/STEP_ORDER: ImportStep\[\] = \[([^\]]*)\]/)![1];
    expect(Array.from(steps.matchAll(/"(\w+)"/g), (m) => m[1])).toEqual(Object.keys(DICTIONARIES.id.importWizard.steps));
  });

  it("name the module they are drawn for", () => {
    const { importWizard, importHistory } = DICTIONARIES.id;
    expect(render(PICTURES.recipientsImport())).toContain(importWizard.modules.recipients.title);
    expect(render(PICTURES.recipientsHistory())).toContain(importHistory.views.recipients);
    expect(render(PICTURES.contactsImport())).toContain(importWizard.modules.contacts.title);
  });

  checkNoRecordData(PICTURES, ["contactsHistory", "recipientsHistory"]);
});

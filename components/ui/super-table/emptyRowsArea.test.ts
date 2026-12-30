import { readFileSync } from "node:fs";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { EmptyRowsArea } from "./components/EmptyRowsArea";

// Tables (Contacts, Subscribers, Companies are the wide, virtualized ones):
// the empty and the error message showed only their icon. The message cell
// is as wide as all the columns and a virtualized body is 0px high when it
// has no rows. The message now sits in the part on screen, at its full height.
vi.stubGlobal("React", React);

const CONFIG = readFileSync("components/ui/super-table/hooks/useTableConfig.tsx", "utf8").replace(/\r\n/g, "\n");
const FALLBACK = CONFIG.slice(
    CONFIG.indexOf("mrtConfig.renderEmptyRowsFallback = ({ table }) => {"),
    CONFIG.indexOf("// Detail Panel")
);

describe("EmptyRowsArea", () => {
    const html = renderToStaticMarkup(
        React.createElement(EmptyRowsArea, {
            containerRef: { current: null },
            children: React.createElement("p", null, "Belum ada kontak"),
        })
    );

    it("shows what it holds", () => {
        expect(html).toContain("<p>Belum ada kontak</p>");
        expect(html).toContain("data-empty-rows-area");
    });
});

describe("the table's empty and error messages", () => {
    it("both sit in the part of the table on screen", () => {
        expect(CONFIG).toContain("import { EmptyRowsArea } from '../components/EmptyRowsArea';");
        expect(FALLBACK.match(/<EmptyRowsArea containerRef=\{table\.refs\.tableContainerRef\}>/g)).toHaveLength(2);
        expect(FALLBACK).toMatch(/<EmptyRowsArea[^>]*>\s*<ErrorState/);
        expect(FALLBACK).toMatch(/<EmptyRowsArea[^>]*>\s*<div data-tour="table-empty">/);
    });

    it("a body with no rows grows to the message instead of staying 0px high", () => {
        expect(FALLBACK).toContain("mrtConfig.muiTableBodyProps = ({ table }) =>");
        expect(FALLBACK).toContain("table.getRowModel().rows.length === 0 ? { sx: { height: 'auto' } } : {};");
    });

    it("the area is sticky on the left and as wide as the scroll area", () => {
        const area = readFileSync("components/ui/super-table/components/EmptyRowsArea.tsx", "utf8");
        expect(area).toContain("position: 'sticky', left: 0, width: width ?? '100%'");
        expect(area).toContain("setWidth(container.clientWidth)");
        expect(area).toContain("new ResizeObserver(update)");
        expect(area).toContain("observer.disconnect()");
    });
});

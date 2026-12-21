import { readFileSync } from "node:fs";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { PIPELINE_PREVIEWS } from "./PipelinePreviews";
import { checkNoRecordData, checkPreviews } from "./previewChecks";

// Vitest compiles JSX to React.createElement, and the components do not import React.
vi.stubGlobal("React", React);

const read = (file: string) => readFileSync(file, "utf8");

/** The `text.filters.<name>` labels of one dropdown on the board, in order. */
const optionsInBoard = (value: string) => {
  const board = read("components/pipeline/pipeline-board/PipelineBoard.tsx");
  const dropdown = board.slice(board.indexOf(`value={${value}}`)).split("/>")[0];
  return Array.from(dropdown.matchAll(/label: text\.filters\.(\w+)/g), (match) => match[1]);
};

describe("the pictures of the Pipeline guide", () => {
  // They are drawn, not photographed: a new option has to be added there too.
  it("list the filter options as the board does", () => {
    const picture = read("components/tour/previews/PipelinePreviews.tsx");
    const lists = Array.from(picture.matchAll(/options=\{\[([^\]]*)\]\}/g), (match) =>
      Array.from(match[1].matchAll(/filters\.(\w+)/g), (option) => option[1]),
    );
    expect(lists).toEqual([optionsInBoard("dateRangeFilter"), optionsInBoard("dealStatusFilter")]);
  });

  checkPreviews("pipeline", PIPELINE_PREVIEWS);
  // Stage names count as data here: every company can give them its own.
  checkNoRecordData(PIPELINE_PREVIEWS, Object.keys(PIPELINE_PREVIEWS));
});

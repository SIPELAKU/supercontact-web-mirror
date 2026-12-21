import type { Dictionary } from "@/lib/constants/i18n";
import type { TourDefinition } from "./types";

export type PipelineTourStepId = keyof Dictionary["tour"]["pipeline"];

/**
 * The guide of /sales/pipeline, in the order it is shown. The steps about the
 * columns and the cards need deals on the board (PipelineBoard sets their
 * anchors only then); without deals `empty` takes their place.
 */
export const PIPELINE_TOUR: TourDefinition<PipelineTourStepId> = {
  key: "sales.pipeline",
  // Raise it by 2: the number below it is the guide without deals.
  version: 2,
  steps: [
    { id: "welcome" },
    { id: "stats", targets: ["pipeline-stat"], firstWhenSmall: 1, placement: "bottom" },
    { id: "filters", targets: ["pipeline-filters"], placement: "bottom" },
    { id: "search", targets: ["pipeline-search"], placement: "bottom-start" },
    // Only an Admin has the gear and the menu of a column.
    { id: "stages", targets: ["pipeline-stages"], placement: "bottom" },
    { id: "add", targets: ["pipeline-add"], placement: "bottom" },
    { id: "column", targets: ["stage-header"], first: 1, placement: "right" },
    { id: "stageMenu", targets: ["stage-menu"], first: 1, placement: "right" },
    { id: "card", targets: ["deal-card"], first: 1, placement: "right" },
    // Left out when every deal is Won or Lost: those cannot be moved.
    { id: "move", targets: ["deal-move"], first: 1, placement: "right", noPreviewOnPhone: true },
    { id: "empty", targets: ["deal-empty"], first: 1, placement: "right" },
  ],
};

/**
 * The guide of a board without deals. Its version is one lower, so who
 * finished it still gets the steps about the columns and cards once there are
 * deals. Who refused it does not.
 */
export const PIPELINE_EMPTY_TOUR: TourDefinition<PipelineTourStepId> = {
  ...PIPELINE_TOUR,
  version: PIPELINE_TOUR.version - 1,
};

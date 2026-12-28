/** One step of a page guide: what to highlight. Its text lives in `t.tour`. */
export interface TourStep<Id extends string = string> {
  id: Id;
  /**
   * `data-tour` names of the elements to highlight together. A step whose
   * targets are not on the page is left out (a Staff user has no shortcuts, an
   * empty list has no rows). Without targets the card sits in the middle.
   */
  targets?: string[];
  /**
   * Highlighted instead when none of `targets` is on screen: for a part of the
   * page that a phone hides until something is chosen (the chat of
   * /omnichannel), the thing to choose.
   */
  fallbackTargets?: string[];
  /** Highlight only the first few matches, for something every row has. */
  first?: number;
  /** The same in a small window (a phone, a low laptop screen), where the card would cover part of all of them. */
  firstWhenSmall?: number;
  /**
   * In a small window, bring the first element up to the top of the page
   * before the card is placed, so the card fits under it. For a table's first
   * row under a tall page header, which leaves no room below it, above it or
   * beside it on a low laptop screen.
   */
  startWhenSmall?: boolean;
  /** The picture shows something a phone cannot do, such as dragging: only the text there. */
  noPreviewOnPhone?: boolean;
  /** Where the card goes. It moves by itself when there is no room. */
  placement?: "bottom" | "bottom-start" | "top" | "left" | "right";
}

export interface TourDefinition<Id extends string = string> {
  /** The page, in the API. Never rename it: everyone would see the guide again. */
  key: string;
  /**
   * Raise it only for a new feature worth showing, not for better wording: who
   * finished the guide sees it again. Who refused it does not.
   */
  version: number;
  steps: TourStep<Id>[];
}

export interface TourStepText {
  title: string;
  body: string;
  /** Replaces `body` on a phone, e.g. where it mentions the keyboard. */
  bodyPhone?: string;
  /** Above the step's picture: which click shows this. */
  preview?: string;
}

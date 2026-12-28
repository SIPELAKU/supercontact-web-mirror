import type { Dictionary } from "@/lib/constants/i18n";
import type { TourDefinition, TourStep } from "./types";

export type OmnichannelTourStepId = keyof Dictionary["tour"]["omnichannel"];

/**
 * What a contact opens: the chat in the middle and the contact's details on
 * the right. Neither is on the page before a contact is chosen, so these steps
 * point at the empty chat area and show a picture. A phone shows only the list
 * until then: there they point at the first contact.
 */
const AFTER_A_CLICK = ["start", "reply", "details"] as const;

/**
 * The guide of /omnichannel, in the order it is shown. The same for everyone
 * who can open the page (`omnichannel:use`, the gate of the inbox API), except
 * Muat ulang and Sinkron Penuh: the API lets only `omnichannel:setup` use them
 * (/emails/refresh), so only they see that step. Without contacts, `empty`
 * takes the place of the steps about them.
 */
export const OMNICHANNEL_TOUR: TourDefinition<OmnichannelTourStepId> = {
  key: "omnichannel",
  // Raise it by 2: the number below it is the guide without contacts.
  version: 2,
  steps: [
    { id: "welcome" },
    // On the right, over the empty chat area: below them is the list.
    { id: "search", targets: ["omni-search"], placement: "right" },
    { id: "filters", targets: ["omni-channels", "omni-period"], placement: "right" },
    { id: "newContact", targets: ["omni-new-contact"], placement: "right" },
    { id: "sync", targets: ["omni-sync"], placement: "right" },
    { id: "row", targets: ["omni-contact"], first: 1, placement: "right" },
    { id: "empty", targets: ["omni-empty"], placement: "right" },
    ...AFTER_A_CLICK.map(
      (id): TourStep<OmnichannelTourStepId> => ({
        id,
        targets: ["omni-chat"],
        fallbackTargets: ["omni-contact"],
        first: 1,
        placement: "left",
      }),
    ),
  ],
};

/** The same guide while the company has no contact: who finished it sees the full one once there are contacts. */
export const OMNICHANNEL_EMPTY_TOUR: TourDefinition<OmnichannelTourStepId> = {
  ...OMNICHANNEL_TOUR,
  version: OMNICHANNEL_TOUR.version - 1,
};

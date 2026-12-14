// lib/utils/richText.tsx
//
// A dictionary sentence with parts shown differently (bold, coloured, code):
// richText("Connect the {yes} handle", { yes: <b>Yes</b> }). Each {token}
// with an entry becomes that element; other text stays plain, and a {token}
// without an entry is left as it is (like formatText).

import { Fragment, type ReactNode } from "react";

export function richText(text: string, tokens: Record<string, ReactNode>): ReactNode {
  return text.split(/(\{\w+\})/).map((part, index) => {
    const key = part.slice(1, -1);
    return /^\{\w+\}$/.test(part) && Object.prototype.hasOwnProperty.call(tokens, key) ? (
      <Fragment key={index}>{tokens[key]}</Fragment>
    ) : (
      part
    );
  });
}

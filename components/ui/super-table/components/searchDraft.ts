// components/ui/super-table/components/searchDraft.ts
//
// The timing of the search field, apart from React so it can be tested.
//
// What is being typed belongs to the field alone. The table hears about it
// once, after a pause: every change of the table's own state redraws all rows
// on screen, and doing that per key made typing lag by 250 ms at 50 rows.

/** The server is asked again, so wait out the pause between keys of normal
 *  typing (~300-400ms): 300ms sent six requests for "tanaka" instead of one. */
export const SERVER_SEARCH_DELAY = 500;
/** Every row is already here; just long enough not to redraw on each key. */
export const CLIENT_SEARCH_DELAY = 200;

export function searchDelay(table: {
  manualPagination?: boolean;
  manualSorting?: boolean;
  manualFiltering?: boolean;
  features?: { globalFilterDebounce?: number };
}): number {
  const asksServer = table.manualPagination || table.manualSorting || table.manualFiltering;
  return (
    table.features?.globalFilterDebounce ??
    (asksServer ? SERVER_SEARCH_DELAY : CLIENT_SEARCH_DELAY)
  );
}

export function createSearchDraft(initial: string) {
  /** The text the table has, as far as the field knows. */
  let committed = initial;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const cancel = () => {
    clearTimeout(timer);
    timer = undefined;
  };

  /** Hand the text to the table now (the clear button, Escape). */
  const commit = (text: string, send: (text: string) => void) => {
    cancel();
    // Typed and deleted again within the pause: the list is already right, and
    // sending it would throw a scrolled list back to its first batch.
    if (text === committed) return;
    committed = text;
    send(text);
  };

  return {
    cancel,
    commit,
    /** Hand the text over once typing has paused for `delay` ms. */
    type(text: string, delay: number, send: (text: string) => void) {
      cancel();
      timer = setTimeout(() => commit(text, send), delay);
    },
    /**
     * The table's text changed. True when it came from elsewhere (a `?q=`
     * link, a saved filter) and the field must show it. False when it is the
     * field's own text coming back: more may have been typed since, and taking
     * it over would delete those letters.
     */
    receive(text: string): boolean {
      if (text === committed) return false;
      cancel();
      committed = text;
      return true;
    },
  };
}

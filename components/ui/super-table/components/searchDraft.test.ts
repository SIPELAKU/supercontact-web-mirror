import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSearchDraft, searchDelay } from './searchDraft';

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('createSearchDraft', () => {
  it('sends a typed word once, after the pause', () => {
    const send = vi.fn();
    const draft = createSearchDraft('');
    for (const text of ['t', 'ta', 'tan', 'tana']) {
      draft.type(text, 500, send);
      vi.advanceTimersByTime(300);
    }
    expect(send).not.toHaveBeenCalled();
    vi.advanceTimersByTime(200);
    expect(send.mock.calls).toEqual([['tana']]);
  });

  it('clears at once, and the text typed just before never follows', () => {
    const send = vi.fn();
    const draft = createSearchDraft('budi');
    draft.type('budi s', 500, send);
    draft.commit('', send);
    vi.advanceTimersByTime(1000);
    expect(send.mock.calls).toEqual([['']]);
  });

  it('sends nothing when the text is back to what the list already shows', () => {
    const send = vi.fn();
    const draft = createSearchDraft('');
    draft.type('t', 500, send);
    draft.type('', 500, send);
    vi.advanceTimersByTime(500);
    expect(send).not.toHaveBeenCalled();
  });

  it('does not take over its own text coming back from the table', () => {
    const send = vi.fn();
    const draft = createSearchDraft('');
    draft.type('tan', 500, send);
    vi.advanceTimersByTime(500);
    draft.type('tana', 500, send);
    // The table re-renders with "tan" while "tana" is already on screen.
    expect(draft.receive('tan')).toBe(false);
    vi.advanceTimersByTime(500);
    expect(send.mock.calls).toEqual([['tan'], ['tana']]);
  });

  it('takes over a text set from elsewhere and drops what was pending', () => {
    const send = vi.fn();
    const draft = createSearchDraft('');
    draft.type('x', 500, send);
    expect(draft.receive('budi')).toBe(true);
    vi.advanceTimersByTime(1000);
    expect(send).not.toHaveBeenCalled();
  });

  it('sends nothing after the field is gone', () => {
    const send = vi.fn();
    const draft = createSearchDraft('');
    draft.type('tan', 500, send);
    draft.cancel();
    vi.advanceTimersByTime(1000);
    expect(send).not.toHaveBeenCalled();
  });
});

describe('searchDelay', () => {
  it('waits longer when a search asks the server', () => {
    expect(searchDelay({ manualPagination: true })).toBe(500);
    expect(searchDelay({ manualFiltering: true })).toBe(500);
    expect(searchDelay({})).toBe(200);
  });

  it('lets the page choose', () => {
    expect(searchDelay({ manualPagination: true, features: { globalFilterDebounce: 0 } })).toBe(0);
  });
});

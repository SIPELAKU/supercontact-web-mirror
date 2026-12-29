// The API refuses a note whose title or content is longer (422), so the form
// stops there and counts what is typed. A note saved before the limit can be
// longer: its counter turns red.

export const NOTE_MAX_CHARS = 255;

export function noteFieldLimit(value: string) {
  return {
    inputProps: { maxLength: NOTE_MAX_CHARS },
    error: value.length > NOTE_MAX_CHARS,
    helperText: `${value.length}/${NOTE_MAX_CHARS}`,
  };
}

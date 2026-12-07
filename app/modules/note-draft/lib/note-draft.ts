import { MAX_NOTE_LENGTH } from "~/lib/notes";

export type NoteDraft = {
  /**
   * Characters the server would save: it trims the body before checking the
   * limit, so the counter does too, and never reads over the limit while Save
   * stays enabled.
   */
  length: number;
  maxLength: number;
  tooLong: boolean;
  /** The draft differs from the saved Note, ignoring surrounding whitespace. */
  unsaved: boolean;
  canSave: boolean;
};

export function describeDraft(
  draft: string,
  savedBody: string | null
): NoteDraft {
  const trimmed = draft.trim();
  const tooLong = trimmed.length > MAX_NOTE_LENGTH;
  const unsaved = trimmed !== (savedBody ?? "");
  return {
    length: trimmed.length,
    maxLength: MAX_NOTE_LENGTH,
    tooLong,
    unsaved,
    // The server refuses an empty Note, so there is nothing to offer a Save for.
    canSave: unsaved && !tooLong && trimmed.length > 0,
  };
}

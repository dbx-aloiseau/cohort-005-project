import { z } from "zod";
import { MAX_NOTE_LENGTH } from "~/lib/notes";

// The one statement of what a saveable Note body is: the save-note action
// parses with it and the editor offers a Save only when it would pass.
export const noteBodySchema = z
  .string()
  .trim()
  .min(1, "Write something before saving your note.")
  .max(
    MAX_NOTE_LENGTH,
    `Your note is over ${MAX_NOTE_LENGTH.toLocaleString("en")} characters, so it was not saved.`
  );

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
    canSave: unsaved && noteBodySchema.safeParse(draft).success,
  };
}

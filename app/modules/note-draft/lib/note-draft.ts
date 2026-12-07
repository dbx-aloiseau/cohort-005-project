import { MAX_NOTE_LENGTH } from "~/lib/notes";

export type NoteDraft = {
  /** Characters in the draft, as the counter shows them. */
  length: number;
  maxLength: number;
  tooLong: boolean;
  /** The draft differs from the saved Note, ignoring surrounding whitespace. */
  unsaved: boolean;
  canSave: boolean;
};

export function describe(draft: string, savedBody: string | null): NoteDraft {
  const trimmed = draft.trim();
  const tooLong = trimmed.length > MAX_NOTE_LENGTH;
  const unsaved = trimmed !== (savedBody ?? "");
  return {
    length: draft.length,
    maxLength: MAX_NOTE_LENGTH,
    tooLong,
    unsaved,
    // The server refuses an empty Note, so there is nothing to offer a Save for.
    canSave: unsaved && !tooLong && trimmed.length > 0,
  };
}

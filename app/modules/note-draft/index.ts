import {
  describeDraft,
  noteBodySchema,
  type NoteDraft,
} from "./lib/note-draft";

export type { NoteDraft };

/** A Note body as the save-note action accepts it: trimmed, non-empty, within the limit. */
export const saveableNoteBody = noteBodySchema;

/**
 * What the Lesson page's note editor shows for the Student's draft against
 * the Note they last saved (`null` when they have not written one).
 */
export function describeNoteDraft(
  draft: string,
  savedBody: string | null
): NoteDraft {
  return describeDraft(draft, savedBody);
}

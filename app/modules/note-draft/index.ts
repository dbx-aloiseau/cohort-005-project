import { describeDraft, type NoteDraft } from "./lib/note-draft";

export type { NoteDraft };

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

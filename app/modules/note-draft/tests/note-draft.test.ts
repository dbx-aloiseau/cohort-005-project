import { describe, it, expect } from "vitest";
import { describeNoteDraft } from "../index";
import { MAX_NOTE_LENGTH } from "~/lib/notes";

describe("describeNoteDraft", () => {
  it("offers no Save for an empty draft with no saved Note", () => {
    expect(describeNoteDraft("", null)).toEqual({
      length: 0,
      maxLength: MAX_NOTE_LENGTH,
      tooLong: false,
      unsaved: false,
      canSave: false,
    });
  });

  it("offers no Save for a draft of only whitespace", () => {
    const draft = describeNoteDraft("   \n ", null);
    expect(draft.canSave).toBe(false);
    expect(draft.length).toBe(0);
  });

  it("offers a Save for a new draft", () => {
    const draft = describeNoteDraft("Generics are like parameters", null);
    expect(draft.unsaved).toBe(true);
    expect(draft.canSave).toBe(true);
  });

  it("treats a draft that matches the saved Note as saved", () => {
    const draft = describeNoteDraft(
      "Remember strict mode",
      "Remember strict mode"
    );
    expect(draft.unsaved).toBe(false);
    expect(draft.canSave).toBe(false);
  });

  it("ignores surrounding whitespace the server trims on save", () => {
    const draft = describeNoteDraft(
      "  Remember strict mode\n",
      "Remember strict mode"
    );
    expect(draft.unsaved).toBe(false);
  });

  it("offers a Save once the draft changes from the saved Note", () => {
    const draft = describeNoteDraft(
      "Remember strict mode!",
      "Remember strict mode"
    );
    expect(draft.unsaved).toBe(true);
    expect(draft.canSave).toBe(true);
  });

  it("offers no Save for a draft cleared of a saved Note", () => {
    const draft = describeNoteDraft("", "Remember strict mode");
    expect(draft.unsaved).toBe(true);
    expect(draft.canSave).toBe(false);
  });

  it("accepts a draft exactly at the limit", () => {
    const draft = describeNoteDraft("a".repeat(MAX_NOTE_LENGTH), null);
    expect(draft.tooLong).toBe(false);
    expect(draft.canSave).toBe(true);
  });

  it("counts what the server saves, so trailing whitespace at the limit is not over it", () => {
    const draft = describeNoteDraft(`${"a".repeat(MAX_NOTE_LENGTH)}  \n`, null);
    expect(draft.length).toBe(MAX_NOTE_LENGTH);
    expect(draft.tooLong).toBe(false);
    expect(draft.canSave).toBe(true);
  });

  it("refuses a draft over the limit", () => {
    const draft = describeNoteDraft("a".repeat(MAX_NOTE_LENGTH + 1), null);
    expect(draft.tooLong).toBe(true);
    expect(draft.canSave).toBe(false);
    expect(draft.length).toBe(MAX_NOTE_LENGTH + 1);
  });
});

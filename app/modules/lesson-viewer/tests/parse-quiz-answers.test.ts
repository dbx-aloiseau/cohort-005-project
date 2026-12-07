import { describe, it, expect } from "vitest";
import { parseQuizAnswers } from "../index.server";

function formEntries(fields: Record<string, string>) {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.append(key, value);
  return form.entries();
}

describe("parseQuizAnswers", () => {
  it("maps each question field to its chosen option", () => {
    expect(
      parseQuizAnswers(formEntries({ "question-3": "12", "question-7": "40" }))
    ).toEqual({ 3: 12, 7: 40 });
  });

  it("ignores fields that are not questions", () => {
    expect(
      parseQuizAnswers(
        formEntries({ intent: "submit-quiz", quizId: "5", "question-1": "2" })
      )
    ).toEqual({ 1: 2 });
  });

  it("ignores a numeric field without the question prefix", () => {
    expect(
      parseQuizAnswers(formEntries({ "7": "2", "question-1": "3" }))
    ).toEqual({ 1: 3 });
  });

  it("ignores a field that ends in a number but lacks the question prefix", () => {
    expect(
      parseQuizAnswers(formEntries({ selection12: "5", "question-1": "3" }))
    ).toEqual({ 1: 3 });
  });

  it("skips a question whose id or option is not a number", () => {
    expect(
      parseQuizAnswers(
        formEntries({
          "question-abc": "2",
          "question-4": "x",
          "question-6": "9",
        })
      )
    ).toEqual({ 6: 9 });
  });

  it("skips a question whose id or option is empty, rather than reading it as 0", () => {
    expect(
      parseQuizAnswers(
        formEntries({ "question-": "2", "question-4": "", "question-6": "9" })
      )
    ).toEqual({ 6: 9 });
  });

  it("returns no answers for an empty form", () => {
    expect(parseQuizAnswers(formEntries({}))).toEqual({});
  });
});

/**
 * Punkty po powtórnym wyborze tej samej odpowiedzi.
 *
 * Przed poprawką `chooseAnswer` przy dwóch aktywacjach przed ponownym
 * renderem nadpisywał odpowiedź i dwa razy przesuwał indeks — quiz
 * przeskakiwał pytanie, a licznik „answered” rósł o 2. Dane syntetyczne.
 */
import { describe, expect, it } from "vitest";

import quizData from "@/data/quizQuestions.json";
import { advanceFrom, quizScore, recordAnswer } from "@/lib/quiz";
import type { QuizQuestion } from "@/types/buildmaster";

const q = (id: string, answerIndex: number): QuizQuestion => ({
  id,
  question: `Question ${id}`,
  options: ["A", "B", "C"],
  answerIndex,
  explanation: "test"
});
const questions = [q("q1", 0), q("q2", 1), q("q3", 2)];

/** Symulacja dwóch aktywacji w tym samym renderze: obie widzą ten sam indeks. */
function activateTwice(first: number, second: number) {
  let answers = {};
  let index = 0;
  const answeredIndex = index;
  answers = recordAnswer(answers, "q1", first);
  answers = recordAnswer(answers, "q1", second);
  index = advanceFrom(answeredIndex)(index);
  index = advanceFrom(answeredIndex)(index);
  return { answers, index, score: quizScore(questions, answers) };
}

describe("quiz — powtórny wybór", () => {
  it("ta sama poprawna odpowiedź dwa razy: 1 punkt, przejście o jedno pytanie", () => {
    expect(activateTwice(0, 0)).toEqual({ answers: { q1: 0 }, index: 1, score: 1 });
  });

  it("poprawna, potem błędna w tym samym renderze: pierwsza wygrywa", () => {
    expect(activateTwice(0, 2)).toEqual({ answers: { q1: 0 }, index: 1, score: 1 });
  });

  it("błędna, potem poprawna: nadal 0 punktów — nie da się poprawić wyniku klikaniem", () => {
    expect(activateTwice(1, 0)).toEqual({ answers: { q1: 1 }, index: 1, score: 0 });
  });

  it("pojedynczy wybór na każde pytanie działa jak dotąd", () => {
    let answers = {};
    let index = 0;
    for (const [i, choice] of [0, 1, 0].entries()) {
      answers = recordAnswer(answers, questions[i]!.id, choice);
      index = advanceFrom(i)(index);
    }
    expect(index).toBe(3);
    expect(quizScore(questions, answers)).toBe(2);
  });

  it("komplet poprawnych odpowiedzi z katalogu daje pełny wynik", () => {
    const all = quizData as QuizQuestion[];
    const answers = all.reduce((acc, item) => recordAnswer(acc, item.id, item.answerIndex), {});
    expect(quizScore(all, answers)).toBe(all.length);
  });
});

import type { QuizQuestion } from "@/types/buildmaster";

/**
 * Reguły punktacji quizu, wydzielone z komponentu, żeby dało się je
 * przetestować bez Reacta.
 *
 * Kontrakt: pierwsza wybrana odpowiedź na pytanie jest ostateczna. Ponowny
 * wybór (tej samej lub innej opcji) nie zmienia punktów ani nie przesuwa
 * quizu o kolejne pytanie.
 */

export type QuizAnswers = Record<string, number>;

/** Liczba pytań, na które zapisana odpowiedź jest poprawna. */
export function quizScore(questions: QuizQuestion[], answers: QuizAnswers): number {
  return questions.reduce(
    (sum, question) => (answers[question.id] === question.answerIndex ? sum + 1 : sum),
    0
  );
}

/** Zapisuje odpowiedź tylko wtedy, gdy pytanie nie ma jeszcze odpowiedzi. */
export function recordAnswer(answers: QuizAnswers, questionId: string, answerIndex: number): QuizAnswers {
  return questionId in answers ? answers : { ...answers, [questionId]: answerIndex };
}

/**
 * Przejście do następnego pytania wyłącznie z pytania, na które odpowiedziano.
 * Drugie wywołanie dla tego samego pytania nic nie zmienia.
 */
export function advanceFrom(answeredIndex: number) {
  return (index: number) => (index === answeredIndex ? index + 1 : index);
}

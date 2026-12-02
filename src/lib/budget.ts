import type { BudgetBuild } from "@/types/buildmaster";

/**
 * Bilans przykładowego zestawu względem jego budżetu.
 *
 * Granica jest włącznie: zestaw kosztujący dokładnie tyle, ile wynosi budżet,
 * mieści się w nim (zapas 0). Każda nadwyżka, nawet o 1 PLN, to przekroczenie
 * i nie może być pokazywana jako ujemny zapas.
 */
export type BudgetSummary = {
  /** Suma cen wszystkich części. */
  total: number;
  /** Ile zostaje z budżetu (>= 0). Przy przekroczeniu 0. */
  remaining: number;
  /** O ile zestaw przekracza budżet (>= 0). W budżecie 0. */
  overBy: number;
  /** `true` wyłącznie, gdy suma jest ściśle większa od budżetu. */
  overBudget: boolean;
};

export function budgetSummary(build: BudgetBuild): BudgetSummary {
  const total = build.parts.reduce((sum, part) => sum + part.price, 0);
  const overBudget = total > build.budget;
  return {
    total,
    remaining: overBudget ? 0 : build.budget - total,
    overBy: overBudget ? total - build.budget : 0,
    overBudget
  };
}

/**
 * Granica budżetu: zestaw dokładnie równy budżetowi i o 1 PLN droższy.
 *
 * Przed poprawką komponent liczył `budget - total` i zawsze dopisywał
 * „buffer”, więc nadwyżka 1 PLN wyświetlała się jako „-1 zł buffer”.
 * Kontrakt: równość mieści się w budżecie (zapas 0), każda nadwyżka jest
 * pokazywana jako „… over budget”. Dane są syntetyczne.
 */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { BudgetBuilder } from "@/components/BudgetBuilder";
import budgetBuildsData from "@/data/budgetBuilds.json";
import { budgetRange, budgetSummary } from "@/lib/budget";
import type { BudgetBuild } from "@/types/buildmaster";

const catalog = budgetBuildsData as BudgetBuild[];

/** Zestaw testowy: dwie części o sumie 1000 + extra PLN, budżet 1000 PLN. */
function build(extra: number): BudgetBuild {
  return {
    id: `synthetic-${extra}`,
    label: "Synthetic 1000 PLN",
    budget: 1000,
    audience: "test",
    focus: "test",
    parts: [
      { category: "CPU", name: "Synthetic CPU", price: 600 },
      { category: "Motherboard", name: "Synthetic board", price: 400 + extra }
    ]
  };
}

/** Tekst widoczny dla użytkownika, z twardymi spacjami Intl zamienionymi na zwykłe. */
function visibleText(builds: BudgetBuild[]): string {
  return renderToStaticMarkup(createElement(BudgetBuilder, { builds }))
    .replace(/<[^>]+>/g, " ")
    .replace(/[  ]/g, " ")
    .replace(/\s+/g, " ");
}

describe("budgetSummary", () => {
  it("suma równa budżetowi mieści się w nim z zapasem 0", () => {
    expect(budgetSummary(build(0))).toEqual({
      total: 1000,
      remaining: 0,
      overBy: 0,
      overBudget: false
    });
  });

  it("suma o 1 PLN większa od budżetu to przekroczenie o 1, a nie ujemny zapas", () => {
    expect(budgetSummary(build(1))).toEqual({
      total: 1001,
      remaining: 0,
      overBy: 1,
      overBudget: true
    });
  });

  it("typowy zestaw poniżej budżetu zachowuje dotychczasowy zapas", () => {
    expect(budgetSummary(build(-50))).toEqual({
      total: 950,
      remaining: 50,
      overBy: 0,
      overBudget: false
    });
  });
});

describe("BudgetBuilder — widoczny bilans", () => {
  it("równość pokazuje „0 zł buffer” bez ostrzeżenia", () => {
    const text = visibleText([build(0)]);
    expect(text).toContain("1000 zł");
    expect(text).toContain("0 zł buffer");
    expect(text).not.toContain("over budget");
  });

  it("nadwyżka 1 PLN pokazuje „1 zł over budget” i nigdy „-1 zł buffer”", () => {
    const text = visibleText([build(1)]);
    expect(text).toContain("1001 zł");
    expect(text).toContain("1 zł over budget");
    expect(text).not.toMatch(/buffer/);
    expect(text).not.toMatch(/-\s?1 zł/);
  });

  it("domyślny katalog renderuje pierwszy zestaw z dotychczasowym zapasem", () => {
    // Starter 2500 PLN: 520+360+180+260+230+260+140 = 1950 → zapas 550.
    const text = renderToStaticMarkup(createElement(BudgetBuilder)).replace(/[  ]/g, " ");
    expect(text).toContain("550 zł buffer");
  });
});

describe("katalog zestawów", () => {
  it("każdy przykładowy zestaw mieści się w swoim budżecie", () => {
    for (const b of catalog) {
      expect(budgetSummary(b).overBudget, b.id).toBe(false);
    }
  });

  it("ceny są całkowite, więc formatowanie bez groszy nie gubi nadwyżki", () => {
    // formatPln zaokrągla do pełnych złotych; ułamkowa nadwyżka 0,4 PLN
    // wyświetliłaby się jako „0 zł over budget”.
    for (const b of catalog) {
      expect(Number.isInteger(b.budget), b.id).toBe(true);
      for (const p of b.parts) {
        expect(Number.isInteger(p.price), `${b.id}/${p.name}`).toBe(true);
      }
    }
  });
});

describe("budżet poza zakresem katalogu", () => {
  const at = (id: string, budget: number): BudgetBuild => ({ ...build(0), id, label: `B ${id}`, budget });

  it("zakres katalogu to min i max budżetów; pusty katalog → null", () => {
    expect(budgetRange(catalog)).toEqual({ min: 2500, max: 7000 });
    expect(budgetRange([at("a", 4000), at("b", 1000)])).toEqual({ min: 1000, max: 4000 });
    expect(budgetRange([])).toBeNull();
  });

  it("widok mówi, jaki zakres pokrywa katalog i że spoza niego nic nie jest modelowane", () => {
    const text = visibleText(catalog);
    expect(text).toContain("Examples cover 2500 zł to 7000 zł.");
    expect(text).toContain("Budgets outside this range are not modelled");
  });

  it("katalog z jednym budżetem nie udaje zakresu", () => {
    expect(visibleText([build(0)])).toContain("This dataset only covers a 1000 zł budget.");
  });

  it("pusty katalog pokazuje nagłówek i komunikat zamiast pustej strony", () => {
    const text = visibleText([]);
    expect(text).toContain("Pick a PLN target and compare tradeoffs");
    expect(text).toContain("No example builds are available in this dataset.");
  });
});

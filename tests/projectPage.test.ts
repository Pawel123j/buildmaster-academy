/**
 * Deklaracje strony /project muszą zgadzać się z faktycznym źródłem:
 * lista „README structure” z nagłówkami README.md, a opis źródła danych
 * z tym, co aplikacja naprawdę robi (lokalny JSON, tylko gniazdo i RAM,
 * szacunkowe budżety). Meta opis strony obiecuje „clearly stated limits”.
 */
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import ProjectPage, { metadata } from "../app/project/page";

const html = renderToStaticMarkup(createElement(ProjectPage));
const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const readmeHeadings = readFileSync(new URL("../README.md", import.meta.url), "utf8")
  .split("\n")
  .filter((line) => line.startsWith("## "))
  .map((line) => line.slice(3).trim());

function listedReadmeSections(): string[] {
  const card = html.split(">README structure</h2>")[1]?.split("</article>")[0] ?? "";
  return [...card.matchAll(/<\/span>([^<]+)<\/div>/g)].map((m) => m[1]!.trim());
}

describe("strona projektu — zgodność deklaracji ze źródłem", () => {
  it("lista „README structure” to dokładnie nagłówki README.md", () => {
    expect(listedReadmeSections()).toEqual(readmeHeadings);
  });

  it("meta obiecuje jasno podane ograniczenia, więc strona je podaje", () => {
    expect(String(metadata.description)).toContain("clearly stated limits");
    expect(text).toContain("compares only CPU socket and RAM generation");
    expect(text).toContain("not retail quotes");
    expect(text).toContain("Nothing is fetched from retailer, manufacturer or compatibility APIs");
  });

  it("deklaracja źródła danych odpowiada temu, czego aplikacja używa", () => {
    expect(text).toContain("Local JSON mock data");
    expect(text).toContain("Browser localStorage");
    expect(html).not.toMatch(/href="https?:\/\//);
  });
});

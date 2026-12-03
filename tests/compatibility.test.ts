/**
 * Testy sprawdzarki kompatybilności.
 *
 * To jedyne miejsce w aplikacji, gdzie zła odpowiedź kosztuje użytkownika
 * pieniądze: ktoś kupi płytę, która nie przyjmie jego pamięci. Dlatego
 * oprócz samego filtrowania sprawdzany jest tu przede wszystkim stan
 * ostrzeżenia — i to, żeby nie zapalało się w sytuacji, w której nie ma
 * o czym ostrzegać.
 */
import { describe, expect, it } from "vitest";

import compatibilityData from "@/data/compatibility.json";
import type { CompatibilityData, RamType } from "@/types/buildmaster";
import {
  boardSummary,
  boardsForSocket,
  boardsForSocketAndRam,
  hasRamMismatch,
  selectionMessage
} from "@/lib/compatibility";

const data = compatibilityData as CompatibilityData;

const EMPTY: CompatibilityData = { sockets: [], ramTypes: [], motherboards: [] };

function board(id: string, socket: string, ramType: RamType) {
  return {
    id,
    name: `Board ${id}`,
    socket,
    chipset: "TEST",
    formFactor: "ATX",
    ramType,
    notes: "test"
  };
}

// ── spójność danych ─────────────────────────────────────────────────────

describe("dane kompatybilności", () => {
  it("ma gniazda, typy pamięci i płyty", () => {
    expect(data.sockets.length).toBeGreaterThan(0);
    expect(data.ramTypes.length).toBeGreaterThan(0);
    expect(data.motherboards.length).toBeGreaterThan(0);
  });

  it("każda płyta ma gniazdo z listy gniazd", () => {
    // Płyta o gnieździe spoza listy byłaby niewidoczna w interfejsie —
    // nie dałoby się wybrać jej gniazda.
    for (const b of data.motherboards) {
      expect(data.sockets).toContain(b.socket);
    }
  });

  it("każda płyta ma pamięć z listy typów pamięci", () => {
    for (const b of data.motherboards) {
      expect(data.ramTypes).toContain(b.ramType);
    }
  });

  it("identyfikatory płyt są unikalne", () => {
    // Powtórzony identyfikator rozwaliłby listę renderowaną po `key`.
    const ids = data.motherboards.map((b) => b.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("każde gniazdo ma przynajmniej jedną płytę", () => {
    // Gniazdo bez płyt to pusty ekran po kliknięciu — użytkownik nie wie,
    // czy to błąd aplikacji, czy brak danych.
    for (const socket of data.sockets) {
      expect(boardsForSocket(data, socket).length).toBeGreaterThan(0);
    }
  });
});

// ── filtrowanie ─────────────────────────────────────────────────────────

describe("boardsForSocket", () => {
  it("zwraca wyłącznie płyty o wybranym gnieździe", () => {
    for (const socket of data.sockets) {
      for (const b of boardsForSocket(data, socket)) {
        expect(b.socket).toBe(socket);
      }
    }
  });

  it("nieznane gniazdo daje pustą listę zamiast błędu", () => {
    expect(boardsForSocket(data, "SOCKET-KTÓREGO-NIE-MA")).toEqual([]);
  });

  it("suma płyt po wszystkich gniazdach równa się liczbie wszystkich płyt", () => {
    // Czyli: żadna płyta nie gubi się i żadna nie jest liczona dwa razy.
    const total = data.sockets
      .map((s) => boardsForSocket(data, s).length)
      .reduce((a, b) => a + b, 0);
    expect(total).toBe(data.motherboards.length);
  });
});

describe("boardsForSocketAndRam", () => {
  it("zawęża wynik do wybranej pamięci", () => {
    for (const socket of data.sockets) {
      for (const ram of data.ramTypes) {
        for (const b of boardsForSocketAndRam(data, socket, ram)) {
          expect(b.socket).toBe(socket);
          expect(b.ramType).toBe(ram);
        }
      }
    }
  });

  it("wynik jest zawsze podzbiorem płyt danego gniazda", () => {
    for (const socket of data.sockets) {
      const all = boardsForSocket(data, socket).map((b) => b.id);
      for (const ram of data.ramTypes) {
        for (const b of boardsForSocketAndRam(data, socket, ram)) {
          expect(all).toContain(b.id);
        }
      }
    }
  });
});

// ── ostrzeżenie ─────────────────────────────────────────────────────────

describe("hasRamMismatch", () => {
  it("ostrzega, gdy płyty dla gniazda istnieją, ale żadna nie przyjmie tej pamięci", () => {
    const only5: CompatibilityData = {
      sockets: ["AM5"],
      ramTypes: ["DDR4", "DDR5"],
      motherboards: [board("a", "AM5", "DDR5"), board("b", "AM5", "DDR5")]
    };

    expect(hasRamMismatch(only5, "AM5", "DDR4")).toBe(true);
    expect(hasRamMismatch(only5, "AM5", "DDR5")).toBe(false);
  });

  it("NIE ostrzega, gdy dla gniazda nie ma w ogóle żadnej płyty", () => {
    // To jest cała różnica, dla której ta funkcja istnieje osobno.
    // Brak płyt to luka w danych, a nie zła decyzja użytkownika —
    // ostrzeżenie "te płyty nie obsługują DDR4" przy zerowej liczbie płyt
    // byłoby zwyczajnie nieprawdziwe.
    expect(hasRamMismatch(EMPTY, "AM5", "DDR4")).toBe(false);
    expect(hasRamMismatch(data, "SOCKET-KTÓREGO-NIE-MA", "DDR5")).toBe(false);
  });

  it("ostrzeżenie jest zgodne z liczbą pasujących płyt", () => {
    // Niezmiennik wiążący ostrzeżenie z tym, co widzi użytkownik: ostrzeżenie
    // zapala się dokładnie wtedy, gdy lista pasujących płyt jest pusta,
    // a lista płyt dla gniazda nie.
    for (const socket of data.sockets) {
      for (const ram of data.ramTypes) {
        const socketBoards = boardsForSocket(data, socket);
        const matching = boardsForSocketAndRam(data, socket, ram);
        expect(hasRamMismatch(data, socket, ram)).toBe(
          socketBoards.length > 0 && matching.length === 0
        );
      }
    }
  });
});

// ── opis na karcie ──────────────────────────────────────────────────────

describe("boardSummary", () => {
  it("potwierdza zgodność, gdy pamięć się zgadza", () => {
    expect(boardSummary(board("x", "AM5", "DDR5"), "DDR5")).toBe(
      "Compatible with selected memory"
    );
  });

  it("przy niezgodności mówi, czego płyta wymaga i co jest wybrane", () => {
    const text = boardSummary(board("x", "AM4", "DDR4"), "DDR5");
    expect(text).toContain("DDR4");
    expect(text).toContain("DDR5");
  });

  it("dla każdej płyty w danych zwraca niepusty opis", () => {
    for (const b of data.motherboards) {
      for (const ram of data.ramTypes) {
        expect(boardSummary(b, ram).trim()).not.toBe("");
      }
    }
  });
});

// ── zgodne i różne gniazda: wartości policzone ręcznie z katalogu ───────

describe("zgodne i różne gniazda części z katalogu", () => {
  // Oczekiwania spisane z src/data/compatibility.json, nie z badanych funkcji:
  // AM5: 3 płyty, wszystkie DDR5; LGA1700: 1×DDR4 + 2×DDR5; AM4: 2×DDR4.
  const ids = (list: { id: string }[]) => list.map((b) => b.id);

  it("to samo gniazdo, mieszana pamięć: LGA1700 + DDR4 → 1 zgodna z 3 kart", () => {
    expect(ids(boardsForSocket(data, "LGA1700"))).toEqual([
      "msi-b760-ddr4",
      "asus-z790-ddr5",
      "asrock-b760m-steel"
    ]);
    expect(ids(boardsForSocketAndRam(data, "LGA1700", "DDR4"))).toEqual(["msi-b760-ddr4"]);
    expect(hasRamMismatch(data, "LGA1700", "DDR4")).toBe(false);
    expect(boardsForSocket(data, "LGA1700").map((b) => boardSummary(b, "DDR4"))).toEqual([
      "Compatible with selected memory",
      "Requires DDR5, not DDR4",
      "Requires DDR5, not DDR4"
    ]);
    expect(selectionMessage(data, "LGA1700", "DDR4")).toBe(
      "1 LGA1700 motherboard supports DDR4 in this dataset."
    );
  });

  it("inne gniazdo z tą samą pamięcią nie jest liczone: AM5 + DDR5 → 3, nie 5", () => {
    // Filtr tylko po pamięci zwróciłby także dwie płyty LGA1700 z DDR5.
    expect(ids(boardsForSocketAndRam(data, "AM5", "DDR5"))).toEqual([
      "msi-b650-tomahawk",
      "asus-b650m-tuf",
      "gigabyte-x670e-aorus"
    ]);
    expect(selectionMessage(data, "AM5", "DDR5")).toBe(
      "3 AM5 motherboards support DDR5 in this dataset."
    );
  });

  it("DDR5 istnieje w katalogu, ale nie dla AM4 → ostrzeżenie", () => {
    // Sprawdzenie bez gniazda („czy ktokolwiek ma DDR5”) nie zapaliłoby ostrzeżenia.
    expect(hasRamMismatch(data, "AM4", "DDR5")).toBe(true);
    expect(selectionMessage(data, "AM4", "DDR5")).toBe(
      "AM4 boards in this dataset do not support DDR5. Pick a matching memory generation before buying."
    );
  });

  it("syntetycznie: płyta z pasującą pamięcią na innym gnieździe nie trafia do wyniku", () => {
    const mixed: CompatibilityData = {
      sockets: ["AM4", "AM5"],
      ramTypes: ["DDR4", "DDR5"],
      motherboards: [board("am4", "AM4", "DDR4"), board("am5", "AM5", "DDR5")]
    };
    expect(ids(boardsForSocketAndRam(mixed, "AM4", "DDR5"))).toEqual([]);
    expect(hasRamMismatch(mixed, "AM4", "DDR5")).toBe(true);
    expect(selectionMessage(mixed, "AM5", "DDR5")).toBe(
      "1 AM5 motherboard supports DDR5 in this dataset."
    );
  });
});

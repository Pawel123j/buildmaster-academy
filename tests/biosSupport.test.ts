/**
 * Testy minimalnego BIOS-u dla par CPU–płyta.
 *
 * Oczekiwane wartości są przepisane ręcznie z oficjalnych list ASUS
 * (linki w src/data/biosSupport.json), a nie wyliczone badaną funkcją.
 */
import { describe, expect, it } from "vitest";

import biosSupportData from "@/data/biosSupport.json";
import compatibilityData from "@/data/compatibility.json";
import type { BiosSupportData, CompatibilityData, Cpu, Motherboard } from "@/types/buildmaster";
import { biosStatus, biosStatusLabel, compareBiosVersions, cpusForSocket } from "@/lib/biosSupport";

const bios = biosSupportData as BiosSupportData;
const catalog = compatibilityData as CompatibilityData;

function cpu(id: string): Cpu {
  const found = bios.cpus.find((item) => item.id === id);
  if (!found) throw new Error(`missing cpu ${id}`);
  return found;
}

function board(id: string): Motherboard {
  const found = catalog.motherboards.find((item) => item.id === id);
  if (!found) throw new Error(`missing board ${id}`);
  return found;
}

describe("biosStatus: trzy rozróżnione wyniki", () => {
  it("zgodne od razu: Ryzen 5 7600X na TUF B650M-Plus od BIOS 0602", () => {
    const status = biosStatus(bios, cpu("ryzen-5-7600x"), board("asus-b650m-tuf"));
    expect(status).toMatchObject({ kind: "ready", minBios: "0602" });
    expect(biosStatusLabel(status)).toBe("Works out of the box: supported since BIOS 0602");
  });

  it("wymagana aktualizacja: Ryzen 7 9800X3D na TUF B650M-Plus od BIOS 2613", () => {
    const status = biosStatus(bios, cpu("ryzen-7-9800x3d"), board("asus-b650m-tuf"));
    expect(status).toMatchObject({ kind: "update", minBios: "2613", baselineBios: "0602" });
    expect(biosStatusLabel(status)).toBe("BIOS update required: 2613 or newer");
  });

  it("wymagana aktualizacja dla pozostałych par z list ASUS", () => {
    expect(biosStatus(bios, cpu("ryzen-7-7800x3d"), board("asus-b650m-tuf"))).toMatchObject({
      kind: "update",
      minBios: "1409"
    });
    expect(biosStatus(bios, cpu("ryzen-7-9850x3d"), board("asus-b650m-tuf"))).toMatchObject({
      kind: "update",
      minBios: "3263"
    });
    expect(biosStatus(bios, cpu("core-i5-14600k"), board("asus-z790-ddr5"))).toMatchObject({
      kind: "update",
      minBios: "1205",
      baselineBios: "0411"
    });
  });

  it("brak potwierdzonych danych: płyta bez listy i CPU bez wiersza", () => {
    // MSI B650 Tomahawk nie ma w danych żadnej listy wsparcia.
    const noBoard = biosStatus(bios, cpu("ryzen-7-9800x3d"), board("msi-b650-tomahawk"));
    expect(noBoard).toEqual({ kind: "unknown" });
    expect(biosStatusLabel(noBoard)).toBe("No confirmed BIOS data for this CPU");
    // Płyta ma listę, ale nie ma na niej i5-13400F → nie zgadujemy „ready”.
    expect(biosStatus(bios, cpu("core-i5-13400f"), board("asus-z790-ddr5"))).toEqual({ kind: "unknown" });
  });

  it("CPU z innego gniazda nigdy nie dostaje wyniku z cudzej listy", () => {
    expect(biosStatus(bios, cpu("ryzen-5-7600x"), board("asus-z790-ddr5"))).toEqual({ kind: "unknown" });
  });

  it("wynik „ready” jest tylko wtedy, gdy wersja nie przekracza bazowej", () => {
    // Syntetycznie: ta sama płyta, minBios o 1 wyższy od bazowego → już aktualizacja.
    const synthetic: BiosSupportData = {
      checkedOn: "2026-12-07",
      cpus: [{ id: "c", name: "C", socket: "AM5" }],
      boards: {
        b: { vendor: "X", baselineBios: "0602", baselineNote: "", sources: [], minBios: { c: "0603" } }
      }
    };
    const b: Motherboard = { ...board("asus-b650m-tuf"), id: "b" };
    expect(biosStatus(synthetic, synthetic.cpus[0]!, b).kind).toBe("update");
    synthetic.boards.b!.minBios.c = "0602";
    expect(biosStatus(synthetic, synthetic.cpus[0]!, b).kind).toBe("ready");
  });
});

describe("compareBiosVersions", () => {
  it("porównuje liczbowo, nie tekstowo", () => {
    expect(compareBiosVersions("0602", "1409")).toBeLessThan(0);
    expect(compareBiosVersions("3263", "2613")).toBeGreaterThan(0);
    expect(compareBiosVersions("0602", "602")).toBe(0);
  });

  it("odrzuca nieobsługiwany format zamiast zgadywać", () => {
    expect(() => compareBiosVersions("7D75v1A", "0602")).toThrow(/Unsupported BIOS version format/);
  });
});

describe("spójność danych BIOS", () => {
  it("każda płyta z danymi BIOS istnieje w katalogu", () => {
    for (const id of Object.keys(bios.boards)) {
      expect(catalog.motherboards.some((b) => b.id === id)).toBe(true);
    }
  });

  it("każdy CPU z listy płyty istnieje i pasuje gniazdem", () => {
    for (const [boardId, support] of Object.entries(bios.boards)) {
      for (const cpuId of Object.keys(support.minBios)) {
        expect(cpu(cpuId).socket).toBe(board(boardId).socket);
      }
    }
  });

  it("każde źródło to oficjalna strona producenta po HTTPS", () => {
    for (const support of Object.values(bios.boards)) {
      expect(support.sources.length).toBeGreaterThan(0);
      for (const source of support.sources) {
        const url = new URL(source.url);
        expect(url.protocol).toBe("https:");
        expect(url.hostname).toBe("www.asus.com");
      }
    }
  });

  it("każde gniazdo z katalogu ma co najmniej jeden CPU do sprawdzenia", () => {
    for (const socket of catalog.sockets) {
      expect(cpusForSocket(bios, socket).length).toBeGreaterThan(0);
    }
  });
});

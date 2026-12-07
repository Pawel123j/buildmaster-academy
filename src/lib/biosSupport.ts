import type { BiosSource, BiosSupportData, Cpu, Motherboard } from "@/types/buildmaster";

/**
 * Minimalny BIOS dla pary procesor–płyta.
 *
 * Trzy wyniki muszą być od siebie wyraźnie odróżnione, bo każdy oznacza
 * co innego przy zakupie:
 *  - "ready"   — procesor jest na oficjalnej liście od najstarszego BIOS-u
 *                płyty, więc ruszy z każdą fabryczną wersją;
 *  - "update"  — procesor jest na liście, ale dopiero od nowszego BIOS-u;
 *                płyta z magazynu może wymagać aktualizacji (np. BIOS
 *                Flashback albo starszy procesor na czas flashowania);
 *  - "unknown" — nie mamy potwierdzonych danych z listy producenta.
 *                To NIE znaczy „niezgodne”, tylko „sprawdź sam”.
 */
export type BiosStatus =
  | { kind: "ready"; minBios: string; sources: BiosSource[] }
  | { kind: "update"; minBios: string; baselineBios: string; sources: BiosSource[] }
  | { kind: "unknown" };

/** Procesory dla danego gniazda, w kolejności z pliku danych. */
export function cpusForSocket(data: BiosSupportData, socket: string): Cpu[] {
  return data.cpus.filter((cpu) => cpu.socket === socket);
}

/**
 * Porównanie numerów BIOS-u. Obsługujemy tylko czysto liczbowy format ASUS
 * (np. "0602", "2613"); inny format to błąd danych, a nie przypadek do
 * zgadywania — dlatego rzucamy wyjątek zamiast porównywać tekstowo.
 */
export function compareBiosVersions(a: string, b: string): number {
  if (!/^\d+$/.test(a) || !/^\d+$/.test(b)) {
    throw new Error(`Unsupported BIOS version format: "${a}" vs "${b}"`);
  }
  return Number(a) - Number(b);
}

export function biosStatus(data: BiosSupportData, cpu: Cpu, board: Motherboard): BiosStatus {
  if (cpu.socket !== board.socket) return { kind: "unknown" };
  const support = data.boards[board.id];
  const minBios = support?.minBios[cpu.id];
  if (!support || minBios === undefined) return { kind: "unknown" };
  if (compareBiosVersions(minBios, support.baselineBios) <= 0) {
    return { kind: "ready", minBios, sources: support.sources };
  }
  return { kind: "update", minBios, baselineBios: support.baselineBios, sources: support.sources };
}

/** Krótki opis wyświetlany na karcie płyty. */
export function biosStatusLabel(status: BiosStatus): string {
  switch (status.kind) {
    case "ready":
      return `Works out of the box: supported since BIOS ${status.minBios}`;
    case "update":
      return `BIOS update required: ${status.minBios} or newer`;
    case "unknown":
      return "No confirmed BIOS data for this CPU";
  }
}

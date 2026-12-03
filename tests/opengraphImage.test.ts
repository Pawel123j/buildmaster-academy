/**
 * Czytelność karty OG po pomniejszeniu.
 *
 * Serwisy pokazują obraz 1200×630 jako miniaturę, w kanale na telefonie
 * często ~400 px szerokości (skala 1/3). Kontrakt: po takim pomniejszeniu
 * każda linia ma czcionkę ≥ 12 px, czyli ≥ 36 px w oryginale. Rozmiary
 * czytamy z drzewa elementów przekazanego do ImageResponse, a prawdziwy
 * PNG sprawdza, że tekst się wyrenderował, mieści w marginesach i zachowuje
 * hierarchię.
 */
import { inflateSync } from "node:zlib";
import { isValidElement, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import Image, { size } from "../app/opengraph-image";

const captured = vi.hoisted(() => ({ element: null as unknown }));
vi.mock("next/og", async (importOriginal) => {
  const real = await importOriginal<typeof import("next/og")>();
  class CapturingImageResponse extends real.ImageResponse {
    constructor(...args: ConstructorParameters<typeof real.ImageResponse>) {
      captured.element = args[0];
      super(...args);
    }
  }
  return { ...real, ImageResponse: CapturingImageResponse };
});

/** Linie tekstu z drzewa: [tekst, efektywny fontSize]. */
function textLines(node: ReactNode, inherited = 16): [string, number][] {
  if (typeof node === "string" || typeof node === "number") return [[String(node), inherited]];
  if (Array.isArray(node)) return node.flatMap((child) => textLines(child, inherited));
  if (!isValidElement(node)) return [];
  const props = node.props as { style?: { fontSize?: number }; children?: ReactNode };
  return textLines(props.children, props.style?.fontSize ?? inherited);
}
import guideSteps from "@/data/guideSteps.json";

type Bitmap = { width: number; height: number; rgba: Uint8Array };

/** Minimalny dekoder PNG: 8 bit RGBA, bez przeplotu — tak, jak zwraca ImageResponse. */
function decodePng(buf: Buffer): Bitmap {
  let pos = 8;
  let width = 0;
  let height = 0;
  const idat: Buffer[] = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString("ascii", pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      expect([data[8], data[9], data[12]]).toEqual([8, 6, 0]);
    } else if (type === "IDAT") idat.push(data);
    pos += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * 4;
  const rgba = new Uint8Array(height * stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]!;
    for (let x = 0; x < stride; x++) {
      const v = raw[y * (stride + 1) + 1 + x]!;
      const a = x >= 4 ? rgba[y * stride + x - 4]! : 0;
      const b = y > 0 ? rgba[(y - 1) * stride + x]! : 0;
      const c = x >= 4 && y > 0 ? rgba[(y - 1) * stride + x - 4]! : 0;
      const p = a + b - c;
      const pred =
        filter === 0 ? 0 : filter === 1 ? a : filter === 2 ? b : filter === 3 ? (a + b) >> 1
        : Math.abs(p - a) <= Math.abs(p - b) && Math.abs(p - a) <= Math.abs(p - c) ? a
        : Math.abs(p - b) <= Math.abs(p - c) ? b : c;
      rgba[y * stride + x] = (v + pred) & 0xff;
    }
  }
  return { width, height, rgba };
}

/** Pasy wierszy, w których jest coś jaśniejszego od tła (#0b1120), plus skrajne kolumny tekstu. */
function textBands(img: Bitmap) {
  const isInk = (x: number, y: number) => {
    const i = (y * img.width + x) * 4;
    return img.rgba[i]! + img.rgba[i + 1]! + img.rgba[i + 2]! > 3 * 90;
  };
  const bands: { top: number; bottom: number; left: number; right: number }[] = [];
  let current: (typeof bands)[number] | null = null;
  for (let y = 0; y < img.height; y++) {
    let left = -1;
    let right = -1;
    for (let x = 0; x < img.width; x++) if (isInk(x, y)) { if (left < 0) left = x; right = x; }
    if (left >= 0) {
      if (current && y - current.bottom <= 2) {
        current.bottom = y;
        current.left = Math.min(current.left, left);
        current.right = Math.max(current.right, right);
      } else {
        current = { top: y, bottom: y, left, right };
        bands.push(current);
      }
    }
  }
  return bands.map((b) => ({ ...b, height: b.bottom - b.top + 1 }));
}

const THUMB = 400;
const scale = THUMB / size.width;

describe("opengraph-image — czytelność po pomniejszeniu", async () => {
  const response = Image();
  const img = decodePng(Buffer.from(await response.arrayBuffer()));
  const bands = textBands(img);

  it("ma rozmiar z deklaracji i trzy linie tekstu", () => {
    expect([img.width, img.height]).toEqual([size.width, size.height]);
    expect(bands).toHaveLength(3);
  });

  it("każda linia ma czcionkę ≥ 12 px przy szerokości 400 px", () => {
    const lines = textLines(captured.element as ReactNode);
    expect(lines.map(([text]) => text)).toEqual([
      "BUILDMASTER ACADEMY",
      "Build your first PC.",
      `${guideSteps.length} guided steps · Compatibility · Budgets · Quiz`
    ]);
    for (const [text, fontSize] of lines) {
      expect(fontSize * scale, text).toBeGreaterThanOrEqual(12);
    }
  });

  it("wyrenderowany tusz każdej linii ma ≥ 9 px przy 400 px (wersaliki czcionki 12 px)", () => {
    for (const b of bands) expect(b.height * scale).toBeGreaterThanOrEqual(9);
  });

  it("tytuł wyraźnie dominuje (≥ 1,6× każdej innej linii)", () => {
    const [eyebrow, title, subtitle] = bands;
    expect(title!.height).toBeGreaterThanOrEqual(1.6 * Math.max(eyebrow!.height, subtitle!.height));
  });

  it("tekst mieści się w marginesach 80 px, nic nie jest ucięte", () => {
    for (const b of bands) {
      expect(b.left).toBeGreaterThanOrEqual(80 - 4);
      expect(b.right).toBeLessThanOrEqual(size.width - 80);
    }
  });

});

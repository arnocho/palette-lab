import { crc32, deflateSync } from "node:zlib";
import { normalizeHex } from "@/lib/color";

/** Side of the iOS home-screen icon, in pixels. */
export const APPLE_ICON_SIZE = 180;

/** An SVG of equal vertical bands, one per color, left to right. */
export function bandsSvg(colors: readonly string[]): string {
  const n = colors.length;
  const rects = colors
    .map((c, i) => `<rect x="${i}" y="0" width="1" height="${n}" fill="${normalizeHex(c)}"/>`)
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges">${rects}</svg>\n`;
}

function chunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
}

/** A size×size RGB PNG of equal vertical bands, one per color, left to right. */
export function bandsPng(colors: readonly string[], size: number): Buffer {
  if (!Number.isInteger(size) || size <= 0) {
    throw new Error(`Size must be a positive integer: ${size}`);
  }
  if (colors.length === 0) {
    throw new Error("At least one color is needed");
  }
  const rgb = colors.map((c) => Buffer.from(normalizeHex(c).slice(1), "hex"));
  const row = Buffer.alloc(1 + size * 3); // filter byte 0, then RGB pixels
  for (let x = 0; x < size; x++) {
    rgb[Math.floor((x * colors.length) / size)]!.copy(row, 1 + x * 3);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type: RGB
  const idat = deflateSync(Buffer.concat(Array.from({ length: size }, () => row)));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/**
 * QR codes on printed pages.
 * Each page carries {district, school, teacher, period, student, assignment, page}
 * as a QR code AND as a short printed routing line, so a page can still be routed
 * if the QR is damaged (Claude reads the printed line).
 */
import QRCode from "qrcode";
import jsQR from "jsqr";
import sharp, { type Sharp } from "sharp";

export type PagePayload = { d: string; s: string; t: string; p: number; sid: string; a: string; pg: number };

export const encodePayload = (p: PagePayload) => JSON.stringify(p);

/** Human-readable fallback printed under the QR code. */
export const routingLine = (p: PagePayload) => `ADAPTIS|${p.d}|${p.s}|${p.t}|P${p.p}|${p.sid}|${p.a}|pg${p.pg}`;

export function parseRoutingLine(text: string): PagePayload | null {
  const m = text.match(/ADAPTIS\|([^|]+)\|([^|]+)\|([^|]+)\|P(\d+)\|([^|]+)\|([^|]+)\|pg(\d+)/);
  if (!m) return null;
  return { d: m[1], s: m[2], t: m[3], p: +m[4], sid: m[5], a: m[6], pg: +m[7] };
}

export function parsePayload(text: string): PagePayload | null {
  try {
    const j = JSON.parse(text);
    if (j && j.sid && j.a) return j as PagePayload;
  } catch { /* not JSON */ }
  return parseRoutingLine(text);
}

export async function qrPng(p: PagePayload, size = 220): Promise<Buffer> {
  return QRCode.toBuffer(encodePayload(p), { errorCorrectionLevel: "M", margin: 1, width: size });
}
export async function qrSvg(p: PagePayload): Promise<string> {
  return QRCode.toString(encodePayload(p), { type: "svg", errorCorrectionLevel: "M", margin: 0 });
}

/** Find and decode the QR code on a scanned page image. Tries the full page, then the top-right corner, then a contrast-boosted copy. */
export async function decodeQr(image: Buffer): Promise<PagePayload | null> {
  const attempts: ((img: Sharp, w: number, h: number) => Sharp)[] = [
    (img) => img,
    (img, w, h) => img.extract({ left: Math.floor(w * 0.55), top: 0, width: Math.ceil(w * 0.45), height: Math.ceil(h * 0.3) }),
    (img) => img.greyscale().normalise().threshold(150),
  ];
  const meta = await sharp(image).metadata();
  const w = meta.width ?? 0, h = meta.height ?? 0;
  for (const tweak of attempts) {
    try {
      const { data, info } = await tweak(sharp(image).rotate(), w, h).resize({ width: 1400, withoutEnlargement: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      const code = jsQR(new Uint8ClampedArray(data), info.width, info.height);
      if (code?.data) {
        const p = parsePayload(code.data);
        if (p) return p;
      }
    } catch { /* try the next approach */ }
  }
  return null;
}

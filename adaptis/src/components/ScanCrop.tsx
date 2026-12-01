/**
 * Shows the answer box for one item, cropped from the scanned page.
 * Printed worksheets use a fixed layout (see lib/pdf.ts classSetPdf), so the
 * answer box position is known from the item number. Seeded items with no scan
 * image fall back to a rendering of the answer as read.
 */
export function ScanCrop({ imagePath, number, itemCount, fallback }: { imagePath: string | null; number: number; itemCount: number; fallback: string }) {
  if (!imagePath) {
    return (
      <div className="grid h-[84px] place-items-center rounded-lg border border-rule bg-[#fdfdfb]">
        <span className="-rotate-6 font-[cursive] text-3xl text-[#2c3a7a] opacity-90" style={{ fontFamily: "'Segoe Print','Bradley Hand','Comic Sans MS',cursive" }}>{fallback}</span>
      </div>
    );
  }
  // Page is 612 × 792 pt. Answer box k: x 400–558, top = 792 − (610 − (k−1)·slot) − 6
  const slot = Math.min(120, 540 / Math.max(itemCount, 1));
  const top = 792 - (610 - (number - 1) * slot) - 6;
  const crop = { x: 372, y: top - 18, w: 210, h: 84 };
  return (
    <div className="rounded-lg border border-rule bg-[#fdfdfb]" role="img" aria-label={`Scan of answer ${number}`}
      style={{ aspectRatio: `${crop.w} / ${crop.h}`, backgroundImage: `url(${imagePath})`, backgroundRepeat: "no-repeat",
        backgroundSize: `${(612 / crop.w) * 100}% auto`, backgroundPosition: `${(crop.x / (612 - crop.w)) * 100}% ${(crop.y / (792 - crop.h)) * 100}%` }} />
  );
}

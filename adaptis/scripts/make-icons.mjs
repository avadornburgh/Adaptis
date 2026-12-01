// Builds the PWA / app-store icons in public/icons from the Adaptis mark. Run: node scripts/make-icons.mjs
import sharp from "sharp";
const mark = (pad) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <rect width="32" height="32" fill="#FAFAF7"/>
  <g transform="translate(${pad} ${pad}) scale(${(32 - 2 * pad) / 32})">
    <circle cx="16" cy="8" r="5" fill="#67B860"/><path d="M3 15l13 4 13-4v11l-13 4-13-4z" fill="#8FCB86"/>
  </g></svg>`;
const out = [
  ["icon-192.png", 192, 3], ["icon-512.png", 512, 3],
  ["maskable-512.png", 512, 7], ["apple-touch-icon.png", 180, 4],
];
for (const [name, size, pad] of out)
  await sharp(Buffer.from(mark(pad))).resize(size, size).png().toFile(`public/icons/${name}`);
console.log("icons written");

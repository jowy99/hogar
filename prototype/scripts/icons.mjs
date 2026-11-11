import { chromium } from 'playwright';
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ICON_SVG = join(__dirname, '..', 'public', 'icons', 'icon.svg');
const ICONS_DIR = join(__dirname, '..', 'public', 'icons');

const SIZES = [
  { size: 180, file: 'icon-180.png' },
  { size: 192, file: 'icon-192.png' },
  { size: 512, file: 'icon-512.png' },
];

async function main() {
  const svg = await readFile(ICON_SVG, 'utf-8');
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setViewportSize({ width: 512, height: 512 });

  for (const { size, file } of SIZES) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(svg, { waitUntil: 'domcontentloaded' });
    const buffer = await page.screenshot({ type: 'png', fullPage: false });
    await writeFile(join(ICONS_DIR, file), buffer);
  }

  // Maskable variant: copia del 512
  const icon512 = await readFile(join(ICONS_DIR, 'icon-512.png'));
  await writeFile(join(ICONS_DIR, 'icon-512-maskable.png'), icon512);

  // Apple touch icon
  await writeFile(join(ICONS_DIR, 'apple-touch-icon.png'),
    await readFile(join(ICONS_DIR, 'icon-180.png')));

  await browser.close();
  console.log('✅ Iconos generados en public/icons/');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

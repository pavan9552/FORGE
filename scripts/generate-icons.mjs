import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

const sizes = [72, 96, 128, 144, 152, 192, 384, 512];
const inputSvg = path.join('public/icons/icon.svg');
const outputDir = 'public/icons';

async function generateIcons() {
  const svgBuffer = fs.readFileSync(inputSvg);

  for (const size of sizes) {
    await sharp(svgBuffer)
      .resize(size, size)
      .png()
      .toFile(path.join(outputDir, `icon-${size}x${size}.png`));
    console.log(`Generated icon-${size}x${size}.png`);
  }

  // Also create shortcut icons (simple dumbbell/utensils/trending icons)
  // We'll create simplified versions by modifying the SVG
  const shortcutSvg = `
<svg width="192" height="192" viewBox="0 0 192 192" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="192" height="192" rx="32" fill="#10B981"/>
  <path d="M96 48C71.5817 48 48 71.5817 48 96C48 120.418 71.5817 144 96 144C120.418 144 144 120.418 144 96C144 71.5817 120.418 48 96 48Z" fill="#0A0A0A"/>
  <path d="M96 64C78.3431 64 64 78.3431 64 96C64 113.657 78.3431 128 96 128C113.657 128 128 113.657 128 96C128 78.3431 113.657 64 96 64Z" fill="#10B981"/>
  <path d="M96 80C81.1716 80 68 93.1716 68 108C68 122.828 81.1716 136 96 136C110.828 136 124 122.828 124 108C124 93.1716 110.828 80 96 80Z" fill="#0A0A0A"/>
  <path d="M96 90C84.7115 90 75 99.7115 75 111C75 122.289 84.7115 132 96 132C107.289 132 117 122.289 117 111C117 99.7115 107.289 90 96 90Z" fill="#10B981"/>
  <rect x="88" y="148" width="16" height="32" rx="8" fill="#0A0A0A"/>
</svg>`;

  await sharp(Buffer.from(shortcutSvg))
    .resize(192, 192)
    .png()
    .toFile(path.join(outputDir, 'dumbbell.png'));
  console.log('Generated dumbbell.png');

  const utensilsSvg = `
<svg width="192" height="192" viewBox="0 0 192 192" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="192" height="192" rx="32" fill="#10B981"/>
  <path d="M56 56L136 136M136 56L56 136" stroke="#0A0A0A" stroke-width="12" stroke-linecap="round"/>
</svg>`;

  await sharp(Buffer.from(utensilsSvg))
    .resize(192, 192)
    .png()
    .toFile(path.join(outputDir, 'utensils.png'));
  console.log('Generated utensils.png');

  const trendingSvg = `
<svg width="192" height="192" viewBox="0 0 192 192" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="192" height="192" rx="32" fill="#10B981"/>
  <path d="M48 144L80 112L112 128L144 64" stroke="#0A0A0A" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
</svg>`;

  await sharp(Buffer.from(trendingSvg))
    .resize(192, 192)
    .png()
    .toFile(path.join(outputDir, 'trending.png'));
  console.log('Generated trending.png');
}

generateIcons().catch(console.error);
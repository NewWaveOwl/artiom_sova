import { readdirSync, existsSync, mkdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';

const files = new Set(['TransitPhone.png', 'TransitDesktop.png']);
const strip = new Set();
for (const name of readdirSync('src/data/projects').filter((f) =>
  f.endsWith('.js'),
)) {
  const { default: vault } = await import('../src/data/projects/' + name);
  vault.images.forEach((file) => files.add(file));
  if (vault.thumbnailStrip) vault.images.forEach((file) => strip.add(file));
}
const out = 'src/assets/compact/vaults';
mkdirSync(out, { recursive: true });
mkdirSync(out + '/strip', { recursive: true });
const selected = process.argv.slice(2);
let total = 0;
let count = 0;
for (const file of files) {
  if (selected.length && !selected.includes(file)) continue;
  count++;
  const src = ['projects', 'art']
    .map((d) => 'src/assets/' + d + '/' + file)
    .find(existsSync);
  if (!src) throw Error('Missing vault file ' + file);
  const dest = out + '/' + file.split('.')[0] + '.webp';
  // Preserve the typography of the previously exported poster artwork.
  const image = file.endsWith('.svg')
    ? 'src/assets/compact/' + file.replace('.svg', '.webp')
    : file.endsWith('.mp4')
      ? execFileSync(
          process.env.FFMPEG || 'ffmpeg',
          [
            '-loglevel',
            'error',
            '-ss',
            '2',
            '-i',
            src,
            '-frames:v',
            '1',
            '-f',
            'image2pipe',
            '-vcodec',
            'png',
            '-',
          ],
          { maxBuffer: 16 * 1024 * 1024 },
        )
      : src;
  const info = await sharp(image)
    .rotate()
    .resize(768, 960, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 82, effort: 5, smartSubsample: true })
    .toFile(dest);
  total += info.size;
  if (strip.has(file)) {
    const tile = await sharp(dest)
      .resize(110, 132, { fit: 'inside' })
      .webp({ quality: 76 })
      .toFile(out + '/strip/' + file.split('.')[0] + '.webp');
    total += tile.size;
  }
  console.log(file, statSync(src).size, info.width, info.height, info.size);
}
console.log(count + ' previews, ' + total + ' bytes');

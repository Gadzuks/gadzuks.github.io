import sharp from "sharp";
import { readdir, mkdir, stat } from "fs/promises";
import { join, basename, extname } from "path";

// Small WebP thumbnails of each film poster, for the "videos inside" peek on
// the Recent Work rows. Run after adding a poster to public/pictures/.
const PICTURES_DIR = "public/pictures";
const OUTPUT_DIR = "public/pictures/optimized";
const WIDTH = 240;

await mkdir(OUTPUT_DIR, { recursive: true });
const posters = (await readdir(PICTURES_DIR)).filter((f) => f.endsWith("-poster.png"));
for (const file of posters) {
  const out = join(OUTPUT_DIR, `${basename(file, extname(file))}-${WIDTH}w.webp`);
  await sharp(join(PICTURES_DIR, file)).resize(WIDTH).webp({ quality: 80 }).toFile(out);
  console.log(`  ${out} (${((await stat(out)).size / 1024).toFixed(1)} KB)`);
}

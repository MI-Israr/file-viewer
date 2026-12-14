import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const BLOG_IMAGES_DIR = path.join(process.cwd(), "public", "images", "blog");

async function processImages() {
  console.log("Scanning blog image directories...");
  let dirs;
  try {
    dirs = await fs.readdir(BLOG_IMAGES_DIR, { withFileTypes: true });
  } catch (err) {
    if (err.code === "ENOENT") {
      console.log(`Directory not found: ${BLOG_IMAGES_DIR}`);
      return;
    }
    throw err;
  }

  const articleDirs = dirs.filter((d) => d.isDirectory()).map((d) => d.name);

  if (articleDirs.length === 0) {
    console.log("No blog image directories found.");
    return;
  }

  for (const dir of articleDirs) {
    const slugDir = path.join(BLOG_IMAGES_DIR, dir);
    const cover1200Path = path.join(slugDir, "cover-1200.webp");

    try {
      await fs.access(cover1200Path);
    } catch {
      console.log(`Skipping ${dir}: no cover-1200.webp found.`);
      continue;
    }

    console.log(`Processing ${dir}...`);

    try {
      const fileBuffer = await fs.readFile(cover1200Path);
      const image = sharp(fileBuffer);
      const metadata = await image.metadata();

      if (!metadata.width || !metadata.height) {
        console.warn(`  [Warning] Could not read metadata for ${cover1200Path}`);
        continue;
      }

      const aspectRatio = metadata.width / metadata.height;
      const expectedRatio = 1200 / 630;
      const ratioDiff = Math.abs(aspectRatio - expectedRatio);

      // Verify aspect ratio (~1.91:1) with some tolerance
      if (ratioDiff > 0.1) {
        console.warn(`  [Warning] Aspect ratio is ${aspectRatio.toFixed(2)} (expected ~1.90). Skipping resize to avoid distortion.`);
        continue;
      }

      // If the image is larger than 1200, we should technically resize cover-1200 itself
      if (metadata.width > 1200) {
        console.log(`  Resizing original to exactly 1200x630...`);
        const resizedBuffer = await sharp(fileBuffer)
          .resize(1200, 630, { fit: "cover" })
          .webp({ quality: 82 })
          .toBuffer();
        await fs.writeFile(cover1200Path, resizedBuffer);
      }

      // Generate 768 version
      const cover768Path = path.join(slugDir, "cover-768.webp");
      await sharp(fileBuffer)
        .resize({ width: 768 }) // let sharp auto-calculate height to preserve aspect ratio strictly
        .webp({ quality: 80 })
        .toFile(cover768Path);
      console.log(`  Generated cover-768.webp`);

      // Generate 480 version
      const cover480Path = path.join(slugDir, "cover-480.webp");
      await sharp(fileBuffer)
        .resize({ width: 480 })
        .webp({ quality: 80 })
        .toFile(cover480Path);
      console.log(`  Generated cover-480.webp`);

    } catch (err) {
      console.error(`  [Error] Failed to process images for ${dir}:`, err);
    }
  }

  console.log("Image processing complete.");
}

processImages().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});

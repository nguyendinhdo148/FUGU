/**
 * Register the site's default images (already on Cloudinary under maxim-saigon/static) so the
 * admin can manage them. Each record carries its publicId, so replacing an image overwrites it on
 * Cloudinary and deleting removes it. Sections that already have images are skipped.
 *   npm run seed:media
 */
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { Media } from "../models/Media.js";

const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i + 1));
const publicIdOf = (url) => url.split("/upload/")[1].replace(/\.[a-z]+$/i, "");
const cdn = (file) => `https://res.cloudinary.com/az6nexra/image/upload/maxim-saigon/static/${file}`;

const SEED = {
  hero: range(6, (i) => ({ url: cdn(`banner/${i}.jpg`), title: `Banner ${i}`, alt: `Maxim Saigon - Image ${i}` })),
  "vip-lounge": range(5, (i) => ({ url: cdn(`table_viplounge/${i}.jpg`), title: `VIP Lounge ${i}`, alt: `Maxim Saigon VIP Lounge ${i}` })),
};

await connectDB();

for (const [section, items] of Object.entries(SEED)) {
  const existing = await Media.countDocuments({ section });
  if (existing) {
    console.log(`- ${section}: ${existing} image(s) already present, skipped`);
    continue;
  }
  await Media.insertMany(items.map((item, order) => ({ section, order, publicId: publicIdOf(item.url), ...item })));
  console.log(`+ ${section}: ${items.length} image(s) registered`);
}

await mongoose.disconnect();

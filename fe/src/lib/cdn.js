/**
 * Site images live on Cloudinary under maxim-saigon/static/<old public path>.
 * cdn("banner/1.jpg") → auto format + quality URL; pass `false` to get the original file.
 */
const BASE = "https://res.cloudinary.com/az6nexra/image/upload";

export const cdn = (path, transform = "f_auto,q_auto") => {
  const clean = path.replace(/^\//, "");
  if (transform === false) return `${BASE}/maxim-saigon/static/${clean}`;
  return `${BASE}/${transform}/maxim-saigon/static/${clean.replace(/\.[a-z]+$/i, "")}`;
};

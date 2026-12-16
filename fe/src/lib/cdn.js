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

/** A Cloudinary image with another transform ("f_auto,q_auto,w_800"); other addresses are returned as they are. */
export const resize = (url = "", transform) =>
  url.includes("res.cloudinary.com")
    ? url.replace(/\/image\/upload\/(?:[a-z]{1,3}_[^/]+\/)?/, `/image/upload/${transform}/`)
    : url;

/**
 * Sources of a full-width banner: a 3:4 centre crop on phones, the whole photo on larger screens.
 * src/static/home.html holds the same addresses, so the browser downloads the first banner only once.
 */
export const BANNER_PHONE = "(max-width: 767px)";
const widths = (url, transform, list) => list.map((w) => `${resize(url, `${transform},w_${w}`)} ${w}w`).join(", ");
export const bannerSources = (url) =>
  url.includes("res.cloudinary.com")
    ? {
        phone: widths(url, "f_auto,q_auto,c_fill,ar_3:4", [480, 800]),
        srcSet: widths(url, "f_auto,q_auto,c_limit", [1024, 1600, 1920]),
        src: resize(url, "f_auto,q_auto,c_limit,w_1600"),
      }
    : { src: url };

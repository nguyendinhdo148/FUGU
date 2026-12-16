import { useEffect } from "react";
import { tr, useLang } from "@/lib/i18n";

/**
 * Per-page SEO for the single-page app: title, description, canonical, Open Graph / Twitter,
 * robots and an optional page JSON-LD block. Everything is reset to the site defaults when the
 * page unmounts, so a blog post's tags never leak onto the next page.
 */
export const SITE_URL = "https://www.maximsaigon.vn";
export const SITE_NAME = "Maxim Saigon";
export const DEFAULT_IMAGE = "https://res.cloudinary.com/az6nexra/image/upload/maxim-saigon/static/og/home.jpg";

export const DEFAULT_SEO = {
  title: "Maxim Saigon | Restaurant & Lounge in Ho Chi Minh City",
  description: "Premium Asian-European restaurant & bar at 13-15-17 Đồng Khởi, District 1, Ho Chi Minh City – refined cuisine, live music, cocktails and private VIP rooms.",
  path: "/",
  image: DEFAULT_IMAGE,
  type: "restaurant",
};

const ROBOTS_INDEX = "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";
const ROBOTS_NOINDEX = "noindex, follow";

const setMeta = (key, content, property = false) => {
  const attr = property ? "property" : "name";
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content || "");
};

const setCanonical = (href) => {
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", "canonical");
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
};

/** hreflang links: the plain address is English (and the default), ?lang=vi is Vietnamese. */
const setAlternates = (url) => {
  document.head.querySelectorAll("link[data-seo-alt]").forEach((el) => el.remove());
  if (!url) return;
  for (const [hreflang, href] of [["en", url], ["vi", `${url}?lang=vi`], ["x-default", url]]) {
    const el = document.createElement("link");
    el.rel = "alternate";
    el.hreflang = hreflang;
    el.href = href;
    el.dataset.seoAlt = "";
    document.head.appendChild(el);
  }
};

const setJsonLd = (data) => {
  let el = document.head.querySelector('script[data-seo="page"]');
  if (!data) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement("script");
    el.type = "application/ld+json";
    el.dataset.seo = "page";
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(data);
};

export const absoluteUrl = (path = "/") => (/^https?:\/\//.test(path) ? path : `${SITE_URL}${path.startsWith("/") ? "" : "/"}${path}`);

const clip = (text, max) => {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1).replace(/\s+\S*$/, "")}…` : clean;
};

const apply = ({ title, description, path, image, type, noindex, jsonLd, imageAlt, bilingual, lang }) => {
  const base = absoluteUrl(path);
  const url = bilingual && lang === "vi" ? `${base}?lang=vi` : base;
  const desc = clip(description, 160);
  document.title = title;
  setMeta("description", desc);
  setMeta("robots", noindex ? ROBOTS_NOINDEX : ROBOTS_INDEX);
  setCanonical(url);
  setAlternates(bilingual && !noindex ? base : null);
  setMeta("og:locale", lang === "vi" ? "vi_VN" : "en_US", true);
  setMeta("og:title", title, true);
  setMeta("og:description", desc, true);
  setMeta("og:type", type, true);
  setMeta("og:url", url, true);
  setMeta("og:image", image, true);
  setMeta("og:image:alt", imageAlt || title, true);
  setMeta("twitter:title", title);
  setMeta("twitter:description", desc);
  setMeta("twitter:image", image);
  setJsonLd(jsonLd);
};

/**
 * useSeo({ title, description, path, image, type, noindex, jsonLd, bilingual })
 * `bilingual`: the page exists in both languages (adds hreflang, and a canonical per language).
 * Pass `null` while the page's data is still loading to keep whatever is there.
 */
export function useSeo(options) {
  const lang = useLang();
  const key = options ? JSON.stringify(options) : null;
  useEffect(() => {
    if (!key) return undefined;
    const o = JSON.parse(key);
    const defaults = { ...DEFAULT_SEO, title: tr(DEFAULT_SEO.title), description: tr(DEFAULT_SEO.description), lang };
    apply({
      ...defaults,
      ...o,
      title: o.title ? (o.title.includes(SITE_NAME) ? o.title : `${o.title} | ${SITE_NAME}`) : defaults.title,
      image: o.image || DEFAULT_IMAGE,
      // A page without its own canonical (login, 404…) points at itself.
      path: o.path || window.location.pathname,
    });
    return () => apply({ ...defaults, jsonLd: null });
  }, [key, lang]);
}

export const breadcrumbLd = (items) => ({
  "@type": "BreadcrumbList",
  itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: absoluteUrl(it.path) })),
});

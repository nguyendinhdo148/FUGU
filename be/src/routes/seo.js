import { Router } from "express";
import { Post } from "../models/Post.js";
import { env } from "../config/env.js";
import { asyncHandler } from "../utils/httpError.js";

/**
 * Search engines & link previews.
 *  - GET /api/seo/sitemap.xml        home, journal and every published post (Vercel serves it at /sitemap.xml).
 *  - GET /api/seo/share/blog/:slug   a small HTML page with the post's title, description and cover, for
 *    link-preview bots (Facebook, Zalo, X, Telegram…) that don't run JavaScript. Vercel sends only those
 *    bots here (user-agent rewrite); people and Googlebot get the normal app at the same URL.
 */
const router = Router();

const DEFAULT_IMAGE = "https://res.cloudinary.com/az6nexra/image/upload/maxim-saigon/static/og/home.jpg";
const xml = (s) =>
  String(s ?? "").replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[c]);
const html = (s) => String(s ?? "").replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[c]);
const day = (d) => (d ? new Date(d).toISOString() : undefined);
const shareImage = (url) =>
  url?.includes("res.cloudinary.com") && url.includes("/upload/")
    ? url.replace("/upload/", "/upload/c_fill,g_auto,w_1200,h_630,f_jpg,q_auto/")
    : url || DEFAULT_IMAGE;
const clip = (text, max) => {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1).replace(/\s+\S*$/, "")}…` : clean;
};

let cached = { at: 0, body: "" };
const SITEMAP_TTL_MS = 30 * 60 * 1000;

router.get(
  "/sitemap.xml",
  asyncHandler(async (_req, res) => {
    if (!cached.body || Date.now() - cached.at > SITEMAP_TTL_MS) {
      const site = env.siteUrl;
      const posts = await Post.find({ status: "published" })
        .select("slug title cover updatedAt publishedAt")
        .sort({ publishedAt: -1 })
        .limit(5000)
        .lean();
      const latest = posts.reduce((max, p) => Math.max(max, new Date(p.updatedAt || p.publishedAt || 0).getTime()), 0);
      const urls = [
        { loc: `${site}/`, changefreq: "weekly", priority: "1.0", image: DEFAULT_IMAGE, title: "Maxim Saigon" },
        { loc: `${site}/blog`, changefreq: "daily", priority: "0.8", lastmod: latest ? new Date(latest).toISOString() : undefined },
        ...posts.map((p) => ({
          loc: `${site}/blog/${encodeURIComponent(p.slug)}`,
          lastmod: day(p.updatedAt || p.publishedAt),
          changefreq: "monthly",
          priority: "0.6",
          image: p.cover?.url,
          title: p.title,
        })),
      ];
      cached = {
        at: Date.now(),
        body:
          `<?xml version="1.0" encoding="UTF-8"?>\n` +
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n` +
          urls
            .map(
              (u) =>
                `  <url>\n    <loc>${xml(u.loc)}</loc>\n` +
                (u.lastmod ? `    <lastmod>${u.lastmod}</lastmod>\n` : "") +
                `    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n` +
                (u.image ? `    <image:image><image:loc>${xml(u.image)}</image:loc><image:title>${xml(u.title)}</image:title></image:image>\n` : "") +
                `  </url>`
            )
            .join("\n") +
          `\n</urlset>\n`,
      };
    }
    res.set("Cache-Control", "public, max-age=1800").type("application/xml").send(cached.body);
  })
);

router.get(
  "/share/blog/:slug",
  asyncHandler(async (req, res) => {
    const slug = String(req.params.slug).slice(0, 200);
    const site = env.siteUrl;
    const post = await Post.findOne({ slug, status: "published" })
      .select("title slug excerpt offer cover publishedAt updatedAt category")
      .lean();
    const url = post ? `${site}/blog/${encodeURIComponent(post.slug)}` : `${site}/blog`;
    const title = post ? `${post.title} | Maxim Saigon` : "Maxim Journal | Maxim Saigon";
    const description = clip(post ? post.excerpt || post.offer || post.title : "Stories, events and offers from Maxim Saigon.", 200);
    const image = shareImage(post?.cover?.url);
    res
      .status(post ? 200 : 404)
      .set("Cache-Control", "public, max-age=600")
      .type("html")
      .send(`<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8" />
<title>${html(title)}</title>
<meta name="description" content="${html(description)}" />
<link rel="canonical" href="${html(url)}" />
<meta property="og:site_name" content="Maxim Saigon" />
<meta property="og:locale" content="vi_VN" />
<meta property="og:type" content="${post ? "article" : "website"}" />
<meta property="og:title" content="${html(title)}" />
<meta property="og:description" content="${html(description)}" />
<meta property="og:url" content="${html(url)}" />
<meta property="og:image" content="${html(image)}" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="${html(post?.title || "Maxim Saigon")}" />
${post?.publishedAt ? `<meta property="article:published_time" content="${day(post.publishedAt)}" />\n` : ""}${post?.updatedAt ? `<meta property="article:modified_time" content="${day(post.updatedAt)}" />\n` : ""}<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${html(title)}" />
<meta name="twitter:description" content="${html(description)}" />
<meta name="twitter:image" content="${html(image)}" />
</head>
<body>
<h1>${html(post?.title || "Maxim Journal")}</h1>
<p>${html(description)}</p>
<p><a href="${html(url)}">${html(url)}</a></p>
</body>
</html>
`);
  })
);

export default router;

import sanitizeHtml from "sanitize-html";

/**
 * Whitelist for blog HTML coming from the TipTap editor.
 * Keeps formatting, images, uploaded <video>s and embeds from a few video sites;
 * scripts, event handlers, javascript: links and other iframes are stripped.
 */
const VIDEO_HOSTS = [
  "www.youtube.com",
  "www.youtube-nocookie.com",
  "youtube.com",
  "player.vimeo.com",
  "www.facebook.com",
  "www.tiktok.com",
];

const OPTIONS = {
  allowedTags: [
    "p", "br", "hr", "h2", "h3", "h4", "strong", "b", "em", "i", "u", "s", "mark", "code", "pre",
    "blockquote", "ul", "ol", "li", "a", "img", "figure", "figcaption", "video", "source", "iframe", "div", "span",
  ],
  allowedAttributes: {
    a: ["href", "target", "rel"],
    img: ["src", "alt", "title", "width", "height", "loading"],
    video: ["src", "controls", "poster", "width", "height", "playsinline", "preload", "muted", "loop"],
    source: ["src", "type"],
    iframe: ["src", "width", "height", "allow", "allowfullscreen", "frameborder", "title", "loading"],
    div: ["data-youtube-video", "data-video-embed", "class"],
    "*": ["style"],
  },
  allowedStyles: {
    "*": { "text-align": [/^(left|right|center|justify)$/] },
  },
  allowedClasses: { div: ["video-embed"] },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  allowedSchemesByTag: { img: ["https"], video: ["https"], source: ["https"], iframe: ["https"] },
  allowedIframeHostnames: VIDEO_HOSTS,
  allowProtocolRelative: false,
  // Drop media whose src was removed (e.g. a non-https image or an iframe from another site).
  exclusiveFilter: (frame) => ["img", "iframe", "source"].includes(frame.tag) && !frame.attribs.src,
  transformTags: {
    a: (tagName, attribs) => ({
      tagName,
      attribs: { ...attribs, target: "_blank", rel: "noopener noreferrer nofollow" },
    }),
    img: (tagName, attribs) => ({ tagName, attribs: { ...attribs, loading: "lazy" } }),
    video: (tagName, attribs) => ({
      tagName,
      attribs: { ...attribs, controls: "", playsinline: "", preload: "metadata" },
    }),
  },
};

export const sanitizePostHtml = (html = "") => sanitizeHtml(String(html), OPTIONS);

/** Plain-text excerpt from HTML (for cards / meta description). */
export const textExcerpt = (html = "", length = 220) => {
  const text = sanitizeHtml(String(html), { allowedTags: [], allowedAttributes: {} }).replace(/\s+/g, " ").trim();
  return text.length > length ? `${text.slice(0, length).replace(/\s+\S*$/, "")}…` : text;
};

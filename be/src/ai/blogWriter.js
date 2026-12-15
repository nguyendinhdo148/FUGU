/**
 * AI writing help for the blog editor (Groq, JSON mode).
 *  - draft:   write a whole post from a topic + notes
 *  - rewrite: improve / shorten / expand / change tone / fix / translate a passage
 *  - meta:    suggest titles, an excerpt, tags and a category for the current post
 * Output HTML always goes through the same sanitizer as user-written posts.
 */
import { groqChat } from "./groq.js";
import { Dish } from "../models/Dish.js";
import { POST_CATEGORIES } from "../models/Post.js";
import { sanitizePostHtml, textExcerpt } from "../utils/sanitizePost.js";

const RESTAURANT = `Maxim Saigon – Restaurant & Lounge: Asian-European fusion restaurant and bar at 13-15-17 Dong Khoi, District 1, Ho Chi Minh City.
Hotline / Zalo: 085 587 3979. Opening hours: Mon–Fri 11:00–24:00, Sat–Sun 15:30–24:00. Spaces: main dining hall, VIP rooms (VIP 1, VIP 2, VIP 3.x),
2nd-floor VIP Lounge (20–30 guests) for private parties and corporate events. Live music in the evenings. Website: maximsaigon.vn (online table booking).`;

const STYLE_RULES = `Writing rules:
- Elegant, warm, premium hospitality voice. Natural Vietnamese (or English if asked). No emojis unless the tone is "vui tươi".
- Write everything in the article's language, including restaurant details (e.g. "phòng VIP", "sảnh chính" in Vietnamese).
- Never invent facts that were not given: no made-up prices, dates, promotions, dish names, chef names, awards or statistics.
  When a specific fact is needed but unknown, write the placeholder [cần bổ sung] so the editor fills it in.
- HTML only with these tags: <h2>, <h3>, <p>, <strong>, <em>, <ul>, <ol>, <li>, <blockquote>. No <h1>, no inline styles, no images, no links.`;

const TONES = {
  "sang-trong": "sang trọng, tinh tế",
  "than-thien": "thân thiện, gần gũi",
  "vui-tuoi": "vui tươi, năng động (có thể dùng 1–2 emoji)",
  "chuyen-nghiep": "chuyên nghiệp, ngắn gọn (phù hợp khách doanh nghiệp)",
};
const LENGTHS = { short: "khoảng 250–350 chữ", medium: "khoảng 500–700 chữ", long: "khoảng 900–1200 chữ" };

const REWRITE_MODES = {
  improve: "Viết lại cho hay, mượt và cuốn hút hơn, giữ nguyên ý.",
  shorten: "Rút gọn còn khoảng một nửa, giữ ý chính.",
  expand: "Viết dài hơn khoảng gấp đôi, thêm chi tiết cảm xúc và mô tả (không bịa sự kiện/giá).",
  formal: "Chuyển sang giọng trang trọng, lịch sự.",
  friendly: "Chuyển sang giọng thân thiện, gần gũi.",
  fix: "Chỉ sửa lỗi chính tả, ngữ pháp và dấu câu; giữ nguyên văn phong.",
  "to-en": "Dịch sang tiếng Anh tự nhiên, phong cách nhà hàng cao cấp.",
  "to-vi": "Dịch sang tiếng Việt tự nhiên, phong cách nhà hàng cao cấp.",
};

const VIETNAMESE = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
const languageOf = (text) => (VIETNAMESE.test(text) ? "Vietnamese (tiếng Việt có dấu)" : "English");

const parseJson = (text = "") => {
  try {
    return JSON.parse(text);
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    if (match) return JSON.parse(match[0]);
    throw new Error("AI trả về sai định dạng, vui lòng thử lại");
  }
};

const ask = async (system, user, maxTokens = 3000) => {
  const reply = await groqChat({
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    json: true,
    reasoning: "low",
    temperature: 0.7,
    maxTokens,
  });
  return parseJson(reply.content);
};

const menuContext = async () => {
  const dishes = await Dish.find({ active: true }).sort({ order: 1 }).limit(30).select("name category price description").lean();
  if (!dishes.length) return "No dishes are listed in the database yet.";
  return (
    "Dishes currently on the menu (you may mention these, with these exact prices in VND):\n" +
    dishes.map((d) => `- ${d.name}${d.category ? ` (${d.category})` : ""}: ${d.price.toLocaleString("vi-VN")} ₫${d.description ? ` – ${d.description.slice(0, 120)}` : ""}`).join("\n")
  );
};

const cleanTags = (tags) =>
  [
    ...new Set(
      (Array.isArray(tags) ? tags : [])
        .map((t) => String(t).toLowerCase().replace(/^#/, "").replace(/[_-]+/g, " ").trim())
        .filter(Boolean)
    ),
  ].slice(0, 6);
const pickCategory = (c) => (POST_CATEGORIES.includes(c) ? c : undefined);

export const draftPost = async ({ topic, notes = "", tone = "sang-trong", length = "medium", language = "vi" }) => {
  const system = `You are the content writer of ${RESTAURANT}\n\n${STYLE_RULES}\n\n${await menuContext()}

Return JSON: {"title": string (max 90 chars, catchy), "excerpt": string (1–2 sentences, max 220 chars),
"category": one of ${JSON.stringify(POST_CATEGORIES)}, "tags": string[] (3–6 short lowercase tags in the article's language, words separated by spaces), "html": string (the article body)}.
The body starts with an engaging intro paragraph, uses 2–4 <h2> sections, and ends with a short call to action to book a table on the website or call the hotline.`;
  const user = `Chủ đề: ${topic}
Thông tin / ghi chú từ nhà hàng (chỉ dùng những gì có ở đây và thông tin nhà hàng ở trên): ${notes || "(không có)"}
Giọng văn: ${TONES[tone] || TONES["sang-trong"]}. Độ dài: ${LENGTHS[length] || LENGTHS.medium}.
Ngôn ngữ: ${language === "en" ? "English" : "Tiếng Việt"}.`;
  const out = await ask(system, user, length === "long" ? 5000 : 3500);
  const html = sanitizePostHtml(out.html || "");
  if (!html) throw new Error("AI chưa viết được nội dung, vui lòng thử lại");
  return {
    title: String(out.title || topic).slice(0, 160),
    excerpt: String(out.excerpt || textExcerpt(html)).slice(0, 400),
    category: pickCategory(out.category),
    tags: cleanTags(out.tags),
    html,
  };
};

export const rewritePassage = async ({ html, mode }) => {
  const instruction = REWRITE_MODES[mode];
  if (!instruction) throw new Error("Kiểu chỉnh sửa không hợp lệ");
  const system = `You edit blog passages for ${RESTAURANT}\n\n${STYLE_RULES}
Keep the same HTML structure type (paragraphs stay paragraphs, lists stay lists). Return JSON: {"html": string}.`;
  const keepLanguage = mode.startsWith("to-") ? "" : `\nKeep the passage in ${languageOf(html)}.`;
  const out = await ask(system, `Yêu cầu: ${instruction}${keepLanguage}\n\nĐoạn cần sửa (HTML):\n${html}`, 3500);
  const result = sanitizePostHtml(out.html || "");
  if (!result) throw new Error("AI chưa sửa được đoạn này, vui lòng thử lại");
  return { html: result };
};

export const suggestMeta = async ({ title = "", html = "" }) => {
  const text = textExcerpt(html, 4000);
  const language = languageOf(`${title} ${text}`);
  const system = `You write SEO-friendly metadata for blog posts of ${RESTAURANT}
The post is written in ${language}. Write the titles, excerpt and tags in ${language} too.
Return JSON: {"titles": string[3] (catchy, max 90 chars each), "excerpt": string (max 220 chars),
"tags": string[] (3–6 short lowercase tags, words separated by spaces), "category": one of ${JSON.stringify(POST_CATEGORIES)}}. Do not invent facts.`;
  const out = await ask(system, `Tiêu đề hiện tại: ${title || "(chưa có)"}\n\nNội dung:\n${text || "(trống)"}`, 1500);
  return {
    titles: (Array.isArray(out.titles) ? out.titles : []).map((t) => String(t).slice(0, 160)).filter(Boolean).slice(0, 3),
    excerpt: String(out.excerpt || "").slice(0, 400),
    tags: cleanTags(out.tags),
    category: pickCategory(out.category),
  };
};

// ---------- Beautify: better wording + richer layout, media untouched ----------

// Images, uploaded videos and video embeds are swapped for [[MEDIA_n]] tokens so the model can move
// but never alter or drop them; anything it forgets is appended at the end.
const MEDIA_RE =
  /<img\b[^>]*>|<video\b[\s\S]*?<\/video>|<div\b[^>]*data-(?:youtube-video|video-embed)[^>]*>[\s\S]*?<\/div>/gi;

export const beautifyPost = async ({ title = "", html }) => {
  const media = [];
  const tokenized = html.replace(MEDIA_RE, (m) => {
    media.push(m);
    return `<p>[[MEDIA_${media.length}]]</p>`;
  });
  const language = languageOf(`${title} ${tokenized}`);
  const system = `You are the senior editor of ${RESTAURANT}

Polish and lay out a blog post so it reads beautifully on the website. The post is in ${language}; keep that language,
and write any restaurant details you mention (spaces, rooms, hours) in ${language} too – no English words in a Vietnamese post.
1. Wording: smoother, more vivid, premium hospitality voice. Keep every fact (dates, times, prices, names) exactly; add no new facts.
2. Layout:
   - Open with a short, engaging intro paragraph.
   - Split the body into 2–4 sections with <h2> headings (and <h3> if useful). Short paragraphs (2–4 sentences).
   - <strong> for key information (dates, times, prices, offers, place names); <em> for a little emphasis.
   - Turn lists of details (programme, menu items, what's included, how to book) into <ul> or <ol>.
   - One <blockquote> with a memorable sentence from the post, if it fits.
   - Wrap the single most important offer or call-out in <mark> (at most twice).
   - End with a short call to action (book on the website or call 085 587 3979).
3. Tokens like [[MEDIA_1]] are images/videos: keep every token exactly once, each in its own <p>, placed where it fits best.
Allowed tags only: <h2>, <h3>, <p>, <strong>, <em>, <mark>, <ul>, <ol>, <li>, <blockquote>. No styles, no links, no images.
Return JSON: {"html": string}.`;
  const out = await ask(system, `Tiêu đề: ${title || "(chưa có)"}\n\nNội dung hiện tại (HTML):\n${tokenized}`, 6000);
  let result = String(out.html || "");
  if (!result.trim()) throw new Error("AI chưa làm đẹp được bài này, vui lòng thử lại");
  // Put the media back (only tokens we created; unknown ones are dropped).
  const used = new Set();
  result = result.replace(/(?:<p>\s*)?\[\[MEDIA_(\d+)\]\](?:\s*<\/p>)?/g, (_m, n) => {
    const i = Number(n) - 1;
    if (!media[i] || used.has(i)) return "";
    used.add(i);
    return media[i];
  });
  media.forEach((m, i) => {
    if (!used.has(i)) result += m;
  });
  return { html: sanitizePostHtml(result) };
};

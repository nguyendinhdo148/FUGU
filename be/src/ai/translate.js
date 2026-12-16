/**
 * Vietnamese ↔ English translation for dishes and posts (Groq, JSON mode).
 * Staff check the result in the editor before saving; nothing is translated on its own.
 */
import { groqChat } from "./groq.js";
import { sanitizePostHtml } from "../utils/sanitizePost.js";

const LANGUAGES = {
  en: "English (warm, refined hospitality voice)",
  vi: "Vietnamese (tiếng Việt có dấu, văn phong nhà hàng cao cấp, tự nhiên)",
};
const rules = (target) => `You translate website texts of Maxim Saigon, an Asian-European restaurant & lounge in Ho Chi Minh City, into ${LANGUAGES[target]}.
- Translate faithfully and naturally, never word for word. Add nothing, leave nothing out.
- Keep numbers, prices, dates, times, phone numbers, brand names and proper food names (Wagyu, Phở, Teppanyaki…) unchanged.
- Text that is already in the target language stays as it is.`;

const ask = async (system, user, maxTokens) => {
  const reply = await groqChat({
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    json: true,
    reasoning: "low",
    temperature: 0.2,
    maxTokens,
  });
  try {
    return JSON.parse(reply.content);
  } catch {
    throw new Error("AI trả về sai định dạng, vui lòng thử lại");
  }
};

// Same limits as the Dish / Post models and the About us page.
const LIMITS = { name: 120, category: 120, description: 1500, time: 40, title: 160, excerpt: 400, offer: 140, eyebrow: 120, lead: 400, year: 60, tagline: 160, body: 3000 };
const LIST_ITEM = { ingredients: 60, tags: 40, highlights: 160 };

/** Translate an object of short texts / string lists, keeping its keys. Empty fields are skipped. */
export const translateFields = async (source, target) => {
  const input = Object.fromEntries(Object.entries(source).filter(([, v]) => (Array.isArray(v) ? v.length : v)));
  if (!Object.keys(input).length) return {};
  const out = await ask(
    `${rules(target)}\nThe user sends a JSON object. Return a JSON object with exactly the same keys and the translated values (lists stay lists of the same length).`,
    JSON.stringify(input),
    4000
  );
  const result = {};
  for (const [key, value] of Object.entries(input)) {
    if (Array.isArray(value)) {
      if (Array.isArray(out[key])) result[key] = out[key].map((t) => String(t).trim().slice(0, LIST_ITEM[key])).filter(Boolean).slice(0, value.length);
    } else if (typeof out[key] === "string") result[key] = out[key].trim().slice(0, LIMITS[key]);
  }
  return result;
};

const CHUNK = 4000;
const TOKEN = /\[\[\d+\]\]/g;

/** Media and every tag with attributes become [[n]] so the model can't alter links, images or videos. */
export const tokenize = (html) => {
  const kept = [];
  const keep = (m) => `[[${kept.push(m)}]]`;
  const text = html
    .replace(/<img\b[^>]*>|<(video|iframe)\b[\s\S]*?<\/\1>/gi, keep)
    .replace(/<[a-z][a-z0-9]*\s[^>]*>/gi, keep);
  return { text, restore: (s) => s.replace(/\[\[(\d+)\]\]/g, (_m, n) => kept[n - 1] ?? "") };
};

/** Split after closing block tags, so a chunk never cuts a paragraph. */
export const chunk = (text) => {
  const parts = text.split(/(?<=<\/(?:p|h2|h3|h4|li|blockquote|figure)>)/i);
  const out = [""];
  for (const p of parts) {
    if (out.at(-1) && out.at(-1).length + p.length > CHUNK) out.push("");
    out[out.length - 1] += p;
  }
  return out;
};

const tokensOf = (s) => (s.match(TOKEN) || []).sort().join();

const translateHtml = async (html, target) => {
  const { text, restore } = tokenize(html);
  const system = `${rules(target)}
The user sends part of an HTML article. Translate the text and keep every HTML tag as it is, in the same order.
Marks like [[3]] stand for links, images and videos: keep each one exactly once, in its place.
Return JSON: {"html": string}.`;
  let result = "";
  for (const part of chunk(text)) {
    if (!part.replace(TOKEN, "").replace(/<[^>]+>/g, "").trim()) {
      result += part; // only media, nothing to translate
      continue;
    }
    let done = "";
    for (let attempt = 0; attempt < 2 && !done; attempt += 1) {
      const out = await ask(system, part, 5000);
      if (typeof out.html === "string" && out.html.trim() && tokensOf(out.html) === tokensOf(part)) done = out.html;
    }
    if (!done) throw new Error("AI làm mất ảnh hoặc link khi dịch, vui lòng thử lại");
    result += done;
  }
  return sanitizePostHtml(restore(result));
};

export const translatePost = async ({ target, html = "", ...fields }) => {
  const result = await translateFields(fields, target);
  if (html.trim()) result.content = await translateHtml(html, target);
  return result;
};

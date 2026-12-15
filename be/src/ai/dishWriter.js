/**
 * AI help for the dish form (Groq, JSON mode): from a dish name (+ optional notes) suggest
 * the small category line, a menu description, highlighted ingredients and preparation time.
 * Never suggests a price – that is always entered by staff.
 */
import { groqChat } from "./groq.js";
import { Dish } from "../models/Dish.js";

const LANGUAGES = {
  en: "English (premium restaurant menu style)",
  vi: "Vietnamese (tiếng Việt có dấu, văn phong thực đơn nhà hàng cao cấp)",
};

const parseJson = (text = "") => {
  try {
    return JSON.parse(text);
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    if (match) return JSON.parse(match[0]);
    throw new Error("AI trả về sai định dạng, vui lòng thử lại");
  }
};

const clip = (value, max) => String(value ?? "").trim().slice(0, max);

/** A few existing dishes so the AI matches the house style. */
const styleExamples = async (excludeId) => {
  const dishes = await Dish.find({ ...(excludeId ? { _id: { $ne: excludeId } } : {}), description: { $ne: "" } })
    .sort({ order: 1 })
    .limit(4)
    .select("name category description ingredients time")
    .lean();
  if (!dishes.length) return "";
  return (
    "Existing dishes on this menu (match their style and length, do not copy them):\n" +
    dishes
      .map((d) => `- ${d.name} | ${d.category} | ${d.time} | ${d.ingredients.join(", ")}\n  ${d.description.slice(0, 220)}`)
      .join("\n")
  );
};

export const writeDish = async ({ name, notes = "", language = "en", dishId }) => {
  const system = `You write menu copy for Maxim Saigon – an elegant Asian-European fusion restaurant & lounge in District 1, Ho Chi Minh City.
Write in ${LANGUAGES[language] || LANGUAGES.en}.

Return ONLY a JSON object:
{
  "category": "short line shown above the dish name: course + 2–3 word character, e.g. \\"${language === "vi" ? "Món chính · Đậm đà" : "Main course · Rich & hearty"}\\" (max 60 chars). Choose words that fit THIS dish – do not reuse the example's words",
  "description": "2–3 sentences (35–70 words), sensory and appetising: cooking technique, texture, flavour, how it is served. No price, no emojis, no hype words like 'best'.",
  "ingredients": ["3–6 highlighted ingredients, 1–3 words each, most distinctive first"],
  "time": "realistic preparation time, e.g. \\"${language === "vi" ? "15–20 phút" : "20–25 min"}\\""
}

Rules:
- Base everything on the dish name and the staff notes. Use the classic/typical recipe for that dish; do not invent awards, origins of specific farms, chef names or prices.
- If the notes mention ingredients or a technique, they take priority.
- Every field, including "category" and "ingredients", is written in that language.
- Keep proper food names as they are (e.g. Wagyu, Teppanyaki, Phở).

${await styleExamples(dishId)}`;

  const reply = await groqChat({
    messages: [
      { role: "system", content: system },
      { role: "user", content: `Dish name: ${name}${notes ? `\nStaff notes: ${notes}` : ""}` },
    ],
    json: true,
    reasoning: "low",
    temperature: 0.7,
    maxTokens: 1200,
  });
  const out = parseJson(reply.content);

  const ingredients = [
    ...new Set((Array.isArray(out.ingredients) ? out.ingredients : []).map((i) => clip(i, 60)).filter(Boolean)),
  ].slice(0, 6);
  return {
    category: clip(out.category, 120),
    description: clip(out.description, 1500),
    ingredients,
    time: clip(out.time, 40),
  };
};

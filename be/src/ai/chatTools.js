/**
 * Read-only tools the chatbot can call to look things up in MongoDB.
 * The model only picks a tool and its arguments; every query here is fixed and whitelisted,
 * so it can never write, delete or read anything outside what a visitor may see.
 *
 * Each tool returns { data, cards }:
 *  - data:  compact JSON the model reads to write its answer;
 *  - cards: what the chat window shows under the answer (photos, dishes, tables, links).
 */
import { Dish } from "../models/Dish.js";
import { Media } from "../models/Media.js";
import { loadContact, openingStatus } from "./liveContext.js";
import { Booking } from "../models/Booking.js";
import { TableLock } from "../models/TableLock.js";
import { Post, timingOf } from "../models/Post.js";
import { TABLES } from "../config/tables.js";
import { BOOKING_RULES, checkBookingSlot, hoursForDate, isUpcoming, nowInVietnam } from "../config/booking.js";

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const vnd = (n) => `${Math.round(n).toLocaleString("vi-VN")} ₫`;
const clamp = (n, min, max, fallback) => (Number.isFinite(Number(n)) ? Math.min(max, Math.max(min, Number(n))) : fallback);

/** Vietnamese-insensitive search: "tom" also finds "tôm". */
const fold = (s = "") =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();

const MENU_FILES = [
  { title: "Food Menu (PDF)", url: "https://drive.google.com/file/d/1E1_K4RaNCdu9QGxk4Jf8igxY7hm_GHSM/view" },
  { title: "Drink Menu (PDF)", url: "https://drive.google.com/file/d/1KKTKok8rwxqCn-Sb5RoxlAzXmMdbN5ui/view" },
];

const PHOTO_SECTIONS = {
  space: ["hero", "gallery"],
  "vip-lounge": ["vip-lounge"],
  all: ["hero", "vip-lounge", "gallery"],
};

const TABLE_TYPE_LABEL = { regular: "Bàn thường", vip: "Phòng VIP", "private-room": "Phòng riêng", lounge: "VIP Lounge (tầng 2)" };

/** Max guests from "4-6 persons" → 6. */
const maxGuests = (capacity = "") => Number((capacity.match(/(\d+)\D*$/) || [])[1]) || 0;

const tablePhotos = async () => {
  const items = await Media.find({ section: "table", active: true }).select("url meta").lean();
  return Object.fromEntries(items.filter((m) => m.meta?.tableId).map((m) => [m.meta.tableId, m.url]));
};

// ---------------------------------------------------------------------------

/** Post HTML → plain text, so the model can read a program's real conditions. */
const plainText = (html = "") =>
  html
    .replace(/<(script|style|iframe)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\/(p|li|h[1-6]|div)>|<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")
    .trim();

const ddmm = (ymd) => (ymd ? ymd.split("-").reverse().join("/") : "");
const period = (p) => (p.startDate === p.endDate ? ddmm(p.endDate) : `${ddmm(p.startDate)} – ${ddmm(p.endDate)}`);
const TIMING_LABEL = { upcoming: "Sắp diễn ra", ongoing: "Đang diễn ra", ended: "Đã kết thúc" };

const postCard = (p) => {
  const timing = timingOf(p);
  return {
    type: "post",
    key: `post:${p._id}`,
    title: p.title,
    subtitle: timing ? `${TIMING_LABEL[timing]} · ${period(p)}` : p.category,
    text: p.offer || p.excerpt?.slice(0, 120),
    image: p.cover?.url || null,
    url: `/blog/${p.slug}`,
    badge: p.type === "promotion" ? "Ưu đãi" : p.type === "event" ? "Sự kiện" : "Blog",
  };
};

const tools = {
  search_dishes: {
    description:
      "Search the restaurant's dishes (name, category, description, ingredients, price in VND, photo). " +
      "Use for any question about food, the menu, prices, ingredients, vegetarian options, signature dishes. " +
      "Leave query empty to list dishes.",
    parameters: {
      type: "object",
      properties: {
        query: { type: "string", description: "Words to look for, e.g. 'tôm', 'beef', 'chay', 'dessert'." },
        max_price: { type: "number", description: "Highest price in VND, e.g. 300000." },
        limit: { type: "integer", description: "How many dishes to return (1-8, default 6)." },
      },
    },
    run: async ({ query = "", max_price, limit }) => {
      const all = await Dish.find({ active: true }).sort({ order: 1 }).select("-publicId -updatedBy").lean();
      const words = fold(String(query)).split(/\s+/).filter((w) => w.length > 1);
      let dishes = all.filter((d) => {
        if (max_price && d.price > Number(max_price)) return false;
        if (!words.length) return true;
        const hay = fold([d.name, d.category, d.description, ...(d.ingredients || [])].join(" "));
        return words.some((w) => hay.includes(w));
      });
      dishes = dishes.slice(0, clamp(limit, 1, 8, 6));
      return {
        data: {
          note: "Regular à la carte dishes at their normal prices. Promotions/events are separate programs and do NOT change these prices.",
          total_dishes_on_menu: all.length,
          found: dishes.length,
          dishes: dishes.map((d) => ({
            name: d.name,
            category: d.category,
            price: `${vnd(d.price)} (chưa gồm 8% VAT)`,
            time: d.time,
            description: d.description?.slice(0, 300),
            ingredients: d.ingredients,
          })),
          full_menu_pdfs: MENU_FILES,
        },
        cards: [
          ...dishes.map((d) => ({
          type: "dish",
          key: `dish:${d._id}`,
          title: d.name,
          subtitle: d.category,
          price: vnd(d.price),
          image: d.image,
          text: d.description?.slice(0, 140),
          })),
          // Nothing matched: hand over the full PDF menus so "xem file bên dưới" is true.
          ...(dishes.length ? [] : MENU_FILES.map((m) => ({ type: "link", key: `link:${m.url}`, title: m.title, url: m.url }))),
        ],
      };
    },
  },

  get_menu_files: {
    description: "Links to the full Food Menu and Drink Menu (PDF). Use when the guest wants the whole menu or drinks/cocktails/wine list.",
    parameters: { type: "object", properties: {} },
    run: async () => ({
      data: { menus: MENU_FILES },
      cards: MENU_FILES.map((m) => ({ type: "link", key: `link:${m.url}`, title: m.title, url: m.url })),
    }),
  },

  get_photos: {
    description:
      "Photos from the restaurant's image library. topic: 'space' (restaurant interior, " +
      "ambience), 'vip-lounge' (the open 2nd-floor VIP LOUNGE area), 'all'. For VIP ROOMS / private rooms (phòng VIP, phòng riêng) " +
      "use find_tables instead – each room has its own photo. For dish photos use search_dishes.",
    parameters: {
      type: "object",
      properties: {
        topic: { type: "string", enum: Object.keys(PHOTO_SECTIONS) },
        limit: { type: "integer", description: "1-8, default 6" },
      },
      required: ["topic"],
    },
    run: async ({ topic = "all", limit }) => {
      const sections = PHOTO_SECTIONS[topic] || PHOTO_SECTIONS.all;
      const items = await Media.find({ section: { $in: sections }, active: true })
        .sort({ section: 1, order: 1 })
        .limit(clamp(limit, 1, 8, 6))
        .select("url title alt section")
        .lean();
      return {
        data: { topic, count: items.length, photos: items.map((m) => ({ section: m.section, caption: m.title || m.alt })) },
        cards: items.map((m) => ({ type: "image", key: `img:${m.url}`, image: m.url, title: m.title || m.alt || "" })),
      };
    },
  },

  find_tables: {
    description:
      "Tables and rooms of the restaurant with capacity and photo. type: 'vip' (VIP rooms VIP 1/VIP 2/VIP 3.x – 'phòng VIP'), " +
      "'private-room' (large private rooms), 'regular' (tables in the main hall), 'lounge' (2nd-floor VIP lounge). " +
      "Use guests to only get tables big enough. Use this for 'phòng VIP', 'phòng riêng', 'bàn cho N người'.",
    parameters: {
      type: "object",
      properties: {
        type: { type: "string", enum: ["regular", "vip", "private-room", "lounge"] },
        guests: { type: "integer", description: "Number of guests" },
        limit: { type: "integer", description: "1-8, default 6" },
      },
    },
    run: async ({ type, guests, limit }) => {
      const photos = await tablePhotos();
      let list = TABLES.filter((t) => !type || t.type === type);
      if (guests) list = list.filter((t) => maxGuests(t.capacity) >= Number(guests));
      // Prefer the smallest table that fits.
      if (guests) list = [...list].sort((a, b) => maxGuests(a.capacity) - maxGuests(b.capacity));
      list = list.slice(0, clamp(limit, 1, 8, 6));
      return {
        data: {
          tables: list.map((t) => ({ id: t.id, name: t.name, type: TABLE_TYPE_LABEL[t.type] || t.type, capacity: t.capacity })),
        },
        cards: list.map((t) => ({
          type: "table",
          key: `table:${t.id}`,
          title: t.name,
          subtitle: `${TABLE_TYPE_LABEL[t.type] || t.type} · ${t.capacity.replace("persons", "khách")}`,
          image: photos[t.id] || null,
          tableId: t.id,
        })),
      };
    },
  },

  check_availability: {
    description:
      "Check opening hours and which tables are still free on a date (and optionally a time). Dates are YYYY-MM-DD in " +
      "Vietnam time. Use for 'còn bàn không', 'tối nay', 'cuối tuần'. It does NOT make a booking.",
    parameters: {
      type: "object",
      properties: {
        date: { type: "string", description: "YYYY-MM-DD" },
        time: { type: "string", description: "HH:mm, 24h, optional" },
        guests: { type: "integer", description: "Number of guests, optional" },
      },
      required: ["date"],
    },
    run: async ({ date, time, guests }) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date))) return { data: { error: "date must be YYYY-MM-DD" }, cards: [] };
      const hours = hoursForDate(date);
      const slotProblem = time ? checkBookingSlot(date, time) : checkBookingSlot(date, hours.lastSeating);
      const booked = new Set(await TableLock.find({ date }).distinct("tableId"));
      let free = TABLES.filter((t) => !booked.has(t.id));
      if (guests) free = free.filter((t) => maxGuests(t.capacity) >= Number(guests));
      return {
        data: {
          date,
          booking_hours: `${hours.open} – ${hours.lastSeating} (last seating)`,
          can_book: !slotProblem,
          problem: slotProblem || undefined,
          tables_total: TABLES.length,
          tables_booked: booked.size,
          free_tables: free.map((t) => `${t.name} (${t.capacity})`),
          rules: `Book at least ${BOOKING_RULES.minLeadMinutes} minutes ahead, up to ${BOOKING_RULES.maxDaysAhead} days ahead.`,
        },
        cards: slotProblem
          ? []
          : [{ type: "action", key: `book:${date}`, title: "Đặt bàn ngay", text: `Còn ${free.length} bàn trống ngày ${date.split("-").reverse().join("/")}`, url: "/booking" }],
      };
    },
  },

  get_promotions_and_events: {
    description:
      "Promotions/offers (ưu đãi, khuyến mãi, giảm giá, combo) and events (sự kiện, nhạc sống, tiệc lễ) published by the restaurant, " +
      "with their date range. when='now' (default): running today; 'upcoming': starting later; 'current': running now or later; " +
      "'past': already ended. Always use this before talking about offers or events – never guess.",
    parameters: {
      type: "object",
      properties: {
        kind: { type: "string", enum: ["promotion", "event", "both"], description: "default both" },
        when: { type: "string", enum: ["now", "upcoming", "current", "past"], description: "default now" },
        date: { type: "string", description: "Optional YYYY-MM-DD: what is on that day (e.g. the guest's booking date)." },
      },
    },
    run: async ({ kind = "both", when = "now", date }) => {
      const today = nowInVietnam().date;
      const day = /^\d{4}-\d{2}-\d{2}$/.test(String(date || "")) ? date : null;
      const filter = { status: "published", type: kind === "both" ? { $in: ["promotion", "event"] } : kind };
      if (day) Object.assign(filter, { startDate: { $lte: day }, endDate: { $gte: day } });
      else if (when === "now") Object.assign(filter, { startDate: { $lte: today }, endDate: { $gte: today } });
      else if (when === "upcoming") filter.startDate = { $gt: today };
      else if (when === "current") filter.endDate = { $gte: today };
      else filter.endDate = { $lt: today };
      const posts = await Post.find(filter)
        .sort(when === "past" ? { endDate: -1 } : { startDate: 1 })
        .limit(6)
        .select("title slug type startDate endDate offer excerpt cover category content")
        .lean();
      return {
        data: {
          note:
            "Each item is a separate program with its own conditions (set menu, ticket, time slot, minimum spend…). " +
            "Describe it exactly as written in 'details'. It does NOT discount the regular à la carte menu unless 'details' explicitly says so.",
          today,
          filter: day ? `on ${day}` : when,
          found: posts.length,
          items: posts.map((p) => ({
            kind: p.type,
            title: p.title,
            offer: p.offer || undefined,
            from: p.startDate,
            to: p.endDate,
            status: TIMING_LABEL[timingOf(p, today)],
            summary: p.excerpt?.slice(0, 220),
            details: plainText(p.content).slice(0, 900) || undefined,
          })),
        },
        cards: posts.map(postCard),
      };
    },
  },

  search_blog: {
    description:
      "Search the restaurant's blog (Maxim Journal) articles, news, stories, promotions and events by keywords. " +
      "Use for questions about news, stories, the restaurant's history/spaces, or a topic the guest names.",
    parameters: {
      type: "object",
      properties: { query: { type: "string", description: "Keywords, e.g. 'giáng sinh', 'jazz', 'tiệc công ty'." } },
      required: ["query"],
    },
    run: async ({ query = "" }) => {
      const words = fold(String(query)).split(/\s+/).filter((w) => w.length > 1);
      const all = await Post.find({ status: "published" })
        .sort({ publishedAt: -1 })
        .limit(200)
        .select("title slug type startDate endDate offer excerpt cover category tags")
        .lean();
      const scored = all
        .map((p) => {
          const hay = fold([p.title, p.excerpt, p.offer, p.category, ...(p.tags || [])].join(" "));
          return { p, score: words.filter((w) => hay.includes(w)).length };
        })
        .filter((x) => !words.length || x.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 5)
        .map((x) => x.p);
      return {
        data: {
          found: scored.length,
          posts: scored.map((p) => ({
            title: p.title,
            kind: p.type,
            dates: p.startDate ? `${p.startDate} → ${p.endDate} (${TIMING_LABEL[timingOf(p)]})` : undefined,
            summary: p.excerpt?.slice(0, 220),
          })),
        },
        cards: scored.map(postCard),
      };
    },
  },

  get_restaurant_info: {
    description: "Address, phone, opening hours, whether it is open right now, map link and a short introduction of Maxim Saigon. Use for directions / address / 'ở đâu' (shows a map link).",
    parameters: { type: "object", properties: {} },
    run: async () => {
      const contact = await loadContact();
      const map = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Maxim Saigon ${contact.address}`)}`;
      return {
        data: {
          name: "Maxim Saigon – Restaurant & Lounge",
          address: contact.address,
          phone: contact.phone,
          opening_hours: { "Mon-Fri": contact.hoursWeekday, "Sat-Sun": contact.hoursWeekend },
          right_now: openingStatus(contact).text,
          about: contact.about,
          map,
        },
        cards: [{ type: "link", key: "link:map", title: "Chỉ đường (Google Maps)", url: map }],
      };
    },
  },

  get_my_bookings: {
    description: "The signed-in guest's own upcoming bookings (code, date, time, guests, status). Only works when signed in.",
    parameters: { type: "object", properties: {} },
    run: async (_args, { user }) => {
      if (!user) return { data: { signed_in: false, note: "Ask the guest to sign in to see their bookings." }, cards: [] };
      const list = await Booking.find({ user: user._id, status: { $in: ["pending", "confirmed"] } })
        .sort({ date: 1, time: 1 })
        .lean();
      const upcoming = list.filter((b) => isUpcoming(b.date, b.time)).slice(0, 5);
      return {
        data: {
          signed_in: true,
          bookings: upcoming.map((b) => ({ code: b.code, date: b.date, time: b.time, guests: b.guests, status: b.status, tables: b.tables })),
        },
        cards: upcoming.length ? [{ type: "action", key: "my-bookings", title: "Xem đặt bàn của tôi", url: "/my-bookings" }] : [],
      };
    },
  },
};

/** Tool definitions in the OpenAI / Groq "function" format. */
export const toolDefinitions = Object.entries(tools).map(([name, t]) => ({
  type: "function",
  function: { name, description: t.description, parameters: t.parameters },
}));

export const runTool = async (name, rawArgs, context) => {
  const tool = tools[name];
  if (!tool) return { data: { error: `Unknown tool ${name}` }, cards: [] };
  let args = {};
  try {
    args = rawArgs ? JSON.parse(rawArgs) : {};
  } catch {
    return { data: { error: "Arguments were not valid JSON" }, cards: [] };
  }
  try {
    return await tool.run(args || {}, context);
  } catch (error) {
    console.warn(`Chat tool ${name} failed:`, error.message);
    return { data: { error: "Lookup failed" }, cards: [] };
  }
};

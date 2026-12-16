import mongoose from "mongoose";
import { nowInVietnam } from "../config/booking.js";

/**
 * Blog post ("Maxim Journal").
 * status: draft → (staff) pending → published | rejected. Admin posts go straight to published.
 */
export const POST_STATUSES = ["draft", "pending", "published", "rejected"];
export const POST_CATEGORIES = ["Tin tức", "Sự kiện", "Ẩm thực", "Ưu đãi", "Hậu trường", "Không gian"];

/**
 * article   – a normal blog post (no dates)
 * promotion – an offer that runs from startDate to endDate (inclusive, Vietnam dates "YYYY-MM-DD")
 * event     – something happening on/between startDate and endDate
 * The chatbot uses the dates to tell guests which offers/events are on right now.
 */
export const POST_TYPES = ["article", "promotion", "event"];
export const TYPE_CATEGORY = { promotion: "Ưu đãi", event: "Sự kiện" };

/** "upcoming" | "ongoing" | "ended" for dated posts, null for articles. */
export const timingOf = (post, today = nowInVietnam().date) => {
  if (!post.startDate || !post.endDate || post.type === "article") return null;
  if (today < post.startDate) return "upcoming";
  if (today > post.endDate) return "ended";
  return "ongoing";
};

// The post in the other language; the main fields stay the original.
const translation = new mongoose.Schema(
  {
    title: { type: String, trim: true, maxlength: 160 },
    excerpt: { type: String, trim: true, maxlength: 400 },
    offer: { type: String, trim: true, maxlength: 140 },
    tags: { type: [String], default: undefined },
    content: { type: String }, // sanitized HTML
  },
  { _id: false }
);

const postSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    excerpt: { type: String, trim: true, maxlength: 400, default: "" },
    content: { type: String, default: "" }, // sanitized HTML (images, videos, YouTube/Vimeo embeds)
    cover: {
      url: { type: String, default: "" },
      publicId: { type: String, default: "" },
    },
    type: { type: String, enum: POST_TYPES, default: "article", index: true },
    startDate: { type: String, default: null }, // YYYY-MM-DD (promotion / event)
    endDate: { type: String, default: null, index: true }, // YYYY-MM-DD, inclusive
    offer: { type: String, trim: true, maxlength: 140, default: "" }, // short headline of a promotion, e.g. "Giảm 15% cocktail"
    category: { type: String, enum: POST_CATEGORIES, default: "Tin tức" },
    tags: { type: [String], default: [] },
    i18n: { en: { type: translation }, vi: { type: translation } },
    status: { type: String, enum: POST_STATUSES, default: "draft", index: true },
    reviewNote: { type: String, trim: true, maxlength: 1000, default: "" },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    submittedAt: { type: Date },
    publishedAt: { type: Date, index: true },
    views: { type: Number, default: 0 },
    hasVideo: { type: Boolean, default: false }, // uploaded <video> or YouTube/Vimeo/… embed in the body
    // Cloudinary files uploaded for this post (body images/videos), removed with the post.
    media: { type: [{ publicId: String, resourceType: String }], default: [], select: false },
  },
  { timestamps: true }
);

postSchema.index({ status: 1, publishedAt: -1 });

postSchema.set("toJSON", {
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    delete ret.media;
    ret.timing = timingOf(ret);
    return ret;
  },
});

export const Post = mongoose.model("Post", postSchema);

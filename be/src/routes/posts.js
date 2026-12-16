import { Router } from "express";
import { z } from "zod";
import { Post, POST_CATEGORIES, POST_TYPES, TYPE_CATEGORY } from "../models/Post.js";
import { nowInVietnam } from "../config/booking.js";
import { User } from "../models/User.js";
import { requireAuth, requirePermission } from "../middleware/auth.js";
import { MAX_IMAGE_BYTES, uploadBlogMedia } from "../middleware/upload.js";
import { destroyImage, isCloudinaryConfigured, uploadBuffer } from "../config/cloudinary.js";
import { hasPermission, ROLE_PERMISSIONS } from "../config/permissions.js";
import { sanitizePostHtml, textExcerpt } from "../utils/sanitizePost.js";
import { HttpError, asyncHandler, validate } from "../utils/httpError.js";
import { env } from "../config/env.js";
import { sendMail } from "../config/mailer.js";
import { button, escape, layout } from "../emails/bookingEmails.js";
import rateLimit from "express-rate-limit";
import { AiError, isAiConfigured } from "../ai/groq.js";
import { beautifyPost, draftPost, rewritePassage, suggestMeta } from "../ai/blogWriter.js";
import { translatePost } from "../ai/translate.js";

/**
 * Maxim Journal (blog).
 *  - Public: published posts only.
 *  - blog:write (admin, staff): write posts. Staff posts need an admin's approval before they go live;
 *    a staff edit to a published post sends it back for review.
 *  - blog:publish (admin): approve / reject / unpublish / edit / delete any post.
 */
const router = Router();
const canPublish = (user) => hasPermission(user.role, "blog:publish");
const write = [requireAuth, requirePermission("blog:write")];

const slugify = (text) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "bai-viet";

const uniqueSlug = async (title, exceptId) => {
  const base = slugify(title);
  for (let i = 1; ; i += 1) {
    const slug = i === 1 ? base : `${base}-${i}`;
    if (!(await Post.exists({ slug, ...(exceptId ? { _id: { $ne: exceptId } } : {}) }))) return slug;
  }
};

const AUTHOR_FIELDS = "name avatar role";

// ---------- Email notifications ----------

const notifyAdminsOfSubmission = async (post, author) => {
  const roles = Object.entries(ROLE_PERMISSIONS)
    .filter(([, perms]) => perms.includes("blog:publish"))
    .map(([role]) => role);
  const admins = await User.find({ role: { $in: roles }, active: true }).select("email").lean();
  const html = layout({
    preheader: `${author.name} gửi bài "${post.title}" chờ duyệt.`,
    title: "Bài viết chờ duyệt",
    body: `<h1 style="font-family:Georgia,serif;font-weight:normal;font-size:24px;color:#7a1520;margin:0 0 12px">Có bài viết chờ duyệt</h1>
      <p style="margin:0 0 6px"><strong>${escape(post.title)}</strong></p>
      <p style="margin:0 0 22px;color:#8a7a62">Tác giả: ${escape(author.name)} · Danh mục: ${escape(post.category)}</p>
      <div style="text-align:center">${button(`${env.siteUrl}/admin/posts/${post.id}`, "Xem và duyệt bài")}</div>`,
  });
  for (const { email } of admins) {
    sendMail({ to: email, subject: `📝 Bài viết chờ duyệt: ${post.title}`, html, text: `${author.name} gửi bài "${post.title}" chờ duyệt: ${env.siteUrl}/admin/posts/${post.id}` });
  }
};

const notifyAuthorOfReview = async (post, approved) => {
  const author = await User.findById(post.author).select("email name").lean();
  if (!author) return;
  const link = approved ? `${env.siteUrl}/blog/${post.slug}` : `${env.siteUrl}/admin/posts/${post.id}`;
  const html = layout({
    preheader: approved ? `Bài "${post.title}" đã được đăng.` : `Bài "${post.title}" cần chỉnh sửa.`,
    title: approved ? "Bài viết đã được duyệt" : "Bài viết cần chỉnh sửa",
    body: `<h1 style="font-family:Georgia,serif;font-weight:normal;font-size:24px;color:#7a1520;margin:0 0 12px">${
      approved ? "Bài viết đã được đăng 🎉" : "Bài viết cần chỉnh sửa"
    }</h1>
      <p style="margin:0 0 12px"><strong>${escape(post.title)}</strong></p>
      ${post.reviewNote ? `<p style="margin:0 0 20px;padding:12px 14px;background:#f8f2e6;border-radius:10px">Ghi chú của admin: ${escape(post.reviewNote)}</p>` : ""}
      <div style="text-align:center">${button(link, approved ? "Xem bài viết" : "Sửa bài")}</div>`,
  });
  sendMail({
    to: author.email,
    subject: approved ? `✅ Bài "${post.title}" đã được đăng` : `✏️ Bài "${post.title}" cần chỉnh sửa`,
    html,
    text: `${approved ? "Bài đã được đăng" : "Bài cần chỉnh sửa"}: ${post.title}\n${post.reviewNote || ""}\n${link}`,
  });
};

// ---------- Search helpers ----------

// "uu dai", "ưu đãi" and "UU ĐAI" all find "Ưu đãi": every letter matches all its Vietnamese accented forms.
const VI_LETTERS = {
  a: "aàáạảãâầấậẩẫăằắặẳẵ",
  e: "eèéẹẻẽêềếệểễ",
  i: "iìíịỉĩ",
  o: "oòóọỏõôồốộổỗơờớợởỡ",
  u: "uùúụủũưừứựửữ",
  y: "yỳýỵỷỹ",
  d: "dđ",
};
const stripAccents = (text) =>
  text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D");
const accentInsensitive = (query) =>
  new RegExp(
    [...stripAccents(query).toLowerCase()]
      .map((ch) => (VI_LETTERS[ch] ? `[${VI_LETTERS[ch]}]` : ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")))
      .join(""),
    "i"
  );

// ---------- Public ----------

router.get("/categories", (_req, res) => res.json({ categories: POST_CATEGORIES }));

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(24, Math.max(1, Number(req.query.limit) || 9));
    const filter = { status: "published" };
    if (POST_CATEGORIES.includes(req.query.category)) filter.category = req.query.category;
    if (POST_TYPES.includes(req.query.type)) filter.type = req.query.type;
    // timing=current → promotions/events running today or starting later (not ended)
    const today = nowInVietnam().date;
    if (req.query.timing === "current") {
      filter.type = filter.type || { $in: ["promotion", "event"] };
      filter.endDate = { $gte: today };
    } else if (req.query.timing === "ongoing") {
      filter.type = filter.type || { $in: ["promotion", "event"] };
      filter.startDate = { $lte: today };
      filter.endDate = { $gte: today };
    }
    if (req.query.q) {
      const q = accentInsensitive(String(req.query.q).trim().slice(0, 80));
      filter.$or = ["", "i18n.en.", "i18n.vi."].flatMap((p) => ["title", "excerpt", "tags"].map((f) => ({ [p + f]: q })));
    }
    const [posts, total] = await Promise.all([
      Post.find(filter)
        .sort(req.query.timing ? { startDate: 1, endDate: 1 } : { publishedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .select("-content -i18n.en.content -i18n.vi.content -reviewNote -reviewedBy")
        .populate("author", AUTHOR_FIELDS),
      Post.countDocuments(filter),
    ]);
    res.set("Cache-Control", "public, max-age=60");
    res.json({ posts, total, page, pages: Math.ceil(total / limit) });
  })
);

// A reader counts once per post every VIEW_WINDOW, so refreshing doesn't pump the view counter.
const VIEW_WINDOW = 6 * 60 * 60 * 1000;
const recentViews = new Map(); // "ip|slug" → time
const isNewView = (key) => {
  const now = Date.now();
  if (recentViews.size > 50000) {
    for (const [k, t] of recentViews) if (now - t > VIEW_WINDOW) recentViews.delete(k);
    if (recentViews.size > 50000) recentViews.clear();
  }
  const seen = recentViews.get(key);
  if (seen && now - seen < VIEW_WINDOW) return false;
  recentViews.set(key, now);
  return true;
};

router.get(
  "/slug/:slug",
  asyncHandler(async (req, res) => {
    const slug = String(req.params.slug).slice(0, 200);
    const countView = isNewView(`${req.ip}|${slug}`);
    const post = await Post.findOneAndUpdate(
      { slug, status: "published" },
      countView ? { $inc: { views: 1 } } : {},
      { returnDocument: "after" }
    )
      .select("-reviewNote -reviewedBy")
      .populate("author", AUTHOR_FIELDS);
    if (!post) throw new HttpError(404, "Không tìm thấy bài viết");
    // Same category first (running offers/events ahead of ended ones), then the rest of the journal.
    const CARD = "title slug cover excerpt category type startDate endDate offer publishedAt i18n.en.title i18n.en.excerpt i18n.en.offer i18n.vi.title i18n.vi.excerpt i18n.vi.offer";
    const base = { status: "published", _id: { $ne: post._id } };
    const [sameRaw, more] = await Promise.all([
      Post.find({ ...base, category: post.category }).sort({ publishedAt: -1 }).limit(12).select(CARD),
      Post.find({ ...base, category: { $ne: post.category } }).sort({ publishedAt: -1 }).limit(6).select(CARD),
    ]);
    const rank = (p) => ({ ongoing: 0, upcoming: 1, ended: 2 })[p.timing] ?? 1;
    const related = sameRaw
      .map((p) => p.toJSON())
      .sort((a, b) => rank(a) - rank(b))
      .slice(0, 6);
    res.json({ post, related, more });
  })
);

// ---------- Writers (admin, staff) ----------

/** Admin sees every post; staff see their own. */
router.get(
  "/manage",
  ...write,
  asyncHandler(async (req, res) => {
    const filter = canPublish(req.user) ? {} : { author: req.user._id };
    const counts = Object.fromEntries(
      (await Post.aggregate([{ $match: filter }, { $group: { _id: "$status", n: { $sum: 1 } } }])).map((c) => [c._id, c.n])
    );
    if (["draft", "pending", "published", "rejected"].includes(req.query.status)) filter.status = req.query.status;
    const posts = await Post.find(filter)
      .sort({ updatedAt: -1 })
      .select("-content -i18n.en.content -i18n.vi.content")
      .populate("author", AUTHOR_FIELDS)
      .populate("reviewedBy", "name");
    res.json({ posts, counts, canPublish: canPublish(req.user) });
  })
);

const loadEditable = async (req) => {
  const post = await Post.findById(req.params.id).select("+media");
  if (!post) throw new HttpError(404, "Không tìm thấy bài viết");
  if (!canPublish(req.user) && !post.author.equals(req.user._id)) {
    throw new HttpError(403, "Bạn chỉ sửa được bài của mình");
  }
  return post;
};

router.get(
  "/manage/:id",
  ...write,
  asyncHandler(async (req, res) => {
    const post = await loadEditable(req);
    await post.populate("author", AUTHOR_FIELDS);
    await post.populate("reviewedBy", "name");
    res.json({ post, canPublish: canPublish(req.user) });
  })
);

/** Upload one image or video used in a post (cover or body). */
router.post(
  "/upload",
  ...write,
  uploadBlogMedia.single("file"),
  asyncHandler(async (req, res) => {
    if (!isCloudinaryConfigured) throw new HttpError(503, "Cloudinary chưa được cấu hình");
    if (!req.file) throw new HttpError(400, "Chưa chọn file");
    const isVideo = req.file.mimetype.startsWith("video/");
    if (!isVideo && req.file.size > MAX_IMAGE_BYTES) throw new HttpError(400, "Ảnh tối đa 10MB");
    const result = await uploadBuffer(req.file.buffer, { folder: "blog", resourceType: isVideo ? "video" : "image" });
    res.status(201).json({
      url: result.secure_url,
      publicId: result.public_id,
      resourceType: isVideo ? "video" : "image",
      width: result.width,
      height: result.height,
      // First frame as the poster for uploaded videos.
      poster: isVideo ? result.secure_url.replace(/\.[a-z0-9]+$/i, ".jpg") : undefined,
    });
  })
);

const mediaSchema = z.array(z.object({ publicId: z.string().max(300), resourceType: z.enum(["image", "video"]) })).max(200);

const translation = z.object({
  title: z.string().trim().max(160),
  excerpt: z.string().trim().max(400),
  offer: z.string().trim().max(140),
  tags: z.array(z.string().trim().min(1).max(40)).max(10),
  content: z.string().max(500_000),
}).partial();

const postSchema = z.object({
  title: z.string().trim().min(3, "Tiêu đề cần ít nhất 3 ký tự").max(160),
  excerpt: z.string().trim().max(400).optional().default(""),
  content: z.string().max(500_000).optional().default(""),
  cover: z.object({ url: z.string().url().or(z.literal("")), publicId: z.string().max(300).optional().default("") }).optional(),
  type: z.enum(POST_TYPES).optional().default("article"),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullish(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullish(),
  offer: z.string().trim().max(140).optional().default(""),
  category: z.enum(POST_CATEGORIES).optional().default("Tin tức"),
  tags: z.array(z.string().trim().min(1).max(40)).max(10).optional().default([]),
  i18n: z.object({ en: translation.optional(), vi: translation.optional() }).optional(), // missing = keep what is saved
  media: mediaSchema.optional().default([]),
  // false = save as draft; true = publish (admin) / send for review (staff)
  submit: z.boolean().optional().default(false),
}).superRefine((v, ctx) => {
  if (v.type === "article") return;
  const what = v.type === "promotion" ? "chương trình ưu đãi" : "sự kiện";
  if (!v.startDate) ctx.addIssue({ code: "custom", path: ["startDate"], message: `Hãy nhập ngày bắt đầu ${what}` });
  if (!v.endDate) ctx.addIssue({ code: "custom", path: ["endDate"], message: `Hãy nhập ngày kết thúc ${what}` });
  if (v.startDate && v.endDate && v.endDate < v.startDate) {
    ctx.addIssue({ code: "custom", path: ["endDate"], message: "Ngày kết thúc phải sau hoặc bằng ngày bắt đầu" });
  }
});

const applyBody = (post, body) => {
  post.title = body.title;
  post.content = sanitizePostHtml(body.content);
  post.excerpt = body.excerpt || textExcerpt(post.content);
  post.hasVideo = /<video|<iframe/i.test(post.content);
  if (body.cover) post.cover = { url: body.cover.url, publicId: body.cover.publicId || "" };
  post.type = body.type;
  post.startDate = body.type === "article" ? null : body.startDate;
  post.endDate = body.type === "article" ? null : body.endDate;
  post.offer = body.type === "promotion" ? body.offer : "";
  // Promotions and events always live in their own category so the journal filters stay clear.
  post.category = TYPE_CATEGORY[body.type] || body.category;
  post.tags = [...new Set(body.tags.map((t) => t.toLowerCase()))];
  if (body.i18n) {
    post.i18n = Object.fromEntries(
      Object.entries(body.i18n)
        .filter(([, t]) => t)
        .map(([lang, t]) => [lang, { ...t, ...(t.content ? { content: sanitizePostHtml(t.content) } : {}) }])
    );
  }
  const known = new Set((post.media || []).map((m) => m.publicId));
  for (const m of body.media) if (!known.has(m.publicId)) post.media.push(m);
};

/** Admin: submit publishes. Staff: submit → pending (needs approval). */
const applySubmit = (post, submit, user) => {
  if (canPublish(user)) {
    if (submit) {
      post.status = "published";
      post.publishedAt ||= new Date();
      post.reviewedBy = user._id;
      post.reviewNote = "";
    }
    return false;
  }
  if (submit) {
    post.status = "pending";
    post.submittedAt = new Date();
    return true; // tell admins
  }
  // Saving a draft: a published/rejected post the staff member edits goes back to draft until resubmitted.
  if (post.status !== "pending") post.status = "draft";
  return false;
};

router.post(
  "/",
  ...write,
  validate(postSchema),
  asyncHandler(async (req, res) => {
    const post = new Post({ author: req.user._id, slug: await uniqueSlug(req.body.title) });
    applyBody(post, req.body);
    const notify = applySubmit(post, req.body.submit, req.user);
    await post.save();
    if (notify) notifyAdminsOfSubmission(post, req.user).catch(() => {});
    res.status(201).json({ post });
  })
);

router.put(
  "/:id",
  ...write,
  validate(postSchema),
  asyncHandler(async (req, res) => {
    const post = await loadEditable(req);
    const admin = canPublish(req.user);
    if (post.title !== req.body.title && post.status !== "published") post.slug = await uniqueSlug(req.body.title, post._id);
    const oldCover = post.cover?.publicId;
    applyBody(post, req.body);
    let notify = false;
    if (!admin && post.status === "published") {
      // Staff changing a live post: it goes back to review (keeps its URL).
      post.status = "pending";
      post.submittedAt = new Date();
      notify = true;
    } else {
      notify = applySubmit(post, req.body.submit, req.user);
    }
    await post.save();
    if (oldCover && oldCover !== post.cover?.publicId) destroyImage(oldCover).catch(() => {});
    if (notify) notifyAdminsOfSubmission(post, req.user).catch(() => {});
    res.json({ post });
  })
);

// ---------- AI writing assistant ----------

const aiLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 30,
  keyGenerator: (req) => String(req.user._id), // runs after requireAuth: one budget per writer
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Bạn dùng AI hơi nhiều, đợi vài phút rồi thử lại nhé." },
});

const aiSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("draft"),
    topic: z.string().trim().min(3, "Hãy nhập chủ đề bài viết").max(300),
    notes: z.string().trim().max(3000).optional().default(""),
    tone: z.enum(["sang-trong", "than-thien", "vui-tuoi", "chuyen-nghiep"]).optional().default("sang-trong"),
    length: z.enum(["short", "medium", "long"]).optional().default("medium"),
    language: z.enum(["vi", "en"]).optional().default("vi"),
  }),
  z.object({
    action: z.literal("rewrite"),
    html: z.string().min(1, "Hãy chọn đoạn văn cần sửa").max(20000),
    mode: z.enum(["improve", "shorten", "expand", "formal", "friendly", "fix", "to-en", "to-vi"]),
  }),
  z.object({
    action: z.literal("beautify"),
    title: z.string().max(200).optional().default(""),
    html: z.string().min(1, "Bài chưa có nội dung để làm đẹp").max(60000),
  }),
  z.object({
    action: z.literal("translate"),
    target: z.enum(["en", "vi"]),
    title: z.string().max(200).optional().default(""),
    excerpt: z.string().max(400).optional().default(""),
    offer: z.string().max(140).optional().default(""),
    tags: z.array(z.string().max(40)).max(10).optional().default([]),
    html: z.string().max(60000, "Bài quá dài để dịch tự động").optional().default(""),
  }),
  z.object({
    action: z.literal("meta"),
    title: z.string().max(200).optional().default(""),
    html: z.string().max(500_000).optional().default(""),
  }),
]);

router.post(
  "/ai",
  ...write,
  aiLimiter,
  validate(aiSchema),
  asyncHandler(async (req, res) => {
    if (!isAiConfigured) throw new HttpError(503, "AI chưa được cấu hình (GROQ_API_KEY)");
    const { action, ...input } = req.body;
    try {
      const run = { draft: draftPost, rewrite: rewritePassage, beautify: beautifyPost, meta: suggestMeta, translate: translatePost }[action];
      const result = await run(input);
      res.json(result);
    } catch (error) {
      if (error instanceof AiError) {
        throw new HttpError(error.status === 429 ? 429 : 503, error.status === 429 ? "AI đang bận, thử lại sau ít phút nhé." : "AI đang gặp sự cố, thử lại sau.");
      }
      throw new HttpError(502, error.message);
    }
  })
);

// ---------- Admin review ----------

const reviewSchema = z.object({
  action: z.enum(["approve", "reject", "unpublish"]),
  note: z.string().trim().max(1000).optional().default(""),
});

router.patch(
  "/:id/review",
  requireAuth,
  requirePermission("blog:publish"),
  validate(reviewSchema),
  asyncHandler(async (req, res) => {
    const post = await Post.findById(req.params.id);
    if (!post) throw new HttpError(404, "Không tìm thấy bài viết");
    const { action, note } = req.body;
    if (action === "reject" && !note) throw new HttpError(400, "Hãy ghi lý do để tác giả sửa bài");
    post.reviewNote = note;
    post.reviewedBy = req.user._id;
    if (action === "approve") {
      post.status = "published";
      post.publishedAt ||= new Date();
    } else if (action === "reject") {
      post.status = "rejected";
    } else {
      post.status = "draft";
    }
    await post.save();
    if (action !== "unpublish" && !post.author.equals(req.user._id)) {
      notifyAuthorOfReview(post, action === "approve").catch(() => {});
    }
    await post.populate("author", AUTHOR_FIELDS);
    await post.populate("reviewedBy", "name");
    res.json({ post });
  })
);

router.delete(
  "/:id",
  ...write,
  asyncHandler(async (req, res) => {
    const post = await loadEditable(req);
    if (!canPublish(req.user) && post.status === "published") {
      throw new HttpError(403, "Bài đã đăng chỉ admin mới gỡ được");
    }
    await post.deleteOne();
    const files = [...(post.media || [])];
    if (post.cover?.publicId) files.push({ publicId: post.cover.publicId, resourceType: "image" });
    for (const f of files) destroyImage(f.publicId, f.resourceType).catch(() => {});
    res.json({ ok: true });
  })
);

export default router;

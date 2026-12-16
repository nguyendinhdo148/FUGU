import { Router } from "express";
import { z } from "zod";
import rateLimit from "express-rate-limit";
import { About } from "../models/About.js";
import { requireAuth, requirePermission } from "../middleware/auth.js";
import { uploadImages } from "../middleware/upload.js";
import { destroyImage, isCloudinaryConfigured, uploadBuffer } from "../config/cloudinary.js";
import { env } from "../config/env.js";
import { HttpError, asyncHandler, validate } from "../utils/httpError.js";
import { AiError, isAiConfigured } from "../ai/groq.js";
import { translateFields } from "../ai/translate.js";

const router = Router();
const manage = [requireAuth, requirePermission("content:manage")];

const text = (max) => {
  const one = z.string().trim().max(max, `Đoạn chữ dài quá ${max} ký tự`).default("");
  return z.object({ en: one, vi: one });
};
const highlights = z.array(z.string().trim().min(1).max(160, "Mỗi điểm nổi bật tối đa 160 ký tự")).max(8, "Tối đa 8 điểm nổi bật");
const chapter = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,40}$/),
  name: text(120),
  year: text(60),
  tagline: text(160),
  lead: text(400),
  description: text(1500),
  highlights: z.object({ en: highlights, vi: highlights }),
  images: z
    .array(z.object({ url: z.string().url().startsWith("https://"), publicId: z.string().max(300).default("") }))
    .max(8, "Mỗi chương tối đa 8 ảnh"),
});
const pageSchema = z.object({
  eyebrow: text(120),
  title: text(120),
  lead: text(400),
  chapters: z
    .array(chapter)
    .max(10, "Tối đa 10 chương")
    .refine((list) => list.every((c) => c.name.en || c.name.vi), "Chương nào cũng cần có tên")
    .refine((list) => new Set(list.map((c) => c.id)).size === list.length, "Mã chương bị trùng"),
  closing: z.object({ title: text(160), body: text(3000) }),
});

/** Public: the saved page, or null to use the defaults. */
router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const doc = await About.findOne({ key: "about" }).lean();
    res.set("Cache-Control", "public, max-age=60");
    res.json({ page: doc?.page ?? null });
  })
);

/** Same, never cached: the editor must start from what is really saved. */
router.get(
  "/manage",
  ...manage,
  asyncHandler(async (_req, res) => {
    const doc = await About.findOne({ key: "about" }).populate("updatedBy", "name").lean();
    res.set("Cache-Control", "no-store");
    res.json({ page: doc?.page ?? null, updatedAt: doc?.updatedAt, updatedBy: doc?.updatedBy?.name });
  })
);

// Only photos uploaded from this page are deleted with it; the first ones are shared site files.
const ownImages = (page) =>
  (page?.chapters || []).flatMap((c) => c.images.map((i) => i.publicId)).filter((id) => id?.startsWith(`${env.cloudinary.folder}/about/`));

router.put(
  "/",
  ...manage,
  validate(pageSchema),
  asyncHandler(async (req, res) => {
    const before = await About.findOneAndUpdate(
      { key: "about" },
      { page: req.body, updatedBy: req.user._id },
      { returnDocument: "before", upsert: true }
    ).lean();
    const kept = new Set(ownImages(req.body));
    for (const id of ownImages(before?.page)) {
      if (!kept.has(id)) destroyImage(id).catch((e) => console.warn("Cloudinary cleanup failed", e.message));
    }
    res.json({ page: req.body });
  })
);

router.post(
  "/upload",
  ...manage,
  uploadImages.single("file"),
  asyncHandler(async (req, res) => {
    if (!isCloudinaryConfigured) throw new HttpError(503, "Cloudinary chưa được cấu hình");
    if (!req.file) throw new HttpError(400, "Chưa chọn ảnh");
    const r = await uploadBuffer(req.file.buffer, { folder: "about" });
    res.status(201).json({ image: { url: r.secure_url, publicId: r.public_id } });
  })
);

const aiLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 30,
  keyGenerator: (req) => String(req.user._id),
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Bạn dùng AI hơi nhiều, đợi vài phút rồi thử lại nhé." },
});

const translateSchema = z.object({
  target: z.enum(["en", "vi"]),
  fields: z
    .object({
      eyebrow: z.string().max(120),
      title: z.string().max(160),
      lead: z.string().max(400),
      name: z.string().max(120),
      year: z.string().max(60),
      tagline: z.string().max(160),
      description: z.string().max(1500),
      body: z.string().max(3000),
      highlights,
    })
    .partial(),
});

router.post(
  "/translate",
  ...manage,
  aiLimiter,
  validate(translateSchema),
  asyncHandler(async (req, res) => {
    if (!isAiConfigured) throw new HttpError(503, "AI chưa được cấu hình (GROQ_API_KEY)");
    try {
      res.json(await translateFields(req.body.fields, req.body.target));
    } catch (error) {
      if (error instanceof AiError) {
        throw new HttpError(error.status === 429 ? 429 : 503, error.status === 429 ? "AI đang bận, thử lại sau ít phút nhé." : "AI đang gặp sự cố, thử lại sau.");
      }
      throw new HttpError(502, error.message);
    }
  })
);

export default router;

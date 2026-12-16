import { Router } from "express";
import { z } from "zod";
import { Dish } from "../models/Dish.js";
import { requireAuth, requirePermission } from "../middleware/auth.js";
import { uploadImages } from "../middleware/upload.js";
import { destroyImage, isCloudinaryConfigured, uploadBuffer } from "../config/cloudinary.js";
import { HttpError, asyncHandler, validate } from "../utils/httpError.js";
import rateLimit from "express-rate-limit";
import { AiError, isAiConfigured } from "../ai/groq.js";
import { writeDish } from "../ai/dishWriter.js";
import { translateFields } from "../ai/translate.js";

const router = Router();
const manage = [requireAuth, requirePermission("content:manage")];

// Multipart forms send arrays as JSON strings.
const jsonArray = z.preprocess((v) => {
  if (typeof v !== "string") return v;
  try {
    return JSON.parse(v);
  } catch {
    return v;
  }
}, z.array(z.string().trim().min(1).max(60)).max(12));

const translation = z.object({
  name: z.string().trim().max(120),
  category: z.string().trim().max(120),
  description: z.string().trim().max(1500),
  time: z.string().trim().max(40),
  ingredients: z.array(z.string().trim().min(1).max(60)).max(12),
}).partial();
const i18n = z.preprocess((v) => {
  if (typeof v !== "string") return v;
  try {
    return JSON.parse(v);
  } catch {
    return v;
  }
}, z.object({ en: translation.optional(), vi: translation.optional() }));

const fields = {
  name: z.string().trim().min(1, "Please enter a dish name").max(120),
  category: z.string().trim().max(120),
  description: z.string().trim().max(1500),
  price: z.coerce.number({ message: "Price must be a number" }).int().min(0),
  time: z.string().trim().max(40),
  ingredients: jsonArray,
  active: z.preprocess((v) => (v === "true" ? true : v === "false" ? false : v), z.boolean()),
};
const createSchema = z.object({ ...fields, active: fields.active.optional(), i18n: i18n.optional() }).partial({
  category: true,
  description: true,
  time: true,
  ingredients: true,
});
const updateSchema = z.object({ ...fields, i18n }).partial();

const parse = (schema, body) => {
  const result = schema.safeParse(body);
  if (!result.success) throw new HttpError(400, result.error.issues[0].message, result.error.issues);
  return result.data;
};

/** Upload a dish photo; with `publicId` the existing Cloudinary asset is overwritten in place. */
const storeImage = async (file, publicId) => {
  if (!isCloudinaryConfigured) throw new HttpError(503, "Image storage (Cloudinary) is not configured on the server");
  const r = await uploadBuffer(file.buffer, publicId ? { publicId } : { folder: "dishes" });
  return { image: r.secure_url, publicId: r.public_id };
};

// ---------- Public ----------

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const dishes = await Dish.find({ active: true }).sort({ order: 1, createdAt: 1 }).select("-updatedBy -publicId");
    res.set("Cache-Control", "public, max-age=60");
    res.json({ dishes });
  })
);

// ---------- Admin / staff ----------

router.get(
  "/manage",
  ...manage,
  asyncHandler(async (_req, res) => {
    const dishes = await Dish.find().sort({ order: 1, createdAt: 1 }).populate("updatedBy", "name");
    res.json({ dishes });
  })
);

// ---------- AI: menu copy from the dish name ----------

const aiLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 30,
  keyGenerator: (req) => String(req.user._id),
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Bạn dùng AI hơi nhiều, đợi vài phút rồi thử lại nhé." },
});

const aiSchema = z.object({
  name: z.string().trim().min(2, "Nhập tên món trước khi dùng AI").max(120),
  notes: z.string().trim().max(600).optional().default(""),
  language: z.enum(["en", "vi"]).optional().default("en"),
  dishId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
});

router.post(
  "/ai",
  ...manage,
  aiLimiter,
  validate(aiSchema),
  asyncHandler(async (req, res) => {
    if (!isAiConfigured) throw new HttpError(503, "AI chưa được cấu hình (GROQ_API_KEY)");
    try {
      res.json(await writeDish(req.body));
    } catch (error) {
      if (error instanceof AiError) {
        throw new HttpError(error.status === 429 ? 429 : 503, error.status === 429 ? "AI đang bận, thử lại sau ít phút nhé." : "AI đang gặp sự cố, thử lại sau.");
      }
      throw new HttpError(502, error.message);
    }
  })
);

const translateSchema = translation.extend({ target: z.enum(["en", "vi"]) });

router.post(
  "/ai/translate",
  ...manage,
  aiLimiter,
  validate(translateSchema),
  asyncHandler(async (req, res) => {
    if (!isAiConfigured) throw new HttpError(503, "AI chưa được cấu hình (GROQ_API_KEY)");
    const { target, ...source } = req.body;
    try {
      res.json(await translateFields(source, target));
    } catch (error) {
      if (error instanceof AiError) {
        throw new HttpError(error.status === 429 ? 429 : 503, error.status === 429 ? "AI đang bận, thử lại sau ít phút nhé." : "AI đang gặp sự cố, thử lại sau.");
      }
      throw new HttpError(502, error.message);
    }
  })
);

/** multipart: fields + "image" file (required). */
router.post(
  "/",
  ...manage,
  uploadImages.single("image"),
  asyncHandler(async (req, res) => {
    const data = parse(createSchema, req.body);
    if (!req.file) throw new HttpError(400, "Please add a photo of the dish");
    const last = await Dish.findOne().sort({ order: -1 });
    const stored = await storeImage(req.file);
    try {
      const dish = await Dish.create({ ...data, ...stored, order: last ? last.order + 1 : 0, updatedBy: req.user._id });
      res.status(201).json({ dish });
    } catch (error) {
      await destroyImage(stored.publicId).catch(() => {});
      throw error;
    }
  })
);

const reorderSchema = z.object({ ids: z.array(z.string()).min(1) });

router.put(
  "/reorder",
  ...manage,
  validate(reorderSchema),
  asyncHandler(async (req, res) => {
    await Dish.bulkWrite(
      req.body.ids.map((id, index) => ({ updateOne: { filter: { _id: id }, update: { $set: { order: index } } } }))
    );
    res.json({ ok: true });
  })
);

/** multipart or JSON; optional "image" file replaces the photo. */
router.patch(
  "/:id",
  ...manage,
  uploadImages.single("image"),
  asyncHandler(async (req, res) => {
    const dish = await Dish.findById(req.params.id);
    if (!dish) throw new HttpError(404, "Dish not found");
    Object.assign(dish, parse(updateSchema, req.body), { updatedBy: req.user._id });

    if (req.file) Object.assign(dish, await storeImage(req.file, dish.publicId));
    await dish.save();
    await dish.populate("updatedBy", "name");
    res.json({ dish });
  })
);

router.delete(
  "/:id",
  ...manage,
  asyncHandler(async (req, res) => {
    const dish = await Dish.findById(req.params.id);
    if (!dish) throw new HttpError(404, "Dish not found");
    await dish.deleteOne();
    await destroyImage(dish.publicId).catch((e) => console.warn("Cloudinary cleanup failed", e.message));
    res.json({ ok: true });
  })
);

export default router;

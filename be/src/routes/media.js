import { Router } from "express";
import { z } from "zod";
import { MEDIA_SECTIONS, Media, SECTION_KEYS } from "../models/Media.js";
import { requireAuth, requirePermission } from "../middleware/auth.js";
import { uploadImages } from "../middleware/upload.js";
import { destroyImage, isCloudinaryConfigured, uploadBuffer } from "../config/cloudinary.js";
import { HttpError, asyncHandler, validate } from "../utils/httpError.js";

const router = Router();

const sectionParam = z.enum(SECTION_KEYS);

// Multipart forms send everything as strings; meta arrives as a JSON string.
const parseMeta = (raw) => {
  if (raw === undefined || raw === "") return undefined;
  if (typeof raw === "object") return raw;
  try {
    const value = JSON.parse(raw);
    if (value && typeof value === "object" && !Array.isArray(value)) return value;
  } catch {
    /* fall through */
  }
  throw new HttpError(400, "meta must be a JSON object");
};

const toBool = (v) => (v === undefined ? undefined : v === true || v === "true");

const requireCloudinary = () => {
  if (!isCloudinaryConfigured) {
    throw new HttpError(503, "Image storage (Cloudinary) is not configured on the server");
  }
};

/** True when another media record uses the same Cloudinary asset (then it must not be overwritten/deleted). */
const isShared = async (item) =>
  Boolean(item.publicId) && Boolean(await Media.exists({ publicId: item.publicId, _id: { $ne: item._id } }));

// ---------- Public ----------

router.get("/sections", (_req, res) => {
  res.json({ sections: MEDIA_SECTIONS });
});

/** Active images of one section, in display order. */
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const section = sectionParam.safeParse(req.query.section);
    if (!section.success) throw new HttpError(400, "Unknown or missing section");

    const items = await Media.find({ section: section.data, active: true })
      .sort({ order: 1, createdAt: 1 })
      .select("-updatedBy");

    res.set("Cache-Control", "public, max-age=60");
    res.json({ items });
  })
);

// ---------- Admin / editor ----------

router.get(
  "/manage",
  requireAuth,
  requirePermission("media:manage"),
  asyncHandler(async (req, res) => {
    const filter = {};
    if (req.query.section) {
      const section = sectionParam.safeParse(req.query.section);
      if (!section.success) throw new HttpError(400, "Unknown section");
      filter.section = section.data;
    }
    const items = await Media.find(filter)
      .sort({ section: 1, order: 1, createdAt: 1 })
      .populate("updatedBy", "name email");
    res.json({ items });
  })
);

/** Upload one or more images (field name: "files") into a section. */
router.post(
  "/",
  requireAuth,
  requirePermission("media:manage"),
  uploadImages.array("files", 20),
  asyncHandler(async (req, res) => {
    requireCloudinary();
    const section = sectionParam.safeParse(req.body.section);
    if (!section.success) throw new HttpError(400, "Unknown or missing section");
    if (!req.files?.length) throw new HttpError(400, "No image files were sent");

    const meta = parseMeta(req.body.meta) || {};
    const last = await Media.findOne({ section: section.data }).sort({ order: -1 });
    let order = last ? last.order + 1 : 0;

    const created = [];
    for (const file of req.files) {
      const result = await uploadBuffer(file.buffer, { folder: section.data });
      created.push(
        await Media.create({
          section: section.data,
          title: req.body.title || file.originalname.replace(/\.[^.]+$/, ""),
          alt: req.body.alt || "",
          url: result.secure_url,
          publicId: result.public_id,
          width: result.width,
          height: result.height,
          order: order++,
          meta,
          updatedBy: req.user._id,
        })
      );
    }

    res.status(201).json({ items: created });
  })
);

const reorderSchema = z.object({
  section: sectionParam,
  ids: z.array(z.string()).min(1),
});

router.put(
  "/reorder",
  requireAuth,
  requirePermission("media:manage"),
  validate(reorderSchema),
  asyncHandler(async (req, res) => {
    const { section, ids } = req.body;
    await Media.bulkWrite(
      ids.map((id, index) => ({
        updateOne: { filter: { _id: id, section }, update: { $set: { order: index } } },
      }))
    );
    res.json({ ok: true });
  })
);

/** Edit fields; optionally replace the image file (field name: "file"). */
router.patch(
  "/:id",
  requireAuth,
  requirePermission("media:manage"),
  uploadImages.single("file"),
  asyncHandler(async (req, res) => {
    const item = await Media.findById(req.params.id);
    if (!item) throw new HttpError(404, "Image not found");

    const { title, alt, order, section } = req.body;
    if (title !== undefined) item.title = title;
    if (alt !== undefined) item.alt = alt;
    if (order !== undefined && order !== "") item.order = Number(order);
    const active = toBool(req.body.active);
    if (active !== undefined) item.active = active;
    const meta = parseMeta(req.body.meta);
    if (meta !== undefined) item.meta = meta;
    if (section !== undefined) {
      const parsed = sectionParam.safeParse(section);
      if (!parsed.success) throw new HttpError(400, "Unknown section");
      item.section = parsed.data;
    }

    if (req.file) {
      requireCloudinary();
      // Overwrite the same Cloudinary asset unless another record still points at it.
      const inPlace = item.publicId && !(await isShared(item));
      const result = await uploadBuffer(req.file.buffer, inPlace ? { publicId: item.publicId } : { folder: item.section });
      Object.assign(item, {
        url: result.secure_url,
        publicId: result.public_id,
        width: result.width,
        height: result.height,
      });
    }
    item.updatedBy = req.user._id;
    await item.save();

    res.json({ item });
  })
);

router.delete(
  "/:id",
  requireAuth,
  requirePermission("media:manage"),
  asyncHandler(async (req, res) => {
    const item = await Media.findById(req.params.id);
    if (!item) throw new HttpError(404, "Image not found");
    const shared = await isShared(item);
    await item.deleteOne();
    if (!shared) {
      await destroyImage(item.publicId).catch((e) => console.warn("Cloudinary cleanup failed", e.message));
    }
    res.json({ ok: true });
  })
);

export default router;

import { Router } from "express";
import { z } from "zod";
import { Content } from "../models/Content.js";
import { requireAuth, requirePermission, requireRole } from "../middleware/auth.js";
import { HttpError, asyncHandler, validate } from "../utils/httpError.js";
import { HOURS_KEYS, openingHoursProblem, refreshBookingHours } from "../config/openingHours.js";

const router = Router();

/** Public: all text blocks as { key: value }. */
router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const docs = await Content.find().select("key value");
    res.set("Cache-Control", "public, max-age=60");
    res.json({ content: Object.fromEntries(docs.map((d) => [d.key, d.value])) });
  })
);

router.get(
  "/manage",
  requireAuth,
  requirePermission("content:manage"),
  asyncHandler(async (_req, res) => {
    const items = await Content.find().sort({ key: 1 }).populate("updatedBy", "name email");
    res.json({ items });
  })
);

const upsertSchema = z.object({
  value: z.string().max(20000),
  label: z.string().max(120).optional(),
});

router.put(
  "/:key",
  requireAuth,
  requirePermission("content:manage"),
  validate(upsertSchema),
  asyncHandler(async (req, res) => {
    if (!/^[a-z0-9._-]+$/.test(req.params.key)) {
      throw new HttpError(400, "Key may only contain a-z, 0-9, dot, dash and underscore");
    }
    const isHours = Object.values(HOURS_KEYS).includes(req.params.key);
    if (isHours && req.body.value.trim()) {
      const problem = openingHoursProblem(req.body.value);
      if (problem) throw new HttpError(400, problem);
    }
    const item = await Content.findOneAndUpdate(
      { key: req.params.key },
      { ...req.body, updatedBy: req.user._id },
      { returnDocument: "after", upsert: true, runValidators: true }
    );
    if (isHours) await refreshBookingHours();
    res.json({ item });
  })
);

router.delete(
  "/:key",
  requireAuth,
  requirePermission("content:manage"),
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const result = await Content.deleteOne({ key: req.params.key });
    if (!result.deletedCount) throw new HttpError(404, "Content not found");
    if (Object.values(HOURS_KEYS).includes(req.params.key)) await refreshBookingHours();
    res.json({ ok: true });
  })
);

export default router;

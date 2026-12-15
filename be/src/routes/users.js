import { Router } from "express";
import { z } from "zod";
import { ROLES, User } from "../models/User.js";
import { requireAuth, requirePermission } from "../middleware/auth.js";
import { HttpError, asyncHandler, validate } from "../utils/httpError.js";
import { ChatThread } from "../models/ChatThread.js";

const router = Router();
router.use(requireAuth, requirePermission("users:manage"));

const createSchema = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  phone: z.string().trim().max(30).optional(),
  role: z.enum(ROLES).default("user"),
});

const updateSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  email: z.string().trim().toLowerCase().email().optional(),
  password: z.string().min(8, "Password must be at least 8 characters").optional(),
  phone: z.string().trim().max(30).optional(),
  role: z.enum(ROLES).optional(),
  active: z.boolean().optional(),
  // Staff can verify a guest by hand (e.g. confirmed over the phone). Never un-verifies.
  emailVerified: z.literal(true).optional(),
});

/** Refuse changes that would leave the site without an active admin. */
const assertAnotherActiveAdmin = async (excludeId) => {
  const count = await User.countDocuments({ role: "admin", active: true, _id: { $ne: excludeId } });
  if (count === 0) throw new HttpError(400, "There must be at least one active admin");
};

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const filter = {};
    if (ROLES.includes(req.query.role)) filter.role = req.query.role;
    if (req.query.q) {
      const q = String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [{ name: new RegExp(q, "i") }, { email: new RegExp(q, "i") }, { phone: new RegExp(q, "i") }];
    }
    const users = await User.find(filter).sort({ createdAt: -1 });
    res.json({ users });
  })
);

router.post(
  "/",
  validate(createSchema),
  asyncHandler(async (req, res) => {
    const { password, ...data } = req.body;
    const user = new User(data);
    await user.setPassword(password);
    await user.save();
    res.status(201).json({ user });
  })
);

router.patch(
  "/:id",
  validate(updateSchema),
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user) throw new HttpError(404, "User not found");

    const { password, ...data } = req.body;
    const losesAdmin =
      user.role === "admin" &&
      user.active &&
      ((data.role && data.role !== "admin") || data.active === false);

    if (losesAdmin) await assertAnotherActiveAdmin(user._id);
    if (user.id === req.user.id && data.active === false) {
      throw new HttpError(400, "You cannot disable your own account");
    }
    if (user.id === req.user.id && data.role && data.role !== user.role) {
      throw new HttpError(400, "You cannot change your own role");
    }

    Object.assign(user, data);
    if (data.emailVerified) {
      user.verifyTokenHash = undefined;
      user.verifyTokenExpires = undefined;
    }
    if (password) await user.setPassword(password);
    await user.save();
    res.json({ user });
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    if (req.params.id === req.user.id) throw new HttpError(400, "You cannot delete your own account");

    const user = await User.findById(req.params.id);
    if (!user) throw new HttpError(404, "User not found");
    if (user.role === "admin" && user.active) await assertAnotherActiveAdmin(user._id);

    await user.deleteOne();
    await ChatThread.deleteOne({ user: user._id }); // their chat history goes with them
    res.json({ ok: true });
  })
);

export default router;

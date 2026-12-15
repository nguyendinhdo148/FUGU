import mongoose from "mongoose";

/**
 * Image sections the public site reads from.
 * `meta` lets a section carry extra fields (e.g. table id).
 */
export const MEDIA_SECTIONS = [
  { key: "hero", label: "Hero banner (trang chủ)", fields: [] },
  { key: "vip-lounge", label: "VIP Lounge", fields: [] },
  { key: "table", label: "Ảnh bàn", fields: [{ key: "tableId", label: "Mã bàn (vd: A1, VIP1)" }] },
  { key: "moments", label: "Khoảnh khắc", fields: [], imageOnly: true }, // just photos: no titles or captions
  { key: "gallery", label: "Thư viện ảnh khác", fields: [] },
];

export const SECTION_KEYS = MEDIA_SECTIONS.map((s) => s.key);

const mediaSchema = new mongoose.Schema(
  {
    section: { type: String, required: true, enum: SECTION_KEYS, index: true },
    title: { type: String, trim: true, default: "" },
    alt: { type: String, trim: true, default: "" },
    url: { type: String, required: true },
    publicId: { type: String, default: null }, // Cloudinary id; null for legacy static files
    width: Number,
    height: Number,
    order: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
    meta: { type: mongoose.Schema.Types.Mixed, default: {} },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true, minimize: false }
);

mediaSchema.index({ section: 1, order: 1 });

mediaSchema.set("toJSON", {
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export const Media = mongoose.model("Media", mediaSchema);

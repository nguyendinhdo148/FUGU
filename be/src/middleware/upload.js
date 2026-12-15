import multer from "multer";
import { HttpError } from "../utils/httpError.js";

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"];

export const uploadImages = multer({
  storage: multer.memoryStorage(),
  defParamCharset: "utf8", // Vietnamese file names
  limits: { fileSize: 10 * 1024 * 1024, files: 20 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED.includes(file.mimetype)) return cb(null, true);
    cb(new HttpError(400, `Unsupported file type: ${file.mimetype}`));
  },
});


// Blog media: images (10 MB) and videos (100 MB – Cloudinary free-plan limit per file).
const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

export const uploadBlogMedia = multer({
  storage: multer.memoryStorage(),
  defParamCharset: "utf8", // Vietnamese file names
  limits: { fileSize: 100 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED.includes(file.mimetype) || VIDEO_TYPES.includes(file.mimetype)) return cb(null, true);
    cb(new HttpError(400, `Định dạng không hỗ trợ: ${file.mimetype} (ảnh JPG/PNG/WebP/GIF hoặc video MP4/WebM/MOV)`));
  },
});

// Profile photos: one small image.
export const MAX_AVATAR_BYTES = 3 * 1024 * 1024;
export const uploadAvatar = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_AVATAR_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) return cb(null, true);
    cb(new HttpError(400, "Please choose a JPG, PNG or WebP image"));
  },
});

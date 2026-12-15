// Shared blog ("Maxim Journal") helpers.
export const POST_STATUS = {
  draft: { label: "Nháp", tone: "neutral" },
  pending: { label: "Chờ duyệt", tone: "gold" },
  published: { label: "Đã đăng", tone: "green" },
  rejected: { label: "Cần sửa", tone: "red" },
};

export const POST_CATEGORIES = ["Tin tức", "Sự kiện", "Ẩm thực", "Ưu đãi", "Hậu trường", "Không gian"];

/** English names shown on the public site (the stored values stay Vietnamese for the admin). */
export const CATEGORY_EN = {
  "Tin tức": "News",
  "Sự kiện": "Events",
  "Ẩm thực": "Cuisine",
  "Ưu đãi": "Promotions",
  "Hậu trường": "Behind the Scenes",
  "Không gian": "Our Space",
};
export const categoryLabel = (category) => CATEGORY_EN[category] || category || "Journal";

export const formatPostDate = (value) =>
  value
    ? new Date(value).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" })
    : "";

/** Rough reading time from HTML. */
export const readingMinutes = (html = "") =>
  Math.max(1, Math.round(html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length / 220));

/** Smaller Cloudinary image for cards. */
export const cardImage = (url, width = 800) =>
  url?.includes("res.cloudinary.com") && !url.includes("/f_auto")
    ? url.replace("/upload/", `/upload/f_auto,q_auto,w_${width}/`)
    : url;

/**
 * Upload an image/video for a post, with progress (videos can be up to 100 MB).
 * Resolves { url, publicId, resourceType, poster? }.
 */
export const uploadPostMedia = (file, onProgress) =>
  new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${(import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "")}/posts/upload`);
    xhr.withCredentials = true;
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      let data = {};
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        /* non-JSON */
      }
      if (xhr.status >= 200 && xhr.status < 300) resolve(data);
      else reject(new Error(data.message || `Upload thất bại (${xhr.status})`));
    };
    xhr.onerror = () => reject(new Error("Mất kết nối khi tải file lên"));
    const form = new FormData();
    form.append("file", file);
    xhr.send(form);
  });

/** YouTube is handled by the TipTap extension; these become a plain <iframe> embed. */
export const toEmbedUrl = (raw) => {
  let url;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\./, "");
  if (host === "vimeo.com") {
    const id = url.pathname.split("/").filter(Boolean).find((p) => /^\d+$/.test(p));
    return id ? `https://player.vimeo.com/video/${id}` : null;
  }
  if (host === "player.vimeo.com") return url.href;
  if (host === "tiktok.com") {
    const id = url.pathname.match(/video\/(\d+)/)?.[1];
    return id ? `https://www.tiktok.com/embed/v2/${id}` : null;
  }
  if (host === "facebook.com" || host === "fb.watch") {
    return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url.href)}&show_text=false`;
  }
  return null;
};

export const POST_TYPES = {
  article: { label: "Bài viết", short: "Blog", hint: "Tin tức, câu chuyện, ẩm thực… không cần thời gian." },
  promotion: { label: "Ưu đãi", short: "Ưu đãi", hint: "Chương trình khuyến mãi – bắt buộc có thời gian áp dụng." },
  event: { label: "Sự kiện", short: "Sự kiện", hint: "Sự kiện, đêm nhạc, tiệc lễ – bắt buộc có ngày diễn ra." },
};

/** Category used automatically for dated posts (matches the backend). */
export const TYPE_CATEGORY = { promotion: "Ưu đãi", event: "Sự kiện" };

export const TIMING = {
  upcoming: { label: "Sắp diễn ra", en: "Upcoming", className: "bg-sky-500/15 text-sky-700 dark:text-sky-300" },
  ongoing: { label: "Đang diễn ra", en: "On now", className: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" },
  ended: { label: "Đã kết thúc", en: "Ended", className: "bg-stone-500/15 text-stone-600 dark:text-stone-300" },
};

const ddmm = (ymd, withYear = true) => {
  if (!ymd) return "";
  const [y, m, d] = ymd.split("-");
  return withYear ? `${d}/${m}/${y}` : `${d}/${m}`;
};

/** "05/12 – 31/12/2026", or a single day "24/12/2026". */
export const formatPeriod = (start, end) => {
  if (!start || !end) return "";
  if (start === end) return ddmm(end);
  return `${ddmm(start, start.slice(0, 4) !== end.slice(0, 4))} – ${ddmm(end)}`;
};

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { CONTENT_KEYS } from "@/lib/contentKeys";
import { getLang } from "@/lib/i18n";
import { ABOUT_DEFAULTS } from "@/lib/aboutDefaults";

// Small in-memory cache so several components asking for the same section share one request.
const cache = new Map();

const load = (key, path) => {
  if (!cache.has(key)) {
    const promise = api(path).catch((error) => {
      cache.delete(key); // allow a retry later
      throw error;
    });
    cache.set(key, promise);
  }
  return cache.get(key);
};

/** Forget cached data for a media section so the next mount refetches it. */
export const invalidateMedia = (section) => cache.delete(`media:${section}`);

/**
 * Images of a media section managed in the admin.
 * Returns `fallback` until data arrives, or if the API is unreachable / the section is empty,
 * so the public site always renders.
 */
export const useMedia = (section, fallback = []) => {
  const [items, setItems] = useState(null);

  useEffect(() => {
    let cancelled = false;
    load(`media:${section}`, `/media?section=${encodeURIComponent(section)}`)
      .then((data) => !cancelled && setItems(data.items))
      .catch(() => !cancelled && setItems([]));
    return () => {
      cancelled = true;
    };
  }, [section]);

  return items && items.length ? items : fallback;
};

/** Editable text blocks: returns a getter `t(key, fallback)`. */
export const useContent = () => {
  const [content, setContent] = useState({});

  useEffect(() => {
    let cancelled = false;
    load("content", "/content")
      .then((data) => !cancelled && setContent(data.content || {}))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return (key, fallback = "") => (content[key]?.trim() ? content[key] : fallback);
};

/** About us page: null while loading, then the saved page or the defaults. */
export const useAbout = () => {
  const [page, setPage] = useState(null);
  useEffect(() => {
    let cancelled = false;
    load("about", "/about")
      .then((data) => !cancelled && setPage(data.page || ABOUT_DEFAULTS))
      .catch(() => !cancelled && setPage(ABOUT_DEFAULTS));
    return () => {
      cancelled = true;
    };
  }, []);
  return page;
};
export const invalidateAbout = () => cache.delete("about");

/** Contact details edited in Admin → Nội dung chữ (address, hotline, opening hours), with their defaults. */
export const useContact = () => {
  const c = useText();
  const phone = c("contact.phone");
  const digits = phone.replace(/\D/g, "");
  const address = c("contact.address");
  const comma = address.indexOf(",");
  return {
    address,
    street: comma > 0 ? address.slice(0, comma) : address,
    locality: comma > 0 ? address.slice(comma + 1).trim() : "",
    phone,
    tel: `tel:${digits.startsWith("0") ? `+84${digits.slice(1)}` : `+${digits}`}`,
    weekday: c("contact.hours.weekday"),
    weekend: c("contact.hours.weekend"),
  };
};

/**
 * Getter for an admin-editable text block, falling back to its default in CONTENT_KEYS.
 * The Vietnamese text is its own block, "<key>.vi".
 */
export const useText = () => {
  const t = useContent();
  return (key) => {
    const block = CONTENT_KEYS.find((b) => b.key === key);
    return getLang() === "vi" && block?.vi ? t(`${key}.vi`, block.vi) : t(key, block?.fallback ?? "");
  };
};

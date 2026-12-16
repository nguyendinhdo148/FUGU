import { useSyncExternalStore } from "react";
import { EN, VI, VI_PATTERNS } from "@/i18n/dictionary";

/**
 * Two-language site (Vietnamese / English).
 *  - `tr("English text")` returns the text in the current language; `{name}` placeholders are filled from `vars`.
 *    Texts without a translation are shown as they are.
 *  - `pick(item, "title")` reads a dish/post field in the current language, falling back to the original.
 * <App> subscribes with useLang(), so switching re-renders the whole tree: call tr() while rendering,
 * never in a module-level constant.
 */
const KEY = "maxim-lang";
export const LANGS = ["vi", "en"];

const readStored = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};
const store = (value) => {
  try {
    localStorage.setItem(KEY, value);
  } catch {
    /* private mode: the choice lasts for this visit */
  }
};

/** ?lang=vi in the address (links shared or indexed in one language) › earlier choice › browser language. */
const detect = () => {
  const param = new URLSearchParams(window.location.search).get("lang");
  if (LANGS.includes(param)) {
    store(param);
    return param;
  }
  const stored = readStored();
  if (LANGS.includes(stored)) return stored;
  return /^vi\b/i.test(navigator.language || "") ? "vi" : "en";
};

let lang = detect();
document.documentElement.lang = lang;
const listeners = new Set();

export const getLang = () => lang;

export const setLang = (next) => {
  if (!LANGS.includes(next) || next === lang) return;
  lang = next;
  store(next);
  document.documentElement.lang = next;
  // Drop ?lang= from the address, or a reload would switch back.
  const url = new URL(window.location.href);
  if (url.searchParams.has("lang")) {
    url.searchParams.delete("lang");
    window.history.replaceState(window.history.state, "", url);
  }
  listeners.forEach((fn) => fn());
};

const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
export const useLang = () => useSyncExternalStore(subscribe, getLang);

export const tr = (text, vars) => {
  if (typeof text !== "string") return text;
  let out = (lang === "vi" ? VI : EN)[text];
  if (out === undefined && lang === "vi") {
    // Server messages with a number or name inside
    const hit = VI_PATTERNS.find(([re]) => re.test(text));
    if (hit) out = text.replace(hit[0], hit[1]);
  }
  out ??= text;
  return vars ? out.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m) : out;
};

/** Field of a dish / post in the current language (`item.i18n[lang]`), or the original. */
export const pick = (item, field) => {
  const own = item?.i18n?.[lang]?.[field];
  return (Array.isArray(own) ? own.length : own) ? own : item?.[field];
};

/** Locale for dates: day first in both languages. */
export const dateLocale = () => (lang === "vi" ? "vi-VN" : "en-GB");

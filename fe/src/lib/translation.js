const VIETNAMESE = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
/** The language a text has to be translated into: Vietnamese text → "en", anything else → "vi". */
export const targetLang = (text) => (VIETNAMESE.test(text) ? "en" : "vi");

/** `{ en: {…} }` to save, without empty fields. */
export const cleanTranslation = (target, value = {}) => ({
  [target]: Object.fromEntries(
    Object.entries(value)
      .map(([k, v]) => [k, Array.isArray(v) ? v.map((s) => s.trim()).filter(Boolean) : v?.trim?.() ?? v])
      .filter(([, v]) => (Array.isArray(v) ? v.length : v))
  ),
});

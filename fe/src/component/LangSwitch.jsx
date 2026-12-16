import { setLang, tr, useLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** One round button showing the current language; a click flips between Vietnamese and English. */
export const LangSwitch = ({ className }) => {
  const lang = useLang();
  const label = tr("Switch to Vietnamese");
  return (
    <button type="button" onClick={() => setLang(lang === "vi" ? "en" : "vi")} className={cn("snb-round slang soft-raised-sm soft-btn", className)} aria-label={label} title={label}>
      {lang.toUpperCase()}
    </button>
  );
};

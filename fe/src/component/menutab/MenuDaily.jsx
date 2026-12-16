import { tr } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowUpRight, BookOpenText, ExternalLink, Loader2, Wine, X } from "lucide-react";
import { SectionHeading } from "../SectionHeading";
import { useText } from "../hooks/useSiteData";
import { Rich } from "../Rich";
import { track } from "@/lib/analytics";
import "@/css/admin-soft.css";

/*
 * PDF menus. An inline PDF frame swallows touch scrolling (guests think the page is stuck), so the page only
 * shows two cover cards; the PDF opens in a full-screen viewer on tap.
 */
const MENUS = [
  {
    key: "food",
    name: "Food Menu",
    hint: "À la carte, set menus & desserts",
    icon: BookOpenText,
    fileId: "1E1_K4RaNCdu9QGxk4Jf8igxY7hm_GHSM",
  },
  {
    key: "drinks",
    name: "Drink Menu",
    hint: "Wines, cocktails & spirits",
    icon: Wine,
    fileId: "1KKTKok8rwxqCn-Sb5RoxlAzXmMdbN5ui",
  },
];

const previewUrl = (id) => `https://drive.google.com/file/d/${id}/preview`;
const viewUrl = (id) => `https://drive.google.com/file/d/${id}/view`;
const coverUrl = (id) => `https://drive.google.com/thumbnail?id=${id}&sz=w640-rw`;

const MenuViewer = ({ menuKey, onSwitch, onClose }) => {
  const menu = MENUS.find((m) => m.key === menuKey);
  const [loaded, setLoaded] = useState({});

  // Lock the page behind the viewer; Esc closes.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.body.classList.add("snav-open"); // hide the floating chat / theme buttons
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.body.classList.remove("snav-open");
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return createPortal(
    <div className="admin-soft smv" role="dialog" aria-modal="true" aria-label={tr(menu.name)} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="smv-panel soft-raised">
        <div className="smv-bar">
          <div className="smv-tabs soft-well" role="tablist">
            {MENUS.map((m) => (
              <button
                key={m.key}
                type="button"
                role="tab"
                aria-selected={m.key === menuKey}
                className={`smv-tab ${m.key === menuKey ? "is-active soft-raised-sm" : ""}`}
                onClick={() => onSwitch(m.key)}
              >
                {m.name}
              </button>
            ))}
          </div>
          <a href={viewUrl(menu.fileId)} target="_blank" rel="noopener noreferrer" className="smv-icon soft-raised-sm soft-btn" aria-label={tr("Open in a new tab")} title={tr("Open in a new tab")}>
            <ExternalLink size={16} />
          </a>
          <button type="button" className="smv-icon soft-raised-sm soft-btn" onClick={onClose} aria-label={tr("Close menu")}>
            <X size={18} />
          </button>
        </div>
        <div className="smv-frame soft-inset">
          {!loaded[menuKey] && (
            <div className="smv-loading">
              <Loader2 className="h-7 w-7 animate-spin" />
              <span>{tr("Opening")} {tr(menu.name)}…</span>
            </div>
          )}
          <iframe
            key={menuKey}
            src={previewUrl(menu.fileId)}
            title={tr(menu.name)}
            onLoad={() => setLoaded((l) => ({ ...l, [menuKey]: true }))}
            allow="autoplay"
          />
        </div>
      </div>
    </div>,
    document.body
  );
};

export const MenuDaily = () => {
  const text = useText();
  const [open, setOpen] = useState(null);

  return (
    <section id="menudaily" className="scroll-mt-24">
      <SectionHeading
        as="h3"
        eyebrow={text("home.menus.eyebrow")}
        title={<Rich text={text("home.menus.title")} />}
        titleClassName="text-3xl md:text-5xl"
        className="mb-6 md:mb-8"
      />

      <div className="admin-soft smenu reveal">
        {MENUS.map((m) => {
          const Icon = m.icon;
          return (
            <button key={m.key} type="button" className="smenu-card soft-raised soft-btn" onClick={() => {
                setOpen(m.key);
                track("menu_open", { menu: m.key });
              }} aria-haspopup="dialog">
              <span className="smenu-cover">
                <img src={coverUrl(m.fileId)} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={(e) => (e.currentTarget.style.display = "none")} />
                <span className="smenu-cover-fallback">
                  <Icon size={30} strokeWidth={1.4} />
                </span>
              </span>
              <span className="smenu-copy">
                <span className="smenu-icon soft-primary">
                  <Icon size={16} />
                </span>
                <span className="smenu-text">
                  <b>{tr(m.name)}</b>
                  <small>{tr(m.hint)}</small>
                </span>
                <span className="smenu-open">
                  {tr("View")} <ArrowUpRight size={14} />
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {open && <MenuViewer menuKey={open} onSwitch={setOpen} onClose={() => setOpen(null)} />}
    </section>
  );
};

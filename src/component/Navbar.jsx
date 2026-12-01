import React, { useState, useEffect } from "react";
import { Menu, X, Maximize2, Minimize2, CalendarCheck, Phone } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";

// ==================== NAV ITEMS (English) ====================
const navItems = [
  { name: "Introduce", href: "#introduce" },
  { name: "Menu", href: "#menu" },
  { name: "Table Map", href: "#table" },
  // { name: "Event", href: "#event" },
  // { name: "Entertainment", href: "#entertainment-show" },
  { name: "Our Story", href: "/our-story" },
];

const BOOKING_URL = "https://zalo.me/84855873979";

export const Navbar = ({ toggleFullscreen, isFullscreen }) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isMobileView, setIsMobileView] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (isMenuOpen && isMobileView) {
      document.body.style.overflow = "hidden";
      document.body.style.touchAction = "none";
    } else {
      document.body.style.overflow = "";
      document.body.style.touchAction = "";
    }

    return () => {
      document.body.style.overflow = "";
      document.body.style.touchAction = "";
    };
  }, [isMenuOpen, isMobileView]);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };

    const checkViewport = () => {
      setIsMobileView(window.innerWidth <= 1024);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", checkViewport);
    checkViewport();
    handleScroll();

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", checkViewport);
    };
  }, []);

  const handleNavClick = (e, href) => {
    setIsMenuOpen(false);

    if (!href.startsWith("#")) {
      return;
    }

    e.preventDefault();
    const sectionId = href.slice(1);

    if (location.pathname !== "/") {
      navigate("/", { state: { scrollTo: sectionId } });
      return;
    }

    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleFullscreenClick = () => {
    const currentScroll = { x: window.scrollX, y: window.scrollY };
    toggleFullscreen();
    requestAnimationFrame(() => {
      window.scrollTo(currentScroll.x, currentScroll.y);
    });
  };

  const isActive = (href) => !href.startsWith("#") && location.pathname === href;

  return (
    <nav
      className={cn(
        "fixed inset-x-0 top-0 z-50 px-3 md:px-6 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]",
        isScrolled ? "pt-2 md:pt-3" : "pt-3 md:pt-5"
      )}
    >
      <div
        className={cn(
          "mx-auto flex max-w-7xl items-center justify-between rounded-full border transition-all duration-700",
          "pl-2 pr-2 md:pl-3 md:pr-3",
          isScrolled
            ? "py-1.5 bg-background/80 backdrop-blur-xl border-primary/20 shadow-[0_18px_40px_-24px_rgba(20,14,6,0.55)]"
            : "py-2 bg-background/55 backdrop-blur-lg border-primary/10 shadow-[0_10px_30px_-24px_rgba(20,14,6,0.4)]"
        )}
      >
        {/* ==================== LOGO + BRAND ==================== */}
        <a href="/" className="group relative z-50 flex items-center gap-3" aria-label="Maxim Saigon – Home">
          <span className="relative flex h-10 w-10 md:h-11 md:w-11 items-center justify-center rounded-full p-[1.5px] bg-gradient-to-br from-gold-200 via-gold-500 to-gold-700 shadow-md">
            <img
              src="/logotab2.jpg"
              alt="Maxim Saigon logo"
              className="h-full w-full rounded-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
          </span>
          <span className="flex flex-col items-start leading-none text-left">
            <span className="font-serif text-[1.35rem] md:text-[1.6rem] font-semibold tracking-[0.04em] text-foreground">
              Maxim <span className="italic font-medium text-primary">Saigon</span>
            </span>
            <span className="hidden sm:block mt-1 text-[8.5px] md:text-[9px] font-semibold uppercase tracking-[0.42em] text-muted-foreground">
              Restaurant &amp; Lounge
            </span>
          </span>
        </a>

        {/* ==================== DESKTOP NAVBAR ==================== */}
        {!isMobileView && (
          <div className="flex items-center gap-1">
            <ul className="flex items-center">
              {navItems.map((item) => (
                <li key={item.name}>
                  <a
                    href={item.href}
                    onClick={(e) => handleNavClick(e, item.href)}
                    className={cn(
                      "group relative block px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.24em] transition-colors duration-300",
                      isActive(item.href) ? "text-primary" : "text-foreground/75 hover:text-foreground"
                    )}
                  >
                    {item.name}
                    <span
                      className={cn(
                        "absolute left-4 right-4 -bottom-0.5 h-px origin-center bg-gradient-to-r from-transparent via-primary to-transparent transition-transform duration-500",
                        isActive(item.href) ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                      )}
                    />
                  </a>
                </li>
              ))}
            </ul>

            <span className="mx-3 h-5 w-px bg-primary/25" aria-hidden="true" />

            <button
              onClick={handleFullscreenClick}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-primary/25 text-primary transition-all duration-300 hover:bg-primary/10 hover:border-primary/50"
              title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
              aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            >
              {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>

            <a
              href={BOOKING_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-lux ml-2 !py-2.5"
              aria-label="Reserve a table at Maxim Saigon via Zalo"
            >
              <CalendarCheck size={15} />
              Reserve
            </a>
          </div>
        )}

        {/* ==================== MOBILE CONTROLS ==================== */}
        {isMobileView && (
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleFullscreenClick}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-primary/25 text-primary transition-all hover:bg-primary/10"
              title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
              aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            >
              {isFullscreen ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
            </button>

            <button
              className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-gold-200 via-gold-400 to-gold-600 text-[#17120a] shadow-md transition-transform hover:scale-105"
              onClick={() => setIsMenuOpen((prev) => !prev)}
              aria-label={isMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={isMenuOpen}
            >
              {isMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        )}
      </div>

      {/* ==================== MOBILE MENU ==================== */}
      {isMenuOpen && isMobileView && (
        <div className="fixed inset-0 z-50 flex flex-col bg-onyx/95 text-white backdrop-blur-2xl animate-fadeIn">
          {/* Gold glow */}
          <div
            className="pointer-events-none absolute -top-32 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-gold-500/20 blur-[100px]"
            aria-hidden="true"
          />

          <div className="relative flex items-center justify-between px-6 pt-6">
            <span className="font-serif text-2xl font-semibold tracking-wide">
              Maxim <span className="italic text-gold-300">Saigon</span>
            </span>
            <button
              className="flex h-11 w-11 items-center justify-center rounded-full border border-gold-300/40 text-gold-200 transition-transform hover:rotate-90 duration-500"
              onClick={() => setIsMenuOpen(false)}
              aria-label="Close menu"
            >
              <X size={20} />
            </button>
          </div>

          <ul className="relative flex flex-1 flex-col items-center justify-center gap-2 px-6">
            {navItems.map((item, index) => (
              <li
                key={item.name}
                className="w-full max-w-xs animate-rise"
                style={{ animationDelay: `${80 + index * 70}ms` }}
              >
                <a
                  href={item.href}
                  onClick={(e) => handleNavClick(e, item.href)}
                  className="group flex items-baseline justify-center gap-4 py-3 border-b border-white/10"
                >
                  <span className="font-sans text-[10px] tracking-[0.3em] text-gold-300/70">
                    0{index + 1}
                  </span>
                  <span className="font-serif text-4xl font-medium text-white/90 transition-colors group-hover:text-gold-200">
                    {item.name}
                  </span>
                </a>
              </li>
            ))}
          </ul>

          <div
            className="relative flex flex-col items-center gap-4 px-6 pb-10 animate-rise"
            style={{ animationDelay: "420ms" }}
          >
            <a
              href={BOOKING_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-lux w-full max-w-xs"
              onClick={() => setIsMenuOpen(false)}
            >
              <CalendarCheck size={16} />
              Reserve a Table
            </a>
            <a
              href="tel:+84855873979"
              className="flex items-center gap-2 text-xs uppercase tracking-[0.3em] text-white/60 hover:text-gold-200"
            >
              <Phone size={14} /> 085 587 3979
            </a>
          </div>
        </div>
      )}
    </nav>
  );
};

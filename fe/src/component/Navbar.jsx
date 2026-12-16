import { tr } from "@/lib/i18n";
import React, { useState, useEffect, useRef } from "react";
import { Menu, X, Maximize2, Minimize2, CalendarCheck, Phone, UserRound, LogOut, LayoutDashboard, ListChecks, House, UtensilsCrossed, LayoutGrid, ChevronRight, LogIn, UserPlus, BookOpen, History, PartyPopper, Settings } from "lucide-react";
import "@/css/admin-soft.css";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { cdn } from "@/lib/cdn";
import { UserAvatar } from "./UserAvatar";
import { LangSwitch } from "./LangSwitch";
import { useContact } from "./hooks/useSiteData";

// ==================== NAV ITEMS (English) ====================
const navItems = [
  { name: "Home", href: "#introduce", icon: House, hint: "Welcome, address & opening hours" },
  { name: "Menu", href: "#menu", icon: UtensilsCrossed, hint: "Signature dishes & set menus" },
  { name: "Table Map", href: "#table", icon: LayoutGrid, hint: "Floor plan & VIP lounge" },
  { name: "Private events", href: "/private-events", icon: PartyPopper, hint: "VIP rooms for 4 to 30 guests" },
  { name: "About us", href: "/about-us", icon: History, hint: "Our story, from SEI to Maxim" },
];


export const Navbar = ({ toggleFullscreen, isFullscreen }) => {
  const contact = useContact();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isMobileView, setIsMobileView] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, canEnterAdmin, openAuth } = useAuth();
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef(null);

  useEffect(() => {
    if (!accountOpen) return undefined;
    const close = (e) => {
      if (!accountRef.current?.contains(e.target)) setAccountOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [accountOpen]);

  const handleLogout = async () => {
    setAccountOpen(false);
    setIsMenuOpen(false);
    await logout();
    navigate("/");
  };

  const accountLinks = user
    ? [
        ...(canEnterAdmin ? [{ to: "/admin", label: tr("Dashboard"), icon: LayoutDashboard }] : []),
        { to: "/my-bookings", label: tr("My bookings"), icon: ListChecks },
        { to: "/settings", label: tr("Settings"), icon: Settings },
      ]
    : [];

  // Floating chat / theme buttons step aside while the full-screen menu is open.
  useEffect(() => {
    document.body.classList.toggle("snav-open", isMenuOpen && isMobileView);
    return () => document.body.classList.remove("snav-open");
  }, [isMenuOpen, isMobileView]);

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
      setIsMobileView(window.innerWidth < 1340);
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

    e.preventDefault();
    if (!href.startsWith("#")) {
      navigate(href);
      return;
    }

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
          "admin-soft snb soft-raised mx-auto flex max-w-7xl items-center justify-between",
          isScrolled && "is-scrolled"
        )}
      >
        {/* ==================== LOGO + BRAND ==================== */}
        <a href="/" className="group relative z-50 flex items-center gap-3" aria-label={tr("Maxim Saigon – Home")}>
          <span className="relative flex h-10 w-10 md:h-11 md:w-11 items-center justify-center rounded-full p-[1.5px] bg-gradient-to-br from-gold-200 via-gold-500 to-gold-700 shadow-md">
            <img
              src={cdn("logotab2.jpg", "f_auto,q_auto,w_200")}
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
            <ul className="snb-links soft-well">
              {navItems.map((item) => (
                <li key={item.name}>
                  <a
                    href={item.href}
                    onClick={(e) => handleNavClick(e, item.href)}
                    className={cn("snb-link", isActive(item.href) && "is-active soft-raised-sm")}
                  >
                    {tr(item.name)}
                  </a>
                </li>
              ))}
            </ul>

            <button
              onClick={handleFullscreenClick}
              className="snb-round soft-raised-sm soft-btn ml-2"
              title={isFullscreen ? tr("Exit Fullscreen") : tr("Fullscreen")}
              aria-label={isFullscreen ? tr("Exit fullscreen") : tr("Enter fullscreen")}
            >
              {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>

            <LangSwitch className="ml-2" />

            {/* Account */}
            <div className="relative ml-2" ref={accountRef}>
              {user ? (
                <button
                  onClick={() => setAccountOpen((v) => !v)}
                  className="snb-pill is-user soft-raised-sm soft-btn"
                  aria-haspopup="menu"
                  aria-expanded={accountOpen}
                >
                  <span className="snb-avatar soft-inset">
                    <UserAvatar user={user} />
                  </span>
                  <span className="max-w-[110px] truncate text-xs font-semibold">{user.name}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => openAuth("login")}
                  className="snb-pill soft-raised-sm soft-btn"
                >
                  <UserRound size={15} /> {tr("Login")}
                </button>
              )}

              {accountOpen && user && (
                <div
                  role="menu"
                  className="snb-menu soft-raised"
                >
                  <p className="snb-menu-email">{user.email}</p>
                  {accountLinks.map(({ to, label, icon }) => {
                    const Icon = icon;
                    return (
                    <Link
                      key={to}
                      to={to}
                      role="menuitem"
                      onClick={() => setAccountOpen(false)}
                      className="snb-menu-item"
                    >
                      <Icon size={15} /> {label}
                    </Link>
                    );
                  })}
                  <button
                    role="menuitem"
                    onClick={handleLogout}
                    className="snb-menu-item is-danger"
                  >
                    <LogOut size={15} /> {tr("Logout")}
                  </button>
                </div>
              )}
            </div>

            <Link to="/booking" className="snb-cta soft-primary soft-btn" aria-label={tr("Reserve a table at Maxim Saigon")}>
              <CalendarCheck size={15} />
              {tr("Reserve")}
            </Link>
          </div>
        )}

        {/* ==================== MOBILE CONTROLS ==================== */}
        {isMobileView && (
          <div className="flex items-center gap-2">
            <LangSwitch />
            <button
              onClick={handleFullscreenClick}
              className="snb-round soft-raised-sm soft-btn"
              title={isFullscreen ? tr("Exit Fullscreen") : tr("Fullscreen")}
              aria-label={isFullscreen ? tr("Exit fullscreen") : tr("Enter fullscreen")}
            >
              {isFullscreen ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
            </button>

            <button
              className="snb-round is-menu soft-primary soft-btn"
              onClick={() => setIsMenuOpen((prev) => !prev)}
              aria-label={isMenuOpen ? tr("Close menu") : tr("Open menu")}
              aria-expanded={isMenuOpen}
            >
              {isMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        )}
      </div>

      {/* ==================== MOBILE MENU (Soft UI sheet) ==================== */}
      {isMenuOpen && isMobileView && (
        <div className="admin-soft snav" role="dialog" aria-modal="true" aria-label={tr("Menu")}>
          <div className="snav-head">
            <div className="snav-brand">
              <span className="snav-logo soft-raised-sm">
                <img src={cdn("logotab2.jpg", "f_auto,q_auto,w_120")} alt="" />
              </span>
              <span className="snav-brand-text">
                <b>Maxim Saigon</b>
                <small>Restaurant &amp; Lounge</small>
              </span>
            </div>
            <LangSwitch className="ml-auto mr-2" />
            <button
              type="button"
              className="snav-round soft-raised-sm soft-btn"
              onClick={() => setIsMenuOpen(false)}
              aria-label={tr("Close menu")}
            >
              <X size={18} />
            </button>
          </div>

          <div className="snav-body">
            {user && (
              <div className="snav-user soft-raised" style={{ "--i": 0 }}>
                <span className="snav-avatar">
                  <UserAvatar user={user} />
                </span>
                <span className="snav-user-copy">
                  <small>{tr("Welcome back")}</small>
                  <b>{user.name}</b>
                </span>
              </div>
            )}

            <p className="snav-label">{tr("Explore")}</p>
            <ul className="snav-list">
              {navItems.map((item, index) => {
                const Icon = item.icon;
                return (
                  <li key={item.name} style={{ "--i": index + 1 }}>
                    <a href={item.href} onClick={(e) => handleNavClick(e, item.href)} className="snav-item soft-raised soft-btn">
                      <span className="snav-icon soft-primary"><Icon size={17} /></span>
                      <span className="snav-copy">
                        <b>{tr(item.name)}</b>
                        <small>{tr(item.hint)}</small>
                      </span>
                      <ChevronRight className="snav-chev" size={17} />
                    </a>
                  </li>
                );
              })}
              <li style={{ "--i": navItems.length + 1 }}>
                <Link to="/blog" onClick={() => setIsMenuOpen(false)} className="snav-item soft-raised soft-btn">
                  <span className="snav-icon soft-primary"><BookOpen size={17} /></span>
                  <span className="snav-copy">
                    <b>{tr("Journal")}</b>
                    <small>{tr("Promotions, events & stories")}</small>
                  </span>
                  <ChevronRight className="snav-chev" size={17} />
                </Link>
              </li>
            </ul>

            <p className="snav-label">{tr("Account")}</p>
            <div className="snav-chips" style={{ "--i": navItems.length + 2 }}>
              {user ? (
                <>
                  {accountLinks.map((link) => {
                    const Icon = link.icon;
                    return (
                      <Link key={link.to} to={link.to} onClick={() => setIsMenuOpen(false)} className="snav-chip soft-raised-sm soft-btn">
                        <Icon size={15} /> {link.label}
                      </Link>
                    );
                  })}
                  <button type="button" onClick={handleLogout} className="snav-chip is-danger soft-raised-sm soft-btn">
                    <LogOut size={15} /> {tr("Logout")}
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => { setIsMenuOpen(false); openAuth("login"); }}
                    className="snav-chip soft-raised-sm soft-btn"
                  >
                    <LogIn size={15} /> {tr("Login")}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setIsMenuOpen(false); openAuth("register"); }}
                    className="snav-chip soft-raised-sm soft-btn"
                  >
                    <UserPlus size={15} /> {tr("Sign up")}
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="snav-foot" style={{ "--i": navItems.length + 3 }}>
            <Link to="/booking" className="snav-cta soft-primary soft-btn" onClick={() => setIsMenuOpen(false)}>
              <CalendarCheck size={17} /> {tr("Reserve a Table")}
            </Link>
            <a href={contact.tel} className="snav-phone soft-inset">
              <Phone size={14} /> {contact.phone}
            </a>
          </div>
        </div>
      )}
    </nav>
  );
};

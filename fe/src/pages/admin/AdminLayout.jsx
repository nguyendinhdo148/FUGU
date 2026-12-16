import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Images,
  FileText,
  Users,
  UserCog,
  LogOut,
  ExternalLink,
  Menu as MenuIcon,
  X,
  Moon,
  Sun,
  CalendarDays,
  ShieldCheck,
  LayoutGrid,
  UtensilsCrossed,
  Newspaper,
  Camera,
  House,
  Layers,
  Settings,
  Search,
  ChevronDown,
  BookOpen,
  Landmark,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Spinner, ToastProvider } from "@/component/admin/ui";
import { cn } from "@/lib/utils";
import { ROLE_LABELS } from "@/lib/roles";
import { clamp, dockContour, mobileDockContour, panelContour, smoothstep, wellContour } from "@/component/admin/soft/geometry";
import { mountPage, reducedMotion, ripple } from "@/component/admin/soft/motion";
import { UserAvatar } from "@/component/UserAvatar";
import "@/css/admin-soft.css";

/* ---------- Navigation: dock groups → submenu items ---------- */

const GROUPS = [
  {
    key: "home",
    label: "Tổng quan",
    icon: House,
    items: [
      { to: "/admin", label: "Tổng quan", icon: LayoutDashboard, end: true },
      { href: "/", label: "Trang chủ", icon: ExternalLink, section: "Lối tắt" },
      { href: "/blog", label: "Blog", icon: BookOpen },
    ],
  },
  {
    key: "bookings",
    label: "Đặt bàn",
    icon: CalendarDays,
    items: [
      { to: "/admin/bookings", label: "Đặt bàn", icon: CalendarDays, permission: "bookings:view" },
      { to: "/admin/tables", label: "Sơ đồ bàn", icon: LayoutGrid, permission: "media:manage" },
    ],
  },
  {
    key: "content",
    label: "Nội dung",
    icon: Layers,
    items: [
      { to: "/admin/posts", label: "Bài viết", icon: Newspaper, permission: "blog:write" },
      { to: "/admin/media", label: "Hình ảnh", icon: Images, permission: "media:manage" },
      { to: "/admin/moments", label: "Khoảnh khắc", icon: Camera, permission: "media:manage" },
      { to: "/admin/dishes", label: "Món ăn", icon: UtensilsCrossed, permission: "content:manage" },
      { to: "/admin/about", label: "Về chúng tôi", icon: Landmark, permission: "content:manage" },
      { to: "/admin/content", label: "Nội dung chữ", icon: FileText, permission: "content:manage" },
    ],
  },
  {
    key: "users",
    label: "Người dùng",
    icon: Users,
    items: [
      { to: "/admin/users", label: "Người dùng", icon: Users, permission: "users:manage" },
      { to: "/admin/permissions", label: "Phân quyền", icon: ShieldCheck, permission: "users:manage" },
    ],
  },
  {
    key: "account",
    label: "Tài khoản",
    icon: Settings,
    profile: true,
    items: [{ to: "/admin/account", label: "Tài khoản", icon: UserCog }],
  },
];

const matches = (item, path) => item.to && (item.end ? path === item.to : path === item.to || path.startsWith(`${item.to}/`));

const useAdminTheme = () => {
  const [dark, setDark] = useState(() => {
    try {
      return localStorage.getItem("theme") === "dark";
    } catch {
      return false;
    }
  });
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    try {
      localStorage.setItem("theme", dark ? "dark" : "light");
    } catch {
      /* ignore */
    }
  }, [dark]);
  return [dark, setDark];
};

export default function AdminLayout() {
  const { user, status, canEnterAdmin } = useAuth();
  const location = useLocation();

  useEffect(() => {
    let meta = document.querySelector('meta[name="robots"]');
    const previous = meta?.getAttribute("content");
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "robots");
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", "noindex, nofollow");
    document.title = "Quản trị | Maxim Saigon";
    return () => previous && meta.setAttribute("content", previous);
  }, []);

  if (status === "loading") return <Spinner className="min-h-screen" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (!canEnterAdmin) return <Navigate to="/my-bookings" replace />;

  return <Shell />;
}

/* ---------- The soft shell ---------- */

function Shell() {
  const { user, logout, can } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [dark, setDark] = useAdminTheme();
  const path = location.pathname;

  const groups = useMemo(
    () =>
      GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => !i.permission || can(i.permission)) })).filter((g) =>
        g.items.some((i) => i.to)
      ),
    [can]
  );
  const allItems = useMemo(() => groups.flatMap((g) => g.items.filter((i) => i.to).map((i) => ({ ...i, group: g }))), [groups]);
  const current = useMemo(
    () => allItems.filter((i) => matches(i, path)).sort((a, b) => b.to.length - a.to.length)[0] || allItems[0],
    [allItems, path]
  );
  const group = current.group;

  const [subOpen, setSubOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [hoverKey, setHoverKey] = useState(null);
  const [seenPath, setSeenPath] = useState(path);
  if (seenPath !== path) {
    setSeenPath(path);
    setSubOpen(false);
    setAccountOpen(false);
  }

  const onLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  /* ----- refs for the geometry engine ----- */
  const shellRef = useRef(null);
  const dockRef = useRef(null);
  const dockPathRef = useRef(null);
  const dockSvgRef = useRef(null);
  const indicatorRef = useRef(null);
  const panelRef = useRef(null);
  const panelPathRef = useRef(null);
  const subRef = useRef(null);
  const subPathRef = useRef(null);
  const accountRef = useRef(null);
  const searchRef = useRef(null);
  const contentRef = useRef(null);
  const tabRefs = useRef({});
  const engine = useRef(null);

  // Set up the engine once; it draws straight into the SVG paths (no React state per frame).
  useLayoutEffect(() => {
    const mobileQuery = window.matchMedia("(max-width: 650px)");
    const e = {
      position: 0, target: 0, origin: 0, start: null, duration: 0, velocity: 0, last: 0,
      pullY: null, pullStrength: 1, hoverStrength: 0, hoverTarget: 0, hoverY: null, hoverTargetY: null,
      frame: 0, layout: null, selectedKey: null, hoverKey: null,
    };
    engine.current = e;

    const centerOf = (key) => {
      const tab = tabRefs.current[key];
      const dock = dockRef.current;
      if (!tab || !dock) return 0;
      const horizontal = mobileQuery.matches;
      let center = (horizontal ? tab.offsetWidth : tab.offsetHeight) / 2;
      for (let el = tab; el && el !== dock; el = el.offsetParent) center += horizontal ? el.offsetLeft : el.offsetTop;
      return center;
    };
    e.centerOf = centerOf;

    const panelY = (local) => {
      const L = e.layout;
      return clamp(L.dockTop + local * L.scale, L.radius + L.notch + L.span + 4, L.height - L.radius - L.span - 4);
    };

    const paint = () => {
      const L = e.layout;
      if (!L) return;
      const indicator = indicatorRef.current;
      if (L.mobile) {
        dockPathRef.current.setAttribute("d", mobileDockContour(e.position, L.dockW, L.dockH, 44, 6));
        indicator.style.transform = `translate3d(${e.position - 22}px,0,0)`;
        panelPathRef.current.setAttribute("d", panelContour({ ...L.frame }));
        return;
      }
      dockPathRef.current.setAttribute("d", dockContour(e.position, L.bottomCap));
      const stretch = reducedMotion() ? 0 : Math.min(0.16, Math.abs(e.velocity) / 9000);
      indicator.style.transform = `translate3d(0,${e.position - 36}px,0) scale(${1 - stretch * 0.28},${1 + stretch})`;
      const lo = L.radius + L.notch + L.span + 4, hi = L.height - L.radius - L.span - 4;
      const cy = clamp(e.pullY, lo, hi), hy = clamp(e.hoverY ?? cy, lo, hi);
      const depth = L.pullDepth * e.pullStrength, hoverDepth = L.pullDepth * 0.38 * e.hoverStrength;
      panelPathRef.current.setAttribute(
        "d",
        panelContour({ ...L.frame, lobe: { cy, span: L.span, depth, hy, hoverSpan: L.span * 0.85, hoverDepth } })
      );
      const { subW, subH, subR, subTop, subSpan } = L;
      if (subW > 0) {
        const slo = subR + subSpan + 4, shi = subH - subR - subSpan - 4;
        subPathRef.current.setAttribute(
          "d",
          wellContour(subW, subH, subR, {
            cy: clamp(cy - subTop, slo, shi),
            span: subSpan,
            depth: depth * 0.85,
            hy: clamp(hy - subTop, slo, shi),
            hoverSpan: subSpan * 0.85,
            hoverDepth: hoverDepth * 0.85,
          })
        );
      }
    };

    const settle = () => {
      cancelAnimationFrame(e.frame);
      e.frame = 0;
      e.last = 0;
      e.velocity = 0;
      e.pullStrength = 1;
      e.hoverStrength = e.hoverTarget;
      if (e.hoverTargetY !== null) e.hoverY = e.hoverTargetY;
      e.position = e.target;
      if (e.layout && !e.layout.mobile) e.pullY = panelY(e.position);
      paint();
    };

    const animate = (now) => {
      const L = e.layout;
      const dt = e.last ? Math.min((now - e.last) / 1000, 0.05) : 1 / 60;
      e.last = now;
      if (e.start === null) e.start = now;
      const elapsed = now - e.start;
      const progress = e.duration ? clamp(elapsed / e.duration, 0, 1) : 1;
      const previous = e.position;
      e.position = e.origin + (e.target - e.origin) * (1 - (1 - progress) ** 3);
      e.velocity = (e.position - previous) / dt;
      if (L.mobile) {
        if (progress === 1) settle();
        else {
          paint();
          e.frame = requestAnimationFrame(animate);
        }
        return;
      }
      // The lobe lets go while the indicator travels and flows back in as it arrives.
      const arrival = 1 - smoothstep(18, 110, Math.abs(e.target - e.position));
      const calm = 1 - smoothstep(80, 900, Math.abs(e.velocity));
      const attraction = arrival * calm;
      e.pullStrength += (attraction - e.pullStrength) * (1 - Math.exp(-dt * (attraction < e.pullStrength ? 30 : 24)));
      e.pullY += (panelY(e.position) - e.pullY) * (1 - Math.exp(-dt * 30));
      e.hoverStrength += (e.hoverTarget - e.hoverStrength) * (1 - Math.exp(-dt * 20));
      if (e.hoverTargetY !== null) e.hoverY += (e.hoverTargetY - e.hoverY) * (1 - Math.exp(-dt * 24));
      const hoverDone = Math.abs(e.hoverStrength - e.hoverTarget) < 0.003 && (!e.hoverTarget || Math.abs(e.hoverY - e.hoverTargetY) < 0.2);
      if (
        progress === 1 &&
        hoverDone &&
        ((Math.abs(panelY(e.position) - e.pullY) < 0.2 && e.pullStrength > 0.995) || elapsed >= e.duration + 180)
      ) {
        settle();
        return;
      }
      paint();
      e.frame = requestAnimationFrame(animate);
    };

    e.start_ = () => {
      if (reducedMotion()) return settle();
      if (!e.frame) {
        e.last = 0;
        e.frame = requestAnimationFrame(animate);
      }
    };

    e.moveTo = (key) => {
      e.selectedKey = key;
      e.target = centerOf(key);
      e.origin = e.position;
      e.start = null;
      e.duration = Math.min(360, 240 + Math.abs(e.target - e.position) * 0.25);
      if (!e.layout) return;
      if (Math.abs(e.target - e.position) > 0.01 || (!e.layout.mobile && (Math.abs(panelY(e.target) - e.pullY) > 0.2 || e.pullStrength < 0.995))) e.start_();
    };

    e.hover = (key) => {
      e.hoverKey = key;
      if (!e.layout || e.layout.mobile) return;
      const show = key && key !== e.selectedKey;
      e.hoverTarget = show ? 1 : 0;
      if (show) {
        e.hoverTargetY = panelY(centerOf(key));
        if (e.hoverStrength < 0.02) e.hoverY = e.hoverTargetY;
      }
      e.start_();
    };

    const measure = () => {
      const shell = shellRef.current, panel = panelRef.current, dock = dockRef.current;
      if (!shell || !panel || !dock) return;
      const mobile = mobileQuery.matches;
      const modeChanged = e.layout && e.layout.mobile !== mobile;
      const width = panel.clientWidth, height = panel.clientHeight;
      const radius = parseFloat(getComputedStyle(panel).borderTopLeftRadius) || 32;
      const pr = panel.getBoundingClientRect();
      const notch = width < 300 ? 44 : 52;
      panel.style.setProperty("--step", `${notch}px`);
      const sub = subRef.current;
      const sr = sub.getBoundingClientRect();
      const subR = parseFloat(getComputedStyle(sub).borderTopLeftRadius) || 12;
      const accountLeft = accountRef.current.getBoundingClientRect().left - pr.left;
      const shoulder = mobile ? 20 : Math.min(28, Math.max(12, sub.clientWidth * 0.14));
      const ledge = mobile ? Math.max(radius + shoulder * 2, accountLeft - 10) : sr.right - pr.left + shoulder;
      const end = Math.min(ledge, width - radius - 12);
      const dr = dock.getBoundingClientRect();
      const scale = !mobile && dock.offsetWidth ? dr.width / dock.offsetWidth : 0;
      const span = Math.min(64, Math.max(30, 36 * scale * 2.25), Math.max(12, (height - radius * 2 - notch) / 2 - 6));

      const titleLeft = mobile ? 18 : sr.left - pr.left + 25;
      const titleRight = mobile ? accountLeft - 10 : end - shoulder * 2 - 8;
      panel.style.setProperty("--title-left", `${titleLeft}px`);
      panel.style.setProperty("--title-width", `${Math.max(44, titleRight - titleLeft)}px`);
      if (!mobile) panel.style.setProperty("--content-left", `${sr.right - pr.left + 28}px`);

      let search = null;
      const searchEl = searchRef.current;
      if (searchEl && !mobile) {
        const available = Math.max(100, accountLeft - end - 24);
        const center = end + available / 2;
        panel.style.setProperty("--search-center", `${center}px`);
        panel.style.setProperty("--search-room", `${Math.min(400, Math.max(100, available - 44))}px`);
        if (window.innerWidth > 1100 && available > 300) {
          const w = searchEl.getBoundingClientRect().width;
          search = { left: center - w / 2 - 10, right: center + w / 2 + 10, depth: 63.5 };
        }
      }

      e.layout = {
        mobile, width, height, radius, notch, span, scale,
        dockTop: dr.top - pr.top,
        pullDepth: scale ? clamp(pr.left - (dr.left + 124 * scale) - 3, 0, 18) : 0,
        bottomCap: (dock.offsetHeight || 720) - 50.5,
        frame: { width, height, radius, end, notchDepth: notch, shoulder, search },
        subW: mobile ? 0 : sub.clientWidth,
        subH: sub.clientHeight,
        subR,
        subTop: sr.top - pr.top,
        subSpan: Math.min(span, Math.max(8, (sub.clientHeight - subR * 2) / 2 - 4)),
        dockW: dock.clientWidth,
        dockH: dock.clientHeight,
      };
      const svg = dockSvgRef.current;
      svg.setAttribute("viewBox", mobile ? `0 0 ${dock.clientWidth} ${dock.clientHeight}` : "0 0 134 720");
      if (modeChanged || e.pullY === null) {
        e.target = e.position = centerOf(e.selectedKey);
        e.pullY = mobile ? 0 : panelY(e.position);
        settle();
      } else {
        if (e.selectedKey) e.target = centerOf(e.selectedKey);
        if (!e.frame) e.position = e.target;
        if (!mobile && !e.frame) e.pullY = panelY(e.position);
        paint();
      }
    };
    e.measure = measure;

    const ro = new ResizeObserver(() => measure());
    [shellRef, panelRef, subRef, accountRef, searchRef, dockRef].forEach((r) => r.current && ro.observe(r.current));
    mobileQuery.addEventListener("change", measure);
    return () => {
      cancelAnimationFrame(e.frame);
      ro.disconnect();
      mobileQuery.removeEventListener("change", measure);
    };
  }, []);

  // Selected dock tab follows the route.
  useLayoutEffect(() => {
    const e = engine.current;
    if (!e) return;
    if (e.selectedKey === null) {
      e.selectedKey = group.key;
      e.measure();
    } else if (e.selectedKey !== group.key) e.moveTo(group.key);
  }, [group.key]);

  useEffect(() => {
    engine.current?.hover(hoverKey);
  }, [hoverKey]);

  // Tabs may appear/disappear with permissions: re-measure.
  useLayoutEffect(() => {
    engine.current?.measure();
  }, [groups.length]);

  // Page arrival.
  useEffect(() => {
    const host = contentRef.current;
    if (!host) return;
    host.scrollTop = 0;
    mountPage(host);
  }, [path]);

  // Sliding pill under the active submenu item.
  const itemsRef = useRef(null);
  const pillRef = useRef(null);
  useLayoutEffect(() => {
    const list = itemsRef.current, pill = pillRef.current;
    if (!list || !pill) return;
    const active = list.querySelector('[aria-current="page"]');
    if (!active) {
      pill.style.opacity = "0";
      return;
    }
    const firstTime = !pill.dataset.ready;
    if (firstTime) pill.style.transition = "none";
    pill.style.opacity = "1";
    pill.style.height = `${active.offsetHeight}px`;
    pill.style.transform = `translateY(${active.offsetTop}px)`;
    if (firstTime) {
      pill.getBoundingClientRect();
      pill.style.transition = "";
      pill.dataset.ready = "1";
    }
  }, [path, group.key]);

  // Close popovers on outside click / Escape.
  useEffect(() => {
    if (!accountOpen && !subOpen) return undefined;
    const onDown = (ev) => {
      if (accountOpen && !accountRef.current?.contains(ev.target)) setAccountOpen(false);
      if (subOpen && !subRef.current?.contains(ev.target) && !ev.target.closest?.(".sx-sub-toggle")) setSubOpen(false);
    };
    const onKey = (ev) => {
      if (ev.key === "Escape") {
        setAccountOpen(false);
        setSubOpen(false);
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [accountOpen, subOpen]);

  const initials = user.name
    .split(/\s+/)
    .map((w) => w[0])
    .slice(-2)
    .join("")
    .toUpperCase();
  const CurrentIcon = current.icon;
  const stack = groups.filter((g) => !g.profile);
  const profile = groups.find((g) => g.profile);

  const tab = (g) => {
    const Icon = g.icon;
    return (
      <button
        key={g.key}
        ref={(el) => (tabRefs.current[g.key] = el)}
        type="button"
        role="tab"
        aria-label={g.label}
        title={g.label}
        aria-selected={g.key === group.key}
        className={cn("sx-tab", g.profile && "sx-profile")}
        onClick={() => navigate(g.items.find((i) => i.to).to)}
        onPointerEnter={(ev) => ev.pointerType !== "touch" && setHoverKey(g.key)}
        onPointerLeave={() => setHoverKey(null)}
      >
        <Icon />
      </button>
    );
  };

  return (
    <div ref={shellRef} className="admin-soft sx-shell" onPointerDown={ripple}>
      {/* Dock */}
      <div className="sx-dock-pos">
        <nav ref={dockRef} className="sx-dock" aria-label="Khu vực quản trị">
          <svg ref={dockSvgRef} className="sx-dock-outline" viewBox="0 0 134 720" fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="sx-edge" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="var(--soft-edge-light)" />
                <stop offset="1" stopColor="var(--soft-edge-shade)" />
              </linearGradient>
              <linearGradient id="sx-dock-face" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="var(--soft-face-light)" />
                <stop offset="1" stopColor="var(--soft-face-shade)" />
              </linearGradient>
            </defs>
            <path ref={dockPathRef} />
          </svg>
          <span ref={indicatorRef} className="sx-indicator" aria-hidden="true" />
          <div className="sx-tabs" role="tablist" aria-orientation="vertical">
            <div className="sx-stack">{stack.map(tab)}</div>
            {profile && tab(profile)}
          </div>
          <button
            type="button"
            className="sx-theme"
            onClick={() => setDark((d) => !d)}
            aria-label={dark ? "Giao diện sáng" : "Giao diện tối"}
            title={dark ? "Giao diện sáng" : "Giao diện tối"}
          >
            {dark ? <Moon key="moon" /> : <Sun key="sun" />}
          </button>
        </nav>
      </div>

      {/* Workspace panel */}
      <main ref={panelRef} className="sx-panel" aria-labelledby="sx-title">
        <svg className="sx-panel-outline" aria-hidden="true">
          <defs>
            <linearGradient id="sx-panel-edge" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="var(--soft-edge-light)" />
              <stop offset=".52" stopColor="var(--soft-rim)" />
              <stop offset="1" stopColor="var(--soft-edge-shade)" />
            </linearGradient>
            <linearGradient id="sx-sub-edge" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="var(--soft-edge-shade)" />
              <stop offset=".56" stopColor="var(--soft-rim)" />
              <stop offset="1" stopColor="var(--soft-edge-light)" />
            </linearGradient>
          </defs>
          <path ref={panelPathRef} />
        </svg>

        <h1 id="sx-title" className="sx-title">
          <CurrentIcon />
          <span key={current.to} className="sx-title-text">
            {current.label}
          </span>
        </h1>

        <QuickSearch searchRef={searchRef} items={allItems} canBookings={can("bookings:view")} onGo={(to) => navigate(to)} />

        <div ref={accountRef} className="sx-account">
          <button
            type="button"
            className="sx-account-toggle soft-raised-sm soft-btn"
            aria-haspopup="menu"
            aria-expanded={accountOpen}
            onClick={() => setAccountOpen((v) => !v)}
          >
            <span className="sx-avatar">{user.avatar ? <UserAvatar user={user} /> : initials}</span>
            <span className="sx-account-copy">
              <small>Xin chào · {ROLE_LABELS[user.role]}</small>
              <b>{user.name}</b>
            </span>
            <ChevronDown />
          </button>
          {accountOpen && (
            <div className="sx-account-menu soft-pop" role="menu">
              <button type="button" role="menuitem" className="sx-account-action" onClick={() => navigate("/admin/account")}>
                <UserCog /> Tài khoản
              </button>
              <a role="menuitem" className="sx-account-action" href="/" target="_blank" rel="noopener noreferrer">
                <ExternalLink /> Xem trang web
              </a>
              <button type="button" role="menuitem" className="sx-account-action is-danger" onClick={onLogout}>
                <LogOut /> Logout
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          className="sx-sub-toggle sx-mobile-only soft-raised-sm soft-btn"
          aria-label={subOpen ? "Đóng menu" : "Mở menu"}
          aria-expanded={subOpen}
          onClick={() => setSubOpen((v) => !v)}
        >
          {subOpen ? <X className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
        </button>

        <nav ref={subRef} className="sx-sub" aria-label={group.label} data-open={subOpen || undefined}>
          <svg className="sx-sub-outline" aria-hidden="true">
            <path ref={subPathRef} />
          </svg>
          <div className="sx-sub-content">
            <div ref={itemsRef} className="sx-sub-items">
              <span ref={pillRef} className="sx-sub-pill" aria-hidden="true" />
              {group.items.map((item) => {
                const Icon = item.icon;
                const heading = item.section && <p className="sx-sub-group">{item.section}</p>;
                if (item.href)
                  return (
                    <div key={item.href} className="contents">
                      {heading}
                      <a href={item.href} target="_blank" rel="noopener noreferrer" className="sx-sub-item">
                        <Icon /> {item.label}
                      </a>
                    </div>
                  );
                return (
                  <Link key={item.to} to={item.to} className="sx-sub-item" aria-current={matches(item, path) ? "page" : undefined}>
                    <Icon /> {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        </nav>

        <div ref={contentRef} className="sx-content">
          <ToastProvider>
            <Outlet />
          </ToastProvider>
        </div>
      </main>
    </div>
  );
}

/* ---------- Quick search (pages + bookings) ---------- */

function QuickSearch({ searchRef, items, canBookings, onGo }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const inputRef = useRef(null);

  const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();
  const results = useMemo(() => {
    const needle = norm(q.trim());
    const pages = items
      .filter((i) => !needle || norm(i.label).includes(needle) || norm(i.group.label).includes(needle))
      .map((i) => ({ key: i.to, label: i.label, hint: i.group.label, icon: i.icon, to: i.to }));
    if (needle && canBookings)
      pages.push({ key: "bk", label: `Tìm đặt bàn “${q.trim()}”`, hint: "Tên, SĐT, email, mã", icon: CalendarDays, to: `/admin/bookings?q=${encodeURIComponent(q.trim())}` });
    return pages.slice(0, 9);
  }, [q, items, canBookings]);

  const close = useCallback(() => {
    setOpen(false);
    setIndex(0);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = (r) => {
    onGo(r.to);
    setQ("");
    close();
    inputRef.current?.blur();
  };

  return (
    <div
      ref={searchRef}
      className={cn("sx-search", open && "is-open")}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && close()}
    >
      <label className="sx-search-field">
        <Search className="h-[18px] w-[18px] shrink-0" />
        <input
          ref={inputRef}
          type="search"
          value={q}
          placeholder="Tìm kiếm"
          aria-label="Tìm trang quản trị hoặc đặt bàn"
          role="combobox"
          aria-expanded={open}
          aria-controls="sx-search-results"
          autoComplete="off"
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQ(e.target.value);
            setIndex(0);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setIndex((i) => Math.min(results.length - 1, i + 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setIndex((i) => Math.max(0, i - 1));
            } else if (e.key === "Enter" && results[index]) go(results[index]);
            else if (e.key === "Escape") {
              close();
              e.currentTarget.blur();
            }
          }}
        />
        <kbd aria-hidden="true">Ctrl K</kbd>
      </label>
      {open && (
        <div id="sx-search-results" className="sx-search-results" role="listbox">
          {results.length ? (
            results.map((r, i) => {
              const Icon = r.icon;
              return (
                <button
                  key={r.key}
                  type="button"
                  role="option"
                  aria-selected={i === index}
                  className="sx-search-option"
                  onMouseEnter={() => setIndex(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => go(r)}
                >
                  <Icon />
                  <span>{r.label}</span>
                  <small>{r.hint}</small>
                </button>
              );
            })
          ) : (
            <p className="sx-search-empty">Không tìm thấy</p>
          )}
        </div>
      )}
    </div>
  );
}

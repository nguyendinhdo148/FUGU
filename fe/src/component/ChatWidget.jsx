import { getLang, tr, useLang } from "@/lib/i18n";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowUpRight, CalendarCheck, ExternalLink, Loader2, LogIn, MapPin, RotateCcw, Send, UserPlus, X } from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { RobotLogo } from "./RobotLogo";
import "@/css/admin-soft.css";

/**
 * "Maxim Concierge" – AI chat (Groq) that looks things up in the database through read-only tools
 * (be/src/ai/chatTools.js) and shows photos / dishes / tables / links as cards under its answer.
 *
 * Visitors get a few free questions (counted by the server); after that they sign in, and from then on
 * the conversation is saved on their account (GET/DELETE /api/chat/history).
 */
const STORAGE_KEY = "maxim-chat"; // visitor's conversation, this tab only
const LEFT_KEY = "maxim-chat-left"; // last known free questions left (the server has the real count)
const GREETING = {
  role: "assistant",
  content: "Xin chào! Mình là **Maxim Concierge**. Mình có thể gợi ý món, gửi ảnh menu, xem phòng VIP, kiểm tra bàn trống hay chỉ đường. Bạn cần gì nè?",
  cards: [],
  greeting: true,
};

/* Suggested questions, grouped by topic: after each answer we offer ones from related topics. */
const POOL = [
  { q: "Đang có ưu đãi gì không?", en: "Any offers right now?", t: "offer" },
  { q: "Có món gì đặc biệt?", en: "What are your signature dishes?", t: "dish" },
  { q: "Cho mình xem ảnh menu", en: "Show me the menu", t: "menu" },
  { q: "Tối nay còn bàn cho 4 người không?", en: "A table for 4 tonight?", t: "book" },
  { q: "Xem phòng VIP", en: "Show me the VIP rooms", t: "vip" },
  { q: "Địa chỉ & giờ mở cửa", en: "Address & opening hours", t: "info" },
  { q: "Gợi ý món cho 2 người", en: "Dishes for two?", t: "dish" },
  { q: "Đồ uống có gì ngon?", en: "What drinks do you recommend?", t: "menu" },
  { q: "Tổ chức sinh nhật được không?", en: "Can I host a birthday?", t: "vip" },
  { q: "Cuối tuần có sự kiện gì?", en: "Any events this weekend?", t: "offer" },
  { q: "Làm sao để đặt bàn?", en: "How do I book a table?", t: "book" },
  { q: "Có món chay không?", en: "Any vegetarian dishes?", t: "dish" },
  { q: "Món nào hợp ăn tối hẹn hò?", en: "Good dishes for a date night?", t: "dish" },
  { q: "Có set menu cho nhóm đông không?", en: "Set menus for big groups?", t: "vip" },
  { q: "Có chỗ đậu xe không?", en: "Is there parking?", t: "info" },
  { q: "Có cocktail đặc trưng không?", en: "Signature cocktails?", t: "menu" },
  { q: "Ưu đãi Giáng Sinh có gì?", en: "What's on for Christmas?", t: "offer" },
  { q: "Đặt bàn cho tối thứ 7", en: "Book a table for Saturday night", t: "book" },
];
const NEXT_TOPICS = {
  dish: ["book", "menu", "offer"],
  menu: ["dish", "offer", "book"],
  offer: ["book", "dish", "info"],
  vip: ["book", "info", "offer"],
  book: ["info", "vip", "dish"],
  info: ["book", "menu", "offer"],
};
const VI_CHARS = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
/** The guest writes in English → offer English questions. */
const isEnglish = (text = "") => /[a-z]{3,}/i.test(text) && !VI_CHARS.test(text);
const topicOf = (question, cards = []) => {
  const known = POOL.find((p) => p.q === question || p.en === question);
  if (known) return known.t;
  if (cards.some((c) => c.type === "dish")) return "dish";
  if (cards.some((c) => c.type === "table")) return "vip";
  if (cards.some((c) => c.type === "post")) return "offer";
  if (cards.some((c) => c.type === "image")) return "menu";
  return "info";
};
/**
 * Up to 3 follow-up questions not asked yet: the ones the assistant proposed with its last answer
 * (they follow the conversation), topped up from related topics of the pool.
 */
const pickSuggestions = (messages) => {
  const norm = (q) => q.toLowerCase().replace(/[?!.\s]+/g, " ").trim();
  const asked = new Set(messages.filter((m) => m.role === "user").map((m) => norm(m.content)));
  const last = messages.at(-1);
  const proposed = last?.role === "assistant" && !last.error ? (last.suggestions || []).filter((q) => !asked.has(norm(q))) : [];
  if (proposed.length >= 2) return proposed.slice(0, 3);
  const fromPool = pickFromPool(messages, asked, norm).filter((q) => !proposed.some((p) => norm(p) === norm(q)));
  return [...proposed, ...fromPool].slice(0, 3);
};
const pickFromPool = (messages, asked, norm) => {
  const lastUser = [...messages].reverse().find((m) => m.role === "user");
  const english = lastUser ? isEnglish(lastUser.content) : getLang() === "en";
  const text = (p) => (english ? p.en : p.q);
  const fresh = POOL.filter((p) => !asked.has(norm(p.q)) && !asked.has(norm(p.en)));
  if (!lastUser) return fresh.slice(0, 4).map(text);
  const order = NEXT_TOPICS[topicOf(lastUser.content, messages.at(-1)?.cards)] || NEXT_TOPICS.info;
  const turn = messages.length; // rotates within a topic so the same questions do not keep coming back
  const picked = [];
  for (const t of order) {
    const options = fresh.filter((p) => p.t === t && !picked.includes(p));
    if (options.length) picked.push(options[turn % options.length]);
  }
  for (const p of fresh) if (picked.length < 3 && !picked.includes(p)) picked.push(p);
  return picked.slice(0, 3).map(text);
};

const loadGuestChat = () => {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) && saved.length ? saved : [GREETING];
  } catch {
    return [GREETING];
  }
};
const loadLeft = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(LEFT_KEY));
    return saved && saved.until > Date.now() ? saved.left : null;
  } catch {
    return null;
  }
};
const saveLeft = (left) => localStorage.setItem(LEFT_KEY, JSON.stringify({ left, until: Date.now() + 24 * 3600 * 1000 }));

/** Tiny formatter: **bold**, "- " bullets, line breaks, bare links. Text is escaped by React. */
const RichText = ({ text }) =>
  text.split("\n").map((line, i) => {
    const bullet = /^\s*[-•*]\s+/.test(line);
    const parts = line.replace(/^\s*[-•*]\s+/, "").split(/(\*\*[^*]+\*\*|https?:\/\/\S+)/g);
    const content = parts.map((part, j) => {
      if (/^\*\*[^*]+\*\*$/.test(part)) return <strong key={j}>{part.slice(2, -2)}</strong>;
      if (/^https?:\/\//.test(part))
        return (
          <a key={j} href={part} target="_blank" rel="noreferrer" className="underline underline-offset-2">
            link
          </a>
        );
      return part;
    });
    if (!line.trim()) return <div key={i} className="h-1.5" />;
    return bullet ? (
      <div key={i} className="flex gap-2 pl-1">
        <span className="schat-dot">•</span>
        <span>{content}</span>
      </div>
    ) : (
      <p key={i}>{content}</p>
    );
  });

const Cards = ({ cards, onZoom, onNavigate }) => {
  const images = cards.filter((c) => c.type === "image");
  const others = cards.filter((c) => c.type !== "image");
  return (
    <div className="mt-2 space-y-2">
      {images.length > 0 && (
        <div className={cn("grid gap-1.5", images.length === 1 ? "grid-cols-1" : "grid-cols-2")}>
          {images.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => onZoom(c)}
              className="schat-img soft-inset group"
            >
              <img src={c.image} alt={c.title} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
            </button>
          ))}
        </div>
      )}
      {others.map((c) => {
        if (c.type === "post") {
          return (
            <Link
              key={c.key}
              to={c.url}
              onClick={onNavigate}
              className="schat-card soft-raised-sm soft-btn group"
            >
              {c.image ? (
                <img src={c.image} alt="" loading="lazy" className="h-14 w-16 shrink-0 rounded-lg object-cover" />
              ) : (
                <div className="flex h-14 w-16 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xl">
                  {c.badge === "Ưu đãi" ? "🏷️" : c.badge === "Sự kiện" ? "🎉" : "📝"}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-primary">{tr(c.badge)}</span>
                <p className="line-clamp-2 font-serif text-[14px] font-semibold leading-snug">{c.title}</p>
                {c.subtitle && <p className="truncate text-[11px] text-muted-foreground">{c.subtitle}</p>}
                {c.text && <p className="mt-0.5 line-clamp-1 text-xs font-medium text-foreground/80">{c.text}</p>}
              </div>
              <ArrowUpRight className="h-4 w-4 shrink-0 self-center text-muted-foreground transition group-hover:text-primary" />
            </Link>
          );
        }
        if (c.type === "dish" || c.type === "table") {
          return (
            <div key={c.key} className="schat-card soft-raised-sm">
              {c.image ? (
                <button type="button" onClick={() => onZoom(c)} className="shrink-0">
                  <img
                    src={c.image}
                    alt={c.title}
                    loading="lazy"
                    className={cn("h-14 w-14 object-cover", c.type === "dish" ? "rounded-full" : "rounded-lg")}
                  />
                </button>
              ) : (
                <div className="h-14 w-14 shrink-0 rounded-lg bg-secondary" />
              )}
              <div className="min-w-0 flex-1 text-left">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="truncate font-serif text-[15px] font-semibold">{c.title}</p>
                  {c.price && <span className="shrink-0 text-xs font-semibold text-primary">{c.price}</span>}
                </div>
                {c.subtitle && <p className="truncate text-[11px] uppercase tracking-wider text-muted-foreground">{c.subtitle}</p>}
                {c.text && <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{c.text}</p>}
                {c.type === "table" && (
                  <Link
                    to="/booking"
                    onClick={onNavigate}
                    className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    {tr("Đặt bàn này")} <ArrowUpRight className="h-3 w-3" />
                  </Link>
                )}
              </div>
            </div>
          );
        }
        if (c.type === "action") {
          return (
            <Link
              key={c.key}
              to={c.url}
              onClick={onNavigate}
              className="schat-action soft-primary soft-btn"
            >
              <span className="flex items-center gap-2 text-sm font-semibold">
                <CalendarCheck className="h-4 w-4" /> {c.title}
              </span>
              {c.text && <span className="text-[11px] opacity-90">{c.text}</span>}
            </Link>
          );
        }
        // link
        const isMap = c.key === "link:map";
        return (
          <a
            key={c.key}
            href={c.url}
            target="_blank"
            rel="noreferrer"
            className="schat-link soft-raised-sm soft-btn"
          >
            <span className="flex items-center gap-2">
              {isMap ? <MapPin className="h-4 w-4 text-primary" /> : <ExternalLink className="h-4 w-4 text-primary" />}
              {c.title}
            </span>
            <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
          </a>
        );
      })}
    </div>
  );
};

export const ChatWidget = () => {
  const lang = useLang();
  const { pathname } = useLocation();
  const { user, openAuth } = useAuth();
  const userId = user?.id || user?._id || null;
  const [status, setStatus] = useState(null); // { enabled, freeQuestions }
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(loadGuestChat);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [guestLeft, setGuestLeft] = useState(loadLeft);
  const [zoom, setZoom] = useState(null);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const panelRef = useRef(null);
  const loadedFor = useRef(undefined); // whose history is on screen

  // Only show the bubble when the server has AI configured.
  useEffect(() => {
    api("/chat/status")
      .then((d) => {
        setStatus({ enabled: Boolean(d.enabled), freeQuestions: d.freeQuestions ?? 4 });
        if (typeof d.guestLeft === "number") {
          setGuestLeft(d.guestLeft); // the server's count for this visitor wins
          saveLeft(d.guestLeft);
        }
      })
      .catch(() => setStatus({ enabled: false }));
  }, [userId]); // again after signing in / out

  // Visitors: keep the conversation for this tab.
  useEffect(() => {
    if (!userId) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-30)));
  }, [messages, userId]);

  // Signed in → show the saved history (and keep what they asked before signing in).
  // Signed out → start fresh, never show the previous account's chat.
  useEffect(() => {
    if (loadedFor.current === userId) return;
    const first = loadedFor.current === undefined;
    loadedFor.current = userId;
    if (!userId) {
      if (!first) {
        sessionStorage.removeItem(STORAGE_KEY);
        setMessages([GREETING]);
      }
      return;
    }
    let live = true;
    const guestChat = loadGuestChat().filter((m) => !m.greeting && !m.error);
    (async () => {
      setLoadingHistory(true);
      try {
        let { messages: saved } = await api("/chat/history");
        if (!saved.length && guestChat.length) {
          await api("/chat/history/import", {
            method: "POST",
            body: { messages: guestChat.slice(-9).map(({ role, content }) => ({ role, content: content.slice(0, 1500) })) },
          }).catch(() => {});
          saved = guestChat;
        }
        sessionStorage.removeItem(STORAGE_KEY);
        if (live) setMessages([GREETING, ...saved]);
      } catch {
        if (live) setMessages([GREETING]);
      } finally {
        if (live) setLoadingHistory(false);
      }
    })();
    return () => {
      live = false;
    };
  }, [userId]);

  useEffect(() => {
    if (!open) return;
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy, open]);

  useEffect(() => {
    // Desktop only: on phones the keyboard would cover half the chat as soon as it opens.
    if (open && window.matchMedia("(min-width: 640px)").matches) setTimeout(() => inputRef.current?.focus(), 250);
  }, [open]);

  useEffect(() => {
    if (!open && !zoom) return undefined;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (zoom) setZoom(null);
      else setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, zoom]);

  // Phones: follow the visible part of the screen, so the on-screen keyboard never covers the
  // input or the latest messages; the page behind does not scroll while the chat is open.
  useEffect(() => {
    if (!open || !window.matchMedia("(max-width: 639px)").matches) return undefined;
    const vv = window.visualViewport;
    const panel = panelRef.current;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const fit = () => {
      if (!vv || !panel) return;
      const keyboard = window.innerHeight - vv.height > 120;
      panel.style.setProperty("--vv-h", `${vv.height}px`);
      panel.style.setProperty("--vv-top", `${vv.offsetTop}px`);
      panel.classList.toggle("is-kb", keyboard);
      if (keyboard) listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
    };
    fit();
    vv?.addEventListener("resize", fit);
    vv?.addEventListener("scroll", fit);
    return () => {
      document.body.style.overflow = previous;
      vv?.removeEventListener("resize", fit);
      vv?.removeEventListener("scroll", fit);
    };
  }, [open]);

  // `lang` decides the language of the first suggestions
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const suggestions = useMemo(() => pickSuggestions(messages), [messages, lang]);
  const outOfFree = !userId && guestLeft === 0;

  const send = useCallback(
    async (text) => {
      const content = text.trim();
      if (!content || busy || outOfFree) return;
      const next = [...messages, { role: "user", content }];
      setMessages(next);
      setInput("");
      setBusy(true);
      try {
        // Members: the server reads their saved history; visitors send the recent conversation.
        const history = userId
          ? [{ role: "user", content: content.slice(0, 1500) }]
          : next
              .filter((m) => !m.greeting && !m.error)
              .slice(-12)
              .map(({ role, content: c }) => ({ role, content: c.slice(0, 1500) }));
        const data = await api("/chat", { method: "POST", body: { messages: history } });
        setMessages((list) => [...list, { role: "assistant", content: data.reply, cards: data.cards || [], suggestions: data.suggestions || [] }]);
        if (!userId && typeof data.guestLeft === "number") {
          setGuestLeft(data.guestLeft);
          saveLeft(data.guestLeft);
        }
      } catch (error) {
        const needLogin = error.details?.some?.((d) => d.code === "CHAT_LOGIN_REQUIRED");
        if (needLogin) {
          setGuestLeft(0);
          saveLeft(0);
          setMessages((list) => list.slice(0, -1)); // the question was not answered; ask it again after signing in
          setInput(content);
        } else {
          setMessages((list) => [...list, { role: "assistant", content: error.message || tr("Có lỗi xảy ra, bạn thử lại nhé."), cards: [], error: true }]);
        }
      } finally {
        setBusy(false);
      }
    },
    [busy, messages, outOfFree, userId]
  );

  if (!status?.enabled || pathname.startsWith("/admin")) return null;

  const reset = async () => {
    if (busy) return;
    if (userId) {
      if (!window.confirm(tr("Xoá toàn bộ lịch sử trò chuyện?"))) return;
      await api("/chat/history", { method: "DELETE" }).catch(() => {});
    }
    sessionStorage.removeItem(STORAGE_KEY);
    setMessages([GREETING]);
  };

  const free = status.freeQuestions ?? 4;
  const left = guestLeft ?? free;

  return (
    <>
      {/* Bubble – sits above the theme toggle */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? tr("Đóng trợ lý") : tr("Mở trợ lý Maxim Concierge")}
        data-floating
        className={cn("schat-bubble", open && "is-open")}
      >
        {open ? <X className="h-6 w-6" /> : <RobotLogo className="schat-bubble-robot" />}
        {!open && <span className="schat-bubble-dot" />}
      </button>

      {/* Panel */}
      {open && (
        <section ref={panelRef} role="dialog" aria-label="Maxim Concierge" className="admin-soft schat soft-raised">
          <header className="schat-head">
            <span className="schat-logo soft-raised-sm">
              <RobotLogo className="h-9 w-9" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="schat-title">Maxim Concierge</p>
              <p className="schat-sub">
                <span className="schat-online" />
                {userId ? tr("Lịch sử được lưu vào tài khoản") : tr("Khách · còn {left}/{free} câu miễn phí", { left, free })}
              </p>
            </div>
            <button type="button" onClick={reset} title={userId ? tr("Xoá lịch sử") : tr("Cuộc trò chuyện mới")} aria-label={userId ? tr("Xoá lịch sử") : tr("Cuộc trò chuyện mới")} className="schat-icon soft-raised-sm soft-btn">
              <RotateCcw className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => setOpen(false)} title={tr("Đóng")} aria-label={tr("Đóng")} className="schat-icon soft-raised-sm soft-btn">
              <X className="h-4 w-4" />
            </button>
          </header>

          <div ref={listRef} className="schat-list soft-inset">
            {loadingHistory && (
              <div className="schat-wait">
                <Loader2 className="h-4 w-4 animate-spin" /> {tr("Đang tải lịch sử…")}
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={cn("schat-row", m.role === "user" ? "is-user" : "is-bot")}>
                <div className="schat-col">
                  <div className={cn("schat-msg", m.role === "user" ? "soft-primary" : m.error ? "is-error" : "soft-raised-sm")}>
                    <RichText text={m.greeting ? tr(GREETING.content) : m.content} />
                  </div>
                  {m.cards?.length > 0 && <Cards cards={m.cards} onZoom={setZoom} onNavigate={() => setOpen(false)} />}
                </div>
              </div>
            ))}
            {busy && (
              <div className="schat-wait">
                <span className="schat-typing" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                {tr("Đang tìm trong dữ liệu nhà hàng…")}
              </div>
            )}
          </div>

          {outOfFree ? (
            <div className="schat-gate soft-inset">
              <p>
                <strong>{tr("Bạn đã dùng hết")} {free} {tr("câu hỏi miễn phí.")}</strong> {tr("Đăng nhập để hỏi tiếp, lịch sử trò chuyện sẽ được lưu lại cho bạn.")}
              </p>
              <div className="schat-gate-actions">
                <button type="button" onClick={() => openAuth("login")} className="schat-gate-btn soft-primary soft-btn">
                  <LogIn className="h-4 w-4" /> {tr("Đăng nhập")}
                </button>
                <button type="button" onClick={() => openAuth("register")} className="schat-gate-btn soft-raised-sm soft-btn">
                  <UserPlus className="h-4 w-4" /> {tr("Tạo tài khoản")}
                </button>
              </div>
            </div>
          ) : (
            <>
              {!busy && !loadingHistory && suggestions.length > 0 && (
                <div className="schat-chips" aria-label={tr("Câu hỏi gợi ý")}>
                  {suggestions.map((s) => (
                    <button key={s} type="button" disabled={busy} onClick={() => send(s)} className="schat-chip soft-raised-sm soft-btn">
                      {s}
                    </button>
                  ))}
                </div>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  send(input);
                }}
                className="schat-form"
              >
                <textarea
                  ref={inputRef}
                  rows={1}
                  value={input}
                  maxLength={1000}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      send(input);
                    }
                  }}
                  placeholder={tr("Hỏi về món ăn, bàn trống, giờ mở cửa…")}
                  className="schat-input soft-inset"
                />
                <button type="submit" disabled={busy || !input.trim()} aria-label={tr("Gửi")} className="schat-send soft-primary soft-btn">
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </button>
              </form>
            </>
          )}
        </section>
      )}

      {/* Photo zoom */}
      {zoom && (
        <div className="admin-soft smo-view" onClick={() => setZoom(null)} role="dialog" aria-modal="true" aria-label={zoom.title || tr("Ảnh")}>
          <div className="smo-stage">
            <img src={zoom.image} alt={zoom.title} className="svip-zoom-img" onClick={(e) => e.stopPropagation()} />
          </div>
          <div className="smo-bar soft-raised" onClick={(e) => e.stopPropagation()}>
            {zoom.title && <span className="svip-zoom-note">{zoom.title}</span>}
            <button type="button" autoFocus onClick={() => setZoom(null)} aria-label={tr("Đóng ảnh")} className="smo-btn soft-raised-sm soft-btn">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};

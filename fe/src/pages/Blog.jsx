import { pick, tr } from "@/lib/i18n";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowUpRight, BookOpen, CalendarDays, CornerDownLeft, Loader2, Play, Search, Tag } from "lucide-react";
import "@/css/admin-soft.css";
import { api } from "@/lib/api";
import { POST_CATEGORIES, TIMING, categoryLabel, cardImage, formatPeriod, formatPostDate } from "@/lib/blog";
import { cn } from "@/lib/utils";
import { PublicLayout } from "@/component/PublicLayout";
import { absoluteUrl, breadcrumbLd, useSeo } from "@/lib/seo";

/** Small coloured status + dates for promotions / events. */
const Timing = ({ timing, start, end }) =>
  timing ? (
    <span className={cn("sbl-timing", TIMING[timing].className)}>
      <CalendarDays className="h-3 w-3" /> {tr(TIMING[timing].en)} · {formatPeriod(start, end)}
    </span>
  ) : null;

/**
 * Post card (Soft UI). On phones the journal list turns into compact rows (thumbnail + text)
 * so the page doesn't become an endless scroll; promotions stay as swipeable cards.
 */
const PostCard = ({ to, cover, category, title, excerpt, date, hasVideo, timing, start, end, offer, row }) => (
  <Link to={to} className={cn("sbl-card soft-raised soft-btn", row && "is-row")}>
    <div className="sbl-media">
      {/* Whole cover, fitted inside the frame (posters keep their text readable) */}
      {cover && <img src={cardImage(cover, 800)} alt="" loading="lazy" />}
      {hasVideo && (
        <span className="sbl-video">
          <Play className="h-3 w-3 fill-current" /> Video
        </span>
      )}
    </div>
    <div className="sbl-body">
      <div className="sbl-tags">
        <span className="sbl-cat">{categoryLabel(category)}</span>
        <Timing timing={timing} start={start} end={end} />
      </div>
      <h3 className="sbl-title">{title}</h3>
      {offer && (
        <p className="sbl-offer soft-inset">
          <Tag className="h-3.5 w-3.5 shrink-0" /> {offer}
        </p>
      )}
      {excerpt && <p className="sbl-excerpt">{excerpt}</p>}
      <div className="sbl-foot">
        <span>{date}</span>
        <span className="sbl-more">
          {tr("Read")} <ArrowUpRight className="h-3.5 w-3.5" />
        </span>
      </div>
    </div>
  </Link>
);

/* ---------- Search suggestions ---------- */

// Accent-free, lower-case copy with the same length, so a match index maps straight back onto the title.
const fold = (text) =>
  [...text.normalize("NFC")]
    .map((ch) => ch.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().charAt(0) || ch)
    .join("");

/** Title with the typed part in gold ("uu" lights up "Ưu"). */
const Highlight = ({ text, query }) => {
  const source = text.normalize("NFC");
  const q = fold(query.trim());
  const at = q ? fold(source).indexOf(q) : -1;
  if (at < 0) return source;
  const chars = [...source];
  return (
    <>
      {chars.slice(0, at).join("")}
      <mark className="sbl-hit">{chars.slice(at, at + q.length).join("")}</mark>
      {chars.slice(at + q.length).join("")}
    </>
  );
};

const SearchBox = ({ inputRef, query, setQuery }) => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(-1);
  const term = query.trim();

  // Live suggestions from the database (debounced).
  useEffect(() => {
    if (!term) return undefined; // panel is hidden without a term
    let cancelled = false;
    const t = setTimeout(() => {
      setLoading(true);
      api(`/posts?q=${encodeURIComponent(term)}&limit=8`)
        .then((d) => {
          if (cancelled) return;
          const q = fold(term);
          // Title matches first, then posts that only match in the summary / tags.
          const ranked = [...d.posts].sort((a, b) => (fold(pick(b, "title")).includes(q) ? 1 : 0) - (fold(pick(a, "title")).includes(q) ? 1 : 0));
          setItems(ranked.slice(0, 6));
          setActive(-1);
        })
        .catch(() => !cancelled && setItems([]))
        .finally(() => !cancelled && setLoading(false));
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [term]);

  const go = (post) => {
    setOpen(false);
    navigate(`/blog/${post.slug}`);
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(items.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(-1, i - 1));
    } else if (e.key === "Enter") {
      const chosen = items[active >= 0 ? active : 0]; // plain Enter opens the best match
      if (chosen) {
        e.preventDefault();
        go(chosen);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
      e.currentTarget.blur();
    }
  };

  const showPanel = open && term;

  return (
    <div className="sbl-searchwrap" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <label className={cn("sbl-find", query && "has-value")} title={tr("Search (Ctrl K)")}>
        <Search className="h-[17px] w-[17px] shrink-0" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={tr("Search")}
          aria-label={tr("Search articles")}
          role="combobox"
          aria-expanded={Boolean(showPanel)}
          aria-controls="sbl-suggest"
          aria-autocomplete="list"
          autoComplete="off"
        />
        {loading ? <Loader2 className="sbl-find-spin h-4 w-4 animate-spin" /> : <kbd>Ctrl K</kbd>}
      </label>

      {showPanel && (
        <div id="sbl-suggest" className="sbl-suggest" role="listbox">
          {items.length ? (
            <>
              <p className="sbl-suggest-head">{tr("Suggestions")}</p>
              {items.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  role="option"
                  aria-selected={i === active}
                  className={cn("sbl-option", i === active && "is-active")}
                  onMouseEnter={() => setActive(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => go(p)}
                >
                  <span className="sbl-option-thumb">{p.cover?.url && <img src={cardImage(p.cover.url, 160)} alt="" />}</span>
                  <span className="sbl-option-copy">
                    <b>
                      <Highlight text={pick(p, "title")} query={term} />
                    </b>
                    <small>
                      {categoryLabel(p.category)}
                      {p.timing ? ` · ${tr(TIMING[p.timing].en)}` : ""}
                    </small>
                  </span>
                  {i === active && <CornerDownLeft className="sbl-option-enter h-3.5 w-3.5" />}
                </button>
              ))}
            </>
          ) : (
            !loading && <p className="sbl-suggest-empty">{tr("No articles match “")}{term}”</p>
          )}
        </div>
      )}
    </div>
  );
};

export default function Blog() {
  const [params] = useSearchParams(); // ?category=… / ?q=… from post pages (tags, "Xem tất cả")
  const initialCategory = POST_CATEGORIES.includes(params.get("category")) ? params.get("category") : "";
  const [category, setCategory] = useState(initialCategory);
  // Typing only shows suggestions; the list below changes only for ?q=… links (post tags) or a category.
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState((params.get("q") || "").trim());
  const [state, setState] = useState({ posts: [], page: 0, pages: 1, loading: true });
  const [current, setCurrent] = useState([]); // promotions & events running now or coming up

  useEffect(() => {
    api("/posts?timing=current&limit=6")
      .then((d) => setCurrent(d.posts))
      .catch(() => {});
  }, []);

  useSeo({
    bilingual: true,
    title: category ? `${categoryLabel(category)} – Maxim Journal` : tr("Maxim Journal – News, Events & Offers"),
    description: tr("Stories from Maxim Saigon: seasonal menus, live music nights, private events and current offers at our Asian-European restaurant on Đồng Khởi, District 1."),
    path: "/blog",
    type: "website",
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        { "@type": "Blog", name: "Maxim Journal", url: absoluteUrl("/blog"), publisher: { "@type": "Restaurant", name: "Maxim Saigon", url: absoluteUrl("/") } },
        breadcrumbLd([{ name: tr("Home"), path: "/" }, { name: "Maxim Journal", path: "/blog" }]),
      ],
    },
  });

  const load = (page, reset) => {
    setState((s) => ({ ...s, loading: true }));
    const params = new URLSearchParams({ page, limit: 9 });
    if (category) params.set("category", category);
    if (search) params.set("q", search);
    api(`/posts?${params}`)
      .then((d) => setState((s) => ({ posts: reset ? d.posts : [...s.posts, ...d.posts], page: d.page, pages: d.pages, loading: false })))
      .catch(() => setState((s) => ({ ...s, loading: false })));
  };

  useEffect(() => {
    load(1, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, search]);

  const filtering = Boolean(category || search);
  const searchRef = useRef(null);

  // Ctrl/⌘ + K jumps to the search box, like the admin.
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <PublicLayout>
      <div className="admin-soft sbk sbl">
        <header className="sbk-head sbl-head soft-raised">
          <div className="sbk-hello">
            <span className="sbk-avatar"><BookOpen size={24} /></span>
            <span>
              <small>Maxim Journal</small>
              <h1>{tr("Stories from Maxim")}</h1>
            </span>
          </div>
          <SearchBox inputRef={searchRef} query={query} setQuery={setQuery} />
          <p className="sbk-sub">{tr("News, events, new dishes and behind-the-scenes from the restaurant – videos included.")}</p>
        </header>

        <div className="sbl-cats" role="tablist">
          {["", ...POST_CATEGORIES].map((c) => (
            <button
              key={c || "all"}
              type="button"
              role="tab"
              aria-selected={category === c}
              onClick={() => {
                setCategory(c);
                setSearch("");
              }}
              className={cn("sbl-chip soft-btn", category === c ? "soft-primary" : "soft-raised-sm")}
            >
              {c ? categoryLabel(c) : tr("All")}
            </button>
          ))}
        </div>

        {!filtering && current.length > 0 && (
          <section className="sbl-section">
            <div className="sbl-section-head">
              <h2>{tr("Promotions & Events")}</h2>
              <button type="button" onClick={() => { setCategory("Ưu đãi"); setSearch(""); }} className="sbl-link">
                {tr("All promotions")}
              </button>
            </div>
            <div className="sbl-rail">
              {current.map((p) => (
                <PostCard
                  key={p.id}
                  to={`/blog/${p.slug}`}
                  cover={p.cover?.url}
                  category={p.category}
                  title={pick(p, "title")}
                  excerpt={p.offer ? "" : pick(p, "excerpt")}
                  hasVideo={p.hasVideo}
                  timing={p.timing}
                  start={p.startDate}
                  end={p.endDate}
                  offer={pick(p, "offer")}
                />
              ))}
            </div>
          </section>
        )}

        <section className="sbl-section">
          {!filtering && current.length > 0 && (
            <div className="sbl-section-head">
              <h2>{tr("Latest stories")}</h2>
            </div>
          )}
          <div className="sbl-grid">
            {state.posts.map((p) => (
              <PostCard
                key={p.id}
                row
                to={`/blog/${p.slug}`}
                cover={p.cover?.url}
                category={p.category}
                title={pick(p, "title")}
                excerpt={pick(p, "excerpt")}
                date={formatPostDate(p.publishedAt)}
                hasVideo={p.hasVideo}
                timing={p.timing}
                start={p.startDate}
                end={p.endDate}
                offer={pick(p, "offer")}
              />
            ))}
          </div>
        </section>

        {state.loading && (
          <div className="flex justify-center py-8 soft-accent">
            <Loader2 className="h-7 w-7 animate-spin" />
          </div>
        )}
        {!state.loading && state.posts.length === 0 && (
          <div className="sbk-empty soft-raised mt-2">
            <p className="sbk-empty-title">{filtering ? tr("No matching articles") : tr("No articles yet")}</p>
          </div>
        )}
        {!state.loading && state.page < state.pages && (
          <div className="mt-5 flex justify-center">
            <button type="button" onClick={() => load(state.page + 1)} className="sbk-btn soft-raised-sm soft-btn !h-11 !px-6">
              {tr("Load more")}
            </button>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}

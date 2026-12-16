import { pick, tr } from "@/lib/i18n";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronLeft, ChevronRight, Tag } from "lucide-react";
import { api } from "@/lib/api";
import { cardImage, categoryLabel, formatPeriod } from "@/lib/blog";
import { useText } from "./hooks/useSiteData";
import { Rich } from "./Rich";

/** Label of the slide chip. */
const chipLabel = (p) => (p.type === "event" ? tr("Event") : p.type === "promotion" ? tr("Promotion") : categoryLabel(p.category));

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Running / upcoming promotions and events, then the latest journal posts (each shown with its cover, fitted whole inside the frame),
 * as an auto-advancing slide above the menu. Renders nothing when there are none.
 */
export const PromoSlider = () => {
  const [posts, setPosts] = useState([]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef(null);
  const text = useText();

  useEffect(() => {
    let cancelled = false;
    // Promotions / events running now or coming up first, then the latest journal posts.
    // One slide per post, using its cover image.
    Promise.all([api("/posts?timing=current&limit=8").catch(() => ({})), api("/posts?limit=12").catch(() => ({}))]).then(([current, latest]) => {
      if (cancelled) return;
      const seen = new Set();
      const list = [...(current.posts || []), ...(latest.posts || [])].filter((p) => p.cover?.url && !seen.has(p.slug) && seen.add(p.slug));
      setPosts(list.slice(0, 10));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (posts.length < 2 || paused || reduced()) return undefined;
    const id = setInterval(() => setIndex((i) => (i + 1) % posts.length), 5500);
    return () => clearInterval(id);
  }, [posts.length, paused, index]);

  if (!posts.length) return null;
  const go = (step) => setIndex((i) => (i + step + posts.length) % posts.length);

  return (
    <section className="promo-block reveal" aria-labelledby="promo-heading">
      <header className="promo-head">
        <span className="lux-eyebrow">{text("home.promo.eyebrow")}</span>
        <h2 id="promo-heading" className="font-serif">
          <Rich text={text("home.promo.title")} />
        </h2>
      </header>
    <div
      aria-roledescription="carousel"
      aria-label={tr("Promotions and events at Maxim Saigon")}
      className="promo-slider group"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current == null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
      }}
    >
      <div className="promo-stage">
        {posts.map((p, i) => {
          const active = i === index;
          return (
            <Link
              key={p.slug}
              to={`/blog/${p.slug}`}
              aria-hidden={!active}
              tabIndex={active ? 0 : -1}
              className={`promo-slide ${active ? "is-active" : ""}`}
            >
              {/* The cover is often a poster with its own text, so it is shown whole, never under our text. */}
              <span className="promo-media">
                <img src={cardImage(p.cover.url, 1200)} alt={pick(p, "title")} loading={i ? "lazy" : "eager"} className="promo-media-img" />
              </span>
              <span className="promo-info">
                <span className="promo-chips">
                  <span className="promo-chip">{chipLabel(p)}</span>
                  {p.startDate && <span className="promo-date">{formatPeriod(p.startDate, p.endDate)}</span>}
                </span>
                <span className="promo-title font-serif">{pick(p, "title")}</span>
                {p.offer ? (
                  <span className="promo-text">
                    <Tag className="h-4 w-4 shrink-0 text-primary" /> {pick(p, "offer")}
                  </span>
                ) : (
                  p.excerpt && <span className="promo-text">{pick(p, "excerpt")}</span>
                )}
                <span className="promo-more">
                  {tr("View details")} <ArrowRight className="h-4 w-4" />
                </span>
              </span>
            </Link>
          );
        })}
      </div>

      {posts.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label={tr("Previous offer")}
            className="promo-nav is-prev"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label={tr("Next offer")}
            className="promo-nav is-next"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <div className="promo-dots">
            {posts.map((p, i) => (
              <button
                key={p.slug}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`${i + 1}: ${pick(p, "title")}`}
                aria-current={i === index}
                className={i === index ? "is-active" : ""}
              />
            ))}
          </div>
        </>
      )}
    </div>
    </section>
  );
};

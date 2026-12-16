import { pick, tr } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarCheck,
  CalendarDays,
  Check,
  ChevronRight,
  Clock,
  Eye,
  Facebook,
  Link2,
  Loader2,
  PlayCircle,
  Share2,
  Tag,
} from "lucide-react";
import { api } from "@/lib/api";
import { TIMING, cardImage, categoryLabel, formatPeriod, formatPostDate, readingMinutes } from "@/lib/blog";
import { cn } from "@/lib/utils";
import { PublicLayout } from "@/component/PublicLayout";
import "@/css/blog-content.css";
import { postSeo } from "@/lib/postSeo";
import { useSeo } from "@/lib/seo";

const TimingBadge = ({ post, className }) =>
  post.timing ? (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold", TIMING[post.timing].className, className)}>
      <CalendarDays className="h-3 w-3" /> {tr(TIMING[post.timing].en)}
      {post.startDate && <> · {formatPeriod(post.startDate, post.endDate)}</>}
    </span>
  ) : null;

/** Thin gold bar at the top of the viewport showing how far the reader is. */
const ReadingProgress = () => {
  const [pct, setPct] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const el = document.getElementById("post-body");
      if (!el) return;
      const { top, height } = el.getBoundingClientRect();
      const total = height - window.innerHeight * 0.6;
      setPct(Math.min(100, Math.max(0, (-top / Math.max(total, 1)) * 100)));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <div className="fixed inset-x-0 top-0 z-[60] h-[3px] bg-transparent">
      <div className="h-full bg-gradient-to-r from-gold-300 via-primary to-gold-200 transition-[width] duration-150" style={{ width: `${pct}%` }} />
    </div>
  );
};

/** Large card – posts from the same category. */
const RelatedCard = ({ p, large }) => (
  <Link
    to={`/blog/${p.slug}`}
    className={cn(
      "group flex flex-col overflow-hidden rounded-[24px] border border-primary/15 bg-card/90 text-left shadow-[0_30px_60px_-40px_rgba(20,14,6,0.6)] backdrop-blur-md transition duration-500 hover:-translate-y-1 hover:border-primary/40",
      large && "md:col-span-2 md:row-span-2"
    )}
  >
    {/* Whole cover, fitted inside the frame */}
    <div className={cn("flex items-center justify-center overflow-hidden bg-onyx/95 p-2", large ? "aspect-[16/10]" : "aspect-[16/9]")}>
      {p.cover?.url && (
        <img
          src={cardImage(p.cover.url, large ? 1400 : 700)}
          alt=""
          loading="lazy"
          className="max-h-full max-w-full rounded-xl object-contain transition duration-700 group-hover:scale-[1.03]"
        />
      )}
    </div>
    <div className={cn("flex flex-1 flex-col", large ? "p-6 md:p-8" : "p-5")}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-[0.3em] text-primary">{categoryLabel(p.category)}</span>
        <TimingBadge post={p} />
      </div>
      <h3 className={cn("mt-2 line-clamp-2 font-serif font-medium leading-tight text-foreground", large ? "text-2xl md:text-3xl" : "text-xl")}>{pick(p, "title")}</h3>
      {p.offer ? (
        <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-foreground/80">
          <Tag className="h-3.5 w-3.5 shrink-0 text-primary" /> {pick(p, "offer")}
        </p>
      ) : (
        large && p.excerpt && <p className="mt-3 line-clamp-2 max-w-xl text-muted-foreground">{pick(p, "excerpt")}</p>
      )}
      <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-[11px] font-semibold uppercase tracking-[0.22em] text-primary transition-all group-hover:gap-2.5">
        {tr("Read more")} <ArrowUpRight className="h-3.5 w-3.5" />
      </span>
    </div>
  </Link>
);

/** Compact row – posts from other categories, shown further down. */
const MoreCard = ({ p }) => (
  <Link
    to={`/blog/${p.slug}`}
    className="group flex gap-4 rounded-2xl border border-primary/10 bg-card/80 p-3 text-left backdrop-blur transition hover:border-primary/35 hover:bg-card"
  >
    <div className="h-20 w-28 shrink-0 overflow-hidden rounded-xl bg-secondary">
      {p.cover?.url && <img src={cardImage(p.cover.url, 300)} alt="" loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-110" />}
    </div>
    <div className="min-w-0 py-0.5">
      <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-primary">{categoryLabel(p.category)}</p>
      <h4 className="mt-1 line-clamp-2 font-serif text-lg leading-snug text-foreground">{pick(p, "title")}</h4>
      <p className="mt-1 text-xs text-muted-foreground">{p.publishedAt ? formatPostDate(p.publishedAt) : tr("Featured story")}</p>
    </div>
  </Link>
);

/** Compact list in the sticky sidebar. */
const SideList = ({ title, items }) =>
  items.length ? (
    <div className="rounded-2xl border border-primary/10 bg-card/85 p-5 text-left backdrop-blur-md">
      <p className="lux-eyebrow">{title}</p>
      <ul className="mt-4 space-y-4">
        {items.map((r) => (
          <li key={r.id}>
            <Link to={`/blog/${r.slug}`} className="group flex gap-3">
              <div className="h-14 w-16 shrink-0 overflow-hidden rounded-lg bg-secondary">
                {r.cover?.url && <img src={cardImage(r.cover.url, 200)} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-110" />}
              </div>
              <div className="min-w-0">
                <p className="line-clamp-2 text-sm font-medium leading-snug text-foreground group-hover:text-primary">{pick(r, "title")}</p>
                {r.timing ? (
                  <p className={cn("mt-1 inline-block rounded-full px-2 py-px text-[10px] font-semibold", TIMING[r.timing].className)}>{tr(TIMING[r.timing].en)}</p>
                ) : (
                  <p className="mt-1 text-[11px] text-muted-foreground">{r.publishedAt ? formatPostDate(r.publishedAt) : categoryLabel(r.category)}</p>
                )}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  ) : null;

const ShareButtons = ({ title, vertical }) => {
  const [copied, setCopied] = useState(false);
  const url = typeof window !== "undefined" ? window.location.href : "";
  const copy = async () => {
    await navigator.clipboard?.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  const native = () => navigator.share?.({ title, url }).catch(() => {});
  const btn =
    "flex h-10 w-10 items-center justify-center rounded-full border border-primary/25 bg-card/85 text-foreground backdrop-blur transition hover:border-primary hover:text-primary";
  return (
    <div className={cn("flex gap-2", vertical && "flex-col")}>
      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}
        target="_blank"
        rel="noreferrer"
        aria-label={tr("Share on Facebook")}
        className={btn}
      >
        <Facebook className="h-4 w-4" />
      </a>
      <button type="button" onClick={copy} aria-label={tr("Copy link")} title={copied ? tr("Copied") : tr("Copy link")} className={btn}>
        {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Link2 className="h-4 w-4" />}
      </button>
      {typeof navigator !== "undefined" && navigator.share && (
        <button type="button" onClick={native} aria-label={tr("Share")} className={btn}>
          <Share2 className="h-4 w-4" />
        </button>
      )}
    </div>
  );
};

const Article = ({ slug }) => {
  const [data, setData] = useState({ loading: true });

  useEffect(() => {
    window.scrollTo(0, 0);
    api(`/posts/slug/${encodeURIComponent(slug)}`)
      .then((d) => setData({ ...d, loading: false }))
      .catch((e) => setData({ loading: false, error: e.message }));
  }, [slug]);

  const { post, related = [], more = [] } = data;
  const others = more;
  const dated = post?.type !== "article" && post?.startDate;
  const sameList = related.length ? { title: tr("Related"), items: related.slice(0, 3) } : null;
  const otherList = { title: tr("More stories"), items: others.slice(0, sameList ? 3 : 5) };

  useSeo(post ? postSeo(post) : data.loading ? null : { title: tr("Article not found"), noindex: true });

  if (data.loading) {
    return (
      <div className="flex justify-center py-32 text-primary">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="mx-auto max-w-xl rounded-[28px] border border-primary/10 bg-card/85 px-6 py-16 text-center backdrop-blur-md">
        <p className="lux-eyebrow">404</p>
        <h1 className="mt-3 font-serif text-4xl">{tr("Article not found")}</h1>
        <p className="mt-3 text-muted-foreground">{tr("It may have been removed or moved to a new address.")}</p>
        <Link to="/blog" className="btn-lux mt-8 inline-flex">
          {tr("Back to Maxim Journal")}
        </Link>
      </div>
    );
  }

  const minutes = readingMinutes(pick(post, "content"));
  const initial = (post.author?.name || "M").trim().charAt(0).toUpperCase();

  return (
    <>
      <ReadingProgress />
      <article className="mx-auto max-w-7xl">
        {/* Breadcrumb */}
        <nav aria-label={tr("breadcrumb")} className="mb-6 flex flex-wrap items-center gap-1.5 text-xs uppercase tracking-[0.18em] text-muted-foreground">
          <Link to="/" className="hover:text-foreground">
            {tr("Home")}
          </Link>
          <ChevronRight className="h-3 w-3" />
          <Link to="/blog" className="hover:text-foreground">
            Maxim Journal
          </Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-primary">{categoryLabel(post.category)}</span>
        </nav>

        {/* Hero – the cover is often a poster with its own text, so it is shown whole (never cropped, never under our text). */}
        <header
          className={cn(
            "relative overflow-hidden rounded-[28px] border border-primary/15 bg-card/90 backdrop-blur-md shadow-[0_40px_80px_-60px_rgba(20,14,6,0.8)]",
            post.cover?.url && "grid md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]"
          )}
        >
          {post.cover?.url && (
            <div className="flex items-center justify-center bg-onyx/95 p-3 md:p-4">
              <img
                src={cardImage(post.cover.url, 1600)}
                alt={pick(post, "title")}
                className="max-h-[320px] w-auto max-w-full rounded-2xl object-contain shadow-[0_20px_40px_-24px_rgba(0,0,0,0.8)] md:max-h-[420px]"
              />
            </div>
          )}
          <div
            className={cn(
              "flex flex-col justify-center gap-3 px-6 py-7 md:px-10 md:py-10",
              post.cover?.url ? "text-left" : "items-center text-center"
            )}
          >
            <div className={cn("flex flex-wrap items-center gap-2", !post.cover?.url && "justify-center")}>
              <span className="text-[11px] font-semibold uppercase tracking-[0.3em] text-primary">{categoryLabel(post.category)}</span>
              <TimingBadge post={post} />
              {post.hasVideo && (
                <span className="inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                  <PlayCircle className="h-3 w-3" /> Video
                </span>
              )}
            </div>
            <h1 className="font-serif text-3xl font-normal leading-[1.12] text-foreground md:text-4xl lg:text-[2.75rem]">{pick(post, "title")}</h1>
            {post.excerpt && <p className="line-clamp-4 text-sm leading-relaxed text-muted-foreground md:text-base">{pick(post, "excerpt")}</p>}
          </div>
        </header>

        {/* Author / meta bar */}
        <div className="relative z-10 mx-auto mt-4 flex max-w-4xl flex-wrap items-center justify-between gap-4 rounded-2xl border border-primary/15 bg-card/95 px-5 py-4 shadow-lg backdrop-blur-md md:px-7">
          <div className="flex items-center gap-3">
            {post.author?.avatar ? (
              <img src={post.author.avatar} alt="" className="h-11 w-11 rounded-full object-cover ring-2 ring-primary/30" />
            ) : (
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-gold-200 to-primary font-serif text-lg text-onyx ring-2 ring-primary/30">
                {initial}
              </span>
            )}
            <div className="leading-tight">
              <p className="text-sm font-semibold text-foreground">{post.author?.name || "Maxim Saigon"}</p>
              <p className="text-xs text-muted-foreground">{formatPostDate(post.publishedAt)}</p>
            </div>
          </div>
          <div className="flex items-center gap-5 text-xs uppercase tracking-[0.16em] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" /> {minutes} {tr("min read")}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Eye className="h-3.5 w-3.5" /> {post.views} {tr("views")}
            </span>
          </div>
        </div>

        {/* Body + sidebar – one card, same width as the banner */}
        <div className="mt-10 grid overflow-visible rounded-[32px] border border-primary/10 bg-card/90 backdrop-blur-md lg:grid-cols-[minmax(0,1fr)_340px]">
          <div id="post-body" className="min-w-0 px-6 py-10 md:px-12 md:py-14 xl:px-16">
            {dated && (
              <div className="mb-10 rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/10 to-transparent p-5 lg:hidden">
                <PeriodBox post={post} />
              </div>
            )}

            {/* Server-side sanitized HTML (be/src/utils/sanitizePost.js) */}
            <div className="post-content" dangerouslySetInnerHTML={{ __html: pick(post, "content") }} />

            <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
              <div className="flex flex-wrap gap-2">
                {pick(post, "tags")?.map((t) => (
                  <Link
                    key={t}
                    to={`/blog?q=${encodeURIComponent(t)}`}
                    className="rounded-full bg-primary/10 px-3 py-1 text-xs text-primary transition hover:bg-primary/20"
                  >
                    #{t}
                  </Link>
                ))}
              </div>
              <ShareButtons title={pick(post, "title")} />
            </div>
          </div>

          <aside className="hidden border-l border-primary/10 p-6 lg:block">
            <div className="sticky top-32 space-y-5">
              {dated && (
                <div className="rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/10 to-transparent p-5">
                  <PeriodBox post={post} stacked />
                </div>
              )}
              {sameList && <SideList {...sameList} />}
              <SideList {...otherList} />
            </div>
          </aside>
        </div>

        {/* Same category – prominent */}
        {related.length > 0 && (
          <section className="mt-16 rounded-[32px] border border-primary/15 bg-card/80 p-5 shadow-[0_40px_80px_-60px_rgba(20,14,6,0.6)] backdrop-blur-md md:p-10">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="lux-eyebrow">{tr("Same category")}</p>
                <h2 className="mt-2 font-serif text-3xl md:text-4xl">
                  {tr("More")} <span className="italic text-primary">{categoryLabel(post.category)}</span>
                </h2>
              </div>
              <Link to={`/blog?category=${encodeURIComponent(post.category)}`} className="btn-ghost-lux !px-4 !py-2">
                {tr("View all")} <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid auto-rows-auto gap-5 md:grid-cols-3">
              {related.map((r, i) => (
                <RelatedCard key={r.id} p={r} large={i === 0 && related.length >= 3} />
              ))}
            </div>
          </section>
        )}

        {/* Other categories – quieter, further down */}
        {others.length > 0 && (
          <section className="mx-auto mt-10 max-w-5xl rounded-[28px] border border-primary/10 bg-card/70 p-5 backdrop-blur-md md:p-8">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="lux-eyebrow">{tr("Explore more")}</p>
                <h2 className="mt-2 font-serif text-2xl md:text-3xl">{tr("More from Maxim Journal")}</h2>
              </div>
              <Link to="/blog" className="text-xs font-semibold uppercase tracking-[0.2em] text-primary hover:underline">
                {tr("All articles →")}
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {others.map((m) => (
                <MoreCard key={m.id} p={m} />
              ))}
            </div>
          </section>
        )}

        <div className="mt-14 text-center">
          <Link to="/blog" className="btn-ghost-lux inline-flex !px-5 !py-2.5">
            <ArrowLeft className="h-4 w-4" /> {tr("Back to Maxim Journal")}
          </Link>
        </div>
      </article>
    </>
  );
};

/** Dates, status, offer and a booking button for promotions / events. */
const PeriodBox = ({ post, stacked }) => (
  <div className={cn("flex flex-col gap-4", !stacked && "sm:flex-row sm:items-center sm:justify-between")}>
    <div className="space-y-2 text-left">
      <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-primary">
        {post.type === "promotion" ? tr("Promotion period") : tr("Event date")}
      </p>
      <p className="flex items-center gap-2 font-serif text-xl text-foreground">
        <CalendarDays className="h-5 w-5 text-primary" /> {formatPeriod(post.startDate, post.endDate)}
      </p>
      {post.timing && (
        <span className={cn("inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold", TIMING[post.timing].className)}>
          {tr(TIMING[post.timing].en)}
        </span>
      )}
      {post.offer && (
        <p className="flex items-start gap-2 text-sm font-medium text-foreground">
          <Tag className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> {pick(post, "offer")}
        </p>
      )}
    </div>
    {post.timing !== "ended" && (
      <Link to="/booking" className={cn("btn-lux shrink-0 justify-center !px-5 !py-2.5", stacked && "w-full")}>
        <CalendarCheck className="h-4 w-4" /> {tr("Book a table")}
      </Link>
    )}
  </div>
);

export default function BlogPost() {
  const { slug } = useParams();
  return (
    <PublicLayout>
      <Article key={slug} slug={slug} />
    </PublicLayout>
  );
}

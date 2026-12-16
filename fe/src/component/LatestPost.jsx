import { pick, tr } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { api } from "@/lib/api";
import { TIMING, cardImage, categoryLabel, formatPeriod, formatPostDate } from "@/lib/blog";

/** The two newest Maxim Journal posts, as cards in the footer. Hidden until there is one. */
export const LatestPost = () => {
  const [posts, setPosts] = useState([]);

  useEffect(() => {
    api("/posts?limit=2")
      .then((d) => setPosts((d.posts || []).slice(0, 2)))
      .catch(() => {});
  }, []);

  if (!posts.length) return null;

  return (
    <section className="sfoot-posts" aria-label={tr("From the Maxim Journal")}>
      <div className="sfoot-posts-head">
        <span className="sfoot-label">{tr("From the Journal")}</span>
        <Link to="/blog" className="sfoot-more">
          {tr("All posts")} <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
      <div className="sfoot-posts-grid">
        {posts.map((post) => (
          <Link key={post.slug} to={`/blog/${post.slug}`} className="sfoot-post soft-raised-sm soft-btn group">
            <span className="sfoot-post-img soft-inset">
              {post.cover?.url ? <img src={cardImage(post.cover.url, 360)} alt="" loading="lazy" decoding="async" /> : <span className="sfoot-post-blank">M</span>}
            </span>
            <span className="sfoot-post-copy">
              <span className="sfoot-post-cat">{categoryLabel(post.category)}</span>
              <span className="sfoot-post-title">{pick(post, "title")}</span>
              <span className="sfoot-post-date">
                {post.timing ? `${tr(TIMING[post.timing].en)} · ${formatPeriod(post.startDate, post.endDate)}` : formatPostDate(post.publishedAt)}
              </span>
            </span>
            <ArrowUpRight className="sfoot-post-arrow h-4 w-4" />
          </Link>
        ))}
      </div>
    </section>
  );
};

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarCheck } from "lucide-react";
import { PublicLayout } from "@/component/PublicLayout";
import { Rich } from "@/component/Rich";
import { Spinner } from "@/component/admin/ui";
import { useAbout } from "@/component/hooks/useSiteData";
import { getLang, tr } from "@/lib/i18n";
import { absoluteUrl, breadcrumbLd, useSeo } from "@/lib/seo";
import { cn } from "@/lib/utils";

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

/** { en, vi } in the current language, or the other one when it is empty. */
const own = (value) => {
  const lang = getLang();
  const other = lang === "vi" ? "en" : "vi";
  return value?.[lang]?.length ? value[lang] : value?.[other] || "";
};

/** Cloudinary URL resized to `w` pixels; other URLs are left alone. */
const sized = (url, w) =>
  url.includes("res.cloudinary.com") ? url.replace("/image/upload/", `/image/upload/f_auto,q_auto,c_limit,w_${w}/`) : url;

const Photos = ({ images, name }) => {
  const [shown, setShown] = useState(0);
  const current = images[shown] || images[0];
  return (
    <div className="sab-photos">
      <div className="sab-cover soft-well">
        <img key={current.url} src={sized(current.url, 1200)} alt={name} loading="lazy" />
      </div>
      {images.length > 1 && (
        <div className="sab-thumbs" style={{ "--n": images.length }}>
          {images.map((image, i) => (
            <button
              key={image.url}
              type="button"
              onClick={() => setShown(i)}
              className={cn("sab-thumb soft-btn", i === shown ? "is-active soft-inset" : "soft-raised-sm")}
              aria-label={tr("View photo {n}", { n: i + 1 })}
              aria-pressed={i === shown}
            >
              <img src={sized(image.url, 240)} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const Chapter = ({ chapter, index }) => {
  const name = own(chapter.name);
  const highlights = own(chapter.highlights) || [];
  return (
    <article id={chapter.id} className={cn("sab-chapter soft-raised", index % 2 === 1 && "is-flipped", !chapter.images.length && "no-photo")}>
      {chapter.images.length > 0 && <Photos images={chapter.images} name={name} />}
      <div className="sab-copy">
        <p className="sab-meta">
          <span className="sab-num soft-inset">{ROMAN[index]}</span>
          {own(chapter.year)}
        </p>
        <h2>{name}</h2>
        {own(chapter.tagline) && <p className="sab-tagline">{own(chapter.tagline)}</p>}
        {own(chapter.lead) && <p className="sab-lead">{own(chapter.lead)}</p>}
        {own(chapter.description) && <p className="sab-text">{own(chapter.description)}</p>}
        {highlights.length > 0 && (
          <ul className="sab-highlights soft-well" aria-label={tr("Highlights")}>
            {highlights.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
};

export default function AboutUs() {
  const page = useAbout();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const description = tr("Discover the evolution of Maxim Saigon, from SEI Dining Lounge to FUGU Dining Lounge and today's restaurant & lounge at 13–15–17 Đồng Khởi, District 1, Ho Chi Minh City.");
  useSeo({
    bilingual: true,
    title: tr("About us"),
    description,
    path: "/about-us",
    type: "website",
    image: page?.chapters.at(-1)?.images[0] ? sized(page.chapters.at(-1).images[0].url, 1200) : undefined,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "AboutPage",
          name: `${tr("About us")} | Maxim Saigon`,
          description,
          url: absoluteUrl("/about-us"),
          mainEntity: { "@type": "Restaurant", "@id": absoluteUrl("/#restaurant"), name: "Maxim Saigon", url: absoluteUrl("/") },
        },
        breadcrumbLd([{ name: tr("Home"), path: "/" }, { name: tr("About us"), path: "/about-us" }]),
      ],
    },
  });

  return (
    <PublicLayout>
      {!page ? (
        <Spinner className="min-h-[70vh]" />
      ) : (
        <div className="admin-soft sab">
          <header className="sab-head soft-raised">
            <div>
              <p className="sab-eyebrow">{own(page.eyebrow)}</p>
              <h1>
                <Rich text={own(page.title)} />
              </h1>
            </div>
            <p className="sab-intro">{own(page.lead)}</p>
            {page.chapters.length > 1 && (
              <nav className="sab-steps soft-well" aria-label={tr("Our journey")}>
                {page.chapters.map((c, i) => (
                  <a
                    key={c.id}
                    href={`#${c.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      document.getElementById(c.id)?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="sab-step soft-raised-sm soft-btn"
                  >
                    <b>{ROMAN[i]}</b>
                    <span>
                      <small>{own(c.year)}</small>
                      {own(c.name)}
                    </span>
                  </a>
                ))}
              </nav>
            )}
          </header>

          {page.chapters.map((c, i) => (
            <Chapter key={c.id} chapter={c} index={i} />
          ))}

          <section className="sab-closing soft-raised">
            <h2>{own(page.closing.title)}</h2>
            {own(page.closing.body)
              .split(/\n{2,}/)
              .filter(Boolean)
              .map((p) => (
                <p key={p}>{p}</p>
              ))}
            <Link to="/booking" className="sab-cta soft-primary soft-btn">
              <CalendarCheck size={16} /> {tr("Reserve a table")}
            </Link>
          </section>
        </div>
      )}
    </PublicLayout>
  );
}

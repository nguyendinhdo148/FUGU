
import { tr } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useMedia, useText } from "@/component/hooks/useSiteData";
import { Rich } from "@/component/Rich";
import {
  MapPin, Phone, Clock, ArrowRight, Star, Instagram, Facebook,
  Wine, ChevronLeft, ChevronRight, Users, Calendar, Award, MessageCircle
} from "lucide-react";
import "@/css/admin-soft.css";
import { BANNER_PHONE, bannerSources, cdn } from "@/lib/cdn";

// ==================== SEO CONFIG ====================
const SEO_CONFIG = {
  brandName: "Maxim Saigon",
  tagline: "Restaurant & Lounge",
  description:
    "Maxim Saigon - Premium Restaurant & Lounge in District 1, Saigon. Refined fusion cuisine, nightly live music, 100+ premium wines & cocktails. Book now: 085 587 3979",
  address: {
    street: "13-15-17 Dong Khoi, Saigon Ward",
    locality: "Ho Chi Minh City",
    region: "Ho Chi Minh",
    postalCode: "700000",
    country: "VN",
  },
  phone: "+84855873979",
  phoneDisplay: "085 587 3979",
  email: "info@maximsaignon.vn",
  url: "https://www.maximsaigon.vn/",
  priceRange: "$$$",
  cuisine: ["Asian", "European", "Fusion", "Contemporary"],
  latitude: "10.773256",
  longitude: "106.706019",
  googleMapsUrl: "https://maps.app.goo.gl/3Var6ERf4p23butF8",
  socials: {
    instagram: "https://www.instagram.com/maximsaigon/",
    facebook: "https://www.facebook.com/profile.php?id=61596058165185",
    whatsapp: "https://wa.me/84855873979",
  },
};
// ==================== HERO SLIDER ====================
const DEFAULT_HERO = [1, 2, 3, 4, 5, 6].map((n) => ({ url: cdn(`banner/${n}.jpg`, false) }));
const SLIDE_MS = 5000;

const heroAlt = (n) => tr("Maxim Saigon, Asian-European restaurant & lounge in District 1, Saigon – photo {n}", { n });

const HeroImage = ({ slide, priority, ...img }) => {
  const { phone, srcSet, src } = bannerSources(slide.url);
  return (
    <picture>
      {phone && <source media={BANNER_PHONE} srcSet={phone} sizes="100vw" />}
      <img
        src={src}
        srcSet={srcSet}
        sizes={srcSet && "(min-width: 1600px) 1600px, 100vw"}
        fetchPriority={priority ? "high" : "low"}
        decoding="async"
        width="1920"
        height="1080"
        {...img}
      />
    </picture>
  );
};

/**
 * The first photo is on screen straight away; each following one is fetched only when it is about to
 * be shown. The list may change under it (photos set in the admin arrive after the defaults): the photo
 * on screen stays until one of the new list is ready.
 */
const HeroSlider = ({ images }) => {
  const [shown, setShown] = useState(images[0].url);
  const [wanted, setWanted] = useState(null); // chosen with the buttons, still loading
  const [status, setStatus] = useState({}); // url → "ok" | "failed"
  const [settled, setSettled] = useState(false); // the page itself has finished loading

  const index = images.findIndex((image) => image.url === shown);
  const neighbour = (direction) => {
    for (let step = 1; step <= images.length; step += 1) {
      const image = images[(Math.max(index, direction > 0 ? -1 : 0) + direction * step + images.length * 2) % images.length];
      if (status[image.url] !== "failed") return image.url;
    }
    return shown;
  };
  const next = neighbour(1);

  // Leave the connection to the page first; fetch the second photo afterwards.
  useEffect(() => {
    let timer;
    const start = () => (timer = setTimeout(() => setSettled(true), 1500));
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("load", start);
    };
  }, []);

  const nextReady = next !== shown && status[next] === "ok";
  useEffect(() => {
    if (!nextReady) return undefined;
    const timer = setTimeout(() => setShown(next), index === -1 ? 0 : SLIDE_MS);
    return () => clearTimeout(timer);
  }, [index, next, nextReady, shown]);

  const onReady = (url) => {
    setStatus((all) => ({ ...all, [url]: "ok" }));
    if (url === wanted || status[shown] === "failed") {
      setShown(url);
      setWanted(null);
    }
  };
  const goTo = (url) => {
    if (status[url] === "ok") {
      setShown(url);
      setWanted(null);
    } else setWanted(url);
  };

  const firstDone = Boolean(status[shown]);
  const slides = [
    ...(index === -1 ? [{ url: shown }] : []),
    ...images.filter(
      ({ url }) => url === shown || status[url] === "ok" || url === wanted || ((settled || index === -1) && firstDone && url === next)
    ),
  ];

  return (
  <div className="px-3 md:px-6">
    <div className="relative mx-auto max-w-[1600px] h-[68vh] min-h-[460px] max-h-[760px] md:h-[78vh] md:min-h-[560px] md:max-h-[880px] overflow-hidden rounded-[22px] md:rounded-[32px] bg-onyx shadow-[0_40px_80px_-40px_rgba(20,14,6,0.65)] ring-1 ring-gold-300/20">
      {slides.map((slide) => {
        const active = slide.url === shown;
        const position = images.findIndex((image) => image.url === slide.url);
        return (
          <div
            key={slide.url}
            className={`absolute inset-0 overflow-hidden transition-opacity duration-[1600ms] ease-in-out ${
              active ? "opacity-100 z-10" : "opacity-0 z-0"
            }`}
            aria-hidden={!active}
          >
            <HeroImage
              slide={slide}
              priority={position <= 0}
              alt={slide.alt || heroAlt(Math.max(position, 0) + 1)}
              className={`absolute inset-0 w-full h-full object-cover ${active ? "animate-kenburns" : ""}`}
              onLoad={() => onReady(slide.url)}
              onError={() => setStatus((all) => ({ ...all, [slide.url]: "failed" }))}
            />
          </div>
        );
      })}

      {/* Cinematic grading */}
      <div className="pointer-events-none absolute inset-0 z-[15] bg-gradient-to-t from-black/85 via-black/25 to-black/30" />
      <div className="pointer-events-none absolute inset-0 z-[15] bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.45)_100%)]" />

      {/* Thin gold inner frame */}
      <div className="pointer-events-none absolute inset-3 md:inset-5 z-[16] rounded-[16px] md:rounded-[24px] border border-gold-200/20" />

      {/* Overlay Content */}
      <div className="absolute inset-0 z-20 flex flex-col items-center justify-end px-5 pb-20 md:pb-24">
        <div className="hero-copy max-w-4xl text-center">
          <p
            className="mb-5 md:mb-6 flex items-center justify-center gap-3 text-[10px] md:text-xs font-semibold uppercase tracking-[0.45em] text-gold-200 animate-rise"
            style={{ animationDelay: "150ms" }}
          >
            <span className="h-px w-8 md:w-12 bg-gold-200/60" />
            {tr("District 1 · Saigon")}
            <span className="h-px w-8 md:w-12 bg-gold-200/60" />
          </p>

          <h1
            className="font-serif text-white font-medium leading-[0.92] tracking-tight text-[3.4rem] sm:text-7xl md:text-8xl lg:text-[8.5rem] drop-shadow-[0_6px_30px_rgba(0,0,0,0.45)] animate-rise"
            style={{ animationDelay: "300ms" }}
            itemProp="name"
          >
            Maxim <span className="italic font-normal text-gold">Saigon</span>
            <span className="mt-4 md:mt-5 block font-sans text-[11px] sm:text-sm md:text-base font-medium uppercase tracking-[0.55em] text-white/85">
              {SEO_CONFIG.tagline}
            </span>
          </h1>

          <div
            className="mt-8 md:mt-10 flex flex-col sm:flex-row items-center justify-center gap-3 animate-rise"
            style={{ animationDelay: "500ms" }}
          >
            <Link
              to="/booking"
              className="btn-lux min-w-[210px]"
              aria-label={tr("Book a table at Maxim Saigon")}
            >
              <Calendar className="w-4 h-4" />
              {tr("Reserve a Table")}
            </Link>
            <a
              href="#menu"
              onClick={(e) => {
                e.preventDefault();
                document.getElementById("menu")?.scrollIntoView({ behavior: "smooth" });
              }}
              className="btn-ghost-lux min-w-[210px] text-white hover:bg-white hover:text-onyx"
            >
              {tr("Discover the Menu")}
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>

      {/* Slide Navigation */}
      <div className="absolute bottom-5 md:bottom-8 inset-x-0 z-30 flex items-center justify-between px-6 md:px-10">
        <span className="font-serif text-white/80 text-sm md:text-base tabular-nums tracking-widest">
          <span className="text-gold-200 text-lg md:text-xl">
            {String(Math.max(index, 0) + 1).padStart(2, "0")}
          </span>
          <span className="mx-2 text-white/40">/</span>
          {String(images.length).padStart(2, "0")}
        </span>

        <div className="flex items-center gap-1.5">
          {images.map((image, i) => (
            <button
              key={image.url}
              onClick={() => goTo(image.url)}
              disabled={status[image.url] === "failed"}
              className={`h-[2px] rounded-full transition-all duration-700 disabled:opacity-25 disabled:cursor-not-allowed ${
                i === Math.max(index, 0)
                  ? "bg-gold-200 w-8 md:w-12"
                  : "bg-white/40 hover:bg-white/70 w-3 md:w-5"
              }`}
              aria-label={tr("Go to slide {n}", { n: i + 1 })}
            />
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => goTo(neighbour(-1))}
            className="w-9 h-9 md:w-11 md:h-11 rounded-full border border-white/30 text-white flex items-center justify-center backdrop-blur-sm transition-all duration-300 hover:bg-white hover:text-onyx"
            aria-label={tr("Previous slide")}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => goTo(next)}
            className="w-9 h-9 md:w-11 md:h-11 rounded-full border border-white/30 text-white flex items-center justify-center backdrop-blur-sm transition-all duration-300 hover:bg-white hover:text-onyx"
            aria-label={tr("Next slide")}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  </div>
  );
};

export const Introduce = () => {
  const heroMedia = useMedia("hero", DEFAULT_HERO);
  const c = useText();

  const stats = [
    { value: "4.9", label: tr("Rating"), icon: Star },
    { value: "5+", label: tr("Years"), icon: Award },
    { value: "150", label: tr("Seats"), icon: Users },
    { value: "100+", label: tr("Selections"), icon: Wine },
  ];

  return (
    <section
      id="introduce"
      className="w-full relative scroll-mt-24"
      itemScope
      itemType="https://schema.org/Restaurant"
    >
      <meta itemProp="name" content={SEO_CONFIG.brandName} />
      <meta itemProp="telephone" content={SEO_CONFIG.phone} />
      <meta itemProp="servesCuisine" content="Asian, European, Fusion" />
      <meta itemProp="priceRange" content={SEO_CONFIG.priceRange} />

      <HeroSlider images={heroMedia} />

      {/* ==================== CONTENT SECTION (Soft UI) ==================== */}
      <div className="admin-soft sintro container mx-auto px-4 md:px-6 lg:px-8 relative z-30">
        {/* Stats strip */}
        <div className="sintro-stats soft-raised reveal">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="sintro-stat soft-inset">
                <span className="sintro-stat-icon soft-primary">
                  <Icon size={15} strokeWidth={1.8} />
                </span>
                <span className="sintro-stat-copy">
                  <b>{stat.value}</b>
                  <small>{stat.label}</small>
                </span>
              </div>
            );
          })}
        </div>

        <div className="sintro-grid">
          {/* Welcome */}
          <article className="sintro-card sintro-welcome soft-raised reveal">
            <div className="sintro-card-head">
              <span className="sintro-badge soft-primary">
                <Wine size={18} />
              </span>
              <span>
                <small>{c("home.welcome.eyebrow")}</small>
                <h2>
                  <Rich text={c("home.welcome.title")} />
                </h2>
              </span>
            </div>
            <p className="sintro-sub">{c("home.welcome.subtitle")}</p>
            <p className="sintro-body soft-inset">{c("home.welcome.body")}</p>
          </article>

          {/* Visit / contact */}
          <div
            className="sintro-card sintro-contact soft-raised reveal"
            itemProp="address"
            itemScope
            itemType="https://schema.org/PostalAddress"
          >
            <div className="sintro-card-head">
              <span className="sintro-badge soft-primary">
                <MapPin size={18} />
              </span>
              <span>
                <small>{c("home.contact.eyebrow")}</small>
                <h2>{tr("Visit us")}</h2>
              </span>
            </div>

            <ul className="sintro-rows">
              <li className="soft-inset">
                <MapPin size={16} />
                <span itemProp="streetAddress">{c("contact.address")}</span>
              </li>
              <li className="soft-inset">
                <Clock size={16} />
                <span className="sintro-hours">
                  <span>
                    {tr("Mon – Fri")} <b>{c("contact.hours.weekday")}</b>
                  </span>
                  <span>
                    {tr("Sat – Sun")} <b>{c("contact.hours.weekend")}</b>
                  </span>
                </span>
              </li>
              <li className="soft-inset">
                <Phone size={16} />
                <a
                  href={`tel:${SEO_CONFIG.phone}`}
                  className="sintro-phone"
                  aria-label={tr("Call Maxim Saigon hotline {phone}", { phone: SEO_CONFIG.phoneDisplay })}
                >
                  {c("contact.phone")}
                </a>
              </li>
            </ul>

            <div className="sintro-actions">
              <Link
                to="/booking"
                className="sintro-cta soft-primary soft-btn"
                aria-label={tr("Book a table at Maxim Saigon")}
              >
                <Calendar size={16} /> {tr("Book a Table")}
                <ArrowRight size={16} className="sintro-cta-arrow" />
              </Link>
              <div className="sintro-socials">
                {[
                  { icon: Instagram, href: SEO_CONFIG.socials.instagram, label: `${SEO_CONFIG.brandName} Instagram` },
                  { icon: Facebook, href: SEO_CONFIG.socials.facebook, label: `${SEO_CONFIG.brandName} Facebook` },
                  { icon: MessageCircle, href: SEO_CONFIG.socials.whatsapp, label: `${SEO_CONFIG.brandName} WhatsApp` },
                ].map((social) => {
                  const Icon = social.icon;
                  return (
                    <a
                      key={social.label}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="sintro-social soft-raised-sm soft-btn"
                      aria-label={social.label}
                    >
                      <Icon size={16} strokeWidth={1.8} />
                    </a>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

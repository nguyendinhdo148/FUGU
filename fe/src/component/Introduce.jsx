
import { tr } from "@/lib/i18n";
import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMedia, useText } from "@/component/hooks/useSiteData";
import { Rich } from "@/component/Rich";
import {
  MapPin, Phone, Clock, ArrowRight, Star, Instagram, Facebook,
  Wine, ChevronLeft, ChevronRight, Users, Calendar, Award, MessageCircle
} from "lucide-react";
import "@/css/admin-soft.css";
import { cdn } from "@/lib/cdn";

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
const DEFAULT_HERO = [1, 2, 3, 4, 5, 6].map((n) => ({
  url: cdn(`banner/${n}.jpg`),
  alt: `${SEO_CONFIG.brandName} - Premium Asian-European restaurant in District 1, Saigon - Image ${n}`,
}));

/** Remounted (via `key`) whenever the image list changes, so slide state always matches it. */
const HeroSlider = ({ images }) => {
  const [loadedImages, setLoadedImages] = useState(() => images.map(() => false));
  const [failedImages, setFailedImages] = useState([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  const bannerImages = useMemo(() => images.map((image) => image.url), [images]);


  // ==================== PRELOAD + SLIDESHOW ====================
  // Render the hero immediately. The first image is requested with high priority;
  // remaining images are preloaded in the background after it becomes available.
  useEffect(() => {
    let cancelled = false;
    const imageCache = [];

    const loadImage = (src, index, priority = false) =>
      new Promise((resolve) => {
        const image = new Image();
        imageCache[index] = image;

        if (priority) {
          image.fetchPriority = "high";
        }

        image.onload = () => {
          if (!cancelled) {
            setLoadedImages((previous) => {
              const next = [...previous];
              next[index] = true;
              return next;
            });
          }
          resolve(true);
        };

        image.onerror = () => {
          if (!cancelled) {
            setFailedImages((previous) =>
              previous.includes(index) ? previous : [...previous, index]
            );
          }
          resolve(false);
        };

        image.src = src;

        // Covers images already present in the browser cache.
        if (image.complete && image.naturalWidth > 0) {
          if (!cancelled) {
            setLoadedImages((previous) => {
              const next = [...previous];
              next[index] = true;
              return next;
            });
          }
          resolve(true);
        }
      });

    const preloadImages = async () => {
      const firstLoaded = await loadImage(bannerImages[0], 0, true);

      if (cancelled) return;

      // Load the remaining slides one by one in the background.
      // This avoids sending all banner requests at the same time.
      let fallbackIndex = -1;

      for (let index = 1; index < bannerImages.length; index += 1) {
        if (cancelled) return;

        const loaded = await loadImage(bannerImages[index], index);

        if (loaded && fallbackIndex === -1) {
          fallbackIndex = index;
        }
      }

      // If the first banner is unavailable, use the first successful fallback.
      if (!firstLoaded && fallbackIndex !== -1 && !cancelled) {
        setCurrentSlide(fallbackIndex);
      }
    };

    preloadImages();

    return () => {
      cancelled = true;
      imageCache.forEach((image) => {
        if (image) {
          image.onload = null;
          image.onerror = null;
        }
      });
    };
  }, [bannerImages]);

  // Start a fresh interval only after the current slide is ready.
  useEffect(() => {
    if (!isPlaying || !loadedImages[currentSlide]) return;

    const timer = setTimeout(() => {
      let next = (currentSlide + 1) % bannerImages.length;
      let attempts = 0;

      while (
        attempts < bannerImages.length &&
        (!loadedImages[next] || failedImages.includes(next))
      ) {
        next = (next + 1) % bannerImages.length;
        attempts += 1;
      }

      if (attempts < bannerImages.length) {
        setCurrentSlide(next);
      }
    }, 5000);

    return () => clearTimeout(timer);
  }, [currentSlide, isPlaying, loadedImages, failedImages, bannerImages.length]);

  const findAvailableSlide = (direction) => {
    for (let step = 1; step <= bannerImages.length; step += 1) {
      const index =
        (currentSlide + direction * step + bannerImages.length * 2) %
        bannerImages.length;

      if (loadedImages[index] && !failedImages.includes(index)) {
        return index;
      }
    }
    return currentSlide;
  };

  const nextSlide = () => setCurrentSlide(findAvailableSlide(1));
  const prevSlide = () => setCurrentSlide(findAvailableSlide(-1));

  const goToSlide = (index) => {
    if (!loadedImages[index] || failedImages.includes(index)) return;
    setCurrentSlide(index);
    setIsPlaying(false);
    window.clearTimeout(window.__maximSlideResume);
    // eslint-disable-next-line react-hooks/immutability
    window.__maximSlideResume = window.setTimeout(() => setIsPlaying(true), 5000);
  };

  return (
  <div className="px-3 md:px-6">
    <div className="relative mx-auto max-w-[1600px] h-[68vh] min-h-[460px] max-h-[760px] md:h-[78vh] md:min-h-[560px] md:max-h-[880px] overflow-hidden rounded-[22px] md:rounded-[32px] bg-onyx shadow-[0_40px_80px_-40px_rgba(20,14,6,0.65)] ring-1 ring-gold-300/20">
      {/* Loading placeholder */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 z-[5] overflow-hidden bg-[#0f0d0a] transition-opacity duration-1000 ${
          loadedImages[0] ? "opacity-0 pointer-events-none" : "opacity-100"
        }`}
      >
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_42%,rgba(207,164,79,0.22)_0%,rgba(40,34,26,0.35)_38%,rgba(8,7,6,0.98)_100%)]" />
        <div className="absolute inset-y-0 -left-1/2 w-1/2 rotate-[18deg] bg-gradient-to-r from-transparent via-white/[0.06] to-transparent animate-[shimmer_2.8s_ease-in-out_infinite]" />
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <div className="relative flex h-20 w-20 items-center justify-center rounded-full">
            <div className="absolute inset-0 rounded-full border border-gold-300/15" />
            <div className="absolute inset-0 rounded-full border-t border-gold-200/80 animate-spin [animation-duration:1.6s]" />
            <img
              src={cdn("logotab2.jpg", "f_auto,q_auto,w_200")}
              alt="Maxim Saigon"
              className="relative z-10 h-11 w-11 rounded-full object-contain"
              loading="eager"
              decoding="async"
            />
          </div>
        </div>
      </div>

      {bannerImages.map((image, index) => loadedImages[index] && !failedImages.includes(index) && (
        <div
          key={index}
          className={`absolute inset-0 overflow-hidden transition-opacity duration-[1600ms] ease-in-out ${
            index === currentSlide ? "opacity-100 z-10" : "opacity-0 z-0"
          }`}
          aria-hidden={index !== currentSlide}
        >
          <img
            key={index === currentSlide ? `active-${currentSlide}` : `idle-${index}`}
            src={image}
            alt={images[index]?.alt || `${SEO_CONFIG.brandName} - Premium Asian-European restaurant in District 1, Saigon - Image ${index + 1}`}
            className={`absolute inset-0 w-full h-full object-cover ${
              index === currentSlide ? "animate-kenburns" : ""
            }`}
            loading="eager"
            fetchPriority={index === 0 ? "high" : "low"}
            width="1920"
            height="1080"
            decoding="async"
          />
        </div>
      ))}

      {/* Cinematic grading */}
      <div className="pointer-events-none absolute inset-0 z-[15] bg-gradient-to-t from-black/85 via-black/25 to-black/30" />
      <div className="pointer-events-none absolute inset-0 z-[15] bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.45)_100%)]" />

      {/* Thin gold inner frame */}
      <div className="pointer-events-none absolute inset-3 md:inset-5 z-[16] rounded-[16px] md:rounded-[24px] border border-gold-200/20" />

      {/* Overlay Content */}
      <div className="absolute inset-0 z-20 flex flex-col items-center justify-end px-5 pb-20 md:pb-24">
        <div className="max-w-4xl text-center">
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
            {String((loadedImages[currentSlide] ? currentSlide : 0) + 1).padStart(2, "0")}
          </span>
          <span className="mx-2 text-white/40">/</span>
          {String(bannerImages.length).padStart(2, "0")}
        </span>

        <div className="flex items-center gap-1.5">
          {bannerImages.map((_, index) => (
            <button
              key={index}
              onClick={() => goToSlide(index)}
              disabled={!loadedImages[index] || failedImages.includes(index)}
              className={`h-[2px] rounded-full transition-all duration-700 disabled:opacity-25 disabled:cursor-not-allowed ${
                index === currentSlide
                  ? "bg-gold-200 w-8 md:w-12"
                  : "bg-white/40 hover:bg-white/70 w-3 md:w-5"
              }`}
              aria-label={tr("Go to slide {n}", { n: index + 1 })}
            />
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={prevSlide}
            className="w-9 h-9 md:w-11 md:h-11 rounded-full border border-white/30 text-white flex items-center justify-center backdrop-blur-sm transition-all duration-300 hover:bg-white hover:text-onyx"
            aria-label={tr("Previous slide")}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={nextSlide}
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
  const heroImages = useMemo(
    () => heroMedia.map((item) => ({ url: item.url, alt: item.alt })),
    [heroMedia]
  );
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

      <style>{`
        @keyframes shimmer {
          0% { transform: translateX(-30%) rotate(18deg); opacity: 0; }
          25% { opacity: 1; }
          70% { opacity: 1; }
          100% { transform: translateX(330%) rotate(18deg); opacity: 0; }
        }
      `}</style>

      <HeroSlider key={heroImages.map((image) => image.url).join("|")} images={heroImages} />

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

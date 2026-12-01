
import React, { useEffect, useMemo, useState } from "react";
import {
  MapPin, Phone, Clock, ArrowRight, Star, Instagram, Facebook,
  Wine, ChevronLeft, ChevronRight, Users, Calendar, Award, MessageCircle
} from "lucide-react";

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

export const Introduce = () => {
  const [loadedImages, setLoadedImages] = useState([false, false, false, false, false, false]);
  const [failedImages, setFailedImages] = useState([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  // ==================== BANNER IMAGES ====================
  const bannerImages = useMemo(
    () => [
      "/banner/1.jpg",
      "/banner/2.jpg",
      "/banner/3.jpg",
      "/banner/4.jpg",
      "/banner/5.jpg",
      "/banner/6.jpg",
    ],
    []
  );

  const stats = [
    { value: "4.9", label: "Rating", icon: Star },
    { value: "5+", label: "Years", icon: Award },
    { value: "150", label: "Seats", icon: Users },
    { value: "100+", label: "Selections", icon: Wine },
  ];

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

      {/* ==================== HERO ==================== */}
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
                  src="/logotab2.jpg"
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
                alt={`${SEO_CONFIG.brandName} - Premium Asian-European restaurant in District 1, Saigon - Image ${index + 1}`}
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
                District 1 · Saigon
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
                <a
                  href="https://zalo.me/84855873979"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-lux min-w-[210px]"
                  aria-label={`Book a table at ${SEO_CONFIG.brandName} via Zalo`}
                >
                  <Calendar className="w-4 h-4" />
                  Reserve a Table
                </a>
                <a
                  href="#menu"
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById("menu")?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="btn-ghost-lux min-w-[210px] text-white hover:bg-white hover:text-onyx"
                >
                  Discover the Menu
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
                  aria-label={`Go to slide ${index + 1}`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={prevSlide}
                className="w-9 h-9 md:w-11 md:h-11 rounded-full border border-white/30 text-white flex items-center justify-center backdrop-blur-sm transition-all duration-300 hover:bg-white hover:text-onyx"
                aria-label="Previous slide"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={nextSlide}
                className="w-9 h-9 md:w-11 md:h-11 rounded-full border border-white/30 text-white flex items-center justify-center backdrop-blur-sm transition-all duration-300 hover:bg-white hover:text-onyx"
                aria-label="Next slide"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ==================== CONTENT SECTION ==================== */}
      <div className="container mx-auto px-4 md:px-6 lg:px-8 relative z-30 mt-4 md:-mt-14">
        {/* Stats strip */}
        <div className="reveal lux-card mx-auto max-w-4xl grid grid-cols-4 divide-x divide-primary/15 py-4 md:py-6 mb-10 md:mb-14">
          {stats.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <div key={index} className="flex flex-col items-center text-center px-1">
                <Icon className="w-3.5 h-3.5 md:w-4 md:h-4 text-primary/80 mb-1.5 md:mb-2" strokeWidth={1.5} />
                <div className="font-serif text-2xl md:text-4xl font-semibold leading-none text-primary">
                  {stat.value}
                </div>
                <div className="mt-1.5 md:mt-2 text-[8.5px] md:text-[10px] font-semibold uppercase tracking-[0.28em] text-muted-foreground">
                  {stat.label}
                </div>
              </div>
            );
          })}
        </div>

        {/* Main Content */}
        <div className="grid lg:grid-cols-5 gap-5 md:gap-6 pb-10 md:pb-16 text-left">
          <article className="reveal lux-card lg:col-span-3 p-7 md:p-10 flex flex-col justify-center overflow-hidden">
            <div
              className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/10 blur-3xl"
              aria-hidden="true"
            />
            <p className="lux-eyebrow mb-4">Welcome</p>
            <h2 className="font-serif text-4xl md:text-5xl font-medium leading-[1.02] tracking-tight text-foreground">
              An evening at <span className="italic text-primary">{SEO_CONFIG.brandName}</span>
            </h2>
            <p className="mt-2 font-serif italic text-lg md:text-xl text-muted-foreground">
              Modern Asian-European fusion.
            </p>
            <div className="my-6 h-px w-16 bg-gradient-to-r from-primary to-transparent" />
            <p className="text-foreground/75 text-[15px] md:text-base leading-[1.9] font-light first-letter:float-left first-letter:mr-2 first-letter:font-serif first-letter:text-6xl first-letter:leading-[0.8] first-letter:text-primary">
              <strong className="font-semibold text-foreground">{SEO_CONFIG.brandName}</strong> – Restaurant & Lounge
              offers a contemporary fusion dining experience in a
              sophisticatedly designed space. With internationally
              experienced chefs and vibrant atmosphere, we create memorable
              moments in the heart of Saigon.
            </p>
          </article>

          <div
            className="reveal lux-card lg:col-span-2 p-7 md:p-8 flex flex-col"
            itemProp="address"
            itemScope
            itemType="https://schema.org/PostalAddress"
          >
            <p className="lux-eyebrow mb-4">Contact &amp; Booking</p>

            <ul className="space-y-4 text-sm mb-6">
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-primary/25 text-primary">
                  <MapPin className="w-3.5 h-3.5" strokeWidth={1.75} />
                </span>
                <p className="text-foreground/80 leading-relaxed" itemProp="streetAddress">
                  {SEO_CONFIG.address.street},{" "}
                  {SEO_CONFIG.address.locality},{" "}
                  <span itemProp="addressCountry">Vietnam</span>
                </p>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-primary/25 text-primary">
                  <Clock className="w-3.5 h-3.5" strokeWidth={1.75} />
                </span>
                <div className="flex-1 text-foreground/80 leading-relaxed">
                  <div className="flex justify-between gap-3">
                    <span>Mon – Fri</span>
                    <span className="tabular-nums">11:00 – 24:00</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span>Sat – Sun</span>
                    <span className="tabular-nums">15:30 – 24:00</span>
                  </div>
                </div>
              </li>
              <li className="flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-primary/25 text-primary">
                  <Phone className="w-3.5 h-3.5" strokeWidth={1.75} />
                </span>
                <a
                  href={`tel:${SEO_CONFIG.phone}`}
                  className="font-serif text-xl md:text-2xl font-semibold tracking-wide text-foreground hover:text-primary transition-colors"
                  aria-label={`Call ${SEO_CONFIG.brandName} hotline ${SEO_CONFIG.phoneDisplay}`}
                >
                  {SEO_CONFIG.phoneDisplay}
                </a>
              </li>
            </ul>

            <a
              href="https://zalo.me/84855873979"
              target="_blank"
              rel="noopener noreferrer"
              className="group btn-lux mt-auto w-full"
              aria-label={`Book a table at ${SEO_CONFIG.brandName} via Zalo`}
            >
              <Calendar className="w-4 h-4" />
              Book a Table Now
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </a>

            <div className="flex items-center justify-center gap-3 mt-6 pt-5 border-t border-primary/15">
              {[
                { icon: Instagram, href: SEO_CONFIG.socials.instagram, label: `${SEO_CONFIG.brandName} Instagram` },
                { icon: Facebook, href: SEO_CONFIG.socials.facebook, label: `${SEO_CONFIG.brandName} Facebook` },
                { icon: MessageCircle, href: SEO_CONFIG.socials.whatsapp, label: `${SEO_CONFIG.brandName} WhatsApp` },
              ].map((social, index) => {
                const Icon = social.icon;
                return (
                  <a
                    key={index}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-10 h-10 rounded-full border border-primary/25 text-primary flex items-center justify-center transition-all duration-300 hover:bg-primary hover:text-primary-foreground hover:-translate-y-0.5"
                    aria-label={social.label}
                  >
                    <Icon className="w-4 h-4" strokeWidth={1.75} />
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

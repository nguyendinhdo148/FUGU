// src/components/menutab/VIPLounge.jsx
import React, { useState, useEffect } from "react";
import { Pause, Play, Check, Info } from "lucide-react";

export const VIPLounge = () => {
  const [selectedImage, setSelectedImage] = useState(0);
  const [zoomedImage, setZoomedImage] = useState(null);
  const [autoSlide, setAutoSlide] = useState(true);

  const vipLoungeImages = [
    "/table_viplounge/1.jpg",
    "/table_viplounge/2.jpg",
    "/table_viplounge/3.jpg",
    "/table_viplounge/4.jpg",
    "/table_viplounge/5.jpg",
  ];

  const vipLoungeDetails = {
    name: "Maxim Saigon VIP Private Lounge",
    capacity: "20-30 persons",
    description:
      "Exclusive private space for VIP events and special occasions at Maxim Saigon. Sophisticated ambiance with premium amenities.",
    features: [
      "Exclusive Private Space",
      "Premium Sound System",
      "4K Screen (Smart TV 100inch)",
      "Dedicated VIP Service",
      "Sophisticated Ambiance",
      "Climate Control",
    ],
    amenities: [
      "VIP Welcome Service",
      "Premium Sound System",
      "Smart TV & Streaming",
      "High-Speed WiFi",
      "Private Setting",
      "Exclusive Service",
    ],
    note:
      "Ideal for VIP gatherings, corporate meetings, and special celebrations. Contact for availability.",
  };

  // SEO: Description động
  const seoDescription = `Maxim Saigon VIP Private Lounge - Phòng VIP riêng tư tại Maxim Saigon. Sức chứa 20-30 người, tầng 2, màn hình 4K 100 inch, sound system cao cấp. Đặt bàn: 085 587 3979`;

  // Auto slide functionality
  useEffect(() => {
    if (!autoSlide) return;

    const interval = setInterval(() => {
      setSelectedImage((prev) => (prev + 1) % vipLoungeImages.length);
    }, 5000);

    return () => clearInterval(interval);
  }, [autoSlide, vipLoungeImages.length]);

  const handleNext = () => {
    setSelectedImage((prev) => (prev + 1) % vipLoungeImages.length);
    setAutoSlide(false);
  };

  const handlePrev = () => {
    setSelectedImage(
      (prev) => (prev - 1 + vipLoungeImages.length) % vipLoungeImages.length
    );
    setAutoSlide(false);
  };

  const handleImageClick = (index) => {
    setZoomedImage({
      id: `VIP_LOUNGE_${index + 1}`,
      name: vipLoungeDetails.name,
      image: vipLoungeImages[index],
    });
  };

  const closeZoom = () => {
    setZoomedImage(null);
  };

  useEffect(() => {
    const handleEscKey = (e) => {
      if (e.key === "Escape") closeZoom();
    };

    if (zoomedImage) {
      document.addEventListener("keydown", handleEscKey);
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.removeEventListener("keydown", handleEscKey);
      document.body.style.overflow = "auto";
    };
  }, [zoomedImage]);

  return (
    <section
      className="space-y-6 md:space-y-8"
      itemScope
      itemType="https://schema.org/Accommodation"
      aria-label="Maxim Saigon VIP Private Lounge - Phòng VIP riêng tư"
    >
      {/* SEO: Hidden semantic info */}
      <meta itemProp="name" content="Maxim Saigon VIP Private Lounge" />
      <meta itemProp="description" content={seoDescription} />
      <meta itemProp="occupancy" content="20-30" />
      <meta itemProp="floorLevel" content="2" />
      <meta
        itemProp="amenityFeature"
        content="Private Space, Sound System, 4K Screen, VIP Service"
      />

      {/* ==================== VIP Lounge Header ==================== */}
      <header className="text-center mb-6 md:mb-8">
        <div className="inline-flex flex-col md:flex-row items-center gap-3 md:gap-4 mb-3 md:mb-4">
          
          <h3
            className="font-serif text-3xl md:text-5xl font-medium tracking-tight text-foreground"
            itemProp="name"
          >
            Maxim Saigon VIP Private Lounge
          </h3>
          <span className="px-3 py-1 rounded-full border border-primary/40 text-primary text-[9px] md:text-[10px] font-semibold uppercase tracking-[0.25em]">
            2nd Floor
          </span>
        </div>
      </header>

      {/* ==================== Main Content ==================== */}
      <div className="grid lg:grid-cols-2 gap-6 md:gap-8">
        {/* ==================== Image Gallery ==================== */}
        <div className="space-y-3 md:space-y-4">
          <figure
            className="relative rounded-2xl overflow-hidden shadow-[0_30px_60px_-30px_rgba(20,14,6,0.6)] ring-1 ring-primary/20 group"
            itemProp="image"
            itemScope
            itemType="https://schema.org/ImageObject"
          >
            <div
              className="w-full h-[260px] md:h-[380px] relative cursor-zoom-in"
              onClick={() => handleImageClick(selectedImage)}
            >
              <img
                src={vipLoungeImages[selectedImage]}
                alt={`Maxim Saigon VIP Private Lounge - Phòng VIP tầng 2 tại Maxim Saigon - Ảnh ${
                  selectedImage + 1
                }`}
                className="w-full h-full object-cover transition-transform duration-500"
                loading="lazy"
                decoding="async"
                width="800"
                height="320"
              />

              <meta
                itemProp="name"
                content="Maxim Saigon VIP Private Lounge - Phòng VIP tầng 2"
              />
              <meta itemProp="caption" content={seoDescription} />

              <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-black/5 to-transparent group-hover:opacity-100 opacity-0 transition-opacity duration-300"></div>

              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300">
                <div className="bg-black/60 backdrop-blur-md p-2 md:p-3 rounded-full transform -translate-y-2 group-hover:translate-y-0 transition-transform duration-300 border border-white/20">
                  <svg
                    className="w-4 h-4 md:w-6 md:h-6 text-white"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7"
                    />
                  </svg>
                </div>
              </div>
            </div>

            {/* Slide Info */}
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-2 md:p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm md:text-lg font-bold text-white font-notoserif">
                    {vipLoungeDetails.name}
                  </h4>
                  <p className="text-white/80 text-[10px] md:text-sm font-inter">
                    View {selectedImage + 1} of {vipLoungeImages.length}
                  </p>
                </div>
                <div className="flex items-center gap-1 md:gap-2">
                  <div className="flex items-center gap-0.5 md:gap-1">
                    {vipLoungeImages.map((_, index) => (
                      <button
                        key={index}
                        onClick={() => {
                          setSelectedImage(index);
                          setAutoSlide(false);
                        }}
                        className={`h-1 md:h-2 rounded-full transition-all duration-300 ${
                          selectedImage === index
                            ? "bg-white w-2 md:w-4"
                            : "bg-white/40 w-1 md:w-2 hover:bg-white/60"
                        }`}
                        aria-label={`Xem ảnh ${index + 1}`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Navigation Buttons */}
            <button
              onClick={handlePrev}
              className="absolute left-2 md:left-3 top-1/2 -translate-y-1/2 w-8 h-8 md:w-10 md:h-10 rounded-full bg-black/40 backdrop-blur-sm text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 hover:bg-black/60 hover:scale-110"
              aria-label="Ảnh trước"
            >
              <svg
                className="w-4 h-4 md:w-5 md:h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 19l-7-7 7-7"
                />
              </svg>
            </button>

            <button
              onClick={handleNext}
              className="absolute right-2 md:right-3 top-1/2 -translate-y-1/2 w-8 h-8 md:w-10 md:h-10 rounded-full bg-black/40 backdrop-blur-sm text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 hover:bg-black/60 hover:scale-110"
              aria-label="Ảnh tiếp theo"
            >
              <svg
                className="w-4 h-4 md:w-5 md:h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </button>

            {/* Auto Slide Indicator */}
            <div className="absolute top-2 right-2 md:top-3 md:right-3">
              <button
                onClick={() => setAutoSlide(!autoSlide)}
                className="w-6 h-6 md:w-8 md:h-8 rounded-full bg-black/40 backdrop-blur-sm text-white flex items-center justify-center text-xs hover:bg-black/60 transition-colors"
                title={autoSlide ? "Pause slideshow" : "Play slideshow"}
                aria-label={autoSlide ? "Tạm dừng slideshow" : "Phát slideshow"}
              >
                {autoSlide ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
            </div>
          </figure>

          {/* Thumbnail Gallery */}
          <div className="grid grid-cols-5 gap-1 md:gap-2">
            {vipLoungeImages.map((image, index) => (
              <button
                key={index}
                onClick={() => {
                  setSelectedImage(index);
                  setAutoSlide(false);
                }}
                className={`relative rounded-lg overflow-hidden transition-all duration-200 group/thumb ${
                  selectedImage === index
                    ? "ring-2 ring-primary ring-offset-2 ring-offset-background"
                    : "opacity-80 hover:opacity-100 hover:scale-[1.02]"
                }`}
                aria-label={`Xem ảnh thumbnail ${index + 1}`}
              >
                <img
                  src={image}
                  alt={`Maxim Saigon VIP Private Lounge - Ảnh thu nhỏ ${index + 1}`}
                  className="w-full h-12 md:h-16 object-cover"
                  loading="lazy"
                  decoding="async"
                  width="160"
                  height="64"
                />
                <div className="absolute inset-0 bg-black/0 group-hover/thumb:bg-black/10 transition-colors"></div>
              </button>
            ))}
          </div>

          {/* Zoom Hint */}
          <div className="text-center pt-1 md:pt-2">
            <p className="text-[10px] md:text-sm text-muted-foreground font-inter">
              Click image to zoom • Hover for navigation
            </p>
          </div>
        </div>

        {/* ==================== Details Section ==================== */}
        <div className="space-y-3 md:space-y-4">
          <article className="lux-card p-5 md:p-6 text-left">
            <div className="flex items-start gap-2 md:gap-3 mb-2 md:mb-3">
              <div>
                <h4
                  className="font-serif text-xl md:text-2xl font-semibold text-foreground"
                  itemProp="name"
                >
                  {vipLoungeDetails.name}
                </h4>
                <p
                  className="text-muted-foreground text-xs md:text-sm font-inter line-clamp-2"
                  itemProp="description"
                >
                  {vipLoungeDetails.description}
                </p>
              </div>
            </div>
            <div className="mt-4 py-3 md:py-4 border-y border-primary/15">
              <div className="flex items-center justify-around gap-2 md:gap-6">
                <div className="text-center">
                  <div className="font-serif text-2xl md:text-3xl font-semibold text-primary">
                    20-30
                  </div>
                  <div className="text-[10px] md:text-xs text-muted-foreground font-inter">
                    Persons
                  </div>
                </div>
                <div className="text-center">
                  <div className="font-serif text-2xl md:text-3xl font-semibold text-primary">
                    2F
                  </div>
                  <div className="text-[10px] md:text-xs text-muted-foreground font-inter">
                    Floor
                  </div>
                </div>
                <div className="text-center">
                  <div className="font-serif text-2xl md:text-3xl font-semibold text-primary">
                    Private
                  </div>
                  <div className="text-[10px] md:text-xs text-muted-foreground font-inter">
                    Access
                  </div>
                </div>
              </div>
            </div>
          </article>

          <section
            className="lux-card p-5 md:p-6 text-left"
            aria-label="Tiện ích VIP Lounge"
          >
            <h4 className="lux-eyebrow mb-3 md:mb-4">
              Features
            </h4>
            <ul className="grid grid-cols-2 gap-1 md:gap-2 list-none p-0 m-0">
              {vipLoungeDetails.features.map((feature, index) => (
                <li
                  key={index}
                  className="flex items-center gap-2 md:gap-2.5 p-2 md:p-2.5 bg-secondary/60 rounded-xl"
                >
                  <div
                    className="w-5 h-5 md:w-6 md:h-6 rounded-full border border-primary/40 flex items-center justify-center flex-shrink-0"
                    aria-hidden="true"
                  >
                    <Check className="w-3 h-3 text-primary" strokeWidth={2.5} />
                  </div>
                  <span className="text-[10px] md:text-sm text-foreground font-inter truncate">
                    {feature}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <aside className="p-3 md:p-4 bg-primary/[0.06] border-l-2 border-primary/60 rounded-r-lg">
            <div className="flex items-start gap-1 md:gap-2">
              <div className="flex-shrink-0 mt-0.5">
                <div
                  className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center"
                  aria-hidden="true"
                >
                  <Info className="w-3 h-3 text-primary" />
                </div>
              </div>
              <div>
                <p className="text-foreground/75 text-[11px] md:text-xs leading-relaxed">
                  <span className="font-semibold">Decoration Notice:</span>{" "}
                  Floral decorations shown are for demonstration only. Actual
                  decorations require purchasing a decor package.
                </p>
              </div>
            </div>
          </aside>

          <a
            href="https://zalo.me/84855873979"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-lux w-full"
            aria-label="Liên hệ đặt Maxim Saigon VIP Private Lounge"
          >
            <svg
              className="w-4 h-4 md:w-5 md:h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
              />
            </svg>
            <span>Contact for VIP Lounge</span>
          </a>
        </div>
      </div>

      {/* ==================== Zoom Modal ==================== */}
      {zoomedImage && (
        <div
          className="fixed inset-0 bg-onyx/95 backdrop-blur-sm z-[60] flex items-center justify-center p-2 md:p-4 cursor-zoom-out"
          onClick={closeZoom}
          role="dialog"
          aria-modal="true"
          aria-label="Xem ảnh phóng to"
        >
          <button
            className="absolute top-4 right-4 md:top-8 md:right-8 z-20 bg-black/60 hover:bg-black/80 backdrop-blur-sm text-white p-2 md:p-4 rounded-full transition-all duration-300 hover:scale-110 shadow-2xl border border-white/10"
            onClick={(e) => {
              e.stopPropagation();
              closeZoom();
            }}
            aria-label="Đóng ảnh"
          >
            <svg
              className="w-4 h-4 md:w-6 md:h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>

          <div className="absolute top-4 left-4 md:top-8 md:left-8 z-20 hidden md:block">
            <div className="text-white/50 text-sm font-medium bg-black/40 backdrop-blur-sm px-4 py-2 rounded-full border border-white/10 font-inter">
              Press ESC to close
            </div>
          </div>

          <div className="relative w-full max-w-6xl h-[60vh] md:h-[80vh]">
            <img
              src={zoomedImage.image}
              alt={`${zoomedImage.name} - Ảnh phóng to`}
              className="w-full h-full object-contain"
              style={{
                animation: "fadeInZoom 0.5s cubic-bezier(0.4, 0, 0.2, 1) forwards",
              }}
            />
          </div>

          <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-20">
            <div className="bg-black/60 backdrop-blur-sm text-white/80 px-2 py-1 md:px-4 md:py-2 rounded-full border border-white/20 flex items-center gap-1 md:gap-2">
              <Info className="w-3.5 h-3.5 text-gold-300" aria-hidden="true" />
              <span className="text-[8px] md:text-sm font-inter">
                Floral decor requires separate package
              </span>
            </div>
          </div>

          <div className="absolute bottom-12 md:bottom-20 left-1/2 transform -translate-x-1/2 z-20 text-white/30 text-[8px] md:text-sm font-inter md:block">
            Click anywhere or press ESC to close
          </div>

          <style>{`
            @keyframes fadeInZoom {
              from {
                opacity: 0;
                transform: scale(0.95);
              }
              to {
                opacity: 1;
                transform: scale(1);
              }
            }
          `}</style>
        </div>
      )}
    </section>
  );
};
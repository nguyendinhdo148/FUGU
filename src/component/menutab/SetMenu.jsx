/* eslint-disable react-hooks/immutability */
import React, { useState, useEffect } from "react";
import { Coffee, X, ZoomIn, ArrowRight } from "lucide-react";
import { SectionHeading } from "../SectionHeading";

export const SetMenu = ({ setMenus }) => {
  const [imageErrors, setImageErrors] = useState({});
  const [loading, setLoading] = useState({});
  const [selectedImage, setSelectedImage] = useState(null);

  // Đảm bảo có đủ 6 menu (nếu thiếu thì tạo thêm)
  const displayMenus = [...setMenus];
  while (displayMenus.length < 6) {
    displayMenus.push({
      id: `placeholder-${displayMenus.length}`,
      name: "Set Menu",
      price: "Liên hệ",
      image: "/setmenu/placeholder.jpg",
      promoTag: "Coming Soon"
    });
  }
  // Chỉ lấy 6 menu đầu tiên
  const menuSets = displayMenus.slice(0, 6);

  const handleImageError = (id) => {
    setImageErrors(prev => ({ ...prev, [id]: true }));
    setLoading(prev => ({ ...prev, [id]: false }));
  };

  const handleImageLoad = (id) => {
    setLoading(prev => ({ ...prev, [id]: false }));
  };

  const handleImageClick = (set) => {
    setSelectedImage(set);
    document.body.style.overflow = "hidden";

    // Ẩn navbar nếu có
    const navbar = document.querySelector("nav");
    if (navbar) navbar.style.display = "none";
  };

  const handleCloseModal = () => {
    setSelectedImage(null);
    document.body.style.overflow = "";

    // Hiện lại navbar
    const navbar = document.querySelector("nav");
    if (navbar) navbar.style.display = "";
  };

  // Xử lý phím ESC để đóng modal
  useEffect(() => {
    const handleEscKey = (event) => {
      if (event.key === 'Escape' && selectedImage) {
        handleCloseModal();
      }
    };

    document.addEventListener('keydown', handleEscKey);
    return () => {
      document.removeEventListener('keydown', handleEscKey);
    };
  }, [selectedImage]);

  // Cleanup khi unmount
  useEffect(() => {
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  return (
    <section id="set-menu" className="relative scroll-mt-24">
      <div className="relative z-10">
        <SectionHeading
          as="h3"
          eyebrow="Culinary Excellence"
          title={
            <>
              Signature <span className="italic text-primary">Set Menu</span>
            </>
          }
          titleClassName="text-3xl md:text-5xl"
        />

        {/* 6 Set Menu - 2 cột trên mobile, 3 cột trên desktop */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 md:gap-6 lg:gap-8">
          {menuSets.map((set, index) => {
            const hasImageError = imageErrors[set.id];
            const isLoading = loading[set.id] !== false;

            return (
              <article
                key={set.id}
                className="reveal group lux-card overflow-hidden p-1.5 md:p-2 transition-all duration-700 hover:-translate-y-1.5 hover:shadow-[0_40px_60px_-34px_rgba(20,14,6,0.55)]"
                style={{ transitionDelay: `${(index % 3) * 90}ms` }}
              >
                {/* Image */}
                <button
                  type="button"
                  className="relative block w-full aspect-[4/5] overflow-hidden rounded-xl bg-secondary cursor-zoom-in"
                  onClick={() => handleImageClick(set)}
                  aria-label={`View ${set.name || "set menu"} ${set.price} full screen`}
                >
                  {isLoading && !hasImageError && (
                    <div className="absolute inset-0 flex items-center justify-center bg-secondary z-10">
                      <div className="h-8 w-8 rounded-full border-t border-primary animate-spin" />
                    </div>
                  )}

                  {!hasImageError && set.image ? (
                    <img
                      src={set.image}
                      alt={set.name || `Set menu ${set.price}`}
                      className="w-full h-full object-cover transition-transform duration-[1.6s] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
                      onLoad={() => handleImageLoad(set.id)}
                      onError={() => handleImageError(set.id)}
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-gold-300 to-gold-700 flex items-center justify-center">
                      <Coffee className="w-12 h-12 lg:w-16 lg:h-16 text-white/50" />
                    </div>
                  )}

                  {set.promoTag && (
                    <span className="absolute top-3 left-3 rounded-full bg-onyx/70 px-3 py-1 text-[9px] lg:text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-200 backdrop-blur-sm">
                      {set.promoTag}
                    </span>
                  )}

                  {/* Hover overlay */}
                  <div className="absolute inset-0 flex items-center justify-center bg-onyx/40 opacity-0 transition-opacity duration-500 group-hover:opacity-100">
                    <span className="flex h-12 w-12 lg:h-14 lg:w-14 items-center justify-center rounded-full border border-white/60 text-white backdrop-blur-sm scale-75 transition-transform duration-500 group-hover:scale-100">
                      <ZoomIn className="w-5 h-5" strokeWidth={1.5} />
                    </span>
                  </div>
                </button>

                {/* Content */}
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 px-2 pt-3 pb-2 md:px-3 md:pt-4 md:pb-3 text-left">
                  <div>
                    <p className="text-[8.5px] md:text-[10px] font-semibold uppercase tracking-[0.3em] text-muted-foreground">
                      {set.name || "Set Menu"} · per pax
                    </p>
                    <p className="mt-1 font-serif text-lg md:text-2xl font-semibold leading-none text-primary">
                      {set.price}
                    </p>
                  </div>

                  <a
                    href="https://zalo.me/0855873979"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 self-start sm:self-auto text-[9px] md:text-[10px] font-semibold uppercase tracking-[0.22em] text-primary border-b border-primary/40 pb-0.5 transition-colors hover:border-primary hover:text-foreground"
                  >
                    Book now
                    <ArrowRight className="w-3 h-3" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>

        {/* Quick Instructions */}
        <div className="text-center mt-8 lg:mt-10 space-y-3">
          <div className="lux-pill">
            <ZoomIn className="w-3.5 h-3.5 text-primary" />
            Click on the set menu image to view it in full screen.
          </div>
          <p className="text-muted-foreground text-[11px] lg:text-xs tracking-wide">
            * Prices exclude 8% VAT.
          </p>
        </div>
      </div>

      {/* Fullscreen Modal - Zoom ảnh */}
      {selectedImage && (
        <div
          className="fixed inset-0 z-[9999] bg-onyx/95 backdrop-blur-sm flex items-center justify-center p-2 md:p-8 animate-fadeIn"
          onClick={handleCloseModal}
          role="dialog"
          aria-modal="true"
        >
          <button
            onClick={handleCloseModal}
            className="absolute top-3 right-3 md:top-6 md:right-6 h-11 w-11 md:h-12 md:w-12 rounded-full border border-gold-200/40 text-gold-100 flex items-center justify-center transition-all duration-500 hover:rotate-90 hover:bg-white/10 z-[10000]"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" strokeWidth={1.5} />
          </button>

          <div
            className="relative w-full h-full max-w-5xl mx-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full h-full flex items-center justify-center">
              <img
                src={selectedImage.image}
                alt={selectedImage.name || `Set menu ${selectedImage.price}`}
                className="max-w-full max-h-full object-contain rounded-lg shadow-2xl ring-1 ring-gold-200/20"
                onError={(e) => {
                  e.target.src = 'https://via.placeholder.com/800x600?text=Menu+Image';
                }}
              />
            </div>
          </div>

          <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 hidden md:block">
            <div className="text-white/50 text-[10px] uppercase tracking-[0.3em] px-4 py-2 rounded-full border border-white/10">
              Press ESC to close
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

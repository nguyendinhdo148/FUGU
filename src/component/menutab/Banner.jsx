import React, { useState, useEffect, useCallback } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export const Banner = ({ bannerImages }) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);

  useEffect(() => {
    if (!isAutoPlaying) return;
    
    const slideInterval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % bannerImages.length);
    }, 4000);
    
    return () => clearInterval(slideInterval);
  }, [bannerImages.length, isAutoPlaying]);

  const goToSlide = useCallback((index) => {
    setCurrentSlide(index);
    setIsAutoPlaying(false);
    setTimeout(() => setIsAutoPlaying(true), 10000);
  }, []);

  const nextSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev + 1) % bannerImages.length);
    setIsAutoPlaying(false);
    setTimeout(() => setIsAutoPlaying(true), 10000);
  }, [bannerImages.length]);

  const prevSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev - 1 + bannerImages.length) % bannerImages.length);
    setIsAutoPlaying(false);
    setTimeout(() => setIsAutoPlaying(true), 10000);
  }, [bannerImages.length]);

  return (
    <div className="reveal relative group">
      <div className="lux-card p-2 md:p-3">
        <div className="relative h-72 md:h-[26rem] lg:h-[520px] rounded-xl md:rounded-[14px] overflow-hidden bg-onyx">
          {bannerImages.map((image, index) => (
            <div
              key={index}
              className={`absolute inset-0 transition-all duration-[1400ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                index === currentSlide
                  ? "opacity-100 scale-100"
                  : "opacity-0 scale-105 pointer-events-none"
              }`}
            >
              <img
                src={image}
                alt={`Featured dish ${index + 1}`}
                className="w-full h-full object-cover"
                loading="lazy"
              />
            </div>
          ))}

          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/10" />
          <div className="pointer-events-none absolute inset-3 md:inset-4 rounded-lg border border-gold-200/20" />

          {/* Navigation */}
          <button
            onClick={prevSlide}
            className="absolute left-4 md:left-6 top-1/2 -translate-y-1/2 w-11 h-11 md:w-12 md:h-12 rounded-full border border-white/40 text-white backdrop-blur-sm flex items-center justify-center transition-all duration-500 md:opacity-0 md:-translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 hover:bg-white hover:text-onyx"
            aria-label="Previous slide"
          >
            <ChevronLeft className="w-5 h-5" strokeWidth={1.5} />
          </button>
          <button
            onClick={nextSlide}
            className="absolute right-4 md:right-6 top-1/2 -translate-y-1/2 w-11 h-11 md:w-12 md:h-12 rounded-full border border-white/40 text-white backdrop-blur-sm flex items-center justify-center transition-all duration-500 md:opacity-0 md:translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 hover:bg-white hover:text-onyx"
            aria-label="Next slide"
          >
            <ChevronRight className="w-5 h-5" strokeWidth={1.5} />
          </button>

          {/* Indicators */}
          <div className="absolute bottom-6 md:bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-2">
            {bannerImages.map((_, index) => (
              <button
                key={index}
                onClick={() => goToSlide(index)}
                className={`h-[2px] rounded-full transition-all duration-700 ${
                  index === currentSlide ? "w-10 bg-gold-200" : "w-4 bg-white/50 hover:bg-white/80"
                }`}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

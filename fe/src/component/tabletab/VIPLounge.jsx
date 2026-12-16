// src/components/menutab/VIPLounge.jsx
import { tr } from "@/lib/i18n";
import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { useMedia, useText } from "../hooks/useSiteData";
import { Rich } from "../Rich";
import { Pause, Play, Check, Info, ChevronLeft, ChevronRight, Phone, X } from "lucide-react";
import { cdn, resize } from "@/lib/cdn";

const DEFAULT_VIP_IMAGES = [1, 2, 3, 4, 5].map((n) => ({ url: cdn(`table_viplounge/${n}.jpg`) }));

export const VIPLounge = () => {
  const media = useMedia("vip-lounge", DEFAULT_VIP_IMAGES);
  const images = useMemo(() => media.map((item) => resize(item.url, "f_auto,q_auto,c_limit,w_1400")), [media]);
  // Remount when the list changes so the slide index can never point past the end.
  return <VIPLoungeView key={images.join("|")} vipLoungeImages={images} />;
};

const VIPLoungeView = ({ vipLoungeImages }) => {
  const text = useText();
  const [selectedImage, setSelectedImage] = useState(0);
  const [zoomedImage, setZoomedImage] = useState(null);
  const [autoSlide, setAutoSlide] = useState(true);

  const vipLoungeDetails = {
    name: tr("Maxim Saigon VIP Private Lounge"),
    capacity: tr("20-30 persons"),
    description:
      "Exclusive private space for VIP events and special occasions at Maxim Saigon. Sophisticated ambiance with premium amenities.",
    features: [
      tr("Exclusive Private Space"),
      tr("Premium Sound System"),
      tr("4K Screen (Smart TV 100inch)"),
      tr("Dedicated VIP Service"),
      tr("Sophisticated Ambiance"),
      tr("Climate Control"),
    ],
    amenities: [
      "VIP Welcome Service",
      tr("Premium Sound System"),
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

  const pick = (i) => {
    setSelectedImage(i);
    setAutoSlide(false);
  };

  return (
    <section className="svip" itemScope itemType="https://schema.org/Accommodation" aria-label={tr("Maxim Saigon VIP Private Lounge")}>
      {/* SEO: Hidden semantic info */}
      <meta itemProp="name" content="Maxim Saigon VIP Private Lounge" />
      <meta itemProp="description" content={seoDescription} />
      <meta itemProp="occupancy" content="20-30" />
      <meta itemProp="floorLevel" content="2" />
      <meta itemProp="amenityFeature" content="Private Space, Sound System, 4K Screen, VIP Service" />

      <header className="svip-head">
        <h3 className="svip-title" itemProp="name">
          <Rich text={text("home.vip.title")} />
        </h3>
        <span className="stbl-chip soft-inset">{text("home.vip.badge")}</span>
      </header>

      <div className="svip-grid">
        {/* ==================== Gallery ==================== */}
        <div className="svip-gallery soft-raised">
          <figure className="svip-photo" itemProp="image" itemScope itemType="https://schema.org/ImageObject">
            <button type="button" className="svip-photo-hit" onClick={() => handleImageClick(selectedImage)} aria-label={tr("Zoom photo")}>
              {vipLoungeImages.map((src, i) => (
                <img
                  key={src}
                  src={src}
                  alt={i === selectedImage ? `${tr("Maxim Saigon VIP Private Lounge")} ${i + 1}` : ""}
                  className={i === selectedImage ? "is-on" : ""}
                  loading="lazy"
                  decoding="async"
                />
              ))}
            </button>
            <meta itemProp="name" content="Maxim Saigon VIP Private Lounge - Phòng VIP tầng 2" />
            <meta itemProp="caption" content={seoDescription} />

            <figcaption className="svip-caption">
              <span>{tr(vipLoungeDetails.name)}</span>
              <small>
                {selectedImage + 1} / {vipLoungeImages.length}
              </small>
            </figcaption>

            <button type="button" onClick={handlePrev} className="svip-nav is-prev soft-raised-sm soft-btn" aria-label={tr("Ảnh trước")}>
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button type="button" onClick={handleNext} className="svip-nav is-next soft-raised-sm soft-btn" aria-label={tr("Ảnh tiếp theo")}>
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setAutoSlide(!autoSlide)}
              className="svip-play soft-raised-sm soft-btn"
              title={tr(autoSlide ? "Pause slideshow" : "Play slideshow")}
              aria-label={tr(autoSlide ? "Pause slideshow" : "Play slideshow")}
            >
              {autoSlide ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>
          </figure>

          <div className="svip-thumbs">
            {vipLoungeImages.map((image, index) => (
              <button
                key={index}
                type="button"
                onClick={() => pick(index)}
                className={`svip-thumb ${selectedImage === index ? "is-active soft-raised-sm" : "soft-inset"}`}
                aria-label={tr("View photo {n}", { n: index + 1 })}
                aria-pressed={selectedImage === index}
              >
                <img src={image} alt="" loading="lazy" decoding="async" />
              </button>
            ))}
          </div>
        </div>

        {/* ==================== Details ==================== */}
        <div className="svip-side">
          <article className="svip-card soft-raised">
            <p className="svip-sub" itemProp="description">
              {text("home.vip.description")}
            </p>
            <div className="svip-stats">
              {[
                ["20-30", tr("Persons")],
                [tr("2F"), tr("Floor")],
                [tr("Private"), tr("Access")],
              ].map(([value, label]) => (
                <div key={label} className="svip-stat soft-inset">
                  <strong>{tr(value)}</strong>
                  <span>{tr(label)}</span>
                </div>
              ))}
            </div>

            <h5 className="stbl-label">{tr("Features")}</h5>
            <ul className="svip-feats" aria-label={tr("Tiện ích VIP Lounge")}>
              {vipLoungeDetails.features.map((feature) => (
                <li key={feature} className="svip-feat soft-inset">
                  <Check className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
                  <span>{tr(feature)}</span>
                </li>
              ))}
            </ul>

            <aside className="stbl-note soft-inset">
              <p>
                <span>{tr("Decoration notice:")}</span> {tr("Floral decorations shown are for demonstration only. Actual decorations require purchasing a decor package.")}
              </p>
            </aside>

            <Link to="/booking" className="svip-cta soft-primary soft-btn" aria-label={tr("Liên hệ đặt Maxim Saigon VIP Private Lounge")}>
              <Phone className="h-4 w-4" aria-hidden="true" />
              <span>{tr("Contact for VIP Lounge")}</span>
            </Link>
          </article>
        </div>
      </div>

      {/* ==================== Zoom ==================== */}
      {zoomedImage && (
        <div className="admin-soft smo-view" onClick={closeZoom} role="dialog" aria-modal="true" aria-label={tr("Xem ảnh phóng to")}>
          <div className="smo-stage">
            <img src={zoomedImage.image} alt={tr(zoomedImage.name)} className="svip-zoom-img" onClick={(e) => e.stopPropagation()} />
          </div>
          <div className="smo-bar soft-raised" onClick={(e) => e.stopPropagation()}>
            <span className="svip-zoom-note">
              <Info className="h-3.5 w-3.5" aria-hidden="true" /> {tr("Floral decor requires a separate package")}
            </span>
            <span className="smo-sep" aria-hidden="true" />
            <button type="button" autoFocus onClick={closeZoom} className="smo-btn soft-raised-sm soft-btn" aria-label={tr("Đóng ảnh")}>
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
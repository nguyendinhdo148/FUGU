// src/components/menutab/TableInfo.jsx
import React, { useRef, useState } from "react";
import { Camera, Loader2 } from "lucide-react";
import { getTableTypeLabel } from "./tableData";

/** "VIP 3.3" → { label: "VIP", number: "3.3" }; "A4" → { label: "Table", number: "A4" }. */
const splitName = (table) => {
  const m = table.name.match(/^(VIP|Room|Private)\s+(.+)$/i);
  if (m) return { label: m[1], number: m[2] };
  return { label: table.type === "private-room" ? "Room" : "Table", number: table.name };
};

/** Round gold-ringed badge, echoing the round tables on the floor plan. */
const TableMedallion = ({ table }) => {
  const { label, number } = splitName(table);
  return (
    <div
      aria-hidden="true"
      className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-gold-200 via-primary to-gold-300 p-[2px] shadow-[0_10px_24px_-10px_rgba(150,110,40,0.7)] md:h-[72px] md:w-[72px]"
    >
      <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-[radial-gradient(circle_at_50%_35%,#2a241c,#0f0c08)] ring-1 ring-inset ring-gold-200/30">
        <span className="text-[7px] font-semibold uppercase leading-none tracking-[0.3em] text-gold-200/80 md:text-[8px]">{label}</span>
        <span className="mt-0.5 whitespace-nowrap font-serif text-lg font-semibold leading-none text-gold-100 md:text-2xl">{number}</span>
      </div>
    </div>
  );
};

export const TableInfo = ({
  selectedTable,
  tableImages,
  handleImageClick,
  setSelectedTable,
  canEdit = false,
  onChangeImage,
}) => {
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !onChangeImage) return;
    setUploading(true);
    setUploadError("");
    try {
      await onChangeImage(selectedTable, file);
    } catch (err) {
      setUploadError(err.message);
    } finally {
      setUploading(false);
    }
  };

  // SEO: Tạo alt text mô tả chi tiết
  const imageAlt = `Maxim Sài Gòn - ${
    selectedTable.type === "private-room" ? "Private Room" : "Table"
  } ${selectedTable.name} - ${getTableTypeLabel(selectedTable.type)} - Sức chứa ${
    selectedTable.capacity
  }`;

  // SEO: Mô tả chi tiết cho search engine
  const seoDescription =
    selectedTable.description ||
    `Không gian ${getTableTypeLabel(selectedTable.type).toLowerCase()} tại Maxim Sài Gòn - Nhà hàng Á Âu & Bar tại Quận 1. Sức chứa ${selectedTable.capacity}.`;

  return (
    <article
      className="stbl-info soft-raised animate-rise"
      itemScope
      itemType="https://schema.org/SeatingCapacity"
      aria-label={`Thông tin ${selectedTable.name} tại Maxim Sài Gòn`}
    >
      {/* SEO: Hidden semantic info */}
      <meta itemProp="name" content={`Table ${selectedTable.name} - Maxim Sài Gòn`} />
      <meta itemProp="description" content={seoDescription} />
      <meta itemProp="numberOfSeats" content={selectedTable.capacity} />

      <div className="stbl-info-grid">
        {/* ==================== Image Section ==================== */}
        <div className="stbl-info-media">
          <figure
            className="stbl-photo soft-inset group"
            onClick={() => handleImageClick(selectedTable)}
            itemProp="image"
            itemScope
            itemType="https://schema.org/ImageObject"
          >
            <div className="stbl-photo-frame">
              <img
                src={tableImages[selectedTable.id] || "/tables/default.jpg"}
                alt={imageAlt}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                loading="lazy"
                decoding="async"
                width="640"
                height="360"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = "/tables/default.jpg";
                }}
              />

              {/* SEO: hidden image metadata */}
              <meta itemProp="name" content={imageAlt} />
              <meta itemProp="caption" content={seoDescription} />

              <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <span className="bg-black/60 text-white text-xs px-2 py-1 rounded-full">
                  Click to zoom
                </span>
              </div>

              {canEdit && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    fileRef.current?.click();
                  }}
                  disabled={uploading}
                  className="absolute bottom-2 right-2 z-10 inline-flex items-center gap-1.5 rounded-full bg-black/70 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur transition hover:bg-black/85 disabled:opacity-70"
                >
                  {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5" />}
                  {uploading ? "Đang tải…" : "Đổi ảnh"}
                </button>
              )}

              <div className="absolute top-2 left-2">
                <span className="stbl-photo-tag">
                  {getTableTypeLabel(selectedTable.type)}
                </span>
              </div>
            </div>
          </figure>
          {canEdit && (
            <>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleFile} />
              {uploadError && <p className="mt-2 text-xs text-red-600">{uploadError}</p>}
            </>
          )}
        </div>

        {/* ==================== Details Section ==================== */}
        <div className="stbl-info-body">
          {/* Header */}
          <header className="stbl-info-head">
            <div className="flex min-w-0 items-center gap-3 md:gap-4">
              <TableMedallion table={selectedTable} />
              <div>
                <h4
                  className="stbl-info-title"
                  itemProp="name"
                >
                  {selectedTable.type === "private-room" ? "Private Room" : "Table"}{" "}
                  {selectedTable.name}
                </h4>
                <div className="stbl-chips">
                  <span className="stbl-chip soft-inset">
                    {getTableTypeLabel(selectedTable.type)}
                  </span>
                  <span className="stbl-chip soft-inset">
                    {selectedTable.capacity}
                  </span>
                </div>
              </div>
            </div>
            <button
              onClick={() => setSelectedTable(null)}
              className="stbl-close soft-raised-sm soft-btn"
              aria-label="Đóng thông tin bàn"
              title="Đóng"
            >
              <svg
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </header>

          {/* Description */}
          <div>
            <p
              className="stbl-desc"
              itemProp="description"
            >
              {selectedTable.description ||
                "Comfortable seating area with excellent ambiance at Maxim Sài Gòn."}
            </p>
          </div>

          {/* Important Note */}
          <aside
            className="stbl-note soft-inset"
            aria-label="Lưu ý quan trọng"
          >
            <p>
              <span className="font-medium">Note:</span>{" "}
              {selectedTable.note?.replace(/^Note:\s*/i, "") ||
                "Floral decorations shown are for demonstration only. Actual decorations require purchasing a decor package."}
            </p>
          </aside>

          {/* Features */}
          <section aria-label="Tiện ích của bàn">
            <h5 className="stbl-label">Features</h5>
            <ul className="stbl-feats">
              {selectedTable.type === "private-room" ? (
                <>
                  <li className="stbl-feat soft-raised-sm">
                    Private Space
                  </li>
                  <li className="stbl-feat soft-raised-sm">
                    Sound System
                  </li>
                  <li className="stbl-feat soft-raised-sm">
                    VIP Service
                  </li>
                  <li className="stbl-feat soft-raised-sm">
                    Exclusive
                  </li>
                </>
              ) : selectedTable.type === "vip" ? (
                <>
                  <li className="stbl-feat soft-raised-sm">
                    Premium
                  </li>
                  <li className="stbl-feat soft-raised-sm">
                    Best View
                  </li>
                  <li className="stbl-feat soft-raised-sm">
                    Priority
                  </li>
                  <li className="stbl-feat soft-raised-sm">
                    Center Spot
                  </li>
                </>
              ) : (
                <>
                  <li className="stbl-feat soft-raised-sm">
                    Comfortable
                  </li>
                  <li className="stbl-feat soft-raised-sm">
                    Good Lighting
                  </li>
                  <li className="stbl-feat soft-raised-sm">
                    Good Acoustics
                  </li>
                  <li className="stbl-feat soft-raised-sm">
                    Easy Access
                  </li>
                </>
              )}
            </ul>
          </section>
        </div>
      </div>
    </article>
  );
};
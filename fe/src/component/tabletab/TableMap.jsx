// src/components/menutab/TableMap.jsx
import { tr } from "@/lib/i18n";
import React from "react";
import { getTableColor } from "./tableData";
import { cdn } from "@/lib/cdn";

// Seats are placed by their centre and sized in % of the map, so they stay on the drawn tables at any width.
const seatAt = ({ at }) => ({ left: `${at.x}%`, top: `${at.y}%` });

export const TableMap = ({
  tableData,
  selectedTable,
  hoveredTable,
  handleTableClick,
  setHoveredTable = () => {},
  // Booking mode: tables become seats that can be picked, like a cinema.
  bookedIds,
  selectedIds,
  compact = false, // booking form: no outer card / big bottom gap
}) => {
  const bookingMode = Boolean(bookedIds);

  const bookingClasses = (id) => {
    if (bookedIds?.has(id)) {
      return "bg-neutral-900 border-neutral-950 text-neutral-500 opacity-90 cursor-not-allowed hover:scale-110";
    }
    if (selectedIds?.has(id)) {
      return "bg-gradient-to-br from-gold-200 via-gold-400 to-gold-600 border-white text-onyx ring-2 md:ring-[3px] ring-gold-300 ring-offset-2 ring-offset-white/40 scale-125 z-20 shadow-2xl";
    }
    return "bg-white border-gold-400 text-onyx hover:bg-gold-50";
  };

  // SEO: Đếm số bàn để tạo description động
  const totalTables = tableData.filter((t) => t.type !== "restroom").length;
  const roomCount = tableData.filter((t) => t.type === "private-room").length;
  const vipCount = tableData.filter((t) => t.type === "vip").length;

  const mapDescription = `Sơ đồ bàn Maxim Sài Gòn - Nhà hàng Á Âu & Bar tại 13-15-17 Đồng Khởi, Quận 1. ${totalTables} bàn, ${vipCount} khu VIP, ${roomCount} phòng riêng. Đặt bàn: 085 587 3979`;

  return (
    <div className={compact ? "mb-3" : "stbl-mapwrap"}>
      <section
        className={compact ? "soft-inset rounded-[18px] p-1.5 md:p-2.5" : "reveal stbl-map soft-raised"}
        itemScope
        itemType="https://schema.org/Map"
        aria-label={tr("Sơ đồ bàn Maxim Sài Gòn")}
      >
        {/* SEO: Hidden semantic info */}
        <meta itemProp="name" content="Sơ đồ bàn Maxim Sài Gòn" />
        <meta itemProp="description" content={mapDescription} />
        <meta itemProp="mapType" content="Seating plan" />

        {/* SEO: Hidden H2 cho outline (không hiển thị, screen reader vẫn đọc) */}
        <h2 className="sr-only">
          {tr("Sơ đồ bàn Maxim Sài Gòn - Nhà hàng Á Âu & Bar tại Quận 1, Sài Gòn")}
        </h2>

        <div className="relative w-full overflow-auto">
          <div className="tmap relative mx-auto w-full max-w-[1200px] aspect-[16/9]">
            {/* ==================== Background Image ==================== */}
            <figure
              className="absolute inset-0 rounded-xl overflow-hidden"
              itemProp="image"
              itemScope
              itemType="https://schema.org/ImageObject"
            >
              <img
                src={cdn("minimap/1.jpg")}
                alt={tr("Sơ đồ bàn nhà hàng Maxim Sài Gòn - Nhà hàng Á Âu & Bar tại Quận 1")}
                className="w-full h-full object-cover"
                loading="lazy"
                decoding="async"
                width="1200"
                height="675"
              />
              {/* SEO: hidden image metadata */}
              <meta itemProp="name" content="Sơ đồ bàn Maxim Sài Gòn" />
              <meta itemProp="caption" content={mapDescription} />

              {/* Overlay làm mờ */}
              <div
                className="absolute inset-0 bg-gradient-to-t from-black/5 to-transparent"
                aria-hidden="true"
              ></div>
            </figure>

            {/* ==================== Tables Overlay ==================== */}
            <div className="absolute inset-0">
              {/* Restrooms (non-clickable) */}
              {tableData
                .filter((table) => table.type === "restroom")
                .map((table) => (
                  <div
                    key={table.id}
                    style={seatAt(table)}
                    className="tmap-wc opacity-90 pointer-events-none drop-shadow-lg"
                    role="img"
                    aria-label={`${table.name} - Maxim Saigon`}
                  >
                    <span aria-hidden="true">{table.icon}</span>
                    <div className="tmap-wc-label font-semibold text-foreground bg-card/90 backdrop-blur rounded-full shadow-sm font-inter border border-primary/20">
                      {table.name}
                    </div>
                  </div>
                ))}

              {/* Clickable Tables */}
              {tableData
                .filter((table) => table.type !== "restroom")
                .map((table, index) => {
                  const live = !(bookingMode && bookedIds.has(table.id)) && selectedTable?.id !== table.id && !selectedIds?.has(table.id);
                  const typeLabel =
                    table.type === "private-room"
                      ? tr("Private Room")
                      : table.type === "vip"
                      ? tr("VIP Table")
                      : tr("Regular Table");

                  return (
                    <button
                      type="button"
                      key={table.id}
                      onClick={() => handleTableClick(table)}
                      onMouseEnter={() => setHoveredTable(table.id)}
                      onMouseLeave={() => setHoveredTable(null)}
                      style={{ ...seatAt(table), "--pulse-delay": `${((index * 7) % 13) * 0.46}s` }}
                      className={`tmap-seat ${live ? "is-live" : ""} rounded-full flex items-center justify-center transition-all duration-500 hover:scale-125 hover:z-10 ${
                        bookingMode ? bookingClasses(table.id) : `${getTableColor(table.type)} text-white`
                      } border md:border-2 shadow-md md:shadow-xl ${
                        bookingMode
                          ? selectedTable?.id === table.id && !selectedIds?.has(table.id)
                            ? "ring-2 ring-primary ring-offset-2"
                            : ""
                          : selectedTable?.id === table.id
                          ? "ring-2 md:ring-[3px] ring-gold-200 ring-offset-2 ring-offset-black/20 scale-125 z-20 shadow-2xl"
                          : hoveredTable === table.id
                          ? "ring-1 md:ring-2 ring-gold-200/70 shadow-xl"
                          : ""
                      }`}
                      aria-label={`${table.name} - ${typeLabel}${
                        bookingMode ? ` - ${tr(bookedIds.has(table.id) ? "Booked" : selectedIds?.has(table.id) ? "Selected" : "Available")}` : ""
                      } - Maxim Saigon`}
                      aria-pressed={bookingMode ? Boolean(selectedIds?.has(table.id)) : undefined}
                      title={`${table.name} - ${typeLabel}`}
                    >
                      <span
                        className={`tmap-seat-label font-bold font-inter leading-none whitespace-nowrap ${
                          bookingMode && bookedIds.has(table.id) ? "line-through" : ""
                        }`}
                      >
                        {table.name}
                      </span>
                    </button>
                  );
                })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
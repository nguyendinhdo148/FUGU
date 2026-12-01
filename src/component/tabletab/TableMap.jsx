// src/components/menutab/TableMap.jsx
import React from "react";
import { getTableColor } from "./tableData";

export const TableMap = ({
  tableData,
  selectedTable,
  hoveredTable,
  handleTableClick,
  setHoveredTable,
}) => {
  // SEO: Đếm số bàn để tạo description động
  const totalTables = tableData.filter((t) => t.type !== "restroom").length;
  const roomCount = tableData.filter((t) => t.type === "private-room").length;
  const vipCount = tableData.filter((t) => t.type === "vip").length;

  const mapDescription = `Sơ đồ bàn Maxim Sài Gòn - Nhà hàng Á Âu & Bar tại 13-15-17 Đồng Khởi, Quận 1. ${totalTables} bàn, ${vipCount} khu VIP, ${roomCount} phòng riêng. Đặt bàn: 085 587 3979`;

  return (
    <div className="mb-8 md:mb-10">
      <section
        className="reveal lux-card p-2 md:p-4"
        itemScope
        itemType="https://schema.org/Map"
        aria-label="Sơ đồ bàn Maxim Sài Gòn"
      >
        {/* SEO: Hidden semantic info */}
        <meta itemProp="name" content="Sơ đồ bàn Maxim Sài Gòn" />
        <meta itemProp="description" content={mapDescription} />
        <meta itemProp="mapType" content="Seating plan" />

        {/* SEO: Hidden H2 cho outline (không hiển thị, screen reader vẫn đọc) */}
        <h2 className="sr-only">
          Sơ đồ bàn Maxim Sài Gòn - Nhà hàng Á Âu & Bar tại Quận 1, Sài Gòn
        </h2>

        <div className="relative w-full overflow-auto">
          <div className="relative mx-auto w-full max-w-[1200px] aspect-[16/9]">
            {/* ==================== Background Image ==================== */}
            <figure
              className="absolute inset-0 rounded-xl overflow-hidden"
              itemProp="image"
              itemScope
              itemType="https://schema.org/ImageObject"
            >
              <img
                src="/minimap/1.jpg"
                alt="Sơ đồ bàn nhà hàng Maxim Sài Gòn - Nhà hàng Á Âu & Bar tại Quận 1"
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
                    style={table.position}
                    className="absolute text-3xl md:text-4xl opacity-90 pointer-events-none drop-shadow-lg"
                    role="img"
                    aria-label={`${table.name} - Maxim Sài Gòn`}
                  >
                    <span aria-hidden="true">{table.icon}</span>
                    <div className="absolute -bottom-7 left-1/2 transform -translate-x-1/2 whitespace-nowrap text-xs md:text-sm font-semibold text-foreground bg-card/90 backdrop-blur px-3 py-1.5 rounded-full shadow-sm font-inter border border-primary/20">
                      {table.name}
                    </div>
                  </div>
                ))}

              {/* Clickable Tables */}
              {tableData
                .filter((table) => table.type !== "restroom")
                .map((table) => {
                  const typeLabel =
                    table.type === "private-room"
                      ? "Phòng riêng"
                      : table.type === "vip"
                      ? "Bàn VIP"
                      : "Bàn thường";

                  return (
                    <button
                      key={table.id}
                      onClick={() => handleTableClick(table)}
                      onMouseEnter={() => setHoveredTable(table.id)}
                      onMouseLeave={() => setHoveredTable(null)}
                      style={table.position}
                      className={`absolute w-8 h-8 md:w-10 md:h-10 lg:w-12 lg:h-12 rounded-full flex items-center justify-center transition-all duration-500 transform hover:scale-125 hover:z-10 ${getTableColor(
                        table.type
                      )} border-2 shadow-lg md:shadow-xl ${
                        selectedTable?.id === table.id
                          ? "ring-2 md:ring-[3px] ring-gold-200 ring-offset-2 ring-offset-black/20 scale-125 z-20 shadow-2xl"
                          : hoveredTable === table.id
                          ? "ring-1 md:ring-2 ring-gold-200/70 shadow-xl"
                          : ""
                      }`}
                      aria-label={`${table.name} - ${typeLabel} - Maxim Sài Gòn`}
                      title={`${table.name} - ${typeLabel}`}
                    >
                      <span className="text-white font-bold text-xs md:text-sm font-inter">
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
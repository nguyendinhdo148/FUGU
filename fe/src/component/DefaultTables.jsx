// src/components/menutab/Table.jsx
import { tr } from "@/lib/i18n";
import React, { useState, useEffect } from "react";
import { TableMap } from "./tabletab/TableMap";
import { TableInfo } from "./tabletab/TableInfo";
import { ZoomModal } from "./tabletab/ZoomModal";
import { VIPLounge } from "./tabletab/VIPLounge";
import { tableData } from "./tabletab/tableData";
import { useTableImages } from "./tabletab/useTableImages";
import { MousePointerClick } from "lucide-react";
import { SectionHeading } from "./SectionHeading";
import { useText } from "./hooks/useSiteData";
import { Rich } from "./Rich";
import "@/css/admin-soft.css";

export const Table = () => {
  const text = useText();
  const [selectedTable, setSelectedTable] = useState(null);
  const [hoveredTable, setHoveredTable] = useState(null);
  const [zoomedImage, setZoomedImage] = useState(null);
  const [activeFloor, setActiveFloor] = useState("ground"); // "ground" | "vip"

  const { images: tableImages } = useTableImages();

  const handleTableClick = (table) => {
    if (table.type === "restroom") return;
    setSelectedTable(selectedTable?.id === table.id ? null : table);
  };

  const handleImageClick = (table) => {
    setZoomedImage(table);
  };

  const closeZoom = () => {
    setZoomedImage(null);
  };

  // Handle ESC key press to close zoom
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
      id="table"
      className="py-14 md:py-20 px-4 md:px-6 scroll-mt-24"
      itemScope
      itemType="https://schema.org/Place"
      aria-label={tr("Maxim Saigon Table Map")}
    >
      {/* SEO: Hidden semantic info */}
      <meta
        itemProp="name"
        content="Maxim Saigon Table Map - Sơ đồ bàn nhà hàng Á Âu"
      />
      <meta
        itemProp="description"
        content="Sơ đồ bàn Maxim Saigon - Nhà hàng Á Âu & Bar tại 13-15-17 Đồng Khởi, Quận 1, Sài Gòn. Tầng trệt và VIP Lounge tầng 2. Đặt bàn: 085 587 3979"
      />

      {/* ==================== Header ==================== */}
      <SectionHeading
        eyebrow={text("home.tables.eyebrow")}
        title={<Rich text={text("home.tables.title")} />}
        titleProps={{ itemProp: "name" }}
        titleClassName="text-3xl md:text-5xl"
        className="mb-6 md:mb-8"
      />

      <div className="admin-soft stbl max-w-7xl mx-auto">
        {/* ==================== Floor Selection Tabs ==================== */}
        <div className="stbl-bar">
          <div className="stbl-tabs soft-well" role="tablist">
            {[
              { id: "ground", label: tr("Ground Floor") },
              { id: "vip", label: tr("VIP Lounge (2F)") },
            ].map((floor) => (
              <button
                key={floor.id}
                onClick={() => {
                  setActiveFloor(floor.id);
                  setSelectedTable(null);
                }}
                role="tab"
                aria-selected={activeFloor === floor.id}
                aria-controls={`panel-${floor.id}`}
                className={`stbl-tab ${activeFloor === floor.id ? "is-active soft-raised-sm" : ""}`}
              >
                {tr(floor.label)}
              </button>
            ))}
          </div>
        </div>

        {/* ==================== Instruction Message ==================== */}
        {activeFloor === "ground" && !selectedTable && (
          <p className="stbl-hint soft-inset animate-fadeIn" role="status">
            <MousePointerClick className="h-3.5 w-3.5" aria-hidden="true" />
            {tr("Tap a table to view details")}
          </p>
        )}

        {/* ==================== Ground Floor Map ==================== */}
        {activeFloor === "ground" && (
          <div
            id="panel-ground"
            role="tabpanel"
            aria-label={tr("Ground Floor Map")}
          >
            <TableMap
              tableData={tableData}
              selectedTable={selectedTable}
              hoveredTable={hoveredTable}
              handleTableClick={handleTableClick}
              setHoveredTable={setHoveredTable}
            />

            {selectedTable && (
              <TableInfo
                selectedTable={selectedTable}
                tableImages={tableImages}
                handleImageClick={handleImageClick}
                setSelectedTable={setSelectedTable}
              />
            )}

            {zoomedImage && (
              <ZoomModal
                zoomedImage={zoomedImage}
                tableImages={tableImages}
                closeZoom={closeZoom}
              />
            )}
          </div>
        )}

        {/* ==================== VIP Lounge (2nd Floor) ==================== */}
        {activeFloor === "vip" && (
          <div id="panel-vip" role="tabpanel" aria-label={tr("VIP Lounge Floor")}>
            <VIPLounge />
          </div>
        )}
      </div>
    </section>
  );
};
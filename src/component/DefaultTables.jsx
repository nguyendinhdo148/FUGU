// src/components/menutab/Table.jsx
import React, { useState, useEffect } from "react";
import { TableMap } from "./tabletab/TableMap";
import { TableInfo } from "./tabletab/TableInfo";
import { ZoomModal } from "./tabletab/ZoomModal";
import { VIPLounge } from "./tabletab/VIPLounge";
import { tableData, tableImages } from "./tabletab/tableData";
import { MousePointerClick } from "lucide-react";
import { SectionHeading } from "./SectionHeading";

export const Table = () => {
  const [selectedTable, setSelectedTable] = useState(null);
  const [hoveredTable, setHoveredTable] = useState(null);
  const [zoomedImage, setZoomedImage] = useState(null);
  const [activeFloor, setActiveFloor] = useState("ground"); // "ground" | "vip"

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
      aria-label="Maxim Saigon Table Map - Sơ đồ bàn nhà hàng Á Âu tại Sài Gòn"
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
        eyebrow="Restaurant Floor Plan"
        title={
          <>
            Maxim Saigon <span className="italic text-primary">Table Map</span>
          </>
        }
        titleProps={{ itemProp: "name" }}
      />

      <div className="max-w-7xl mx-auto">
        {/* ==================== Floor Selection Tabs ==================== */}
        <div className="flex justify-center mb-6">
          <div className="lux-segment" role="tablist">
            {[
              { id: "ground", label: "Ground Floor" },
              { id: "vip", label: "VIP Lounge (2F)" },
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
                data-active={activeFloor === floor.id}
                className="lux-segment-item"
              >
                {floor.label}
              </button>
            ))}
          </div>
        </div>

        {/* ==================== Instruction Message ==================== */}
        {activeFloor === "ground" && !selectedTable && (
          <div className="mb-6 text-center animate-fadeIn" role="status">
            <div className="lux-pill">
              <MousePointerClick className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
              <p>Click a table on the mini map to view details.</p>
            </div>
          </div>
        )}

        {/* ==================== Ground Floor Map ==================== */}
        {activeFloor === "ground" && (
          <div
            id="panel-ground"
            role="tabpanel"
            aria-label="Ground Floor Map"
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
          <div id="panel-vip" role="tabpanel" aria-label="VIP Lounge Floor">
            <VIPLounge />
          </div>
        )}
      </div>
    </section>
  );
};
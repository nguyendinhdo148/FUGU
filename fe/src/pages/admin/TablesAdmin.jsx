import { useEffect, useRef, useState } from "react";
import { Crown, MousePointerClick } from "lucide-react";
import { TableMap } from "@/component/tabletab/TableMap";
import { TableInfo } from "@/component/tabletab/TableInfo";
import { ZoomModal } from "@/component/tabletab/ZoomModal";
import { tableData } from "@/component/tabletab/tableData";
import { useTableImages } from "@/component/tabletab/useTableImages";
import { useReveal } from "@/component/hooks/useReveal";
import { VIP_LOUNGE_TABLE } from "@/lib/tables";
import { PageHeader, useToast } from "@/component/admin/ui";

// TableInfo labels types it knows; show the 2F lounge as a private room.
const LOUNGE = { ...VIP_LOUNGE_TABLE, type: "private-room" };

export default function TablesAdmin() {
  useReveal();
  const toast = useToast();
  const { images, saveImage } = useTableImages();
  const [selected, setSelected] = useState(null);
  const [hovered, setHovered] = useState(null);
  const [zoomed, setZoomed] = useState(null);
  const infoRef = useRef(null);

  // Bring the photo panel into view when a table is picked.
  useEffect(() => {
    if (selected) infoRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [selected]);

  useEffect(() => {
    if (!zoomed) return undefined;
    const onKey = (e) => e.key === "Escape" && setZoomed(null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [zoomed]);

  const select = (table) => {
    if (table.type === "restroom") return;
    setSelected((current) => (current?.id === table.id ? null : table));
  };

  const changeImage = async (table, file) => {
    await saveImage(table, file);
    toast(`Đã đổi ảnh ${table.name}`);
  };

  return (
    <>
      <PageHeader
        title="Sơ đồ bàn"
        description="Bấm vào một bàn để xem ảnh, rồi bấm “Đổi ảnh” để thay. Ảnh mới hiển thị trên trang web và trang đặt bàn."
      />

      <div className="mb-4 flex justify-center">
        <div className="lux-pill">
          <MousePointerClick className="h-3.5 w-3.5 text-primary" />
          Bấm vào bàn trên sơ đồ để chỉnh ảnh
        </div>
      </div>

      <TableMap
        tableData={tableData}
        selectedTable={selected}
        hoveredTable={hovered}
        handleTableClick={select}
        setHoveredTable={setHovered}
      />

      <button
        type="button"
        onClick={() => select(LOUNGE)}
        className={`-mt-4 md:-mt-6 mb-6 flex w-full items-center gap-4 rounded-2xl border p-3 text-left transition ${
          selected?.id === LOUNGE.id ? "border-primary bg-primary/10" : "border-border bg-card hover:border-primary/50"
        }`}
      >
        <img src={images.VIP_LOUNGE} alt="" className="h-14 w-20 rounded-lg object-cover" />
        <span className="flex-1">
          <span className="flex items-center gap-2 font-medium">
            <Crown className="h-4 w-4 text-primary" /> VIP Lounge · Tầng 2
          </span>
          <span className="text-xs text-muted-foreground">Không nằm trên sơ đồ tầng trệt · bấm để đổi ảnh</span>
        </span>
      </button>

      <div ref={infoRef} />
      {selected && (
        <TableInfo
          key={selected.id}
          selectedTable={selected}
          tableImages={images}
          handleImageClick={setZoomed}
          setSelectedTable={setSelected}
          canEdit
          onChangeImage={changeImage}
        />
      )}

      {zoomed && <ZoomModal zoomedImage={zoomed} tableImages={images} closeZoom={() => setZoomed(null)} />}
    </>
  );
}

import { useCallback, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { invalidateMedia, useMedia } from "@/component/hooks/useSiteData";
import { tableImages as staticTableImages, tablePhoto } from "./tableData";

const NONE = [];

const BASE_IMAGES = { ...staticTableImages, VIP_LOUNGE: tablePhoto("VIP_LOUNGE") };

/**
 * Table photos: bundled defaults, overridden by images uploaded in the admin
 * (media section "table", meta.tableId). `saveImage` lets staff replace a photo in place.
 */
export const useTableImages = () => {
  const media = useMedia("table", NONE);
  const [saved, setSaved] = useState({}); // tableId -> media record created/updated this session

  const records = useMemo(() => {
    const fromApi = Object.fromEntries(
      media.filter((item) => item.meta?.tableId).map((item) => [item.meta.tableId.trim(), item])
    );
    return { ...fromApi, ...saved };
  }, [media, saved]);

  const images = useMemo(
    () => ({
      ...BASE_IMAGES,
      ...Object.fromEntries(Object.entries(records).map(([id, record]) => [id, record.url])),
    }),
    [records]
  );

  const saveImage = useCallback(
    async (table, file) => {
      const existing = records[table.id];
      const form = new FormData();
      let record;
      if (existing) {
        form.append("file", file);
        form.append("active", "true");
        record = (await api(`/media/${existing.id}`, { method: "PATCH", body: form })).item;
      } else {
        form.append("section", "table");
        form.append("alt", `Maxim Saigon – ${table.name}`);
        form.append("meta", JSON.stringify({ tableId: table.id }));
        form.append("files", file);
        record = (await api("/media", { method: "POST", body: form })).items[0];
      }
      invalidateMedia("table");
      setSaved((prev) => ({ ...prev, [table.id]: record }));
      return record.url;
    },
    [records]
  );

  return { images, saveImage };
};

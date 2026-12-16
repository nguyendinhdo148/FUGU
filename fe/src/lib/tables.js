import { tableData } from "@/component/tabletab/tableData";
import { tr } from "@/lib/i18n";

export const VIP_LOUNGE_TABLE = {
  id: "VIP_LOUNGE",
  name: "VIP Lounge (2F)",
  type: "lounge",
  capacity: "20-30 persons",
  description:
    "The entire private lounge on the second floor: premium sound system, 100-inch screen and dedicated VIP service.",
};

export const BOOKABLE_TABLES = [...tableData.filter((t) => t.type !== "restroom"), VIP_LOUNGE_TABLE];

const byId = Object.fromEntries(BOOKABLE_TABLES.map((t) => [t.id, t]));

export const tableName = (id) => tr(byId[id]?.name ?? id);

export const TABLE_TYPE_LABEL = {
  "private-room": "Private room",
  vip: "VIP table",
  regular: "Table",
  lounge: "Private lounge",
};

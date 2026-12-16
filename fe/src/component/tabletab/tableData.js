import { tr } from "@/lib/i18n";
// src/components/menutab/tableData.js
import { cdn } from "@/lib/cdn";
/**
 * Every table has its own photo on Cloudinary (maxim-saigon/static/tables/<id>), so replacing one
 * table's photo in the admin overwrites only that table. Admin uploads (media "table") take precedence.
 */
export const tablePhoto = (id) => cdn(`tables/${id.replace(/\./g, "-")}.jpg`);

const PHOTO_TABLES = [
  "VIP1", "VIP2", "VIP3.1", "VIP3.2", "VIP3.3",
  "A1", "A2", "A3", "A4", "A5", "A6",
  "B1", "B2", "B3", "B4", "B5", "B6", "B7", "B8", "B9", "B10",
  "C1", "C2", "C3", "C4", "C5",
];

export const tableImages = {
  ...Object.fromEntries(PHOTO_TABLES.map((id) => [id, tablePhoto(id)])),
  // Special Areas
  "WC_LADY": "/tables/lady-restroom.jpg",
  "WC_GENTLEMAN": "/tables/gentleman-restroom.jpg",
};

// `at` = centre of the table on the floor-plan image, in % of its width (x) and height (y).
export const tableData = [
  // ===== PRIVATE ROOMS (VIP Rooms) =====
  { 
    id: "VIP2", 
    name: "VIP 2", 
    type: "private-room", 
    capacity: "18-20 persons", 
    at: { x: 23.3, y: 10.56 },
    description: "Luxury private room with exclusive amenities, perfect for large gatherings and special celebrations.",
    note: "Note: Floral decorations shown are for demonstration only. Actual decorations require purchasing a decor package."
  },
  { 
    id: "VIP1", 
    name: "VIP 1", 
    type: "private-room", 
    capacity: "6-10 persons", 
    at: { x: 74.7, y: 10.56 },
    description: "Elegant private room offering privacy and premium dining experience with panoramic views.",
    note: "Note: Floral decorations shown are for demonstration only. Actual decorations require purchasing a decor package."
  },
  
  // ===== VIP TABLES =====
  { 
    id: "VIP3.1", 
    name: "VIP 3.1", 
    type: "vip", 
    capacity: "4-6 persons", 
    at: { x: 37, y: 83.05 },
    description: "Premium VIP seating near the entertainment area with excellent service.",
    note: "Note: Floral decorations shown are for demonstration only. Actual decorations require purchasing a decor package."
  },
  { 
    id: "VIP3.2", 
    name: "VIP 3.2", 
    type: "vip", 
    capacity: "4-6 persons", 
    at: { x: 48.5, y: 83.05 },
    description: "Comfortable VIP seating in a semi-private setting.",
    note: "Note: Floral decorations shown are for demonstration only. Actual decorations require purchasing a decor package."
  },
  { 
    id: "VIP3.3", 
    name: "VIP 3.3", 
    type: "vip", 
    capacity: "4-6 persons", 
    at: { x: 59.3, y: 82.34 },
    description: "VIP table with optimal view of the main stage area.",
    note: "Note: Floral decorations shown are for demonstration only. Actual decorations require purchasing a decor package."
  },

  // ===== B SERIES (xung quanh line decor) =====
  { 
    id: "B7", 
    name: "B7", 
    type: "regular", 
    capacity: "0-2 persons", 
    at: { x: 41.8, y: 21.56 },
    description: "Cozy seating for intimate moments.",
    note: "Note: Floral decorations shown are for demonstration only. Actual decorations require purchasing a decor package."
  },
  { 
    id: "B6", 
    name: "B6", 
    type: "regular", 
    capacity: "0-2 persons", 
    at: { x: 47.5, y: 21.56 },
    description: "Perfect for couples seeking intimate dining experience.",
    note: "Note: Floral decorations shown are for demonstration only. Actual decorations require purchasing a decor package."
  },
  { 
    id: "B5", 
    name: "B5", 
    type: "regular", 
    capacity: "0-2 persons", 
    at: { x: 53, y: 21.56 },
    description: "Intimate two-person table with comfortable seating.",
    note: "Note: Floral decorations shown are for demonstration only. Actual decorations require purchasing a decor package."
  },
  { 
    id: "B4", 
    name: "B4", 
    type: "regular", 
    capacity: "0-2 persons", 
    at: { x: 57, y: 29.56 },
    description: "Quiet corner seating away from the main area.",
    note: "Note: Floral decorations shown are for demonstration only. Actual decorations require purchasing a decor package."
  },
  { 
    id: "B3", 
    name: "B3", 
    type: "regular", 
    capacity: "0-2 persons", 
    at: { x: 57, y: 39.56 },
    description: "Standard two-person table with excellent service.",
    note: "Note: Floral decorations shown are for demonstration only. Actual decorations require purchasing a decor package."
  },
  { 
    id: "B2", 
    name: "B2", 
    type: "regular", 
    capacity: "0-2 persons", 
    at: { x: 57, y: 49.56 },
    description: "Comfortable duo seating perfect for conversations.",
    note: "Note: Floral decorations shown are for demonstration only. Actual decorations require purchasing a decor package."
  },
  { 
    id: "B1", 
    name: "B1", 
    type: "regular", 
    capacity: "0-2 persons", 
    at: { x: 57, y: 59.56 },
    description: "Intimate dining spot with good ambiance.",
    note: "Note: Floral decorations shown are for demonstration only. Actual decorations require purchasing a decor package."
  },
  { 
    id: "B8", 
    name: "B8", 
    type: "regular", 
    capacity: "0-2 persons", 
    at: { x: 38.5, y: 30.56 },
    description: "Cozy corner table with privacy.",
    note: "Note: Floral decorations shown are for demonstration only. Actual decorations require purchasing a decor package."
  },
  { 
    id: "B9", 
    name: "B9", 
    type: "regular", 
    capacity: "0-2 persons", 
    at: { x: 38.5, y: 42.56 },
    description: "Private two-seater perfect for quiet dinners.",
    note: "Note: Floral decorations shown are for demonstration only. Actual decorations require purchasing a decor package."
  },
  { 
    id: "B10", 
    name: "B10", 
    type: "regular", 
    capacity: "0-2 persons", 
    at: { x: 38.5, y: 53.56 },
    description: "Intimate seating area with comfortable chairs.",
    note: "Note: Floral decorations shown are for demonstration only. Actual decorations require purchasing a decor package."
  },

  // ===== A SERIES (bên phải) =====
  { 
    id: "A4", 
    name: "A4", 
    type: "regular", 
    capacity: "4-6 persons", 
    at: { x: 75, y: 25.95 },
    description: "Family-sized table perfect for group gatherings.",
    note: "Note: Floral decorations shown are for demonstration only. Actual decorations require purchasing a decor package."
  },
  { 
    id: "A3", 
    name: "A3", 
    type: "regular", 
    capacity: "4-6 persons", 
    at: { x: 88, y: 39.06 },
    description: "Group dining table with comfortable spacing.",
    note: "Note: Floral decorations shown are for demonstration only. Actual decorations require purchasing a decor package."
  },
  { 
    id: "A5", 
    name: "A5", 
    type: "regular", 
    capacity: "4-6 persons", 
    at: { x: 75, y: 43.25 },
    description: "Medium group table with excellent accessibility.",
    note: "Note: Floral decorations shown are for demonstration only. Actual decorations require purchasing a decor package."
  },
  { 
    id: "A2", 
    name: "A2", 
    type: "regular", 
    capacity: "4-6 persons", 
    at: { x: 88, y: 56.56 },
    description: "Spacious 6-person table for family dinners.",
    note: "Note: Floral decorations shown are for demonstration only. Actual decorations require purchasing a decor package."
  },
  { 
    id: "A6", 
    name: "A6", 
    type: "regular", 
    capacity: "4-6 persons", 
    at: { x: 75, y: 60.56 },
    description: "Comfortable group seating with good lighting.",
    note: "Note: Floral decorations shown are for demonstration only. Actual decorations require purchasing a decor package."
  },
  { 
    id: "A1", 
    name: "A1", 
    type: "regular", 
    capacity: "4-6 persons", 
    at: { x: 88, y: 74.06 },
    description: "Large family table near the entrance area.",
    note: "Note: Floral decorations shown are for demonstration only. Actual decorations require purchasing a decor package."
  },

  // ===== C SERIES (bên trái) =====
  { 
    id: "C4", 
    name: "C4", 
    type: "regular", 
    capacity: "4-6 persons", 
    at: { x: 10, y: 32.56 },
    description: "Quiet group table away from main traffic.",
    note: "Note: Floral decorations shown are for demonstration only. Actual decorations require purchasing a decor package."
  },
  { 
    id: "C3", 
    name: "C3", 
    type: "regular", 
    capacity: "4-6 persons", 
    at: { x: 23, y: 27.06 },
    description: "Medium-sized table with comfortable seating.",
    note: "Note: Floral decorations shown are for demonstration only. Actual decorations require purchasing a decor package."
  },
  { 
    id: "C2", 
    name: "C2", 
    type: "regular", 
    capacity: "4-6 persons", 
    at: { x: 23, y: 46.45 },
    description: "Group dining area with good ambiance.",
    note: "Note: Floral decorations shown are for demonstration only. Actual decorations require purchasing a decor package."
  },
  { 
    id: "C5", 
    name: "C5", 
    type: "regular", 
    capacity: "4-6 persons", 
    at: { x: 10, y: 55.25 },
    description: "Family table near entrance for easy access.",
    note: "Note: Floral decorations shown are for demonstration only. Actual decorations require purchasing a decor package."
  },
  { 
    id: "C1", 
    name: "C1", 
    type: "regular", 
    capacity: "4-6 persons", 
    at: { x: 23, y: 67.25 },
    description: "Large table for groups and celebrations.",
    note: "Note: Floral decorations shown are for demonstration only. Actual decorations require purchasing a decor package."
  },

  // ===== Special Areas =====
  { 
    id: "WC_LADY", 
    name: "wc", 
    type: "restroom", 
    at: { x: 10.06, y: 8.89 }, 
    icon: "🚺" 
  },
  { 
    id: "WC_GENTLEMAN", 
    name: "wc", 
    type: "restroom", 
    at: { x: 87.44, y: 8.89 }, 
    icon: "🚹" 
  },
];

export const getTableColor = (type) => {
  switch(type) {
    case 'private-room': 
      return 'bg-gradient-to-br from-[#3a2a1c] to-[#17120c] border-gold-300/70 hover:from-[#4a3624] hover:to-[#1f170f]';
    case 'vip': 
      return 'bg-gradient-to-br from-gold-300 via-gold-500 to-gold-700 border-gold-200 hover:from-gold-200 hover:to-gold-600';
    case 'regular': 
      return 'bg-gradient-to-br from-stone-600 to-stone-800 border-stone-300/70 hover:from-stone-500 hover:to-stone-700';
    case 'restroom': 
      return 'bg-gradient-to-br from-emerald-700 to-emerald-900 border-emerald-500/60';
    default: 
      return 'bg-gradient-to-br from-gray-500 to-gray-700 border-gray-600';
  }
};

export const getTableTypeLabel = (type) => {
  switch(type) {
    case 'private-room': return tr('Private Room');
    case 'vip': return tr('VIP Table');
    case 'regular': return tr('Regular Table');
    case 'restroom': return tr('Restroom');
    default: return tr('Table');
  }
};
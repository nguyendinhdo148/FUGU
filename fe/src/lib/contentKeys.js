// Text blocks on the public site that can be edited from the admin (Admin → Nội dung chữ).
// `fallback` is what the site shows when nothing has been saved yet.
// `vi` is the Vietnamese default; a saved Vietnamese text lives under "<key>.vi".
// `rich`: wrap words in *…* to show them in gold italics; a line break starts a new line.
export const CONTENT_GROUPS = [
  "Giới thiệu (đầu trang chủ)",
  "Thông tin liên hệ",
  "Promotions & Events",
  "Signature & thực đơn",
  "Khoảnh khắc",
  "Sơ đồ bàn & VIP Lounge",
  "Bản đồ",
];

export const CONTENT_KEYS = [
  // Introduce
  { group: 0, key: "home.welcome.eyebrow", label: "Dòng chữ nhỏ phía trên", fallback: "Welcome", vi: "Kính chào quý khách" },
  { group: 0, key: "home.welcome.title", label: "Tiêu đề", rich: true, fallback: "An evening at *Maxim Saigon*", vi: "Một buổi tối tại *Maxim Saigon*" },
  { group: 0, key: "home.welcome.subtitle", label: "Dòng phụ dưới tiêu đề", fallback: "Modern Asian-European fusion.", vi: "Ẩm thực Á Âu đương đại." },
  {
    group: 0,
    key: "home.welcome.body",
    label: "Đoạn giới thiệu",
    multiline: true,
    fallback:
      "Maxim Saigon – Restaurant & Lounge offers a contemporary fusion dining experience in a sophisticatedly designed space. With internationally experienced chefs and vibrant atmosphere, we create memorable moments in the heart of Saigon.",
    vi:
      "Maxim Saigon – Restaurant & Lounge mang đến trải nghiệm ẩm thực Á Âu đương đại trong không gian được thiết kế tinh tế. Với đội ngũ bếp giàu kinh nghiệm quốc tế và không khí sống động, chúng tôi tạo nên những khoảnh khắc đáng nhớ giữa lòng Sài Gòn.",
  },

  // Contact
  { group: 1, key: "home.contact.eyebrow", label: "Tiêu đề khung liên hệ", fallback: "Contact & Booking", vi: "Liên hệ & Đặt bàn" },
  { group: 1, key: "contact.address", label: "Địa chỉ", fallback: "13-15-17 Dong Khoi, Saigon Ward, Ho Chi Minh City, Vietnam", vi: "13-15-17 Đồng Khởi, Phường Sài Gòn, TP. Hồ Chí Minh" },
  { group: 1, key: "contact.hours.weekday", label: "Giờ mở cửa · Thứ 2 – Thứ 6", fallback: "11:00 – 24:00", hint: "Giờ đặt bàn đi theo giờ này: nhận khách từ giờ mở cửa, lượt cuối trước giờ đóng 90 phút. Ghi theo dạng 11:00 – 24:00." },
  { group: 1, key: "contact.hours.weekend", label: "Giờ mở cửa · Thứ 7 – Chủ nhật", fallback: "15:30 – 24:00", hint: "Giờ đặt bàn đi theo giờ này: nhận khách từ giờ mở cửa, lượt cuối trước giờ đóng 90 phút. Ghi theo dạng 11:00 – 24:00." },
  { group: 1, key: "contact.phone", label: "Hotline", fallback: "085 587 3979" },

  // Promotions slide
  { group: 2, key: "home.promo.eyebrow", label: "Dòng chữ nhỏ phía trên", fallback: "What's On", vi: "Đang diễn ra" },
  { group: 2, key: "home.promo.title", label: "Tiêu đề", rich: true, fallback: "Promotions *&* Events", vi: "Ưu đãi *&* Sự kiện" },

  // Signature / menus
  { group: 3, key: "home.menu.eyebrow", label: "Dòng chữ nhỏ phía trên", fallback: "Our Signature", vi: "Món đặc trưng" },
  { group: 3, key: "home.menu.title", label: "Tiêu đề", rich: true, fallback: "Maxim Saigon *Signature*", vi: "Hương vị *Maxim Saigon*" },
  { group: 3, key: "home.dish.eyebrow", label: "Bàn xoay · dòng chữ nhỏ", fallback: "Signature", vi: "Đặc trưng" },
  { group: 3, key: "home.dish.title", label: "Bàn xoay · tiêu đề", rich: true, multiline: true, fallback: "Crafted *with*\nquiet precision.", vi: "Tinh tế *trong*\ntừng chi tiết." },
  { group: 3, key: "home.dish.subtitle", label: "Bàn xoay · dòng phụ", fallback: "Modern Asian-European fusion.", vi: "Ẩm thực Á Âu đương đại." },
  { group: 3, key: "home.menus.eyebrow", label: "Thực đơn · dòng chữ nhỏ", fallback: "Menu Collection", vi: "Bộ thực đơn" },
  { group: 3, key: "home.menus.title", label: "Thực đơn · tiêu đề", rich: true, fallback: "Browse Our *Menus*", vi: "Khám phá *Thực đơn*" },

  // Moments
  { group: 4, key: "home.moments.eyebrow", label: "Dòng chữ nhỏ", fallback: "Guest Moments", vi: "Khoảnh khắc của khách" },
  { group: 4, key: "home.moments.title", label: "Tiêu đề", rich: true, fallback: "Shared at *Maxim*", vi: "Sẻ chia tại *Maxim*" },

  // Tables & VIP lounge
  { group: 5, key: "home.tables.eyebrow", label: "Sơ đồ bàn · dòng chữ nhỏ", fallback: "Restaurant Floor Plan", vi: "Mặt bằng nhà hàng" },
  { group: 5, key: "home.tables.title", label: "Sơ đồ bàn · tiêu đề", rich: true, fallback: "Maxim Saigon *Table Map*", vi: "Sơ đồ bàn *Maxim Saigon*" },
  { group: 5, key: "home.vip.title", label: "VIP Lounge · tiêu đề", rich: true, fallback: "Maxim Saigon VIP Private Lounge", vi: "VIP Lounge riêng tư Maxim Saigon" },
  { group: 5, key: "home.vip.badge", label: "VIP Lounge · nhãn tầng", fallback: "2nd Floor", vi: "Lầu 2" },
  {
    group: 5,
    key: "home.vip.description",
    label: "VIP Lounge · mô tả",
    multiline: true,
    fallback:
      "Exclusive private space for VIP events and special occasions at Maxim Saigon. Sophisticated ambiance with premium amenities.",
    vi:
      "Không gian riêng biệt dành cho sự kiện VIP và những dịp đặc biệt tại Maxim Saigon. Không khí tinh tế cùng tiện nghi cao cấp.",
  },

  // Map
  { group: 6, key: "home.map.eyebrow", label: "Dòng chữ nhỏ phía trên", fallback: "Our Location", vi: "Địa chỉ" },
  { group: 6, key: "home.map.title", label: "Tiêu đề", rich: true, fallback: "Find Us *Here*", vi: "Tìm đường *đến Maxim*" },
];

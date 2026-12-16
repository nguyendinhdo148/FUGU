import { cdn } from "@/lib/cdn";

/**
 * About us page as shown until it is first saved in Admin → Về chúng tôi.
 * Every text is { en, vi }; the first image of a chapter is its cover.
 */
const photo = (path) => ({ url: cdn(path, false), publicId: "" });

export const ABOUT_DEFAULTS = {
  eyebrow: { en: "The Evolution of Maxim Saigon", vi: "Hành trình của Maxim Saigon" },
  title: { en: "Our *Story*", vi: "Câu chuyện *của chúng tôi*" },
  lead: {
    en: "From SEI Dining Lounge to FUGU Dining Lounge and Maxim Saigon: the evolution of a dining and lounge destination on Dong Khoi Street.",
    vi: "Từ SEI Dining Lounge, FUGU Dining Lounge đến Maxim Saigon: hành trình của một điểm hẹn ẩm thực và lounge trên đường Đồng Khởi.",
  },
  chapters: [
    {
      id: "sei",
      name: { en: "SEI Dining Lounge", vi: "SEI Dining Lounge" },
      year: { en: "The Beginning", vi: "Khởi đầu" },
      tagline: { en: "The First Chapter of the Journey", vi: "Chương đầu tiên của hành trình" },
      lead: {
        en: "An earlier chapter in the evolution of the dining and lounge destination on Dong Khoi Street.",
        vi: "Những bước đi đầu tiên của điểm hẹn ẩm thực và lounge trên đường Đồng Khởi.",
      },
      description: {
        en: "SEI Dining Lounge represents an earlier chapter in the venue's more recent development. Its dining and lounge concept brought together Asian-fusion flavours, an elegant atmosphere, and entertainment. This chapter forms part of the broader story that later continued under the FUGU Dining Lounge name and today as Maxim Saigon.",
        vi: "SEI Dining Lounge là chương mở đầu trong chặng phát triển gần đây của nhà hàng. Nơi đây kết hợp hương vị Á fusion, không gian thanh lịch và nghệ thuật giải trí. Câu chuyện ấy được tiếp nối dưới tên FUGU Dining Lounge, và hôm nay là Maxim Saigon.",
      },
      highlights: {
        en: ["Asian-fusion cuisine with clean, distinct flavours", "Live jazz performances enhancing the dining atmosphere", "Dong Khoi Street, District 1, Ho Chi Minh City"],
        vi: ["Ẩm thực Á fusion với hương vị thanh, rõ nét", "Nhạc jazz sống làm đầy thêm bữa tối", "Đường Đồng Khởi, Quận 1, TP. Hồ Chí Minh"],
      },
      images: ["Sei/1.jpg", "Sei/2.jpg", "Sei/3.jpg", "Sei/4.jpg"].map(photo),
    },
    {
      id: "fugu",
      name: { en: "FUGU Dining Lounge", vi: "FUGU Dining Lounge" },
      year: { en: "A New Chapter", vi: "Trang mới" },
      tagline: { en: "A New Expression of the Venue", vi: "Một diện mạo mới" },
      lead: {
        en: "A further chapter in the destination's evolution, with a distinct dining concept and atmosphere.",
        vi: "Chặng tiếp theo của hành trình, với phong cách ẩm thực và không khí rất riêng.",
      },
      description: {
        en: "The venue's story continued under the name FUGU Dining Lounge, marking a new expression of its dining and lounge identity. The FUGU chapter focused on contemporary Japanese-inspired dining and a social atmosphere suited to evenings out. It represents a stage in the development that leads to the current Maxim Saigon concept.",
        vi: "Câu chuyện tiếp tục với tên FUGU Dining Lounge, đánh dấu một diện mạo mới của nhà hàng và lounge. FUGU tập trung vào ẩm thực đương đại lấy cảm hứng từ Nhật Bản, cùng không khí sôi động cho những buổi tối gặp gỡ. Đây là chặng đường dẫn đến Maxim Saigon ngày nay.",
      },
      highlights: {
        en: ["Modern izakaya with contemporary Japanese flair", "Contemporary Japanese-inspired dining concept", "Sophisticated bar and live weekend performances"],
        vi: ["Izakaya hiện đại mang hơi thở Nhật Bản đương đại", "Ẩm thực đương đại lấy cảm hứng từ Nhật Bản", "Quầy bar tinh tế và biểu diễn trực tiếp cuối tuần"],
      },
      images: ["fugu/1.jpg", "fugu/2.jpg", "fugu/3.jpg", "fugu/4.jpg"].map(photo),
    },
    {
      id: "maxim",
      name: { en: "Maxim Saigon", vi: "Maxim Saigon" },
      year: { en: "The Current Chapter", vi: "Hiện tại" },
      tagline: { en: "The Story Continues", vi: "Câu chuyện tiếp diễn" },
      lead: {
        en: "The current chapter of an evolving dining and entertainment destination in central Ho Chi Minh City.",
        vi: "Chương hiện tại của điểm hẹn ẩm thực và giải trí giữa trung tâm TP. Hồ Chí Minh.",
      },
      description: {
        en: "Maxim Saigon is the current chapter in this venue's development, bringing together dining, lounge hospitality, and entertainment under its own identity. Located at 13–15–17 Dong Khoi Street in Ho Chi Minh City, Maxim Saigon continues the story associated with the earlier SEI Dining Lounge and FUGU Dining Lounge chapters.",
        vi: "Maxim Saigon là chương hiện tại của hành trình, nơi ẩm thực, lounge và giải trí hoà quyện trong một dấu ấn riêng. Toạ lạc tại 13–15–17 Đồng Khởi, TP. Hồ Chí Minh, Maxim Saigon viết tiếp câu chuyện của SEI Dining Lounge và FUGU Dining Lounge.",
      },
      highlights: {
        en: ["Current Maxim Saigon restaurant and lounge concept", "Curated wine cellar and signature cocktails", "Live entertainment and private dining experiences"],
        vi: ["Nhà hàng & lounge Maxim Saigon hôm nay", "Hầm rượu tuyển chọn và cocktail đặc trưng", "Biểu diễn trực tiếp và không gian tiệc riêng"],
      },
      images: ["maximSG/1.jpg"].map(photo),
    },
  ],
  closing: {
    title: { en: "The Story Behind Maxim Saigon", vi: "Đôi điều về Maxim Saigon" },
    body: {
      en: "Maxim Saigon’s story runs through three chapters: SEI Dining Lounge, FUGU Dining Lounge, and Maxim Saigon, the current restaurant and lounge at 13–15–17 Dong Khoi Street, Ho Chi Minh City.\n\nThis history should not be confused with Maxim’s Club or Maxim’s An Nam. Similar names or an association with the same street address do not, by themselves, establish that separate businesses are the same legal entity or brand.",
      vi: "Câu chuyện của Maxim Saigon gồm ba chương: SEI Dining Lounge, FUGU Dining Lounge và Maxim Saigon, nhà hàng & lounge hiện nay tại 13–15–17 Đồng Khởi, TP. Hồ Chí Minh.\n\nXin đừng nhầm với Maxim’s Club hay Maxim’s An Nam. Tên gọi tương tự hoặc cùng địa chỉ không có nghĩa các cơ sở này là cùng một pháp nhân hay thương hiệu.",
    },
  },
};

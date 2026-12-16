import { tr } from "@/lib/i18n";
import { MenuDaily } from "./menutab/MenuDaily";
import { SectionHeading } from "./SectionHeading";
import { DishExplorer } from "./DishExplorer";
import { PromoSlider } from "./PromoSlider";
import { useText } from "./hooks/useSiteData";
import { Rich } from "./Rich";

export const Menu = () => {
  const text = useText();
  return (
    <section
      id="menu"
      className="py-14 md:py-20 scroll-mt-24"
      itemScope
      itemType="https://schema.org/Menu"
      aria-label={tr("Maxim Saigon Menu")}
    >
      <meta itemProp="name" content="Maxim Saigon Menu" />
      <meta
        itemProp="description"
        content="Thực đơn Maxim Saigon - Nhà hàng Á Âu & Bar tại Quận 1, Sài Gòn. Food menu, drink menu và các món signature. Đặt bàn: 085 587 3979"
      />
      <meta itemProp="inLanguage" content="en" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Promotions / events running now (admin → Bài viết) */}
        <PromoSlider />
        <SectionHeading
          eyebrow={text("home.menu.eyebrow")}
          title={<Rich text={text("home.menu.title")} />}
          titleProps={{ itemProp: "name" }}
        />

        <div className="space-y-16 md:space-y-24">
          {/* Signature dishes on the rotating table (admin → Món ăn) */}
          <DishExplorer />
          <MenuDaily />
        </div>
      </div>
    </section>
  );
};

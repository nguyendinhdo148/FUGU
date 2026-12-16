import { tr } from "@/lib/i18n";
import { MenuDaily } from "./menutab/MenuDaily";
import { SectionHeading } from "./SectionHeading";
import { DishExplorer } from "./DishExplorer";
import { PromoSlider } from "./PromoSlider";
import { useText } from "./hooks/useSiteData";
import { Rich } from "./Rich";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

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
        content="Food menu, drink menu and signature dishes of Maxim Saigon, Asian-European restaurant & lounge in District 1, Saigon."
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
          <div>
            <MenuDaily />
            <p className="mt-8 text-center">
              <Link to="/menu" className="inline-flex items-center gap-2 py-2 text-sm font-semibold text-primary underline-offset-4 hover:underline">
                {tr("See the full menu page")} <ArrowRight className="h-4 w-4" />
              </Link>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

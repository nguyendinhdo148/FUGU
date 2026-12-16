import { ThemeToggle } from "@/component/ThemeToggle";
import { StarBackground } from "@/component/StarBackground";
import { ChristmasBackground } from "@/component/ChristmasBackground";
import { Navbar } from "@/component/Navbar";
import { Introduce } from "@/component/Introduce";
import { Menu } from "@/component/Menu";
import { Table } from "@/component/DefaultTables";
import { Map } from "@/component/Map";
import { useEffect } from "react";
import { Footer } from "@/component/Footter";
import { useFullscreen } from "@/component/hooks/useFullscreen";
import { Moments } from "@/component/Moments";
import { useReveal } from "@/component/hooks/useReveal";
import { useSeo } from "@/lib/seo";

export const Home = () => {
  const { isFullscreen, toggleFullscreen } = useFullscreen();
  useReveal();

  useSeo({ path: "/", type: "restaurant", bilingual: true });

  useEffect(() => {
    if (window.location.hash) {
      const element = document.getElementById(window.location.hash.substring(1));
      if (element) {
        element.scrollIntoView({ behavior: "smooth" });
      }
    }
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      <ThemeToggle />
      <ChristmasBackground />
      <StarBackground />

      <Navbar toggleFullscreen={toggleFullscreen} isFullscreen={isFullscreen} />

      <main
        className="relative z-10 flex flex-col w-full pt-[5.25rem] md:pt-28 gap-4 md:gap-8"
        itemScope
        itemType="https://schema.org/WebPage"
        aria-label="Maxim Saigon - Restaurant & Lounge"
      >
        {/* SEO: Hidden semantic info cho main content */}
        <meta itemProp="name" content="Maxim Saigon - Restaurant & Lounge" />
        <meta
          itemProp="description"
          content="Maxim Saigon - Nhà hàng Á Âu & Bar cao cấp tại Quận 1, Sài Gòn. Thực đơn Á Âu fusion, live music mỗi đêm, hơn 100 loại rượu vang & cocktail. Đặt bàn: 085 587 3979"
        />
        <meta itemProp="inLanguage" content="en" />

        <Introduce />
        <Menu />
        <Table />
        <Moments />
        <Map />
      </main>

      <Footer />
    </div>
  );
}

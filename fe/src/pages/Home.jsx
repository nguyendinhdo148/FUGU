import { ThemeToggle } from "@/component/ThemeToggle";
import { StarBackground } from "@/component/StarBackground";
import { ChristmasBackground } from "@/component/ChristmasBackground";
import { Navbar } from "@/component/Navbar";
import { Introduce } from "@/component/Introduce";
import { Menu } from "@/component/Menu";
import { Table } from "@/component/DefaultTables";
import { Map } from "@/component/Map";
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { Footer } from "@/component/Footter";
import { useFullscreen } from "@/component/hooks/useFullscreen";
import { Moments } from "@/component/Moments";
import { useReveal } from "@/component/hooks/useReveal";
import { useSeo } from "@/lib/seo";

export const Home = () => {
  const { isFullscreen, toggleFullscreen } = useFullscreen();
  useReveal();
  const location = useLocation();

  useSeo({ path: "/", type: "restaurant", bilingual: true });

  useEffect(() => {
    // "#menu" in the address, or a section chosen in the navbar of another page
    const id = location.state?.scrollTo || location.hash.slice(1);
    const section = id && document.getElementById(id);
    if (!section) return undefined;
    const go = () => section.scrollIntoView({ behavior: "smooth" });
    go();
    // Dishes, offers and photos arrive a moment later and push the section down: follow it, until the visitor scrolls.
    const follow = new ResizeObserver(go);
    follow.observe(document.body);
    const stop = () => follow.disconnect();
    const timer = setTimeout(stop, 4000);
    const events = ["wheel", "touchstart", "keydown", "pointerdown"];
    events.forEach((name) => window.addEventListener(name, stop, { passive: true, once: true }));
    return () => {
      stop();
      clearTimeout(timer);
      events.forEach((name) => window.removeEventListener(name, stop));
    };
  }, [location]);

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
          content="Maxim Saigon - Asian-European restaurant & lounge in District 1, Saigon, with live music, wines, cocktails and private VIP rooms."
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

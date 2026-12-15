import { ThemeToggle } from "@/component/ThemeToggle";
import { StarBackground } from "@/component/StarBackground";
import { ChristmasBackground } from "@/component/ChristmasBackground";
import { Navbar } from "@/component/Navbar";
import { Footer } from "@/component/Footter";
import { useFullscreen } from "@/component/hooks/useFullscreen";
import { useReveal } from "@/component/hooks/useReveal";

/** Site chrome (background, navbar, footer) for standalone public pages like login and booking. */
export const PublicLayout = ({ children }) => {
  const { isFullscreen, toggleFullscreen } = useFullscreen();
  useReveal();

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-clip">
      <ThemeToggle />
      <ChristmasBackground />
      <StarBackground />
      <Navbar toggleFullscreen={toggleFullscreen} isFullscreen={isFullscreen} />
      <main className="relative z-10 w-full px-4 pt-28 pb-16 md:pt-36 md:pb-24">{children}</main>
      <Footer />
    </div>
  );
};

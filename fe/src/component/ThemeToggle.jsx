/* eslint-disable react-hooks/set-state-in-effect */
import { tr } from "@/lib/i18n";
import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "../lib/utils";
import { cdn } from "@/lib/cdn";

export const ThemeToggle = () => {
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    const storedTheme = localStorage.getItem("theme");

    if (!storedTheme) {
      localStorage.setItem("theme", "light");
      document.documentElement.classList.remove("dark");
      setIsDarkMode(false);
    } else if (storedTheme === "dark") {
      document.documentElement.classList.add("dark");
      setIsDarkMode(true);
    } else {
      document.documentElement.classList.remove("dark");
      setIsDarkMode(false);
    }
  }, []);

  const toggleTheme = () => {
    const newTheme = isDarkMode ? "light" : "dark";

    setIsDarkMode(!isDarkMode);
    localStorage.setItem("theme", newTheme);

    if (newTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };

  return (
    <>
      {/* 👈 Light mode: nền beige + vài logo nhỏ ẩn hiện */}
      {!isDarkMode && (
  <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
    {/* Nền beige nhạt */}
    <div className="absolute inset-0 bg-background" />

    {/* Logo 1 — góc dưới phải */}
    <img
      src={cdn("logotab1nf.jpg", "f_auto,q_auto,w_240")}
      alt=""
      draggable={false}
      className="absolute bottom-[14%] right-[12%] w-[60px] md:w-[80px] h-auto object-contain select-none logo-float"
      style={{ animationDelay: "0s" }}
    />

    {/* Logo 2 — góc trên trái */}
    <img
      src={cdn("logotab1nf.jpg", "f_auto,q_auto,w_240")}
      alt=""
      draggable={false}
      className="absolute top-[20%] left-[10%] w-[50px] md:w-[70px] h-auto object-contain select-none logo-float"
      style={{ animationDelay: "3s" }}
    />

    {/* Logo 3 — giữa phải */}
    <img
      src={cdn("logotab1nf.jpg", "f_auto,q_auto,w_240")}
      alt=""
      draggable={false}
      className="absolute top-[58%] right-[20%] w-[40px] md:w-[55px] h-auto object-contain select-none logo-float"
      style={{ animationDelay: "6s" }}
    />
  </div>
)}

      {/* Nút toggle */}
      <button
        data-floating
        onClick={toggleTheme}
        className={cn(
          "fixed bottom-5 right-5 z-200",
          "flex h-12 w-12 items-center justify-center",
          "rounded-full border border-primary/30 backdrop-blur-xl",
          "bg-card/80 text-primary",
          "shadow-[0_14px_30px_-14px_rgba(20,14,6,0.55)]",
          "transition-all duration-500 hover:-translate-y-0.5 hover:border-primary/60"
        )}
        aria-label={tr("Toggle theme")}
        title={isDarkMode ? tr("Light mode") : tr("Dark mode")}
      >
        {isDarkMode ? (
          <Sun className="h-5 w-5" strokeWidth={1.5} />
        ) : (
          <Moon className="h-5 w-5" strokeWidth={1.5} />
        )}
      </button>
    </>
  );
};
// src/components/menutab/MenuDaily.jsx
import React, { useState, useEffect } from "react";
import { SectionHeading } from "../SectionHeading";

export const MenuDaily = () => {
  const [activeTab, setActiveTab] = useState("food");
  const [isLoading, setIsLoading] = useState(false);

  const menuItems = {
    food: {
      name: "Food Menu",
      embedUrl:
        "https://drive.google.com/file/d/1E1_K4RaNCdu9QGxk4Jf8igxY7hm_GHSM/preview",
    },
    drinks: {
      name: "Drink Menu",
      embedUrl:
        "https://drive.google.com/file/d/1KKTKok8rwxqCn-Sb5RoxlAzXmMdbN5ui/preview",
    },
  };

  const handleTabChange = (tab) => {
    if (tab === activeTab) return;
    setIsLoading(true);
    setActiveTab(tab);
  };

  const handleIframeLoad = () => {
    setIsLoading(false);
  };

  // Cleanup body styles khi unmount (đề phòng trường hợp trước đó có chỉnh)
  useEffect(() => {
    return () => {
      document.body.style.overflow = "";
      document.body.style.position = "";
      document.body.style.width = "";
    };
  }, []);

  return (
    <section id="menudaily" className="scroll-mt-24">
      <SectionHeading
        as="h3"
        eyebrow="Menu Collection"
        title={
          <>
            Browse Our <span className="italic text-primary">Menus</span>
          </>
        }
        titleClassName="text-3xl md:text-5xl"
        className="mb-8 md:mb-10"
      />

      <div className="max-w-6xl mx-auto">
        {/* Menu Tabs */}
        <div className="flex justify-center mb-6 md:mb-8">
          <div className="lux-segment" role="tablist">
            {Object.keys(menuItems).map((tab) => (
              <button
                key={tab}
                role="tab"
                aria-selected={activeTab === tab}
                data-active={activeTab === tab}
                onClick={() => handleTabChange(tab)}
                className="lux-segment-item"
              >
                {menuItems[tab].name}
              </button>
            ))}
          </div>
        </div>

        {/* PDF Viewer */}
        <div className="reveal lux-card p-2 md:p-3">
          <div className="relative overflow-hidden rounded-xl md:rounded-[14px] bg-card h-[78vh] min-h-[560px] md:h-[1000px]">
            {isLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-card z-10">
                <div className="text-center">
                  <div className="relative mx-auto mb-5 h-14 w-14">
                    <div className="absolute inset-0 rounded-full border border-primary/20" />
                    <div className="absolute inset-0 rounded-full border-t border-primary animate-spin" />
                  </div>
                  <p className="font-serif italic text-lg text-muted-foreground">
                    Loading {menuItems[activeTab].name}…
                  </p>
                </div>
              </div>
            )}

            <iframe
              src={menuItems[activeTab].embedUrl}
              title={menuItems[activeTab].name}
              className="w-full h-full border-0"
              onLoad={handleIframeLoad}
              allow="autoplay"
            />
          </div>
        </div>
      </div>
    </section>
  );
};

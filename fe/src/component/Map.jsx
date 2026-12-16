import { tr } from "@/lib/i18n";
import { SectionHeading } from "./SectionHeading";
import { useContact, useText } from "./hooks/useSiteData";
import { Rich } from "./Rich";

export const Map = () => {
  const contact = useContact();
  const text = useText();
  // CID chính xác của hồ sơ Maxim Saigon
  const placeCID = "2370173791394124858";

  // Nhúng trực tiếp hồ sơ doanh nghiệp Google Maps
  const mapUrl = `https://maps.google.com/maps?cid=${placeCID}&output=embed`;

  return (
    <section
      id="map"
      className="w-full py-14 md:py-20 relative z-10 scroll-mt-24"
      itemScope
      itemType="https://schema.org/Place"
      aria-label={tr("Maxim Saigon Location Map")}
    >
      {/* SEO */}
      <meta itemProp="name" content="Maxim Saigon" />
      <meta
        itemProp="description"
        content="Maxim Saigon at 13-15-17 Dong Khoi, District 1, Ho Chi Minh City."
      />
      <meta itemProp="telephone" content={contact.tel.slice(4)} />

      <div className="container mx-auto px-4 md:px-6 lg:px-8">
        <SectionHeading
          eyebrow={text("home.map.eyebrow")}
          title={<Rich text={text("home.map.title")} />}
        />

        <div className="reveal relative max-w-6xl mx-auto">
          {/* Map frame */}
          <div className="lux-card p-2 md:p-3">
            <div className="overflow-hidden rounded-xl md:rounded-[14px]">
              <iframe
                title={tr("Maxim Saigon - Google Maps")}
                src={mapUrl}
                className="w-full h-[360px] md:h-[500px] border-0 block grayscale-[25%] contrast-[1.05]"
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>

          {/* SEO: address stays in the structured data */}
          <div itemProp="address" itemScope itemType="https://schema.org/PostalAddress" hidden>
            <meta itemProp="streetAddress" content={contact.street} />
            {contact.locality && <meta itemProp="addressLocality" content={contact.locality} />}
          </div>
        </div>
      </div>
    </section>
  );
};

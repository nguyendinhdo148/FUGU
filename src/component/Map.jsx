import { Navigation, Phone, Clock } from "lucide-react";
import { SectionHeading } from "./SectionHeading";

export const Map = () => {
  // CID chính xác của hồ sơ Maxim Saigon
  const placeCID = "2370173791394124858";

  // Nhúng trực tiếp hồ sơ doanh nghiệp Google Maps
  const mapUrl = `https://maps.google.com/maps?cid=${placeCID}&output=embed`;
  const directionsUrl = "https://maps.app.goo.gl/3Var6ERf4p23butF8";

  return (
    <section
      id="map"
      className="w-full py-14 md:py-20 relative z-10 scroll-mt-24"
      itemScope
      itemType="https://schema.org/Place"
      aria-label="Maxim Saigon Location Map"
    >
      {/* SEO */}
      <meta itemProp="name" content="Maxim Saigon" />
      <meta
        itemProp="description"
        content="Maxim Saigon at 13-15-17 Dong Khoi, District 1, Ho Chi Minh City."
      />
      <meta itemProp="telephone" content="+84855873979" />

      <div className="container mx-auto px-4 md:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Our Location"
          title={
            <>
              Find Us <span className="italic text-primary">Here</span>
            </>
          }
        />

        <div className="reveal relative max-w-6xl mx-auto">
          {/* Map frame */}
          <div className="lux-card p-2 md:p-3">
            <div className="overflow-hidden rounded-xl md:rounded-[14px]">
              <iframe
                title="Maxim Saigon - Google Maps"
                src={mapUrl}
                className="w-full h-[360px] md:h-[500px] border-0 block grayscale-[25%] contrast-[1.05]"
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>

          {/* Address card */}
          <div
            className="lux-card text-left mx-3 -mt-10 md:mt-0 md:absolute md:right-10 md:bottom-10 md:max-w-sm p-6 md:p-7"
            itemProp="address"
            itemScope
            itemType="https://schema.org/PostalAddress"
          >
            <p className="lux-eyebrow mb-3">Maxim Saigon</p>
            <p className="font-serif text-2xl md:text-[1.7rem] leading-tight text-foreground">
              <span itemProp="streetAddress">13-15-17 Dong Khoi</span>
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              <span itemProp="addressLocality">Saigon Ward</span>,
              <span itemProp="addressRegion"> District 1, Ho Chi Minh City</span>
            </p>

            <div className="my-5 h-px bg-gradient-to-r from-primary/40 to-transparent" />

            <ul className="space-y-2.5 text-sm text-foreground/80">
              <li className="flex items-center gap-3">
                <Clock className="w-4 h-4 text-primary" strokeWidth={1.75} />
                <span>Mon – Fri 11:00 – 24:00 · Sat – Sun 15:30 – 24:00</span>
              </li>
              <li className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-primary" strokeWidth={1.75} />
                <a href="tel:+84855873979" className="hover:text-primary transition-colors">
                  085 587 3979
                </a>
              </li>
            </ul>

            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-lux mt-6 w-full"
            >
              <Navigation className="w-4 h-4" />
              Get Directions
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};

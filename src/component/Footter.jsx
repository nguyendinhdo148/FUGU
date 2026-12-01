import React from "react";
import {
  Phone,
  Instagram,
  Facebook,
  Calendar,
  ArrowRight,
  MapPin,
  Clock,
} from "lucide-react";

const WhatsAppIcon = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M20.52 3.48A11.87 11.87 0 0 0 12.04 0C5.46 0 .1 5.35.1 11.93c0 2.1.55 4.15 1.6 5.96L0 24l6.27-1.64a11.9 11.9 0 0 0 5.76 1.47h.01c6.58 0 11.94-5.35 11.94-11.93 0-3.19-1.24-6.19-3.46-8.42ZM12.04 21.8a9.85 9.85 0 0 1-5.02-1.37l-.36-.21-3.72.97.99-3.63-.24-.37a9.84 9.84 0 0 1-1.51-5.26c0-5.45 4.44-9.89 9.9-9.89a9.82 9.82 0 0 1 7 2.9 9.82 9.82 0 0 1 2.9 6.99c0 5.46-4.45 9.9-9.94 9.9Zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.25-.46-2.38-1.47-.88-.78-1.47-1.74-1.64-2.04-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.2 5.08 4.49.71.3 1.27.49 1.7.63.72.23 1.37.2 1.89.12.58-.09 1.76-.72 2.01-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35Z" />
  </svg>
);

const socials = [
  { icon: Instagram, href: "https://www.instagram.com/maximsaigon/", label: "Maxim Saigon on Instagram" },
  { icon: Facebook, href: "https://www.facebook.com/profile.php?id=61596058165185", label: "Maxim Saigon on Facebook" },
  { icon: WhatsAppIcon, href: "https://wa.me/84855873979", label: "Contact Maxim Saigon on WhatsApp" },
];

export const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer
      className="relative z-10 mt-6 overflow-hidden bg-onyx text-stone-300 text-left"
      itemScope
      itemType="https://schema.org/Restaurant"
    >
      {/* SEO */}
      <meta itemProp="name" content="Maxim Saigon" />
      <meta itemProp="alternateName" content="MaximSaiGon" />
      <meta itemProp="servesCuisine" content="Asian, European, Fusion" />
      <meta itemProp="priceRange" content="$$$" />
      <meta itemProp="telephone" content="+84855873979" />

      {/* Gold hairline + glow */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold-300/70 to-transparent" />
      <div
        className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[40rem] -translate-x-1/2 rounded-full bg-gold-500/10 blur-[120px]"
        aria-hidden="true"
      />

      <div className="relative max-w-7xl mx-auto px-6 lg:px-8 pt-16 md:pt-20 pb-8">
        {/* Signature */}
        <div className="text-center mb-12 md:mb-16">
          <p className="font-serif text-5xl md:text-7xl font-medium tracking-tight text-white">
            Maxim <span className="italic text-gold">Saigon</span>
          </p>
          <p className="mt-3 text-[10px] md:text-[11px] font-semibold uppercase tracking-[0.5em] text-gold-200/80">
            Restaurant &amp; Lounge
          </p>
        </div>

        <div className="grid gap-10 md:grid-cols-3 md:gap-8 pb-12 border-b border-white/10">
          {/* Visit */}
          <div className="text-center md:text-left">
            <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.38em] text-gold-300">Visit</p>
            <p className="flex items-start justify-center md:justify-start gap-3 text-sm leading-relaxed text-stone-300">
              <MapPin className="mt-0.5 w-4 h-4 shrink-0 text-gold-300/80" strokeWidth={1.5} />
              13-15-17 Đồng Khởi, Phường Sài Gòn, TP. HCM.
            </p>
          </div>

          {/* Hours */}
          <div className="text-center">
            <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.38em] text-gold-300">Hours</p>
            <div className="inline-flex items-start gap-3 text-sm leading-relaxed text-stone-300">
              <Clock className="mt-0.5 w-4 h-4 shrink-0 text-gold-300/80" strokeWidth={1.5} />
              <div className="text-left">
                <p>T2 – T6 · 11:00 – 24:00</p>
                <p>T7 – CN · 15:30 – 24:00</p>
              </div>
            </div>
          </div>

          {/* Reserve */}
          <div className="text-center md:text-right">
            <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.38em] text-gold-300">Reservations</p>
            <a
              href="tel:+84855873979"
              className="inline-flex items-center gap-2 font-serif text-2xl tracking-wide text-white hover:text-gold-200 transition-colors"
              aria-label="Call Maxim Saigon hotline 085 587 3979"
              itemProp="telephone"
            >
              <Phone className="w-4 h-4 text-gold-300/80" strokeWidth={1.5} />
              085 587 3979
            </a>
            <div className="mt-4">
              <a
                href="https://zalo.me/84855873979"
                target="_blank"
                rel="noopener noreferrer"
                className="group btn-lux"
                aria-label="Book a table at Maxim Saigon via Zalo"
              >
                <Calendar className="w-4 h-4" />
                Book Now
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="flex flex-col-reverse md:flex-row items-center justify-between gap-5 pt-7">
          <p className="text-[11px] uppercase tracking-[0.3em] text-stone-500">
            © {currentYear} <span itemProp="name">Maxim Saigon</span>
          </p>

          <div className="flex gap-3">
            {socials.map(({ icon, href, label }) => {
              const Icon = icon;
              return (
              <a
                key={href}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-gold-300/30 text-gold-200 transition-all duration-300 hover:bg-gold-300 hover:text-onyx hover:-translate-y-0.5"
                aria-label={label}
              >
                <Icon className="w-4 h-4" />
              </a>
              );
            })}
          </div>
        </div>
      </div>
    </footer>
  );
};

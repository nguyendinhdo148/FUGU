import { tr } from "@/lib/i18n";
import React from "react";
import { Link } from "react-router-dom";
import {
  Phone,
  Instagram,
  Facebook,
  Calendar,
  MapPin,
  Clock,
} from "lucide-react";
import { LatestPost } from "./LatestPost";
import { useContact } from "./hooks/useSiteData";
import "@/css/admin-soft.css";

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
  const contact = useContact();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="admin-soft sfoot" itemScope itemType="https://schema.org/Restaurant">
      {/* SEO */}
      <meta itemProp="name" content="Maxim Saigon" />
      <meta itemProp="alternateName" content="MaximSaiGon" />
      <meta itemProp="servesCuisine" content="Asian, European, Fusion" />
      <meta itemProp="priceRange" content="$$$" />
      <meta itemProp="telephone" content={contact.tel.slice(4)} />

      <div className="sfoot-card soft-raised">
        <div className="sfoot-top">
          {/* Signature */}
          <div className="sfoot-brand">
            <p className="sfoot-name">
              Maxim <em>Saigon</em>
            </p>
            <p className="sfoot-tag">Restaurant &amp; Lounge</p>
          </div>

          {/* Visit + hours */}
          <div className="sfoot-info">
            <p className="sfoot-row soft-inset">
              <MapPin className="h-4 w-4" strokeWidth={1.6} />
              <span>{contact.address}</span>
            </p>
            <p className="sfoot-row soft-inset">
              <Clock className="h-4 w-4" strokeWidth={1.6} />
              <span>
                <span className="whitespace-nowrap">{tr("Mon – Fri")} {contact.weekday}</span> · <span className="whitespace-nowrap">{tr("Sat – Sun")} {contact.weekend}</span>
              </span>
            </p>
          </div>

          {/* Reserve */}
          <div className="sfoot-reserve">
            <a href={contact.tel} className="sfoot-phone soft-raised-sm soft-btn" aria-label={tr("Call Maxim Saigon hotline {phone}", { phone: contact.phone })}>
              <Phone className="h-4 w-4" strokeWidth={1.6} />
              {contact.phone}
            </a>
            <Link to="/booking" className="sfoot-book soft-primary soft-btn" aria-label={tr("Book a table at Maxim Saigon")}>
              <Calendar className="h-4 w-4" />
              {tr("Book now")}
            </Link>
          </div>
        </div>

        <LatestPost />

        {/* Links, socials, copyright. Right padding keeps clear of the floating chat / theme buttons. */}
        <div className="sfoot-bottom">
          <p className="sfoot-copy">© {currentYear} Maxim Saigon</p>
          <nav aria-label={tr("Explore")} className="sfoot-links">
            {[
              ["/menu", tr("Menu")],
              ["/private-events", tr("Private events")],
              ["/about-us", tr("About us")],
              ["/blog", tr("Journal")],
              ["/booking", tr("Reservations")],
            ].map(([to, label]) => (
              <Link key={to} to={to}>
                {label}
              </Link>
            ))}
          </nav>
          <div className="sfoot-socials">
            {socials.map(({ icon, href, label }) => {
              const Icon = icon;
              return (
                <a key={href} href={href} target="_blank" rel="noopener noreferrer" className="sfoot-social soft-raised-sm soft-btn" aria-label={tr(label)}>
                  <Icon className="h-4 w-4" />
                </a>
              );
            })}
          </div>
        </div>
      </div>
    </footer>
  );
};

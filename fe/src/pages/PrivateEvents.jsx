import { useEffect } from "react";
import { Link } from "react-router-dom";
import { CalendarCheck, MessageCircle, Phone, Users } from "lucide-react";
import { PublicLayout } from "@/component/PublicLayout";
import { useTableImages } from "@/component/tabletab/useTableImages";
import { useContact, useMedia } from "@/component/hooks/useSiteData";
import { cdn, resize } from "@/lib/cdn";
import { tr } from "@/lib/i18n";
import { absoluteUrl, breadcrumbLd, useSeo } from "@/lib/seo";

const NONE = [];

// Rooms and capacities are those of the floor plan (tableData.js, be/src/config/tables.js).
const SPACES = [
  {
    id: "VIP_LOUNGE",
    name: "VIP Lounge (2F)",
    capacity: "20-30 persons",
    max: 30,
    text: "A private lounge on the second floor, for parties and company events that need a room of their own.",
    features: ["Exclusive Private Space", "Premium Sound System", "4K Screen (Smart TV 100inch)", "Dedicated VIP Service"],
  },
  {
    id: "VIP2",
    name: "VIP 2",
    capacity: "18-20 persons",
    max: 20,
    text: "Luxury private room with exclusive amenities, perfect for large gatherings and special celebrations.",
  },
  {
    id: "VIP1",
    name: "VIP 1",
    capacity: "6-10 persons",
    max: 10,
    text: "Elegant private room offering privacy and premium dining experience with panoramic views.",
  },
  {
    id: "VIP3.1",
    name: "VIP 3.1 – 3.3",
    capacity: "4-6 persons",
    max: 6,
    text: "Three VIP tables near the stage, for a small celebration with the live music.",
  },
];

export default function PrivateEvents() {
  const contact = useContact();
  const { images } = useTableImages();
  const lounge = useMedia("vip-lounge", NONE);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const photo = (id) => (id === "VIP_LOUNGE" && (lounge[0]?.url || cdn("table_viplounge/1.jpg"))) || images[id];
  const whatsapp = `https://wa.me/${contact.tel.replace(/\D/g, "")}?text=${encodeURIComponent(tr("Hello Maxim Saigon, I would like to plan a private event. Date: … Guests: …"))}`;

  const description = tr("Private rooms and a VIP lounge for 4 to 30 guests at Maxim Saigon, Đồng Khởi, District 1: birthdays, anniversaries, company dinners. Book online.");
  useSeo({
    bilingual: true,
    title: tr("Private events & VIP rooms"),
    description,
    path: "/private-events",
    type: "website",
    image: resize(photo("VIP_LOUNGE"), "f_auto,q_auto,c_limit,w_1200"),
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebPage",
          name: `${tr("Private events & VIP rooms")} | Maxim Saigon`,
          description,
          url: absoluteUrl("/private-events"),
          about: { "@id": absoluteUrl("/#restaurant") },
          mainEntity: {
            "@type": "ItemList",
            itemListElement: SPACES.map((s, i) => ({
              "@type": "ListItem",
              position: i + 1,
              item: {
                "@type": "EventVenue",
                name: `${s.name} – Maxim Saigon`,
                description: tr(s.text),
                maximumAttendeeCapacity: s.max,
                containedInPlace: { "@id": absoluteUrl("/#restaurant") },
                address: contact.address,
              },
            })),
          },
        },
        breadcrumbLd([{ name: tr("Home"), path: "/" }, { name: tr("Private events"), path: "/private-events" }]),
      ],
    },
  });

  return (
    <PublicLayout>
      <div className="admin-soft sab">
        <header className="sab-head soft-raised">
          <div>
            <p className="sab-eyebrow">{tr("4 to 30 guests")}</p>
            <h1>{tr("Private events")}</h1>
          </div>
          <p className="sab-intro">
            {tr("Birthdays, anniversaries, company dinners: choose a room of your own in the heart of District 1, with our kitchen, bar and team looking after your guests.")}
          </p>
        </header>

        {SPACES.map((s, i) => (
          <article key={s.id} className={`sab-chapter soft-raised ${i % 2 ? "is-flipped" : ""}`}>
            <div className="sab-photos">
              <div className="sab-cover soft-well">
                <img src={resize(photo(s.id), "f_auto,q_auto,c_limit,w_1200")} alt={`${tr(s.name)}, Maxim Saigon`} loading={i ? "lazy" : "eager"} decoding="async" />
              </div>
            </div>
            <div className="sab-copy">
              <p className="sab-meta">
                <Users size={17} /> {tr(s.capacity)}
              </p>
              <h2>{tr(s.name)}</h2>
              <p className="sab-text">{tr(s.text)}</p>
              {s.features && (
                <ul className="sab-highlights soft-well">
                  {s.features.map((f) => (
                    <li key={f}>{tr(f)}</li>
                  ))}
                </ul>
              )}
              <Link to={`/booking?table=${s.id}`} className="sab-cta soft-primary soft-btn">
                <CalendarCheck size={16} /> {tr("Reserve this room")}
              </Link>
            </div>
          </article>
        ))}

        <section className="sab-closing soft-raised">
          <h2>{tr("Planning something special?")}</h2>
          <p>{tr("Tell us the date, the number of guests and what you are celebrating. You can also book the room online and write your wishes in the note; our team will contact you to confirm.")}</p>
          <p>{tr("Floral decorations shown are for demonstration only. Actual decorations require purchasing a decor package.")}</p>
          <div className="sev-actions">
            <a href={contact.tel} className="sab-cta soft-primary soft-btn">
              <Phone size={16} /> {contact.phone}
            </a>
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="sab-cta is-plain soft-raised-sm soft-btn">
              <MessageCircle size={16} /> WhatsApp
            </a>
          </div>
        </section>
      </div>
    </PublicLayout>
  );
}

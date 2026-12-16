import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarCheck } from "lucide-react";
import { PublicLayout } from "@/component/PublicLayout";
import { MenuDaily } from "@/component/menutab/MenuDaily";
import { api } from "@/lib/api";
import { resize } from "@/lib/cdn";
import { pick, tr } from "@/lib/i18n";
import { absoluteUrl, breadcrumbLd, useSeo } from "@/lib/seo";

const price = (n) => new Intl.NumberFormat("vi-VN").format(n);

/** Dishes grouped by category, in the order set in the admin; dishes without one come last. */
const bySection = (dishes) => {
  const groups = new Map();
  for (const dish of dishes) {
    const key = (dish.category || "").trim();
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(dish);
  }
  return [...groups.values()].sort((a, b) => !a[0].category - !b[0].category);
};

export default function MenuPage() {
  const [dishes, setDishes] = useState([]);

  useEffect(() => {
    window.scrollTo(0, 0);
    api("/dishes")
      .then((d) => setDishes(d.dishes))
      .catch(() => {}); // the PDF menus below still work
  }, []);

  const sections = bySection(dishes).map((items) => ({
    title: pick(items[0], "category") || (dishes.some((d) => d.category) ? tr("More dishes") : tr("Signature dishes")),
    items,
  }));

  const description = tr("Signature dishes with prices, the full food menu and the drink menu of Maxim Saigon, Asian-European restaurant & lounge on Đồng Khởi, District 1.");
  useSeo({
    bilingual: true,
    title: tr("Menu: food, wine & cocktails"),
    description,
    path: "/menu",
    type: "website",
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Menu",
          "@id": absoluteUrl("/menu#menu"),
          name: `${tr("Menu")} | Maxim Saigon`,
          description,
          url: absoluteUrl("/menu"),
          hasMenuSection: sections.map(({ title, items }) => ({
            "@type": "MenuSection",
            name: title,
            hasMenuItem: items.map((d) => ({
              "@type": "MenuItem",
              name: pick(d, "name"),
              description: pick(d, "description") || undefined,
              image: d.image,
              offers: { "@type": "Offer", price: d.price, priceCurrency: "VND" },
            })),
          })),
        },
        breadcrumbLd([{ name: tr("Home"), path: "/" }, { name: tr("Menu"), path: "/menu" }]),
      ],
    },
  });

  return (
    <PublicLayout>
      <div className="admin-soft sab">
        <header className="sab-head soft-raised">
          <div>
            <p className="sab-eyebrow">Maxim Saigon</p>
            <h1>{tr("Menu")}</h1>
          </div>
          <p className="sab-intro">
            {tr("Asian-European dishes, wines and cocktails served on Đồng Khởi. Signature dishes are listed here; open the food and drink menus for the full choice.")}
          </p>
        </header>

        {sections.map(({ title, items }) => (
          <section key={title} className="smp-section soft-raised">
            <h2>{title}</h2>
            <ul className="smp-list">
              {items.map((d) => {
                const ingredients = pick(d, "ingredients") || [];
                return (
                  <li key={d.id} className="smp-dish soft-inset">
                    <img src={resize(d.image, "f_auto,q_auto,c_fit,w_320,h_320")} alt={pick(d, "name")} width="112" height="112" loading="lazy" decoding="async" />
                    <div>
                      <h3>{pick(d, "name")}</h3>
                      {pick(d, "description") && <p>{pick(d, "description")}</p>}
                      {ingredients.length > 0 && <small>{ingredients.join(", ")}</small>}
                      <b>{price(d.price)} đ</b>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}

        <MenuDaily />

        <section className="sab-closing soft-raised">
          <h2>{tr("Found something you like?")}</h2>
          <p>{tr("Choose your table on the floor plan and tell us about allergies or special requests in the note.")}</p>
          <Link to="/booking" className="sab-cta soft-primary soft-btn">
            <CalendarCheck size={16} /> {tr("Reserve a table")}
          </Link>
        </section>
      </div>
    </PublicLayout>
  );
}

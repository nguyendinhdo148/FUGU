import { absoluteUrl, breadcrumbLd, DEFAULT_IMAGE } from "@/lib/seo";
import { categoryLabel } from "@/lib/blog";
import { pick, tr } from "@/lib/i18n";

/** 1200×630 share image (the size Facebook / Zalo / X crop to) from a Cloudinary cover. */
export const shareImage = (url) =>
  url?.includes("res.cloudinary.com") && url.includes("/upload/")
    ? url.replace("/upload/", "/upload/c_fill,g_auto,w_1200,h_630,f_jpg,q_auto/")
    : url || DEFAULT_IMAGE;

const venue = {
  "@type": "Restaurant",
  name: "Maxim Saigon",
  url: absoluteUrl("/"),
  telephone: "+84855873979",
  address: {
    "@type": "PostalAddress",
    streetAddress: "13-15-17 Đồng Khởi",
    addressLocality: "Ho Chi Minh City",
    addressCountry: "VN",
  },
};

/** useSeo options for one blog post: BlogPosting (+ Event for events) and breadcrumbs. */
export function postSeo(post) {
  const path = `/blog/${post.slug}`;
  const image = shareImage(post.cover?.url);
  const title = pick(post, "title");
  const tags = pick(post, "tags");
  const description = pick(post, "excerpt") || pick(post, "offer") || title;
  const article = {
    "@type": "BlogPosting",
    headline: title.slice(0, 110),
    description,
    image: [image],
    url: absoluteUrl(path),
    mainEntityOfPage: absoluteUrl(path),
    datePublished: post.publishedAt || post.createdAt,
    dateModified: post.updatedAt || post.publishedAt || post.createdAt,
    articleSection: categoryLabel(post.category),
    keywords: tags?.length ? tags.join(", ") : undefined,
    author: post.author?.name ? { "@type": "Person", name: post.author.name } : { "@type": "Organization", name: "Maxim Saigon" },
    publisher: {
      "@type": "Organization",
      name: "Maxim Saigon",
      logo: { "@type": "ImageObject", url: absoluteUrl("/logotab2.jpg") },
    },
  };
  const graph = [
    article,
    breadcrumbLd([
      { name: tr("Home"), path: "/" },
      { name: "Maxim Journal", path: "/blog" },
      { name: title, path },
    ]),
  ];
  if (post.type === "event" && post.startDate) {
    graph.push({
      "@type": "Event",
      name: title,
      description,
      image: [image],
      url: absoluteUrl(path),
      startDate: post.startDate,
      endDate: post.endDate || post.startDate,
      eventStatus: "https://schema.org/EventScheduled",
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      location: venue,
      organizer: { "@type": "Organization", name: "Maxim Saigon", url: absoluteUrl("/") },
    });
  }
  return {
    title,
    bilingual: Boolean(post.i18n?.en?.title || post.i18n?.vi?.title),
    description,
    path,
    image,
    imageAlt: title,
    type: "article",
    jsonLd: { "@context": "https://schema.org", "@graph": graph },
  };
}

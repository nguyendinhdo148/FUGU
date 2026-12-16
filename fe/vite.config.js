import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import fs from 'node:fs'
import path from 'path';
import { VI } from './src/i18n/dictionary.js';

const PUBLISHER = {
  '@type': 'Organization',
  name: 'Maxim Saigon',
  logo: { '@type': 'ImageObject', url: 'https://www.maximsaigon.vn/logotab2.jpg' },
};
const IMAGES = 'https://res.cloudinary.com/az6nexra/image/upload/maxim-saigon/static';

// Các trang có HTML riêng để Google và mạng xã hội đọc đúng tiêu đề, mô tả khi chưa chạy JavaScript.
const PAGES = [
  {
    file: 'blog.html',
    schema: { '@type': 'Blog', name: 'Maxim Journal', publisher: PUBLISHER },
    heading: 'Maxim Journal',
    title: 'Maxim Journal – News, Events & Offers | Maxim Saigon',
    description: 'Stories from Maxim Saigon: seasonal menus, live music nights, private events and current offers at our Asian-European restaurant on Đồng Khởi, District 1.',
    url: 'https://www.maximsaigon.vn/blog',
    image: `${IMAGES}/blog/1.jpg`,
  },
  {
    file: 'menu.html',
    schema: { '@type': 'WebPage', name: 'Menu | Maxim Saigon', publisher: PUBLISHER },
    title: 'Menu: food, wine &amp; cocktails | Maxim Saigon',
    heading: 'Menu',
    description: 'Signature dishes with prices, the full food menu and the drink menu of Maxim Saigon, Asian-European restaurant &amp; lounge on Đồng Khởi, District 1.',
    url: 'https://www.maximsaigon.vn/menu',
    image: `${IMAGES}/og/home.jpg`,
  },
  {
    file: 'private-events.html',
    schema: { '@type': 'WebPage', name: 'Private events & VIP rooms | Maxim Saigon', publisher: PUBLISHER },
    title: 'Private events &amp; VIP rooms | Maxim Saigon',
    heading: 'Private events',
    description: 'Private rooms and a VIP lounge for 4 to 30 guests at Maxim Saigon, Đồng Khởi, District 1: birthdays, anniversaries, company dinners. Book online.',
    url: 'https://www.maximsaigon.vn/private-events',
    image: `${IMAGES}/table_viplounge/1.jpg`,
  },
  {
    file: 'about-us.html',
    schema: { '@type': 'AboutPage', name: 'About us | Maxim Saigon', publisher: PUBLISHER },
    heading: 'Our Story',
    title: 'About us | Maxim Saigon',
    description: "Discover the evolution of Maxim Saigon, from SEI Dining Lounge to FUGU Dining Lounge and today's restaurant & lounge at 13–15–17 Đồng Khởi, District 1.",
    url: 'https://www.maximsaigon.vn/about-us',
    image: `${IMAGES}/maximSG/1.jpg`,
  },
];

const LINKS = [['/', 'Home'], ['/menu', 'Menu'], ['/private-events', 'Private events'], ['/about-us', 'About us'], ['/blog', 'Journal'], ['/booking', 'Reservations']];

// Nội dung có sẵn trong HTML cho tới khi React chạy xong (cùng cách chọn ngôn ngữ với src/lib/i18n.js).
const ROOT = '<div id="root"></div>';
const VI_SCRIPT = `<script>(function(){var l=new URLSearchParams(location.search).get('lang');try{if(l!=='vi'&&l!=='en')l=localStorage.getItem('maxim-lang')}catch(e){}if(l!=='vi'&&l!=='en')l=/^vi\\b/i.test(navigator.language||'')?'vi':'en';if(l==='vi')document.querySelectorAll('#root [data-vi]').forEach(function(e){e.textContent=e.dataset.vi})})()</script>`;
const homeShell = () =>
  fs.readFileSync(path.resolve(import.meta.dirname, 'src/static/home.html'), 'utf8')
    .replace(/<!--[\s\S]*?-->\s*/, '')
    .replaceAll('__IMG__', 'https://res.cloudinary.com/az6nexra/image/upload')
    .replace(/>\s*\n\s*</g, '> <');
const bilingual = (text) => {
  const vi = VI[text.replaceAll('&amp;', '&')];
  return vi ? ` data-vi="${vi.replaceAll('&', '&amp;')}"` : '';
};
const pageShell = ({ heading, description }) =>
  `<main class="mx-auto max-w-4xl px-6 pt-36 pb-24 grid gap-6"><h1 class="font-serif text-5xl"${bilingual(heading)}>${heading}</h1><p${bilingual(description)}>${description}</p><nav class="flex flex-wrap gap-4">${LINKS.map(([href, label]) => `<a href="${href}"${bilingual(label)}>${label}</a>`).join(' ')}</nav></main>`;

// Lấy HTML đã build của trang chủ rồi thay metadata SEO cho từng trang trong PAGES.
function pageHtmlPlugin() {
  let outputDirectory;

  const replaceMeta = (html, attribute, name, content) =>
    html.replace(
      new RegExp(`<meta\\s+${attribute}="${name}"\\s+content="[^"]*"\\s*\\/?>`),
      `<meta ${attribute}="${name}" content="${content}" />`,
    );

  return {
    name: 'page-route-html',
    apply: 'build',
    configResolved(config) {
      outputDirectory = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const home = fs.readFileSync(path.join(outputDirectory, 'index.html'), 'utf8');
      for (const { file, schema, title, heading, description, url, image } of PAGES) {
        let html = home.replace(/<title>[\s\S]*?<\/title>/, `<title>${title}</title>`);
        html = replaceMeta(html, 'name', 'description', description);
        html = replaceMeta(html, 'property', 'og:title', title);
        html = replaceMeta(html, 'property', 'og:description', description);
        html = replaceMeta(html, 'property', 'og:type', 'website');
        html = replaceMeta(html, 'property', 'og:url', url);
        html = replaceMeta(html, 'property', 'og:image', image);
        html = replaceMeta(html, 'name', 'twitter:title', title);
        html = replaceMeta(html, 'name', 'twitter:description', description);
        html = replaceMeta(html, 'name', 'twitter:image', image);
        html = html.replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${url}" />`);
        html = html.replace(
          /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
          `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...schema, description: description.replaceAll('&amp;', '&'), url, image, inLanguage: 'en' })}</script>`,
        );
        html = html.replace(ROOT, () => `<div id="root">${pageShell({ heading, description })}</div>${VI_SCRIPT}`);
        fs.writeFileSync(path.join(outputDirectory, file), html);
        console.log(`Generated dist/${file} successfully`);
      }
      // Mọi địa chỉ khác (đặt bàn, bài viết, quản trị…): khung trống, không mang canonical của trang chủ.
      fs.writeFileSync(path.join(outputDirectory, 'app.html'), home.replace(/<link\s+rel="canonical"[^>]*>/, ''));
      if (!home.includes(ROOT)) throw new Error('index.html: missing ' + ROOT);
      fs.writeFileSync(path.join(outputDirectory, 'index.html'), home.replace(ROOT, () => `<div id="root">${homeShell()}</div>${VI_SCRIPT}`));
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    pageHtmlPlugin(),
  ],
  server: {
    proxy: {
      // Forward API calls to the local backend (be/) so auth cookies stay first-party.
      '/api': {
        // eslint-disable-next-line no-undef
        target: process.env.VITE_API_PROXY || 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
  resolve: {
    alias: {
      // eslint-disable-next-line no-undef
      '@': path.resolve(__dirname, "./src"),
    },
  },
})

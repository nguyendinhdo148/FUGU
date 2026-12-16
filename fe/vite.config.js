import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import fs from 'node:fs'
import path from 'path';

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
    title: 'Maxim Journal – News, Events & Offers | Maxim Saigon',
    description: 'Stories from Maxim Saigon: seasonal menus, live music nights, private events and current offers at our Asian-European restaurant on Đồng Khởi, District 1.',
    url: 'https://www.maximsaigon.vn/blog',
    image: `${IMAGES}/blog/1.jpg`,
  },
  {
    file: 'about-us.html',
    schema: { '@type': 'AboutPage', name: 'About us | Maxim Saigon', publisher: PUBLISHER },
    title: 'About us | Maxim Saigon',
    description: "Discover the evolution of Maxim Saigon, from SEI Dining Lounge to FUGU Dining Lounge and today's restaurant & lounge at 13–15–17 Đồng Khởi, District 1.",
    url: 'https://www.maximsaigon.vn/about-us',
    image: `${IMAGES}/maximSG/1.jpg`,
  },
];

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
      for (const { file, schema, title, description, url, image } of PAGES) {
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
          `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...schema, description, url, image, inLanguage: 'en' })}</script>`,
        );
        fs.writeFileSync(path.join(outputDirectory, file), html);
        console.log(`Generated dist/${file} successfully`);
      }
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

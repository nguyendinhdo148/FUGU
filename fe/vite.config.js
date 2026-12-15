import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import fs from 'node:fs'
import path from 'path';

// Tạo file dist/blog.html bằng cách lấy HTML đã build của trang chủ
// rồi thay metadata SEO riêng cho trang Blog.
function blogHtmlPlugin() {
  let outputDirectory;

  const BLOG_SEO = {
    title: 'Maxim Journal – News, Events & Offers | Maxim Saigon',
    description: 'Stories from Maxim Saigon: seasonal menus, live music nights, private events and current offers at our Asian-European restaurant on Đồng Khởi, District 1.',
    url: 'https://www.maximsaigon.vn/blog',
    image: 'https://res.cloudinary.com/az6nexra/image/upload/maxim-saigon/static/blog/1.jpg',
  };

  const replaceMeta = (html, attribute, name, content) =>
    html.replace(
      new RegExp(`<meta\\s+${attribute}="${name}"\\s+content="[^"]*"\\s*\\/?>`),
      `<meta ${attribute}="${name}" content="${content}" />`,
    );

  return {
    name: 'blog-route-html',
    apply: 'build',
    configResolved(config) {
      outputDirectory = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const indexPath = path.join(outputDirectory, 'index.html');
      let html = fs.readFileSync(indexPath, 'utf8');

      html = html.replace(
        /<title>[\s\S]*?<\/title>/,
        `<title>${BLOG_SEO.title}</title>`,
      );

      html = replaceMeta(html, 'name', 'description', BLOG_SEO.description);
      html = replaceMeta(html, 'property', 'og:title', BLOG_SEO.title);
      html = replaceMeta(html, 'property', 'og:description', BLOG_SEO.description);
      html = replaceMeta(html, 'property', 'og:type', 'website');
      html = replaceMeta(html, 'property', 'og:url', BLOG_SEO.url);
      html = replaceMeta(html, 'property', 'og:image', BLOG_SEO.image);
      html = replaceMeta(html, 'name', 'twitter:title', BLOG_SEO.title);
      html = replaceMeta(html, 'name', 'twitter:description', BLOG_SEO.description);
      html = replaceMeta(html, 'name', 'twitter:image', BLOG_SEO.image);

      html = html.replace(
        /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/,
        `<link rel="canonical" href="${BLOG_SEO.url}" />`,
      );

      const articleSchema = {
        '@context': 'https://schema.org',
        '@type': 'Blog',
        name: 'Maxim Journal',
        description: BLOG_SEO.description,
        url: BLOG_SEO.url,
        image: BLOG_SEO.image,
        inLanguage: 'en',
        publisher: {
          '@type': 'Organization',
          name: 'Maxim Saigon',
          logo: { '@type': 'ImageObject', url: 'https://www.maximsaigon.vn/logotab2.jpg' },
        },
      };

      html = html.replace(
        /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
        `<script type="application/ld+json">${JSON.stringify(articleSchema)}</script>`,
      );

      fs.writeFileSync(path.join(outputDirectory, 'blog.html'), html);
      console.log('Generated dist/blog.html successfully');
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    blogHtmlPlugin(),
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

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Use the hosting origin for unfurlers without hardcoding a temporary preview URL.
const origin = process.env.VITE_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL && 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL);
const socialPreview = {
  name: 'social-preview',
  transformIndexHtml(html) {
    if (!origin) return html;
    return html.replace('content="/ballr-preview.png"', 'content="' + new URL('ballr-preview.png', origin.replace(/\/?$/, '/')).href + '"');
  },
};

export default defineConfig({
  // GitHub Pages serves under /<repo>/; the workflow passes that in.
  base: process.env.BASE_PATH || '/',
  plugins: [react(), tailwindcss(), socialPreview],
  build: { rollupOptions: { input: ['index.html', 'more.html'] } },
});

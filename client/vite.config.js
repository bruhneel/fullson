import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const siteUrl = loadEnv(mode, process.cwd(), '').VITE_SITE_URL?.replace(/\/$/, '');
  return {
    plugins: [
      react(),
      // Social previews need an absolute og:image; set VITE_SITE_URL (e.g. https://vitalsync.app) to emit one.
      {
        name: 'absolute-og-image',
        transformIndexHtml: (html) => (siteUrl ? html.replace('content="/og.png"', `content="${siteUrl}/og.png"`) : html),
      },
    ],
  };
});

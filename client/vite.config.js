import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const vars = loadEnv(mode, process.cwd(), '');
  const siteUrl = vars.VITE_SITE_URL?.replace(/\/$/, '');
  const apiTarget = new URL(vars.VITE_API_URL || 'http://localhost:5000/api', 'http://localhost:5000').origin;
  return {
    server: { proxy: { '/api/admin': apiTarget } },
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

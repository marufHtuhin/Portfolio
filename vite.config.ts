import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/* Project pages are prerendered to dist/projects/<slug>/index.html.
   Vite preview's SPA fallback would otherwise serve the homepage HTML for
   those clean URLs, so map them to their static file first. Vercel serves
   the same files directly with cleanUrls enabled. */
function prerenderedProjectRoutes(): Plugin {
  return {
    name: 'prerendered-project-routes',
    configurePreviewServer(server) {
      server.middlewares.use((req, _res, next) => {
        const url = req.url ?? '';
        const pathname = url.split('?')[0].replace(/\/+$/, '');
        if (/^\/projects\/[a-z0-9-]+$/.test(pathname)) {
          req.url = `${pathname}/index.html`;
        }
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), prerenderedProjectRoutes()],
});

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Dev only: Vite serves public files by exact name, so /explore and /explore/
// (folder URLs) fall through to the React app, which rewrites the URL to
// /mariners. Send both to the prototypes' index file instead.
const exploreRedirect = {
  name: 'explore-redirect',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const [path, query] = req.url.split('?');
      if (path === '/explore' || path === '/explore/') {
        res.statusCode = 302;
        res.setHeader('Location', '/explore/index.html' + (query ? `?${query}` : ''));
        return res.end();
      }
      next();
    });
  },
};

export default defineConfig({
  plugins: [react(), exploreRedirect],
  envDir: '../',
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
});

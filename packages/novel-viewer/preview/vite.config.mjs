import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  root: fileURLToPath(new URL('../', import.meta.url)),
  plugins: [{
    name: 'preview-novel-route',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (/^\/novel\/1\/\d+\/?$/.test(req.url)) req.url = '/preview/index.html';
        next();
      });
    }
  }]
});

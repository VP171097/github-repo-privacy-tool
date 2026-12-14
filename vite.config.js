import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Content-Security-Policy is injected into the production build only
// (the dev server needs inline scripts for hot reload).
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  'font-src https://fonts.gstatic.com',
  "img-src 'self' https://avatars.githubusercontent.com https://github.githubassets.com data:",
  "connect-src 'self' https://api.github.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'"
].join('; ');

const cspPlugin = () => ({
  name: 'inject-csp',
  apply: 'build',
  transformIndexHtml: (html) =>
    html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`)
});

// https://vitejs.dev/config/
export default defineConfig({
  base: './', // relative paths so the build also works on GitHub Pages sub-paths
  plugins: [react(), cspPlugin()],
  server: {
    port: 3000,
    open: true
  },
  test: {
    environment: 'node',
    include: ['src/**/__tests__/**/*.test.{js,jsx}']
  }
});

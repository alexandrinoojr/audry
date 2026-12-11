import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// O build vai para apps/web/dist, servido pelo Worker da API (assets.directory em wrangler.jsonc).
// assetsInlineLimit 0: nada de data: inline para script/estilo, que a CSP do _headers bloquearia.
// O proxy só existe no `vite dev` (porta 5173): /api vai para o wrangler dev (pnpm dev:api).
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': { target: 'http://localhost:8787', changeOrigin: false },
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    assetsInlineLimit: 0,
  },
});

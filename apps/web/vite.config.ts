import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// O build vai para apps/web/dist, servido pelo Worker da API (assets.directory em wrangler.jsonc).
// assetsInlineLimit 0: nada de data: inline para script/estilo, que a CSP do _headers bloquearia.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    assetsInlineLimit: 0,
  },
});

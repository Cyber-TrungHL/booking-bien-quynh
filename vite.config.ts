/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

/**
 * Base path:
 * - Mặc định dùng đường dẫn tương đối './' => chạy đúng trên GitHub Pages
 *   ở bất kỳ tên repository nào (https://USER.github.io/REPO/) vì app dùng HashRouter.
 * - Có thể ép base tuyệt đối qua biến môi trường VITE_BASE (vd: /booking-bien-quynh/).
 */
const base = process.env.VITE_BASE ?? './';

export default defineConfig({
  base,
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('recharts') || id.includes('d3-')) return 'charts';
          if (id.includes('leaflet')) return 'maps';
          if (id.includes('gsap') || id.includes('lenis')) return 'gsap';
          if (id.includes('motion')) return 'motion';
          if (id.includes('dexie')) return 'db';
          if (id.includes('@tanstack')) return 'table';
          if (id.includes('swiper')) return 'swiper';
          if (id.includes('react-dom') || id.includes('react-router') || id.includes('/react/') || id.includes('scheduler')) return 'react';
          return undefined;
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
});

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Configuration Vite pour Tauri 2 :
// - base './' : les assets sont référencés en relatif (nécessaire en production Tauri)
// - port 1420 strict : correspond à devUrl dans src-tauri/tauri.conf.json
export default defineConfig({
  plugins: [react()],
  base: './',
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    watch: {
      ignored: ['**/src-tauri/**'],
    },
  },
  build: {
    target: 'es2021',
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          charts: ['recharts'],
          supabase: ['@supabase/supabase-js'],
          onboarding: ['react-joyride'],
        },
      },
    },
  },
});

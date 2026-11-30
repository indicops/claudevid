import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const api = 'http://127.0.0.1:8440';
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 8441, proxy: { '/api': api, '/media': api, '/icons': api, '/style-samples': api } },
});

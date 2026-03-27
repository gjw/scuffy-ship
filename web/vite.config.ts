import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/auth': 'http://localhost:3000',
      '/health': 'http://localhost:3000',
      '/issues': 'http://localhost:3000',
      '/programs': 'http://localhost:3000',
      '/projects': 'http://localhost:3000',
      '/sprints': 'http://localhost:3000',
      '/people': 'http://localhost:3000',
      '/team': 'http://localhost:3000',
      '/my-week': 'http://localhost:3000',
      '/weekly-plans': 'http://localhost:3000',
      '/weekly-retros': 'http://localhost:3000',
      '/weekly-reviews': 'http://localhost:3000',
      '/notifications': 'http://localhost:3000',
      '/search': 'http://localhost:3000',
    },
  },
});

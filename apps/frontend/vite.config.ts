import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// GOOD: Vite configuration for React 19 with path aliases
// - React plugin for Fast Refresh
// - Path alias @ for clean imports
// - Port 5173 (default)
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    host: true, // Allow access from Docker network
  },
});

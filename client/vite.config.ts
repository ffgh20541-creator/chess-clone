import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

// Dev-сервер клиента: http://localhost:5173
// /api и /socket.io проксируются на сервер (http://localhost:3001),
// поэтому отдельная настройка CORS не требуется.
// Порт 3001 = PORT сервера по умолчанию (3000 на этой машине занят другим приложением).
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:3001', changeOrigin: true },
      '/socket.io': { target: 'http://localhost:3001', ws: true },
    },
  },
});

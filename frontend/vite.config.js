import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { nodePolyfills } from 'vite-plugin-node-polyfills'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    nodePolyfills({
      global: true,
      process: true,
      buffer: true,
    }),
  ],
  define: {
    global: 'window',
  },
  server: {
    proxy: {
      "/api": {
        target: "https://chat-application-backend-chat-api-01.onrender.com",
        changeOrigin: true,
        secure: false,
      },
      "/socket.io": {
        target: "https://chat-application-backend-chat-api-01.onrender.com",
        changeOrigin: true,
        secure: false,
        ws: true,
      },
    },
  },
})

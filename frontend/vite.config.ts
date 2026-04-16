import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],

  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },

  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return

          if (id.includes('mapbox-gl')) return 'mapbox'
          if (id.includes('d3')) return 'd3'
          if (id.includes('gsap')) return 'gsap'

          if (
            id.includes('react') ||
            id.includes('react-dom')
          ) {
            return 'react'
          }

          return 'vendor'
        },
      },
    },
  },

  server: {
    port: 5173,
    open: true,
  },
})

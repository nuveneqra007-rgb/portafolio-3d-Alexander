import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// https://vite.dev/config/
export default defineConfig({
  base: '/',
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    // Optimize chunk splitting
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('/three/')) return 'three';
          if (id.includes('/gsap/')) return 'gsap';
          if (id.includes('/lenis/')) return 'lenis';
          if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/scheduler/')) {
            return 'vendor';
          }
          if (id.includes('/lucide-react/') || id.includes('/react-icons/')) {
            return 'icons';
          }
          return undefined;
        },
      },
    },
    // Enable minification
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
        passes: 2,
      },
      mangle: {
        safari10: true,
      },
    },
    // Target modern browsers
    target: 'es2020',
    // Inline small assets
    assetsInlineLimit: 4096,
    // Minify CSS
    cssMinify: true,
    // Skip compressed size report for faster builds
    reportCompressedSize: false,
    // Source maps for production debugging (optional)
    sourcemap: false,
  },
})

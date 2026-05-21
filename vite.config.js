import { readFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { nodePolyfills } from 'vite-plugin-node-polyfills'
import { VitePWA } from 'vite-plugin-pwa'

const __dirname = dirname(fileURLToPath(import.meta.url))

if (process.env.VITEST) {
  process.env.NODE_ENV = 'test'
}

// https://vite.dev/config/
export default defineConfig({
  define: {
    global: 'globalThis',
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/__tests__/setup.js'],
    include: ['src/**/*.test.{js,jsx,ts,tsx}'],
    exclude: ['**/node_modules/**', '**/dist/**', '**/eliza-service/**', '**/server/**', '**/android/**', '**/ios/**', '**/chrome-extension/**'],
  },
  optimizeDeps: {
    esbuildOptions: {
      // Ensure Buffer is defined for esbuild optimization
      define: {
        global: 'globalThis',
      },
    },
  },
  resolve: {
    alias: {
      // Ensure buffer resolves correctly
      buffer: 'buffer/',
    },
  },
  plugins: [
    react(),
    {
      name: 'markdown-for-agents-dev',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const pathOnly = (req.url || '').split('?')[0]
          if (pathOnly !== '/') {
            return next()
          }
          const accept = req.headers.accept || ''
          if (!accept.includes('text/markdown')) {
            return next()
          }
          try {
            const homeMd = join(__dirname, 'public/home.md')
            if (!existsSync(homeMd)) {
              return next()
            }
            const body = readFileSync(homeMd, 'utf8')
            res.setHeader('Content-Type', 'text/markdown; charset=utf-8')
            res.setHeader('x-markdown-tokens', 'title,summary,links,headings')
            res.end(body)
          } catch {
            next()
          }
        })
      },
    },
    nodePolyfills({
      // Whether to polyfill `node:` protocol imports.
      protocolImports: true,
      // Whether to polyfill global variables (e.g. `Buffer`, `process`).
      globals: {
        Buffer: true,
        global: true,
        process: true,
      },
      include: ['buffer', 'process', 'global', 'crypto', 'stream', 'util', 'events'],
    }),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'masked-icon.svg'],
      manifest: {
        name: 'HEIR - Digital Inheritance',
        short_name: 'HEIR',
        description: 'Smart contract builder for digital asset inheritance',
        theme_color: '#1a1a2e',
        background_color: '#ffffff',
        display: 'standalone',
        scope: '/',
        start_url: '/',
        orientation: 'portrait-primary',
        icons: [
          {
            src: '/assets/logo-geometric.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: '/assets/logo-geometric.png',
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: '/assets/logo-geometric.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ],
        categories: ['finance', 'business', 'utilities']
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,svg,woff2}'],
        // Exclude png files that are referenced in manifest to avoid duplicate cache entries
        globIgnores: ['**/assets/logo-*.png'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api/],
        maximumFileSizeToCacheInBytes: 10 * 1024 * 1024, // 10MB
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
        runtimeCaching: [
          {
            urlPattern: /^\/api\/.*/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-cache',
              networkTimeoutSeconds: 10,
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          {
            urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp|ico)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'images-cache',
              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 60 * 60 * 24 * 7 // 7 days
              }
            }
          }
        ]
      },
      devOptions: {
        enabled: true
      }
    })
  ],
  build: {
    rollupOptions: {
      output: {
        chunkFileNames: 'assets/[name]-[hash].js',
        entryFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-ui': ['framer-motion', 'lucide-react'],
          'vendor-web3-core': ['ethers', 'viem'],
          'vendor-web3-wagmi': ['wagmi', '@wagmi/core'],
          'vendor-walletconnect': ['@walletconnect/core', '@walletconnect/utils', '@walletconnect/types'],
          'vendor-reown': ['@reown/appkit', '@reown/appkit/react', '@reown/appkit-adapter-wagmi'],
          'vendor-crypto': ['@solana/web3.js', '@solana/kit'],
          'vendor-utils': ['axios', 'zod', 'js-sha3'],
          // i18n in dedicated chunk to prevent circular dependency TDZ errors
          'vendor-i18n': ['i18next', 'react-i18next', 'i18next-browser-languagedetector', 'i18next-http-backend']
        }
      }
    },
    chunkSizeWarningLimit: 500, // Reduced to 500KB to enforce smaller chunks
    target: 'esnext',
    minify: 'terser',
    sourcemap: false, // Disable sourcemaps for production
    terserOptions: {
      compress: {
        drop_console: true, // Remove console.logs in production
        drop_debugger: true
      }
    }
  },
  server: {
    fs: {
      strict: false
    },
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
      '/.well-known': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
})

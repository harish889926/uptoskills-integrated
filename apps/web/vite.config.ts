import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig(({ command, mode }) => {
  const isProductionBuild = command === 'build' || mode === 'production';
  const configuredApiUrl = (process.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
  const configuredAiGatewayUrl = (process.env.VITE_AI_GATEWAY_URL || '').trim().replace(/\/+$/, '');

  return {
    plugins: [react()],
    define: {
      __APP_IS_PRODUCTION_BUILD__: JSON.stringify(isProductionBuild),
      __APP_API_BASE_URL__: JSON.stringify(configuredApiUrl),
      __APP_AI_GATEWAY_URL__: JSON.stringify(configuredAiGatewayUrl)
    },
    server: {
      port: 3000,
      host: true,
      proxy: {
        // AI traffic goes to the FastAPI security gateway; everything else
        // under /api goes to the Node core API.
        '/api/ai': {
          target: process.env.AI_GATEWAY_PROXY_TARGET || 'http://localhost:8000',
          changeOrigin: true
        },
        '/api': {
          target: process.env.API_PROXY_TARGET || 'http://localhost:5000',
          changeOrigin: true
        }
      }
    },
    build: {
      target: 'es2020',
      sourcemap: false,
      // The static deployment uses a strict CSP with script-src 'self'. Vite's
      // optional modulepreload polyfill is an inline script, so it is disabled;
      // modern browsers still preload module chunks.
      modulePreload: { polyfill: false },
      rollupOptions: {
        output: {
          manualChunks: {
            'react-vendor': ['react', 'react-dom', 'react-router-dom']
          }
        }
      }
    },
    test: {
      pool: 'forks',
      environment: 'node'
    }
  } as any;
});

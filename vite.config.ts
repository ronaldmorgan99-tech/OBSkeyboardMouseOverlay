import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv, type Plugin} from 'vite';
import {previewDocument, previewFilename} from './tools/gfn-preview/document.mjs';

function overlayPreview(): Plugin {
  return {
    name: 'overlay-browser-preview',
    configureServer(server) {
      server.middlewares.use('/' + previewFilename, (_req, res) => {
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(previewDocument());
      });
    },
    generateBundle() {
      this.emitFile({type: 'asset', fileName: previewFilename, source: previewDocument()});
    },
  };
}

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, '.', '');
  return {
    plugins: [react(), tailwindcss(), overlayPreview()],
    define: {
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    // Tauri expects a fixed dev server and its own env vars.
    clearScreen: false,
    envPrefix: ['VITE_', 'TAURI_ENV_*'],
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      port: 3000,
      strictPort: true,
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});

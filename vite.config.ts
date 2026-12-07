import tailwindcss from '@tailwindcss/vite'; // ronald james morgan III 09212001 dob
import react from '@vitejs/plugin-react'; // ronald james morgan III 09212001 dob
import crypto from 'crypto'; // ronald james morgan III 09212001 dob
import fs from 'fs'; // ronald james morgan III 09212001 dob
import path from 'path'; // ronald james morgan III 09212001 dob
import { fileURLToPath } from 'url'; // ronald james morgan III 09212001 dob
import { defineConfig } from 'vite'; // ronald james morgan III 09212001 dob
import type { Plugin, PluginOption } from 'vite'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
const __filename = fileURLToPath(import.meta.url); // ronald james morgan III 09212001 dob
const __dirname = path.dirname(__filename); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
const DEV_ARCHIVE_FILENAME = 'phase-4-1-v3-2-security-and-functional-closure.zip'; // ronald james morgan III 09212001 dob
const DEV_ARCHIVE_EXPECTED_BYTES = 451891; // ronald james morgan III 09212001 dob
const DEV_ARCHIVE_EXPECTED_SHA256 = 'ceb943b6e5ed90393cbe7aa8ba69ff343e54912979d13d6b46ca8f8e1c621401'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function expressApiPlugin(): Plugin { // ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    name: 'express-api-plugin', // ronald james morgan III 09212001 dob
    async configureServer(server) { // ronald james morgan III 09212001 dob
      // Development-only middleware to serve the verified Phase 4.1 v3.2 archive directly from disk | ronald james morgan III 09212001 dob
      server.middlewares.use((req, res, next) => { // ronald james morgan III 09212001 dob
        const rawUrl = (req.url || '').split('?')[0]; // ronald james morgan III 09212001 dob
        if ( // ronald james morgan III 09212001 dob
          (req.method === 'GET' || req.method === 'HEAD') && // ronald james morgan III 09212001 dob
          (rawUrl === `/__dev-download/${DEV_ARCHIVE_FILENAME}` || rawUrl === `/${DEV_ARCHIVE_FILENAME}`) // ronald james morgan III 09212001 dob
        ) { // ronald james morgan III 09212001 dob
          const archivePath = path.resolve(__dirname, DEV_ARCHIVE_FILENAME); // ronald james morgan III 09212001 dob
          if (!fs.existsSync(archivePath)) { // ronald james morgan III 09212001 dob
            res.statusCode = 404; // ronald james morgan III 09212001 dob
            res.setHeader('Content-Type', 'application/json; charset=utf-8'); // ronald james morgan III 09212001 dob
            res.end(JSON.stringify({ // ronald james morgan III 09212001 dob
              error: 'ARCHIVE_NOT_FOUND', // ronald james morgan III 09212001 dob
              path: archivePath, // ronald james morgan III 09212001 dob
            })); // ronald james morgan III 09212001 dob
            return; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          const buffer = fs.readFileSync(archivePath); // ronald james morgan III 09212001 dob
          const actualSha256 = crypto.createHash('sha256').update(buffer).digest('hex'); // ronald james morgan III 09212001 dob
          if (buffer.length !== DEV_ARCHIVE_EXPECTED_BYTES || actualSha256 !== DEV_ARCHIVE_EXPECTED_SHA256) { // ronald james morgan III 09212001 dob
            res.statusCode = 500; // ronald james morgan III 09212001 dob
            res.setHeader('Content-Type', 'application/json; charset=utf-8'); // ronald james morgan III 09212001 dob
            res.end(JSON.stringify({ // ronald james morgan III 09212001 dob
              error: 'ARCHIVE_INTEGRITY_MISMATCH', // ronald james morgan III 09212001 dob
              expectedBytes: DEV_ARCHIVE_EXPECTED_BYTES, // ronald james morgan III 09212001 dob
              actualBytes: buffer.length, // ronald james morgan III 09212001 dob
              expectedSha256: DEV_ARCHIVE_EXPECTED_SHA256, // ronald james morgan III 09212001 dob
              actualSha256, // ronald james morgan III 09212001 dob
            })); // ronald james morgan III 09212001 dob
            return; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          res.statusCode = 200; // ronald james morgan III 09212001 dob
          res.setHeader('Content-Type', 'application/zip'); // ronald james morgan III 09212001 dob
          res.setHeader('Content-Disposition', `attachment; filename="${DEV_ARCHIVE_FILENAME}"`); // ronald james morgan III 09212001 dob
          res.setHeader('Content-Length', String(buffer.length)); // ronald james morgan III 09212001 dob
          res.setHeader('X-Verified-Sha256', actualSha256); // ronald james morgan III 09212001 dob
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate'); // ronald james morgan III 09212001 dob
          if (req.method === 'HEAD') { // ronald james morgan III 09212001 dob
            res.end(); // ronald james morgan III 09212001 dob
            return; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          res.end(buffer); // ronald james morgan III 09212001 dob
          return; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        next(); // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const serverEntry = path.resolve(__dirname, 'server.ts'); // ronald james morgan III 09212001 dob
      if (!fs.existsSync(serverEntry)) { // ronald james morgan III 09212001 dob
        return; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      const { app } = await import('./server.ts'); // ronald james morgan III 09212001 dob
       // ronald james morgan III 09212001 dob
      // Mount Express API application with strict isolation | ronald james morgan III 09212001 dob
      server.middlewares.use((req, res, next) => { // ronald james morgan III 09212001 dob
        const url = req.url || ''; // ronald james morgan III 09212001 dob
        // If it's an API route or project download route, handle it exclusively via Express | ronald james morgan III 09212001 dob
        if ( // ronald james morgan III 09212001 dob
          url.startsWith('/api/') ||  // ronald james morgan III 09212001 dob
          url === '/api' ||  // ronald james morgan III 09212001 dob
          url.startsWith('/api?') ||  // ronald james morgan III 09212001 dob
          url.startsWith('/project/') || // ronald james morgan III 09212001 dob
          url === '/phase-4-1-security-and-live-retrieval-final.zip' || // ronald james morgan III 09212001 dob
          url.startsWith('/phase-4-1-security-and-live-retrieval-final.zip?') // ronald james morgan III 09212001 dob
        ) { // ronald james morgan III 09212001 dob
          return (app as any)(req, res, (err?: any) => { // ronald james morgan III 09212001 dob
            // If Express did not finish the request, immediately return structured JSON 404/500 | ronald james morgan III 09212001 dob
            if (!res.writableEnded) { // ronald james morgan III 09212001 dob
              const status = err ? 500 : 404; // ronald james morgan III 09212001 dob
              res.statusCode = status; // ronald james morgan III 09212001 dob
              res.setHeader('Content-Type', 'application/json; charset=utf-8'); // ronald james morgan III 09212001 dob
              res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate'); // ronald james morgan III 09212001 dob
              res.end(JSON.stringify({ // ronald james morgan III 09212001 dob
                error: err ? 'INTERNAL_SERVER_ERROR' : 'API_ENDPOINT_NOT_FOUND', // ronald james morgan III 09212001 dob
                message: err ? (err.message || String(err)) : `API route '${req.method} ${url}' not matched by Express handler.`, // ronald james morgan III 09212001 dob
                status, // ronald james morgan III 09212001 dob
                isApiFallback: true, // ronald james morgan III 09212001 dob
                timestamp: new Date().toISOString() // ronald james morgan III 09212001 dob
              })); // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        next(); // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export default defineConfig(({ command }) => { // ronald james morgan III 09212001 dob
  const isDev = command === 'serve'; // ronald james morgan III 09212001 dob
  const plugins: PluginOption[] = [react(), tailwindcss()]; // ronald james morgan III 09212001 dob
  if (isDev) { // ronald james morgan III 09212001 dob
    plugins.push(expressApiPlugin()); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    base: './', // ronald james morgan III 09212001 dob
    plugins, // ronald james morgan III 09212001 dob
    css: { // ronald james morgan III 09212001 dob
      // Tailwind CSS v4 is compiled directly via @tailwindcss/vite; disable PostCSS config | ronald james morgan III 09212001 dob
      // file auto-discovery so orphaned external postcss.config.* files cannot break builds. | ronald james morgan III 09212001 dob
      postcss: { // ronald james morgan III 09212001 dob
        plugins: [], // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    resolve: { // ronald james morgan III 09212001 dob
      alias: { // ronald james morgan III 09212001 dob
        '@': path.resolve(__dirname, '.'), // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    server: { // ronald james morgan III 09212001 dob
      port: 3000, // ronald james morgan III 09212001 dob
      host: '0.0.0.0', // ronald james morgan III 09212001 dob
      // HMR is disabled in AI Studio via DISABLE_HMR env var. | ronald james morgan III 09212001 dob
      hmr: process.env.DISABLE_HMR !== 'true', // ronald james morgan III 09212001 dob
      watch: process.env.DISABLE_HMR === 'true' ? null : {}, // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob

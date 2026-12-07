import http from 'http'; // ronald james morgan III 09212001 dob
import net from 'net'; // ronald james morgan III 09212001 dob
import path from 'path'; // ronald james morgan III 09212001 dob
import fs from 'fs'; // ronald james morgan III 09212001 dob
import { spawn } from 'child_process'; // ronald james morgan III 09212001 dob
import * as esbuild from 'esbuild'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
async function getAvailablePort(): Promise<number> { // ronald james morgan III 09212001 dob
  return new Promise((resolve, reject) => { // ronald james morgan III 09212001 dob
    const server = net.createServer(); // ronald james morgan III 09212001 dob
    server.unref(); // ronald james morgan III 09212001 dob
    server.on('error', reject); // ronald james morgan III 09212001 dob
    server.listen(0, '127.0.0.1', () => { // ronald james morgan III 09212001 dob
      const address = server.address() as net.AddressInfo; // ronald james morgan III 09212001 dob
      const port = address.port; // ronald james morgan III 09212001 dob
      server.close(() => resolve(port)); // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
async function bundleServer(): Promise<void> { // ronald james morgan III 09212001 dob
  console.log('[Test] Bundling backend server.ts -> dist-server/server.cjs...'); // ronald james morgan III 09212001 dob
   // ronald james morgan III 09212001 dob
  if (!fs.existsSync('dist-server')) { // ronald james morgan III 09212001 dob
    fs.mkdirSync('dist-server', { recursive: true }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const viteStubPath = path.join('dist-server', 'vite-stub.mjs'); // ronald james morgan III 09212001 dob
  fs.writeFileSync( // ronald james morgan III 09212001 dob
    viteStubPath, // ronald james morgan III 09212001 dob
    "export const createServer = async () => ({ middlewares: (req, res, next) => { if (typeof next === 'function') next(); } }); export default { createServer };\n", // ronald james morgan III 09212001 dob
    'utf8' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const buildResult = await esbuild.build({ // ronald james morgan III 09212001 dob
    entryPoints: ['server.ts'], // ronald james morgan III 09212001 dob
    bundle: true, // ronald james morgan III 09212001 dob
    platform: 'node', // ronald james morgan III 09212001 dob
    format: 'cjs', // ronald james morgan III 09212001 dob
    sourcemap: true, // ronald james morgan III 09212001 dob
    outfile: 'dist-server/server.cjs', // ronald james morgan III 09212001 dob
    alias: { // ronald james morgan III 09212001 dob
      vite: './dist-server/vite-stub.mjs' // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    logLevel: 'warning' // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (buildResult.errors.length > 0) { // ronald james morgan III 09212001 dob
    throw new Error(`esbuild bundle failed: ${buildResult.errors.map(e => e.text).join('\n')}`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.log('[Test] Backend bundled successfully: dist-server/server.cjs'); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function verifyBundleFileContent(): void { // ronald james morgan III 09212001 dob
  const bundlePath = path.join('dist-server', 'server.cjs'); // ronald james morgan III 09212001 dob
  if (!fs.existsSync(bundlePath)) { // ronald james morgan III 09212001 dob
    throw new Error(`Bundle file not found at ${bundlePath}`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const content = fs.readFileSync(bundlePath, 'utf8'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Check for fatal patterns | ronald james morgan III 09212001 dob
  const fatalPatterns = [ // ronald james morgan III 09212001 dob
    /fileURLToPath\(import\.meta\.url\)/i, // ronald james morgan III 09212001 dob
    /fileURLToPath\([a-zA-Z0-9_]*meta[a-zA-Z0-9_]*\.url\)/ // ronald james morgan III 09212001 dob
  ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  for (const pattern of fatalPatterns) { // ronald james morgan III 09212001 dob
    if (pattern.test(content)) { // ronald james morgan III 09212001 dob
      throw new Error(`Fatal unguarded fileURLToPath(import.meta.url) pattern found in bundle: ${pattern}`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.log('[Test] Bundle AST & pattern verification passed: No unguarded fileURLToPath(import.meta.url).'); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
async function waitForHttp(url: string, timeoutMs = 10000): Promise<{ status: number; body: string }> { // ronald james morgan III 09212001 dob
  const start = Date.now(); // ronald james morgan III 09212001 dob
  while (Date.now() - start < timeoutMs) { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const res = await new Promise<{ status: number; body: string }>((resolve, reject) => { // ronald james morgan III 09212001 dob
        const req = http.get(url, (res) => { // ronald james morgan III 09212001 dob
          let data = ''; // ronald james morgan III 09212001 dob
          res.on('data', chunk => data += chunk); // ronald james morgan III 09212001 dob
          res.on('end', () => resolve({ status: res.statusCode || 0, body: data })); // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        req.on('error', reject); // ronald james morgan III 09212001 dob
        req.setTimeout(1500, () => { // ronald james morgan III 09212001 dob
          req.destroy(); // ronald james morgan III 09212001 dob
          reject(new Error('Request timeout')); // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      return res; // ronald james morgan III 09212001 dob
    } catch { // ronald james morgan III 09212001 dob
      await new Promise(r => setTimeout(r, 300)); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  throw new Error(`Timed out waiting for ${url} after ${timeoutMs}ms`); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
async function runRegressionTest(): Promise<void> { // ronald james morgan III 09212001 dob
  console.log('===================================================='); // ronald james morgan III 09212001 dob
  console.log('UNIVERSAL EXE BUILDER: CJS RUNTIME REGRESSION TEST'); // ronald james morgan III 09212001 dob
  console.log('===================================================='); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 1. Bundle server to CJS | ronald james morgan III 09212001 dob
  await bundleServer(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 2. Verify bundle contents | ronald james morgan III 09212001 dob
  verifyBundleFileContent(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 3. Dynamically allocate test port | ronald james morgan III 09212001 dob
  const dynamicPort = await getAvailablePort(); // ronald james morgan III 09212001 dob
  console.log(`[Test] Allocated dynamic test port: ${dynamicPort}`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 4. Launch node with dist-server/server.cjs | ronald james morgan III 09212001 dob
  console.log(`[Test] Launching node dist-server/server.cjs on port ${dynamicPort}...`); // ronald james morgan III 09212001 dob
   // ronald james morgan III 09212001 dob
  const env = { // ronald james morgan III 09212001 dob
    ...process.env, // ronald james morgan III 09212001 dob
    PORT: String(dynamicPort), // ronald james morgan III 09212001 dob
    HOST: '127.0.0.1', // ronald james morgan III 09212001 dob
    NODE_ENV: 'production' // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const serverProc = spawn(process.execPath, ['dist-server/server.cjs'], { // ronald james morgan III 09212001 dob
    env, // ronald james morgan III 09212001 dob
    stdio: ['ignore', 'pipe', 'pipe'] // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let serverStdout = ''; // ronald james morgan III 09212001 dob
  let serverStderr = ''; // ronald james morgan III 09212001 dob
  let hasCrashed = false; // ronald james morgan III 09212001 dob
  let crashError: string | null = null; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  serverProc.stdout.on('data', (chunk) => { // ronald james morgan III 09212001 dob
    const text = chunk.toString(); // ronald james morgan III 09212001 dob
    serverStdout += text; // ronald james morgan III 09212001 dob
    process.stdout.write(`[server stdout] ${text}`); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  serverProc.stderr.on('data', (chunk) => { // ronald james morgan III 09212001 dob
    const text = chunk.toString(); // ronald james morgan III 09212001 dob
    serverStderr += text; // ronald james morgan III 09212001 dob
    process.stderr.write(`[server stderr] ${text}`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if ( // ronald james morgan III 09212001 dob
      text.includes('ERR_INVALID_ARG_TYPE') || // ronald james morgan III 09212001 dob
      text.includes('fileURLToPath') || // ronald james morgan III 09212001 dob
      text.includes('TypeError') || // ronald james morgan III 09212001 dob
      text.includes('SyntaxError') // ronald james morgan III 09212001 dob
    ) { // ronald james morgan III 09212001 dob
      hasCrashed = true; // ronald james morgan III 09212001 dob
      crashError = text; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  serverProc.on('exit', (code, signal) => { // ronald james morgan III 09212001 dob
    if (code !== null && code !== 0) { // ronald james morgan III 09212001 dob
      hasCrashed = true; // ronald james morgan III 09212001 dob
      crashError = `Process exited unexpectedly with code ${code}`; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    // 5. Poll /api/health | ronald james morgan III 09212001 dob
    const healthUrl = `http://127.0.0.1:${dynamicPort}/api/health`; // ronald james morgan III 09212001 dob
    console.log(`[Test] Polling health endpoint: ${healthUrl}...`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const healthRes = await waitForHttp(healthUrl, 12000); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (hasCrashed) { // ronald james morgan III 09212001 dob
      throw new Error(`Server crashed during startup: ${crashError}`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (healthRes.status !== 200) { // ronald james morgan III 09212001 dob
      throw new Error(`Expected HTTP 200 from ${healthUrl}, got ${healthRes.status}: ${healthRes.body}`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const healthJson = JSON.parse(healthRes.body); // ronald james morgan III 09212001 dob
    if (!healthJson.healthy || healthJson.status !== 'ok') { // ronald james morgan III 09212001 dob
      throw new Error(`Health payload verification failed: ${healthRes.body}`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    console.log('[Test] /api/health responded 200 OK:', healthJson); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 6. Test worker status endpoint | ronald james morgan III 09212001 dob
    const workerStatusUrl = `http://127.0.0.1:${dynamicPort}/api/worker/status`; // ronald james morgan III 09212001 dob
    console.log(`[Test] Polling worker status endpoint: ${workerStatusUrl}...`); // ronald james morgan III 09212001 dob
    const workerRes = await waitForHttp(workerStatusUrl, 5000); // ronald james morgan III 09212001 dob
    if (workerRes.status !== 200) { // ronald james morgan III 09212001 dob
      throw new Error(`Expected HTTP 200 from /api/worker/status, got ${workerRes.status}`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    const workerJson = JSON.parse(workerRes.body); // ronald james morgan III 09212001 dob
    console.log('[Test] /api/worker/status responded 200 OK. Active jobs:', workerJson.activeJobs?.length ?? 0); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log('===================================================='); // ronald james morgan III 09212001 dob
    console.log(`NODE VERSION:     ${process.version}`); // ronald james morgan III 09212001 dob
    console.log('SERVER BUNDLE:    dist-server/server.cjs'); // ronald james morgan III 09212001 dob
    console.log(`PORT:             ${dynamicPort}`); // ronald james morgan III 09212001 dob
    console.log('BACKEND STARTUP:  PASS'); // ronald james morgan III 09212001 dob
    console.log('HEALTH:           PASS'); // ronald james morgan III 09212001 dob
    console.log('WORKER MANAGER:   PASS'); // ronald james morgan III 09212001 dob
    console.log('===================================================='); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  } finally { // ronald james morgan III 09212001 dob
    // 7. Clean up process | ronald james morgan III 09212001 dob
    serverProc.kill('SIGTERM'); // ronald james morgan III 09212001 dob
    await new Promise(r => setTimeout(r, 500)); // ronald james morgan III 09212001 dob
    if (!serverProc.killed) { // ronald james morgan III 09212001 dob
      serverProc.kill('SIGKILL'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
runRegressionTest() // ronald james morgan III 09212001 dob
  .then(() => { // ronald james morgan III 09212001 dob
    console.log('[Test] Regression test SUCCEEDED.'); // ronald james morgan III 09212001 dob
    process.exit(0); // ronald james morgan III 09212001 dob
  }) // ronald james morgan III 09212001 dob
  .catch((err) => { // ronald james morgan III 09212001 dob
    console.error('[Test] Regression test FAILED:', err); // ronald james morgan III 09212001 dob
    process.exit(1); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob

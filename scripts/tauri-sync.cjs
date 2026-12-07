#!/usr/bin/env node
/** ronald james morgan III 09212001 dob
 * Cross-Platform Tauri Resource Sync & Verification Script ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * Ensures: ronald james morgan III 09212001 dob
 * 1. dist/server.cjs or dist-server/server.cjs is synchronized to src-tauri/dist-server/server.cjs ronald james morgan III 09212001 dob
 * 2. Windows x64 node.exe is synchronized to src-tauri/dist-server/node.exe and dist-server/node.exe ronald james morgan III 09212001 dob
 * 3. node.exe is verified as valid non-zero Windows PE32+ (x64/AMD64) binary ronald james morgan III 09212001 dob
 * 4. Staged files conform to Tauri bundle.resources ["dist-server/*"] requirements ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
const fs = require('fs'); // ronald james morgan III 09212001 dob
const path = require('path'); // ronald james morgan III 09212001 dob
const crypto = require('crypto'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
const cwd = process.cwd(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function log(msg) { // ronald james morgan III 09212001 dob
  console.log(`[tauri-sync] ${msg}`); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function error(msg) { // ronald james morgan III 09212001 dob
  console.error(`[tauri-sync ERROR] ${msg}`); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function ensureDir(dirPath) { // ronald james morgan III 09212001 dob
  if (!fs.existsSync(dirPath)) { // ronald james morgan III 09212001 dob
    fs.mkdirSync(dirPath, { recursive: true }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function copyFile(src, dest) { // ronald james morgan III 09212001 dob
  ensureDir(path.dirname(dest)); // ronald james morgan III 09212001 dob
  fs.copyFileSync(src, dest); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function validateBackendBundle(filePath) { // ronald james morgan III 09212001 dob
  if (!fs.existsSync(filePath)) { // ronald james morgan III 09212001 dob
    return { valid: false, error: `Backend bundle does not exist: ${filePath}` }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const stat = fs.statSync(filePath); // ronald james morgan III 09212001 dob
  if (stat.size < 512) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      error: `Backend bundle is too small (${stat.size} bytes < 512 bytes) — likely a placeholder or empty file: ${filePath}` // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const head = fs.readFileSync(filePath, 'utf8').slice(0, 512); // ronald james morgan III 09212001 dob
  if (/^\s*\/\/\s*Staged backend bundle placeholder/i.test(head)) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      error: `Fake backend bundle placeholder detected in ${filePath}. Run a real esbuild server bundle instead.` // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return { valid: true, size: stat.size }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function validatePe32PlusX64(filePath) { // ronald james morgan III 09212001 dob
  if (!fs.existsSync(filePath)) { // ronald james morgan III 09212001 dob
    return { valid: false, error: `File does not exist: ${filePath}` }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const stat = fs.statSync(filePath); // ronald james morgan III 09212001 dob
  if (stat.size < 256) { // ronald james morgan III 09212001 dob
    return { valid: false, error: `File size too small: ${stat.size} bytes` }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const fd = fs.openSync(filePath, 'r'); // ronald james morgan III 09212001 dob
  const buffer = Buffer.alloc(512); // ronald james morgan III 09212001 dob
  fs.readSync(fd, buffer, 0, 512, 0); // ronald james morgan III 09212001 dob
  fs.closeSync(fd); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // DOS header check: 'MZ' (0x4D, 0x5A) | ronald james morgan III 09212001 dob
  if (buffer[0] !== 0x4D || buffer[1] !== 0x5A) { // ronald james morgan III 09212001 dob
    return { valid: false, error: `Invalid DOS signature: 0x${buffer[0].toString(16)} 0x${buffer[1].toString(16)} (expected MZ)` }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // PE header offset at 0x3C | ronald james morgan III 09212001 dob
  const peOffset = buffer.readInt32LE(0x3C); // ronald james morgan III 09212001 dob
  if (peOffset <= 0 || peOffset + 24 > stat.size) { // ronald james morgan III 09212001 dob
    return { valid: false, error: `Invalid PE header offset: ${peOffset}` }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let peBuf = Buffer.alloc(24); // ronald james morgan III 09212001 dob
  const fd2 = fs.openSync(filePath, 'r'); // ronald james morgan III 09212001 dob
  fs.readSync(fd2, peBuf, 0, 24, peOffset); // ronald james morgan III 09212001 dob
  fs.closeSync(fd2); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // PE signature 'PE\0\0' (0x00004550) | ronald james morgan III 09212001 dob
  const peSig = peBuf.readUInt32LE(0); // ronald james morgan III 09212001 dob
  if (peSig !== 0x00004550) { // ronald james morgan III 09212001 dob
    return { valid: false, error: `Invalid PE signature: 0x${peSig.toString(16)} (expected 0x00004550)` }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Machine architecture at offset + 4 | ronald james morgan III 09212001 dob
  const machine = peBuf.readUInt16LE(4); // ronald james morgan III 09212001 dob
  if (machine !== 0x8664) { // ronald james morgan III 09212001 dob
    return { valid: false, error: `Invalid machine architecture: 0x${machine.toString(16)} (expected 0x8664 AMD64/x64)` }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { valid: true, size: stat.size, machine }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function computeSha256(filePath) { // ronald james morgan III 09212001 dob
  if (!fs.existsSync(filePath)) return 'N/A'; // ronald james morgan III 09212001 dob
  const data = fs.readFileSync(filePath); // ronald james morgan III 09212001 dob
  return crypto.createHash('sha256').update(data).digest('hex'); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function runSync(options = {}) { // ronald james morgan III 09212001 dob
  const bundleOnly = Boolean( // ronald james morgan III 09212001 dob
    options.bundleOnly || // ronald james morgan III 09212001 dob
      process.argv.includes('--bundle-only') || // ronald james morgan III 09212001 dob
      process.env.TAURI_SYNC_BUNDLE_ONLY === '1' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
  log(`Starting cross-platform Tauri resource synchronization (${bundleOnly ? 'bundle-only' : 'full'})...`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 1. Resolve and synchronize backend bundle (prioritize freshly bundled dist-server/server.cjs, then dist/server.cjs) | ronald james morgan III 09212001 dob
  let backendSrc = null; // ronald james morgan III 09212001 dob
  let rejectedReason = null; // ronald james morgan III 09212001 dob
  const candidatesBundle = [ // ronald james morgan III 09212001 dob
    path.join(cwd, 'dist-server', 'server.cjs'), // ronald james morgan III 09212001 dob
    path.join(cwd, 'dist', 'server.cjs'), // ronald james morgan III 09212001 dob
    path.join(cwd, 'src-tauri', 'dist-server', 'server.cjs') // ronald james morgan III 09212001 dob
  ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  for (const c of candidatesBundle) { // ronald james morgan III 09212001 dob
    if (fs.existsSync(c)) { // ronald james morgan III 09212001 dob
      const check = validateBackendBundle(c); // ronald james morgan III 09212001 dob
      if (check.valid) { // ronald james morgan III 09212001 dob
        backendSrc = c; // ronald james morgan III 09212001 dob
        break; // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        rejectedReason = check.error; // ronald james morgan III 09212001 dob
        error(`Rejecting invalid backend candidate ${c}: ${check.error}`); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!backendSrc) { // ronald james morgan III 09212001 dob
    error( // ronald james morgan III 09212001 dob
      rejectedReason || // ronald james morgan III 09212001 dob
        'Valid backend bundle server.cjs not found in dist/, dist-server/, or src-tauri/dist-server/. Run `bun run build` first.' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    process.exit(1); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  log(`Found verified backend bundle at: ${backendSrc}`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Ensure dist-server and src-tauri/dist-server exist | ronald james morgan III 09212001 dob
  const distServerDir = path.join(cwd, 'dist-server'); // ronald james morgan III 09212001 dob
  const srcTauriDistServerDir = path.join(cwd, 'src-tauri', 'dist-server'); // ronald james morgan III 09212001 dob
  ensureDir(distServerDir); // ronald james morgan III 09212001 dob
  ensureDir(srcTauriDistServerDir); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const destBundle1 = path.join(distServerDir, 'server.cjs'); // ronald james morgan III 09212001 dob
  const destBundle2 = path.join(srcTauriDistServerDir, 'server.cjs'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (backendSrc !== destBundle1) copyFile(backendSrc, destBundle1); // ronald james morgan III 09212001 dob
  if (backendSrc !== destBundle2) copyFile(backendSrc, destBundle2); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const stagedCheck = validateBackendBundle(destBundle2); // ronald james morgan III 09212001 dob
  if (!stagedCheck.valid) { // ronald james morgan III 09212001 dob
    error(`Final staged bundle validation failed: ${stagedCheck.error}`); // ronald james morgan III 09212001 dob
    process.exit(1); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Sync sourcemap if present | ronald james morgan III 09212001 dob
  const mapSrcCandidates = [ // ronald james morgan III 09212001 dob
    backendSrc + '.map', // ronald james morgan III 09212001 dob
    path.join(cwd, 'dist-server', 'server.cjs.map'), // ronald james morgan III 09212001 dob
    path.join(cwd, 'dist', 'server.cjs.map') // ronald james morgan III 09212001 dob
  ]; // ronald james morgan III 09212001 dob
  for (const m of mapSrcCandidates) { // ronald james morgan III 09212001 dob
    if (fs.existsSync(m)) { // ronald james morgan III 09212001 dob
      copyFile(m, path.join(distServerDir, 'server.cjs.map')); // ronald james morgan III 09212001 dob
      copyFile(m, path.join(srcTauriDistServerDir, 'server.cjs.map')); // ronald james morgan III 09212001 dob
      log('Synced server.cjs.map to dist-server and src-tauri/dist-server'); // ronald james morgan III 09212001 dob
      break; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Sync vite-stub.mjs if present | ronald james morgan III 09212001 dob
  const stubSrcCandidates = [ // ronald james morgan III 09212001 dob
    path.join(cwd, 'dist-server', 'vite-stub.mjs'), // ronald james morgan III 09212001 dob
    path.join(cwd, 'src-tauri', 'dist-server', 'vite-stub.mjs') // ronald james morgan III 09212001 dob
  ]; // ronald james morgan III 09212001 dob
  for (const s of stubSrcCandidates) { // ronald james morgan III 09212001 dob
    if (fs.existsSync(s)) { // ronald james morgan III 09212001 dob
      copyFile(s, path.join(distServerDir, 'vite-stub.mjs')); // ronald james morgan III 09212001 dob
      copyFile(s, path.join(srcTauriDistServerDir, 'vite-stub.mjs')); // ronald james morgan III 09212001 dob
      break; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Sync copied native addons (.node, .wasm, .dll) and staged node_modules from dist-server -> src-tauri/dist-server | ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    for (const entry of fs.readdirSync(distServerDir, { withFileTypes: true })) { // ronald james morgan III 09212001 dob
      const srcPath = path.join(distServerDir, entry.name); // ronald james morgan III 09212001 dob
      const dstPath = path.join(srcTauriDistServerDir, entry.name); // ronald james morgan III 09212001 dob
      if (entry.isFile() && /\.(node|wasm|dll|so|dylib)$/i.test(entry.name)) { // ronald james morgan III 09212001 dob
        copyFile(srcPath, dstPath); // ronald james morgan III 09212001 dob
      } else if (entry.isDirectory() && entry.name === 'node_modules') { // ronald james morgan III 09212001 dob
        fs.cpSync(srcPath, dstPath, { recursive: true, force: true }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } catch {} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (bundleOnly) { // ronald james morgan III 09212001 dob
    const bundleStat = fs.statSync(destBundle2); // ronald james morgan III 09212001 dob
    log(`Bundle-only synchronization succeeded: ${destBundle2} (${bundleStat.size} bytes)`); // ronald james morgan III 09212001 dob
    return { destBundle1, destBundle2, bundleSize: bundleStat.size }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 2. Resolve and synchronize node.exe | ronald james morgan III 09212001 dob
  let nodeSrc = null; // ronald james morgan III 09212001 dob
  const candidatesNode = [ // ronald james morgan III 09212001 dob
    path.join(srcTauriDistServerDir, 'node.exe'), // ronald james morgan III 09212001 dob
    path.join(distServerDir, 'node.exe'), // ronald james morgan III 09212001 dob
    path.join(cwd, 'src-tauri', 'binaries', 'node.exe'), // ronald james morgan III 09212001 dob
    path.join(cwd, 'src-tauri', 'binaries', 'node-x86_64-pc-windows-msvc.exe'), // ronald james morgan III 09212001 dob
    path.join(cwd, 'binaries', 'node.exe'), // ronald james morgan III 09212001 dob
    path.join(cwd, 'binaries', 'node-x86_64-pc-windows-msvc.exe') // ronald james morgan III 09212001 dob
  ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  for (const n of candidatesNode) { // ronald james morgan III 09212001 dob
    if (fs.existsSync(n)) { // ronald james morgan III 09212001 dob
      const peRes = validatePe32PlusX64(n); // ronald james morgan III 09212001 dob
      if (peRes.valid) { // ronald james morgan III 09212001 dob
        nodeSrc = n; // ronald james morgan III 09212001 dob
        break; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!nodeSrc) { // ronald james morgan III 09212001 dob
    error('Valid Windows x64 node.exe not found in candidate staging directories.'); // ronald james morgan III 09212001 dob
    error('Checked candidates: ' + candidatesNode.join(', ')); // ronald james morgan III 09212001 dob
    process.exit(1); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const destNode1 = path.join(srcTauriDistServerDir, 'node.exe'); // ronald james morgan III 09212001 dob
  const destNode2 = path.join(distServerDir, 'node.exe'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (nodeSrc !== destNode1) copyFile(nodeSrc, destNode1); // ronald james morgan III 09212001 dob
  if (nodeSrc !== destNode2) copyFile(nodeSrc, destNode2); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // If src-tauri/binaries exists, also keep externalBin paths in sync | ronald james morgan III 09212001 dob
  const binariesDir = path.join(cwd, 'src-tauri', 'binaries'); // ronald james morgan III 09212001 dob
  if (fs.existsSync(binariesDir)) { // ronald james morgan III 09212001 dob
    copyFile(nodeSrc, path.join(binariesDir, 'node.exe')); // ronald james morgan III 09212001 dob
    copyFile(nodeSrc, path.join(binariesDir, 'node-x86_64-pc-windows-msvc.exe')); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 3. Final Verification | ronald james morgan III 09212001 dob
  const peCheck = validatePe32PlusX64(destNode1); // ronald james morgan III 09212001 dob
  if (!peCheck.valid) { // ronald james morgan III 09212001 dob
    error(`Validation failed for ${destNode1}: ${peCheck.error}`); // ronald james morgan III 09212001 dob
    process.exit(1); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const bundleStat = fs.statSync(destBundle2); // ronald james morgan III 09212001 dob
  const nodeSha = computeSha256(destNode1); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.log('===================================================='); // ronald james morgan III 09212001 dob
  console.log('TAURI RESOURCE SYNCHRONIZATION SUCCESSFUL'); // ronald james morgan III 09212001 dob
  console.log('===================================================='); // ronald james morgan III 09212001 dob
  console.log(`Backend bundle:     ${destBundle2} (${bundleStat.size} bytes)`); // ronald james morgan III 09212001 dob
  console.log(`Bundled node.exe:   ${destNode1} (${peCheck.size} bytes)`); // ronald james morgan III 09212001 dob
  console.log(`Architecture:       Windows x64 (AMD64, 0x8664 PE32+)`); // ronald james morgan III 09212001 dob
  console.log(`Node SHA-256:       ${nodeSha}`); // ronald james morgan III 09212001 dob
  console.log('Tauri target layout: resources/dist-server/{node.exe, server.cjs}'); // ronald james morgan III 09212001 dob
  console.log('STANDALONE EXE:     READY FOR PACKAGING (node.exe staged)'); // ronald james morgan III 09212001 dob
  console.log('===================================================='); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Only execute CLI synchronization when invoked directly (never on require() during tests) | ronald james morgan III 09212001 dob
if (require.main === module) { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    runSync(); // ronald james morgan III 09212001 dob
  } catch (err) { // ronald james morgan III 09212001 dob
    error(err.message || String(err)); // ronald james morgan III 09212001 dob
    process.exit(1); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
module.exports = { // ronald james morgan III 09212001 dob
  runSync, // ronald james morgan III 09212001 dob
  validateBackendBundle, // ronald james morgan III 09212001 dob
  validatePe32PlusX64, // ronald james morgan III 09212001 dob
  computeSha256 // ronald james morgan III 09212001 dob
}; // ronald james morgan III 09212001 dob

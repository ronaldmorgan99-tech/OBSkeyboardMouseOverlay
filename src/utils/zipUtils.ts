/** ronald james morgan III 09212001 dob
 * ZIP Extraction & Path Normalization Utility ronald james morgan III 09212001 dob
 *  ronald james morgan III 09212001 dob
 * Safely inspects archive contents, preserves complete directory structures (e.g. src/main.tsx, src-tauri/tauri.conf.json), ronald james morgan III 09212001 dob
 * and handles single-root-wrapper archives (such as GitHub codeload zips) without corrupting relative paths. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface NormalizedZipEntry { // ronald james morgan III 09212001 dob
  originalPath: string; // ronald james morgan III 09212001 dob
  cleanPath: string; // ronald james morgan III 09212001 dob
  isDir: boolean; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Calculates normalized relative paths for all entries in a ZIP archive. ronald james morgan III 09212001 dob
 * If all files are nested inside a single top-level directory (e.g., "my-repo-main/"), ronald james morgan III 09212001 dob
 * that single top-level directory is stripped so the project root matches the archive content. ronald james morgan III 09212001 dob
 * If files exist at the root level (e.g., "package.json", "index.html", "src/main.tsx"), ronald james morgan III 09212001 dob
 * no directory prefixes are stripped. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function normalizeZipEntryPaths(entryPaths: string[]): Map<string, string> { // ronald james morgan III 09212001 dob
  const pathMap = new Map<string, string>(); // ronald james morgan III 09212001 dob
  if (!entryPaths || entryPaths.length === 0) { // ronald james morgan III 09212001 dob
    return pathMap; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Helper to sanitize a single path string | ronald james morgan III 09212001 dob
  const sanitizePath = (p: string): { normalized: string; isDir: boolean } => { // ronald james morgan III 09212001 dob
    let normalized = (p || '').replace(/\\/g, '/').trim(); // ronald james morgan III 09212001 dob
    const isDir = normalized.endsWith('/'); // ronald james morgan III 09212001 dob
    normalized = normalized.replace(/^[a-zA-Z]:\//, '').replace(/^\/+/, ''); // ronald james morgan III 09212001 dob
    const segments = normalized.split('/').filter(s => s.length > 0 && s !== '.'); // ronald james morgan III 09212001 dob
    const safeSegments: string[] = []; // ronald james morgan III 09212001 dob
    for (const seg of segments) { // ronald james morgan III 09212001 dob
      if (seg === '..') { // ronald james morgan III 09212001 dob
        if (safeSegments.length > 0) { // ronald james morgan III 09212001 dob
          safeSegments.pop(); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        safeSegments.push(seg); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      normalized: safeSegments.join('/'), // ronald james morgan III 09212001 dob
      isDir: isDir || safeSegments.length === 0 // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Pre-process all entries while preserving 1:1 correspondence with original paths | ronald james morgan III 09212001 dob
  const processedEntries: Array<{ original: string; normalized: string; isDir: boolean }> = []; // ronald james morgan III 09212001 dob
  const validFiles: string[] = []; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  for (const original of entryPaths) { // ronald james morgan III 09212001 dob
    const { normalized, isDir } = sanitizePath(original); // ronald james morgan III 09212001 dob
    processedEntries.push({ original, normalized, isDir }); // ronald james morgan III 09212001 dob
    if (!isDir && normalized.length > 0) { // ronald james morgan III 09212001 dob
      validFiles.push(normalized); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (validFiles.length === 0) { // ronald james morgan III 09212001 dob
    return pathMap; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Check top-level segment for each valid file | ronald james morgan III 09212001 dob
  const firstSegments = new Set<string>(); // ronald james morgan III 09212001 dob
  let hasRootLevelFile = false; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  for (const p of validFiles) { // ronald james morgan III 09212001 dob
    const clean = p.replace(/^\/+/, ''); // ronald james morgan III 09212001 dob
    const firstSlash = clean.indexOf('/'); // ronald james morgan III 09212001 dob
    if (firstSlash === -1) { // ronald james morgan III 09212001 dob
      hasRootLevelFile = true; // ronald james morgan III 09212001 dob
      firstSegments.add(''); // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      firstSegments.add(clean.substring(0, firstSlash)); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // A single root wrapper exists ONLY IF: | ronald james morgan III 09212001 dob
  // 1. There are NO files at the root level (hasRootLevelFile === false) | ronald james morgan III 09212001 dob
  // 2. All files share exactly ONE common top-level directory name | ronald james morgan III 09212001 dob
  const shouldStripWrapper = !hasRootLevelFile && firstSegments.size === 1; // ronald james morgan III 09212001 dob
  const wrapperPrefix = shouldStripWrapper ? `${Array.from(firstSegments)[0]}/` : ''; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  for (const entry of processedEntries) { // ronald james morgan III 09212001 dob
    if (entry.isDir || !entry.normalized) { // ronald james morgan III 09212001 dob
      continue; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    let clean = entry.normalized.replace(/^\/+/, ''); // ronald james morgan III 09212001 dob
    if (shouldStripWrapper && clean.startsWith(wrapperPrefix)) { // ronald james morgan III 09212001 dob
      clean = clean.substring(wrapperPrefix.length); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    pathMap.set(entry.original, clean); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return pathMap; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Checks if a relative file path should be included in project source ingestion. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function isSourceFileCandidate(filePath: string): boolean { // ronald james morgan III 09212001 dob
  const p = filePath.replace(/\\/g, '/').toLowerCase(); // ronald james morgan III 09212001 dob
  const fileName = p.split('/').pop() || ''; // ronald james morgan III 09212001 dob
   // ronald james morgan III 09212001 dob
  // Exclude unwanted directories | ronald james morgan III 09212001 dob
  if ( // ronald james morgan III 09212001 dob
    p.startsWith('node_modules/') || // ronald james morgan III 09212001 dob
    p.includes('/node_modules/') || // ronald james morgan III 09212001 dob
    p.startsWith('.git/') || // ronald james morgan III 09212001 dob
    p.includes('/.git/') || // ronald james morgan III 09212001 dob
    p.startsWith('dist/') || // ronald james morgan III 09212001 dob
    p.includes('/dist/') || // ronald james morgan III 09212001 dob
    p.startsWith('build/') || // ronald james morgan III 09212001 dob
    p.includes('/build/') || // ronald james morgan III 09212001 dob
    p.startsWith('.next/') || // ronald james morgan III 09212001 dob
    p.startsWith('.turbo/') || // ronald james morgan III 09212001 dob
    p.startsWith('target/') || // ronald james morgan III 09212001 dob
    p.includes('/target/') || // ronald james morgan III 09212001 dob
    p.startsWith('.venv/') || // ronald james morgan III 09212001 dob
    p.includes('/.venv/') || // ronald james morgan III 09212001 dob
    p.startsWith('__pycache__/') || // ronald james morgan III 09212001 dob
    p.includes('/__pycache__/') // ronald james morgan III 09212001 dob
  ) { // ronald james morgan III 09212001 dob
    return false; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Exclude sensitive files (secrets, keys, environment variables) | ronald james morgan III 09212001 dob
  if ( // ronald james morgan III 09212001 dob
    fileName.startsWith('.env') || // ronald james morgan III 09212001 dob
    fileName === 'credentials.json' || // ronald james morgan III 09212001 dob
    fileName.startsWith('client_secret') || // ronald james morgan III 09212001 dob
    fileName.startsWith('service-account') || // ronald james morgan III 09212001 dob
    fileName.endsWith('.pem') || // ronald james morgan III 09212001 dob
    fileName.endsWith('.key') || // ronald james morgan III 09212001 dob
    fileName.startsWith('id_rsa') || // ronald james morgan III 09212001 dob
    fileName.startsWith('id_ed25519') // ronald james morgan III 09212001 dob
  ) { // ronald james morgan III 09212001 dob
    return false; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Exclude huge binary artifacts but keep icons / configs | ronald james morgan III 09212001 dob
  if (p.endsWith('.exe') || p.endsWith('.dll') || p.endsWith('.so') || p.endsWith('.dylib') || p.endsWith('.zip')) { // ronald james morgan III 09212001 dob
    return false; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return true; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Checks if a relative file path points to a binary asset (icon, image, font, etc.). ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function isBinaryFilePath(filePath: string): boolean { // ronald james morgan III 09212001 dob
  if (!filePath || typeof filePath !== 'string') return false; // ronald james morgan III 09212001 dob
  return /\.(ico|png|jpg|jpeg|gif|webp|icns|woff|woff2|ttf|eot|zip|exe|dll|dylib|so|bin|bmp|cur|ani)$/i.test(filePath); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Determines if a given string represents valid Base64 encoded data. ronald james morgan III 09212001 dob
 * Designed to be memory-safe and O(1) in allocation even for large files. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function isBase64String(str: string): boolean { // ronald james morgan III 09212001 dob
  if (!str || typeof str !== 'string') return false; // ronald james morgan III 09212001 dob
  const clean = str.trim(); // ronald james morgan III 09212001 dob
  if (clean.length === 0 || clean.length % 4 !== 0) return false; // ronald james morgan III 09212001 dob
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(clean)) return false; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const sample = clean.slice(0, 256); // ronald james morgan III 09212001 dob
    if (typeof atob === 'function') { // ronald james morgan III 09212001 dob
      atob(sample); // ronald james morgan III 09212001 dob
    } else if (typeof Buffer !== 'undefined') { // ronald james morgan III 09212001 dob
      Buffer.from(sample, 'base64'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return true; // ronald james morgan III 09212001 dob
  } catch { // ronald james morgan III 09212001 dob
    return false; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Safely adds a file to a JSZip archive. ronald james morgan III 09212001 dob
 * If the file is a binary path and the content is a Base64 string, ronald james morgan III 09212001 dob
 * it instructs JSZip to decode it as binary data ({ base64: true }), ronald james morgan III 09212001 dob
 * preventing ASCII/UTF-8 corruption of compiled icons and assets. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function addFileToZip(zip: any, filePath: string, content: string | Uint8Array | any): void { // ronald james morgan III 09212001 dob
  if (content instanceof Uint8Array || (typeof Buffer !== 'undefined' && Buffer.isBuffer(content))) { // ronald james morgan III 09212001 dob
    zip.file(filePath, content); // ronald james morgan III 09212001 dob
    return; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (typeof content === 'string') { // ronald james morgan III 09212001 dob
    if (isBinaryFilePath(filePath) && isBase64String(content)) { // ronald james morgan III 09212001 dob
      zip.file(filePath, content.trim(), { base64: true }); // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      zip.file(filePath, content); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    zip.file(filePath, content); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Selects the primary Windows application executable from a list of candidate filenames. ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * Implements the exact 3-tier priority ranking used by the build workflow: ronald james morgan III 09212001 dob
 * Priority 1: Exact match on project name (case-insensitive, ignoring punctuation). ronald james morgan III 09212001 dob
 * Priority 2: Substring match where candidate filename contains the cleaned project name. ronald james morgan III 09212001 dob
 * Priority 3: Non-generic executable (filtering out helpers, installers, uninstalls, updaters, build tools). ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * Falls back to the candidate with the highest relevance or the first candidate if all else fails. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function selectPrimaryExecutable(candidates: string[], projectName: string = 'Application'): string | null { // ronald james morgan III 09212001 dob
  if (!candidates || candidates.length === 0) return null; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Filter only .exe files | ronald james morgan III 09212001 dob
  const allExeCandidates = candidates.filter(c => c.toLowerCase().endsWith('.exe')); // ronald james morgan III 09212001 dob
  if (allExeCandidates.length === 0) return null; // ronald james morgan III 09212001 dob
  if (allExeCandidates.length === 1) return allExeCandidates[0]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const getBaseName = (p: string) => { // ronald james morgan III 09212001 dob
    const normalized = p.replace(/\\/g, '/'); // ronald james morgan III 09212001 dob
    const filename = normalized.split('/').pop() || normalized; // ronald james morgan III 09212001 dob
    return filename.replace(/\.exe$/i, ''); // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const genericHelpers = new Set([ // ronald james morgan III 09212001 dob
    'helper', 'launcher', 'runner', 'build', 'runtime', 'server', 'client', // ronald james morgan III 09212001 dob
    'test', 'setup', 'update', 'updater', 'installer', 'unins000', 'uninstall', // ronald james morgan III 09212001 dob
    'node', 'node-x86_64-pc-windows-msvc', 'npm', 'cargo', 'rustc', 'python', 'pyinstaller', 'elevate', // ronald james morgan III 09212001 dob
    'vc_redist.x64', 'vc_redist.x86', 'webview2_setup', 'webview2setup' // ronald james morgan III 09212001 dob
  ]); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const isSidecarOrHelperCandidate = (p: string): boolean => { // ronald james morgan III 09212001 dob
    const norm = p.replace(/\\/g, '/').toLowerCase(); // ronald james morgan III 09212001 dob
    const base = getBaseName(norm).toLowerCase(); // ronald james morgan III 09212001 dob
    if ( // ronald james morgan III 09212001 dob
      norm.startsWith('resources/') || // ronald james morgan III 09212001 dob
      norm.includes('/resources/') || // ronald james morgan III 09212001 dob
      norm.startsWith('binaries/') || // ronald james morgan III 09212001 dob
      norm.includes('/binaries/') || // ronald james morgan III 09212001 dob
      norm.startsWith('dist-server/') || // ronald james morgan III 09212001 dob
      norm.includes('/dist-server/') // ronald james morgan III 09212001 dob
    ) { // ronald james morgan III 09212001 dob
      return true; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if ( // ronald james morgan III 09212001 dob
      genericHelpers.has(base) || // ronald james morgan III 09212001 dob
      base.startsWith('unins') || // ronald james morgan III 09212001 dob
      base.startsWith('node-x86_64') || // ronald james morgan III 09212001 dob
      base.startsWith('build-script-') // ronald james morgan III 09212001 dob
    ) { // ronald james morgan III 09212001 dob
      return true; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return false; // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Prefer non-sidecar candidates whenever at least one primary executable exists | ronald james morgan III 09212001 dob
  const primaryPool = allExeCandidates.filter(c => !isSidecarOrHelperCandidate(c)); // ronald james morgan III 09212001 dob
  const exeCandidates = primaryPool.length > 0 ? primaryPool : allExeCandidates; // ronald james morgan III 09212001 dob
  if (exeCandidates.length === 1) return exeCandidates[0]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const cleanProjectName = projectName.trim().replace(/\.exe$/i, '').replace(/\s+/g, '-').replace(/[^a-zA-Z0-9_-]/g, '') || 'Application'; // ronald james morgan III 09212001 dob
  const projCleanNoPunct = cleanProjectName.replace(/[^a-zA-Z0-9]/g, '').toLowerCase(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Priority 1: Exact name match (ignoring punctuation, spaces, hyphens, and case) | ronald james morgan III 09212001 dob
  for (const cand of exeCandidates) { // ronald james morgan III 09212001 dob
    const base = getBaseName(cand); // ronald james morgan III 09212001 dob
    const candClean = base.replace(/[^a-zA-Z0-9]/g, '').toLowerCase(); // ronald james morgan III 09212001 dob
    if (candClean === projCleanNoPunct || base.toLowerCase() === cleanProjectName.toLowerCase()) { // ronald james morgan III 09212001 dob
      return cand; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Priority 2: Candidate contains project name (preferring non-setup binaries over -setup.exe) | ronald james morgan III 09212001 dob
  if (projCleanNoPunct.length >= 3 && projCleanNoPunct !== 'universalapp' && projCleanNoPunct !== 'application') { // ronald james morgan III 09212001 dob
    const matching = exeCandidates.filter(cand => { // ronald james morgan III 09212001 dob
      const base = getBaseName(cand); // ronald james morgan III 09212001 dob
      const candClean = base.replace(/[^a-zA-Z0-9]/g, '').toLowerCase(); // ronald james morgan III 09212001 dob
      return candClean.includes(projCleanNoPunct); // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    if (matching.length > 0) { // ronald james morgan III 09212001 dob
      const nonInstaller = matching.find(c => !/(-setup|_setup|installer)$/i.test(getBaseName(c))); // ronald james morgan III 09212001 dob
      return nonInstaller || matching[0]; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Priority 3: Match meaningful word stems from multi-word project name (preferring standalone .exe over -setup.exe) | ronald james morgan III 09212001 dob
  const stopWords = new Set(['ai', 'agent', 'app', 'application', 'desktop', 'tool', 'client', 'windows', 'win', 'x64', 'gui', 'cli', 'test', 'universal']); // ronald james morgan III 09212001 dob
  const projWords = cleanProjectName // ronald james morgan III 09212001 dob
    .toLowerCase() // ronald james morgan III 09212001 dob
    .split(/[^a-z0-9]+/i) // ronald james morgan III 09212001 dob
    .filter(w => w.length >= 3 && !stopWords.has(w)); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (projWords.length > 0) { // ronald james morgan III 09212001 dob
    let bestWordCandidate: string | null = null; // ronald james morgan III 09212001 dob
    let maxMatchedCount = 0; // ronald james morgan III 09212001 dob
    let bestIsInstaller = true; // ronald james morgan III 09212001 dob
    for (const cand of exeCandidates) { // ronald james morgan III 09212001 dob
      const base = getBaseName(cand).toLowerCase(); // ronald james morgan III 09212001 dob
      const candClean = base.replace(/[^a-zA-Z0-9]/g, ''); // ronald james morgan III 09212001 dob
      const matched = projWords.filter(w => candClean.includes(w)); // ronald james morgan III 09212001 dob
      const candIsInstaller = /(-setup|_setup|installer)$/i.test(base); // ronald james morgan III 09212001 dob
      if ( // ronald james morgan III 09212001 dob
        matched.length > maxMatchedCount || // ronald james morgan III 09212001 dob
        (matched.length === maxMatchedCount && matched.length > 0 && bestIsInstaller && !candIsInstaller) // ronald james morgan III 09212001 dob
      ) { // ronald james morgan III 09212001 dob
        maxMatchedCount = matched.length; // ronald james morgan III 09212001 dob
        bestWordCandidate = cand; // ronald james morgan III 09212001 dob
        bestIsInstaller = candIsInstaller; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (bestWordCandidate && maxMatchedCount > 0) { // ronald james morgan III 09212001 dob
      return bestWordCandidate; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Priority 4: Prefer root-level .exe (no slash in path) over nested .exe | ronald james morgan III 09212001 dob
  const rootLevel = exeCandidates.filter(c => !c.replace(/\\/g, '/').includes('/')); // ronald james morgan III 09212001 dob
  if (rootLevel.length > 0) { // ronald james morgan III 09212001 dob
    return rootLevel[0]; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return exeCandidates[0]; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob

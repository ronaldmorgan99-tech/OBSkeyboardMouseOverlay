import path from 'path'; // ronald james morgan III 09212001 dob
import { fileURLToPath } from 'url'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Universal EXE Builder - Centralized Runtime Path & Module Environment Helper ronald james morgan III 09212001 dob
 *  ronald james morgan III 09212001 dob
 * Safely resolves runtime paths in both: ronald james morgan III 09212001 dob
 * 1. CommonJS bundled runtime (dist-server/server.cjs) ronald james morgan III 09212001 dob
 * 2. ESM / TSX development runtime (tsx server.ts) ronald james morgan III 09212001 dob
 *  ronald james morgan III 09212001 dob
 * Guarantees that undefined or invalid values are NEVER passed to fileURLToPath(). ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Resolves the absolute path to the currently executing file. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function getRuntimeFilename(callerMetaUrl?: string): string { // ronald james morgan III 09212001 dob
  // 1. CommonJS environment: __filename is defined and valid | ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    if (typeof __filename === 'string' && __filename.length > 0) { // ronald james morgan III 09212001 dob
      return path.resolve(__filename); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } catch { // ronald james morgan III 09212001 dob
    // In pure ESM environments __filename is not defined // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 2. Caller provided ESM import.meta.url | ronald james morgan III 09212001 dob
  if (callerMetaUrl && typeof callerMetaUrl === 'string' && callerMetaUrl.length > 0) { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      return path.resolve(fileURLToPath(callerMetaUrl)); // ronald james morgan III 09212001 dob
    } catch { // ronald james morgan III 09212001 dob
      // Malformed or unparseable URL // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 3. Module ESM import.meta.url if available | ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    if ( // ronald james morgan III 09212001 dob
      typeof import.meta !== 'undefined' && // ronald james morgan III 09212001 dob
      typeof import.meta.url === 'string' && // ronald james morgan III 09212001 dob
      import.meta.url.length > 0 // ronald james morgan III 09212001 dob
    ) { // ronald james morgan III 09212001 dob
      return path.resolve(fileURLToPath(import.meta.url)); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } catch { // ronald james morgan III 09212001 dob
    // Fall through to argv // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 4. Fallback to process.argv[1] (entrypoint script passed to Node) | ronald james morgan III 09212001 dob
  if (process.argv && typeof process.argv[1] === 'string' && process.argv[1].length > 0) { // ronald james morgan III 09212001 dob
    return path.resolve(process.argv[1]); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 5. Ultimate fallback to current working directory | ronald james morgan III 09212001 dob
  return path.resolve(process.cwd(), 'server.cjs'); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Resolves the directory of the currently executing file. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function getRuntimeDirectory(callerMetaUrl?: string): string { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    if (typeof __dirname === 'string' && __dirname.length > 0) { // ronald james morgan III 09212001 dob
      return path.resolve(__dirname); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } catch { // ronald james morgan III 09212001 dob
    // In pure ESM environments __dirname is not defined // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return path.dirname(getRuntimeFilename(callerMetaUrl)); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Normalizes a file path for cross-platform comparison (case-insensitive on Windows, uniform slashes). ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function normalizePathForComparison(p: string): string { // ronald james morgan III 09212001 dob
  const resolved = path.resolve(p).replace(/\\/g, '/'); // ronald james morgan III 09212001 dob
  return process.platform === 'win32' ? resolved.toLowerCase() : resolved; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Determines whether the given file or the current runtime file was invoked directly ronald james morgan III 09212001 dob
 * as the Node.js entry point (equivalent to `require.main === module` or `fileURLToPath(import.meta.url) === process.argv[1]`). ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * Accounts for Windows drive letter casing and relative invocation. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function isMainModule(customFilename?: string, callerMetaUrl?: string): boolean { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const invokedScript = process.argv && process.argv[1]; // ronald james morgan III 09212001 dob
    if (!invokedScript || typeof invokedScript !== 'string') { // ronald james morgan III 09212001 dob
      return false; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const currentRuntimeFile = customFilename || getRuntimeFilename(callerMetaUrl); // ronald james morgan III 09212001 dob
    return normalizePathForComparison(currentRuntimeFile) === normalizePathForComparison(invokedScript); // ronald james morgan III 09212001 dob
  } catch { // ronald james morgan III 09212001 dob
    return false; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob

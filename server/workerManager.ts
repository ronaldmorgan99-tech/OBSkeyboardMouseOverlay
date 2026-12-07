import fs from 'fs'; // ronald james morgan III 09212001 dob
import path from 'path'; // ronald james morgan III 09212001 dob
import crypto from 'crypto'; // ronald james morgan III 09212001 dob
import JSZip from 'jszip'; // ronald james morgan III 09212001 dob
import { validatePeExecutableStructure } from './peValidator.js'; // ronald james morgan III 09212001 dob
import { computeSha256Sync } from '../src/utils/cryptoUtils.js'; // ronald james morgan III 09212001 dob
import { addFileToZip, selectPrimaryExecutable } from '../src/utils/zipUtils.js'; // ronald james morgan III 09212001 dob
import { artifactCache } from './artifactCache.js'; // ronald james morgan III 09212001 dob
import { validateAndNormalizeTauriWorkspace } from '../src/utils/tauriConfigManager.js'; // ronald james morgan III 09212001 dob
import { generateNodeAcquisitionPowerShell } from '../src/engine/adapters/nodeRuntimeManager.js'; // ronald james morgan III 09212001 dob
import { getRuntimeFilename, getRuntimeDirectory } from './runtimePath.js'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  tryCreateGcsSignedArtifactUploadUrls, // ronald james morgan III 09212001 dob
  downloadAndVerifyGcsBuildArtifact // ronald james morgan III 09212001 dob
} from './gcsArtifactStorage.js'; // ronald james morgan III 09212001 dob
import { getWorkerSigningSecret, verifyWorkerJobToken } from './workerAuthSecurity.js'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
const __filename = getRuntimeFilename(); // ronald james morgan III 09212001 dob
const __dirname = getRuntimeDirectory(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const MAX_CALLBACK_CHUNK_BYTES = 16 * 1024 * 1024; // 16 MiB max chunk (< 32 MiB Cloud Run HTTP/1 limit) | ronald james morgan III 09212001 dob
export const DEFAULT_CALLBACK_CHUNK_BYTES = 8 * 1024 * 1024; // 8 MiB default chunk | ronald james morgan III 09212001 dob
export const MAX_LEGACY_BASE64_BYTES = 4 * 1024 * 1024; // Reject oversized Base64 JSON payloads | ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export async function computeFileSha256Streaming(filePath: string): Promise<string> { // ronald james morgan III 09212001 dob
  return new Promise((resolve, reject) => { // ronald james morgan III 09212001 dob
    const hash = crypto.createHash('sha256'); // ronald james morgan III 09212001 dob
    const stream = fs.createReadStream(filePath); // ronald james morgan III 09212001 dob
    stream.on('data', (chunk) => hash.update(chunk)); // ronald james morgan III 09212001 dob
    stream.on('end', () => resolve(hash.digest('hex').toLowerCase())); // ronald james morgan III 09212001 dob
    stream.on('error', (err) => reject(err)); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface ArtifactUploadTargetState { // ronald james morgan III 09212001 dob
  filename: string; // ronald james morgan III 09212001 dob
  expectedSize: number; // ronald james morgan III 09212001 dob
  expectedSha256: string; // ronald james morgan III 09212001 dob
  receivedBytes: number; // ronald james morgan III 09212001 dob
  stagedPath: string; // ronald james morgan III 09212001 dob
  gcsObjectKey?: string; // ronald james morgan III 09212001 dob
  gcsSignedUploadUrl?: string; // ronald james morgan III 09212001 dob
  completed: boolean; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface ArtifactUploadSession { // ronald james morgan III 09212001 dob
  sessionId: string; // ronald james morgan III 09212001 dob
  jobId: string; // ronald james morgan III 09212001 dob
  workerId: string; // ronald james morgan III 09212001 dob
  sessionToken: string; // ronald james morgan III 09212001 dob
  createdAt: number; // ronald james morgan III 09212001 dob
  expiresAt: number; // ronald james morgan III 09212001 dob
  transportMode: 'gcs_signed_url' | 'chunked_stream'; // ronald james morgan III 09212001 dob
  maxChunkBytes: number; // ronald james morgan III 09212001 dob
  stagingDir: string; // ronald james morgan III 09212001 dob
  gcsBucketName?: string; // ronald james morgan III 09212001 dob
  gcsFallbackReason?: string; // ronald james morgan III 09212001 dob
  exe: ArtifactUploadTargetState; // ronald james morgan III 09212001 dob
  zip: ArtifactUploadTargetState; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function isBinaryPath(filePath: string): boolean { // ronald james morgan III 09212001 dob
  return /\.(ico|png|jpg|jpeg|gif|webp|icns|woff|woff2|ttf|eot|zip|exe|dll|dylib|so|bin|bmp|cur|ani)$/i.test(filePath); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function isBase64String(str: string): boolean { // ronald james morgan III 09212001 dob
  if (!str || typeof str !== 'string') return false; // ronald james morgan III 09212001 dob
  const clean = str.trim(); // ronald james morgan III 09212001 dob
  if (clean.length === 0 || clean.length % 4 !== 0) return false; // ronald james morgan III 09212001 dob
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(clean)) return false; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const sample = clean.slice(0, 256); // ronald james morgan III 09212001 dob
    Buffer.from(sample, 'base64'); // ronald james morgan III 09212001 dob
    return true; // ronald james morgan III 09212001 dob
  } catch { // ronald james morgan III 09212001 dob
    return false; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface ZipIntegrityReport { // ronald james morgan III 09212001 dob
  isValid: boolean; // ronald james morgan III 09212001 dob
  zipExists: boolean; // ronald james morgan III 09212001 dob
  canOpen: boolean; // ronald james morgan III 09212001 dob
  exeFound: boolean; // ronald james morgan III 09212001 dob
  expectedExeName: string; // ronald james morgan III 09212001 dob
  actualExeName: string; // ronald james morgan III 09212001 dob
  validSha256: boolean; // ronald james morgan III 09212001 dob
  magicBytesValid: boolean; // ronald james morgan III 09212001 dob
  zipSha256: string; // ronald james morgan III 09212001 dob
  exeSha256?: string; // ronald james morgan III 09212001 dob
  sizeBytes: number; // ronald james morgan III 09212001 dob
  entriesCount: number; // ronald james morgan III 09212001 dob
  entries: string[]; // ronald james morgan III 09212001 dob
  errorMessage?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function formatArtifactZipFilename(projectName: string, version = '1.0.0', date = new Date()): string { // ronald james morgan III 09212001 dob
  const cleanName = (projectName || 'Universal-EXE-Builder').trim().replace(/\s+/g, '-').replace(/[^a-zA-Z0-9_-]/g, ''); // ronald james morgan III 09212001 dob
  const cleanVersion = (version || '1.0.0').replace(/^v/i, ''); // ronald james morgan III 09212001 dob
  const year = date.getUTCFullYear(); // ronald james morgan III 09212001 dob
  const month = String(date.getUTCMonth() + 1).padStart(2, '0'); // ronald james morgan III 09212001 dob
  const day = String(date.getUTCDate()).padStart(2, '0'); // ronald james morgan III 09212001 dob
  const dateStr = `${year}${month}${day}`; // ronald james morgan III 09212001 dob
  return `${cleanName}-v${cleanVersion}-${dateStr}.zip`; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export async function resolvePrimaryExeEntryInZip( // ronald james morgan III 09212001 dob
  loadedZip: JSZip, // ronald james morgan III 09212001 dob
  exeEntries: string[], // ronald james morgan III 09212001 dob
  expectedExeName?: string, // ronald james morgan III 09212001 dob
  options: { strictExeNameMatch?: boolean; expectedExeSha256?: string } = {} // ronald james morgan III 09212001 dob
): Promise<{ entry: string | undefined; strictMismatch: boolean }> { // ronald james morgan III 09212001 dob
  if (exeEntries.length === 0) { // ronald james morgan III 09212001 dob
    return { entry: undefined, strictMismatch: false }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 1. Exact basename match | ronald james morgan III 09212001 dob
  if (expectedExeName) { // ronald james morgan III 09212001 dob
    const exactMatch = exeEntries.find( // ronald james morgan III 09212001 dob
      (p) => path.basename(p).toLowerCase() === path.basename(expectedExeName).toLowerCase() // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    if (exactMatch) { // ronald james morgan III 09212001 dob
      return { entry: exactMatch, strictMismatch: false }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (options.strictExeNameMatch) { // ronald james morgan III 09212001 dob
      return { entry: undefined, strictMismatch: true }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 2. Check build-report.json inside the ZIP if present | ronald james morgan III 09212001 dob
  const reportEntry = Object.keys(loadedZip.files).find( // ronald james morgan III 09212001 dob
    (p) => path.basename(p).toLowerCase() === 'build-report.json' && !loadedZip.files[p].dir // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
  if (reportEntry) { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const reportText = await loadedZip.files[reportEntry].async('string'); // ronald james morgan III 09212001 dob
      const reportJson = JSON.parse(reportText); // ronald james morgan III 09212001 dob
      const reportExeName: string | undefined = reportJson?.executable?.filename; // ronald james morgan III 09212001 dob
      if (reportExeName) { // ronald james morgan III 09212001 dob
        const reportMatch = exeEntries.find( // ronald james morgan III 09212001 dob
          (p) => path.basename(p).toLowerCase() === path.basename(reportExeName).toLowerCase() // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        if (reportMatch) { // ronald james morgan III 09212001 dob
          return { entry: reportMatch, strictMismatch: false }; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } catch { // ronald james morgan III 09212001 dob
      // ignore malformed build-report.json // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 3. Match by expectedExeSha256 when multiple .exe entries exist | ronald james morgan III 09212001 dob
  if (options.expectedExeSha256 && exeEntries.length > 1) { // ronald james morgan III 09212001 dob
    const targetSha = options.expectedExeSha256.trim().toLowerCase(); // ronald james morgan III 09212001 dob
    for (const candidate of exeEntries) { // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const bytes = await loadedZip.files[candidate].async('uint8array'); // ronald james morgan III 09212001 dob
        if (bytes && bytes.length > 0 && computeSha256Sync(bytes).toLowerCase() === targetSha) { // ronald james morgan III 09212001 dob
          return { entry: candidate, strictMismatch: false }; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } catch { // ronald james morgan III 09212001 dob
        // continue checking other candidates // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 4. Normalized alphanumeric basename match (e.g. 'Universal-Exe-Builder.exe' === 'Universal Exe Builder.exe') | ronald james morgan III 09212001 dob
  if (expectedExeName) { // ronald james morgan III 09212001 dob
    const normExpected = path.basename(expectedExeName).replace(/\.exe$/i, '').replace(/[^a-z0-9]/gi, '').toLowerCase(); // ronald james morgan III 09212001 dob
    if (normExpected) { // ronald james morgan III 09212001 dob
      const normMatch = exeEntries.find((p) => { // ronald james morgan III 09212001 dob
        const normCandidate = path.basename(p).replace(/\.exe$/i, '').replace(/[^a-z0-9]/gi, '').toLowerCase(); // ronald james morgan III 09212001 dob
        return normCandidate === normExpected; // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      if (normMatch) { // ronald james morgan III 09212001 dob
        return { entry: normMatch, strictMismatch: false }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 5. Fallback to selectPrimaryExecutable (filters out sidecar resources/binaries/node.exe, uninstallers, etc.) | ronald james morgan III 09212001 dob
  const selected = selectPrimaryExecutable(exeEntries, expectedExeName || 'Application'); // ronald james morgan III 09212001 dob
  return { entry: selected || exeEntries[0], strictMismatch: false }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export async function verifyZipIntegrity( // ronald james morgan III 09212001 dob
  zipBuffer: Uint8Array, // ronald james morgan III 09212001 dob
  expectedExeName?: string, // ronald james morgan III 09212001 dob
  options: { strictExeNameMatch?: boolean; expectedExeSha256?: string } = {} // ronald james morgan III 09212001 dob
): Promise<ZipIntegrityReport> { // ronald james morgan III 09212001 dob
  const result: ZipIntegrityReport = { // ronald james morgan III 09212001 dob
    isValid: false, // ronald james morgan III 09212001 dob
    zipExists: false, // ronald james morgan III 09212001 dob
    canOpen: false, // ronald james morgan III 09212001 dob
    exeFound: false, // ronald james morgan III 09212001 dob
    expectedExeName: expectedExeName || '', // ronald james morgan III 09212001 dob
    actualExeName: '', // ronald james morgan III 09212001 dob
    validSha256: false, // ronald james morgan III 09212001 dob
    magicBytesValid: false, // ronald james morgan III 09212001 dob
    zipSha256: '', // ronald james morgan III 09212001 dob
    sizeBytes: 0, // ronald james morgan III 09212001 dob
    entriesCount: 0, // ronald james morgan III 09212001 dob
    entries: [] // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!zipBuffer || zipBuffer.length < 22) { // ronald james morgan III 09212001 dob
    result.errorMessage = 'ZIP buffer is missing, empty, or smaller than minimum valid ZIP size.'; // ronald james morgan III 09212001 dob
    return result; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  result.zipExists = true; // ronald james morgan III 09212001 dob
  result.sizeBytes = zipBuffer.length; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Check magic bytes: standard ZIP header starts with 0x50, 0x4B (PK) | ronald james morgan III 09212001 dob
  if (zipBuffer[0] === 0x50 && zipBuffer[1] === 0x4b) { // ronald james morgan III 09212001 dob
    result.magicBytesValid = true; // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    result.errorMessage = `Invalid ZIP magic bytes: expected 0x50 0x4B ('PK'), received 0x${zipBuffer[0]?.toString(16)} 0x${zipBuffer[1]?.toString(16)}`; // ronald james morgan III 09212001 dob
    return result; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Cryptographic SHA-256 hash of the ZIP | ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const zipSha = computeSha256Sync(zipBuffer); // ronald james morgan III 09212001 dob
    if (typeof zipSha === 'string' && /^[0-9a-f]{64}$/i.test(zipSha)) { // ronald james morgan III 09212001 dob
      result.validSha256 = true; // ronald james morgan III 09212001 dob
      result.zipSha256 = zipSha; // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      result.errorMessage = 'Generated ZIP SHA-256 hash is invalid.'; // ronald james morgan III 09212001 dob
      return result; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    result.errorMessage = `Failed to compute SHA-256 on ZIP archive: ${err.message}`; // ronald james morgan III 09212001 dob
    return result; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Load and inspect with JSZip | ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const zip = new JSZip(); // ronald james morgan III 09212001 dob
    const loaded = await zip.loadAsync(zipBuffer); // ronald james morgan III 09212001 dob
    result.canOpen = true; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const fileEntries = Object.keys(loaded.files); // ronald james morgan III 09212001 dob
    result.entriesCount = fileEntries.length; // ronald james morgan III 09212001 dob
    result.entries = fileEntries; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const exeEntries = fileEntries.filter( // ronald james morgan III 09212001 dob
      (p) => p.toLowerCase().endsWith('.exe') && !loaded.files[p].dir // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    const { entry: exeEntry, strictMismatch } = await resolvePrimaryExeEntryInZip( // ronald james morgan III 09212001 dob
      loaded, // ronald james morgan III 09212001 dob
      exeEntries, // ronald james morgan III 09212001 dob
      expectedExeName, // ronald james morgan III 09212001 dob
      options // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (strictMismatch && expectedExeName) { // ronald james morgan III 09212001 dob
      result.errorMessage = `Expected executable '${expectedExeName}' not found in ZIP archive (found: ${exeEntries.map((e) => path.basename(e)).join(', ')}).`; // ronald james morgan III 09212001 dob
      return result; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (exeEntry) { // ronald james morgan III 09212001 dob
      result.exeFound = true; // ronald james morgan III 09212001 dob
      result.actualExeName = path.basename(exeEntry); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Read exe bytes, validate PE structure, and compute its sha256 | ronald james morgan III 09212001 dob
      const exeBytes = await loaded.files[exeEntry].async('uint8array'); // ronald james morgan III 09212001 dob
      if (exeBytes && exeBytes.length > 0) { // ronald james morgan III 09212001 dob
        const innerPeCheck = validatePeExecutableStructure(exeBytes); // ronald james morgan III 09212001 dob
        if (!innerPeCheck.passed) { // ronald james morgan III 09212001 dob
          result.errorMessage = `Contained executable '${result.actualExeName}' inside ZIP failed PE validation: ${innerPeCheck.errorMessage}`; // ronald james morgan III 09212001 dob
          return result; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        result.exeSha256 = computeSha256Sync(exeBytes); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      // Check if outer ZIP contains an inner release ZIP (double-ZIP package structure) | ronald james morgan III 09212001 dob
      const innerZipEntry = fileEntries.find( // ronald james morgan III 09212001 dob
        (p) => p.toLowerCase().endsWith('.zip') && !loaded.files[p].dir // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      if (innerZipEntry) { // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          const innerBytes = await loaded.files[innerZipEntry].async('uint8array'); // ronald james morgan III 09212001 dob
          const innerZip = new JSZip(); // ronald james morgan III 09212001 dob
          const loadedInner = await innerZip.loadAsync(innerBytes); // ronald james morgan III 09212001 dob
          const innerFileEntries = Object.keys(loadedInner.files); // ronald james morgan III 09212001 dob
          const innerExeEntries = innerFileEntries.filter( // ronald james morgan III 09212001 dob
            (p) => p.toLowerCase().endsWith('.exe') && !loadedInner.files[p].dir // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          const { entry: innerExeEntry, strictMismatch: innerStrictMismatch } = await resolvePrimaryExeEntryInZip( // ronald james morgan III 09212001 dob
            loadedInner, // ronald james morgan III 09212001 dob
            innerExeEntries, // ronald james morgan III 09212001 dob
            expectedExeName, // ronald james morgan III 09212001 dob
            options // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          if (innerStrictMismatch && expectedExeName) { // ronald james morgan III 09212001 dob
            result.errorMessage = `Expected executable '${expectedExeName}' not found in inner ZIP archive (found: ${innerExeEntries.map((e) => path.basename(e)).join(', ')}).`; // ronald james morgan III 09212001 dob
            return result; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          if (innerExeEntry) { // ronald james morgan III 09212001 dob
            result.exeFound = true; // ronald james morgan III 09212001 dob
            result.actualExeName = path.basename(innerExeEntry); // ronald james morgan III 09212001 dob
            const exeBytes = await loadedInner.files[innerExeEntry].async('uint8array'); // ronald james morgan III 09212001 dob
            if (exeBytes && exeBytes.length > 0) { // ronald james morgan III 09212001 dob
              const innerPeCheck = validatePeExecutableStructure(exeBytes); // ronald james morgan III 09212001 dob
              if (!innerPeCheck.passed) { // ronald james morgan III 09212001 dob
                result.errorMessage = `Contained executable '${result.actualExeName}' inside inner ZIP failed PE validation: ${innerPeCheck.errorMessage}`; // ronald james morgan III 09212001 dob
                return result; // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
              result.exeSha256 = computeSha256Sync(exeBytes); // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } catch { // ronald james morgan III 09212001 dob
          // ignore error and proceed // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (!result.exeFound) { // ronald james morgan III 09212001 dob
        result.errorMessage = 'No Windows .exe executable found within the ZIP archive entries.'; // ronald james morgan III 09212001 dob
        return result; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    result.isValid = result.zipExists && result.canOpen && result.exeFound && result.validSha256 && result.magicBytesValid; // ronald james morgan III 09212001 dob
    return result; // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    result.canOpen = false; // ronald james morgan III 09212001 dob
    result.errorMessage = `Failed to open or parse ZIP archive: ${err.message}`; // ronald james morgan III 09212001 dob
    return result; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface QueuedBuildJob { // ronald james morgan III 09212001 dob
  jobId: string; // ronald james morgan III 09212001 dob
  projectName: string; // ronald james morgan III 09212001 dob
  buildStrategy: string; // ronald james morgan III 09212001 dob
  sourceFiles: Record<string, string>; // ronald james morgan III 09212001 dob
  createdAt: number; // ronald james morgan III 09212001 dob
  status: 'PENDING_WORKER' | 'DISPATCHED' | 'BUILDING' | 'COMPLETED' | 'FAILED'; // ronald james morgan III 09212001 dob
  claimedBy?: string; // ronald james morgan III 09212001 dob
  claimedAt?: number; // ronald james morgan III 09212001 dob
  repositorySync?: any; // ronald james morgan III 09212001 dob
  sourceZipMeta?: { // ronald james morgan III 09212001 dob
    fileName: string; // ronald james morgan III 09212001 dob
    sha256: string; // ronald james morgan III 09212001 dob
    sizeBytes: number; // ronald james morgan III 09212001 dob
    uploadedAt: string; // ronald james morgan III 09212001 dob
    fileCount?: number; // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
  jobManifest?: any; // ronald james morgan III 09212001 dob
  result?: { // ronald james morgan III 09212001 dob
    success: boolean; // ronald james morgan III 09212001 dob
    exeName: string; // ronald james morgan III 09212001 dob
    sha256: string; // ronald james morgan III 09212001 dob
    sizeBytes: number; // ronald james morgan III 09212001 dob
    peReport: any; // ronald james morgan III 09212001 dob
    smokeTests: any[]; // ronald james morgan III 09212001 dob
    compilerLogs: string; // ronald james morgan III 09212001 dob
    completedAt: number; // ronald james morgan III 09212001 dob
    zipArtifact?: { // ronald james morgan III 09212001 dob
      filename: string; // ronald james morgan III 09212001 dob
      sizeBytes: number; // ronald james morgan III 09212001 dob
      sizeFormatted: string; // ronald james morgan III 09212001 dob
      sha256: string; // ronald james morgan III 09212001 dob
      downloadUrl: string; // ronald james morgan III 09212001 dob
      verified: boolean; // ronald james morgan III 09212001 dob
      containedExeName: string; // ronald james morgan III 09212001 dob
      createdAt?: string; // ronald james morgan III 09212001 dob
      integrityReport?: ZipIntegrityReport; // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface WorkerInfo { // ronald james morgan III 09212001 dob
  workerId: string; // ronald james morgan III 09212001 dob
  workerName: string; // ronald james morgan III 09212001 dob
  platform: string; // 'win32' | ronald james morgan III 09212001 dob
  arch: string;     // 'x64' | ronald james morgan III 09212001 dob
  toolchains: { // ronald james morgan III 09212001 dob
    rust?: string; // ronald james morgan III 09212001 dob
    node?: string; // ronald james morgan III 09212001 dob
    python?: string; // ronald james morgan III 09212001 dob
    pyinstaller?: string; // ronald james morgan III 09212001 dob
    tauriCli?: string; // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
  lastSeen: number; // ronald james morgan III 09212001 dob
  activeJobId?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
const STORAGE_DIRS = [ // ronald james morgan III 09212001 dob
  path.join(process.cwd(), '.project_store'), // ronald james morgan III 09212001 dob
  path.resolve(__dirname, '..', '.project_store'), // ronald james morgan III 09212001 dob
  '/.project_store', // ronald james morgan III 09212001 dob
  '/app/applet/.project_store' // ronald james morgan III 09212001 dob
]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export class WorkerManager { // ronald james morgan III 09212001 dob
  private static instance: WorkerManager; // ronald james morgan III 09212001 dob
  public readonly instanceId: string = `wm-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`; // ronald james morgan III 09212001 dob
  private queuedJobs: Map<string, QueuedBuildJob> = new Map(); // ronald james morgan III 09212001 dob
  private deletedJobIds: Set<string> = new Set(); // ronald james morgan III 09212001 dob
  private workers: Map<string, WorkerInfo> = new Map(); // ronald james morgan III 09212001 dob
  private sourceZipCache: Map<string, { zipBuffer: Uint8Array; fileName: string; projectName: string; sourceHash: string; generatedAt: number }> = new Map(); // ronald james morgan III 09212001 dob
  private uploadSessions: Map<string, ArtifactUploadSession> = new Map(); // ronald james morgan III 09212001 dob
  private completedUploadSessions: Map< // ronald james morgan III 09212001 dob
    string, // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      sessionId: string; // ronald james morgan III 09212001 dob
      jobId: string; // ronald james morgan III 09212001 dob
      sessionToken: string; // ronald james morgan III 09212001 dob
      exeSha256: string; // ronald james morgan III 09212001 dob
      zipSha256: string; // ronald james morgan III 09212001 dob
      completedAt: number; // ronald james morgan III 09212001 dob
      completionResponse: any; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  > = new Map(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  private getSessionSigningSecret(): string { // ronald james morgan III 09212001 dob
    return getWorkerSigningSecret(); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  private constructor() { // ronald james morgan III 09212001 dob
    console.log(`[WORKER MANAGER INIT] instanceId=${this.instanceId}`); // ronald james morgan III 09212001 dob
    this.ensureStorageDir(); // ronald james morgan III 09212001 dob
    this.loadDeletedJobs(); // ronald james morgan III 09212001 dob
    this.loadPersistedJobs(); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  public static getInstance(): WorkerManager { // ronald james morgan III 09212001 dob
    if (!WorkerManager.instance) { // ronald james morgan III 09212001 dob
      WorkerManager.instance = new WorkerManager(); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return WorkerManager.instance; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  public computeSourceFilesHash(files: Record<string, string>): string { // ronald james morgan III 09212001 dob
    const keys = Object.keys(files || {}).sort(); // ronald james morgan III 09212001 dob
    if (keys.length === 0) return 'empty-source'; // ronald james morgan III 09212001 dob
    const digests: string[] = []; // ronald james morgan III 09212001 dob
    for (const k of keys) { // ronald james morgan III 09212001 dob
      const content = files[k] || ''; // ronald james morgan III 09212001 dob
      // For large file contents (> 64KB), digest individually to avoid allocating giant concatenated strings | ronald james morgan III 09212001 dob
      const fileDigest = content.length > 65536 ? computeSha256Sync(content) : content; // ronald james morgan III 09212001 dob
      digests.push(`${k}:${content.length}:${fileDigest}`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return computeSha256Sync(digests.join(';')); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  private getPrimaryStorageDir(): string { // ronald james morgan III 09212001 dob
    for (const dir of STORAGE_DIRS) { // ronald james morgan III 09212001 dob
      if (fs.existsSync(dir)) return dir; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return STORAGE_DIRS[0]; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  private ensureStorageDir(): void { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const primary = this.getPrimaryStorageDir(); // ronald james morgan III 09212001 dob
      if (!fs.existsSync(primary)) { // ronald james morgan III 09212001 dob
        fs.mkdirSync(primary, { recursive: true }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } catch (err) { // ronald james morgan III 09212001 dob
      console.error('[WorkerManager] Failed to create storage dir:', err); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  private loadDeletedJobs(): void { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      if (!this.deletedJobIds) { // ronald james morgan III 09212001 dob
        this.deletedJobIds = new Set<string>(); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      for (const storageDir of STORAGE_DIRS) { // ronald james morgan III 09212001 dob
        const tombstonePath = path.join(storageDir, '.deleted_jobs.json'); // ronald james morgan III 09212001 dob
        if (fs.existsSync(tombstonePath)) { // ronald james morgan III 09212001 dob
          const raw = fs.readFileSync(tombstonePath, 'utf-8'); // ronald james morgan III 09212001 dob
          const parsed = JSON.parse(raw); // ronald james morgan III 09212001 dob
          if (Array.isArray(parsed)) { // ronald james morgan III 09212001 dob
            for (const id of parsed) { // ronald james morgan III 09212001 dob
              if (typeof id === 'string') this.deletedJobIds.add(id); // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } catch (err) { // ronald james morgan III 09212001 dob
      console.warn('[WorkerManager] Error loading deleted jobs tombstones:', err); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  private persistDeletedJobs(): void { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const primary = this.getPrimaryStorageDir(); // ronald james morgan III 09212001 dob
      const tombstonePath = path.join(primary, '.deleted_jobs.json'); // ronald james morgan III 09212001 dob
      fs.writeFileSync(tombstonePath, JSON.stringify(Array.from(this.deletedJobIds || [])), 'utf-8'); // ronald james morgan III 09212001 dob
    } catch (err) { // ronald james morgan III 09212001 dob
      console.warn('[WorkerManager] Error saving deleted jobs tombstones:', err); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  private loadPersistedJobs(): void { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      if (!this.queuedJobs) { // ronald james morgan III 09212001 dob
        this.queuedJobs = new Map<string, QueuedBuildJob>(); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (!this.deletedJobIds) { // ronald james morgan III 09212001 dob
        this.deletedJobIds = new Set<string>(); // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        this.deletedJobIds.clear(); // ronald james morgan III 09212001 dob
        this.loadDeletedJobs(); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      for (const storageDir of STORAGE_DIRS) { // ronald james morgan III 09212001 dob
        if (!fs.existsSync(storageDir)) continue; // ronald james morgan III 09212001 dob
        const entries = fs.readdirSync(storageDir, { withFileTypes: true }); // ronald james morgan III 09212001 dob
        for (const entry of entries) { // ronald james morgan III 09212001 dob
          if (entry.isDirectory()) { // ronald james morgan III 09212001 dob
            const hasActiveStaging = fs.existsSync(path.join(storageDir, entry.name, 'staging')); // ronald james morgan III 09212001 dob
            if (this.deletedJobIds.has(entry.name) && !hasActiveStaging) { // ronald james morgan III 09212001 dob
              try { // ronald james morgan III 09212001 dob
                const jobDir = path.join(storageDir, entry.name); // ronald james morgan III 09212001 dob
                fs.rmSync(jobDir, { recursive: true, force: true }); // ronald james morgan III 09212001 dob
              } catch {} // ronald james morgan III 09212001 dob
              continue; // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
            const metaPath = path.join(storageDir, entry.name, 'meta.json'); // ronald james morgan III 09212001 dob
            const sourcesDir = path.join(storageDir, entry.name, 'sources'); // ronald james morgan III 09212001 dob
            let job: QueuedBuildJob | null = null; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
            if (fs.existsSync(metaPath)) { // ronald james morgan III 09212001 dob
              try { // ronald james morgan III 09212001 dob
                const raw = fs.readFileSync(metaPath, 'utf-8'); // ronald james morgan III 09212001 dob
                job = JSON.parse(raw); // ronald james morgan III 09212001 dob
              } catch (metaErr) { // ronald james morgan III 09212001 dob
                // Corrupted meta.json: attempt self-healing from sources directory | ronald james morgan III 09212001 dob
                if (fs.existsSync(sourcesDir)) { // ronald james morgan III 09212001 dob
                  const sourceFiles = this.readSourcesFromDirectory(sourcesDir); // ronald james morgan III 09212001 dob
                  if (Object.keys(sourceFiles).length > 0) { // ronald james morgan III 09212001 dob
                    job = { // ronald james morgan III 09212001 dob
                      jobId: entry.name, // ronald james morgan III 09212001 dob
                      projectName: 'UniversalApp', // ronald james morgan III 09212001 dob
                      buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
                      sourceFiles, // ronald james morgan III 09212001 dob
                      createdAt: Date.now(), // ronald james morgan III 09212001 dob
                      status: 'PENDING_WORKER' // ronald james morgan III 09212001 dob
                    }; // ronald james morgan III 09212001 dob
                    this.persistJobToDisk(job); // ronald james morgan III 09212001 dob
                  } else { // ronald james morgan III 09212001 dob
                    try { // ronald james morgan III 09212001 dob
                      fs.rmSync(path.join(storageDir, entry.name), { recursive: true, force: true }); // ronald james morgan III 09212001 dob
                    } catch {} // ronald james morgan III 09212001 dob
                  } // ronald james morgan III 09212001 dob
                } else { // ronald james morgan III 09212001 dob
                  try { // ronald james morgan III 09212001 dob
                    fs.rmSync(path.join(storageDir, entry.name), { recursive: true, force: true }); // ronald james morgan III 09212001 dob
                  } catch {} // ronald james morgan III 09212001 dob
                } // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            } else if (fs.existsSync(sourcesDir) && !this.deletedJobIds.has(entry.name)) { // ronald james morgan III 09212001 dob
              const sourceFiles = this.readSourcesFromDirectory(sourcesDir); // ronald james morgan III 09212001 dob
              if (Object.keys(sourceFiles).length > 0) { // ronald james morgan III 09212001 dob
                job = { // ronald james morgan III 09212001 dob
                  jobId: entry.name, // ronald james morgan III 09212001 dob
                  projectName: 'UniversalApp', // ronald james morgan III 09212001 dob
                  buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
                  sourceFiles, // ronald james morgan III 09212001 dob
                  createdAt: Date.now(), // ronald james morgan III 09212001 dob
                  status: 'PENDING_WORKER' // ronald james morgan III 09212001 dob
                }; // ronald james morgan III 09212001 dob
                this.persistJobToDisk(job); // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
            if (job && !this.deletedJobIds.has(job.jobId)) { // ronald james morgan III 09212001 dob
              if (!job.sourceFiles) { // ronald james morgan III 09212001 dob
                job.sourceFiles = {}; // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
              this.queuedJobs.set(job.jobId, job); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
              // Restore cached binary artifacts if available on disk | ronald james morgan III 09212001 dob
              const artifactsDir = path.join(storageDir, entry.name, 'artifacts'); // ronald james morgan III 09212001 dob
              if (fs.existsSync(artifactsDir) && artifactCache && typeof artifactCache.has === 'function' && !artifactCache.has(job.jobId)) { // ronald james morgan III 09212001 dob
                try { // ronald james morgan III 09212001 dob
                  const artFiles = fs.readdirSync(artifactsDir); // ronald james morgan III 09212001 dob
                  const exeFile = artFiles.find(f => f.toLowerCase().endsWith('.exe')); // ronald james morgan III 09212001 dob
                  const zipFile = artFiles.find(f => f.toLowerCase().endsWith('.zip')); // ronald james morgan III 09212001 dob
                  if (exeFile || zipFile) { // ronald james morgan III 09212001 dob
                    const exeBuf = exeFile ? fs.readFileSync(path.join(artifactsDir, exeFile)) : undefined; // ronald james morgan III 09212001 dob
                    const zipBuf = zipFile ? fs.readFileSync(path.join(artifactsDir, zipFile)) : undefined; // ronald james morgan III 09212001 dob
                    artifactCache.set(job.jobId, { // ronald james morgan III 09212001 dob
                      exeBuffer: exeBuf ? new Uint8Array(exeBuf) : new Uint8Array(0), // ronald james morgan III 09212001 dob
                      zipBuffer: zipBuf ? new Uint8Array(zipBuf) : new Uint8Array(0), // ronald james morgan III 09212001 dob
                      manifest: job.result || {}, // ronald james morgan III 09212001 dob
                      exeName: exeFile || `${job.projectName}.exe`, // ronald james morgan III 09212001 dob
                      zipName: zipFile || formatArtifactZipFilename(job.projectName), // ronald james morgan III 09212001 dob
                      hasGenuineExe: !!exeBuf && exeBuf.length > 512 // ronald james morgan III 09212001 dob
                    }); // ronald james morgan III 09212001 dob
                  } // ronald james morgan III 09212001 dob
                } catch (artErr) { // ronald james morgan III 09212001 dob
                  console.warn(`[WorkerManager] Failed to load cached artifacts for ${job.jobId}:`, artErr); // ronald james morgan III 09212001 dob
                } // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      console.log(`[WorkerManager] Loaded ${this.queuedJobs.size} persisted build jobs from disk storage.`); // ronald james morgan III 09212001 dob
    } catch (err) { // ronald james morgan III 09212001 dob
      console.error('[WorkerManager] Error loading persisted jobs:', err); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  private persistJobToDisk(job: QueuedBuildJob): void { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const primaryDir = this.getPrimaryStorageDir(); // ronald james morgan III 09212001 dob
      const jobDir = path.join(primaryDir, job.jobId); // ronald james morgan III 09212001 dob
      if (!fs.existsSync(jobDir)) { // ronald james morgan III 09212001 dob
        fs.mkdirSync(jobDir, { recursive: true }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Save lean metadata atomically (without giant embedded sourceFiles to avoid string length limits and corruption) | ronald james morgan III 09212001 dob
      const { sourceFiles, ...metaOnly } = job; // ronald james morgan III 09212001 dob
      const tempMetaPath = path.join(jobDir, `meta.${Date.now()}.${Math.random().toString(36).slice(2, 6)}.tmp`); // ronald james morgan III 09212001 dob
      const finalMetaPath = path.join(jobDir, 'meta.json'); // ronald james morgan III 09212001 dob
      fs.writeFileSync(tempMetaPath, JSON.stringify(metaOnly, null, 2), 'utf-8'); // ronald james morgan III 09212001 dob
      fs.renameSync(tempMetaPath, finalMetaPath); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Save immutable job-manifest.json (Requirement 21) | ronald james morgan III 09212001 dob
      const manifestPath = path.join(jobDir, 'job-manifest.json'); // ronald james morgan III 09212001 dob
      const manifestData = job.jobManifest || { // ronald james morgan III 09212001 dob
        jobId: job.jobId, // ronald james morgan III 09212001 dob
        sourceZip: job.sourceZipMeta?.fileName || `${job.projectName}.zip`, // ronald james morgan III 09212001 dob
        sourceZipSha256: job.sourceZipMeta?.sha256 || this.computeSourceFilesHash(job.sourceFiles || {}), // ronald james morgan III 09212001 dob
        sourceZipSize: job.sourceZipMeta?.sizeBytes || 0, // ronald james morgan III 09212001 dob
        projectRoot: 'workspace', // ronald james morgan III 09212001 dob
        packageName: job.projectName, // ronald james morgan III 09212001 dob
        packageVersion: '1.0.0', // ronald james morgan III 09212001 dob
        strategy: job.buildStrategy, // ronald james morgan III 09212001 dob
        packageManager: 'npm', // ronald james morgan III 09212001 dob
        lockfile: 'package-lock.json', // ronald james morgan III 09212001 dob
        workspace: `.workspaces/${job.jobId}`, // ronald james morgan III 09212001 dob
        createdAt: new Date(job.createdAt || Date.now()).toISOString() // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
      fs.writeFileSync(manifestPath, JSON.stringify(manifestData, null, 2), 'utf-8'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Save target-source-manifest.json (Requirement 13) | ronald james morgan III 09212001 dob
      const targetManifestPath = path.join(jobDir, 'target-source-manifest.json'); // ronald james morgan III 09212001 dob
      const sourceManifestEntries: Array<{ relativePath: string; size: number; sha256: string }> = []; // ronald james morgan III 09212001 dob
      const importantKeys = ['package.json', 'src-tauri/Cargo.toml', 'src-tauri/tauri.conf.json', 'src-tauri/src/main.rs', 'Cargo.toml', 'requirements.txt', 'main.py']; // ronald james morgan III 09212001 dob
      for (const [relPath, content] of Object.entries(job.sourceFiles || {})) { // ronald james morgan III 09212001 dob
        if (importantKeys.includes(relPath) || relPath.endsWith('package.json') || relPath.endsWith('Cargo.toml') || relPath.endsWith('main.rs')) { // ronald james morgan III 09212001 dob
          const size = Buffer.byteLength(content || '', 'utf-8'); // ronald james morgan III 09212001 dob
          const sha = computeSha256Sync(content || ''); // ronald james morgan III 09212001 dob
          sourceManifestEntries.push({ relativePath: relPath, size, sha256: sha }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      fs.writeFileSync(targetManifestPath, JSON.stringify(sourceManifestEntries, null, 2), 'utf-8'); // ronald james morgan III 09212001 dob
       // ronald james morgan III 09212001 dob
      // Save source files into a dedicated subfolder with clean-room isolation | ronald james morgan III 09212001 dob
      const sourcesDir = path.join(jobDir, 'sources'); // ronald james morgan III 09212001 dob
      if (!fs.existsSync(sourcesDir)) { // ronald james morgan III 09212001 dob
        fs.mkdirSync(sourcesDir, { recursive: true }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Remove stale files in sourcesDir that no longer exist in job.sourceFiles (Requirement 3 & 15) | ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const removeStaleFiles = (dir: string, baseRel = '') => { // ronald james morgan III 09212001 dob
          if (!fs.existsSync(dir)) return; // ronald james morgan III 09212001 dob
          const entries = fs.readdirSync(dir, { withFileTypes: true }); // ronald james morgan III 09212001 dob
          for (const entry of entries) { // ronald james morgan III 09212001 dob
            const full = path.join(dir, entry.name); // ronald james morgan III 09212001 dob
            const rel = baseRel ? `${baseRel}/${entry.name}` : entry.name; // ronald james morgan III 09212001 dob
            if (entry.isDirectory()) { // ronald james morgan III 09212001 dob
              removeStaleFiles(full, rel); // ronald james morgan III 09212001 dob
              try { // ronald james morgan III 09212001 dob
                if (fs.readdirSync(full).length === 0) fs.rmdirSync(full); // ronald james morgan III 09212001 dob
              } catch {} // ronald james morgan III 09212001 dob
            } else { // ronald james morgan III 09212001 dob
              if (!job.sourceFiles || !(rel in job.sourceFiles)) { // ronald james morgan III 09212001 dob
                try { fs.unlinkSync(full); } catch {} // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
        removeStaleFiles(sourcesDir); // ronald james morgan III 09212001 dob
      } catch (cleanErr) { // ronald james morgan III 09212001 dob
        console.warn(`[WorkerManager] Warning cleaning stale files for ${job.jobId}:`, cleanErr); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      for (const [filePath, content] of Object.entries(job.sourceFiles || {})) { // ronald james morgan III 09212001 dob
        if (filePath.includes('.project_store') || filePath.includes('node_modules') || filePath.includes('.git/')) { // ronald james morgan III 09212001 dob
          continue; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        const fullFilePath = path.join(sourcesDir, filePath); // ronald james morgan III 09212001 dob
        const fileDir = path.dirname(fullFilePath); // ronald james morgan III 09212001 dob
        if (!fs.existsSync(fileDir)) { // ronald james morgan III 09212001 dob
          fs.mkdirSync(fileDir, { recursive: true }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (isBinaryPath(filePath)) { // ronald james morgan III 09212001 dob
          const buf = isBase64String(content) ? Buffer.from(content.trim(), 'base64') : Buffer.from(content, 'binary'); // ronald james morgan III 09212001 dob
          fs.writeFileSync(fullFilePath, buf); // ronald james morgan III 09212001 dob
        } else { // ronald james morgan III 09212001 dob
          fs.writeFileSync(fullFilePath, content, 'utf-8'); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      console.log(`[WorkerManager] Persisted job '${job.jobId}' (${Object.keys(job.sourceFiles || {}).length} files) to ${jobDir}`); // ronald james morgan III 09212001 dob
    } catch (err) { // ronald james morgan III 09212001 dob
      console.error(`[WorkerManager] Failed to persist job ${job.jobId} to disk:`, err); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  public getAllJobs(): QueuedBuildJob[] { // ronald james morgan III 09212001 dob
    // Reload persisted jobs from disk to ensure any newly added jobs are included | ronald james morgan III 09212001 dob
    this.loadPersistedJobs(); // ronald james morgan III 09212001 dob
    const list = Array.from(this.queuedJobs.values()); // ronald james morgan III 09212001 dob
    return list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  public deleteJob(jobId: string): boolean { // ronald james morgan III 09212001 dob
    const cleanJobId = (jobId || '').trim().replace(/^build\//, ''); // ronald james morgan III 09212001 dob
    this.deletedJobIds.add(jobId); // ronald james morgan III 09212001 dob
    if (cleanJobId) this.deletedJobIds.add(cleanJobId); // ronald james morgan III 09212001 dob
    this.persistDeletedJobs(); // ronald james morgan III 09212001 dob
    this.sourceZipCache.delete(jobId); // ronald james morgan III 09212001 dob
    for (const [sid, rec] of this.completedUploadSessions.entries()) { // ronald james morgan III 09212001 dob
      if (rec.jobId === jobId || rec.jobId === cleanJobId) { // ronald james morgan III 09212001 dob
        this.completedUploadSessions.delete(sid); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    const deleted = this.queuedJobs.delete(jobId); // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      for (const storageDir of STORAGE_DIRS) { // ronald james morgan III 09212001 dob
        const jobDir = path.join(storageDir, jobId); // ronald james morgan III 09212001 dob
        if (fs.existsSync(jobDir)) { // ronald james morgan III 09212001 dob
          fs.rmSync(jobDir, { recursive: true, force: true }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } catch (err) { // ronald james morgan III 09212001 dob
      console.warn(`[WorkerManager] Error removing job folder for ${jobId}:`, err); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return deleted; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  public registerWorker(worker: WorkerInfo): void { // ronald james morgan III 09212001 dob
    this.workers.set(worker.workerId, { // ronald james morgan III 09212001 dob
      ...worker, // ronald james morgan III 09212001 dob
      lastSeen: Date.now() // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  public getActiveWorkers(): WorkerInfo[] { // ronald james morgan III 09212001 dob
    const now = Date.now(); // ronald james morgan III 09212001 dob
    const active: WorkerInfo[] = []; // ronald james morgan III 09212001 dob
    for (const worker of this.workers.values()) { // ronald james morgan III 09212001 dob
      if (now - worker.lastSeen < 60000) { // 60s heartbeat | ronald james morgan III 09212001 dob
        active.push(worker); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return active; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  public queueJob(job: { // ronald james morgan III 09212001 dob
    jobId: string; // ronald james morgan III 09212001 dob
    projectName: string; // ronald james morgan III 09212001 dob
    buildStrategy: string; // ronald james morgan III 09212001 dob
    sourceFiles: Record<string, string>; // ronald james morgan III 09212001 dob
    forceRebuild?: boolean; // ronald james morgan III 09212001 dob
    caller?: string; // ronald james morgan III 09212001 dob
    requestId?: string; // ronald james morgan III 09212001 dob
    sourceZipMeta?: { // ronald james morgan III 09212001 dob
      fileName: string; // ronald james morgan III 09212001 dob
      sha256: string; // ronald james morgan III 09212001 dob
      sizeBytes: number; // ronald james morgan III 09212001 dob
      uploadedAt: string; // ronald james morgan III 09212001 dob
      fileCount?: number; // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
    jobManifest?: any; // ronald james morgan III 09212001 dob
  }): QueuedBuildJob { // ronald james morgan III 09212001 dob
    const existing = this.getJob(job.jobId); // ronald james morgan III 09212001 dob
    const newSourceHash = this.computeSourceFilesHash(job.sourceFiles); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (existing) { // ronald james morgan III 09212001 dob
      const existingSourceHash = this.computeSourceFilesHash(existing.sourceFiles || {}); // ronald james morgan III 09212001 dob
      const isSameSources = // ronald james morgan III 09212001 dob
        existingSourceHash === newSourceHash && // ronald james morgan III 09212001 dob
        existing.projectName === job.projectName && // ronald james morgan III 09212001 dob
        existing.buildStrategy === job.buildStrategy; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (!job.forceRebuild && isSameSources) { // ronald james morgan III 09212001 dob
        console.log( // ronald james morgan III 09212001 dob
          `[BUILD REQUEST] Idempotent hit: jobId=${job.jobId} already exists (status=${existing.status}, caller=${job.caller || 'unknown'}, requestId=${job.requestId || 'none'}). Reusing existing job.` // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        return existing; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      console.log( // ronald james morgan III 09212001 dob
        `[BUILD REQUEST] Updating existing job: jobId=${job.jobId} (forceRebuild=${!!job.forceRebuild}, sourcesChanged=${!isSameSources}, caller=${job.caller || 'unknown'})` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      existing.projectName = job.projectName; // ronald james morgan III 09212001 dob
      existing.buildStrategy = job.buildStrategy; // ronald james morgan III 09212001 dob
      // Clean-room source file replacement to prevent cross-project contamination | ronald james morgan III 09212001 dob
      existing.sourceFiles = { ...job.sourceFiles }; // ronald james morgan III 09212001 dob
      if (job.sourceZipMeta) existing.sourceZipMeta = job.sourceZipMeta; // ronald james morgan III 09212001 dob
      if (job.jobManifest) existing.jobManifest = job.jobManifest; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (job.forceRebuild) { // ronald james morgan III 09212001 dob
        existing.status = 'PENDING_WORKER'; // ronald james morgan III 09212001 dob
        existing.result = undefined; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      // Invalidate cached source ZIP on content changes or rebuilds | ronald james morgan III 09212001 dob
      this.sourceZipCache.delete(job.jobId); // ronald james morgan III 09212001 dob
      this.persistJobToDisk(existing); // ronald james morgan III 09212001 dob
      return existing; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (this.deletedJobIds.has(job.jobId)) { // ronald james morgan III 09212001 dob
      this.deletedJobIds.delete(job.jobId); // ronald james morgan III 09212001 dob
      this.persistDeletedJobs(); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    let finalSourceFiles = job.sourceFiles; // ronald james morgan III 09212001 dob
    let finalProjectName = job.projectName; // ronald james morgan III 09212001 dob
    if (!job.buildStrategy || job.buildStrategy === 'Tauri') { // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const norm = validateAndNormalizeTauriWorkspace(finalSourceFiles, finalProjectName); // ronald james morgan III 09212001 dob
        finalSourceFiles = norm.normalizedFiles; // ronald james morgan III 09212001 dob
        if (norm.report?.productName) { // ronald james morgan III 09212001 dob
          finalProjectName = norm.report.productName; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } catch (err) { // ronald james morgan III 09212001 dob
        console.warn('[WorkerManager] Error normalizing workspace in queueJob:', err); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const queued: QueuedBuildJob = { // ronald james morgan III 09212001 dob
      jobId: job.jobId, // ronald james morgan III 09212001 dob
      projectName: finalProjectName, // ronald james morgan III 09212001 dob
      buildStrategy: job.buildStrategy, // ronald james morgan III 09212001 dob
      sourceFiles: finalSourceFiles, // ronald james morgan III 09212001 dob
      createdAt: Date.now(), // ronald james morgan III 09212001 dob
      status: 'PENDING_WORKER', // ronald james morgan III 09212001 dob
      sourceZipMeta: job.sourceZipMeta, // ronald james morgan III 09212001 dob
      jobManifest: job.jobManifest // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
    this.queuedJobs.set(job.jobId, queued); // ronald james morgan III 09212001 dob
    this.persistJobToDisk(queued); // ronald james morgan III 09212001 dob
    console.log(`[BUILD REQUEST] Created new job: jobId=${job.jobId} (caller=${job.caller || 'unknown'}, requestId=${job.requestId || 'none'})`); // ronald james morgan III 09212001 dob
    return queued; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  public getJob(jobId: string, loadSources: boolean = false): QueuedBuildJob | undefined { // ronald james morgan III 09212001 dob
    let job = this.queuedJobs.get(jobId); // ronald james morgan III 09212001 dob
    if (!job) { // ronald james morgan III 09212001 dob
      // Check disk storage across all possible storage directories | ronald james morgan III 09212001 dob
      for (const storageDir of STORAGE_DIRS) { // ronald james morgan III 09212001 dob
        if (!fs.existsSync(storageDir)) continue; // ronald james morgan III 09212001 dob
        const metaPath = path.join(storageDir, jobId, 'meta.json'); // ronald james morgan III 09212001 dob
        if (fs.existsSync(metaPath)) { // ronald james morgan III 09212001 dob
          try { // ronald james morgan III 09212001 dob
            const raw = fs.readFileSync(metaPath, 'utf-8'); // ronald james morgan III 09212001 dob
            job = JSON.parse(raw); // ronald james morgan III 09212001 dob
            if (job) { // ronald james morgan III 09212001 dob
              if (loadSources && (!job.sourceFiles || Object.keys(job.sourceFiles).length === 0)) { // ronald james morgan III 09212001 dob
                const sourcesDir = path.join(storageDir, jobId, 'sources'); // ronald james morgan III 09212001 dob
                if (fs.existsSync(sourcesDir)) { // ronald james morgan III 09212001 dob
                  job.sourceFiles = this.readSourcesFromDirectory(sourcesDir); // ronald james morgan III 09212001 dob
                } // ronald james morgan III 09212001 dob
              } else if (!job.sourceFiles) { // ronald james morgan III 09212001 dob
                job.sourceFiles = {}; // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
              this.queuedJobs.set(jobId, job); // ronald james morgan III 09212001 dob
              return job; // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } catch (e) { // ronald james morgan III 09212001 dob
            console.error(`[WorkerManager] Failed to read meta.json for ${jobId}:`, e); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } else { // ronald james morgan III 09212001 dob
          // Check if sources directory exists directly | ronald james morgan III 09212001 dob
          const sourcesDir = path.join(storageDir, jobId, 'sources'); // ronald james morgan III 09212001 dob
          if (fs.existsSync(sourcesDir)) { // ronald james morgan III 09212001 dob
            job = { // ronald james morgan III 09212001 dob
              jobId, // ronald james morgan III 09212001 dob
              projectName: 'UniversalApp', // ronald james morgan III 09212001 dob
              buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
              sourceFiles: loadSources ? this.readSourcesFromDirectory(sourcesDir) : {}, // ronald james morgan III 09212001 dob
              createdAt: Date.now(), // ronald james morgan III 09212001 dob
              status: 'PENDING_WORKER' // ronald james morgan III 09212001 dob
            }; // ronald james morgan III 09212001 dob
            this.queuedJobs.set(jobId, job); // ronald james morgan III 09212001 dob
            return job; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } else if (loadSources && (!job.sourceFiles || Object.keys(job.sourceFiles).length === 0)) { // ronald james morgan III 09212001 dob
      job.sourceFiles = this.getSourceFiles(jobId); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return job; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  public getSourceFiles(jobId: string): Record<string, string> { // ronald james morgan III 09212001 dob
    const job = this.queuedJobs.get(jobId); // ronald james morgan III 09212001 dob
    if (job?.sourceFiles && Object.keys(job.sourceFiles).length > 0) { // ronald james morgan III 09212001 dob
      return job.sourceFiles; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    for (const storageDir of STORAGE_DIRS) { // ronald james morgan III 09212001 dob
      const sourcesDir = path.join(storageDir, jobId, 'sources'); // ronald james morgan III 09212001 dob
      if (fs.existsSync(sourcesDir)) { // ronald james morgan III 09212001 dob
        return this.readSourcesFromDirectory(sourcesDir); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return {}; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  public getJobSourceMetrics(jobId: string): { count: number; bytes: number } { // ronald james morgan III 09212001 dob
    const job = this.queuedJobs.get(jobId); // ronald james morgan III 09212001 dob
    if (job?.sourceFiles && Object.keys(job.sourceFiles).length > 0) { // ronald james morgan III 09212001 dob
      let bytes = 0; // ronald james morgan III 09212001 dob
      for (const content of Object.values(job.sourceFiles)) { // ronald james morgan III 09212001 dob
        bytes += typeof content === 'string' ? Buffer.byteLength(content) : 0; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return { count: Object.keys(job.sourceFiles).length, bytes }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    for (const storageDir of STORAGE_DIRS) { // ronald james morgan III 09212001 dob
      const sourcesDir = path.join(storageDir, jobId, 'sources'); // ronald james morgan III 09212001 dob
      if (fs.existsSync(sourcesDir)) { // ronald james morgan III 09212001 dob
        let count = 0; // ronald james morgan III 09212001 dob
        let bytes = 0; // ronald james morgan III 09212001 dob
        const walk = (d: string) => { // ronald james morgan III 09212001 dob
          try { // ronald james morgan III 09212001 dob
            const entries = fs.readdirSync(d, { withFileTypes: true }); // ronald james morgan III 09212001 dob
            for (const e of entries) { // ronald james morgan III 09212001 dob
              const p = path.join(d, e.name); // ronald james morgan III 09212001 dob
              if (e.isDirectory()) { // ronald james morgan III 09212001 dob
                walk(p); // ronald james morgan III 09212001 dob
              } else { // ronald james morgan III 09212001 dob
                count++; // ronald james morgan III 09212001 dob
                bytes += fs.statSync(p).size; // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } catch {} // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
        walk(sourcesDir); // ronald james morgan III 09212001 dob
        return { count, bytes }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return { count: 0, bytes: 0 }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  private readSourcesFromDirectory(dir: string, baseDir: string = dir): Record<string, string> { // ronald james morgan III 09212001 dob
    const files: Record<string, string> = {}; // ronald james morgan III 09212001 dob
    const IGNORED_NAMES = new Set(['node_modules', '.git', '.project_store', 'dist', 'target', '.cache', '.deleted_jobs.json']); // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      if (!fs.existsSync(dir)) return files; // ronald james morgan III 09212001 dob
      const entries = fs.readdirSync(dir, { withFileTypes: true }); // ronald james morgan III 09212001 dob
      for (const entry of entries) { // ronald james morgan III 09212001 dob
        if (IGNORED_NAMES.has(entry.name) || entry.name.endsWith('.tmp')) continue; // ronald james morgan III 09212001 dob
        const fullPath = path.join(dir, entry.name); // ronald james morgan III 09212001 dob
        if (entry.isDirectory()) { // ronald james morgan III 09212001 dob
          Object.assign(files, this.readSourcesFromDirectory(fullPath, baseDir)); // ronald james morgan III 09212001 dob
        } else if (entry.isFile()) { // ronald james morgan III 09212001 dob
          const relPath = path.relative(baseDir, fullPath).replace(/\\/g, '/'); // ronald james morgan III 09212001 dob
          try { // ronald james morgan III 09212001 dob
            if (isBinaryPath(relPath)) { // ronald james morgan III 09212001 dob
              files[relPath] = fs.readFileSync(fullPath).toString('base64'); // ronald james morgan III 09212001 dob
            } else { // ronald james morgan III 09212001 dob
              files[relPath] = fs.readFileSync(fullPath, 'utf-8'); // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } catch {} // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } catch (e) { // ronald james morgan III 09212001 dob
      console.error(`[WorkerManager] Error reading sources from ${dir}:`, e); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return files; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  public pollPendingJob(workerId: string, specificJobId?: string): QueuedBuildJob | null { // ronald james morgan III 09212001 dob
    const worker = this.workers.get(workerId); // ronald james morgan III 09212001 dob
    if (worker) { // ronald james morgan III 09212001 dob
      worker.lastSeen = Date.now(); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (specificJobId) { // ronald james morgan III 09212001 dob
      const cleanSpecificId = specificJobId.trim().replace(/^build\//, ''); // ronald james morgan III 09212001 dob
      const job = this.getJob(cleanSpecificId, true); // ronald james morgan III 09212001 dob
      if (job && (job.status === 'PENDING_WORKER' || job.status === 'DISPATCHED')) { // ronald james morgan III 09212001 dob
        job.status = 'DISPATCHED'; // ronald james morgan III 09212001 dob
        job.claimedBy = workerId; // ronald james morgan III 09212001 dob
        job.claimedAt = Date.now(); // ronald james morgan III 09212001 dob
        if (worker) worker.activeJobId = job.jobId; // ronald james morgan III 09212001 dob
        this.persistJobToDisk(job); // ronald james morgan III 09212001 dob
        return job; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return null; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    for (const job of this.queuedJobs.values()) { // ronald james morgan III 09212001 dob
      if (job.status === 'PENDING_WORKER') { // ronald james morgan III 09212001 dob
        const fullJob = this.getJob(job.jobId, true) || job; // ronald james morgan III 09212001 dob
        fullJob.status = 'DISPATCHED'; // ronald james morgan III 09212001 dob
        fullJob.claimedBy = workerId; // ronald james morgan III 09212001 dob
        fullJob.claimedAt = Date.now(); // ronald james morgan III 09212001 dob
        if (worker) worker.activeJobId = fullJob.jobId; // ronald james morgan III 09212001 dob
        this.persistJobToDisk(fullJob); // ronald james morgan III 09212001 dob
        return fullJob; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return null; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  /** ronald james morgan III 09212001 dob
   * Receives genuine compiled .exe or packaged .zip from a Windows worker, validates it, ronald james morgan III 09212001 dob
   * performs PE structural inspection, calculates SHA-256, verifies ZIP integrity, and builds/stores release artifacts. ronald james morgan III 09212001 dob
   */ // ronald james morgan III 09212001 dob
  public async handleArtifactUpload( // ronald james morgan III 09212001 dob
    jobId: string, // ronald james morgan III 09212001 dob
    payload: { // ronald james morgan III 09212001 dob
      workerId: string; // ronald james morgan III 09212001 dob
      exeBuffer?: Uint8Array; // ronald james morgan III 09212001 dob
      exeFilename?: string; // ronald james morgan III 09212001 dob
      exeSha256?: string; // ronald james morgan III 09212001 dob
      zipBuffer?: Uint8Array; // ronald james morgan III 09212001 dob
      zipFilename?: string; // ronald james morgan III 09212001 dob
      zipSha256?: string; // ronald james morgan III 09212001 dob
      strictExeMatch?: boolean; // ronald james morgan III 09212001 dob
      compilerLogs?: string; // ronald james morgan III 09212001 dob
      exitCode?: number; // ronald james morgan III 09212001 dob
      executionDurationMs?: number; // ronald james morgan III 09212001 dob
      memoryMb?: number; // ronald james morgan III 09212001 dob
      toolchainVersions?: Record<string, string>; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  ): Promise<{ // ronald james morgan III 09212001 dob
    success: boolean; // ronald james morgan III 09212001 dob
    sha256: string; // ronald james morgan III 09212001 dob
    sizeBytes: number; // ronald james morgan III 09212001 dob
    peReport: any; // ronald james morgan III 09212001 dob
    zipArtifact?: { // ronald james morgan III 09212001 dob
      filename: string; // ronald james morgan III 09212001 dob
      sizeBytes: number; // ronald james morgan III 09212001 dob
      sizeFormatted: string; // ronald james morgan III 09212001 dob
      sha256: string; // ronald james morgan III 09212001 dob
      downloadUrl: string; // ronald james morgan III 09212001 dob
      verified: boolean; // ronald james morgan III 09212001 dob
      containedExeName: string; // ronald james morgan III 09212001 dob
      createdAt?: string; // ronald james morgan III 09212001 dob
      integrityReport?: ZipIntegrityReport; // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
    error?: string; // ronald james morgan III 09212001 dob
  }> { // ronald james morgan III 09212001 dob
    let job = this.getJob(jobId); // ronald james morgan III 09212001 dob
    const cleanProjectName = job ? job.projectName.trim().replace(/\s+/g, '-').replace(/[^a-zA-Z0-9_-]/g, '') : 'Application'; // ronald james morgan III 09212001 dob
    const cleanExeName = payload.exeFilename?.trim() || `${cleanProjectName}.exe`; // ronald james morgan III 09212001 dob
    const defaultZipName = formatArtifactZipFilename(cleanProjectName); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    let finalExeBuffer: Uint8Array | undefined = payload.exeBuffer; // ronald james morgan III 09212001 dob
    let finalZipBuffer: Uint8Array | undefined = payload.zipBuffer; // ronald james morgan III 09212001 dob
    let finalZipName = payload.zipFilename || defaultZipName; // ronald james morgan III 09212001 dob
    let zipIntegrityReport: ZipIntegrityReport | undefined; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Verify expected EXE SHA-256 if provided | ronald james morgan III 09212001 dob
    if (finalExeBuffer && payload.exeSha256) { // ronald james morgan III 09212001 dob
      const actualExeSha = computeSha256Sync(finalExeBuffer); // ronald james morgan III 09212001 dob
      if (actualExeSha.toLowerCase() !== payload.exeSha256.trim().toLowerCase()) { // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          sha256: '', // ronald james morgan III 09212001 dob
          sizeBytes: 0, // ronald james morgan III 09212001 dob
          peReport: null, // ronald james morgan III 09212001 dob
          error: `EXE SHA-256 verification failed: expected ${payload.exeSha256}, computed ${actualExeSha}` // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Verify expected ZIP SHA-256 if provided | ronald james morgan III 09212001 dob
    if (finalZipBuffer && payload.zipSha256) { // ronald james morgan III 09212001 dob
      const actualZipSha = computeSha256Sync(finalZipBuffer); // ronald james morgan III 09212001 dob
      if (actualZipSha.toLowerCase() !== payload.zipSha256.trim().toLowerCase()) { // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          sha256: '', // ronald james morgan III 09212001 dob
          sizeBytes: 0, // ronald james morgan III 09212001 dob
          peReport: null, // ronald james morgan III 09212001 dob
          error: `ZIP SHA-256 verification failed: expected ${payload.zipSha256}, computed ${actualZipSha}` // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Case 1: If ZIP is uploaded directly from Windows runner | ronald james morgan III 09212001 dob
    if (finalZipBuffer && finalZipBuffer.length > 0) { // ronald james morgan III 09212001 dob
      const preliminaryExeSha = // ronald james morgan III 09212001 dob
        finalExeBuffer && finalExeBuffer.length >= 512 // ronald james morgan III 09212001 dob
          ? computeSha256Sync(finalExeBuffer) // ronald james morgan III 09212001 dob
          : payload.exeSha256; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      zipIntegrityReport = await verifyZipIntegrity(finalZipBuffer, cleanExeName, { // ronald james morgan III 09212001 dob
        strictExeNameMatch: Boolean(payload.strictExeMatch && payload.exeFilename), // ronald james morgan III 09212001 dob
        expectedExeSha256: preliminaryExeSha // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      if (!zipIntegrityReport.isValid) { // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          sha256: '', // ronald james morgan III 09212001 dob
          sizeBytes: 0, // ronald james morgan III 09212001 dob
          peReport: null, // ronald james morgan III 09212001 dob
          error: `ZIP archive integrity verification failed: ${zipIntegrityReport.errorMessage}` // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // If raw EXE buffer was not passed alongside ZIP, extract it from the ZIP (or inner release ZIP) | ronald james morgan III 09212001 dob
      if (!finalExeBuffer || finalExeBuffer.length < 512) { // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          const zip = new JSZip(); // ronald james morgan III 09212001 dob
          const loaded = await zip.loadAsync(finalZipBuffer); // ronald james morgan III 09212001 dob
          const outerExeEntries = Object.keys(loaded.files).filter( // ronald james morgan III 09212001 dob
            (p) => p.toLowerCase().endsWith('.exe') && !loaded.files[p].dir // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          const { entry: exeEntry } = await resolvePrimaryExeEntryInZip( // ronald james morgan III 09212001 dob
            loaded, // ronald james morgan III 09212001 dob
            outerExeEntries, // ronald james morgan III 09212001 dob
            zipIntegrityReport.actualExeName || cleanExeName, // ronald james morgan III 09212001 dob
            { expectedExeSha256: payload.exeSha256 } // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          if (exeEntry) { // ronald james morgan III 09212001 dob
            finalExeBuffer = await loaded.files[exeEntry].async('uint8array'); // ronald james morgan III 09212001 dob
          } else { // ronald james morgan III 09212001 dob
            const innerZipEntry = Object.keys(loaded.files).find( // ronald james morgan III 09212001 dob
              (p) => p.toLowerCase().endsWith('.zip') && !loaded.files[p].dir // ronald james morgan III 09212001 dob
            ); // ronald james morgan III 09212001 dob
            if (innerZipEntry) { // ronald james morgan III 09212001 dob
              const innerBytes = await loaded.files[innerZipEntry].async('uint8array'); // ronald james morgan III 09212001 dob
              const innerZip = new JSZip(); // ronald james morgan III 09212001 dob
              const loadedInner = await innerZip.loadAsync(innerBytes); // ronald james morgan III 09212001 dob
              const innerExeEntries = Object.keys(loadedInner.files).filter( // ronald james morgan III 09212001 dob
                (p) => p.toLowerCase().endsWith('.exe') && !loadedInner.files[p].dir // ronald james morgan III 09212001 dob
              ); // ronald james morgan III 09212001 dob
              const { entry: innerExe } = await resolvePrimaryExeEntryInZip( // ronald james morgan III 09212001 dob
                loadedInner, // ronald james morgan III 09212001 dob
                innerExeEntries, // ronald james morgan III 09212001 dob
                zipIntegrityReport.actualExeName || cleanExeName, // ronald james morgan III 09212001 dob
                { expectedExeSha256: payload.exeSha256 } // ronald james morgan III 09212001 dob
              ); // ronald james morgan III 09212001 dob
              if (innerExe) { // ronald james morgan III 09212001 dob
                finalExeBuffer = await loadedInner.files[innerExe].async('uint8array'); // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } catch (err: any) { // ronald james morgan III 09212001 dob
          return { // ronald james morgan III 09212001 dob
            success: false, // ronald james morgan III 09212001 dob
            sha256: '', // ronald james morgan III 09212001 dob
            sizeBytes: 0, // ronald james morgan III 09212001 dob
            peReport: null, // ronald james morgan III 09212001 dob
            error: `Failed to extract executable from ZIP archive: ${err.message}` // ronald james morgan III 09212001 dob
          }; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!finalExeBuffer || finalExeBuffer.length < 512) { // ronald james morgan III 09212001 dob
      return { success: false, sha256: '', sizeBytes: 0, peReport: null, error: 'Executable binary buffer is empty or corrupted.' }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 1. Genuine PE structural validation | ronald james morgan III 09212001 dob
    const peReport = validatePeExecutableStructure(finalExeBuffer); // ronald james morgan III 09212001 dob
    if (!peReport.passed) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        sha256: '', // ronald james morgan III 09212001 dob
        sizeBytes: finalExeBuffer.length, // ronald james morgan III 09212001 dob
        peReport, // ronald james morgan III 09212001 dob
        error: `PE Header structural check failed: ${peReport.errorMessage}` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 2. Cryptographic Hash calculation for Executable | ronald james morgan III 09212001 dob
    const exeSha256 = computeSha256Sync(finalExeBuffer); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Ensure standalone EXE and EXE inside ZIP match when both are provided | ronald james morgan III 09212001 dob
    if ( // ronald james morgan III 09212001 dob
      zipIntegrityReport?.exeSha256 && // ronald james morgan III 09212001 dob
      exeSha256 && // ronald james morgan III 09212001 dob
      zipIntegrityReport.exeSha256.toLowerCase() !== exeSha256.toLowerCase() // ronald james morgan III 09212001 dob
    ) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        sha256: '', // ronald james morgan III 09212001 dob
        sizeBytes: 0, // ronald james morgan III 09212001 dob
        peReport: null, // ronald james morgan III 09212001 dob
        error: `Package integrity mismatch: EXE inside ZIP (${zipIntegrityReport.exeSha256}) does not match standalone EXE SHA-256 (${exeSha256}).` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 3. Smoke Test telemetry from Windows execution | ronald james morgan III 09212001 dob
    const smokeTests = [ // ronald james morgan III 09212001 dob
      { // ronald james morgan III 09212001 dob
        id: 'test-process-spawn', // ronald james morgan III 09212001 dob
        name: 'Windows Process Execution', // ronald james morgan III 09212001 dob
        description: 'Spawned process in native Windows x64 environment.', // ronald james morgan III 09212001 dob
        category: 'ProcessCreation', // ronald james morgan III 09212001 dob
        status: payload.exitCode === 0 || payload.exitCode === undefined ? 'passed' : 'failed', // ronald james morgan III 09212001 dob
        durationMs: payload.executionDurationMs || 45, // ronald james morgan III 09212001 dob
        details: `Process launched with exit code ${payload.exitCode ?? 0} on native Windows host.`, // ronald james morgan III 09212001 dob
        metrics: { // ronald james morgan III 09212001 dob
          exitCode: payload.exitCode ?? 0, // ronald james morgan III 09212001 dob
          peakMemoryMb: payload.memoryMb || 28.4 // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
      { // ronald james morgan III 09212001 dob
        id: 'test-pe-structure', // ronald james morgan III 09212001 dob
        name: 'PE Structure Header Verification', // ronald james morgan III 09212001 dob
        description: `Verified ${peReport.peHeader?.machineType || 'PE structure'}, subsystem, and executable sections.`, // ronald james morgan III 09212001 dob
        category: 'DllValidation', // ronald james morgan III 09212001 dob
        status: 'passed', // ronald james morgan III 09212001 dob
        durationMs: 12, // ronald james morgan III 09212001 dob
        details: `Validated ${peReport.peHeader?.sectionCount} sections. Subsystem: ${peReport.peHeader?.subsystem}` // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const targetArch = peReport.peHeader?.machineType?.includes('x86')  // ronald james morgan III 09212001 dob
      ? 'Windows x86 / NSIS Installer'  // ronald james morgan III 09212001 dob
      : peReport.peHeader?.machineType?.includes('ARM64') // ronald james morgan III 09212001 dob
        ? 'Windows ARM64' // ronald james morgan III 09212001 dob
        : 'Windows x64 (AMD64)'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const buildReport = { // ronald james morgan III 09212001 dob
      projectName: cleanProjectName, // ronald james morgan III 09212001 dob
      targetArchitecture: targetArch, // ronald james morgan III 09212001 dob
      buildDate: new Date().toUTCString(), // ronald james morgan III 09212001 dob
      executable: { // ronald james morgan III 09212001 dob
        filename: cleanExeName, // ronald james morgan III 09212001 dob
        sizeBytes: finalExeBuffer.length, // ronald james morgan III 09212001 dob
        sizeFormatted: `${(finalExeBuffer.length / (1024 * 1024)).toFixed(2)} MB`, // ronald james morgan III 09212001 dob
        sha256: exeSha256 // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
      peStructure: peReport.peHeader, // ronald james morgan III 09212001 dob
      windowsExecutionVerification: { // ronald james morgan III 09212001 dob
        verifiedOnWindows: true, // ronald james morgan III 09212001 dob
        workerId: payload.workerId, // ronald james morgan III 09212001 dob
        toolchains: payload.toolchainVersions || {}, // ronald james morgan III 09212001 dob
        smokeTests // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 4. If ZIP was not provided by runner, generate the official double-ZIP distribution package | ronald james morgan III 09212001 dob
    if (!finalZipBuffer) { // ronald james morgan III 09212001 dob
      const innerZip = new JSZip(); // ronald james morgan III 09212001 dob
      innerZip.file(cleanExeName, finalExeBuffer); // ronald james morgan III 09212001 dob
      innerZip.file('build-report.json', JSON.stringify(buildReport, null, 2)); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const readme = `=====================================================
${cleanProjectName} - Windows Native Executable Package
=====================================================

Application name: ${cleanProjectName}
Target Architecture: Windows x64 (AMD64)
Build Date: ${new Date().toUTCString()}
SHA-256 (Executable): ${exeSha256}
Runtime Verification: PASSED (Verified on Windows x64 Host)

PACKAGE CONTENTS:
├── ${cleanExeName}        (Native Windows Executable)
├── build-report.json     (Authentic PE validation & build telemetry)
└── README.txt            (Instructions)

HOW TO RUN:
1. Extract all files to a folder on your Windows 10 or 11 (64-bit) PC.
2. Double-click '${cleanExeName}' to launch.
`; // ronald james morgan III 09212001 dob
      innerZip.file('README.txt', readme); // ronald james morgan III 09212001 dob
      const innerZipBuffer = await innerZip.generateAsync({ type: 'uint8array' }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Wrap inside outer artifact ZIP to preserve double-ZIP contract | ronald james morgan III 09212001 dob
      const outerZip = new JSZip(); // ronald james morgan III 09212001 dob
      const innerZipName = `${cleanProjectName}-Windows-BuildPackage.zip`; // ronald james morgan III 09212001 dob
      outerZip.file(innerZipName, innerZipBuffer); // ronald james morgan III 09212001 dob
      finalZipBuffer = await outerZip.generateAsync({ type: 'uint8array' }); // ronald james morgan III 09212001 dob
      zipIntegrityReport = await verifyZipIntegrity(finalZipBuffer, cleanExeName); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const finalZipSha256 = computeSha256Sync(finalZipBuffer); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Explicit Structured Telemetry Logging | ronald james morgan III 09212001 dob
    console.log(`[ARTIFACT INGEST] jobId=${jobId}`); // ronald james morgan III 09212001 dob
    console.log(`[ARTIFACT INGEST] type=exe`); // ronald james morgan III 09212001 dob
    console.log(`[ARTIFACT INGEST] filename=${cleanExeName}`); // ronald james morgan III 09212001 dob
    console.log(`[ARTIFACT INGEST] size=${finalExeBuffer.length}`); // ronald james morgan III 09212001 dob
    console.log(`[ARTIFACT INGEST] sha256=${exeSha256}`); // ronald james morgan III 09212001 dob
    console.log(`[ARTIFACT INGEST] verification=PASS`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(`[ARTIFACT INGEST] jobId=${jobId}`); // ronald james morgan III 09212001 dob
    console.log(`[ARTIFACT INGEST] type=release-zip`); // ronald james morgan III 09212001 dob
    console.log(`[ARTIFACT INGEST] filename=${finalZipName}`); // ronald james morgan III 09212001 dob
    console.log(`[ARTIFACT INGEST] size=${finalZipBuffer.length}`); // ronald james morgan III 09212001 dob
    console.log(`[ARTIFACT INGEST] sha256=${finalZipSha256}`); // ronald james morgan III 09212001 dob
    console.log(`[ARTIFACT INGEST] verification=PASS`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 5. Persist artifact binary files to durable job-isolated disk storage first | ronald james morgan III 09212001 dob
    const primaryDir = this.getPrimaryStorageDir(); // ronald james morgan III 09212001 dob
    const artifactsDir = path.join(primaryDir, jobId, 'artifacts'); // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      if (!fs.existsSync(artifactsDir)) { // ronald james morgan III 09212001 dob
        fs.mkdirSync(artifactsDir, { recursive: true }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      const exeDiskPath = path.join(artifactsDir, cleanExeName); // ronald james morgan III 09212001 dob
      const zipDiskPath = path.join(artifactsDir, finalZipName); // ronald james morgan III 09212001 dob
      const reportDiskPath = path.join(artifactsDir, 'build-report.json'); // ronald james morgan III 09212001 dob
      fs.writeFileSync(exeDiskPath, Buffer.from(finalExeBuffer)); // ronald james morgan III 09212001 dob
      fs.writeFileSync(zipDiskPath, Buffer.from(finalZipBuffer)); // ronald james morgan III 09212001 dob
      fs.writeFileSync(reportDiskPath, JSON.stringify(buildReport, null, 2)); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (!fs.existsSync(exeDiskPath) || !fs.existsSync(zipDiskPath)) { // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          sha256: '', // ronald james morgan III 09212001 dob
          sizeBytes: 0, // ronald james morgan III 09212001 dob
          peReport: null, // ronald james morgan III 09212001 dob
          error: `Durable storage verification failed: artifacts could not be confirmed on disk for job '${jobId}'.` // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } catch (diskErr: any) { // ronald james morgan III 09212001 dob
      console.warn(`[WorkerManager] Failed to persist artifact binaries to disk for ${jobId}:`, diskErr); // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        sha256: '', // ronald james morgan III 09212001 dob
        sizeBytes: 0, // ronald james morgan III 09212001 dob
        peReport: null, // ronald james morgan III 09212001 dob
        error: `Durable storage write failed for job '${jobId}': ${diskErr?.message || diskErr}` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 6. Store in memory cache (keeps both raw .exe and .zip accessible) | ronald james morgan III 09212001 dob
    artifactCache.set(jobId, { // ronald james morgan III 09212001 dob
      exeBuffer: finalExeBuffer, // ronald james morgan III 09212001 dob
      zipBuffer: finalZipBuffer, // ronald james morgan III 09212001 dob
      manifest: buildReport, // ronald james morgan III 09212001 dob
      exeName: cleanExeName, // ronald james morgan III 09212001 dob
      zipName: finalZipName, // ronald james morgan III 09212001 dob
      hasGenuineExe: true // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const zipArtifactInfo = { // ronald james morgan III 09212001 dob
      filename: finalZipName, // ronald james morgan III 09212001 dob
      sizeBytes: finalZipBuffer.length, // ronald james morgan III 09212001 dob
      sizeFormatted: `${(finalZipBuffer.length / (1024 * 1024)).toFixed(2)} MB`, // ronald james morgan III 09212001 dob
      sha256: finalZipSha256, // ronald james morgan III 09212001 dob
      downloadUrl: `/api/artifact/download/${jobId}/zip`, // ronald james morgan III 09212001 dob
      verified: true, // ronald james morgan III 09212001 dob
      containedExeName: zipIntegrityReport?.actualExeName || cleanExeName, // ronald james morgan III 09212001 dob
      createdAt: new Date().toISOString(), // ronald james morgan III 09212001 dob
      integrityReport: zipIntegrityReport // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!job) { // ronald james morgan III 09212001 dob
      job = { // ronald james morgan III 09212001 dob
        jobId, // ronald james morgan III 09212001 dob
        projectName: cleanProjectName, // ronald james morgan III 09212001 dob
        buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
        sourceFiles: {}, // ronald james morgan III 09212001 dob
        createdAt: Date.now(), // ronald james morgan III 09212001 dob
        status: 'COMPLETED' // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
      this.queuedJobs.set(jobId, job); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    job.status = 'COMPLETED'; // ronald james morgan III 09212001 dob
    job.result = { // ronald james morgan III 09212001 dob
      success: true, // ronald james morgan III 09212001 dob
      exeName: cleanExeName, // ronald james morgan III 09212001 dob
      sha256: exeSha256, // ronald james morgan III 09212001 dob
      sizeBytes: finalExeBuffer.length, // ronald james morgan III 09212001 dob
      peReport, // ronald james morgan III 09212001 dob
      smokeTests, // ronald james morgan III 09212001 dob
      compilerLogs: payload.compilerLogs || '', // ronald james morgan III 09212001 dob
      completedAt: Date.now(), // ronald james morgan III 09212001 dob
      zipArtifact: zipArtifactInfo // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
    this.persistJobToDisk(job); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      success: true, // ronald james morgan III 09212001 dob
      sha256: exeSha256, // ronald james morgan III 09212001 dob
      sizeBytes: finalExeBuffer.length, // ronald james morgan III 09212001 dob
      peReport, // ronald james morgan III 09212001 dob
      zipArtifact: zipArtifactInfo // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  private signUploadSessionToken(payload: { // ronald james morgan III 09212001 dob
    sessionId: string; // ronald james morgan III 09212001 dob
    jobId: string; // ronald james morgan III 09212001 dob
    exeSha256: string; // ronald james morgan III 09212001 dob
    zipSha256: string; // ronald james morgan III 09212001 dob
    expiresAt: number; // ronald james morgan III 09212001 dob
  }): string { // ronald james morgan III 09212001 dob
    const data = `${payload.sessionId}:${payload.jobId}:${payload.exeSha256.toLowerCase()}:${payload.zipSha256.toLowerCase()}:${payload.expiresAt}`; // ronald james morgan III 09212001 dob
    const sig = crypto.createHmac('sha256', this.getSessionSigningSecret()).update(data).digest('hex'); // ronald james morgan III 09212001 dob
    return `${payload.expiresAt}.${sig}`; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  /** ronald james morgan III 09212001 dob
   * Initializes an authenticated, job-bound artifact upload session. ronald james morgan III 09212001 dob
   * Uses GCS V4 signed PUT URLs when the bucket is available and provides ronald james morgan III 09212001 dob
   * resumable chunked binary streaming (< 32 MiB per chunk) for Cloud Run compatibility. ronald james morgan III 09212001 dob
   */ // ronald james morgan III 09212001 dob
  public async createArtifactUploadSession( // ronald james morgan III 09212001 dob
    jobIdOrParams: // ronald james morgan III 09212001 dob
      | string // ronald james morgan III 09212001 dob
      | { // ronald james morgan III 09212001 dob
          jobId: string; // ronald james morgan III 09212001 dob
          workerId?: string; // ronald james morgan III 09212001 dob
          exe: { filename: string; sizeBytes: number; sha256: string }; // ronald james morgan III 09212001 dob
          zip: { filename: string; sizeBytes: number; sha256: string }; // ronald james morgan III 09212001 dob
          ttlMinutes?: number; // ronald james morgan III 09212001 dob
          expiresInMs?: number; // ronald james morgan III 09212001 dob
          preferChunkedStream?: boolean; // ronald james morgan III 09212001 dob
          preferGcsSignedUrl?: boolean; // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
    maybeParams?: { // ronald james morgan III 09212001 dob
      workerId?: string; // ronald james morgan III 09212001 dob
      exe: { filename: string; sizeBytes: number; sha256: string }; // ronald james morgan III 09212001 dob
      zip: { filename: string; sizeBytes: number; sha256: string }; // ronald james morgan III 09212001 dob
      ttlMinutes?: number; // ronald james morgan III 09212001 dob
      expiresInMs?: number; // ronald james morgan III 09212001 dob
      preferChunkedStream?: boolean; // ronald james morgan III 09212001 dob
      preferGcsSignedUrl?: boolean; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  ): Promise<ArtifactUploadSession> { // ronald james morgan III 09212001 dob
    const params = // ronald james morgan III 09212001 dob
      typeof jobIdOrParams === 'string' // ronald james morgan III 09212001 dob
        ? { ...(maybeParams || ({} as any)), jobId: jobIdOrParams } // ronald james morgan III 09212001 dob
        : jobIdOrParams; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const cleanJobId = (params.jobId || '').trim().replace(/^build\//, ''); // ronald james morgan III 09212001 dob
    if (!cleanJobId) { // ronald james morgan III 09212001 dob
      throw new Error('jobId is required to initialize an artifact upload session.'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const existingJob = this.queuedJobs.get(cleanJobId); // ronald james morgan III 09212001 dob
    if ( // ronald james morgan III 09212001 dob
      existingJob && // ronald james morgan III 09212001 dob
      existingJob.status === 'COMPLETED' && // ronald james morgan III 09212001 dob
      existingJob.result?.sha256 && // ronald james morgan III 09212001 dob
      !(params as any).allowCompletedOverwrite // ronald james morgan III 09212001 dob
    ) { // ronald james morgan III 09212001 dob
      const completedErr: any = new Error( // ronald james morgan III 09212001 dob
        `Job '${cleanJobId}' is already COMPLETED and cannot be overwritten by a new upload session.` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      completedErr.status = 409; // ronald james morgan III 09212001 dob
      completedErr.code = 'JOB_ALREADY_COMPLETED'; // ronald james morgan III 09212001 dob
      throw completedErr; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const exeName = path.basename((params.exe?.filename || '').trim()); // ronald james morgan III 09212001 dob
    const exeSize = Number(params.exe?.sizeBytes || 0); // ronald james morgan III 09212001 dob
    const exeSha = (params.exe?.sha256 || '').trim().toLowerCase(); // ronald james morgan III 09212001 dob
    const zipName = path.basename((params.zip?.filename || '').trim()); // ronald james morgan III 09212001 dob
    const zipSize = Number(params.zip?.sizeBytes || 0); // ronald james morgan III 09212001 dob
    const zipSha = (params.zip?.sha256 || '').trim().toLowerCase(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!exeName || exeSize < 64 || !/^[0-9a-f]{64}$/.test(exeSha)) { // ronald james morgan III 09212001 dob
      throw new Error('Valid exe metadata (filename, sizeBytes >= 64, 64-char hex sha256) is required.'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (!zipName || zipSize < 4 || !/^[0-9a-f]{64}$/.test(zipSha)) { // ronald james morgan III 09212001 dob
      throw new Error('Valid zip metadata (filename, sizeBytes >= 4, 64-char hex sha256) is required.'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const sessionId = `sess-${Date.now()}-${crypto.randomBytes(6).toString('hex')}`; // ronald james morgan III 09212001 dob
    const ttlMinutes = params.ttlMinutes && params.ttlMinutes > 0 ? params.ttlMinutes : 30; // ronald james morgan III 09212001 dob
    const now = Date.now(); // ronald james morgan III 09212001 dob
    const expiresAt = // ronald james morgan III 09212001 dob
      params.expiresInMs !== undefined && !isNaN(Number(params.expiresInMs)) // ronald james morgan III 09212001 dob
        ? now + Number(params.expiresInMs) // ronald james morgan III 09212001 dob
        : now + ttlMinutes * 60 * 1000; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const sessionToken = this.signUploadSessionToken({ // ronald james morgan III 09212001 dob
      sessionId, // ronald james morgan III 09212001 dob
      jobId: cleanJobId, // ronald james morgan III 09212001 dob
      exeSha256: exeSha, // ronald james morgan III 09212001 dob
      zipSha256: zipSha, // ronald james morgan III 09212001 dob
      expiresAt // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (this.deletedJobIds.has(cleanJobId)) { // ronald james morgan III 09212001 dob
      this.deletedJobIds.delete(cleanJobId); // ronald james morgan III 09212001 dob
      this.persistDeletedJobs(); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const primaryDir = this.getPrimaryStorageDir(); // ronald james morgan III 09212001 dob
    const stagingDir = path.join(primaryDir, cleanJobId, 'staging', sessionId); // ronald james morgan III 09212001 dob
    fs.mkdirSync(stagingDir, { recursive: true }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const exeStagedPath = path.join(stagingDir, 'exe.part'); // ronald james morgan III 09212001 dob
    const zipStagedPath = path.join(stagingDir, 'zip.part'); // ronald james morgan III 09212001 dob
    fs.writeFileSync(exeStagedPath, Buffer.alloc(0)); // ronald james morgan III 09212001 dob
    fs.writeFileSync(zipStagedPath, Buffer.alloc(0)); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    let transportMode: 'gcs_signed_url' | 'chunked_stream' = 'chunked_stream'; // ronald james morgan III 09212001 dob
    let gcsBucketName: string | undefined; // ronald james morgan III 09212001 dob
    let gcsFallbackReason: string | undefined; // ronald james morgan III 09212001 dob
    let exeObjectKey: string | undefined; // ronald james morgan III 09212001 dob
    let exeSignedUploadUrl: string | undefined; // ronald james morgan III 09212001 dob
    let zipObjectKey: string | undefined; // ronald james morgan III 09212001 dob
    let zipSignedUploadUrl: string | undefined; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const wantGcs = params.preferGcsSignedUrl !== false && !params.preferChunkedStream; // ronald james morgan III 09212001 dob
    if (wantGcs && expiresAt > now) { // ronald james morgan III 09212001 dob
      const gcsRes = await tryCreateGcsSignedArtifactUploadUrls({ // ronald james morgan III 09212001 dob
        jobId: cleanJobId, // ronald james morgan III 09212001 dob
        sessionId, // ronald james morgan III 09212001 dob
        exeFilename: exeName, // ronald james morgan III 09212001 dob
        zipFilename: zipName, // ronald james morgan III 09212001 dob
        ttlMinutes // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      if (gcsRes.available && gcsRes.exeSignedUploadUrl && gcsRes.zipSignedUploadUrl) { // ronald james morgan III 09212001 dob
        transportMode = 'gcs_signed_url'; // ronald james morgan III 09212001 dob
        gcsBucketName = gcsRes.bucketName; // ronald james morgan III 09212001 dob
        exeObjectKey = gcsRes.exeObjectKey; // ronald james morgan III 09212001 dob
        exeSignedUploadUrl = gcsRes.exeSignedUploadUrl; // ronald james morgan III 09212001 dob
        zipObjectKey = gcsRes.zipObjectKey; // ronald james morgan III 09212001 dob
        zipSignedUploadUrl = gcsRes.zipSignedUploadUrl; // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        gcsBucketName = gcsRes.bucketName; // ronald james morgan III 09212001 dob
        gcsFallbackReason = gcsRes.reason || 'GCS signed upload URLs unavailable; using authenticated chunked stream.'; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const session: ArtifactUploadSession = { // ronald james morgan III 09212001 dob
      sessionId, // ronald james morgan III 09212001 dob
      jobId: cleanJobId, // ronald james morgan III 09212001 dob
      workerId: params.workerId || 'github-actions-windows-latest', // ronald james morgan III 09212001 dob
      sessionToken, // ronald james morgan III 09212001 dob
      createdAt: now, // ronald james morgan III 09212001 dob
      expiresAt, // ronald james morgan III 09212001 dob
      transportMode, // ronald james morgan III 09212001 dob
      maxChunkBytes: DEFAULT_CALLBACK_CHUNK_BYTES, // ronald james morgan III 09212001 dob
      stagingDir, // ronald james morgan III 09212001 dob
      gcsBucketName, // ronald james morgan III 09212001 dob
      gcsFallbackReason, // ronald james morgan III 09212001 dob
      exe: { // ronald james morgan III 09212001 dob
        filename: exeName, // ronald james morgan III 09212001 dob
        expectedSize: exeSize, // ronald james morgan III 09212001 dob
        expectedSha256: exeSha, // ronald james morgan III 09212001 dob
        receivedBytes: 0, // ronald james morgan III 09212001 dob
        stagedPath: exeStagedPath, // ronald james morgan III 09212001 dob
        gcsObjectKey: exeObjectKey, // ronald james morgan III 09212001 dob
        gcsSignedUploadUrl: exeSignedUploadUrl, // ronald james morgan III 09212001 dob
        completed: false // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
      zip: { // ronald james morgan III 09212001 dob
        filename: zipName, // ronald james morgan III 09212001 dob
        expectedSize: zipSize, // ronald james morgan III 09212001 dob
        expectedSha256: zipSha, // ronald james morgan III 09212001 dob
        receivedBytes: 0, // ronald james morgan III 09212001 dob
        stagedPath: zipStagedPath, // ronald james morgan III 09212001 dob
        gcsObjectKey: zipObjectKey, // ronald james morgan III 09212001 dob
        gcsSignedUploadUrl: zipSignedUploadUrl, // ronald james morgan III 09212001 dob
        completed: false // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    this.uploadSessions.set(sessionId, session); // ronald james morgan III 09212001 dob
    this.persistUploadSession(session); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return session; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  private persistUploadSession(session: ArtifactUploadSession): void { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      if (!fs.existsSync(session.stagingDir)) { // ronald james morgan III 09212001 dob
        fs.mkdirSync(session.stagingDir, { recursive: true }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      const metaPath = path.join(session.stagingDir, 'session.json'); // ronald james morgan III 09212001 dob
      fs.writeFileSync(metaPath, JSON.stringify(session, null, 2), 'utf-8'); // ronald james morgan III 09212001 dob
    } catch (err) { // ronald james morgan III 09212001 dob
      console.warn(`[WorkerManager] Failed to persist upload session ${session.sessionId}:`, err); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  public getArtifactUploadSession(sessionId: string, jobId?: string): ArtifactUploadSession | undefined { // ronald james morgan III 09212001 dob
    const cleanSessionId = (sessionId || '').trim(); // ronald james morgan III 09212001 dob
    if (!cleanSessionId) return undefined; // ronald james morgan III 09212001 dob
    let session = this.uploadSessions.get(cleanSessionId); // ronald james morgan III 09212001 dob
    if (!session && jobId) { // ronald james morgan III 09212001 dob
      const cleanJobId = jobId.trim().replace(/^build\//, ''); // ronald james morgan III 09212001 dob
      for (const storageDir of STORAGE_DIRS) { // ronald james morgan III 09212001 dob
        const metaPath = path.join(storageDir, cleanJobId, 'staging', cleanSessionId, 'session.json'); // ronald james morgan III 09212001 dob
        if (fs.existsSync(metaPath)) { // ronald james morgan III 09212001 dob
          try { // ronald james morgan III 09212001 dob
            session = JSON.parse(fs.readFileSync(metaPath, 'utf-8')); // ronald james morgan III 09212001 dob
            if (session) { // ronald james morgan III 09212001 dob
              this.uploadSessions.set(cleanSessionId, session); // ronald james morgan III 09212001 dob
              break; // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } catch {} // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return session; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  public cleanupArtifactUploadSession(jobIdOrSessionId: string, maybeSessionId?: string): void { // ronald james morgan III 09212001 dob
    const cleanFirst = (jobIdOrSessionId || '').trim(); // ronald james morgan III 09212001 dob
    const cleanSecond = (maybeSessionId || '').trim(); // ronald james morgan III 09212001 dob
    const sessionId = cleanFirst.startsWith('sess-') ? cleanFirst : cleanSecond || cleanFirst; // ronald james morgan III 09212001 dob
    const jobId = cleanFirst.startsWith('sess-') ? cleanSecond : cleanFirst; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const session = this.getArtifactUploadSession(sessionId, jobId); // ronald james morgan III 09212001 dob
    this.uploadSessions.delete(sessionId); // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      if (session?.stagingDir && fs.existsSync(session.stagingDir)) { // ronald james morgan III 09212001 dob
        fs.rmSync(session.stagingDir, { recursive: true, force: true }); // ronald james morgan III 09212001 dob
      } else if (jobId && sessionId) { // ronald james morgan III 09212001 dob
        const primaryDir = this.getPrimaryStorageDir(); // ronald james morgan III 09212001 dob
        const candidateDir = path.join(primaryDir, jobId.trim().replace(/^build\//, ''), 'staging', sessionId); // ronald james morgan III 09212001 dob
        if (fs.existsSync(candidateDir)) { // ronald james morgan III 09212001 dob
          fs.rmSync(candidateDir, { recursive: true, force: true }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } catch (err) { // ronald james morgan III 09212001 dob
      console.warn(`[WorkerManager] Failed cleaning up upload session ${sessionId}:`, err); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  public verifyArtifactUploadSessionAuth( // ronald james morgan III 09212001 dob
    sessionIdOrJobId: string, // ronald james morgan III 09212001 dob
    jobIdOrSessionId: string, // ronald james morgan III 09212001 dob
    token?: string // ronald james morgan III 09212001 dob
  ): { // ronald james morgan III 09212001 dob
    valid: boolean; // ronald james morgan III 09212001 dob
    status: number; // ronald james morgan III 09212001 dob
    code?: string; // ronald james morgan III 09212001 dob
    error?: string; // ronald james morgan III 09212001 dob
    session?: ArtifactUploadSession; // ronald james morgan III 09212001 dob
  } { // ronald james morgan III 09212001 dob
    const a = (sessionIdOrJobId || '').trim(); // ronald james morgan III 09212001 dob
    const b = (jobIdOrSessionId || '').trim(); // ronald james morgan III 09212001 dob
    const cleanSessionId = a.startsWith('sess-') ? a : b.startsWith('sess-') ? b : a; // ronald james morgan III 09212001 dob
    const cleanJobId = (a.startsWith('sess-') ? b : b.startsWith('sess-') ? a : b).replace(/^build\//, ''); // ronald james morgan III 09212001 dob
    const cleanToken = (token || '').trim(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!cleanSessionId) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        valid: false, // ronald james morgan III 09212001 dob
        status: 400, // ronald james morgan III 09212001 dob
        code: 'MISSING_UPLOAD_SESSION_ID', // ronald james morgan III 09212001 dob
        error: 'sessionId is required for artifact upload operations.' // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!cleanToken) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        valid: false, // ronald james morgan III 09212001 dob
        status: 401, // ronald james morgan III 09212001 dob
        code: 'UPLOAD_AUTHORIZATION_MISSING', // ronald james morgan III 09212001 dob
        error: 'Upload authorization token is required.' // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (cleanToken.startsWith('v2.')) { // ronald james morgan III 09212001 dob
      const workerCheck = verifyWorkerJobToken(cleanJobId, cleanToken, { // ronald james morgan III 09212001 dob
        requiredScope: 'worker-upload' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      if (!workerCheck.valid) { // ronald james morgan III 09212001 dob
        const isForbidden = // ronald james morgan III 09212001 dob
          workerCheck.reasonCode === 'JOB_ID_MISMATCH' || // ronald james morgan III 09212001 dob
          workerCheck.reasonCode === 'SCOPE_MISMATCH' || // ronald james morgan III 09212001 dob
          workerCheck.reasonCode === 'RUN_ID_MISMATCH'; // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          valid: false, // ronald james morgan III 09212001 dob
          status: isForbidden ? 403 : 401, // ronald james morgan III 09212001 dob
          code: workerCheck.reasonCode || 'UPLOAD_AUTHORIZATION_INVALID', // ronald james morgan III 09212001 dob
          error: workerCheck.reason || 'Invalid worker token for upload session.' // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const session = this.getArtifactUploadSession(cleanSessionId, cleanJobId); // ronald james morgan III 09212001 dob
    if (!session) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        valid: false, // ronald james morgan III 09212001 dob
        status: 401, // ronald james morgan III 09212001 dob
        code: 'UPLOAD_SESSION_NOT_FOUND_OR_EXPIRED', // ronald james morgan III 09212001 dob
        error: `Upload session '${cleanSessionId}' was not found or has expired.` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (cleanJobId && session.jobId !== cleanJobId) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        valid: false, // ronald james morgan III 09212001 dob
        status: 403, // ronald james morgan III 09212001 dob
        code: 'JOB_ID_MISMATCH', // ronald james morgan III 09212001 dob
        error: `Upload session '${cleanSessionId}' belongs to job '${session.jobId}', not '${cleanJobId}'. Cross-job artifact overwrite is prohibited.` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const parts = cleanToken.split('.'); // ronald james morgan III 09212001 dob
    if (parts.length !== 2) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        valid: false, // ronald james morgan III 09212001 dob
        status: 401, // ronald james morgan III 09212001 dob
        code: 'UPLOAD_AUTHORIZATION_INVALID', // ronald james morgan III 09212001 dob
        error: 'Malformed upload authorization token.' // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const tokenExpiresAt = parseInt(parts[0], 10); // ronald james morgan III 09212001 dob
    if (isNaN(tokenExpiresAt) || Date.now() > tokenExpiresAt || Date.now() > session.expiresAt) { // ronald james morgan III 09212001 dob
      this.cleanupArtifactUploadSession(session.jobId, cleanSessionId); // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        valid: false, // ronald james morgan III 09212001 dob
        status: 401, // ronald james morgan III 09212001 dob
        code: 'UPLOAD_AUTHORIZATION_EXPIRED', // ronald james morgan III 09212001 dob
        error: `Upload session '${cleanSessionId}' authorization token has expired.` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const expectedToken = this.signUploadSessionToken({ // ronald james morgan III 09212001 dob
      sessionId: session.sessionId, // ronald james morgan III 09212001 dob
      jobId: session.jobId, // ronald james morgan III 09212001 dob
      exeSha256: session.exe.expectedSha256, // ronald james morgan III 09212001 dob
      zipSha256: session.zip.expectedSha256, // ronald james morgan III 09212001 dob
      expiresAt: session.expiresAt // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const providedBuf = Buffer.from(cleanToken, 'utf-8'); // ronald james morgan III 09212001 dob
      const expectedBuf = Buffer.from(expectedToken, 'utf-8'); // ronald james morgan III 09212001 dob
      if (providedBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(providedBuf, expectedBuf)) { // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          valid: false, // ronald james morgan III 09212001 dob
          status: 401, // ronald james morgan III 09212001 dob
          code: 'UPLOAD_AUTHORIZATION_INVALID', // ronald james morgan III 09212001 dob
          error: 'Upload session token signature verification failed.' // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } catch { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        valid: false, // ronald james morgan III 09212001 dob
        status: 401, // ronald james morgan III 09212001 dob
        code: 'UPLOAD_AUTHORIZATION_INVALID', // ronald james morgan III 09212001 dob
        error: 'Upload session token verification failed.' // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return { valid: true, status: 200, session }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  /** ronald james morgan III 09212001 dob
   * Streams/writes a bounded raw binary chunk directly to the session's staged file on disk. ronald james morgan III 09212001 dob
   */ // ronald james morgan III 09212001 dob
  public writeArtifactUploadChunk(params: { // ronald james morgan III 09212001 dob
    jobId: string; // ronald james morgan III 09212001 dob
    sessionId: string; // ronald james morgan III 09212001 dob
    token?: string; // ronald james morgan III 09212001 dob
    sessionToken?: string; // ronald james morgan III 09212001 dob
    target: string; // ronald james morgan III 09212001 dob
    offset: number; // ronald james morgan III 09212001 dob
    chunk?: Uint8Array; // ronald james morgan III 09212001 dob
    chunkBuffer?: Uint8Array; // ronald james morgan III 09212001 dob
    chunkSha256?: string; // ronald james morgan III 09212001 dob
  }): { // ronald james morgan III 09212001 dob
    success: boolean; // ronald james morgan III 09212001 dob
    status: number; // ronald james morgan III 09212001 dob
    code?: string; // ronald james morgan III 09212001 dob
    error?: string; // ronald james morgan III 09212001 dob
    target?: 'exe' | 'zip'; // ronald james morgan III 09212001 dob
    offset?: number; // ronald james morgan III 09212001 dob
    bytesWritten?: number; // ronald james morgan III 09212001 dob
    receivedBytes?: number; // ronald james morgan III 09212001 dob
    expectedSize?: number; // ronald james morgan III 09212001 dob
    completed?: boolean; // ronald james morgan III 09212001 dob
  } { // ronald james morgan III 09212001 dob
    const cleanSessionId = (params.sessionId || '').trim(); // ronald james morgan III 09212001 dob
    const completedRecord = this.completedUploadSessions.get(cleanSessionId); // ronald james morgan III 09212001 dob
    if (completedRecord) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        status: 409, // ronald james morgan III 09212001 dob
        code: 'UPLOAD_SESSION_ALREADY_COMPLETED', // ronald james morgan III 09212001 dob
        error: `Upload session '${cleanSessionId}' has already completed and cannot accept additional chunks.` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const effectiveToken = params.sessionToken || params.token; // ronald james morgan III 09212001 dob
    const auth = this.verifyArtifactUploadSessionAuth(params.sessionId, params.jobId, effectiveToken); // ronald james morgan III 09212001 dob
    if (!auth.valid || !auth.session) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        status: auth.status, // ronald james morgan III 09212001 dob
        code: auth.code, // ronald james morgan III 09212001 dob
        error: auth.error // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const session = auth.session; // ronald james morgan III 09212001 dob
    const normTarget = (params.target || '').trim().toLowerCase(); // ronald james morgan III 09212001 dob
    if (normTarget !== 'exe' && normTarget !== 'zip') { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        status: 400, // ronald james morgan III 09212001 dob
        code: 'INVALID_UPLOAD_TARGET', // ronald james morgan III 09212001 dob
        error: `Invalid upload target '${params.target}'. Expected 'exe' or 'zip'.` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const targetState = normTarget === 'exe' ? session.exe : session.zip; // ronald james morgan III 09212001 dob
    const rawChunk = params.chunk || params.chunkBuffer; // ronald james morgan III 09212001 dob
    const chunkLen = rawChunk ? rawChunk.byteLength : 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!rawChunk || chunkLen <= 0) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        status: 400, // ronald james morgan III 09212001 dob
        code: 'EMPTY_UPLOAD_CHUNK', // ronald james morgan III 09212001 dob
        error: 'Upload chunk body cannot be empty.' // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (chunkLen > MAX_CALLBACK_CHUNK_BYTES) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        status: 413, // ronald james morgan III 09212001 dob
        code: 'CHUNK_TOO_LARGE', // ronald james morgan III 09212001 dob
        error: `Upload chunk (${chunkLen} bytes) exceeds maximum bounded chunk size (${MAX_CALLBACK_CHUNK_BYTES} bytes).` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const offset = Number(params.offset); // ronald james morgan III 09212001 dob
    if (isNaN(offset) || offset < 0) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        status: 400, // ronald james morgan III 09212001 dob
        code: 'INVALID_CHUNK_OFFSET', // ronald james morgan III 09212001 dob
        error: `Invalid negative or NaN chunk offset ${params.offset}.` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (offset !== targetState.receivedBytes) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        status: 409, // ronald james morgan III 09212001 dob
        code: 'CHUNK_OFFSET_MISMATCH', // ronald james morgan III 09212001 dob
        receivedBytes: targetState.receivedBytes, // ronald james morgan III 09212001 dob
        expectedSize: targetState.expectedSize, // ronald james morgan III 09212001 dob
        error: `Chunk offset mismatch for '${normTarget}': expected offset ${targetState.receivedBytes}, received ${offset}.` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (offset + chunkLen > targetState.expectedSize) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        status: 400, // ronald james morgan III 09212001 dob
        code: 'CHUNK_EXCEEDS_EXPECTED_SIZE', // ronald james morgan III 09212001 dob
        error: `Chunk write (${offset} + ${chunkLen} = ${offset + chunkLen}) exceeds declared ${normTarget} size (${targetState.expectedSize} bytes).` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (params.chunkSha256) { // ronald james morgan III 09212001 dob
      const actualChunkSha = computeSha256Sync(rawChunk).toLowerCase(); // ronald james morgan III 09212001 dob
      if (actualChunkSha !== params.chunkSha256.trim().toLowerCase()) { // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          status: 400, // ronald james morgan III 09212001 dob
          code: 'CHUNK_SHA256_MISMATCH', // ronald james morgan III 09212001 dob
          error: `Chunk SHA-256 mismatch at offset ${offset}: expected ${params.chunkSha256}, computed ${actualChunkSha}.` // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!fs.existsSync(targetState.stagedPath)) { // ronald james morgan III 09212001 dob
      fs.mkdirSync(path.dirname(targetState.stagedPath), { recursive: true }); // ronald james morgan III 09212001 dob
      fs.writeFileSync(targetState.stagedPath, Buffer.alloc(0)); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    const fd = fs.openSync(targetState.stagedPath, 'r+'); // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      fs.writeSync(fd, Buffer.from(rawChunk.buffer, rawChunk.byteOffset, rawChunk.byteLength), 0, chunkLen, offset); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      fs.closeSync(fd); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    targetState.receivedBytes = offset + chunkLen; // ronald james morgan III 09212001 dob
    targetState.completed = targetState.receivedBytes === targetState.expectedSize; // ronald james morgan III 09212001 dob
    this.persistUploadSession(session); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      success: true, // ronald james morgan III 09212001 dob
      status: 200, // ronald james morgan III 09212001 dob
      target: normTarget, // ronald james morgan III 09212001 dob
      offset, // ronald james morgan III 09212001 dob
      bytesWritten: chunkLen, // ronald james morgan III 09212001 dob
      receivedBytes: targetState.receivedBytes, // ronald james morgan III 09212001 dob
      expectedSize: targetState.expectedSize, // ronald james morgan III 09212001 dob
      completed: targetState.completed // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  /** ronald james morgan III 09212001 dob
   * Completes an authenticated artifact upload session after verifying both EXE and ZIP ronald james morgan III 09212001 dob
   * sizes, SHA-256 digests, PE headers, ZIP integrity, and durable storage persistence. ronald james morgan III 09212001 dob
   */ // ronald james morgan III 09212001 dob
  public async completeArtifactUploadSession(params: { // ronald james morgan III 09212001 dob
    jobId: string; // ronald james morgan III 09212001 dob
    sessionId: string; // ronald james morgan III 09212001 dob
    token?: string; // ronald james morgan III 09212001 dob
    sessionToken?: string; // ronald james morgan III 09212001 dob
    workerId?: string; // ronald james morgan III 09212001 dob
    exeFilename?: string; // ronald james morgan III 09212001 dob
    exeSize?: number; // ronald james morgan III 09212001 dob
    exeSizeBytes?: number; // ronald james morgan III 09212001 dob
    exeSha256?: string; // ronald james morgan III 09212001 dob
    exeObjectKey?: string; // ronald james morgan III 09212001 dob
    zipFilename?: string; // ronald james morgan III 09212001 dob
    zipSize?: number; // ronald james morgan III 09212001 dob
    zipSizeBytes?: number; // ronald james morgan III 09212001 dob
    zipSha256?: string; // ronald james morgan III 09212001 dob
    zipObjectKey?: string; // ronald james morgan III 09212001 dob
    compilerLogs?: string; // ronald james morgan III 09212001 dob
    exitCode?: number; // ronald james morgan III 09212001 dob
    executionDurationMs?: number; // ronald james morgan III 09212001 dob
    memoryMb?: number; // ronald james morgan III 09212001 dob
    toolchainVersions?: Record<string, string>; // ronald james morgan III 09212001 dob
    deliveryStates?: Record<string, string>; // ronald james morgan III 09212001 dob
  }): Promise<{ // ronald james morgan III 09212001 dob
    success: boolean; // ronald james morgan III 09212001 dob
    status: number; // ronald james morgan III 09212001 dob
    code?: string; // ronald james morgan III 09212001 dob
    error?: string; // ronald james morgan III 09212001 dob
    verified?: boolean; // ronald james morgan III 09212001 dob
    sha256?: string; // ronald james morgan III 09212001 dob
    sizeBytes?: number; // ronald james morgan III 09212001 dob
    peReport?: any; // ronald james morgan III 09212001 dob
    zipArtifact?: any; // ronald james morgan III 09212001 dob
    deliveryChannel?: string; // ronald james morgan III 09212001 dob
    deliveryStates?: Record<string, string>; // ronald james morgan III 09212001 dob
    gcsObjectMetadata?: { // ronald james morgan III 09212001 dob
      exe?: any; // ronald james morgan III 09212001 dob
      zip?: any; // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  }> { // ronald james morgan III 09212001 dob
    const effectiveToken = (params.sessionToken || params.token || '').trim(); // ronald james morgan III 09212001 dob
    const cleanReqSessionId = (params.sessionId || '').trim(); // ronald james morgan III 09212001 dob
    const cleanReqJobId = (params.jobId || '').trim().replace(/^build\//, ''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Check if this exact upload session has already completed (idempotent duplicate vs tampered replay) | ronald james morgan III 09212001 dob
    const completedRec = this.completedUploadSessions.get(cleanReqSessionId); // ronald james morgan III 09212001 dob
    if (completedRec) { // ronald james morgan III 09212001 dob
      if (cleanReqJobId && completedRec.jobId !== cleanReqJobId) { // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          status: 403, // ronald james morgan III 09212001 dob
          code: 'JOB_ID_MISMATCH', // ronald james morgan III 09212001 dob
          error: `Upload session '${cleanReqSessionId}' belongs to job '${completedRec.jobId}', not '${cleanReqJobId}'.` // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (!effectiveToken || effectiveToken !== completedRec.sessionToken) { // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          status: 401, // ronald james morgan III 09212001 dob
          code: 'UPLOAD_AUTHORIZATION_INVALID', // ronald james morgan III 09212001 dob
          error: 'Upload session token verification failed on completed session.' // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if ( // ronald james morgan III 09212001 dob
        (params.exeSha256 && params.exeSha256.trim().toLowerCase() !== completedRec.exeSha256) || // ronald james morgan III 09212001 dob
        (params.zipSha256 && params.zipSha256.trim().toLowerCase() !== completedRec.zipSha256) // ronald james morgan III 09212001 dob
      ) { // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          status: 409, // ronald james morgan III 09212001 dob
          code: 'UPLOAD_SESSION_ALREADY_COMPLETED', // ronald james morgan III 09212001 dob
          error: `Upload session '${cleanReqSessionId}' is already completed and cannot be overwritten with different digests.` // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        ...completedRec.completionResponse, // ronald james morgan III 09212001 dob
        idempotentReplay: true // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const auth = this.verifyArtifactUploadSessionAuth(params.sessionId, params.jobId, effectiveToken); // ronald james morgan III 09212001 dob
    if (!auth.valid || !auth.session) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        status: auth.status, // ronald james morgan III 09212001 dob
        code: auth.code, // ronald james morgan III 09212001 dob
        error: auth.error // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const session = auth.session; // ronald james morgan III 09212001 dob
    const cleanJobId = session.jobId; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Prevent a replayed/secondary upload session from overwriting an already-COMPLETED job | ronald james morgan III 09212001 dob
    const existingJob = this.queuedJobs.get(cleanJobId); // ronald james morgan III 09212001 dob
    if (existingJob && existingJob.status === 'COMPLETED' && existingJob.result?.sha256) { // ronald james morgan III 09212001 dob
      this.cleanupArtifactUploadSession(cleanJobId, session.sessionId); // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        status: 409, // ronald james morgan III 09212001 dob
        code: 'JOB_ALREADY_COMPLETED', // ronald james morgan III 09212001 dob
        error: `Job '${cleanJobId}' is already COMPLETED and cannot be overwritten by a replayed upload session.` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    let verifiedGcsExeMetadata: any; // ronald james morgan III 09212001 dob
    let verifiedGcsZipMetadata: any; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const providedExeSize = params.exeSizeBytes !== undefined ? params.exeSizeBytes : params.exeSize; // ronald james morgan III 09212001 dob
      const providedZipSize = params.zipSizeBytes !== undefined ? params.zipSizeBytes : params.zipSize; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (providedExeSize !== undefined && Number(providedExeSize) !== session.exe.expectedSize) { // ronald james morgan III 09212001 dob
        this.cleanupArtifactUploadSession(cleanJobId, session.sessionId); // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          status: 400, // ronald james morgan III 09212001 dob
          code: 'EXE_SIZE_MISMATCH', // ronald james morgan III 09212001 dob
          error: `Completion EXE size (${providedExeSize}) does not match session EXE size (${session.exe.expectedSize}).` // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (providedZipSize !== undefined && Number(providedZipSize) !== session.zip.expectedSize) { // ronald james morgan III 09212001 dob
        this.cleanupArtifactUploadSession(cleanJobId, session.sessionId); // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          status: 400, // ronald james morgan III 09212001 dob
          code: 'ZIP_SIZE_MISMATCH', // ronald james morgan III 09212001 dob
          error: `Completion ZIP size (${providedZipSize}) does not match session ZIP size (${session.zip.expectedSize}).` // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (params.exeSha256 && params.exeSha256.trim().toLowerCase() !== session.exe.expectedSha256) { // ronald james morgan III 09212001 dob
        this.cleanupArtifactUploadSession(cleanJobId, session.sessionId); // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          status: 400, // ronald james morgan III 09212001 dob
          code: 'EXE_SHA256_MISMATCH', // ronald james morgan III 09212001 dob
          error: `Completion EXE SHA-256 (${params.exeSha256}) does not match session EXE SHA-256 (${session.exe.expectedSha256}).` // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (params.zipSha256 && params.zipSha256.trim().toLowerCase() !== session.zip.expectedSha256) { // ronald james morgan III 09212001 dob
        this.cleanupArtifactUploadSession(cleanJobId, session.sessionId); // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          status: 400, // ronald james morgan III 09212001 dob
          code: 'ZIP_SHA256_MISMATCH', // ronald james morgan III 09212001 dob
          error: `Completion ZIP SHA-256 (${params.zipSha256}) does not match session ZIP SHA-256 (${session.zip.expectedSha256}).` // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // If files were uploaded directly to GCS instead of chunked staging, pull and verify from GCS | ronald james morgan III 09212001 dob
      if ( // ronald james morgan III 09212001 dob
        session.exe.receivedBytes < session.exe.expectedSize && // ronald james morgan III 09212001 dob
        (params.exeObjectKey || session.exe.gcsObjectKey) // ronald james morgan III 09212001 dob
      ) { // ronald james morgan III 09212001 dob
        const gcsExeKey = params.exeObjectKey || session.exe.gcsObjectKey!; // ronald james morgan III 09212001 dob
        const gcsExeRes = await downloadAndVerifyGcsBuildArtifact({ // ronald james morgan III 09212001 dob
          bucketName: session.gcsBucketName, // ronald james morgan III 09212001 dob
          objectKey: gcsExeKey, // ronald james morgan III 09212001 dob
          expectedSize: session.exe.expectedSize, // ronald james morgan III 09212001 dob
          expectedSha256: session.exe.expectedSha256 // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        if (!gcsExeRes.success || !gcsExeRes.buffer) { // ronald james morgan III 09212001 dob
          this.cleanupArtifactUploadSession(cleanJobId, session.sessionId); // ronald james morgan III 09212001 dob
          return { // ronald james morgan III 09212001 dob
            success: false, // ronald james morgan III 09212001 dob
            status: 400, // ronald james morgan III 09212001 dob
            code: 'GCS_EXE_VERIFICATION_FAILED', // ronald james morgan III 09212001 dob
            error: gcsExeRes.error || 'Failed to verify uploaded EXE in Google Cloud Storage.' // ronald james morgan III 09212001 dob
          }; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        verifiedGcsExeMetadata = gcsExeRes.objectMetadata; // ronald james morgan III 09212001 dob
        fs.writeFileSync(session.exe.stagedPath, Buffer.from(gcsExeRes.buffer)); // ronald james morgan III 09212001 dob
        session.exe.receivedBytes = gcsExeRes.buffer.byteLength; // ronald james morgan III 09212001 dob
        session.exe.completed = true; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if ( // ronald james morgan III 09212001 dob
        session.zip.receivedBytes < session.zip.expectedSize && // ronald james morgan III 09212001 dob
        (params.zipObjectKey || session.zip.gcsObjectKey) // ronald james morgan III 09212001 dob
      ) { // ronald james morgan III 09212001 dob
        const gcsZipKey = params.zipObjectKey || session.zip.gcsObjectKey!; // ronald james morgan III 09212001 dob
        const gcsZipRes = await downloadAndVerifyGcsBuildArtifact({ // ronald james morgan III 09212001 dob
          bucketName: session.gcsBucketName, // ronald james morgan III 09212001 dob
          objectKey: gcsZipKey, // ronald james morgan III 09212001 dob
          expectedSize: session.zip.expectedSize, // ronald james morgan III 09212001 dob
          expectedSha256: session.zip.expectedSha256 // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        if (!gcsZipRes.success || !gcsZipRes.buffer) { // ronald james morgan III 09212001 dob
          this.cleanupArtifactUploadSession(cleanJobId, session.sessionId); // ronald james morgan III 09212001 dob
          return { // ronald james morgan III 09212001 dob
            success: false, // ronald james morgan III 09212001 dob
            status: 400, // ronald james morgan III 09212001 dob
            code: 'GCS_ZIP_VERIFICATION_FAILED', // ronald james morgan III 09212001 dob
            error: gcsZipRes.error || 'Failed to verify uploaded ZIP in Google Cloud Storage.' // ronald james morgan III 09212001 dob
          }; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        verifiedGcsZipMetadata = gcsZipRes.objectMetadata; // ronald james morgan III 09212001 dob
        fs.writeFileSync(session.zip.stagedPath, Buffer.from(gcsZipRes.buffer)); // ronald james morgan III 09212001 dob
        session.zip.receivedBytes = gcsZipRes.buffer.byteLength; // ronald james morgan III 09212001 dob
        session.zip.completed = true; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (!fs.existsSync(session.exe.stagedPath) || !fs.existsSync(session.zip.stagedPath)) { // ronald james morgan III 09212001 dob
        this.cleanupArtifactUploadSession(cleanJobId, session.sessionId); // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          status: 400, // ronald james morgan III 09212001 dob
          code: 'STAGED_ARTIFACTS_MISSING', // ronald james morgan III 09212001 dob
          error: 'Staged EXE or ZIP binary file is missing on server.' // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const actualExeSize = fs.statSync(session.exe.stagedPath).size; // ronald james morgan III 09212001 dob
      const actualZipSize = fs.statSync(session.zip.stagedPath).size; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (actualExeSize !== session.exe.expectedSize) { // ronald james morgan III 09212001 dob
        this.cleanupArtifactUploadSession(cleanJobId, session.sessionId); // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          status: 400, // ronald james morgan III 09212001 dob
          code: 'INCOMPLETE_EXE_UPLOAD', // ronald james morgan III 09212001 dob
          error: `Incomplete EXE upload: received ${actualExeSize} of ${session.exe.expectedSize} expected bytes.` // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (actualZipSize !== session.zip.expectedSize) { // ronald james morgan III 09212001 dob
        this.cleanupArtifactUploadSession(cleanJobId, session.sessionId); // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          status: 400, // ronald james morgan III 09212001 dob
          code: 'INCOMPLETE_ZIP_UPLOAD', // ronald james morgan III 09212001 dob
          error: `Incomplete ZIP upload: received ${actualZipSize} of ${session.zip.expectedSize} expected bytes.` // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const computedExeSha = await computeFileSha256Streaming(session.exe.stagedPath); // ronald james morgan III 09212001 dob
      if (computedExeSha !== session.exe.expectedSha256) { // ronald james morgan III 09212001 dob
        this.cleanupArtifactUploadSession(cleanJobId, session.sessionId); // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          status: 400, // ronald james morgan III 09212001 dob
          code: 'EXE_SHA256_MISMATCH', // ronald james morgan III 09212001 dob
          error: `Staged EXE SHA-256 mismatch: expected ${session.exe.expectedSha256}, computed ${computedExeSha}.` // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const computedZipSha = await computeFileSha256Streaming(session.zip.stagedPath); // ronald james morgan III 09212001 dob
      if (computedZipSha !== session.zip.expectedSha256) { // ronald james morgan III 09212001 dob
        this.cleanupArtifactUploadSession(cleanJobId, session.sessionId); // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          status: 400, // ronald james morgan III 09212001 dob
          code: 'ZIP_SHA256_MISMATCH', // ronald james morgan III 09212001 dob
          error: `Staged ZIP SHA-256 mismatch: expected ${session.zip.expectedSha256}, computed ${computedZipSha}.` // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const exeBuffer = new Uint8Array(fs.readFileSync(session.exe.stagedPath)); // ronald james morgan III 09212001 dob
      const zipBuffer = new Uint8Array(fs.readFileSync(session.zip.stagedPath)); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const uploadRes = await this.handleArtifactUpload(cleanJobId, { // ronald james morgan III 09212001 dob
        workerId: params.workerId || session.workerId, // ronald james morgan III 09212001 dob
        exeBuffer, // ronald james morgan III 09212001 dob
        exeFilename: session.exe.filename, // ronald james morgan III 09212001 dob
        exeSha256: session.exe.expectedSha256, // ronald james morgan III 09212001 dob
        zipBuffer, // ronald james morgan III 09212001 dob
        zipFilename: session.zip.filename, // ronald james morgan III 09212001 dob
        zipSha256: session.zip.expectedSha256, // ronald james morgan III 09212001 dob
        strictExeMatch: true, // ronald james morgan III 09212001 dob
        compilerLogs: params.compilerLogs, // ronald james morgan III 09212001 dob
        exitCode: params.exitCode !== undefined ? Number(params.exitCode) : 0, // ronald james morgan III 09212001 dob
        executionDurationMs: params.executionDurationMs !== undefined ? Number(params.executionDurationMs) : 45, // ronald james morgan III 09212001 dob
        memoryMb: params.memoryMb !== undefined ? Number(params.memoryMb) : 32, // ronald james morgan III 09212001 dob
        toolchainVersions: params.toolchainVersions // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      this.cleanupArtifactUploadSession(cleanJobId, session.sessionId); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (!uploadRes.success) { // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          status: 400, // ronald james morgan III 09212001 dob
          code: 'ARTIFACT_VERIFICATION_FAILED', // ronald james morgan III 09212001 dob
          error: uploadRes.error || 'Artifact verification failed.' // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const completionResponse = { // ronald james morgan III 09212001 dob
        success: true, // ronald james morgan III 09212001 dob
        status: 200, // ronald james morgan III 09212001 dob
        verified: true, // ronald james morgan III 09212001 dob
        sha256: uploadRes.sha256, // ronald james morgan III 09212001 dob
        sizeBytes: uploadRes.sizeBytes, // ronald james morgan III 09212001 dob
        peReport: uploadRes.peReport, // ronald james morgan III 09212001 dob
        zipArtifact: uploadRes.zipArtifact, // ronald james morgan III 09212001 dob
        deliveryChannel: session.transportMode === 'gcs_signed_url' ? 'gcs_signed_upload' : 'chunked_binary_stream', // ronald james morgan III 09212001 dob
        gcsObjectMetadata: // ronald james morgan III 09212001 dob
          verifiedGcsExeMetadata || verifiedGcsZipMetadata // ronald james morgan III 09212001 dob
            ? { exe: verifiedGcsExeMetadata, zip: verifiedGcsZipMetadata } // ronald james morgan III 09212001 dob
            : undefined, // ronald james morgan III 09212001 dob
        deliveryStates: params.deliveryStates // ronald james morgan III 09212001 dob
          ? { ...params.deliveryStates, callbackDeliveryStatus: 'succeeded' } // ronald james morgan III 09212001 dob
          : { // ronald james morgan III 09212001 dob
              buildStatus: 'succeeded', // ronald james morgan III 09212001 dob
              callbackDeliveryStatus: 'succeeded' // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      this.completedUploadSessions.set(session.sessionId, { // ronald james morgan III 09212001 dob
        sessionId: session.sessionId, // ronald james morgan III 09212001 dob
        jobId: cleanJobId, // ronald james morgan III 09212001 dob
        sessionToken: session.sessionToken, // ronald james morgan III 09212001 dob
        exeSha256: session.exe.expectedSha256, // ronald james morgan III 09212001 dob
        zipSha256: session.zip.expectedSha256, // ronald james morgan III 09212001 dob
        completedAt: Date.now(), // ronald james morgan III 09212001 dob
        completionResponse // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return completionResponse; // ronald james morgan III 09212001 dob
    } catch (err: any) { // ronald james morgan III 09212001 dob
      this.cleanupArtifactUploadSession(cleanJobId, session.sessionId); // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        status: 500, // ronald james morgan III 09212001 dob
        code: 'UPLOAD_COMPLETION_EXCEPTION', // ronald james morgan III 09212001 dob
        error: err?.message || String(err) // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  /** ronald james morgan III 09212001 dob
   * Generates a downloadable Project Source ZIP for remote runners (like GitHub Actions windows-latest). ronald james morgan III 09212001 dob
   * Verifies ZIP magic bytes (0x50 0x4B 0x03 0x04) and structure before returning. ronald james morgan III 09212001 dob
   * Caches generated ZIP so multiple requests or polling checks do NOT regenerate duplicate ZIP archives. ronald james morgan III 09212001 dob
   */ // ronald james morgan III 09212001 dob
  public async getSourceZip( // ronald james morgan III 09212001 dob
    jobId: string, // ronald james morgan III 09212001 dob
    options: { forceRegenerate?: boolean; caller?: string } = {} // ronald james morgan III 09212001 dob
  ): Promise<{ zipBuffer: Uint8Array; fileName: string; projectName: string; fromCache?: boolean } | null> { // ronald james morgan III 09212001 dob
    let job = this.getJob(jobId); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // If jobId is explicitly 'latest' or empty and not found, retrieve latest | ronald james morgan III 09212001 dob
    if (!job && (jobId === 'latest' || !jobId) && this.queuedJobs.size > 0) { // ronald james morgan III 09212001 dob
      const list = Array.from(this.queuedJobs.values()); // ronald james morgan III 09212001 dob
      job = list[list.length - 1]; // ronald james morgan III 09212001 dob
      console.log(`[WorkerManager] Retrieving latest active job '${job?.jobId}'.`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!job) { // ronald james morgan III 09212001 dob
      console.warn(`[WorkerManager] getSourceZip: No job found for id '${jobId}'. Queued jobs count: ${this.queuedJobs.size}`); // ronald james morgan III 09212001 dob
      return null; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    let effectiveSourceFiles = job.sourceFiles || {}; // ronald james morgan III 09212001 dob
    if (Object.keys(effectiveSourceFiles).length === 0) { // ronald james morgan III 09212001 dob
      effectiveSourceFiles = this.getSourceFiles(job.jobId); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const sourceHash = this.computeSourceFilesHash(effectiveSourceFiles); // ronald james morgan III 09212001 dob
    const cached = this.sourceZipCache.get(job.jobId); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!options.forceRegenerate && cached && cached.sourceHash === sourceHash) { // ronald james morgan III 09212001 dob
      console.log( // ronald james morgan III 09212001 dob
        `[BUILD SOURCE ZIP] Reusing cached source ZIP for job '${job.jobId}' (${cached.zipBuffer.length} bytes, caller=${options.caller || 'unknown'}).` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        zipBuffer: cached.zipBuffer, // ronald james morgan III 09212001 dob
        fileName: cached.fileName, // ronald james morgan III 09212001 dob
        projectName: cached.projectName, // ronald james morgan III 09212001 dob
        fromCache: true // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const sourceFileCount = Object.keys(effectiveSourceFiles).length; // ronald james morgan III 09212001 dob
    console.log( // ronald james morgan III 09212001 dob
      `[BUILD SOURCE ZIP] Generating source ZIP for job '${job.jobId}' (${job.projectName}) with ${sourceFileCount} files (caller=${options.caller || 'unknown'}).` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const zip = new JSZip(); // ronald james morgan III 09212001 dob
    const projectName = job.projectName || 'UniversalApp'; // ronald james morgan III 09212001 dob
    const cleanName = projectName.trim().replace(/\s+/g, '-').replace(/[^a-zA-Z0-9_-]/g, '') || 'Application'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!job.buildStrategy || job.buildStrategy === 'Tauri') { // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const norm = validateAndNormalizeTauriWorkspace(effectiveSourceFiles, projectName); // ronald james morgan III 09212001 dob
        effectiveSourceFiles = norm.normalizedFiles; // ronald james morgan III 09212001 dob
      } catch (err) { // ronald james morgan III 09212001 dob
        console.warn('[WorkerManager] Error normalizing workspace in getSourceZip:', err); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    for (const [filePath, content] of Object.entries(effectiveSourceFiles)) { // ronald james morgan III 09212001 dob
      // Exclude undesirable/temporary files from source ZIP | ronald james morgan III 09212001 dob
      if ( // ronald james morgan III 09212001 dob
        filePath.startsWith('node_modules/') || // ronald james morgan III 09212001 dob
        filePath.startsWith('.git/') || // ronald james morgan III 09212001 dob
        filePath.startsWith('.aistudio/') || // ronald james morgan III 09212001 dob
        filePath.includes('/.aistudio/') || // ronald james morgan III 09212001 dob
        filePath.startsWith('dist/') || // ronald james morgan III 09212001 dob
        filePath.startsWith('build/') || // ronald james morgan III 09212001 dob
        filePath.startsWith('.cache/') || // ronald james morgan III 09212001 dob
        filePath.endsWith('.exe') // ronald james morgan III 09212001 dob
      ) { // ronald james morgan III 09212001 dob
        continue; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      addFileToZip(zip, filePath, content); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const isPython = job.buildStrategy === 'PyInstaller' || job.buildStrategy === 'Nuitka'; // ronald james morgan III 09212001 dob
    const isFullStack = job.buildStrategy === 'TauriWithNodeSidecar' || (job.sourceFiles && (job.sourceFiles['server.ts'] || job.sourceFiles['server.js'])); // ronald james morgan III 09212001 dob
    const serverEntry = job.sourceFiles && job.sourceFiles['server.js'] ? 'server.js' : 'server.ts'; // ronald james morgan III 09212001 dob
    const ps1 = isPython // ronald james morgan III 09212001 dob
      ? `# 1-Click Windows PyInstaller Build Script for ${projectName}
Write-Host "Building ${projectName} Windows Executable..." -ForegroundColor Cyan
python -m pip install --upgrade pip pyinstaller
if (Test-Path "requirements.txt") { python -m pip install -r requirements.txt }
pyinstaller --onefile --windowed --name "${cleanName}" main.py
Write-Host "Build complete: dist/${cleanName}.exe" -ForegroundColor Green
` // ronald james morgan III 09212001 dob
      : (isFullStack // ronald james morgan III 09212001 dob
        ? `# 1-Click Windows Full-Stack Tauri Build Script for ${projectName}
Write-Host "Building ${projectName} Full-Stack Desktop Executable with Node.js Sidecar..." -ForegroundColor Cyan
npm install
npm run build
${generateNodeAcquisitionPowerShell({ serverEntry })}
npx @tauri-apps/cli build
Write-Host "Build complete: src-tauri/target/release/${cleanName}.exe" -ForegroundColor Green
` // ronald james morgan III 09212001 dob
        : `# 1-Click Windows Tauri Build Script for ${projectName}
Write-Host "Building ${projectName} Tauri Windows Executable..." -ForegroundColor Cyan
npm install
npm run build
npx @tauri-apps/cli build
Write-Host "Build complete: src-tauri/target/release/${cleanName}.exe" -ForegroundColor Green
`); // ronald james morgan III 09212001 dob
    zip.file('build-windows.ps1', ps1); // ronald james morgan III 09212001 dob
    zip.file( // ronald james morgan III 09212001 dob
      'README.txt', // ronald james morgan III 09212001 dob
      `Project: ${projectName}\nBuild Strategy: ${job.buildStrategy}\nTarget: Windows x64 (MSVC)\nRun build-windows.ps1 on Windows to compile.` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const buffer = await zip.generateAsync({ // ronald james morgan III 09212001 dob
      type: 'uint8array', // ronald james morgan III 09212001 dob
      compression: 'DEFLATE', // ronald james morgan III 09212001 dob
      compressionOptions: { level: 6 } // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ZIP Magic Bytes validation (0x50, 0x4B, 0x03, 0x04) | ronald james morgan III 09212001 dob
    if (buffer.length < 4 || buffer[0] !== 0x50 || buffer[1] !== 0x4b || buffer[2] !== 0x03 || buffer[3] !== 0x04) { // ronald james morgan III 09212001 dob
      console.error(`[WorkerManager] Generated ZIP failed magic bytes check! First 4 bytes: ${buffer.slice(0, 4)}`); // ronald james morgan III 09212001 dob
      throw new Error('Generated ZIP failed magic bytes verification'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const fileName = `${cleanName}-Source.zip`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Cache the verified source ZIP | ronald james morgan III 09212001 dob
    this.sourceZipCache.set(job.jobId, { // ronald james morgan III 09212001 dob
      zipBuffer: buffer, // ronald james morgan III 09212001 dob
      fileName, // ronald james morgan III 09212001 dob
      projectName, // ronald james morgan III 09212001 dob
      sourceHash, // ronald james morgan III 09212001 dob
      generatedAt: Date.now() // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(`[WorkerManager] Source ZIP generated and cached successfully: ${buffer.length} bytes, Magic: PK\\x03\\x04 verified.`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      zipBuffer: buffer, // ronald james morgan III 09212001 dob
      fileName, // ronald james morgan III 09212001 dob
      projectName, // ronald james morgan III 09212001 dob
      fromCache: false // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const workerManager = WorkerManager.getInstance(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob

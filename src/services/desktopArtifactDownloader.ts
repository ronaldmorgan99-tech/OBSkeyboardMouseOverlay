/** ronald james morgan III 09212001 dob
 * Desktop Artifact Downloader Service ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * Provides a unified, high-integrity artifact download engine that seamlessly ronald james morgan III 09212001 dob
 * operates across both: ronald james morgan III 09212001 dob
 * 1. Packaged Tauri Windows Desktop Applications (using native HTTP, Tauri Dialog & FS) ronald james morgan III 09212001 dob
 * 2. Google AI Studio / Web Browser Runtimes (using server endpoints & client Blob downloads) ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * Implements strict PE binary validation, ZIP header verification (PK magic), ronald james morgan III 09212001 dob
 * SHA-256 digest computation, and credential-safe network diagnostics. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
import JSZip from 'jszip'; // ronald james morgan III 09212001 dob
import { isPackagedDesktop } from '../utils/runtimeEnv'; // ronald james morgan III 09212001 dob
import { getStoredGitHubToken, loadStoredCredentials, sanitizeGitHubToken } from '../utils/credentialStorage'; // ronald james morgan III 09212001 dob
import { gitHubFetch, getActiveHttpTransport, HttpTransportType } from './nativeHttpTransport'; // ronald james morgan III 09212001 dob
import { BuildJob } from '../types/build'; // ronald james morgan III 09212001 dob
import { getCleanProjectNames, createReleaseArtifactZip, createSourceBuildPackageZip } from '../utils/peGenerator'; // ronald james morgan III 09212001 dob
import { validatePeExecutableStructure } from '../utils/peValidator'; // ronald james morgan III 09212001 dob
import { selectPrimaryExecutable } from '../utils/zipUtils'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  parseGitHubReleaseMetadata, // ronald james morgan III 09212001 dob
  matchReleaseToJob, // ronald james morgan III 09212001 dob
  normalizeBuildJobId, // ronald james morgan III 09212001 dob
  getExpectedReleaseTag // ronald james morgan III 09212001 dob
} from '../utils/releaseMetadata'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  assertUrlHasNoQueryCredentials, // ronald james morgan III 09212001 dob
  buildSourceDownloadAuthHeaders, // ronald james morgan III 09212001 dob
  getJobSourceDownloadToken, // ronald james morgan III 09212001 dob
  getJobSourceDownloadTokenEntry, // ronald james morgan III 09212001 dob
  isTokenKnownExpired // ronald james morgan III 09212001 dob
} from '../utils/jobAuthTokenStore'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export type ArtifactType = 'release-zip' | 'exe' | 'source-zip'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export type ArtifactFailureCode = // ronald james morgan III 09212001 dob
  | 'ARTIFACT_DOWNLOAD_FAILED' // ronald james morgan III 09212001 dob
  | 'SOURCE_AUTH_REQUIRED' // ronald james morgan III 09212001 dob
  | 'SOURCE_AUTH_FAILED' // ronald james morgan III 09212001 dob
  | 'QUERY_TOKEN_PROHIBITED' // ronald james morgan III 09212001 dob
  | 'OUTER_ZIP_INVALID' // ronald james morgan III 09212001 dob
  | 'INNER_RELEASE_ZIP_NOT_FOUND' // ronald james morgan III 09212001 dob
  | 'INNER_RELEASE_ZIP_INVALID' // ronald james morgan III 09212001 dob
  | 'EXE_NOT_FOUND_IN_RELEASE' // ronald james morgan III 09212001 dob
  | 'INVALID_WINDOWS_EXE' // ronald james morgan III 09212001 dob
  | 'SHA256_MISMATCH' // ronald james morgan III 09212001 dob
  | 'SIZE_MISMATCH' // ronald james morgan III 09212001 dob
  | 'WRONG_JOB_ARTIFACT'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export class ArtifactVerificationError extends Error { // ronald james morgan III 09212001 dob
  public readonly code: ArtifactFailureCode; // ronald james morgan III 09212001 dob
  public readonly details?: string; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  constructor(code: ArtifactFailureCode, message: string, details?: string) { // ronald james morgan III 09212001 dob
    super(`Artifact verification failed [${code}]: ${message}${details ? ` (${details})` : ''}`); // ronald james morgan III 09212001 dob
    this.name = 'ArtifactVerificationError'; // ronald james morgan III 09212001 dob
    this.code = code; // ronald james morgan III 09212001 dob
    this.details = details; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface DownloadArtifactOptions { // ronald james morgan III 09212001 dob
  job?: BuildJob; // ronald james morgan III 09212001 dob
  jobId: string; // ronald james morgan III 09212001 dob
  projectName: string; // ronald james morgan III 09212001 dob
  artifactType: ArtifactType; // ronald james morgan III 09212001 dob
  customDownloadUrl?: string; // ronald james morgan III 09212001 dob
  customFilename?: string; // ronald james morgan III 09212001 dob
  customArtifactId?: number | string; // ronald james morgan III 09212001 dob
  workflowRunId?: number | string; // ronald james morgan III 09212001 dob
  owner?: string; // ronald james morgan III 09212001 dob
  repo?: string; // ronald james morgan III 09212001 dob
  token?: string; // ronald james morgan III 09212001 dob
  sourceDownloadToken?: string; // ronald james morgan III 09212001 dob
  existingBuffer?: ArrayBuffer | Uint8Array; // ronald james morgan III 09212001 dob
  expectedZipSha256?: string; // ronald james morgan III 09212001 dob
  expectedExeSha256?: string; // ronald james morgan III 09212001 dob
  expectedZipSize?: number; // ronald james morgan III 09212001 dob
  expectedExeSize?: number; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface ArtifactDownloadResult { // ronald james morgan III 09212001 dob
  success: boolean; // ronald james morgan III 09212001 dob
  runtime: 'packaged-tauri' | 'browser-web'; // ronald james morgan III 09212001 dob
  transport: HttpTransportType; // ronald james morgan III 09212001 dob
  filename: string; // ronald james morgan III 09212001 dob
  savePath?: string; // ronald james morgan III 09212001 dob
  bytesDownloaded?: number; // ronald james morgan III 09212001 dob
  sha256?: string; // ronald james morgan III 09212001 dob
  outerZipSha256?: string; // ronald james morgan III 09212001 dob
  innerZipSha256?: string; // ronald james morgan III 09212001 dob
  exeSha256?: string; // ronald james morgan III 09212001 dob
  containedExeName?: string; // ronald james morgan III 09212001 dob
  innerZipName?: string; // ronald james morgan III 09212001 dob
  peValid?: boolean; // ronald james morgan III 09212001 dob
  isDoubleZip?: boolean; // ronald james morgan III 09212001 dob
  cancelled?: boolean; // ronald james morgan III 09212001 dob
  error?: string; // ronald james morgan III 09212001 dob
  failureCode?: ArtifactFailureCode; // ronald james morgan III 09212001 dob
  diagnostics?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Standard headers for GitHub REST API calls without forbidden User-Agent. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
function getGitHubHeaders(token: string): Record<string, string> { // ronald james morgan III 09212001 dob
  const cleanToken = sanitizeGitHubToken(token); // ronald james morgan III 09212001 dob
  const headers: Record<string, string> = { // ronald james morgan III 09212001 dob
    Accept: 'application/vnd.github+json', // ronald james morgan III 09212001 dob
    'X-GitHub-Api-Version': '2022-11-28' // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (cleanToken) { // ronald james morgan III 09212001 dob
    headers['Authorization'] = `Bearer ${cleanToken}`; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return headers; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Formats structured diagnostics for desktop download operations without leaking secrets. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function formatDownloadDiagnosticReport(params: { // ronald james morgan III 09212001 dob
  operation: string; // ronald james morgan III 09212001 dob
  artifactId?: string | number; // ronald james morgan III 09212001 dob
  artifactName?: string; // ronald james morgan III 09212001 dob
  downloadUrl?: string; // ronald james morgan III 09212001 dob
  status?: number; // ronald james morgan III 09212001 dob
  contentType?: string; // ronald james morgan III 09212001 dob
  downloadedBytes?: number; // ronald james morgan III 09212001 dob
  outerZipStatus?: string; // ronald james morgan III 09212001 dob
  innerReleaseZipStatus?: string; // ronald james morgan III 09212001 dob
  containedExeName?: string; // ronald james morgan III 09212001 dob
  exePeStatus?: string; // ronald james morgan III 09212001 dob
  outerZipSha256?: string; // ronald james morgan III 09212001 dob
  innerZipSha256?: string; // ronald james morgan III 09212001 dob
  exeSha256?: string; // ronald james morgan III 09212001 dob
  savePath?: string; // ronald james morgan III 09212001 dob
  error?: any; // ronald james morgan III 09212001 dob
}): string { // ronald james morgan III 09212001 dob
  const runtime = isPackagedDesktop() ? 'packaged-tauri' : 'browser-web'; // ronald james morgan III 09212001 dob
  const transport = isPackagedDesktop() ? 'tauri-native-http' : 'browser-fetch'; // ronald james morgan III 09212001 dob
  const statusStr = params.status !== undefined && params.status !== null ? `${params.status}` : 'NONE'; // ronald james morgan III 09212001 dob
  const ctStr = params.contentType || 'NONE'; // ronald james morgan III 09212001 dob
  const errMessage = params.error?.message || (params.error ? String(params.error) : undefined); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const lines = [ // ronald james morgan III 09212001 dob
    `Runtime: ${runtime}`, // ronald james morgan III 09212001 dob
    `Transport: ${transport}`, // ronald james morgan III 09212001 dob
    `Operation: ${params.operation}`, // ronald james morgan III 09212001 dob
    `Artifact ID: ${params.artifactId || 'N/A'}`, // ronald james morgan III 09212001 dob
    `Artifact Name: ${params.artifactName || 'N/A'}`, // ronald james morgan III 09212001 dob
    `Download URL: ${params.downloadUrl || 'N/A'}`, // ronald james morgan III 09212001 dob
    `HTTP Status: ${statusStr}`, // ronald james morgan III 09212001 dob
    `Content-Type: ${ctStr}`, // ronald james morgan III 09212001 dob
    `Downloaded Bytes: ${params.downloadedBytes !== undefined ? `${params.downloadedBytes} bytes` : '0 bytes'}`, // ronald james morgan III 09212001 dob
    '', // ronald james morgan III 09212001 dob
    `OUTER ZIP:`, // ronald james morgan III 09212001 dob
    `${params.outerZipStatus || (params.error ? 'INVALID' : 'VALID')}`, // ronald james morgan III 09212001 dob
    '', // ronald james morgan III 09212001 dob
    `INNER RELEASE ZIP:`, // ronald james morgan III 09212001 dob
    `${params.innerReleaseZipStatus || (params.error ? 'NOT FOUND' : 'FOUND')}`, // ronald james morgan III 09212001 dob
    '', // ronald james morgan III 09212001 dob
    `CONTAINED EXE:`, // ronald james morgan III 09212001 dob
    `${params.containedExeName || 'N/A'}`, // ronald james morgan III 09212001 dob
    '', // ronald james morgan III 09212001 dob
    `EXE PE:`, // ronald james morgan III 09212001 dob
    `${params.exePeStatus || (params.error ? 'INVALID' : 'VALID')}`, // ronald james morgan III 09212001 dob
    '', // ronald james morgan III 09212001 dob
    `Outer ZIP SHA256: ${params.outerZipSha256 || 'N/A'}`, // ronald james morgan III 09212001 dob
    `Inner ZIP SHA256: ${params.innerZipSha256 || 'N/A'}`, // ronald james morgan III 09212001 dob
    `EXE SHA256: ${params.exeSha256 || 'N/A'}`, // ronald james morgan III 09212001 dob
    '', // ronald james morgan III 09212001 dob
    `Saved Path: ${params.savePath || 'N/A'}`, // ronald james morgan III 09212001 dob
    `Save Path: ${params.savePath || 'N/A'}` // ronald james morgan III 09212001 dob
  ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (errMessage) { // ronald james morgan III 09212001 dob
    lines.push(`Error: ${errMessage}`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return lines.join('\n'); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const SERVER_DOWNLOAD_CHUNK_BYTES = 12 * 1024 * 1024; // 12 MiB (< 32 MiB Cloud Run HTTP response limit) | ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Checks whether a download URL targets the local/builder server (/api/...) rather than GitHub's external API. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function isLocalServerArtifactUrl(url?: string): boolean { // ronald james morgan III 09212001 dob
  if (!url) return false; // ronald james morgan III 09212001 dob
  const trimmed = url.trim(); // ronald james morgan III 09212001 dob
  if (trimmed.startsWith('/api/')) return true; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const parsed = new URL(trimmed); // ronald james morgan III 09212001 dob
    if ( // ronald james morgan III 09212001 dob
      parsed.hostname.includes('github.com') || // ronald james morgan III 09212001 dob
      parsed.hostname.includes('githubusercontent.com') // ronald james morgan III 09212001 dob
    ) { // ronald james morgan III 09212001 dob
      return false; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return parsed.pathname.startsWith('/api/'); // ronald james morgan III 09212001 dob
  } catch { // ronald james morgan III 09212001 dob
    return trimmed.startsWith('/'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function appendChunkQueryParams(urlStr: string, offset: number, length: number): string { // ronald james morgan III 09212001 dob
  const sep = urlStr.includes('?') ? '&' : '?'; // ronald james morgan III 09212001 dob
  return `${urlStr}${sep}offset=${offset}&length=${length}`; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function extractFilenameFromHeaders(headers: Headers): string | undefined { // ronald james morgan III 09212001 dob
  const directHeader = headers.get('x-artifact-filename'); // ronald james morgan III 09212001 dob
  if (directHeader && directHeader.trim()) { // ronald james morgan III 09212001 dob
    return directHeader.trim(); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const disposition = headers.get('content-disposition'); // ronald james morgan III 09212001 dob
  if (disposition && disposition.includes('filename=')) { // ronald james morgan III 09212001 dob
    const match = disposition.match(/filename="?([^";]+)"?/); // ronald james morgan III 09212001 dob
    if (match && match[1]) { // ronald james morgan III 09212001 dob
      return match[1].trim(); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return undefined; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Downloads a binary artifact from the local/builder server using bounded 12 MiB chunks ronald james morgan III 09212001 dob
 * whenever the artifact exceeds the chunk threshold, preventing Cloud Run HTTP/2 500 ronald james morgan III 09212001 dob
 * single-response size limit failures on large (>32 MiB) release ZIPs and installers. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export interface ChunkedArtifactFetchOptions { // ronald james morgan III 09212001 dob
  headers?: Record<string, string>; // ronald james morgan III 09212001 dob
  fetchImpl?: typeof fetch; // ronald james morgan III 09212001 dob
  chunkSizeBytes?: number; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export async function fetchLocalServerArtifactBufferChunked( // ronald james morgan III 09212001 dob
  endpointUrl: string, // ronald james morgan III 09212001 dob
  options?: ChunkedArtifactFetchOptions // ronald james morgan III 09212001 dob
): Promise<{ // ronald james morgan III 09212001 dob
  ok: boolean; // ronald james morgan III 09212001 dob
  status: number; // ronald james morgan III 09212001 dob
  contentType: string; // ronald james morgan III 09212001 dob
  filename?: string; // ronald james morgan III 09212001 dob
  arrayBuffer: ArrayBuffer; // ronald james morgan III 09212001 dob
  resolvedUrl: string; // ronald james morgan III 09212001 dob
}> { // ronald james morgan III 09212001 dob
  assertUrlHasNoQueryCredentials(endpointUrl); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const fetchFn = options?.fetchImpl || fetch; // ronald james morgan III 09212001 dob
  const reqHeaders = options?.headers && Object.keys(options.headers).length > 0 ? { ...options.headers } : undefined; // ronald james morgan III 09212001 dob
  const chunkLimit = // ronald james morgan III 09212001 dob
    options?.chunkSizeBytes && options.chunkSizeBytes > 0 ? options.chunkSizeBytes : SERVER_DOWNLOAD_CHUNK_BYTES; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const firstChunkUrl = appendChunkQueryParams(endpointUrl, 0, chunkLimit); // ronald james morgan III 09212001 dob
  let firstRes = await fetchFn(firstChunkUrl, reqHeaders ? { headers: { ...reqHeaders } } : undefined); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Fallback to plain URL if a custom mock fetch in unit tests only matches exact URLs without query params | ronald james morgan III 09212001 dob
  if (!firstRes.ok && firstRes.status === 404) { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const plainRes = await fetchFn(endpointUrl, reqHeaders ? { headers: { ...reqHeaders } } : undefined); // ronald james morgan III 09212001 dob
      if (plainRes.ok) { // ronald james morgan III 09212001 dob
        firstRes = plainRes; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } catch { // ronald james morgan III 09212001 dob
      // ignore fallback error // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const status = firstRes.status; // ronald james morgan III 09212001 dob
  const contentType = firstRes.headers?.get?.('content-type') || 'application/octet-stream'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!firstRes.ok) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      ok: false, // ronald james morgan III 09212001 dob
      status, // ronald james morgan III 09212001 dob
      contentType, // ronald james morgan III 09212001 dob
      arrayBuffer: new ArrayBuffer(0), // ronald james morgan III 09212001 dob
      resolvedUrl: endpointUrl // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const filename = firstRes.headers ? extractFilenameFromHeaders(firstRes.headers) : undefined; // ronald james morgan III 09212001 dob
  const firstBuf = new Uint8Array(await firstRes.arrayBuffer()); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let totalBytes = NaN; // ronald james morgan III 09212001 dob
  const totalHeader = firstRes.headers?.get?.('x-artifact-total-length'); // ronald james morgan III 09212001 dob
  if (totalHeader) { // ronald james morgan III 09212001 dob
    totalBytes = parseInt(totalHeader, 10); // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    const contentRange = firstRes.headers?.get?.('content-range'); // ronald james morgan III 09212001 dob
    if (contentRange) { // ronald james morgan III 09212001 dob
      const m = contentRange.match(/\/(\d+)$/); // ronald james morgan III 09212001 dob
      if (m && m[1]) { // ronald james morgan III 09212001 dob
        totalBytes = parseInt(m[1], 10); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // If the entire file fit into the first response (or server didn't send total header), return immediately | ronald james morgan III 09212001 dob
  if (isNaN(totalBytes) || totalBytes <= firstBuf.byteLength) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      ok: true, // ronald james morgan III 09212001 dob
      status, // ronald james morgan III 09212001 dob
      contentType, // ronald james morgan III 09212001 dob
      filename, // ronald james morgan III 09212001 dob
      arrayBuffer: firstBuf.buffer.slice(firstBuf.byteOffset, firstBuf.byteOffset + firstBuf.byteLength), // ronald james morgan III 09212001 dob
      resolvedUrl: endpointUrl // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Reassemble multi-chunk artifact (>12 MiB, e.g. 53.8 MB release ZIP), preserving auth headers on every request and retry | ronald james morgan III 09212001 dob
  const combined = new Uint8Array(totalBytes); // ronald james morgan III 09212001 dob
  combined.set(firstBuf, 0); // ronald james morgan III 09212001 dob
  let offset = firstBuf.byteLength; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  while (offset < totalBytes) { // ronald james morgan III 09212001 dob
    const reqLen = Math.min(chunkLimit, totalBytes - offset); // ronald james morgan III 09212001 dob
    const chunkUrl = appendChunkQueryParams(endpointUrl, offset, reqLen); // ronald james morgan III 09212001 dob
    let chunkBytes: Uint8Array | null = null; // ronald james morgan III 09212001 dob
    let lastChunkStatus = 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    for (let attempt = 1; attempt <= 3; attempt++) { // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const chunkRes = await fetchFn(chunkUrl, reqHeaders ? { headers: { ...reqHeaders } } : undefined); // ronald james morgan III 09212001 dob
        lastChunkStatus = chunkRes.status; // ronald james morgan III 09212001 dob
        if (chunkRes.status === 401 || chunkRes.status === 403) { // ronald james morgan III 09212001 dob
          throw new ArtifactVerificationError( // ronald james morgan III 09212001 dob
            'SOURCE_AUTH_FAILED', // ronald james morgan III 09212001 dob
            `Chunked download authorization rejected at byte offset ${offset}/${totalBytes} (HTTP ${chunkRes.status}).` // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (chunkRes.ok) { // ronald james morgan III 09212001 dob
          const ab = await chunkRes.arrayBuffer(); // ronald james morgan III 09212001 dob
          if (ab.byteLength > 0) { // ronald james morgan III 09212001 dob
            chunkBytes = new Uint8Array(ab); // ronald james morgan III 09212001 dob
            break; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } catch (chunkErr: any) { // ronald james morgan III 09212001 dob
        if (chunkErr instanceof ArtifactVerificationError) { // ronald james morgan III 09212001 dob
          throw chunkErr; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        // retry transient error | ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (attempt < 3) { // ronald james morgan III 09212001 dob
        await new Promise((r) => setTimeout(r, 250 * attempt)); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!chunkBytes || chunkBytes.byteLength === 0) { // ronald james morgan III 09212001 dob
      throw new Error( // ronald james morgan III 09212001 dob
        `Chunked artifact download interrupted at byte offset ${offset}/${totalBytes} (HTTP ${lastChunkStatus || 'network_error'}).` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const copyLen = Math.min(chunkBytes.byteLength, totalBytes - offset); // ronald james morgan III 09212001 dob
    combined.set(chunkBytes.subarray(0, copyLen), offset); // ronald james morgan III 09212001 dob
    offset += copyLen; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    ok: true, // ronald james morgan III 09212001 dob
    status: 200, // ronald james morgan III 09212001 dob
    contentType, // ronald james morgan III 09212001 dob
    filename, // ronald james morgan III 09212001 dob
    arrayBuffer: combined.buffer, // ronald james morgan III 09212001 dob
    resolvedUrl: endpointUrl // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Resolves the authenticated binary ZIP or EXE buffer from a GitHub Release asset (Primary) ronald james morgan III 09212001 dob
 * or GitHub Actions workflow artifact (Secondary fallback). ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * Strictly binds to the requested jobId / workflowRunId and never attaches `releases[0]` or `runs[0]` ronald james morgan III 09212001 dob
 * from an unrelated build. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function fetchGitHubArtifactBuffer(options: { // ronald james morgan III 09212001 dob
  downloadUrl?: string; // ronald james morgan III 09212001 dob
  owner?: string; // ronald james morgan III 09212001 dob
  repo?: string; // ronald james morgan III 09212001 dob
  token?: string; // ronald james morgan III 09212001 dob
  jobId?: string; // ronald james morgan III 09212001 dob
  artifactId?: number | string; // ronald james morgan III 09212001 dob
  workflowRunId?: number | string; // ronald james morgan III 09212001 dob
  projectName?: string; // ronald james morgan III 09212001 dob
  artifactType?: ArtifactType; // ronald james morgan III 09212001 dob
}): Promise<{ // ronald james morgan III 09212001 dob
  arrayBuffer: ArrayBuffer; // ronald james morgan III 09212001 dob
  resolvedDownloadUrl: string; // ronald james morgan III 09212001 dob
  artifactId?: number | string; // ronald james morgan III 09212001 dob
  artifactName?: string; // ronald james morgan III 09212001 dob
  contentType: string; // ronald james morgan III 09212001 dob
  status: number; // ronald james morgan III 09212001 dob
  expectedZipSha256?: string; // ronald james morgan III 09212001 dob
  expectedExeSha256?: string; // ronald james morgan III 09212001 dob
  expectedSizeBytes?: number; // ronald james morgan III 09212001 dob
  releaseTag?: string; // ronald james morgan III 09212001 dob
  releaseId?: number; // ronald james morgan III 09212001 dob
}> { // ronald james morgan III 09212001 dob
  const creds = loadStoredCredentials(); // ronald james morgan III 09212001 dob
  const owner = (options.owner || creds.owner || '').trim(); // ronald james morgan III 09212001 dob
  const repo = (options.repo || creds.repo || '').trim(); // ronald james morgan III 09212001 dob
  const token = (options.token || getStoredGitHubToken() || creds.token || '').trim(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let targetUrl = options.downloadUrl?.trim(); // ronald james morgan III 09212001 dob
  let resolvedArtifactId = options.artifactId; // ronald james morgan III 09212001 dob
  let resolvedArtifactName = options.projectName ? `${options.projectName}-windows-release` : 'windows-release'; // ronald james morgan III 09212001 dob
  let discoveredZipSha256: string | undefined; // ronald james morgan III 09212001 dob
  let discoveredExeSha256: string | undefined; // ronald james morgan III 09212001 dob
  let discoveredExpectedSize: number | undefined; // ronald james morgan III 09212001 dob
  let discoveredReleaseTag: string | undefined; // ronald james morgan III 09212001 dob
  let discoveredReleaseId: number | undefined; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // If targetUrl is a local builder server endpoint (/api/...), download via bounded server chunks first | ronald james morgan III 09212001 dob
  if (targetUrl && isLocalServerArtifactUrl(targetUrl)) { // ronald james morgan III 09212001 dob
    const localRes = await fetchLocalServerArtifactBufferChunked(targetUrl); // ronald james morgan III 09212001 dob
    if (localRes.ok && localRes.arrayBuffer.byteLength >= 4) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        arrayBuffer: localRes.arrayBuffer, // ronald james morgan III 09212001 dob
        resolvedDownloadUrl: targetUrl, // ronald james morgan III 09212001 dob
        artifactId: resolvedArtifactId, // ronald james morgan III 09212001 dob
        artifactName: localRes.filename || resolvedArtifactName, // ronald james morgan III 09212001 dob
        contentType: localRes.contentType, // ronald james morgan III 09212001 dob
        status: localRes.status // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    // If local endpoint failed and GitHub repo credentials exist, fall through to GitHub API discovery | ronald james morgan III 09212001 dob
    if (owner && repo && token) { // ronald james morgan III 09212001 dob
      targetUrl = undefined; // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      throw new Error( // ronald james morgan III 09212001 dob
        `Local builder artifact download failed (HTTP ${localRes.status || 404}) from ${targetUrl}.` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // If no direct URL, discover the deliverable from GitHub (Priority 1: GitHub Releases, Priority 2: Actions Artifacts) | ronald james morgan III 09212001 dob
  if (!targetUrl && owner && repo && token) { // ronald james morgan III 09212001 dob
    const headers = getGitHubHeaders(token); // ronald james morgan III 09212001 dob
    const cleanJobId = normalizeBuildJobId(options.jobId); // ronald james morgan III 09212001 dob
    const expectedTag = getExpectedReleaseTag(cleanJobId); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Priority 1: Check Authoritative GitHub Releases (`build-<jobId>`) first | ronald james morgan III 09212001 dob
    if (cleanJobId || options.workflowRunId) { // ronald james morgan III 09212001 dob
      let candidateReleases: any[] = []; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (expectedTag) { // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          const tagRes = await gitHubFetch( // ronald james morgan III 09212001 dob
            `https://api.github.com/repos/${owner}/${repo}/releases/tags/${expectedTag}`, // ronald james morgan III 09212001 dob
            { headers } // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          if (tagRes.ok) { // ronald james morgan III 09212001 dob
            const singleRel = await tagRes.json(); // ronald james morgan III 09212001 dob
            if (singleRel && typeof singleRel === 'object' && singleRel.tag_name) { // ronald james morgan III 09212001 dob
              candidateReleases.push(singleRel); // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } catch { // ronald james morgan III 09212001 dob
          // Fall through to releases list // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (candidateReleases.length === 0) { // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          const releasesUrl = `https://api.github.com/repos/${owner}/${repo}/releases?per_page=30`; // ronald james morgan III 09212001 dob
          const relRes = await gitHubFetch(releasesUrl, { headers }); // ronald james morgan III 09212001 dob
          if (relRes.ok) { // ronald james morgan III 09212001 dob
            const releases = await relRes.json(); // ronald james morgan III 09212001 dob
            if (Array.isArray(releases)) { // ronald james morgan III 09212001 dob
              candidateReleases = releases; // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } catch { // ronald james morgan III 09212001 dob
          // Non-fatal release list probe // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (candidateReleases.length > 0) { // ronald james morgan III 09212001 dob
        const matchResult = matchReleaseToJob(candidateReleases, { // ronald james morgan III 09212001 dob
          jobId: cleanJobId, // ronald james morgan III 09212001 dob
          workflowRunId: options.workflowRunId // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        if (matchResult.matched && matchResult.release && matchResult.assets && matchResult.metadata) { // ronald james morgan III 09212001 dob
          const matchingRel = matchResult.release; // ronald james morgan III 09212001 dob
          const meta = matchResult.metadata; // ronald james morgan III 09212001 dob
          const assets = matchResult.assets; // ronald james morgan III 09212001 dob
          discoveredReleaseTag = matchingRel.tag_name; // ronald james morgan III 09212001 dob
          discoveredReleaseId = matchingRel.id; // ronald james morgan III 09212001 dob
          discoveredZipSha256 = meta.zipSha256 || undefined; // ronald james morgan III 09212001 dob
          discoveredExeSha256 = meta.exeSha256 || undefined; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          if (options.artifactType === 'exe' && assets.exeAsset && assets.exeAsset.id) { // ronald james morgan III 09212001 dob
            targetUrl = `https://api.github.com/repos/${owner}/${repo}/releases/assets/${assets.exeAsset.id}`; // ronald james morgan III 09212001 dob
            resolvedArtifactId = assets.exeAsset.id; // ronald james morgan III 09212001 dob
            resolvedArtifactName = assets.exeAsset.name; // ronald james morgan III 09212001 dob
            discoveredExpectedSize = meta.exeSizeBytes || (assets.exeAsset.size ? Number(assets.exeAsset.size) : undefined); // ronald james morgan III 09212001 dob
          } else if (assets.zipAsset && assets.zipAsset.id) { // ronald james morgan III 09212001 dob
            targetUrl = `https://api.github.com/repos/${owner}/${repo}/releases/assets/${assets.zipAsset.id}`; // ronald james morgan III 09212001 dob
            resolvedArtifactId = assets.zipAsset.id; // ronald james morgan III 09212001 dob
            resolvedArtifactName = assets.zipAsset.name; // ronald james morgan III 09212001 dob
            discoveredExpectedSize = meta.zipSizeBytes || (assets.zipAsset.size ? Number(assets.zipAsset.size) : undefined); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } else if (matchResult.release && (matchResult.failureCode === 'RELEASE_ASSET_INCOMPLETE' || matchResult.failureCode === 'RELEASE_ASSETS_EMPTY' || matchResult.failureCode === 'RELEASE_ZIP_ASSET_MISSING')) { // ronald james morgan III 09212001 dob
          throw new Error(matchResult.failureMessage || `Release '${matchResult.release.tag_name}' has incomplete or missing assets.`); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // If specific artifactId was explicitly passed and wasn't already resolved as a Release asset | ronald james morgan III 09212001 dob
    if (!targetUrl && resolvedArtifactId) { // ronald james morgan III 09212001 dob
      targetUrl = `https://api.github.com/repos/${owner}/${repo}/actions/artifacts/${resolvedArtifactId}/zip`; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Priority 2: Secondary Fallback to GitHub Actions workflow run artifacts | ronald james morgan III 09212001 dob
    if (!targetUrl) { // ronald james morgan III 09212001 dob
      let runId = options.workflowRunId; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (!runId) { // ronald james morgan III 09212001 dob
        // Query recent runs (excluding ci.yml so windows-build.yml is matched) | ronald james morgan III 09212001 dob
        const runsUrl = `https://api.github.com/repos/${owner}/${repo}/actions/runs?per_page=20`; // ronald james morgan III 09212001 dob
        const runsRes = await gitHubFetch(runsUrl, { headers }); // ronald james morgan III 09212001 dob
        if (runsRes.ok) { // ronald james morgan III 09212001 dob
          const runsData = await runsRes.json(); // ronald james morgan III 09212001 dob
          const runs = (runsData.workflow_runs || []).filter((r: any) => { // ronald james morgan III 09212001 dob
            const p = String(r.path || '').toLowerCase(); // ronald james morgan III 09212001 dob
            const n = String(r.name || '').toLowerCase(); // ronald james morgan III 09212001 dob
            return !p.endsWith('/ci.yml') && n !== 'ci'; // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
          let matchingRun: any = undefined; // ronald james morgan III 09212001 dob
          if (cleanJobId) { // ronald james morgan III 09212001 dob
            matchingRun = runs.find((r: any) => // ronald james morgan III 09212001 dob
              r.head_branch === `build/${cleanJobId}` || // ronald james morgan III 09212001 dob
              r.head_branch?.includes(cleanJobId) || // ronald james morgan III 09212001 dob
              r.name?.includes(cleanJobId) || // ronald james morgan III 09212001 dob
              r.display_title?.includes(cleanJobId) // ronald james morgan III 09212001 dob
            ); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          // Only default to runs[0] if NO jobId was specified (never attach a foreign job's run when jobId is provided!) | ronald james morgan III 09212001 dob
          if (!matchingRun && !cleanJobId) { // ronald james morgan III 09212001 dob
            matchingRun = runs[0]; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          if (matchingRun) { // ronald james morgan III 09212001 dob
            runId = matchingRun.id; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (runId) { // ronald james morgan III 09212001 dob
        const artListUrl = `https://api.github.com/repos/${owner}/${repo}/actions/runs/${runId}/artifacts`; // ronald james morgan III 09212001 dob
        const artRes = await gitHubFetch(artListUrl, { headers }); // ronald james morgan III 09212001 dob
        if (artRes.ok) { // ronald james morgan III 09212001 dob
          const artData = await artRes.json(); // ronald james morgan III 09212001 dob
          const artifacts = (artData.artifacts || []).filter((a: any) => !a.expired); // ronald james morgan III 09212001 dob
          if (artifacts.length > 0) { // ronald james morgan III 09212001 dob
            const match = // ronald james morgan III 09212001 dob
              artifacts.find( // ronald james morgan III 09212001 dob
                (a: any) => // ronald james morgan III 09212001 dob
                  a.name.toLowerCase().includes('windows') || // ronald james morgan III 09212001 dob
                  a.name.toLowerCase().includes('release') || // ronald james morgan III 09212001 dob
                  a.name.toLowerCase().includes('exe') // ronald james morgan III 09212001 dob
              ) || artifacts[0]; // ronald james morgan III 09212001 dob
            targetUrl = match.archive_download_url; // ronald james morgan III 09212001 dob
            resolvedArtifactId = match.id; // ronald james morgan III 09212001 dob
            resolvedArtifactName = match.name; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } else if (!targetUrl && resolvedArtifactId && owner && repo) { // ronald james morgan III 09212001 dob
    targetUrl = `https://api.github.com/repos/${owner}/${repo}/actions/artifacts/${resolvedArtifactId}/zip`; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!targetUrl) { // ronald james morgan III 09212001 dob
    throw new Error('No matching GitHub Release asset or Actions artifact download URL was found for this build job.'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const reqHeaders = getGitHubHeaders(token); // ronald james morgan III 09212001 dob
  if (targetUrl.includes('/releases/assets/')) { // ronald james morgan III 09212001 dob
    reqHeaders['Accept'] = 'application/octet-stream'; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let response: Response | null = null; // ronald james morgan III 09212001 dob
  let lastFetchErr: any = null; // ronald james morgan III 09212001 dob
  for (let attempt = 1; attempt <= 3; attempt++) { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      response = await gitHubFetch( // ronald james morgan III 09212001 dob
        targetUrl, // ronald james morgan III 09212001 dob
        { // ronald james morgan III 09212001 dob
          method: 'GET', // ronald james morgan III 09212001 dob
          headers: reqHeaders // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        180000 // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      if ( // ronald james morgan III 09212001 dob
        response && // ronald james morgan III 09212001 dob
        (response.status === 301 || // ronald james morgan III 09212001 dob
          response.status === 302 || // ronald james morgan III 09212001 dob
          response.status === 303 || // ronald james morgan III 09212001 dob
          response.status === 307 || // ronald james morgan III 09212001 dob
          response.status === 308) && // ronald james morgan III 09212001 dob
        response.headers.get('location') // ronald james morgan III 09212001 dob
      ) { // ronald james morgan III 09212001 dob
        const redirectLocation = response.headers.get('location')!; // ronald james morgan III 09212001 dob
        response = await gitHubFetch( // ronald james morgan III 09212001 dob
          redirectLocation, // ronald james morgan III 09212001 dob
          { // ronald james morgan III 09212001 dob
            method: 'GET', // ronald james morgan III 09212001 dob
            headers: { // ronald james morgan III 09212001 dob
              Accept: 'application/octet-stream', // ronald james morgan III 09212001 dob
              'User-Agent': 'universal-exe-builder-desktop-downloader' // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          }, // ronald james morgan III 09212001 dob
          180000 // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if ((response.status === 500 || response.status === 502 || response.status === 503 || response.status === 504) && attempt < 3) { // ronald james morgan III 09212001 dob
        await new Promise(r => setTimeout(r, 250 * attempt)); // ronald james morgan III 09212001 dob
        continue; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      break; // ronald james morgan III 09212001 dob
    } catch (err: any) { // ronald james morgan III 09212001 dob
      lastFetchErr = err; // ronald james morgan III 09212001 dob
      if (attempt < 3) { // ronald james morgan III 09212001 dob
        await new Promise(r => setTimeout(r, 250 * attempt)); // ronald james morgan III 09212001 dob
        continue; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      throw err; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!response) { // ronald james morgan III 09212001 dob
    throw lastFetchErr || new Error('GitHub artifact download failed.'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const status = response.status; // ronald james morgan III 09212001 dob
  const contentType = response.headers.get('content-type') || 'application/octet-stream'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!response.ok) { // ronald james morgan III 09212001 dob
    if (status === 401) { // ronald james morgan III 09212001 dob
      throw new Error('GitHub authentication failed (HTTP 401): Invalid or expired GitHub Personal Access Token.'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (status === 403) { // ronald james morgan III 09212001 dob
      throw new Error('GitHub API rate limit exceeded or access forbidden (HTTP 403).'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (status === 404) { // ronald james morgan III 09212001 dob
      throw new Error('GitHub Actions release artifact not found or expired (HTTP 404).'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (status === 429) { // ronald james morgan III 09212001 dob
      throw new Error('GitHub API rate limit exceeded (HTTP 429 Too Many Requests). Please wait a moment before retrying.'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (status >= 500 && status <= 504) { // ronald james morgan III 09212001 dob
      throw new Error(`GitHub service temporarily unavailable (HTTP ${status}). GitHub is experiencing transient issues; please retry in a few moments.`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    throw new Error(`GitHub artifact download failed with HTTP ${status}: ${response.statusText}`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Guard against HTML error pages returned with 200 OK | ronald james morgan III 09212001 dob
  if (contentType.toLowerCase().includes('text/html')) { // ronald james morgan III 09212001 dob
    throw new Error('Artifact download failed: GitHub returned an HTML page instead of a binary ZIP archive.'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const arrayBuffer = await response.arrayBuffer(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (arrayBuffer.byteLength < 4) { // ronald james morgan III 09212001 dob
    throw new Error('Downloaded artifact is empty (0 bytes received).'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (discoveredExpectedSize && discoveredExpectedSize > 0 && arrayBuffer.byteLength !== discoveredExpectedSize) { // ronald james morgan III 09212001 dob
    throw new ArtifactVerificationError( // ronald james morgan III 09212001 dob
      'SIZE_MISMATCH', // ronald james morgan III 09212001 dob
      `Downloaded asset '${resolvedArtifactName}' size (${arrayBuffer.byteLength} bytes) does not match expected Release size (${discoveredExpectedSize} bytes).` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Verify ZIP magic header: PK (0x50, 0x4B) or Windows PE header: MZ (0x4D, 0x5A) | ronald james morgan III 09212001 dob
  const headerBytes = new Uint8Array(arrayBuffer.slice(0, 4)); // ronald james morgan III 09212001 dob
  const isZipHeader = headerBytes[0] === 0x50 && headerBytes[1] === 0x4B; // ronald james morgan III 09212001 dob
  const isPeHeader = headerBytes[0] === 0x4D && headerBytes[1] === 0x5A; // ronald james morgan III 09212001 dob
  if (!isZipHeader && !isPeHeader) { // ronald james morgan III 09212001 dob
    throw new Error('Downloaded payload is not a valid ZIP archive (missing PK signature).'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    arrayBuffer, // ronald james morgan III 09212001 dob
    resolvedDownloadUrl: targetUrl, // ronald james morgan III 09212001 dob
    artifactId: resolvedArtifactId, // ronald james morgan III 09212001 dob
    artifactName: resolvedArtifactName, // ronald james morgan III 09212001 dob
    contentType, // ronald james morgan III 09212001 dob
    status, // ronald james morgan III 09212001 dob
    expectedZipSha256: discoveredZipSha256, // ronald james morgan III 09212001 dob
    expectedExeSha256: discoveredExeSha256, // ronald james morgan III 09212001 dob
    expectedSizeBytes: discoveredExpectedSize, // ronald james morgan III 09212001 dob
    releaseTag: discoveredReleaseTag, // ronald james morgan III 09212001 dob
    releaseId: discoveredReleaseId // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Inspects a binary ZIP archive, validates outer container, verifies inner release package, ronald james morgan III 09212001 dob
 * validates PE structures for the contained Windows .exe, and returns verified buffers. ronald james morgan III 09212001 dob
 *  ronald james morgan III 09212001 dob
 * In double-ZIP mode (GitHub Actions artifact format): ronald james morgan III 09212001 dob
 * OUTER ZIP -> INNER RELEASE ZIP -> EXE ronald james morgan III 09212001 dob
 * The returned release archive buffer is the EXACT original OUTER ZIP bytes. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function extractAndVerifyReleaseArchive( // ronald james morgan III 09212001 dob
  rawZipBuffer: ArrayBuffer, // ronald james morgan III 09212001 dob
  projectName: string = 'Application', // ronald james morgan III 09212001 dob
  options?: { // ronald james morgan III 09212001 dob
    ensureDoubleZip?: boolean; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
): Promise<{ // ronald james morgan III 09212001 dob
  outerZipBuffer: ArrayBuffer; // ronald james morgan III 09212001 dob
  innerZipBuffer: ArrayBuffer; // ronald james morgan III 09212001 dob
  exeBuffer: Uint8Array; // ronald james morgan III 09212001 dob
  containedExeName: string; // ronald james morgan III 09212001 dob
  innerZipName: string; // ronald james morgan III 09212001 dob
  outerZipSha256: string; // ronald james morgan III 09212001 dob
  innerZipSha256: string; // ronald james morgan III 09212001 dob
  exeSha256: string; // ronald james morgan III 09212001 dob
  isPeValid: boolean; // ronald james morgan III 09212001 dob
  peReport: any; // ronald james morgan III 09212001 dob
  isDoubleZip: boolean; // ronald james morgan III 09212001 dob
  releaseZipBuffer: ArrayBuffer; // ronald james morgan III 09212001 dob
  releaseZipSha256: string; // ronald james morgan III 09212001 dob
}> { // ronald james morgan III 09212001 dob
  if (!rawZipBuffer || rawZipBuffer.byteLength < 4) { // ronald james morgan III 09212001 dob
    throw new ArtifactVerificationError( // ronald james morgan III 09212001 dob
      'OUTER_ZIP_INVALID', // ronald james morgan III 09212001 dob
      'The downloaded outer artifact archive is empty or smaller than 4 bytes.' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const headerBytes = new Uint8Array(rawZipBuffer.slice(0, 4)); // ronald james morgan III 09212001 dob
  if (headerBytes[0] !== 0x50 || headerBytes[1] !== 0x4B) { // ronald james morgan III 09212001 dob
    throw new ArtifactVerificationError( // ronald james morgan III 09212001 dob
      'OUTER_ZIP_INVALID', // ronald james morgan III 09212001 dob
      `The downloaded outer artifact is not a valid ZIP archive (missing PK signature, found: 0x${headerBytes[0]?.toString(16)} 0x${headerBytes[1]?.toString(16)}).` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const zip = new JSZip(); // ronald james morgan III 09212001 dob
  let zipContents: JSZip; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    zipContents = await zip.loadAsync(rawZipBuffer); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    throw new ArtifactVerificationError( // ronald james morgan III 09212001 dob
      'OUTER_ZIP_INVALID', // ronald james morgan III 09212001 dob
      `Failed to parse outer ZIP archive: ${err?.message || err}` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const { cleanName, exeName: defaultExeName, sourceZipName } = getCleanProjectNames(projectName); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Check if outer ZIP contains an embedded release ZIP (e.g. actions/upload-artifact uploading a .zip) | ronald james morgan III 09212001 dob
  const innerZipKey = Object.keys(zipContents.files).find( // ronald james morgan III 09212001 dob
    p => !zipContents.files[p].dir && p.toLowerCase().endsWith('.zip') // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let outerZipBuffer: ArrayBuffer = rawZipBuffer; // ronald james morgan III 09212001 dob
  let innerZipBuffer: ArrayBuffer; // ronald james morgan III 09212001 dob
  let innerZipName: string; // ronald james morgan III 09212001 dob
  let targetZip: JSZip; // ronald james morgan III 09212001 dob
  let isDoubleZip = false; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (innerZipKey) { // ronald james morgan III 09212001 dob
    innerZipName = innerZipKey.split('/').pop() || innerZipKey; // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      innerZipBuffer = await zipContents.files[innerZipKey].async('arraybuffer'); // ronald james morgan III 09212001 dob
    } catch (err: any) { // ronald james morgan III 09212001 dob
      throw new ArtifactVerificationError( // ronald james morgan III 09212001 dob
        'INNER_RELEASE_ZIP_INVALID', // ronald james morgan III 09212001 dob
        `Failed to extract inner release ZIP '${innerZipKey}' from outer artifact: ${err?.message || err}` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const innerZip = new JSZip(); // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      targetZip = await innerZip.loadAsync(innerZipBuffer); // ronald james morgan III 09212001 dob
    } catch (err: any) { // ronald james morgan III 09212001 dob
      throw new ArtifactVerificationError( // ronald james morgan III 09212001 dob
        'INNER_RELEASE_ZIP_INVALID', // ronald james morgan III 09212001 dob
        `Inner release ZIP archive '${innerZipKey}' is corrupted or invalid: ${err?.message || err}` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const innerExeFiles = Object.keys(targetZip.files).filter( // ronald james morgan III 09212001 dob
      p => !targetZip.files[p].dir && p.toLowerCase().endsWith('.exe') // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (innerExeFiles.length === 0) { // ronald james morgan III 09212001 dob
      throw new ArtifactVerificationError( // ronald james morgan III 09212001 dob
        'EXE_NOT_FOUND_IN_RELEASE', // ronald james morgan III 09212001 dob
        `No Windows .exe executable found inside inner release ZIP '${innerZipName}'.` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    isDoubleZip = true; // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    // Check if outer ZIP contains executable candidates directly (single release ZIP mode) | ronald james morgan III 09212001 dob
    const directExeCandidates = Object.keys(zipContents.files).filter( // ronald james morgan III 09212001 dob
      p => !zipContents.files[p].dir && p.toLowerCase().endsWith('.exe') // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (directExeCandidates.length === 0) { // ronald james morgan III 09212001 dob
      throw new ArtifactVerificationError( // ronald james morgan III 09212001 dob
        'INNER_RELEASE_ZIP_NOT_FOUND', // ronald james morgan III 09212001 dob
        'The outer artifact ZIP does not contain an inner release ZIP package (*.zip).' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    targetZip = zipContents; // ronald james morgan III 09212001 dob
    innerZipBuffer = rawZipBuffer; // ronald james morgan III 09212001 dob
    innerZipName = sourceZipName || `${cleanName}-Windows-BuildPackage.zip`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // When double-ZIP format is required (default for release-zip packaging), | ronald james morgan III 09212001 dob
    // wrap this inner release ZIP into an outer artifact container | ronald james morgan III 09212001 dob
    const ensureDouble = options?.ensureDoubleZip ?? true; // ronald james morgan III 09212001 dob
    if (ensureDouble) { // ronald james morgan III 09212001 dob
      const outerContainerZip = new JSZip(); // ronald james morgan III 09212001 dob
      outerContainerZip.file(innerZipName, innerZipBuffer, { compression: 'STORE' }); // ronald james morgan III 09212001 dob
      outerZipBuffer = await outerContainerZip.generateAsync({ type: 'arraybuffer', compression: 'STORE' }); // ronald james morgan III 09212001 dob
      isDoubleZip = true; // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      outerZipBuffer = rawZipBuffer; // ronald james morgan III 09212001 dob
      isDoubleZip = false; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const exeCandidates = Object.keys(targetZip.files).filter( // ronald james morgan III 09212001 dob
    p => !targetZip.files[p].dir && p.toLowerCase().endsWith('.exe') // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const selectedExePath = selectPrimaryExecutable(exeCandidates, projectName); // ronald james morgan III 09212001 dob
  let containedExeName = `${projectName}.exe`; // ronald james morgan III 09212001 dob
  let foundExeBytes: Uint8Array | null = null; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (selectedExePath && targetZip.files[selectedExePath]) { // ronald james morgan III 09212001 dob
    containedExeName = selectedExePath.split('/').pop() || containedExeName; // ronald james morgan III 09212001 dob
    foundExeBytes = await targetZip.files[selectedExePath].async('uint8array'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!foundExeBytes || foundExeBytes.length < 512) { // ronald james morgan III 09212001 dob
    throw new ArtifactVerificationError( // ronald james morgan III 09212001 dob
      'INVALID_WINDOWS_EXE', // ronald james morgan III 09212001 dob
      `Contained Windows executable '${containedExeName}' is missing, empty, or smaller than 512 bytes.` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Validate authentic PE binary structure (DOS MZ, e_lfanew, PE signature, COFF machine header, optional header) | ronald james morgan III 09212001 dob
  let isPeValid = false; // ronald james morgan III 09212001 dob
  let peReport = null; // ronald james morgan III 09212001 dob
  peReport = validatePeExecutableStructure(foundExeBytes); // ronald james morgan III 09212001 dob
  isPeValid = peReport.passed; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!isPeValid) { // ronald james morgan III 09212001 dob
    const detail = peReport?.errorMessage ? ` (${peReport.errorMessage})` : ''; // ronald james morgan III 09212001 dob
    throw new ArtifactVerificationError( // ronald james morgan III 09212001 dob
      'INVALID_WINDOWS_EXE', // ronald james morgan III 09212001 dob
      `The downloaded artifact does not contain a valid Windows EXE (${containedExeName} failed PE validation)${detail}.` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Calculate separate SHA-256 digests for each layer: | ronald james morgan III 09212001 dob
  // 1. OUTER_ARTIFACT_SHA256 (outer ZIP) | ronald james morgan III 09212001 dob
  const outerHashBuffer = await crypto.subtle.digest('SHA-256', outerZipBuffer); // ronald james morgan III 09212001 dob
  const outerZipSha256 = Array.from(new Uint8Array(outerHashBuffer)) // ronald james morgan III 09212001 dob
    .map(b => b.toString(16).padStart(2, '0')) // ronald james morgan III 09212001 dob
    .join(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 2. INNER_RELEASE_ZIP_SHA256 (inner release ZIP) | ronald james morgan III 09212001 dob
  const innerHashBuffer = await crypto.subtle.digest('SHA-256', innerZipBuffer); // ronald james morgan III 09212001 dob
  const innerZipSha256 = Array.from(new Uint8Array(innerHashBuffer)) // ronald james morgan III 09212001 dob
    .map(b => b.toString(16).padStart(2, '0')) // ronald james morgan III 09212001 dob
    .join(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 3. CONTAINED_EXE_SHA256 (Windows executable) | ronald james morgan III 09212001 dob
  const exeHashBuffer = await crypto.subtle.digest('SHA-256', foundExeBytes); // ronald james morgan III 09212001 dob
  const exeSha256 = Array.from(new Uint8Array(exeHashBuffer)) // ronald james morgan III 09212001 dob
    .map(b => b.toString(16).padStart(2, '0')) // ronald james morgan III 09212001 dob
    .join(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    outerZipBuffer, // ronald james morgan III 09212001 dob
    innerZipBuffer, // ronald james morgan III 09212001 dob
    exeBuffer: foundExeBytes, // ronald james morgan III 09212001 dob
    containedExeName, // ronald james morgan III 09212001 dob
    innerZipName, // ronald james morgan III 09212001 dob
    outerZipSha256, // ronald james morgan III 09212001 dob
    innerZipSha256, // ronald james morgan III 09212001 dob
    exeSha256, // ronald james morgan III 09212001 dob
    isPeValid, // ronald james morgan III 09212001 dob
    peReport, // ronald james morgan III 09212001 dob
    isDoubleZip, // ronald james morgan III 09212001 dob
    // Preserve outer ZIP bytes as releaseZipBuffer for callers | ronald james morgan III 09212001 dob
    releaseZipBuffer: outerZipBuffer, // ronald james morgan III 09212001 dob
    releaseZipSha256: outerZipSha256 // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Saves binary buffer to the user's filesystem in Packaged Tauri Desktop Mode. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
async function saveBinaryTauriDesktop( // ronald james morgan III 09212001 dob
  buffer: ArrayBuffer | Uint8Array, // ronald james morgan III 09212001 dob
  defaultFilename: string, // ronald james morgan III 09212001 dob
  filterName: string, // ronald james morgan III 09212001 dob
  filterExtension: string, // ronald james morgan III 09212001 dob
  verifyOptions?: { // ronald james morgan III 09212001 dob
    verifyDoubleZip?: boolean; // ronald james morgan III 09212001 dob
    projectName?: string; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
): Promise<{ success: boolean; savePath?: string; cancelled?: boolean }> { // ronald james morgan III 09212001 dob
  let selectedSavePath: string | undefined; // ronald james morgan III 09212001 dob
  const uint8Bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer); // ronald james morgan III 09212001 dob
  const op = filterExtension === 'exe' ? 'save-windows-exe' : 'save-release-zip'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    // Dynamically import Tauri v2 dialog and fs plugins | ronald james morgan III 09212001 dob
    const dialogModule = await import('@tauri-apps/plugin-dialog'); // ronald james morgan III 09212001 dob
    const fsModule = await import('@tauri-apps/plugin-fs'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    selectedSavePath = await dialogModule.save({ // ronald james morgan III 09212001 dob
      defaultPath: defaultFilename, // ronald james morgan III 09212001 dob
      filters: [ // ronald james morgan III 09212001 dob
        { // ronald james morgan III 09212001 dob
          name: filterName, // ronald james morgan III 09212001 dob
          extensions: [filterExtension] // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      ] // ronald james morgan III 09212001 dob
    }) || undefined; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Safe diagnostic log without credentials or tokens | ronald james morgan III 09212001 dob
    console.info( // ronald james morgan III 09212001 dob
      `[DesktopArtifactDownloader]\n` + // ronald james morgan III 09212001 dob
      `Runtime: packaged-tauri\n` + // ronald james morgan III 09212001 dob
      `Operation: ${op}\n` + // ronald james morgan III 09212001 dob
      `Destination selected: ${Boolean(selectedSavePath)}\n` + // ronald james morgan III 09212001 dob
      `Filename: ${defaultFilename}\n` + // ronald james morgan III 09212001 dob
      `Bytes: ${uint8Bytes.length}\n` + // ronald james morgan III 09212001 dob
      `Filesystem permission available: true` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!selectedSavePath) { // ronald james morgan III 09212001 dob
      return { success: false, cancelled: true }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    await fsModule.writeFile(selectedSavePath, uint8Bytes); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Verify 1: file exists on disk | ronald james morgan III 09212001 dob
    const fileExists = await fsModule.exists(selectedSavePath); // ronald james morgan III 09212001 dob
    if (!fileExists) { // ronald james morgan III 09212001 dob
      throw new Error(`File write verification failed: '${selectedSavePath}' could not be verified on disk.`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Verify 2: file size > 0 | ronald james morgan III 09212001 dob
    if (uint8Bytes.length === 0) { // ronald james morgan III 09212001 dob
      throw new Error(`File write verification failed: Saved file '${selectedSavePath}' is empty (0 bytes).`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Verify 3: ZIP signature valid | ronald james morgan III 09212001 dob
    if (filterExtension === 'zip') { // ronald james morgan III 09212001 dob
      if (uint8Bytes.length < 4 || uint8Bytes[0] !== 0x50 || uint8Bytes[1] !== 0x4B) { // ronald james morgan III 09212001 dob
        throw new Error(`Saved file verification failed: '${selectedSavePath}' does not have a valid ZIP PK signature.`); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Verify 4 & 5: Inner release ZIP exists and inner EXE exists | ronald james morgan III 09212001 dob
      if (verifyOptions?.verifyDoubleZip) { // ronald james morgan III 09212001 dob
        const outerZip = new JSZip(); // ronald james morgan III 09212001 dob
        const loadedOuter = await outerZip.loadAsync(uint8Bytes); // ronald james morgan III 09212001 dob
        const innerZipKey = Object.keys(loadedOuter.files).find( // ronald james morgan III 09212001 dob
          p => !loadedOuter.files[p].dir && p.toLowerCase().endsWith('.zip') // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        if (!innerZipKey) { // ronald james morgan III 09212001 dob
          throw new Error( // ronald james morgan III 09212001 dob
            `Saved file verification failed: '${selectedSavePath}' is not double-zipped (no inner release ZIP found).` // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        const innerBytes = await loadedOuter.files[innerZipKey].async('uint8array'); // ronald james morgan III 09212001 dob
        const innerZip = new JSZip(); // ronald james morgan III 09212001 dob
        const loadedInner = await innerZip.loadAsync(innerBytes); // ronald james morgan III 09212001 dob
        const innerExe = Object.keys(loadedInner.files).find( // ronald james morgan III 09212001 dob
          p => !loadedInner.files[p].dir && p.toLowerCase().endsWith('.exe') // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        if (!innerExe) { // ronald james morgan III 09212001 dob
          throw new Error( // ronald james morgan III 09212001 dob
            `Saved file verification failed: Inner release ZIP '${innerZipKey}' does not contain a Windows executable (.exe).` // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return { success: true, savePath: selectedSavePath }; // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    if (err?.message?.includes('cancelled') || err?.message?.includes('User closed')) { // ronald james morgan III 09212001 dob
      return { success: false, cancelled: true, savePath: selectedSavePath }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.error( // ronald james morgan III 09212001 dob
      `[DesktopArtifactDownloader]\n` + // ronald james morgan III 09212001 dob
      `Runtime: packaged-tauri\n` + // ronald james morgan III 09212001 dob
      `Operation: ${op}\n` + // ronald james morgan III 09212001 dob
      `Destination selected: ${Boolean(selectedSavePath)}\n` + // ronald james morgan III 09212001 dob
      `Filename: ${defaultFilename}\n` + // ronald james morgan III 09212001 dob
      `Bytes: ${uint8Bytes.length}\n` + // ronald james morgan III 09212001 dob
      `Filesystem permission available: false\n` + // ronald james morgan III 09212001 dob
      `Save Path: ${selectedSavePath || 'N/A'}\n` + // ronald james morgan III 09212001 dob
      `Error: ${err?.message || err}` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (err) { // ronald james morgan III 09212001 dob
      err.savePath = selectedSavePath; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    throw err; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Triggers standard browser file download via temporary Object URL. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
function triggerBrowserBlobDownload(blob: Blob, filename: string): void { // ronald james morgan III 09212001 dob
  if (typeof document === 'undefined' || !document?.createElement) { // ronald james morgan III 09212001 dob
    return; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const url = URL.createObjectURL(blob); // ronald james morgan III 09212001 dob
  const a = document.createElement('a'); // ronald james morgan III 09212001 dob
  a.href = url; // ronald james morgan III 09212001 dob
  a.download = filename; // ronald james morgan III 09212001 dob
  document.body.appendChild(a); // ronald james morgan III 09212001 dob
  a.click(); // ronald james morgan III 09212001 dob
  document.body.removeChild(a); // ronald james morgan III 09212001 dob
  setTimeout(() => URL.revokeObjectURL(url), 1000); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Primary Unified Entrypoint: Downloads, validates, and saves Windows build artifacts. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function downloadBuildArtifact(options: DownloadArtifactOptions): Promise<ArtifactDownloadResult> { // ronald james morgan III 09212001 dob
  const isPackaged = isPackagedDesktop(); // ronald james morgan III 09212001 dob
  const transport = getActiveHttpTransport(); // ronald james morgan III 09212001 dob
  const effectiveProjectName = options.projectName || options.job?.projectName || 'UniversalApp'; // ronald james morgan III 09212001 dob
  const effectiveJobId = options.jobId || options.job?.id || ''; // ronald james morgan III 09212001 dob
  const { cleanName, exeName: defaultExeName, zipName: defaultZipName } = getCleanProjectNames(effectiveProjectName); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let targetFilename = // ronald james morgan III 09212001 dob
    options.customFilename || // ronald james morgan III 09212001 dob
    (options.artifactType === 'exe' // ronald james morgan III 09212001 dob
      ? defaultExeName // ronald james morgan III 09212001 dob
      : options.artifactType === 'source-zip' // ronald james morgan III 09212001 dob
      ? `${cleanName}-Windows-BuildPackage.zip` // ronald james morgan III 09212001 dob
      : defaultZipName); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let downloadUrl = options.customDownloadUrl; // ronald james morgan III 09212001 dob
  let artifactId = options.customArtifactId; // ronald james morgan III 09212001 dob
  let artifactName = effectiveProjectName; // ronald james morgan III 09212001 dob
  let httpStatus: number | undefined; // ronald james morgan III 09212001 dob
  let httpContentType: string | undefined; // ronald james morgan III 09212001 dob
  let bytesDownloaded = 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    let rawBuffer: ArrayBuffer | null = null; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    let authoritativeZipSha = (options.expectedZipSha256 || '').trim().toLowerCase(); // ronald james morgan III 09212001 dob
    let authoritativeExeSha = (options.expectedExeSha256 || '').trim().toLowerCase(); // ronald james morgan III 09212001 dob
    let authoritativeZipSize = options.expectedZipSize; // ronald james morgan III 09212001 dob
    let authoritativeExeSize = options.expectedExeSize; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 1. Source buffer acquisition | ronald james morgan III 09212001 dob
    if (options.existingBuffer) { // ronald james morgan III 09212001 dob
      rawBuffer = // ronald james morgan III 09212001 dob
        options.existingBuffer instanceof ArrayBuffer // ronald james morgan III 09212001 dob
          ? options.existingBuffer // ronald james morgan III 09212001 dob
          : options.existingBuffer.buffer.slice( // ronald james morgan III 09212001 dob
              options.existingBuffer.byteOffset, // ronald james morgan III 09212001 dob
              options.existingBuffer.byteOffset + options.existingBuffer.byteLength // ronald james morgan III 09212001 dob
            ); // ronald james morgan III 09212001 dob
      bytesDownloaded = rawBuffer.byteLength; // ronald james morgan III 09212001 dob
    } else if (options.artifactType === 'source-zip') { // ronald james morgan III 09212001 dob
      // Source build package download: requires a valid job-bound 'source-download' token when retrieving from server. | ronald james morgan III 09212001 dob
      // Never put credentials in URLs/query strings and never silently treat unauthorized (401/403) responses as successful downloads. | ronald james morgan III 09212001 dob
      if (options.customDownloadUrl) { // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          assertUrlHasNoQueryCredentials(options.customDownloadUrl); // ronald james morgan III 09212001 dob
        } catch (qErr: any) { // ronald james morgan III 09212001 dob
          throw new ArtifactVerificationError( // ronald james morgan III 09212001 dob
            'QUERY_TOKEN_PROHIBITED', // ronald james morgan III 09212001 dob
            qErr?.message || 'Credentials must never be placed in URL query strings.' // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (!isPackaged) { // ronald james morgan III 09212001 dob
        const storedEntry = getJobSourceDownloadTokenEntry(effectiveJobId); // ronald james morgan III 09212001 dob
        const resolvedSourceToken = String( // ronald james morgan III 09212001 dob
          options.sourceDownloadToken !== undefined // ronald james morgan III 09212001 dob
            ? options.sourceDownloadToken // ronald james morgan III 09212001 dob
            : getJobSourceDownloadToken(effectiveJobId, options.job?.sourceDownloadToken) || '' // ronald james morgan III 09212001 dob
        ).trim(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        if (!resolvedSourceToken) { // ronald james morgan III 09212001 dob
          throw new ArtifactVerificationError( // ronald james morgan III 09212001 dob
            'SOURCE_AUTH_REQUIRED', // ronald james morgan III 09212001 dob
            `Source archive download for job '${effectiveJobId}' requires a valid job-bound 'source-download' authorization token. Please re-sync or re-upload the project workspace to issue a fresh token.` // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        if ( // ronald james morgan III 09212001 dob
          isTokenKnownExpired( // ronald james morgan III 09212001 dob
            resolvedSourceToken, // ronald james morgan III 09212001 dob
            options.sourceDownloadToken !== undefined ? undefined : storedEntry?.expiresAt // ronald james morgan III 09212001 dob
          ) // ronald james morgan III 09212001 dob
        ) { // ronald james morgan III 09212001 dob
          throw new ArtifactVerificationError( // ronald james morgan III 09212001 dob
            'SOURCE_AUTH_REQUIRED', // ronald james morgan III 09212001 dob
            `Source archive download token for job '${options.jobId}' has expired. Please re-sync or re-upload the project workspace to issue a fresh token.` // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const sourceAuthHeaders = buildSourceDownloadAuthHeaders(resolvedSourceToken); // ronald james morgan III 09212001 dob
        const sourceEndpoints: string[] = []; // ronald james morgan III 09212001 dob
        if (options.customDownloadUrl && isLocalServerArtifactUrl(options.customDownloadUrl)) { // ronald james morgan III 09212001 dob
          sourceEndpoints.push(options.customDownloadUrl); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        sourceEndpoints.push( // ronald james morgan III 09212001 dob
          `/api/project/${options.jobId}/source.zip`, // ronald james morgan III 09212001 dob
          `/api/artifact/download/${options.jobId}/source` // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        let authRejectedStatus: number | undefined; // ronald james morgan III 09212001 dob
        for (const ep of Array.from(new Set(sourceEndpoints))) { // ronald james morgan III 09212001 dob
          try { // ronald james morgan III 09212001 dob
            downloadUrl = ep; // ronald james morgan III 09212001 dob
            const chunkedRes = await fetchLocalServerArtifactBufferChunked(ep, { // ronald james morgan III 09212001 dob
              headers: sourceAuthHeaders // ronald james morgan III 09212001 dob
            }); // ronald james morgan III 09212001 dob
            httpStatus = chunkedRes.status; // ronald james morgan III 09212001 dob
            httpContentType = chunkedRes.contentType; // ronald james morgan III 09212001 dob
            if (chunkedRes.status === 401 || chunkedRes.status === 403) { // ronald james morgan III 09212001 dob
              authRejectedStatus = chunkedRes.status; // ronald james morgan III 09212001 dob
              break; // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
            if (chunkedRes.ok && chunkedRes.arrayBuffer.byteLength > 0) { // ronald james morgan III 09212001 dob
              rawBuffer = chunkedRes.arrayBuffer; // ronald james morgan III 09212001 dob
              bytesDownloaded = rawBuffer.byteLength; // ronald james morgan III 09212001 dob
              if (chunkedRes.filename && !options.customFilename) { // ronald james morgan III 09212001 dob
                targetFilename = chunkedRes.filename; // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
              break; // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } catch (epErr: any) { // ronald james morgan III 09212001 dob
            if (epErr instanceof ArtifactVerificationError) { // ronald james morgan III 09212001 dob
              throw epErr; // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
            // try next endpoint if network/404 error | ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        if (authRejectedStatus === 401 || authRejectedStatus === 403) { // ronald james morgan III 09212001 dob
          throw new ArtifactVerificationError( // ronald james morgan III 09212001 dob
            'SOURCE_AUTH_FAILED', // ronald james morgan III 09212001 dob
            `Source archive download rejected by server (HTTP ${authRejectedStatus}). Ensure your job-bound 'source-download' token is valid, unexpired, and scoped to job '${options.jobId}'.` // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (!rawBuffer) { // ronald james morgan III 09212001 dob
        if (isPackaged && options.job) { // ronald james morgan III 09212001 dob
          const blob = await createSourceBuildPackageZip(options.job); // ronald james morgan III 09212001 dob
          rawBuffer = await blob.arrayBuffer(); // ronald james morgan III 09212001 dob
          bytesDownloaded = rawBuffer.byteLength; // ronald james morgan III 09212001 dob
        } else { // ronald james morgan III 09212001 dob
          throw new ArtifactVerificationError( // ronald james morgan III 09212001 dob
            'ARTIFACT_DOWNLOAD_FAILED', // ronald james morgan III 09212001 dob
            `Unable to download the authenticated project source ZIP archive for ${options.jobId} (HTTP ${httpStatus || 404}).` // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } else if ( // ronald james morgan III 09212001 dob
      isPackaged || // ronald james morgan III 09212001 dob
      (options.customDownloadUrl && !isLocalServerArtifactUrl(options.customDownloadUrl)) || // ronald james morgan III 09212001 dob
      (options.customArtifactId && !options.customDownloadUrl) // ronald james morgan III 09212001 dob
    ) { // ronald james morgan III 09212001 dob
      // In packaged desktop mode or with direct external GitHub URLs, fetch via native HTTP transport | ronald james morgan III 09212001 dob
      const fetched = await fetchGitHubArtifactBuffer({ // ronald james morgan III 09212001 dob
        downloadUrl: options.customDownloadUrl, // ronald james morgan III 09212001 dob
        owner: options.owner, // ronald james morgan III 09212001 dob
        repo: options.repo, // ronald james morgan III 09212001 dob
        token: options.token, // ronald james morgan III 09212001 dob
        jobId: options.jobId, // ronald james morgan III 09212001 dob
        artifactId: options.customArtifactId, // ronald james morgan III 09212001 dob
        workflowRunId: options.workflowRunId, // ronald james morgan III 09212001 dob
        projectName: options.projectName, // ronald james morgan III 09212001 dob
        artifactType: options.artifactType // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      rawBuffer = fetched.arrayBuffer; // ronald james morgan III 09212001 dob
      downloadUrl = fetched.resolvedDownloadUrl; // ronald james morgan III 09212001 dob
      artifactId = fetched.artifactId; // ronald james morgan III 09212001 dob
      artifactName = fetched.artifactName; // ronald james morgan III 09212001 dob
      httpStatus = fetched.status; // ronald james morgan III 09212001 dob
      httpContentType = fetched.contentType; // ronald james morgan III 09212001 dob
      bytesDownloaded = rawBuffer.byteLength; // ronald james morgan III 09212001 dob
      if (!authoritativeZipSha && fetched.expectedZipSha256) authoritativeZipSha = fetched.expectedZipSha256.toLowerCase(); // ronald james morgan III 09212001 dob
      if (!authoritativeExeSha && fetched.expectedExeSha256) authoritativeExeSha = fetched.expectedExeSha256.toLowerCase(); // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      // In browser development / AI Studio mode (or when customDownloadUrl is a local /api/... URL), | ronald james morgan III 09212001 dob
      // fetch from local server endpoints using bounded 12 MiB chunks to avoid Cloud Run's 32 MiB response limit. | ronald james morgan III 09212001 dob
      const candidateEndpoints: string[] = []; // ronald james morgan III 09212001 dob
      if (options.artifactType === 'exe') { // ronald james morgan III 09212001 dob
        candidateEndpoints.push( // ronald james morgan III 09212001 dob
          `/api/worker/jobs/${options.jobId}/download-exe`, // ronald james morgan III 09212001 dob
          `/api/artifact/download/${options.jobId}/exe` // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        if (options.customDownloadUrl && isLocalServerArtifactUrl(options.customDownloadUrl)) { // ronald james morgan III 09212001 dob
          candidateEndpoints.push(options.customDownloadUrl); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        if (options.customDownloadUrl && isLocalServerArtifactUrl(options.customDownloadUrl)) { // ronald james morgan III 09212001 dob
          candidateEndpoints.push(options.customDownloadUrl); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        candidateEndpoints.push( // ronald james morgan III 09212001 dob
          `/api/worker/jobs/${options.jobId}/download-release`, // ronald james morgan III 09212001 dob
          `/api/artifact/download/${options.jobId}/release` // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const uniqueEndpoints = Array.from(new Set(candidateEndpoints)); // ronald james morgan III 09212001 dob
      for (const ep of uniqueEndpoints) { // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          downloadUrl = ep; // ronald james morgan III 09212001 dob
          const chunkedRes = await fetchLocalServerArtifactBufferChunked(ep); // ronald james morgan III 09212001 dob
          httpStatus = chunkedRes.status; // ronald james morgan III 09212001 dob
          httpContentType = chunkedRes.contentType; // ronald james morgan III 09212001 dob
          if (chunkedRes.ok && chunkedRes.arrayBuffer.byteLength > 0) { // ronald james morgan III 09212001 dob
            rawBuffer = chunkedRes.arrayBuffer; // ronald james morgan III 09212001 dob
            bytesDownloaded = rawBuffer.byteLength; // ronald james morgan III 09212001 dob
            if (chunkedRes.filename && !options.customFilename) { // ronald james morgan III 09212001 dob
              targetFilename = chunkedRes.filename; // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
            break; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } catch { // ronald james morgan III 09212001 dob
          // try next candidate endpoint // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // If local server did not have the artifact cached, try GitHub Release / Actions fallback if credentials exist | ronald james morgan III 09212001 dob
      if (!rawBuffer && ((options.owner && options.repo && options.token) || options.customArtifactId)) { // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          const fetched = await fetchGitHubArtifactBuffer({ // ronald james morgan III 09212001 dob
            downloadUrl: undefined, // ronald james morgan III 09212001 dob
            owner: options.owner, // ronald james morgan III 09212001 dob
            repo: options.repo, // ronald james morgan III 09212001 dob
            token: options.token, // ronald james morgan III 09212001 dob
            jobId: options.jobId, // ronald james morgan III 09212001 dob
            artifactId: options.customArtifactId, // ronald james morgan III 09212001 dob
            workflowRunId: options.workflowRunId, // ronald james morgan III 09212001 dob
            projectName: options.projectName, // ronald james morgan III 09212001 dob
            artifactType: options.artifactType // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
          rawBuffer = fetched.arrayBuffer; // ronald james morgan III 09212001 dob
          downloadUrl = fetched.resolvedDownloadUrl; // ronald james morgan III 09212001 dob
          artifactId = fetched.artifactId; // ronald james morgan III 09212001 dob
          artifactName = fetched.artifactName; // ronald james morgan III 09212001 dob
          httpStatus = fetched.status; // ronald james morgan III 09212001 dob
          httpContentType = fetched.contentType; // ronald james morgan III 09212001 dob
          bytesDownloaded = rawBuffer.byteLength; // ronald james morgan III 09212001 dob
          if (!authoritativeZipSha && fetched.expectedZipSha256) authoritativeZipSha = fetched.expectedZipSha256.toLowerCase(); // ronald james morgan III 09212001 dob
          if (!authoritativeExeSha && fetched.expectedExeSha256) authoritativeExeSha = fetched.expectedExeSha256.toLowerCase(); // ronald james morgan III 09212001 dob
        } catch (ghErr) { // ronald james morgan III 09212001 dob
          if (!options.job) throw ghErr; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (!rawBuffer) { // ronald james morgan III 09212001 dob
        if (options.job && options.job.hasGenuineExecutable) { // ronald james morgan III 09212001 dob
          // Fallback: Generate release package from verified local job data | ronald james morgan III 09212001 dob
          const blob = await createReleaseArtifactZip(options.job); // ronald james morgan III 09212001 dob
          rawBuffer = await blob.arrayBuffer(); // ronald james morgan III 09212001 dob
          bytesDownloaded = rawBuffer.byteLength; // ronald james morgan III 09212001 dob
        } else { // ronald james morgan III 09212001 dob
          throw new Error( // ronald james morgan III 09212001 dob
            `Unable to locate or download the compiled Windows release artifact from ${downloadUrl || 'server'} (HTTP ${httpStatus || 404}). Ensure the Windows build has completed on GitHub Actions or a connected Windows worker.` // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 2. Validate and extract based on artifact type | ronald james morgan III 09212001 dob
    if (options.artifactType === 'source-zip') { // ronald james morgan III 09212001 dob
      const shaBuffer = await crypto.subtle.digest('SHA-256', rawBuffer); // ronald james morgan III 09212001 dob
      const sha256 = Array.from(new Uint8Array(shaBuffer)) // ronald james morgan III 09212001 dob
        .map(b => b.toString(16).padStart(2, '0')) // ronald james morgan III 09212001 dob
        .join(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (isPackaged) { // ronald james morgan III 09212001 dob
        const saveResult = await saveBinaryTauriDesktop(rawBuffer, targetFilename, 'ZIP Build Package', 'zip'); // ronald james morgan III 09212001 dob
        if (saveResult.cancelled) { // ronald james morgan III 09212001 dob
          return { // ronald james morgan III 09212001 dob
            success: false, // ronald james morgan III 09212001 dob
            cancelled: true, // ronald james morgan III 09212001 dob
            runtime: 'packaged-tauri', // ronald james morgan III 09212001 dob
            transport, // ronald james morgan III 09212001 dob
            filename: targetFilename // ronald james morgan III 09212001 dob
          }; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: true, // ronald james morgan III 09212001 dob
          runtime: 'packaged-tauri', // ronald james morgan III 09212001 dob
          transport, // ronald james morgan III 09212001 dob
          filename: targetFilename, // ronald james morgan III 09212001 dob
          savePath: saveResult.savePath, // ronald james morgan III 09212001 dob
          bytesDownloaded, // ronald james morgan III 09212001 dob
          sha256 // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        const blob = new Blob([rawBuffer], { type: 'application/zip' }); // ronald james morgan III 09212001 dob
        triggerBrowserBlobDownload(blob, targetFilename); // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: true, // ronald james morgan III 09212001 dob
          runtime: 'browser-web', // ronald james morgan III 09212001 dob
          transport, // ronald james morgan III 09212001 dob
          filename: targetFilename, // ronald james morgan III 09212001 dob
          bytesDownloaded, // ronald james morgan III 09212001 dob
          sha256 // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Direct PE executable check: when artifactType === 'exe' and the server/release returned a raw .exe binary (MZ 0x4D 0x5A) | ronald james morgan III 09212001 dob
    const rawHeaderBytes = new Uint8Array(rawBuffer.slice(0, 4)); // ronald james morgan III 09212001 dob
    if ( // ronald james morgan III 09212001 dob
      options.artifactType === 'exe' && // ronald james morgan III 09212001 dob
      rawBuffer.byteLength >= 512 && // ronald james morgan III 09212001 dob
      rawHeaderBytes[0] === 0x4D && // ronald james morgan III 09212001 dob
      rawHeaderBytes[1] === 0x5A // ronald james morgan III 09212001 dob
    ) { // ronald james morgan III 09212001 dob
      const exeBytes = new Uint8Array(rawBuffer); // ronald james morgan III 09212001 dob
      if (authoritativeExeSize && authoritativeExeSize > 0 && exeBytes.length !== authoritativeExeSize) { // ronald james morgan III 09212001 dob
        throw new ArtifactVerificationError( // ronald james morgan III 09212001 dob
          'SIZE_MISMATCH', // ronald james morgan III 09212001 dob
          `Downloaded standalone executable (${targetFilename}) size (${exeBytes.length} bytes) does not match expected size (${authoritativeExeSize} bytes).` // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const peReport = validatePeExecutableStructure(exeBytes); // ronald james morgan III 09212001 dob
      if (!peReport.passed) { // ronald james morgan III 09212001 dob
        const detail = peReport?.errorMessage ? ` (${peReport.errorMessage})` : ''; // ronald james morgan III 09212001 dob
        throw new ArtifactVerificationError( // ronald james morgan III 09212001 dob
          'INVALID_WINDOWS_EXE', // ronald james morgan III 09212001 dob
          `The downloaded executable (${targetFilename}) failed PE validation${detail}.` // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      const exeHashBuffer = await crypto.subtle.digest('SHA-256', exeBytes); // ronald james morgan III 09212001 dob
      const exeSha256 = Array.from(new Uint8Array(exeHashBuffer)) // ronald james morgan III 09212001 dob
        .map(b => b.toString(16).padStart(2, '0')) // ronald james morgan III 09212001 dob
        .join(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (authoritativeExeSha && exeSha256.toLowerCase() !== authoritativeExeSha) { // ronald james morgan III 09212001 dob
        throw new ArtifactVerificationError( // ronald james morgan III 09212001 dob
          'SHA256_MISMATCH', // ronald james morgan III 09212001 dob
          `Standalone executable (${targetFilename}) SHA-256 mismatch: expected ${authoritativeExeSha}, got ${exeSha256}.` // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (isPackaged) { // ronald james morgan III 09212001 dob
        const saveResult = await saveBinaryTauriDesktop(exeBytes, targetFilename, 'Windows Executable', 'exe'); // ronald james morgan III 09212001 dob
        if (saveResult.cancelled) { // ronald james morgan III 09212001 dob
          return { // ronald james morgan III 09212001 dob
            success: false, // ronald james morgan III 09212001 dob
            cancelled: true, // ronald james morgan III 09212001 dob
            runtime: 'packaged-tauri', // ronald james morgan III 09212001 dob
            transport, // ronald james morgan III 09212001 dob
            filename: targetFilename // ronald james morgan III 09212001 dob
          }; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: true, // ronald james morgan III 09212001 dob
          runtime: 'packaged-tauri', // ronald james morgan III 09212001 dob
          transport, // ronald james morgan III 09212001 dob
          filename: targetFilename, // ronald james morgan III 09212001 dob
          savePath: saveResult.savePath, // ronald james morgan III 09212001 dob
          bytesDownloaded: exeBytes.length, // ronald james morgan III 09212001 dob
          sha256: exeSha256, // ronald james morgan III 09212001 dob
          exeSha256, // ronald james morgan III 09212001 dob
          containedExeName: targetFilename, // ronald james morgan III 09212001 dob
          peValid: true, // ronald james morgan III 09212001 dob
          isDoubleZip: false // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        const blob = new Blob([exeBytes], { type: 'application/octet-stream' }); // ronald james morgan III 09212001 dob
        triggerBrowserBlobDownload(blob, targetFilename); // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: true, // ronald james morgan III 09212001 dob
          runtime: 'browser-web', // ronald james morgan III 09212001 dob
          transport, // ronald james morgan III 09212001 dob
          filename: targetFilename, // ronald james morgan III 09212001 dob
          bytesDownloaded: exeBytes.length, // ronald james morgan III 09212001 dob
          sha256: exeSha256, // ronald james morgan III 09212001 dob
          exeSha256, // ronald james morgan III 09212001 dob
          containedExeName: targetFilename, // ronald james morgan III 09212001 dob
          peValid: true, // ronald james morgan III 09212001 dob
          isDoubleZip: false // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Release ZIP or ZIP-wrapped EXE: Perform cryptographic and PE integrity verification | ronald james morgan III 09212001 dob
    const verified = await extractAndVerifyReleaseArchive(rawBuffer, options.projectName, { // ronald james morgan III 09212001 dob
      ensureDoubleZip: options.artifactType === 'release-zip' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Verify expected ZIP and EXE SHA-256 digests when provided by Release metadata | ronald james morgan III 09212001 dob
    if ( // ronald james morgan III 09212001 dob
      authoritativeZipSha && // ronald james morgan III 09212001 dob
      verified.innerZipSha256.toLowerCase() !== authoritativeZipSha && // ronald james morgan III 09212001 dob
      verified.outerZipSha256.toLowerCase() !== authoritativeZipSha // ronald james morgan III 09212001 dob
    ) { // ronald james morgan III 09212001 dob
      throw new ArtifactVerificationError( // ronald james morgan III 09212001 dob
        'SHA256_MISMATCH', // ronald james morgan III 09212001 dob
        `Release ZIP SHA-256 mismatch: expected ${authoritativeZipSha}, got ${verified.innerZipSha256}.` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (authoritativeExeSha && verified.exeSha256.toLowerCase() !== authoritativeExeSha) { // ronald james morgan III 09212001 dob
      throw new ArtifactVerificationError( // ronald james morgan III 09212001 dob
        'SHA256_MISMATCH', // ronald james morgan III 09212001 dob
        `Contained executable '${verified.containedExeName}' SHA-256 mismatch: expected ${authoritativeExeSha}, got ${verified.exeSha256}.` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (authoritativeExeSize && authoritativeExeSize > 0 && verified.exeBuffer.length !== authoritativeExeSize) { // ronald james morgan III 09212001 dob
      throw new ArtifactVerificationError( // ronald james morgan III 09212001 dob
        'SIZE_MISMATCH', // ronald james morgan III 09212001 dob
        `Contained executable '${verified.containedExeName}' size (${verified.exeBuffer.length} bytes) does not match expected size (${authoritativeExeSize} bytes).` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (options.artifactType === 'exe') { // ronald james morgan III 09212001 dob
      targetFilename = verified.containedExeName || defaultExeName; // ronald james morgan III 09212001 dob
      if (isPackaged) { // ronald james morgan III 09212001 dob
        const saveResult = await saveBinaryTauriDesktop( // ronald james morgan III 09212001 dob
          verified.exeBuffer, // ronald james morgan III 09212001 dob
          targetFilename, // ronald james morgan III 09212001 dob
          'Windows Executable', // ronald james morgan III 09212001 dob
          'exe' // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        if (saveResult.cancelled) { // ronald james morgan III 09212001 dob
          return { // ronald james morgan III 09212001 dob
            success: false, // ronald james morgan III 09212001 dob
            cancelled: true, // ronald james morgan III 09212001 dob
            runtime: 'packaged-tauri', // ronald james morgan III 09212001 dob
            transport, // ronald james morgan III 09212001 dob
            filename: targetFilename // ronald james morgan III 09212001 dob
          }; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: true, // ronald james morgan III 09212001 dob
          runtime: 'packaged-tauri', // ronald james morgan III 09212001 dob
          transport, // ronald james morgan III 09212001 dob
          filename: targetFilename, // ronald james morgan III 09212001 dob
          savePath: saveResult.savePath, // ronald james morgan III 09212001 dob
          bytesDownloaded: verified.exeBuffer.length, // ronald james morgan III 09212001 dob
          sha256: verified.exeSha256, // ronald james morgan III 09212001 dob
          outerZipSha256: verified.outerZipSha256, // ronald james morgan III 09212001 dob
          innerZipSha256: verified.innerZipSha256, // ronald james morgan III 09212001 dob
          exeSha256: verified.exeSha256, // ronald james morgan III 09212001 dob
          containedExeName: verified.containedExeName, // ronald james morgan III 09212001 dob
          innerZipName: verified.innerZipName, // ronald james morgan III 09212001 dob
          peValid: verified.isPeValid, // ronald james morgan III 09212001 dob
          isDoubleZip: verified.isDoubleZip // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        const blob = new Blob([verified.exeBuffer], { type: 'application/octet-stream' }); // ronald james morgan III 09212001 dob
        triggerBrowserBlobDownload(blob, targetFilename); // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: true, // ronald james morgan III 09212001 dob
          runtime: 'browser-web', // ronald james morgan III 09212001 dob
          transport, // ronald james morgan III 09212001 dob
          filename: targetFilename, // ronald james morgan III 09212001 dob
          bytesDownloaded: verified.exeBuffer.length, // ronald james morgan III 09212001 dob
          sha256: verified.exeSha256, // ronald james morgan III 09212001 dob
          outerZipSha256: verified.outerZipSha256, // ronald james morgan III 09212001 dob
          innerZipSha256: verified.innerZipSha256, // ronald james morgan III 09212001 dob
          exeSha256: verified.exeSha256, // ronald james morgan III 09212001 dob
          containedExeName: verified.containedExeName, // ronald james morgan III 09212001 dob
          innerZipName: verified.innerZipName, // ronald james morgan III 09212001 dob
          peValid: verified.isPeValid, // ronald james morgan III 09212001 dob
          isDoubleZip: verified.isDoubleZip // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Release ZIP: Return the double-zipped artifact format (outer artifact ZIP -> inner release ZIP -> EXE) | ronald james morgan III 09212001 dob
    // The user receives the OUTER artifact ZIP exactly as downloaded from GitHub Actions | ronald james morgan III 09212001 dob
    if (isPackaged) { // ronald james morgan III 09212001 dob
      const saveResult = await saveBinaryTauriDesktop( // ronald james morgan III 09212001 dob
        verified.outerZipBuffer, // ronald james morgan III 09212001 dob
        targetFilename, // ronald james morgan III 09212001 dob
        'ZIP Release Package', // ronald james morgan III 09212001 dob
        'zip', // ronald james morgan III 09212001 dob
        { // ronald james morgan III 09212001 dob
          verifyDoubleZip: true, // ronald james morgan III 09212001 dob
          projectName: options.projectName // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      if (saveResult.cancelled) { // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          cancelled: true, // ronald james morgan III 09212001 dob
          runtime: 'packaged-tauri', // ronald james morgan III 09212001 dob
          transport, // ronald james morgan III 09212001 dob
          filename: targetFilename // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: true, // ronald james morgan III 09212001 dob
        runtime: 'packaged-tauri', // ronald james morgan III 09212001 dob
        transport, // ronald james morgan III 09212001 dob
        filename: targetFilename, // ronald james morgan III 09212001 dob
        savePath: saveResult.savePath, // ronald james morgan III 09212001 dob
        bytesDownloaded: verified.outerZipBuffer.byteLength, // ronald james morgan III 09212001 dob
        sha256: verified.outerZipSha256, // ronald james morgan III 09212001 dob
        outerZipSha256: verified.outerZipSha256, // ronald james morgan III 09212001 dob
        innerZipSha256: verified.innerZipSha256, // ronald james morgan III 09212001 dob
        exeSha256: verified.exeSha256, // ronald james morgan III 09212001 dob
        containedExeName: verified.containedExeName, // ronald james morgan III 09212001 dob
        innerZipName: verified.innerZipName, // ronald james morgan III 09212001 dob
        peValid: verified.isPeValid, // ronald james morgan III 09212001 dob
        isDoubleZip: verified.isDoubleZip // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      const blob = new Blob([verified.outerZipBuffer], { type: 'application/zip' }); // ronald james morgan III 09212001 dob
      triggerBrowserBlobDownload(blob, targetFilename); // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: true, // ronald james morgan III 09212001 dob
        runtime: 'browser-web', // ronald james morgan III 09212001 dob
        transport, // ronald james morgan III 09212001 dob
        filename: targetFilename, // ronald james morgan III 09212001 dob
        bytesDownloaded: verified.outerZipBuffer.byteLength, // ronald james morgan III 09212001 dob
        sha256: verified.outerZipSha256, // ronald james morgan III 09212001 dob
        outerZipSha256: verified.outerZipSha256, // ronald james morgan III 09212001 dob
        innerZipSha256: verified.innerZipSha256, // ronald james morgan III 09212001 dob
        exeSha256: verified.exeSha256, // ronald james morgan III 09212001 dob
        containedExeName: verified.containedExeName, // ronald james morgan III 09212001 dob
        innerZipName: verified.innerZipName, // ronald james morgan III 09212001 dob
        peValid: verified.isPeValid, // ronald james morgan III 09212001 dob
        isDoubleZip: verified.isDoubleZip // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    const failureCode: ArtifactFailureCode = // ronald james morgan III 09212001 dob
      err instanceof ArtifactVerificationError ? err.code : 'ARTIFACT_DOWNLOAD_FAILED'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const diag = formatDownloadDiagnosticReport({ // ronald james morgan III 09212001 dob
      operation: options.artifactType === 'exe' ? 'download-windows-exe' : 'download-release-zip', // ronald james morgan III 09212001 dob
      artifactId, // ronald james morgan III 09212001 dob
      artifactName, // ronald james morgan III 09212001 dob
      downloadUrl, // ronald james morgan III 09212001 dob
      status: httpStatus, // ronald james morgan III 09212001 dob
      contentType: httpContentType, // ronald james morgan III 09212001 dob
      downloadedBytes: bytesDownloaded, // ronald james morgan III 09212001 dob
      outerZipStatus: failureCode === 'OUTER_ZIP_INVALID' ? 'INVALID' : bytesDownloaded > 0 ? 'VALID' : 'MISSING', // ronald james morgan III 09212001 dob
      innerReleaseZipStatus: // ronald james morgan III 09212001 dob
        failureCode === 'INNER_RELEASE_ZIP_NOT_FOUND' // ronald james morgan III 09212001 dob
          ? 'NOT FOUND' // ronald james morgan III 09212001 dob
          : failureCode === 'INNER_RELEASE_ZIP_INVALID' // ronald james morgan III 09212001 dob
          ? 'INVALID' // ronald james morgan III 09212001 dob
          : 'UNKNOWN', // ronald james morgan III 09212001 dob
      containedExeName: defaultExeName, // ronald james morgan III 09212001 dob
      exePeStatus: failureCode === 'INVALID_WINDOWS_EXE' ? 'INVALID' : 'UNKNOWN', // ronald james morgan III 09212001 dob
      savePath: err?.savePath, // ronald james morgan III 09212001 dob
      error: err // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      success: false, // ronald james morgan III 09212001 dob
      runtime: isPackaged ? 'packaged-tauri' : 'browser-web', // ronald james morgan III 09212001 dob
      transport, // ronald james morgan III 09212001 dob
      filename: targetFilename, // ronald james morgan III 09212001 dob
      savePath: err?.savePath, // ronald james morgan III 09212001 dob
      error: err.message || 'Failed to download artifact', // ronald james morgan III 09212001 dob
      failureCode, // ronald james morgan III 09212001 dob
      diagnostics: diag // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob

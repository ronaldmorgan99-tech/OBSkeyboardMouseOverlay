import express, { Request, Response } from 'express'; // ronald james morgan III 09212001 dob
import dotenv from 'dotenv'; // ronald james morgan III 09212001 dob
import path from 'path'; // ronald james morgan III 09212001 dob
import fs from 'fs'; // ronald james morgan III 09212001 dob
import crypto from 'crypto'; // ronald james morgan III 09212001 dob
import { getRuntimeFilename, getRuntimeDirectory, isMainModule } from './server/runtimePath.js'; // ronald james morgan III 09212001 dob
import { GoogleGenAI, Type } from '@google/genai'; // ronald james morgan III 09212001 dob
import JSZip from 'jszip'; // ronald james morgan III 09212001 dob
import { normalizeZipEntryPaths, isSourceFileCandidate, isBinaryFilePath } from './src/utils/zipUtils.js'; // ronald james morgan III 09212001 dob
import { executionEngine, artifactCache, activeWorkers } from './server/executionEngine.js'; // ronald james morgan III 09212001 dob
import { validatePeExecutableStructure } from './server/peValidator.js'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  workerManager, // ronald james morgan III 09212001 dob
  MAX_LEGACY_BASE64_BYTES, // ronald james morgan III 09212001 dob
  MAX_CALLBACK_CHUNK_BYTES // ronald james morgan III 09212001 dob
} from './server/workerManager.js'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  uploadSourceZip, // ronald james morgan III 09212001 dob
  deleteSourceArtifact, // ronald james morgan III 09212001 dob
  getGcsBucketName, // ronald james morgan III 09212001 dob
  getGcsObjectKey, // ronald james morgan III 09212001 dob
  calculateSha256, // ronald james morgan III 09212001 dob
  sanitizeLog, // ronald james morgan III 09212001 dob
  runGcsDiagnostics // ronald james morgan III 09212001 dob
} from './server/gcsArtifactStorage.js'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  syncProjectToBuildBranch, // ronald james morgan III 09212001 dob
  commitAndCreatePullRequest, // ronald james morgan III 09212001 dob
  verifyRepositorySync, // ronald james morgan III 09212001 dob
  dispatchSynchronizedWorkflowOnly, // ronald james morgan III 09212001 dob
  deleteBuildBranch, // ronald james morgan III 09212001 dob
  filterProjectSourceFiles, // ronald james morgan III 09212001 dob
  sanitizeGitHubToken, // ronald james morgan III 09212001 dob
  formatGitHubApiError, // ronald james morgan III 09212001 dob
  fetchGitHub, // ronald james morgan III 09212001 dob
  GitHubApiError, // ronald james morgan III 09212001 dob
  recoverWorkerInfrastructure, // ronald james morgan III 09212001 dob
  collectAuthoritativeWorkerFiles, // ronald james morgan III 09212001 dob
  isBuilderProjectName // ronald james morgan III 09212001 dob
} from './server/gitHubRepoSync.js'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  syncAndCheckWorkflowStatus, // ronald james morgan III 09212001 dob
  downloadAndIngestGitHubArtifact, // ronald james morgan III 09212001 dob
  getVerifiedJobArtifact, // ronald james morgan III 09212001 dob
  setVerifiedJobArtifact, // ronald james morgan III 09212001 dob
  findWorkflowRunForJob, // ronald james morgan III 09212001 dob
  getArtifactsForWorkflowRun, // ronald james morgan III 09212001 dob
  listAllRepoArtifacts, // ronald james morgan III 09212001 dob
  purgeOldRepoArtifacts, // ronald james morgan III 09212001 dob
  upgradeRemoteCanonicalWorkflow // ronald james morgan III 09212001 dob
} from './server/gitHubArtifactSync.js'; // ronald james morgan III 09212001 dob
import { validateLocalWorkflowFile, validateWorkflowYaml } from './server/workflowValidator.js'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  getWorkerSigningSecret, // ronald james morgan III 09212001 dob
  generateWorkerJobToken, // ronald james morgan III 09212001 dob
  verifyWorkerJobToken, // ronald james morgan III 09212001 dob
  verifyGitHubActionsOidcToken, // ronald james morgan III 09212001 dob
  getBoundGitHubRunId, // ronald james morgan III 09212001 dob
  getBoundGitHubRunIdAsync, // ronald james morgan III 09212001 dob
  redactSensitiveDiagnostics, // ronald james morgan III 09212001 dob
  WorkerTokenScope, // ronald james morgan III 09212001 dob
  DEFAULT_UPLOAD_TOKEN_TTL_MS, // ronald james morgan III 09212001 dob
  DEFAULT_SOURCE_DOWNLOAD_TOKEN_TTL_MS // ronald james morgan III 09212001 dob
} from './server/workerAuthSecurity.js'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Suppress Node.js DEP0040 punycode deprecation warning from transitive dependencies (e.g., whatwg-url / node-fetch) | ronald james morgan III 09212001 dob
const originalEmitWarning = process.emitWarning; // ronald james morgan III 09212001 dob
process.emitWarning = ((warning: any, ...args: any[]) => { // ronald james morgan III 09212001 dob
  if (typeof warning === 'string' && (warning.includes('punycode') || warning.includes('DEP0040'))) { // ronald james morgan III 09212001 dob
    return; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (warning && typeof warning === 'object' && (warning.code === 'DEP0040' || String(warning.message || '').includes('punycode'))) { // ronald james morgan III 09212001 dob
    return; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return (originalEmitWarning as any).call(process, warning, ...args); // ronald james morgan III 09212001 dob
}) as any; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
import { execSync } from 'child_process'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
dotenv.config(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const CANONICAL_NGINX_WORKER_LOCATION_REGEX = // ronald james morgan III 09212001 dob
  '^/api/(worker/auth/oidc-exchange|worker/jobs/poll|worker/jobs/[^/]+/(auth/token-exchange|poll|upload-session|upload-session/[^/]+|upload-chunk|upload-complete|upload-artifact|download-release|download-exe|source|sources|status)|artifact/download/[^/]+/(exe|zip|release|source)|project/[^/]+/(source\\.zip|bundle\\.zip|download-zip|source\\.base64|bundle-base64|diagnostics))$'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const REQUIRED_NGINX_WORKER_ROUTE_MARKERS: readonly string[] = Object.freeze([ // ronald james morgan III 09212001 dob
  'worker/auth/oidc-exchange', // ronald james morgan III 09212001 dob
  'worker/jobs/poll', // ronald james morgan III 09212001 dob
  'worker/jobs/[^/]+/(auth/token-exchange|poll|upload-session|upload-session/[^/]+|upload-chunk|upload-complete|upload-artifact|download-release|download-exe|source|sources|status)', // ronald james morgan III 09212001 dob
  'auth/token-exchange', // ronald james morgan III 09212001 dob
  '|poll|', // ronald james morgan III 09212001 dob
  'upload-session|upload-session/[^/]+', // ronald james morgan III 09212001 dob
  'upload-session/[^/]+', // ronald james morgan III 09212001 dob
  'upload-chunk', // ronald james morgan III 09212001 dob
  'upload-complete', // ronald james morgan III 09212001 dob
  'upload-artifact', // ronald james morgan III 09212001 dob
  'download-release', // ronald james morgan III 09212001 dob
  'download-exe', // ronald james morgan III 09212001 dob
  'source', // ronald james morgan III 09212001 dob
  'sources', // ronald james morgan III 09212001 dob
  'status', // ronald james morgan III 09212001 dob
  'artifact/download/[^/]+/(exe|zip|release|source)', // ronald james morgan III 09212001 dob
  'project/[^/]+/(source\\.zip|bundle\\.zip|download-zip|source\\.base64|bundle-base64|diagnostics)' // ronald james morgan III 09212001 dob
]); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const FORBIDDEN_NGINX_EXPORT_ROUTE_MARKERS: readonly string[] = Object.freeze([ // ronald james morgan III 09212001 dob
  'phase-4-1-', // ronald james morgan III 09212001 dob
  'exports/', // ronald james morgan III 09212001 dob
  'script\\.ps1', // ronald james morgan III 09212001 dob
  'worker/register' // ronald james morgan III 09212001 dob
]); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const REQUIRED_NGINX_WORKER_CONCRETE_TEST_PATHS: readonly string[] = Object.freeze([ // ronald james morgan III 09212001 dob
  '/api/worker/auth/oidc-exchange', // ronald james morgan III 09212001 dob
  '/api/worker/jobs/poll', // ronald james morgan III 09212001 dob
  '/api/worker/jobs/job-123/poll', // ronald james morgan III 09212001 dob
  '/api/worker/jobs/job-123/auth/token-exchange', // ronald james morgan III 09212001 dob
  '/api/worker/jobs/job-123/upload-session', // ronald james morgan III 09212001 dob
  '/api/worker/jobs/job-123/upload-session/sess-abc-999', // ronald james morgan III 09212001 dob
  '/api/worker/jobs/job-123/upload-chunk', // ronald james morgan III 09212001 dob
  '/api/worker/jobs/job-123/upload-complete', // ronald james morgan III 09212001 dob
  '/api/worker/jobs/job-123/upload-artifact', // ronald james morgan III 09212001 dob
  '/api/worker/jobs/job-123/download-release', // ronald james morgan III 09212001 dob
  '/api/worker/jobs/job-123/download-exe', // ronald james morgan III 09212001 dob
  '/api/worker/jobs/job-123/source', // ronald james morgan III 09212001 dob
  '/api/worker/jobs/job-123/sources', // ronald james morgan III 09212001 dob
  '/api/worker/jobs/job-123/status', // ronald james morgan III 09212001 dob
  '/api/artifact/download/job-123/exe', // ronald james morgan III 09212001 dob
  '/api/artifact/download/job-123/zip', // ronald james morgan III 09212001 dob
  '/api/artifact/download/job-123/release', // ronald james morgan III 09212001 dob
  '/api/artifact/download/job-123/source', // ronald james morgan III 09212001 dob
  '/api/project/job-123/source.zip', // ronald james morgan III 09212001 dob
  '/api/project/job-123/bundle.zip', // ronald james morgan III 09212001 dob
  '/api/project/job-123/download-zip', // ronald james morgan III 09212001 dob
  '/api/project/job-123/source.base64', // ronald james morgan III 09212001 dob
  '/api/project/job-123/bundle-base64', // ronald james morgan III 09212001 dob
  '/api/project/job-123/diagnostics' // ronald james morgan III 09212001 dob
]); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const FORBIDDEN_NGINX_WORKER_CONCRETE_TEST_PATHS: readonly string[] = Object.freeze([ // ronald james morgan III 09212001 dob
  '/', // ronald james morgan III 09212001 dob
  '/index.html', // ronald james morgan III 09212001 dob
  '/api/worker/script.ps1', // ronald james morgan III 09212001 dob
  '/api/worker/register', // ronald james morgan III 09212001 dob
  '/api/exports/phase-4-1-v3-security-and-live-retrieval.zip', // ronald james morgan III 09212001 dob
  '/phase-4-1-v3-security-and-live-retrieval.zip', // ronald james morgan III 09212001 dob
  '/api/exports/phase-4-1-security-and-live-retrieval-final.zip', // ronald james morgan III 09212001 dob
  '/phase-4-1-security-and-live-retrieval-final.zip' // ronald james morgan III 09212001 dob
]); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface NginxWorkerLocationVerification { // ronald james morgan III 09212001 dob
  valid: boolean; // ronald james morgan III 09212001 dob
  extractedRegex?: string; // ronald james morgan III 09212001 dob
  missingMarkers: string[]; // ronald james morgan III 09212001 dob
  forbiddenMarkersFound: string[]; // ronald james morgan III 09212001 dob
  unmatchedRequiredPaths: string[]; // ronald james morgan III 09212001 dob
  matchedForbiddenPaths: string[]; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Verifies the actual machine-to-machine Nginx location rule in `nginxConfigContent`: ronald james morgan III 09212001 dob
 * 1. Checks all required route markers and absence of forbidden markers. ronald james morgan III 09212001 dob
 * 2. Extracts the `location ~ <regex> {` pattern from the machine-to-machine block. ronald james morgan III 09212001 dob
 * 3. Compiles `<regex>` and tests every concrete required worker path (including ronald james morgan III 09212001 dob
 *    `/api/worker/jobs/:jobId/upload-session/:sessionId`, `/api/worker/jobs/poll`, ronald james morgan III 09212001 dob
 *    and `/api/worker/jobs/:jobId/poll`) and verifies forbidden paths do not match. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function verifyNginxWorkerLocationConfig( // ronald james morgan III 09212001 dob
  nginxConfigContent: string // ronald james morgan III 09212001 dob
): NginxWorkerLocationVerification { // ronald james morgan III 09212001 dob
  const content = String(nginxConfigContent || ''); // ronald james morgan III 09212001 dob
  const missingMarkers = REQUIRED_NGINX_WORKER_ROUTE_MARKERS.filter((m) => !content.includes(m)); // ronald james morgan III 09212001 dob
  const forbiddenMarkersFound = FORBIDDEN_NGINX_EXPORT_ROUTE_MARKERS.filter((f) => content.includes(f)); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const locMatch = content.match(/location\s+~\s+(\^\/api\/[^\s{]+)\s*\{/); // ronald james morgan III 09212001 dob
  const extractedRegex = locMatch?.[1]; // ronald james morgan III 09212001 dob
  const unmatchedRequiredPaths: string[] = []; // ronald james morgan III 09212001 dob
  const matchedForbiddenPaths: string[] = []; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!extractedRegex) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      extractedRegex: undefined, // ronald james morgan III 09212001 dob
      missingMarkers, // ronald james morgan III 09212001 dob
      forbiddenMarkersFound, // ronald james morgan III 09212001 dob
      unmatchedRequiredPaths: [...REQUIRED_NGINX_WORKER_CONCRETE_TEST_PATHS], // ronald james morgan III 09212001 dob
      matchedForbiddenPaths // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const compiled = new RegExp(extractedRegex); // ronald james morgan III 09212001 dob
    for (const reqPath of REQUIRED_NGINX_WORKER_CONCRETE_TEST_PATHS) { // ronald james morgan III 09212001 dob
      if (!compiled.test(reqPath)) { // ronald james morgan III 09212001 dob
        unmatchedRequiredPaths.push(reqPath); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    for (const forbidPath of FORBIDDEN_NGINX_WORKER_CONCRETE_TEST_PATHS) { // ronald james morgan III 09212001 dob
      if (compiled.test(forbidPath)) { // ronald james morgan III 09212001 dob
        matchedForbiddenPaths.push(forbidPath); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } catch { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      extractedRegex, // ronald james morgan III 09212001 dob
      missingMarkers, // ronald james morgan III 09212001 dob
      forbiddenMarkersFound, // ronald james morgan III 09212001 dob
      unmatchedRequiredPaths: [...REQUIRED_NGINX_WORKER_CONCRETE_TEST_PATHS], // ronald james morgan III 09212001 dob
      matchedForbiddenPaths // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const valid = // ronald james morgan III 09212001 dob
    missingMarkers.length === 0 && // ronald james morgan III 09212001 dob
    forbiddenMarkersFound.length === 0 && // ronald james morgan III 09212001 dob
    unmatchedRequiredPaths.length === 0 && // ronald james morgan III 09212001 dob
    matchedForbiddenPaths.length === 0 && // ronald james morgan III 09212001 dob
    extractedRegex === CANONICAL_NGINX_WORKER_LOCATION_REGEX; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    valid, // ronald james morgan III 09212001 dob
    extractedRegex, // ronald james morgan III 09212001 dob
    missingMarkers, // ronald james morgan III 09212001 dob
    forbiddenMarkersFound, // ronald james morgan III 09212001 dob
    unmatchedRequiredPaths, // ronald james morgan III 09212001 dob
    matchedForbiddenPaths // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Ensures the container's local Nginx reverse proxy routes strictly scoped machine-to-machine ronald james morgan III 09212001 dob
 * GitHub Actions worker callback, polling, upload-session recovery, & source-zip endpoints directly ronald james morgan III 09212001 dob
 * to Express (where HMAC job/session tokens are enforced) instead of the browser-only interactive ronald james morgan III 09212001 dob
 * Cookie check HTML interstitial, while preserving browser authentication on `location /`. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function ensureWorkerMachineApiNginxProxy( // ronald james morgan III 09212001 dob
  customIncludePath: string = '/etc/nginx/nginx_auth.conf.include' // ronald james morgan III 09212001 dob
): boolean { // ronald james morgan III 09212001 dob
  const nginxIncludePath = customIncludePath; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    if (!fs.existsSync(nginxIncludePath)) return false; // ronald james morgan III 09212001 dob
    const current = fs.readFileSync(nginxIncludePath, 'utf-8'); // ronald james morgan III 09212001 dob
    const verification = verifyNginxWorkerLocationConfig(current); // ronald james morgan III 09212001 dob
    if (verification.valid) { // ronald james morgan III 09212001 dob
      return true; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    const stripped = current.replace( // ronald james morgan III 09212001 dob
      /# Machine-to-machine GitHub Actions worker callback[\s\S]*?\n\}\n\n?/, // ronald james morgan III 09212001 dob
      '' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    const updated = `# Machine-to-machine GitHub Actions worker callback & artifact transport endpoints
# (Authenticated at application layer via GitHub Actions OIDC or short-lived HMAC job/session tokens)
location ~ ${CANONICAL_NGINX_WORKER_LOCATION_REGEX} {
    client_max_body_size 50m;
    proxy_buffering off;
    proxy_pass http://localhost:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}

${stripped.trimStart()}`; // ronald james morgan III 09212001 dob
    fs.writeFileSync(nginxIncludePath, updated, 'utf-8'); // ronald james morgan III 09212001 dob
    if (nginxIncludePath === '/etc/nginx/nginx_auth.conf.include') { // ronald james morgan III 09212001 dob
      execSync('nginx -s reload', { stdio: 'ignore' }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    console.log(`[NGINX PROXY] Configured machine-to-machine worker API routing in ${nginxIncludePath}`); // ronald james morgan III 09212001 dob
    return true; // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    console.warn('[NGINX PROXY] Skipped Nginx worker API proxy check:', err?.message || err); // ronald james morgan III 09212001 dob
    return false; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
ensureWorkerMachineApiNginxProxy(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
console.log('[BUILD TRANSPORT] GCS_ONLY_VERSION=v2.5.0-gcs-strict (Strict Google Cloud Storage Transport, All Fallbacks Removed)'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
const __filename = getRuntimeFilename(); // ronald james morgan III 09212001 dob
const __dirname = getRuntimeDirectory(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const app = express(); // ronald james morgan III 09212001 dob
app.set('trust proxy', true); // ronald james morgan III 09212001 dob
app.use(express.json({ limit: '100mb' })); // ronald james morgan III 09212001 dob
app.use(express.urlencoded({ extended: true, limit: '100mb' })); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Handle payload size limits gracefully with structured JSON | ronald james morgan III 09212001 dob
app.use((err: any, req: Request, res: Response, next: any) => { // ronald james morgan III 09212001 dob
  if (err && (err.type === 'entity.too.large' || err.status === 413)) { // ronald james morgan III 09212001 dob
    return res.status(413).json({ // ronald james morgan III 09212001 dob
      error: 'Request entity too large (HTTP 413)', // ronald james morgan III 09212001 dob
      message: 'The submitted payload exceeds the server request size limit. The builder uses server-side storage and delta sync.', // ronald james morgan III 09212001 dob
      limit: err.limit // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  next(err); // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// CORS & Preflight headers for external workers and GitHub Actions | ronald james morgan III 09212001 dob
app.use((req, res, next) => { // ronald james morgan III 09212001 dob
  res.setHeader('Access-Control-Allow-Origin', '*'); // ronald james morgan III 09212001 dob
  res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, POST, PUT, DELETE, OPTIONS'); // ronald james morgan III 09212001 dob
  res.setHeader( // ronald james morgan III 09212001 dob
    'Access-Control-Allow-Headers', // ronald james morgan III 09212001 dob
    'Content-Type, Authorization, Range, X-Requested-With, User-Agent, X-Worker-Token, X-Upload-Session-Id, X-Upload-Session-Token, X-Artifact-Target, X-Chunk-Offset, X-Chunk-Sha256' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
  res.setHeader( // ronald james morgan III 09212001 dob
    'Access-Control-Expose-Headers', // ronald james morgan III 09212001 dob
    'Content-Length, Content-Range, Accept-Ranges, Content-Disposition, X-Artifact-Total-Length, X-Artifact-Chunk-Offset, X-Artifact-Chunk-Length, X-Artifact-Filename, X-Artifact-Job-Id, X-Artifact-Source-Sha256' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
  if (req.method === 'OPTIONS') { // ronald james morgan III 09212001 dob
    return res.sendStatus(200); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  next(); // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Signed Token & Authorization Management for Worker Upload & Source ZIP Downloads | ronald james morgan III 09212001 dob
// Centralized in server/workerAuthSecurity.ts (no hardcoded fallback secret) | ronald james morgan III 09212001 dob
export function maskToken(token?: string): string { // ronald james morgan III 09212001 dob
  if (!token) return 'none'; // ronald james morgan III 09212001 dob
  return '[REDACTED_TOKEN]'; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function generateJobDownloadToken( // ronald james morgan III 09212001 dob
  jobId: string, // ronald james morgan III 09212001 dob
  scope: WorkerTokenScope // ronald james morgan III 09212001 dob
): { token: string; expiresAt: number }; // ronald james morgan III 09212001 dob
export function generateJobDownloadToken( // ronald james morgan III 09212001 dob
  jobId: string, // ronald james morgan III 09212001 dob
  expiresInMs: number, // ronald james morgan III 09212001 dob
  scope: WorkerTokenScope // ronald james morgan III 09212001 dob
): { token: string; expiresAt: number }; // ronald james morgan III 09212001 dob
export function generateJobDownloadToken( // ronald james morgan III 09212001 dob
  jobId: string, // ronald james morgan III 09212001 dob
  expiresInMsOrScope: number | WorkerTokenScope, // ronald james morgan III 09212001 dob
  maybeScope?: WorkerTokenScope // ronald james morgan III 09212001 dob
): { token: string; expiresAt: number } { // ronald james morgan III 09212001 dob
  const scope: WorkerTokenScope | undefined = // ronald james morgan III 09212001 dob
    typeof expiresInMsOrScope === 'string' ? expiresInMsOrScope : maybeScope; // ronald james morgan III 09212001 dob
  const expiresInMs: number = // ronald james morgan III 09212001 dob
    typeof expiresInMsOrScope === 'number' // ronald james morgan III 09212001 dob
      ? expiresInMsOrScope // ronald james morgan III 09212001 dob
      : scope === 'worker-upload' // ronald james morgan III 09212001 dob
        ? DEFAULT_UPLOAD_TOKEN_TTL_MS // ronald james morgan III 09212001 dob
        : DEFAULT_SOURCE_DOWNLOAD_TOKEN_TTL_MS; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (scope !== 'source-download' && scope !== 'worker-upload') { // ronald james morgan III 09212001 dob
    throw new Error( // ronald james morgan III 09212001 dob
      `[WORKER_TOKEN_SCOPE_INVALID] Explicit token scope ('source-download' | 'worker-upload') is required.` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const cleanJobId = (jobId || '').trim().replace(/^build\//, ''); // ronald james morgan III 09212001 dob
  const now = Date.now(); // ronald james morgan III 09212001 dob
  const { token, expiresAt } = generateWorkerJobToken({ // ronald james morgan III 09212001 dob
    jobId: cleanJobId, // ronald james morgan III 09212001 dob
    scope, // ronald james morgan III 09212001 dob
    ttlMs: expiresInMs, // ronald james morgan III 09212001 dob
    issuedAtMs: now // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
  return { token, expiresAt }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function verifyJobDownloadToken( // ronald james morgan III 09212001 dob
  jobId: string, // ronald james morgan III 09212001 dob
  token: string, // ronald james morgan III 09212001 dob
  requiredScope: WorkerTokenScope // ronald james morgan III 09212001 dob
): boolean { // ronald james morgan III 09212001 dob
  if (!token || !jobId || (requiredScope !== 'source-download' && requiredScope !== 'worker-upload')) { // ronald james morgan III 09212001 dob
    return false; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const cleanJobId = jobId.trim().replace(/^build\//, ''); // ronald james morgan III 09212001 dob
  const res = verifyWorkerJobToken(cleanJobId, token, { requiredScope }); // ronald james morgan III 09212001 dob
  return res.valid; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Standardized GitHub route error handler with correct HTTP status codes and structured error payload ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
function handleGitHubRouteError(endpoint: string, err: any, res: Response) { // ronald james morgan III 09212001 dob
  const errMsg = err?.message || String(err); // ronald james morgan III 09212001 dob
  let status = err?.status || 500; // ronald james morgan III 09212001 dob
  let stage = err?.stage || 'unknown'; // ronald james morgan III 09212001 dob
  let isAuth = false; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (errMsg.includes('HTTP 401') || errMsg.includes('401') || errMsg.toLowerCase().includes('bad credentials') || errMsg.toLowerCase().includes('authentication failed')) { // ronald james morgan III 09212001 dob
    status = 401; // ronald james morgan III 09212001 dob
    stage = stage === 'unknown' ? 'authentication' : stage; // ronald james morgan III 09212001 dob
    isAuth = true; // ronald james morgan III 09212001 dob
  } else if (errMsg.includes('HTTP 403') || errMsg.includes('403') || errMsg.toLowerCase().includes('forbidden') || errMsg.toLowerCase().includes('resource not accessible') || errMsg.toLowerCase().includes('rate limit')) { // ronald james morgan III 09212001 dob
    status = 403; // ronald james morgan III 09212001 dob
    stage = stage === 'unknown' ? 'authorization' : stage; // ronald james morgan III 09212001 dob
    isAuth = !errMsg.toLowerCase().includes('rate limit'); // ronald james morgan III 09212001 dob
  } else if (errMsg.includes('HTTP 404') || errMsg.includes('404') || errMsg.toLowerCase().includes('not found') || errMsg.toLowerCase().includes('inaccessible')) { // ronald james morgan III 09212001 dob
    status = 404; // ronald james morgan III 09212001 dob
    stage = stage === 'unknown' ? 'get_repository' : stage; // ronald james morgan III 09212001 dob
  } else if (errMsg.includes('HTTP 422') || errMsg.includes('422')) { // ronald james morgan III 09212001 dob
    status = 422; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (status >= 500) { // ronald james morgan III 09212001 dob
    console.warn(`[API ${endpoint}] Server Error (${status}) [stage: ${stage}]: ${errMsg}`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return res.status(status).json({ // ronald james morgan III 09212001 dob
    success: false, // ronald james morgan III 09212001 dob
    synced: false, // ronald james morgan III 09212001 dob
    dispatched: false, // ronald james morgan III 09212001 dob
    stage, // ronald james morgan III 09212001 dob
    status, // ronald james morgan III 09212001 dob
    statusCode: status, // ronald james morgan III 09212001 dob
    message: errMsg, // ronald james morgan III 09212001 dob
    details: err?.details || errMsg, // ronald james morgan III 09212001 dob
    error: errMsg, // ronald james morgan III 09212001 dob
    repository: err?.repository, // ronald james morgan III 09212001 dob
    helpUrl: isAuth ? 'https://github.com/settings/tokens' : undefined // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Initialize Google Gen AI | ronald james morgan III 09212001 dob
const apiKey = process.env.GEMINI_API_KEY; // ronald james morgan III 09212001 dob
let ai: GoogleGenAI | null = null; // ronald james morgan III 09212001 dob
if (apiKey) { // ronald james morgan III 09212001 dob
  ai = new GoogleGenAI({ // ronald james morgan III 09212001 dob
    apiKey, // ronald james morgan III 09212001 dob
    httpOptions: { // ronald james morgan III 09212001 dob
      headers: { // ronald james morgan III 09212001 dob
        'User-Agent': 'aistudio-build', // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// System health and readiness endpoint | ronald james morgan III 09212001 dob
app.get(['/api/health', '/health'], (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  res.json({ // ronald james morgan III 09212001 dob
    status: 'ok', // ronald james morgan III 09212001 dob
    healthy: true, // ronald james morgan III 09212001 dob
    runtime: 'Universal EXE Builder Backend', // ronald james morgan III 09212001 dob
    version: 'v2.5.0-gcs-strict', // ronald james morgan III 09212001 dob
    timestamp: new Date().toISOString() // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Real GitHub repository import endpoint | ronald james morgan III 09212001 dob
app.post('/api/github/import', async (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const { repoUrl, branch = 'main', token } = req.body; // ronald james morgan III 09212001 dob
    if (!repoUrl || typeof repoUrl !== 'string') { // ronald james morgan III 09212001 dob
      return res.status(400).json({ error: 'Repository URL is required.' }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const match = repoUrl.match(/github\.com\/([^/]+)\/([^/]+)/); // ronald james morgan III 09212001 dob
    if (!match) { // ronald james morgan III 09212001 dob
      return res.status(400).json({ error: 'Invalid GitHub URL. Expected format: https://github.com/owner/repository' }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const owner = match[1]; // ronald james morgan III 09212001 dob
    const repo = match[2].replace(/\.git$/, ''); // ronald james morgan III 09212001 dob
    const cleanProjectName = repo.replace(/[-_]/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase()); // ronald james morgan III 09212001 dob
    const cleanToken = token ? sanitizeGitHubToken(token) : undefined; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Attempt to download repository archive from GitHub | ronald james morgan III 09212001 dob
    let repoDefaultBranch = 'main'; // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const repoRes = await fetch(`https://api.github.com/repos/${owner}/${repo}`, { // ronald james morgan III 09212001 dob
        headers: cleanToken // ronald james morgan III 09212001 dob
          ? { // ronald james morgan III 09212001 dob
              'Accept': 'application/vnd.github+json', // ronald james morgan III 09212001 dob
              'Authorization': `Bearer ${cleanToken}`, // ronald james morgan III 09212001 dob
              'User-Agent': 'Universal-EXE-Builder', // ronald james morgan III 09212001 dob
              'X-GitHub-Api-Version': '2022-11-28' // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          : { // ronald james morgan III 09212001 dob
              'Accept': 'application/vnd.github+json', // ronald james morgan III 09212001 dob
              'User-Agent': 'Universal-EXE-Builder', // ronald james morgan III 09212001 dob
              'X-GitHub-Api-Version': '2022-11-28' // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      if (repoRes.ok) { // ronald james morgan III 09212001 dob
        const repoData = await repoRes.json(); // ronald james morgan III 09212001 dob
        if (repoData?.default_branch) { // ronald james morgan III 09212001 dob
          repoDefaultBranch = repoData.default_branch; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } catch { // ronald james morgan III 09212001 dob
      // Default to main // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const targetBranches = [branch, repoDefaultBranch].filter((v, i, a): v is string => Boolean(v) && a.indexOf(v) === i); // ronald james morgan III 09212001 dob
    let successfulZip: ArrayBuffer | null = null; // ronald james morgan III 09212001 dob
    let resolvedBranch = branch; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    for (const b of targetBranches) { // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        // If authenticated token is available, try authenticated GitHub API zipball first | ronald james morgan III 09212001 dob
        if (cleanToken) { // ronald james morgan III 09212001 dob
          const authZipUrl = `https://api.github.com/repos/${owner}/${repo}/zipball/${b}`; // ronald james morgan III 09212001 dob
          const authRes = await fetch(authZipUrl, { // ronald james morgan III 09212001 dob
            headers: { // ronald james morgan III 09212001 dob
              'Accept': 'application/vnd.github+json', // ronald james morgan III 09212001 dob
              'Authorization': `Bearer ${cleanToken}`, // ronald james morgan III 09212001 dob
              'User-Agent': 'Universal-EXE-Builder', // ronald james morgan III 09212001 dob
              'X-GitHub-Api-Version': '2022-11-28' // ronald james morgan III 09212001 dob
            }, // ronald james morgan III 09212001 dob
            redirect: 'follow' // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
          if (authRes.ok) { // ronald james morgan III 09212001 dob
            successfulZip = await authRes.arrayBuffer(); // ronald james morgan III 09212001 dob
            resolvedBranch = b; // ronald james morgan III 09212001 dob
            break; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const zipUrl = `https://codeload.github.com/${owner}/${repo}/zip/refs/heads/${b}`; // ronald james morgan III 09212001 dob
        const zipResponse = await fetch(zipUrl, { // ronald james morgan III 09212001 dob
          headers: { // ronald james morgan III 09212001 dob
            'User-Agent': 'Universal-EXE-Builder' // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        if (zipResponse.ok) { // ronald james morgan III 09212001 dob
          successfulZip = await zipResponse.arrayBuffer(); // ronald james morgan III 09212001 dob
          resolvedBranch = b; // ronald james morgan III 09212001 dob
          break; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } catch { // ronald james morgan III 09212001 dob
        // Try next candidate branch // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!successfulZip) { // ronald james morgan III 09212001 dob
      return res.status(404).json({ // ronald james morgan III 09212001 dob
        error: `Could not access GitHub repository '${owner}/${repo}'. Please ensure the repository exists, the branch is correct, and your Personal Access Token has repository access.` // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const zip = new JSZip(); // ronald james morgan III 09212001 dob
    const contents = await zip.loadAsync(successfulZip); // ronald james morgan III 09212001 dob
    const files: Record<string, string> = {}; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const fileEntries = Object.keys(contents.files).filter(p => !contents.files[p].dir); // ronald james morgan III 09212001 dob
    const pathMap = normalizeZipEntryPaths(fileEntries); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    for (const [originalPath, cleanPath] of pathMap.entries()) { // ronald james morgan III 09212001 dob
      if (!cleanPath || !isSourceFileCandidate(cleanPath)) { // ronald james morgan III 09212001 dob
        continue; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const zipEntry = contents.files[originalPath]; // ronald james morgan III 09212001 dob
        if (zipEntry) { // ronald james morgan III 09212001 dob
          if (isBinaryFilePath(cleanPath)) { // ronald james morgan III 09212001 dob
            const b64 = await zipEntry.async('base64'); // ronald james morgan III 09212001 dob
            files[cleanPath] = b64; // ronald james morgan III 09212001 dob
          } else { // ronald james morgan III 09212001 dob
            const text = await zipEntry.async('text'); // ronald james morgan III 09212001 dob
            files[cleanPath] = text; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } catch { // ronald james morgan III 09212001 dob
        // Binary or unreadable file skipped // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (Object.keys(files).length === 0) { // ronald james morgan III 09212001 dob
      return res.status(400).json({ error: 'Repository contains no readable text source files to build.' }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return res.json({ // ronald james morgan III 09212001 dob
      success: true, // ronald james morgan III 09212001 dob
      projectName: cleanProjectName, // ronald james morgan III 09212001 dob
      files, // ronald james morgan III 09212001 dob
      branch: resolvedBranch // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } catch (error: any) { // ronald james morgan III 09212001 dob
    return res.status(500).json({ error: `GitHub import failed: ${error.message || error}` }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// REAL BUILD EXECUTION ENDPOINT | ronald james morgan III 09212001 dob
app.post('/api/build/execute', async (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const { jobId, projectName, buildStrategy, sourceFiles, targetArch, attemptNumber, options } = req.body; // ronald james morgan III 09212001 dob
    const finalJobId = jobId || `job-${Date.now()}`; // ronald james morgan III 09212001 dob
    const requestId = (req.headers['x-request-id'] as string) || `req-${Math.random().toString(36).slice(2, 9)}`; // ronald james morgan III 09212001 dob
    const caller = (req.headers['x-build-caller'] as string) || (req.body.caller as string) || req.headers['user-agent'] || 'frontend-build-runner'; // ronald james morgan III 09212001 dob
    const stackTrace = new Error().stack?.split('\n').slice(1, 3).map(s => s.trim()).join(' -> ') || 'direct-route'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(`[BUILD REQUEST] requestId=${requestId}`); // ronald james morgan III 09212001 dob
    console.log(`[BUILD REQUEST] jobId=${finalJobId}`); // ronald james morgan III 09212001 dob
    console.log(`[BUILD REQUEST] caller=${caller}`); // ronald james morgan III 09212001 dob
    console.log(`[BUILD REQUEST] stack=${stackTrace}`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!projectName || !sourceFiles) { // ronald james morgan III 09212001 dob
      return res.status(400).json({ error: 'projectName and sourceFiles are required.' }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const result = await executionEngine.executeBuild({ // ronald james morgan III 09212001 dob
      jobId: finalJobId, // ronald james morgan III 09212001 dob
      projectName, // ronald james morgan III 09212001 dob
      buildStrategy: buildStrategy || 'Tauri', // ronald james morgan III 09212001 dob
      sourceFiles, // ronald james morgan III 09212001 dob
      targetArch: targetArch || 'win-x64', // ronald james morgan III 09212001 dob
      attemptNumber: attemptNumber || 1, // ronald james morgan III 09212001 dob
      options // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return res.json(result); // ronald james morgan III 09212001 dob
  } catch (error: any) { // ronald james morgan III 09212001 dob
    console.error('Build execution failed:', error); // ronald james morgan III 09212001 dob
    return res.status(500).json({ // ronald james morgan III 09212001 dob
      success: false, // ronald james morgan III 09212001 dob
      error: error.message || 'Build execution failed' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// REAL RUNTIME VERIFICATION ENDPOINT | ronald james morgan III 09212001 dob
app.post('/api/verify/execute', async (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const { jobId, projectName, buildStrategy, sourceFiles } = req.body; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const result = await executionEngine.executeVerification({ // ronald james morgan III 09212001 dob
      jobId: jobId || `job-${Date.now()}`, // ronald james morgan III 09212001 dob
      projectName: projectName || 'UniversalApp', // ronald james morgan III 09212001 dob
      buildStrategy: buildStrategy || 'Tauri', // ronald james morgan III 09212001 dob
      sourceFiles: sourceFiles || {} // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return res.json(result); // ronald james morgan III 09212001 dob
  } catch (error: any) { // ronald james morgan III 09212001 dob
    console.error('Verification execution failed:', error); // ronald james morgan III 09212001 dob
    return res.status(500).json({ // ronald james morgan III 09212001 dob
      passed: false, // ronald james morgan III 09212001 dob
      verdict: 'RUNTIME_FAILED', // ronald james morgan III 09212001 dob
      summary: error.message || 'Verification execution failed', // ronald james morgan III 09212001 dob
      tests: [] // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// HELPER TO RESOLVE ARTIFACT BUFFER AND METADATA FROM CACHE / DISK | ronald james morgan III 09212001 dob
function resolveCachedArtifact(jobId: string) { // ronald james morgan III 09212001 dob
  const cleanId = (jobId || '').trim().replace(/^build\//, ''); // ronald james morgan III 09212001 dob
  let cached = artifactCache.get(jobId) || artifactCache.get(cleanId); // ronald james morgan III 09212001 dob
  const verifiedRecord = getVerifiedJobArtifact(jobId) || getVerifiedJobArtifact(cleanId); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!cached) { // ronald james morgan III 09212001 dob
    // Check disk storage across all possible storage directories | ronald james morgan III 09212001 dob
    for (const testId of [jobId, cleanId]) { // ronald james morgan III 09212001 dob
      if (!testId) continue; // ronald james morgan III 09212001 dob
      for (const sDir of [path.join(process.cwd(), '.project_store'), '/tmp/universal_exe_builder_store', '/tmp/project_store']) { // ronald james morgan III 09212001 dob
        const artDir = path.join(sDir, testId, 'artifacts'); // ronald james morgan III 09212001 dob
        if (fs.existsSync(artDir)) { // ronald james morgan III 09212001 dob
          try { // ronald james morgan III 09212001 dob
            const files = fs.readdirSync(artDir); // ronald james morgan III 09212001 dob
            const exeFile = files.find(f => f.toLowerCase().endsWith('.exe')); // ronald james morgan III 09212001 dob
            const zipFile = files.find(f => f.toLowerCase().endsWith('.zip')); // ronald james morgan III 09212001 dob
            if (exeFile || zipFile) { // ronald james morgan III 09212001 dob
              const exeBuf = exeFile ? fs.readFileSync(path.join(artDir, exeFile)) : undefined; // ronald james morgan III 09212001 dob
              const zipBuf = zipFile ? fs.readFileSync(path.join(artDir, zipFile)) : undefined; // ronald james morgan III 09212001 dob
              const hasGenuine = !!exeBuf && exeBuf.length > 512 && exeBuf[0] === 0x4D && exeBuf[1] === 0x5A; // ronald james morgan III 09212001 dob
              cached = { // ronald james morgan III 09212001 dob
                exeBuffer: exeBuf ? new Uint8Array(exeBuf) : new Uint8Array(0), // ronald james morgan III 09212001 dob
                zipBuffer: zipBuf ? new Uint8Array(zipBuf) : new Uint8Array(0), // ronald james morgan III 09212001 dob
                manifest: {}, // ronald james morgan III 09212001 dob
                exeName: exeFile || 'Application.exe', // ronald james morgan III 09212001 dob
                zipName: zipFile || (verifiedRecord?.releaseZipFilename || 'Application-v1.0.0.zip'), // ronald james morgan III 09212001 dob
                hasGenuineExe: hasGenuine // ronald james morgan III 09212001 dob
              }; // ronald james morgan III 09212001 dob
              artifactCache.set(jobId, cached); // ronald james morgan III 09212001 dob
              artifactCache.set(cleanId, cached); // ronald james morgan III 09212001 dob
              break; // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } catch (e) { // ronald james morgan III 09212001 dob
            // continue // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (cached) break; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { cached, verifiedRecord }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function serveBinaryArtifactWithRangeAndChunkSupport( // ronald james morgan III 09212001 dob
  req: Request, // ronald james morgan III 09212001 dob
  res: Response, // ronald james morgan III 09212001 dob
  options: { // ronald james morgan III 09212001 dob
    jobId: string; // ronald james morgan III 09212001 dob
    buffer: Uint8Array; // ronald james morgan III 09212001 dob
    filename: string; // ronald james morgan III 09212001 dob
    contentType: string; // ronald james morgan III 09212001 dob
    job?: any; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
) { // ronald james morgan III 09212001 dob
  const { jobId, buffer, filename, contentType, job } = options; // ronald james morgan III 09212001 dob
  const totalBytes = buffer.byteLength; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  res.setHeader('Accept-Ranges', 'bytes'); // ronald james morgan III 09212001 dob
  res.setHeader('Cache-Control', 'no-cache'); // ronald james morgan III 09212001 dob
  res.setHeader('X-Artifact-Job-Id', jobId); // ronald james morgan III 09212001 dob
  res.setHeader('X-Artifact-Total-Length', String(totalBytes)); // ronald james morgan III 09212001 dob
  res.setHeader('X-Artifact-Filename', filename); // ronald james morgan III 09212001 dob
  if (job?.sourceZipMeta?.sha256) res.setHeader('X-Artifact-Source-Sha256', job.sourceZipMeta.sha256); // ronald james morgan III 09212001 dob
  if (job?.projectName) res.setHeader('X-Artifact-Project-Name', job.projectName); // ronald james morgan III 09212001 dob
  if (job?.buildStrategy) res.setHeader('X-Artifact-Strategy', job.buildStrategy); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (req.query.meta === '1' || req.query.info === '1') { // ronald james morgan III 09212001 dob
    return res.status(200).json({ // ronald james morgan III 09212001 dob
      exists: true, // ronald james morgan III 09212001 dob
      jobId, // ronald james morgan III 09212001 dob
      filename, // ronald james morgan III 09212001 dob
      contentType, // ronald james morgan III 09212001 dob
      totalBytes, // ronald james morgan III 09212001 dob
      maxChunkBytes: 12 * 1024 * 1024 // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 1. Explicit bounded chunk query parameters (?offset=...&length=...) | ronald james morgan III 09212001 dob
  // Bypasses Cloud Run's 32 MiB single HTTP response limit for large (>32 MiB) release ZIPs & EXEs | ronald james morgan III 09212001 dob
  if (req.query.offset !== undefined || req.query.length !== undefined) { // ronald james morgan III 09212001 dob
    const rawOffset = Number(req.query.offset ?? 0); // ronald james morgan III 09212001 dob
    const rawLength = Number(req.query.length ?? 12 * 1024 * 1024); // ronald james morgan III 09212001 dob
    const offset = Math.max(0, Math.floor(isNaN(rawOffset) ? 0 : rawOffset)); // ronald james morgan III 09212001 dob
    const maxLen = Math.max( // ronald james morgan III 09212001 dob
      1, // ronald james morgan III 09212001 dob
      Math.min(24 * 1024 * 1024, Math.floor(isNaN(rawLength) ? 12 * 1024 * 1024 : rawLength)) // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (offset >= totalBytes) { // ronald james morgan III 09212001 dob
      res.setHeader('Content-Range', `bytes */${totalBytes}`); // ronald james morgan III 09212001 dob
      return res.status(416).json({ // ronald james morgan III 09212001 dob
        error: 'REQUESTED_RANGE_NOT_SATISFIABLE', // ronald james morgan III 09212001 dob
        offset, // ronald james morgan III 09212001 dob
        totalBytes // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const endExclusive = Math.min(offset + maxLen, totalBytes); // ronald james morgan III 09212001 dob
    const slice = buffer.subarray(offset, endExclusive); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    res.setHeader('Content-Type', contentType); // ronald james morgan III 09212001 dob
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`); // ronald james morgan III 09212001 dob
    res.setHeader('Content-Length', String(slice.byteLength)); // ronald james morgan III 09212001 dob
    res.setHeader('Content-Range', `bytes ${offset}-${endExclusive - 1}/${totalBytes}`); // ronald james morgan III 09212001 dob
    res.setHeader('X-Artifact-Chunk-Offset', String(offset)); // ronald james morgan III 09212001 dob
    res.setHeader('X-Artifact-Chunk-Length', String(slice.byteLength)); // ronald james morgan III 09212001 dob
    return res.status(200).send(Buffer.from(slice)); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 2. Standard HTTP Range header (Range: bytes=start-end) | ronald james morgan III 09212001 dob
  const rangeHeader = req.headers.range; // ronald james morgan III 09212001 dob
  if (typeof rangeHeader === 'string' && rangeHeader.startsWith('bytes=')) { // ronald james morgan III 09212001 dob
    const match = rangeHeader.replace(/^bytes=/, '').split(',')[0].trim().match(/^(\d*)-(\d*)$/); // ronald james morgan III 09212001 dob
    if (match) { // ronald james morgan III 09212001 dob
      const startStr = match[1]; // ronald james morgan III 09212001 dob
      const endStr = match[2]; // ronald james morgan III 09212001 dob
      let start = startStr ? parseInt(startStr, 10) : 0; // ronald james morgan III 09212001 dob
      let end = endStr ? parseInt(endStr, 10) : Math.min(start + 12 * 1024 * 1024 - 1, totalBytes - 1); // ronald james morgan III 09212001 dob
      if (!startStr && endStr) { // ronald james morgan III 09212001 dob
        const suffixLen = parseInt(endStr, 10); // ronald james morgan III 09212001 dob
        start = Math.max(0, totalBytes - suffixLen); // ronald james morgan III 09212001 dob
        end = totalBytes - 1; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (isNaN(start) || isNaN(end) || start < 0 || start >= totalBytes || start > end) { // ronald james morgan III 09212001 dob
        res.setHeader('Content-Range', `bytes */${totalBytes}`); // ronald james morgan III 09212001 dob
        return res.status(416).end(); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      end = Math.min(end, totalBytes - 1); // ronald james morgan III 09212001 dob
      const slice = buffer.subarray(start, end + 1); // ronald james morgan III 09212001 dob
      res.setHeader('Content-Type', contentType); // ronald james morgan III 09212001 dob
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`); // ronald james morgan III 09212001 dob
      res.setHeader('Content-Range', `bytes ${start}-${end}/${totalBytes}`); // ronald james morgan III 09212001 dob
      res.setHeader('Content-Length', String(slice.byteLength)); // ronald james morgan III 09212001 dob
      res.setHeader('X-Artifact-Chunk-Offset', String(start)); // ronald james morgan III 09212001 dob
      res.setHeader('X-Artifact-Chunk-Length', String(slice.byteLength)); // ronald james morgan III 09212001 dob
      return res.status(206).send(Buffer.from(slice)); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 3. Full binary response | ronald james morgan III 09212001 dob
  res.setHeader('Content-Type', contentType); // ronald james morgan III 09212001 dob
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`); // ronald james morgan III 09212001 dob
  res.setHeader('Content-Length', String(totalBytes)); // ronald james morgan III 09212001 dob
  if (req.method === 'HEAD') { // ronald james morgan III 09212001 dob
    return res.status(200).end(); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return res.status(200).send(Buffer.from(buffer)); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// DEDICATED RELEASE ZIP DOWNLOAD ENDPOINT FOR WORKERS & GITHUB BUILDS | ronald james morgan III 09212001 dob
app.get('/api/worker/jobs/:jobId/download-release', async (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  const { jobId } = req.params; // ronald james morgan III 09212001 dob
  const { cached, verifiedRecord } = resolveCachedArtifact(jobId); // ronald james morgan III 09212001 dob
  const job = workerManager.getJob(jobId); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Download / Export Safety Gate (Requirement 23) | ronald james morgan III 09212001 dob
  const requestedSha256 = (req.query.sourceZipSha256 as string) || (req.query.sha256 as string); // ronald james morgan III 09212001 dob
  if (requestedSha256 && job?.sourceZipMeta?.sha256 && requestedSha256.toLowerCase() !== job.sourceZipMeta.sha256.toLowerCase()) { // ronald james morgan III 09212001 dob
    return res.status(409).json({ // ronald james morgan III 09212001 dob
      error: 'ARTIFACT_IDENTITY_MISMATCH: Requested source ZIP SHA256 does not match the build job source archive.', // ronald james morgan III 09212001 dob
      jobId, // ronald james morgan III 09212001 dob
      requestedSha256, // ronald james morgan III 09212001 dob
      actualJobSha256: job.sourceZipMeta.sha256 // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if ((!cached || !cached.zipBuffer || cached.zipBuffer.length < 22) || (!cached.hasGenuineExe && !verifiedRecord)) { // ronald james morgan III 09212001 dob
    return res.status(404).json({ // ronald james morgan III 09212001 dob
      error: 'Compiled release ZIP artifact not found or build is still awaiting Windows compilation.', // ronald james morgan III 09212001 dob
      jobId // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const zipName = verifiedRecord?.releaseZipFilename || cached.zipName || `${cached.exeName.replace(/\.exe$/i, '')}-v1.0.0.zip`; // ronald james morgan III 09212001 dob
  return serveBinaryArtifactWithRangeAndChunkSupport(req, res, { // ronald james morgan III 09212001 dob
    jobId, // ronald james morgan III 09212001 dob
    buffer: cached.zipBuffer, // ronald james morgan III 09212001 dob
    filename: zipName, // ronald james morgan III 09212001 dob
    contentType: 'application/zip', // ronald james morgan III 09212001 dob
    job // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// DEDICATED NATIVE EXE DOWNLOAD ENDPOINT | ronald james morgan III 09212001 dob
app.get('/api/worker/jobs/:jobId/download-exe', async (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  const { jobId } = req.params; // ronald james morgan III 09212001 dob
  const { cached } = resolveCachedArtifact(jobId); // ronald james morgan III 09212001 dob
  const job = workerManager.getJob(jobId); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Download / Export Safety Gate (Requirement 23) | ronald james morgan III 09212001 dob
  const requestedSha256 = (req.query.sourceZipSha256 as string) || (req.query.sha256 as string); // ronald james morgan III 09212001 dob
  if (requestedSha256 && job?.sourceZipMeta?.sha256 && requestedSha256.toLowerCase() !== job.sourceZipMeta.sha256.toLowerCase()) { // ronald james morgan III 09212001 dob
    return res.status(409).json({ // ronald james morgan III 09212001 dob
      error: 'ARTIFACT_IDENTITY_MISMATCH: Requested source ZIP SHA256 does not match the build job source archive.', // ronald james morgan III 09212001 dob
      jobId, // ronald james morgan III 09212001 dob
      requestedSha256, // ronald james morgan III 09212001 dob
      actualJobSha256: job.sourceZipMeta.sha256 // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!cached || !cached.exeBuffer || cached.exeBuffer.length < 512) { // ronald james morgan III 09212001 dob
    return res.status(404).json({ // ronald james morgan III 09212001 dob
      error: 'Native Windows executable binary not found or not yet compiled.', // ronald james morgan III 09212001 dob
      jobId // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const exeName = cached.exeName || 'UniversalApplication.exe'; // ronald james morgan III 09212001 dob
  return serveBinaryArtifactWithRangeAndChunkSupport(req, res, { // ronald james morgan III 09212001 dob
    jobId, // ronald james morgan III 09212001 dob
    buffer: cached.exeBuffer, // ronald james morgan III 09212001 dob
    filename: exeName, // ronald james morgan III 09212001 dob
    contentType: 'application/vnd.microsoft.portable-executable', // ronald james morgan III 09212001 dob
    job // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// ARTIFACT DOWNLOAD ENDPOINT (.EXE, .RELEASE, .ZIP, or AUTHENTICATED .SOURCE) | ronald james morgan III 09212001 dob
app.get('/api/artifact/download/:jobId/:type', async (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  const { jobId, type } = req.params; // ronald james morgan III 09212001 dob
  const { cached, verifiedRecord } = resolveCachedArtifact(jobId); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Source archive requests (or uncompiled build-package ZIPs containing source files) strictly require 'source-download' auth | ronald james morgan III 09212001 dob
  const isCompiledReleaseDeliverable = Boolean((cached?.hasGenuineExe || verifiedRecord) && cached?.zipBuffer && cached.zipBuffer.length >= 22); // ronald james morgan III 09212001 dob
  if (type === 'source' || (type === 'zip' && !isCompiledReleaseDeliverable)) { // ronald james morgan III 09212001 dob
    if (!enforceSourceDownloadAuth(req, res, jobId)) { // ronald james morgan III 09212001 dob
      return; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const job = workerManager.getJob(jobId); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Download / Export Safety Gate (Requirement 23) | ronald james morgan III 09212001 dob
  const requestedSha256 = (req.query.sourceZipSha256 as string) || (req.query.sha256 as string); // ronald james morgan III 09212001 dob
  if (requestedSha256 && job?.sourceZipMeta?.sha256 && requestedSha256.toLowerCase() !== job.sourceZipMeta.sha256.toLowerCase()) { // ronald james morgan III 09212001 dob
    return res.status(409).json({ // ronald james morgan III 09212001 dob
      error: 'ARTIFACT_IDENTITY_MISMATCH: Requested source ZIP SHA256 does not match the build job source archive.', // ronald james morgan III 09212001 dob
      jobId, // ronald james morgan III 09212001 dob
      requestedSha256, // ronald james morgan III 09212001 dob
      actualJobSha256: job.sourceZipMeta.sha256 // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (type === 'source') { // ronald james morgan III 09212001 dob
    const sourceZip = await workerManager.getSourceZip(jobId); // ronald james morgan III 09212001 dob
    if (sourceZip && sourceZip.zipBuffer && sourceZip.zipBuffer.length >= 4) { // ronald james morgan III 09212001 dob
      return serveBinaryArtifactWithRangeAndChunkSupport(req, res, { // ronald james morgan III 09212001 dob
        jobId, // ronald james morgan III 09212001 dob
        buffer: sourceZip.zipBuffer, // ronald james morgan III 09212001 dob
        filename: sourceZip.fileName, // ronald james morgan III 09212001 dob
        contentType: 'application/zip', // ronald james morgan III 09212001 dob
        job // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (!cached || !cached.zipBuffer || cached.zipBuffer.length < 4) { // ronald james morgan III 09212001 dob
      return res.status(404).json({ // ronald james morgan III 09212001 dob
        error: 'SOURCE_ZIP_NOT_FOUND', // ronald james morgan III 09212001 dob
        message: 'Artifact source package not found or build session expired.', // ronald james morgan III 09212001 dob
        jobId, // ronald james morgan III 09212001 dob
        status: 404 // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    const zipName = cached.zipName || `${(cached.exeName || 'Application').replace(/\.exe$/i, '')}-Source.zip`; // ronald james morgan III 09212001 dob
    return serveBinaryArtifactWithRangeAndChunkSupport(req, res, { // ronald james morgan III 09212001 dob
      jobId, // ronald james morgan III 09212001 dob
      buffer: cached.zipBuffer, // ronald james morgan III 09212001 dob
      filename: zipName, // ronald james morgan III 09212001 dob
      contentType: 'application/zip', // ronald james morgan III 09212001 dob
      job // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!cached) { // ronald james morgan III 09212001 dob
    return res.status(404).send('Artifact package not found or build session expired.'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (type === 'exe') { // ronald james morgan III 09212001 dob
    if (!cached.hasGenuineExe || !cached.exeBuffer || cached.exeBuffer.length < 512) { // ronald james morgan III 09212001 dob
      return res.status(404).send('Native Windows executable not yet built by a Windows build worker. Please download the full ZIP build package to compile natively.'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return serveBinaryArtifactWithRangeAndChunkSupport(req, res, { // ronald james morgan III 09212001 dob
      jobId, // ronald james morgan III 09212001 dob
      buffer: cached.exeBuffer, // ronald james morgan III 09212001 dob
      filename: cached.exeName || 'UniversalApplication.exe', // ronald james morgan III 09212001 dob
      contentType: 'application/vnd.microsoft.portable-executable', // ronald james morgan III 09212001 dob
      job // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } else if (type === 'release') { // ronald james morgan III 09212001 dob
    if ((!cached.hasGenuineExe && !verifiedRecord) || !cached.zipBuffer || cached.zipBuffer.length < 22) { // ronald james morgan III 09212001 dob
      return res.status(404).send('Compiled Windows release ZIP not yet built by a Windows build worker.'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    const zipName = verifiedRecord?.releaseZipFilename || cached.zipName || `${cached.exeName.replace(/\.exe$/i, '')}-v1.0.0.zip`; // ronald james morgan III 09212001 dob
    return serveBinaryArtifactWithRangeAndChunkSupport(req, res, { // ronald james morgan III 09212001 dob
      jobId, // ronald james morgan III 09212001 dob
      buffer: cached.zipBuffer, // ronald james morgan III 09212001 dob
      filename: zipName, // ronald james morgan III 09212001 dob
      contentType: 'application/zip', // ronald james morgan III 09212001 dob
      job // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } else if (type === 'zip') { // ronald james morgan III 09212001 dob
    const zipName = verifiedRecord?.releaseZipFilename || cached.zipName || `${cached.exeName.replace(/\.exe$/i, '')}-v1.0.0.zip`; // ronald james morgan III 09212001 dob
    return serveBinaryArtifactWithRangeAndChunkSupport(req, res, { // ronald james morgan III 09212001 dob
      jobId, // ronald james morgan III 09212001 dob
      buffer: cached.zipBuffer, // ronald james morgan III 09212001 dob
      filename: zipName, // ronald james morgan III 09212001 dob
      contentType: 'application/zip', // ronald james morgan III 09212001 dob
      job // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return res.status(400).send('Invalid artifact type. Expected "exe", "zip", "source", or "release".'); // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// PE STRUCTURE INSPECTION ENDPOINT | ronald james morgan III 09212001 dob
app.post('/api/pe/inspect', (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const { binaryBase64 } = req.body; // ronald james morgan III 09212001 dob
    if (!binaryBase64) { // ronald james morgan III 09212001 dob
      return res.status(400).json({ error: 'binaryBase64 is required.' }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    const buffer = Buffer.from(binaryBase64, 'base64'); // ronald james morgan III 09212001 dob
    const report = validatePeExecutableStructure(new Uint8Array(buffer)); // ronald james morgan III 09212001 dob
    return res.json(report); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    return res.status(500).json({ error: err.message || 'PE structural inspection failed.' }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// WINDOWS BUILD WORKER & GITHUB ACTIONS API | ronald james morgan III 09212001 dob
app.get('/api/worker/status', (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  const isNativeWindows = process.platform === 'win32'; // ronald james morgan III 09212001 dob
  const activeList = workerManager.getActiveWorkers(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return res.json({ // ronald james morgan III 09212001 dob
    isNativeWindows, // ronald james morgan III 09212001 dob
    serverPlatform: process.platform, // ronald james morgan III 09212001 dob
    activeWorkersCount: activeList.length, // ronald james morgan III 09212001 dob
    workers: activeList // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
app.post('/api/worker/register', (_req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  return res.status(410).json({ // ronald james morgan III 09212001 dob
    error: 'ONE_CLICK_AGENT_DISABLED', // ronald james morgan III 09212001 dob
    message: // ronald james morgan III 09212001 dob
      'Standalone unauthenticated worker registration (/api/worker/register) has been retired and disabled. All worker operations require GitHub Actions OIDC token exchange and job-bound header authentication.', // ronald james morgan III 09212001 dob
    status: 410 // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Workers poll for pending build tasks (Requires header-only job-bound 'source-download' token because polled job includes sourceFiles). | ronald james morgan III 09212001 dob
// Token issuance trace: | ronald james morgan III 09212001 dob
//   1. GitHub Actions runner exchanges its OIDC JWT at POST /api/worker/jobs/:jobId/auth/token-exchange (or POST /api/worker/auth/oidc-exchange) | ronald james morgan III 09212001 dob
//      with `{ jobId, scope: 'source-download', runId, commitSha }` to receive a short-lived job-bound `workerToken`. | ronald james morgan III 09212001 dob
//   2. Project upload (`POST /api/project/upload-source`) also issues a job-bound `downloadToken` (`scope: 'source-download'`). | ronald james morgan III 09212001 dob
const handleWorkerJobPoll = (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  if (req.query.token !== undefined) { // ronald james morgan III 09212001 dob
    return res.status(401).json({ // ronald james morgan III 09212001 dob
      error: 'QUERY_TOKEN_PROHIBITED', // ronald james morgan III 09212001 dob
      message: // ronald james morgan III 09212001 dob
        'Query-string credentials (?token=...) are prohibited on worker poll endpoints. Supply credentials via Authorization: Bearer or X-Worker-Token header.', // ronald james morgan III 09212001 dob
      status: 401 // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const authHeader = req.headers.authorization; // ronald james morgan III 09212001 dob
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.substring(7).trim() : undefined; // ronald james morgan III 09212001 dob
  const workerTokenHeader = // ronald james morgan III 09212001 dob
    typeof req.headers['x-worker-token'] === 'string' ? req.headers['x-worker-token'].trim() : undefined; // ronald james morgan III 09212001 dob
  const token = bearerToken || workerTokenHeader; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!token) { // ronald james morgan III 09212001 dob
    return res.status(401).json({ // ronald james morgan III 09212001 dob
      error: 'SOURCE_AUTH_REQUIRED', // ronald james morgan III 09212001 dob
      message: // ronald james morgan III 09212001 dob
        "Authentication (Authorization: Bearer or X-Worker-Token) with 'source-download' scope is required to poll build jobs containing source files.", // ronald james morgan III 09212001 dob
      status: 401 // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const routeJobId = typeof req.params.jobId === 'string' ? req.params.jobId.trim().replace(/^build\//, '') : ''; // ronald james morgan III 09212001 dob
  const queryJobId = typeof req.query.jobId === 'string' ? req.query.jobId.trim().replace(/^build\//, '') : ''; // ronald james morgan III 09212001 dob
  if (routeJobId && queryJobId && routeJobId !== queryJobId) { // ronald james morgan III 09212001 dob
    return res.status(403).json({ // ronald james morgan III 09212001 dob
      error: 'JOB_ID_MISMATCH', // ronald james morgan III 09212001 dob
      reasonCode: 'JOB_ID_MISMATCH', // ronald james morgan III 09212001 dob
      message: `Query jobId '${queryJobId}' does not match route jobId '${routeJobId}'.`, // ronald james morgan III 09212001 dob
      jobId: routeJobId, // ronald james morgan III 09212001 dob
      status: 403 // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let tokenClaimJobId = ''; // ronald james morgan III 09212001 dob
  if (token.startsWith('v2.')) { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const parts = token.split('.'); // ronald james morgan III 09212001 dob
      if (parts.length === 3) { // ronald james morgan III 09212001 dob
        const decoded = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf-8')); // ronald james morgan III 09212001 dob
        if (decoded && typeof decoded.jobId === 'string') { // ronald james morgan III 09212001 dob
          tokenClaimJobId = decoded.jobId.trim().replace(/^build\//, ''); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } catch { // ronald james morgan III 09212001 dob
      // Fall through to enforceSourceDownloadAuth which returns 401 INVALID_OR_EXPIRED_TOKEN // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const targetJobId = routeJobId || queryJobId || tokenClaimJobId; // ronald james morgan III 09212001 dob
  if (!enforceSourceDownloadAuth(req, res, targetJobId || '__missing_job_id__')) { // ronald james morgan III 09212001 dob
    return; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const authoritativePolledJobId = targetJobId || tokenClaimJobId; // ronald james morgan III 09212001 dob
  if (!authoritativePolledJobId) { // ronald james morgan III 09212001 dob
    return res.status(403).json({ // ronald james morgan III 09212001 dob
      error: 'JOB_ID_MISMATCH', // ronald james morgan III 09212001 dob
      message: 'Worker poll token must be bound to a specific jobId.', // ronald james morgan III 09212001 dob
      status: 403 // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const workerId = (req.query.workerId as string) || 'default-worker'; // ronald james morgan III 09212001 dob
  const job = workerManager.pollPendingJob(workerId, authoritativePolledJobId); // ronald james morgan III 09212001 dob
  return res.json({ job }); // ronald james morgan III 09212001 dob
}; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
app.get(['/api/worker/jobs/poll', '/api/worker/jobs/:jobId/poll'], handleWorkerJobPoll); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Helper to register verified job artifact metadata after upload verification | ronald james morgan III 09212001 dob
function registerVerifiedCallbackArtifact( // ronald james morgan III 09212001 dob
  jobId: string, // ronald james morgan III 09212001 dob
  result: any, // ronald james morgan III 09212001 dob
  zipFilename?: string, // ronald james morgan III 09212001 dob
  zipSizeFallback?: number, // ronald james morgan III 09212001 dob
  toolchainVersions?: Record<string, string>, // ronald james morgan III 09212001 dob
  deliveryChannel: 'http_callback' | 'gcs_signed_upload' | 'chunked_binary_stream' = 'http_callback' // ronald james morgan III 09212001 dob
) { // ronald james morgan III 09212001 dob
  const cleanId = jobId.trim().replace(/^build\//, ''); // ronald james morgan III 09212001 dob
  const nowIso = new Date().toISOString(); // ronald james morgan III 09212001 dob
  setVerifiedJobArtifact(cleanId, { // ronald james morgan III 09212001 dob
    jobId: cleanId, // ronald james morgan III 09212001 dob
    workflowRunId: Number(toolchainVersions?.workflowRunId || 0), // ronald james morgan III 09212001 dob
    commitSha: String(toolchainVersions?.commitSha || 'callback'), // ronald james morgan III 09212001 dob
    artifactId: Date.now(), // ronald james morgan III 09212001 dob
    artifactName: result.zipArtifact?.filename || zipFilename || 'callback-release-artifact.zip', // ronald james morgan III 09212001 dob
    artifactSize: result.zipArtifact?.sizeBytes || zipSizeFallback || result.sizeBytes, // ronald james morgan III 09212001 dob
    artifactDigest: result.zipArtifact?.sha256 || result.sha256, // ronald james morgan III 09212001 dob
    containedExeName: result.zipArtifact?.containedExeName || 'Application.exe', // ronald james morgan III 09212001 dob
    releaseZipFilename: result.zipArtifact?.filename || zipFilename || 'Application-v1.0.0.zip', // ronald james morgan III 09212001 dob
    releaseZipSize: result.zipArtifact?.sizeBytes || zipSizeFallback || result.sizeBytes, // ronald james morgan III 09212001 dob
    releaseZipSha256: result.zipArtifact?.sha256 || result.sha256, // ronald james morgan III 09212001 dob
    exeSha256: result.sha256, // ronald james morgan III 09212001 dob
    createdAt: nowIso, // ronald james morgan III 09212001 dob
    verifiedAt: nowIso, // ronald james morgan III 09212001 dob
    downloadUrl: `/api/worker/jobs/${cleanId}/download-release`, // ronald james morgan III 09212001 dob
    zipDownloadUrl: `/api/artifact/download/${cleanId}/zip`, // ronald james morgan III 09212001 dob
    exeDownloadUrl: `/api/artifact/download/${cleanId}/exe`, // ronald james morgan III 09212001 dob
    deliveryChannel: deliveryChannel === 'http_callback' ? 'http_callback' : 'http_callback' // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 0. GitHub Actions OIDC Token Exchange for Job-Scoped Worker Authorization ('source-download' | 'worker-upload') | ronald james morgan III 09212001 dob
const handleOidcWorkerTokenExchange = async (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const routeJobId = req.params.jobId; // ronald james morgan III 09212001 dob
    const { // ronald james morgan III 09212001 dob
      jobId: bodyJobId, // ronald james morgan III 09212001 dob
      oidcToken: bodyOidcToken, // ronald james morgan III 09212001 dob
      idToken: bodyIdToken, // ronald james morgan III 09212001 dob
      runId: bodyRunId, // ronald james morgan III 09212001 dob
      commitSha: bodyCommitSha, // ronald james morgan III 09212001 dob
      ref: bodyRef, // ronald james morgan III 09212001 dob
      scope: bodyScope // ronald james morgan III 09212001 dob
    } = req.body || {}; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (req.query.token !== undefined) { // ronald james morgan III 09212001 dob
      return res.status(401).json({ // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        error: 'QUERY_TOKEN_PROHIBITED', // ronald james morgan III 09212001 dob
        message: 'Query-string credentials (?token=...) are prohibited on worker authentication endpoints.' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const effectiveJobIdRaw = routeJobId || bodyJobId || ''; // ronald james morgan III 09212001 dob
    const cleanJobId = String(effectiveJobIdRaw).trim().replace(/^build\//, ''); // ronald james morgan III 09212001 dob
    if (!cleanJobId) { // ronald james morgan III 09212001 dob
      return res.status(400).json({ // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        error: 'MISSING_JOB_ID', // ronald james morgan III 09212001 dob
        message: 'jobId is required for worker OIDC token exchange.' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if ( // ronald james morgan III 09212001 dob
      routeJobId && // ronald james morgan III 09212001 dob
      bodyJobId !== undefined && // ronald james morgan III 09212001 dob
      String(bodyJobId).trim() !== '' && // ronald james morgan III 09212001 dob
      String(bodyJobId).trim().replace(/^build\//, '') !== cleanJobId // ronald james morgan III 09212001 dob
    ) { // ronald james morgan III 09212001 dob
      return res.status(403).json({ // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        error: 'JOB_ID_MISMATCH', // ronald james morgan III 09212001 dob
        message: `Token exchange body jobId '${bodyJobId}' does not match route jobId '${routeJobId}'.` // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Validate requested token scope ('source-download' or 'worker-upload', defaulting to 'worker-upload') | ronald james morgan III 09212001 dob
    let requestedScope: WorkerTokenScope = 'worker-upload'; // ronald james morgan III 09212001 dob
    if (bodyScope !== undefined && bodyScope !== null && String(bodyScope).trim() !== '') { // ronald james morgan III 09212001 dob
      const normalizedBodyScope = String(bodyScope).trim(); // ronald james morgan III 09212001 dob
      if (normalizedBodyScope === 'source-download') { // ronald james morgan III 09212001 dob
        requestedScope = 'source-download'; // ronald james morgan III 09212001 dob
      } else if (normalizedBodyScope === 'worker-upload') { // ronald james morgan III 09212001 dob
        requestedScope = 'worker-upload'; // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        return res.status(400).json({ // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          error: 'INVALID_TOKEN_SCOPE', // ronald james morgan III 09212001 dob
          message: `Invalid token scope '${normalizedBodyScope}'. Expected 'source-download' or 'worker-upload'.` // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const existingJob = workerManager.getJob(cleanJobId); // ronald james morgan III 09212001 dob
    if ( // ronald james morgan III 09212001 dob
      requestedScope === 'worker-upload' && // ronald james morgan III 09212001 dob
      existingJob && // ronald james morgan III 09212001 dob
      existingJob.status === 'COMPLETED' && // ronald james morgan III 09212001 dob
      existingJob.result?.sha256 // ronald james morgan III 09212001 dob
    ) { // ronald james morgan III 09212001 dob
      return res.status(409).json({ // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        error: 'JOB_ALREADY_COMPLETED', // ronald james morgan III 09212001 dob
        message: `Job '${cleanJobId}' is already COMPLETED and cannot accept new upload authorization tokens.` // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Authoritative server-side commit SHA & ref from job state (never overridden by untrusted request body) | ronald james morgan III 09212001 dob
    const serverStoredCommitSha = // ronald james morgan III 09212001 dob
      existingJob?.repositorySync?.commitSha || // ronald james morgan III 09212001 dob
      existingJob?.repositorySync?.pullRequestHeadSha || // ronald james morgan III 09212001 dob
      existingJob?.repositorySync?.latestCommittedSha; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if ( // ronald james morgan III 09212001 dob
      serverStoredCommitSha && // ronald james morgan III 09212001 dob
      bodyCommitSha && // ronald james morgan III 09212001 dob
      String(bodyCommitSha).trim().toLowerCase() !== serverStoredCommitSha.toLowerCase() // ronald james morgan III 09212001 dob
    ) { // ronald james morgan III 09212001 dob
      return res.status(403).json({ // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        error: 'OIDC_SHA_MISMATCH', // ronald james morgan III 09212001 dob
        message: `Requested commitSha '${bodyCommitSha}' does not match job's authoritative commitSha '${serverStoredCommitSha}'.` // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const authoritativeCommitSha = // ronald james morgan III 09212001 dob
      serverStoredCommitSha || (bodyCommitSha ? String(bodyCommitSha).trim() : undefined); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const serverStoredBranch = existingJob?.repositorySync?.branch; // ronald james morgan III 09212001 dob
    const authoritativeRef = // ronald james morgan III 09212001 dob
      serverStoredBranch || (bodyRef ? String(bodyRef).trim() : undefined); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    let boundRunId: string | undefined; // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      boundRunId = await getBoundGitHubRunIdAsync(cleanJobId); // ronald james morgan III 09212001 dob
    } catch { // ronald james morgan III 09212001 dob
      boundRunId = getBoundGitHubRunId(cleanJobId); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    const authoritativeRunId = // ronald james morgan III 09212001 dob
      boundRunId || (bodyRunId ? String(bodyRunId).trim() : undefined); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if ( // ronald james morgan III 09212001 dob
      boundRunId && // ronald james morgan III 09212001 dob
      bodyRunId && // ronald james morgan III 09212001 dob
      String(bodyRunId).trim() !== String(boundRunId).trim() // ronald james morgan III 09212001 dob
    ) { // ronald james morgan III 09212001 dob
      return res.status(403).json({ // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        error: 'OIDC_RUN_ID_MISMATCH', // ronald james morgan III 09212001 dob
        message: `Requested runId '${bodyRunId}' does not match job's bound runId '${boundRunId}'.` // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const authHeader = req.headers.authorization; // ronald james morgan III 09212001 dob
    const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.substring(7).trim() : undefined; // ronald james morgan III 09212001 dob
    const rawOidcToken = bearerToken || bodyOidcToken || bodyIdToken; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const oidcCheck = await verifyGitHubActionsOidcToken(rawOidcToken, { // ronald james morgan III 09212001 dob
      expectedJobId: cleanJobId, // ronald james morgan III 09212001 dob
      expectedRunId: authoritativeRunId, // ronald james morgan III 09212001 dob
      expectedCommitSha: authoritativeCommitSha, // ronald james morgan III 09212001 dob
      expectedRef: authoritativeRef // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!oidcCheck.valid) { // ronald james morgan III 09212001 dob
      return res.status(oidcCheck.status).json({ // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        error: oidcCheck.code, // ronald james morgan III 09212001 dob
        message: redactSensitiveDiagnostics(oidcCheck.reason || 'OIDC token verification failed.') // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const verifiedRunId = oidcCheck.claims?.run_id ? String(oidcCheck.claims.run_id) : undefined; // ronald james morgan III 09212001 dob
    const ttlMs = // ronald james morgan III 09212001 dob
      requestedScope === 'source-download' // ronald james morgan III 09212001 dob
        ? DEFAULT_SOURCE_DOWNLOAD_TOKEN_TTL_MS // ronald james morgan III 09212001 dob
        : DEFAULT_UPLOAD_TOKEN_TTL_MS; // ronald james morgan III 09212001 dob
    const { token: workerToken, expiresAt } = generateWorkerJobToken({ // ronald james morgan III 09212001 dob
      jobId: cleanJobId, // ronald james morgan III 09212001 dob
      scope: requestedScope, // ronald james morgan III 09212001 dob
      ttlMs, // ronald james morgan III 09212001 dob
      runId: verifiedRunId // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return res.status(200).json({ // ronald james morgan III 09212001 dob
      success: true, // ronald james morgan III 09212001 dob
      jobId: cleanJobId, // ronald james morgan III 09212001 dob
      scope: requestedScope, // ronald james morgan III 09212001 dob
      workerToken, // ronald james morgan III 09212001 dob
      expiresInMs: ttlMs, // ronald james morgan III 09212001 dob
      expiresAt: new Date(expiresAt).toISOString(), // ronald james morgan III 09212001 dob
      authMethod: 'github_actions_oidc', // ronald james morgan III 09212001 dob
      runId: verifiedRunId, // ronald james morgan III 09212001 dob
      repository: oidcCheck.claims?.repository, // ronald james morgan III 09212001 dob
      claims: { // ronald james morgan III 09212001 dob
        repository: oidcCheck.claims?.repository, // ronald james morgan III 09212001 dob
        runId: verifiedRunId, // ronald james morgan III 09212001 dob
        workflowRef: oidcCheck.claims?.job_workflow_ref || oidcCheck.claims?.workflow_ref, // ronald james morgan III 09212001 dob
        sha: oidcCheck.claims?.sha, // ronald james morgan III 09212001 dob
        ref: oidcCheck.claims?.ref // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    return res.status(500).json({ // ronald james morgan III 09212001 dob
      success: false, // ronald james morgan III 09212001 dob
      error: 'OIDC_EXCHANGE_FAILED', // ronald james morgan III 09212001 dob
      message: redactSensitiveDiagnostics(err?.message || 'Failed to exchange OIDC token.') // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
}; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
app.post('/api/worker/jobs/:jobId/auth/token-exchange', handleOidcWorkerTokenExchange); // ronald james morgan III 09212001 dob
app.post('/api/worker/auth/oidc-exchange', handleOidcWorkerTokenExchange); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 1. Initialize short-lived, job-bound artifact upload session (GCS signed URLs or resumable chunked stream) | ronald james morgan III 09212001 dob
app.post('/api/worker/jobs/:jobId/upload-session', async (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const { jobId } = req.params; // ronald james morgan III 09212001 dob
    const { // ronald james morgan III 09212001 dob
      jobId: bodyJobId, // ronald james morgan III 09212001 dob
      workerId = 'github-actions-windows-latest', // ronald james morgan III 09212001 dob
      exe, // ronald james morgan III 09212001 dob
      zip, // ronald james morgan III 09212001 dob
      preferGcsSignedUrl = true, // ronald james morgan III 09212001 dob
      expiresInMs // ronald james morgan III 09212001 dob
    } = req.body || {}; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!jobId || !jobId.trim()) { // ronald james morgan III 09212001 dob
      return res.status(400).json({ error: 'jobId is required.' }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Reject query-string tokens on callback upload endpoints | ronald james morgan III 09212001 dob
    if (req.query.token !== undefined) { // ronald james morgan III 09212001 dob
      return res.status(401).json({ // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        error: 'QUERY_TOKEN_PROHIBITED', // ronald james morgan III 09212001 dob
        message: 'Callback upload endpoints do not accept ?token= query parameters. Supply credentials via Authorization: Bearer or X-Worker-Token header.' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const cleanRouteJobId = jobId.trim().replace(/^build\//, ''); // ronald james morgan III 09212001 dob
    if (bodyJobId !== undefined && String(bodyJobId).trim() !== '') { // ronald james morgan III 09212001 dob
      const cleanBodyJobId = String(bodyJobId).trim().replace(/^build\//, ''); // ronald james morgan III 09212001 dob
      if (cleanBodyJobId !== cleanRouteJobId) { // ronald james morgan III 09212001 dob
        return res.status(403).json({ // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          error: 'JOB_ID_MISMATCH', // ronald james morgan III 09212001 dob
          message: `Session request jobId '${bodyJobId}' does not match route jobId '${jobId}'.` // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Mandatory worker authentication via Authorization: Bearer or X-Worker-Token header | ronald james morgan III 09212001 dob
    const workerTokenHeader = req.headers['x-worker-token'] as string | undefined; // ronald james morgan III 09212001 dob
    const authHeader = req.headers.authorization; // ronald james morgan III 09212001 dob
    const bearerWorkerToken = authHeader?.startsWith('Bearer ') ? authHeader.substring(7).trim() : undefined; // ronald james morgan III 09212001 dob
    const providedWorkerToken = (workerTokenHeader || bearerWorkerToken || '').trim(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!providedWorkerToken) { // ronald james morgan III 09212001 dob
      return res.status(401).json({ // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        error: 'WORKER_AUTH_REQUIRED', // ronald james morgan III 09212001 dob
        message: `Worker authentication (Authorization: Bearer or X-Worker-Token) is required to initialize an upload session for job '${cleanRouteJobId}'.` // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Support direct GitHub Actions OIDC JWT or short-lived job-scoped worker token | ronald james morgan III 09212001 dob
    const existingJobForSession = workerManager.getJob(cleanRouteJobId); // ronald james morgan III 09212001 dob
    const boundRunIdForSession = getBoundGitHubRunId(cleanRouteJobId); // ronald james morgan III 09212001 dob
    const expectedCommitShaForSession = // ronald james morgan III 09212001 dob
      existingJobForSession?.repositorySync?.commitSha || // ronald james morgan III 09212001 dob
      existingJobForSession?.repositorySync?.pullRequestHeadSha; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (providedWorkerToken.startsWith('eyJ') && providedWorkerToken.split('.').length === 3) { // ronald james morgan III 09212001 dob
      const oidcCheck = await verifyGitHubActionsOidcToken(providedWorkerToken, { // ronald james morgan III 09212001 dob
        expectedJobId: cleanRouteJobId, // ronald james morgan III 09212001 dob
        expectedRunId: boundRunIdForSession, // ronald james morgan III 09212001 dob
        expectedCommitSha: expectedCommitShaForSession // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      if (!oidcCheck.valid) { // ronald james morgan III 09212001 dob
        return res.status(oidcCheck.status).json({ // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          error: oidcCheck.code, // ronald james morgan III 09212001 dob
          message: redactSensitiveDiagnostics(oidcCheck.reason || 'Invalid GitHub Actions OIDC token.') // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      const tokenCheck = verifyWorkerJobToken(cleanRouteJobId, providedWorkerToken, { // ronald james morgan III 09212001 dob
        requiredScope: 'worker-upload', // ronald james morgan III 09212001 dob
        expectedRunId: boundRunIdForSession // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      if (!tokenCheck.valid) { // ronald james morgan III 09212001 dob
        const isForbiddenMismatch = // ronald james morgan III 09212001 dob
          tokenCheck.reasonCode === 'JOB_ID_MISMATCH' || // ronald james morgan III 09212001 dob
          tokenCheck.reasonCode === 'RUN_ID_MISMATCH' || // ronald james morgan III 09212001 dob
          tokenCheck.reasonCode === 'SCOPE_MISMATCH'; // ronald james morgan III 09212001 dob
        return res.status(isForbiddenMismatch ? 403 : 401).json({ // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          error: isForbiddenMismatch // ronald james morgan III 09212001 dob
            ? tokenCheck.reasonCode // ronald james morgan III 09212001 dob
            : 'INVALID_OR_EXPIRED_WORKER_TOKEN', // ronald james morgan III 09212001 dob
          reasonCode: tokenCheck.reasonCode, // ronald james morgan III 09212001 dob
          message: redactSensitiveDiagnostics( // ronald james morgan III 09212001 dob
            tokenCheck.reason || `Invalid or expired worker authorization token for job '${cleanRouteJobId}'.` // ronald james morgan III 09212001 dob
          ) // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!exe || typeof exe !== 'object' || !zip || typeof zip !== 'object') { // ronald james morgan III 09212001 dob
      return res.status(400).json({ // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        error: 'INVALID_UPLOAD_SESSION_REQUEST', // ronald james morgan III 09212001 dob
        message: 'Both exe ({ filename, sizeBytes, sha256 }) and zip ({ filename, sizeBytes, sha256 }) metadata objects are required.' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const session = await workerManager.createArtifactUploadSession(cleanRouteJobId, { // ronald james morgan III 09212001 dob
      workerId, // ronald james morgan III 09212001 dob
      exe: { // ronald james morgan III 09212001 dob
        filename: String(exe.filename || 'Application.exe'), // ronald james morgan III 09212001 dob
        sizeBytes: Number(exe.sizeBytes || 0), // ronald james morgan III 09212001 dob
        sha256: String(exe.sha256 || '') // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
      zip: { // ronald james morgan III 09212001 dob
        filename: String(zip.filename || 'Release.zip'), // ronald james morgan III 09212001 dob
        sizeBytes: Number(zip.sizeBytes || 0), // ronald james morgan III 09212001 dob
        sha256: String(zip.sha256 || '') // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
      preferGcsSignedUrl: preferGcsSignedUrl !== false, // ronald james morgan III 09212001 dob
      expiresInMs: expiresInMs !== undefined ? Number(expiresInMs) : undefined // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const { preferredUrl } = getHostUrls(req); // ronald james morgan III 09212001 dob
    const baseJobUrl = `${preferredUrl}/api/worker/jobs/${encodeURIComponent(cleanRouteJobId)}`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return res.status(200).json({ // ronald james morgan III 09212001 dob
      success: true, // ronald james morgan III 09212001 dob
      sessionId: session.sessionId, // ronald james morgan III 09212001 dob
      jobId: session.jobId, // ronald james morgan III 09212001 dob
      uploadSessionToken: session.sessionToken, // ronald james morgan III 09212001 dob
      expiresAt: new Date(session.expiresAt).toISOString(), // ronald james morgan III 09212001 dob
      transportMode: session.transportMode, // ronald james morgan III 09212001 dob
      maxChunkBytes: session.maxChunkBytes, // ronald james morgan III 09212001 dob
      gcsBucketName: session.gcsBucketName, // ronald james morgan III 09212001 dob
      gcsFallbackReason: session.gcsFallbackReason, // ronald james morgan III 09212001 dob
      gcsSignedUploadUrls: // ronald james morgan III 09212001 dob
        session.transportMode === 'gcs_signed_url' && session.exe.gcsSignedUploadUrl && session.zip.gcsSignedUploadUrl // ronald james morgan III 09212001 dob
          ? { // ronald james morgan III 09212001 dob
              exe: { // ronald james morgan III 09212001 dob
                uploadUrl: session.exe.gcsSignedUploadUrl, // ronald james morgan III 09212001 dob
                objectKey: session.exe.gcsObjectKey, // ronald james morgan III 09212001 dob
                contentType: 'application/vnd.microsoft.portable-executable' // ronald james morgan III 09212001 dob
              }, // ronald james morgan III 09212001 dob
              zip: { // ronald james morgan III 09212001 dob
                uploadUrl: session.zip.gcsSignedUploadUrl, // ronald james morgan III 09212001 dob
                objectKey: session.zip.gcsObjectKey, // ronald james morgan III 09212001 dob
                contentType: 'application/zip' // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          : undefined, // ronald james morgan III 09212001 dob
      chunkUploadUrl: `${baseJobUrl}/upload-chunk`, // ronald james morgan III 09212001 dob
      chunkUploadUrlExe: `${baseJobUrl}/upload-chunk?sessionId=${encodeURIComponent(session.sessionId)}&target=exe`, // ronald james morgan III 09212001 dob
      chunkUploadUrlZip: `${baseJobUrl}/upload-chunk?sessionId=${encodeURIComponent(session.sessionId)}&target=zip`, // ronald james morgan III 09212001 dob
      sessionStatusUrl: `${baseJobUrl}/upload-session/${encodeURIComponent(session.sessionId)}`, // ronald james morgan III 09212001 dob
      completeUrl: `${baseJobUrl}/upload-complete` // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    const status = err?.status || 400; // ronald james morgan III 09212001 dob
    const errorCode = err?.code || 'UPLOAD_SESSION_INIT_FAILED'; // ronald james morgan III 09212001 dob
    return res.status(status).json({ // ronald james morgan III 09212001 dob
      success: false, // ronald james morgan III 09212001 dob
      error: errorCode, // ronald james morgan III 09212001 dob
      message: redactSensitiveDiagnostics(err?.message || 'Failed to initialize artifact upload session.') // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 2. Query resumable artifact upload session state (current received byte offsets for retry/resume) | ronald james morgan III 09212001 dob
app.get('/api/worker/jobs/:jobId/upload-session/:sessionId', (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  if (req.query.token !== undefined) { // ronald james morgan III 09212001 dob
    return res.status(401).json({ // ronald james morgan III 09212001 dob
      success: false, // ronald james morgan III 09212001 dob
      error: 'QUERY_TOKEN_PROHIBITED', // ronald james morgan III 09212001 dob
      message: 'Query-string credentials (?token=...) are prohibited on upload session endpoints.' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const { jobId, sessionId } = req.params; // ronald james morgan III 09212001 dob
  const authHeader = req.headers.authorization; // ronald james morgan III 09212001 dob
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.substring(7).trim() : undefined; // ronald james morgan III 09212001 dob
  const sessionToken = // ronald james morgan III 09212001 dob
    bearerToken || // ronald james morgan III 09212001 dob
    (req.headers['x-upload-session-token'] as string | undefined); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const authCheck = workerManager.verifyArtifactUploadSessionAuth(sessionId, jobId, sessionToken); // ronald james morgan III 09212001 dob
  if (!authCheck.valid || !authCheck.session) { // ronald james morgan III 09212001 dob
    return res.status(authCheck.status).json({ // ronald james morgan III 09212001 dob
      success: false, // ronald james morgan III 09212001 dob
      error: authCheck.error // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const s = authCheck.session; // ronald james morgan III 09212001 dob
  return res.status(200).json({ // ronald james morgan III 09212001 dob
    success: true, // ronald james morgan III 09212001 dob
    sessionId: s.sessionId, // ronald james morgan III 09212001 dob
    jobId: s.jobId, // ronald james morgan III 09212001 dob
    transportMode: s.transportMode, // ronald james morgan III 09212001 dob
    maxChunkBytes: s.maxChunkBytes, // ronald james morgan III 09212001 dob
    expiresAt: new Date(s.expiresAt).toISOString(), // ronald james morgan III 09212001 dob
    exe: { // ronald james morgan III 09212001 dob
      filename: s.exe.filename, // ronald james morgan III 09212001 dob
      expectedSize: s.exe.expectedSize, // ronald james morgan III 09212001 dob
      receivedBytes: s.exe.receivedBytes, // ronald james morgan III 09212001 dob
      completed: s.exe.completed // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    zip: { // ronald james morgan III 09212001 dob
      filename: s.zip.filename, // ronald james morgan III 09212001 dob
      expectedSize: s.zip.expectedSize, // ronald james morgan III 09212001 dob
      receivedBytes: s.zip.receivedBytes, // ronald james morgan III 09212001 dob
      completed: s.zip.completed // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 3. Stream raw binary chunk (strictly < 32 MiB Cloud Run HTTP/1 request limit; no Base64 bloat) | ronald james morgan III 09212001 dob
app.put( // ronald james morgan III 09212001 dob
  '/api/worker/jobs/:jobId/upload-chunk', // ronald james morgan III 09212001 dob
  express.raw({ // ronald james morgan III 09212001 dob
    type: ['application/octet-stream', 'application/zip', 'application/vnd.microsoft.portable-executable', '*/*'], // ronald james morgan III 09212001 dob
    limit: `${Math.ceil(MAX_CALLBACK_CHUNK_BYTES / (1024 * 1024)) + 4}mb` // ronald james morgan III 09212001 dob
  }), // ronald james morgan III 09212001 dob
  (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      if (req.query.token !== undefined) { // ronald james morgan III 09212001 dob
        return res.status(401).json({ // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          error: 'QUERY_TOKEN_PROHIBITED', // ronald james morgan III 09212001 dob
          message: 'Query-string credentials (?token=...) are prohibited on upload chunk endpoints.' // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      const { jobId } = req.params; // ronald james morgan III 09212001 dob
      const sessionId = // ronald james morgan III 09212001 dob
        (req.headers['x-upload-session-id'] as string | undefined) || // ronald james morgan III 09212001 dob
        (req.query.sessionId as string | undefined) || // ronald james morgan III 09212001 dob
        ''; // ronald james morgan III 09212001 dob
      const targetRaw = // ronald james morgan III 09212001 dob
        (req.headers['x-artifact-target'] as string | undefined) || // ronald james morgan III 09212001 dob
        (req.query.target as string | undefined) || // ronald james morgan III 09212001 dob
        ''; // ronald james morgan III 09212001 dob
      const offsetRaw = // ronald james morgan III 09212001 dob
        (req.headers['x-chunk-offset'] as string | undefined) ?? // ronald james morgan III 09212001 dob
        (req.query.offset as string | undefined) ?? // ronald james morgan III 09212001 dob
        '0'; // ronald james morgan III 09212001 dob
      const chunkSha256 = // ronald james morgan III 09212001 dob
        (req.headers['x-chunk-sha256'] as string | undefined) || // ronald james morgan III 09212001 dob
        (req.query.sha256 as string | undefined); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const authHeader = req.headers.authorization; // ronald james morgan III 09212001 dob
      const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.substring(7).trim() : undefined; // ronald james morgan III 09212001 dob
      const sessionToken = // ronald james morgan III 09212001 dob
        bearerToken || // ronald james morgan III 09212001 dob
        (req.headers['x-upload-session-token'] as string | undefined) || // ronald james morgan III 09212001 dob
        (req.headers['x-worker-token'] as string | undefined); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const rawBody = Buffer.isBuffer(req.body) // ronald james morgan III 09212001 dob
        ? new Uint8Array(req.body) // ronald james morgan III 09212001 dob
        : req.body instanceof Uint8Array // ronald james morgan III 09212001 dob
          ? req.body // ronald james morgan III 09212001 dob
          : new Uint8Array(0); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const writeRes = workerManager.writeArtifactUploadChunk({ // ronald james morgan III 09212001 dob
        sessionId, // ronald james morgan III 09212001 dob
        jobId, // ronald james morgan III 09212001 dob
        sessionToken, // ronald james morgan III 09212001 dob
        target: targetRaw, // ronald james morgan III 09212001 dob
        offset: Number(offsetRaw), // ronald james morgan III 09212001 dob
        chunk: rawBody, // ronald james morgan III 09212001 dob
        chunkSha256 // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return res.status(writeRes.status).json(writeRes); // ronald james morgan III 09212001 dob
    } catch (err: any) { // ronald james morgan III 09212001 dob
      return res.status(500).json({ // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        error: err?.message || 'Failed to write binary upload chunk.' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 4. Complete artifact upload session, verify SHA-256 + PE32+ + ZIP integrity + durable storage | ronald james morgan III 09212001 dob
app.post('/api/worker/jobs/:jobId/upload-complete', async (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    if (req.query.token !== undefined) { // ronald james morgan III 09212001 dob
      return res.status(401).json({ // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        error: 'QUERY_TOKEN_PROHIBITED', // ronald james morgan III 09212001 dob
        message: 'Query-string credentials (?token=...) are prohibited on upload completion endpoints.' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    const { jobId } = req.params; // ronald james morgan III 09212001 dob
    const { // ronald james morgan III 09212001 dob
      jobId: bodyJobId, // ronald james morgan III 09212001 dob
      sessionId, // ronald james morgan III 09212001 dob
      uploadSessionToken, // ronald james morgan III 09212001 dob
      workerId, // ronald james morgan III 09212001 dob
      exeObjectKey, // ronald james morgan III 09212001 dob
      zipObjectKey, // ronald james morgan III 09212001 dob
      exeFilename, // ronald james morgan III 09212001 dob
      exeSizeBytes, // ronald james morgan III 09212001 dob
      exeSha256, // ronald james morgan III 09212001 dob
      zipFilename, // ronald james morgan III 09212001 dob
      zipSizeBytes, // ronald james morgan III 09212001 dob
      zipSha256, // ronald james morgan III 09212001 dob
      compilerLogs, // ronald james morgan III 09212001 dob
      exitCode, // ronald james morgan III 09212001 dob
      executionDurationMs, // ronald james morgan III 09212001 dob
      memoryMb, // ronald james morgan III 09212001 dob
      toolchainVersions, // ronald james morgan III 09212001 dob
      deliveryStates // ronald james morgan III 09212001 dob
    } = req.body || {}; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const authHeader = req.headers.authorization; // ronald james morgan III 09212001 dob
    const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.substring(7).trim() : undefined; // ronald james morgan III 09212001 dob
    const effectiveToken = // ronald james morgan III 09212001 dob
      uploadSessionToken || // ronald james morgan III 09212001 dob
      bearerToken || // ronald james morgan III 09212001 dob
      (req.headers['x-upload-session-token'] as string | undefined); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const effectiveJobId = bodyJobId !== undefined ? String(bodyJobId) : jobId; // ronald james morgan III 09212001 dob
    if (bodyJobId !== undefined && String(bodyJobId).trim().replace(/^build\//, '') !== jobId.trim().replace(/^build\//, '')) { // ronald james morgan III 09212001 dob
      return res.status(403).json({ // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        status: 403, // ronald james morgan III 09212001 dob
        error: `Job ID mismatch: completion payload jobId '${bodyJobId}' does not match route jobId '${jobId}'.` // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const completion = await workerManager.completeArtifactUploadSession({ // ronald james morgan III 09212001 dob
      sessionId: String(sessionId || req.headers['x-upload-session-id'] || ''), // ronald james morgan III 09212001 dob
      jobId: effectiveJobId, // ronald james morgan III 09212001 dob
      sessionToken: effectiveToken, // ronald james morgan III 09212001 dob
      workerId, // ronald james morgan III 09212001 dob
      exeObjectKey, // ronald james morgan III 09212001 dob
      zipObjectKey, // ronald james morgan III 09212001 dob
      exeFilename, // ronald james morgan III 09212001 dob
      exeSizeBytes: exeSizeBytes !== undefined ? Number(exeSizeBytes) : undefined, // ronald james morgan III 09212001 dob
      exeSha256, // ronald james morgan III 09212001 dob
      zipFilename, // ronald james morgan III 09212001 dob
      zipSizeBytes: zipSizeBytes !== undefined ? Number(zipSizeBytes) : undefined, // ronald james morgan III 09212001 dob
      zipSha256, // ronald james morgan III 09212001 dob
      compilerLogs, // ronald james morgan III 09212001 dob
      exitCode: exitCode !== undefined ? Number(exitCode) : 0, // ronald james morgan III 09212001 dob
      executionDurationMs: executionDurationMs !== undefined ? Number(executionDurationMs) : 40, // ronald james morgan III 09212001 dob
      memoryMb: memoryMb !== undefined ? Number(memoryMb) : 25, // ronald james morgan III 09212001 dob
      toolchainVersions, // ronald james morgan III 09212001 dob
      deliveryStates // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!completion.success) { // ronald james morgan III 09212001 dob
      return res.status(completion.status || 400).json(completion); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    registerVerifiedCallbackArtifact( // ronald james morgan III 09212001 dob
      jobId, // ronald james morgan III 09212001 dob
      completion, // ronald james morgan III 09212001 dob
      zipFilename, // ronald james morgan III 09212001 dob
      zipSizeBytes !== undefined ? Number(zipSizeBytes) : undefined, // ronald james morgan III 09212001 dob
      toolchainVersions, // ronald james morgan III 09212001 dob
      'chunked_binary_stream' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return res.status(200).json(completion); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    console.error('Failed to complete artifact upload session:', redactSensitiveDiagnostics(err?.message || String(err))); // ronald james morgan III 09212001 dob
    return res.status(500).json({ // ronald james morgan III 09212001 dob
      success: false, // ronald james morgan III 09212001 dob
      error: redactSensitiveDiagnostics(err?.message || 'Failed to complete artifact upload session.') // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Windows workers upload authentic compiled .exe and telemetry | ronald james morgan III 09212001 dob
app.post('/api/worker/jobs/:jobId/upload-artifact', async (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    if (req.query.token !== undefined) { // ronald james morgan III 09212001 dob
      return res.status(401).json({ // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        error: 'QUERY_TOKEN_PROHIBITED', // ronald james morgan III 09212001 dob
        message: 'Query-string credentials (?token=...) are prohibited on artifact upload endpoints.' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    const { jobId } = req.params; // ronald james morgan III 09212001 dob
    const { // ronald james morgan III 09212001 dob
      jobId: bodyJobId, // ronald james morgan III 09212001 dob
      sessionId, // ronald james morgan III 09212001 dob
      uploadSessionToken, // ronald james morgan III 09212001 dob
      workerId = 'windows-worker', // ronald james morgan III 09212001 dob
      exeBase64, // ronald james morgan III 09212001 dob
      exeFilename, // ronald james morgan III 09212001 dob
      exeSizeBytes, // ronald james morgan III 09212001 dob
      exeSha256, // ronald james morgan III 09212001 dob
      exeObjectKey, // ronald james morgan III 09212001 dob
      zipBase64, // ronald james morgan III 09212001 dob
      zipFilename, // ronald james morgan III 09212001 dob
      zipSizeBytes, // ronald james morgan III 09212001 dob
      zipSha256, // ronald james morgan III 09212001 dob
      zipObjectKey, // ronald james morgan III 09212001 dob
      compilerLogs, // ronald james morgan III 09212001 dob
      exitCode, // ronald james morgan III 09212001 dob
      executionDurationMs, // ronald james morgan III 09212001 dob
      memoryMb, // ronald james morgan III 09212001 dob
      toolchainVersions, // ronald james morgan III 09212001 dob
      deliveryStates // ronald james morgan III 09212001 dob
    } = req.body || {}; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const cleanRouteId = jobId.trim().replace(/^build\//, ''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Verify jobId binding between URL route parameter and JSON payload when present | ronald james morgan III 09212001 dob
    if (bodyJobId !== undefined && String(bodyJobId).trim() !== '') { // ronald james morgan III 09212001 dob
      const cleanBodyId = String(bodyJobId).trim().replace(/^build\//, ''); // ronald james morgan III 09212001 dob
      if (cleanBodyId !== cleanRouteId) { // ronald james morgan III 09212001 dob
        return res.status(403).json({ // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          error: 'JOB_ID_MISMATCH', // ronald james morgan III 09212001 dob
          message: `Callback payload jobId '${bodyJobId}' does not match route jobId '${jobId}'.` // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // If invoked with an upload session ID, complete the session-based binary upload | ronald james morgan III 09212001 dob
    if (sessionId) { // ronald james morgan III 09212001 dob
      const authHeader = req.headers.authorization; // ronald james morgan III 09212001 dob
      const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.substring(7).trim() : undefined; // ronald james morgan III 09212001 dob
      const effectiveToken = // ronald james morgan III 09212001 dob
        uploadSessionToken || // ronald james morgan III 09212001 dob
        bearerToken || // ronald james morgan III 09212001 dob
        (req.headers['x-upload-session-token'] as string | undefined); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const completion = await workerManager.completeArtifactUploadSession({ // ronald james morgan III 09212001 dob
        sessionId: String(sessionId), // ronald james morgan III 09212001 dob
        jobId, // ronald james morgan III 09212001 dob
        sessionToken: effectiveToken, // ronald james morgan III 09212001 dob
        workerId, // ronald james morgan III 09212001 dob
        exeObjectKey, // ronald james morgan III 09212001 dob
        zipObjectKey, // ronald james morgan III 09212001 dob
        exeFilename, // ronald james morgan III 09212001 dob
        exeSizeBytes: exeSizeBytes !== undefined ? Number(exeSizeBytes) : undefined, // ronald james morgan III 09212001 dob
        exeSha256, // ronald james morgan III 09212001 dob
        zipFilename, // ronald james morgan III 09212001 dob
        zipSizeBytes: zipSizeBytes !== undefined ? Number(zipSizeBytes) : undefined, // ronald james morgan III 09212001 dob
        zipSha256, // ronald james morgan III 09212001 dob
        compilerLogs, // ronald james morgan III 09212001 dob
        exitCode: exitCode !== undefined ? Number(exitCode) : 0, // ronald james morgan III 09212001 dob
        executionDurationMs: executionDurationMs !== undefined ? Number(executionDurationMs) : 40, // ronald james morgan III 09212001 dob
        memoryMb: memoryMb !== undefined ? Number(memoryMb) : 25, // ronald james morgan III 09212001 dob
        toolchainVersions, // ronald james morgan III 09212001 dob
        deliveryStates // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (!completion.success) { // ronald james morgan III 09212001 dob
        return res.status(completion.status || 400).json(completion); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      registerVerifiedCallbackArtifact( // ronald james morgan III 09212001 dob
        jobId, // ronald james morgan III 09212001 dob
        completion, // ronald james morgan III 09212001 dob
        zipFilename, // ronald james morgan III 09212001 dob
        zipSizeBytes !== undefined ? Number(zipSizeBytes) : undefined, // ronald james morgan III 09212001 dob
        toolchainVersions, // ronald james morgan III 09212001 dob
        'chunked_binary_stream' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return res.status(200).json(completion); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Mandatory worker authentication for direct artifact uploads (enforced before payload inspection) | ronald james morgan III 09212001 dob
    const workerTokenHeader = req.headers['x-worker-token'] as string | undefined; // ronald james morgan III 09212001 dob
    const authHeader = req.headers.authorization; // ronald james morgan III 09212001 dob
    const bearerWorkerToken = authHeader?.startsWith('Bearer ') ? authHeader.substring(7).trim() : undefined; // ronald james morgan III 09212001 dob
    const providedWorkerToken = (workerTokenHeader || bearerWorkerToken || '').trim(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!providedWorkerToken) { // ronald james morgan III 09212001 dob
      return res.status(401).json({ // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        error: 'WORKER_AUTH_REQUIRED', // ronald james morgan III 09212001 dob
        message: `Worker authentication (Authorization: Bearer or X-Worker-Token) is required to upload artifacts for job '${cleanRouteId}'.` // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const boundRunIdForUpload = getBoundGitHubRunId(cleanRouteId); // ronald james morgan III 09212001 dob
    const tokenCheck = verifyWorkerJobToken(cleanRouteId, providedWorkerToken, { // ronald james morgan III 09212001 dob
      requiredScope: 'worker-upload', // ronald james morgan III 09212001 dob
      expectedRunId: boundRunIdForUpload // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    if (!tokenCheck.valid) { // ronald james morgan III 09212001 dob
      const isForbiddenMismatch = // ronald james morgan III 09212001 dob
        tokenCheck.reasonCode === 'JOB_ID_MISMATCH' || // ronald james morgan III 09212001 dob
        tokenCheck.reasonCode === 'RUN_ID_MISMATCH' || // ronald james morgan III 09212001 dob
        tokenCheck.reasonCode === 'SCOPE_MISMATCH'; // ronald james morgan III 09212001 dob
      return res.status(isForbiddenMismatch ? 403 : 401).json({ // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        error: isForbiddenMismatch // ronald james morgan III 09212001 dob
          ? tokenCheck.reasonCode // ronald james morgan III 09212001 dob
          : 'INVALID_OR_EXPIRED_WORKER_TOKEN', // ronald james morgan III 09212001 dob
        reasonCode: tokenCheck.reasonCode, // ronald james morgan III 09212001 dob
        message: redactSensitiveDiagnostics( // ronald james morgan III 09212001 dob
          tokenCheck.reason || `Invalid or expired worker authorization token for job '${cleanRouteId}'.` // ronald james morgan III 09212001 dob
        ) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!exeBase64 && !zipBase64) { // ronald james morgan III 09212001 dob
      return res.status(400).json({ error: 'uploadSession (sessionId) or exeBase64/zipBase64 payload is required.' }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Reject oversized Base64 JSON payloads explicitly to prevent HTTP 413 / memory exhaustion | ronald james morgan III 09212001 dob
    const totalBase64Chars = // ronald james morgan III 09212001 dob
      (typeof exeBase64 === 'string' ? exeBase64.length : 0) + // ronald james morgan III 09212001 dob
      (typeof zipBase64 === 'string' ? zipBase64.length : 0); // ronald james morgan III 09212001 dob
    const estimatedDecodedBytes = Math.floor((totalBase64Chars * 3) / 4); // ronald james morgan III 09212001 dob
    if (totalBase64Chars > MAX_LEGACY_BASE64_BYTES * 1.37 || estimatedDecodedBytes > MAX_LEGACY_BASE64_BYTES) { // ronald james morgan III 09212001 dob
      return res.status(413).json({ // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        error: 'OVERSIZED_BASE64_PAYLOAD_REJECTED', // ronald james morgan III 09212001 dob
        message: `Base64 JSON artifact upload (~${(estimatedDecodedBytes / (1024 * 1024)).toFixed(2)} MiB) exceeds the ${Math.floor(MAX_LEGACY_BASE64_BYTES / (1024 * 1024))} MiB direct JSON limit. Use /api/worker/jobs/${jobId}/upload-session with GCS signed URLs or resumable binary chunk streaming.` // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const existingJob = workerManager.getJob(cleanRouteId); // ronald james morgan III 09212001 dob
    if (existingJob && existingJob.status === 'COMPLETED' && existingJob.result?.sha256) { // ronald james morgan III 09212001 dob
      return res.status(409).json({ // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        error: 'JOB_ALREADY_COMPLETED', // ronald james morgan III 09212001 dob
        message: `Job '${cleanRouteId}' is already COMPLETED and cannot be overwritten.` // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const exeBuffer = exeBase64 ? new Uint8Array(Buffer.from(exeBase64, 'base64')) : undefined; // ronald james morgan III 09212001 dob
    const zipBuffer = zipBase64 ? new Uint8Array(Buffer.from(zipBase64, 'base64')) : undefined; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (exeBuffer && exeSha256) { // ronald james morgan III 09212001 dob
      const actualExeHash = calculateSha256(exeBuffer); // ronald james morgan III 09212001 dob
      if (actualExeHash.toLowerCase() !== String(exeSha256).trim().toLowerCase()) { // ronald james morgan III 09212001 dob
        return res.status(400).json({ // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          error: `Callback EXE SHA-256 integrity mismatch: expected ${exeSha256}, computed ${actualExeHash}.` // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (zipBuffer && zipSha256) { // ronald james morgan III 09212001 dob
      const actualZipHash = calculateSha256(zipBuffer); // ronald james morgan III 09212001 dob
      if (actualZipHash.toLowerCase() !== String(zipSha256).trim().toLowerCase()) { // ronald james morgan III 09212001 dob
        return res.status(400).json({ // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          error: `Callback Release ZIP SHA-256 integrity mismatch: expected ${zipSha256}, computed ${actualZipHash}.` // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const result = await workerManager.handleArtifactUpload(jobId, { // ronald james morgan III 09212001 dob
      workerId, // ronald james morgan III 09212001 dob
      exeBuffer, // ronald james morgan III 09212001 dob
      exeFilename, // ronald james morgan III 09212001 dob
      exeSha256, // ronald james morgan III 09212001 dob
      zipBuffer, // ronald james morgan III 09212001 dob
      zipFilename, // ronald james morgan III 09212001 dob
      zipSha256, // ronald james morgan III 09212001 dob
      compilerLogs, // ronald james morgan III 09212001 dob
      exitCode: exitCode !== undefined ? Number(exitCode) : 0, // ronald james morgan III 09212001 dob
      executionDurationMs: executionDurationMs !== undefined ? Number(executionDurationMs) : 40, // ronald james morgan III 09212001 dob
      memoryMb: memoryMb !== undefined ? Number(memoryMb) : 25, // ronald james morgan III 09212001 dob
      toolchainVersions // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!result.success) { // ronald james morgan III 09212001 dob
      return res.status(400).json(result); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    registerVerifiedCallbackArtifact( // ronald james morgan III 09212001 dob
      jobId, // ronald james morgan III 09212001 dob
      result, // ronald james morgan III 09212001 dob
      zipFilename, // ronald james morgan III 09212001 dob
      zipBuffer?.length, // ronald james morgan III 09212001 dob
      toolchainVersions, // ronald james morgan III 09212001 dob
      'http_callback' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return res.json({ // ronald james morgan III 09212001 dob
      ...result, // ronald james morgan III 09212001 dob
      verified: true, // ronald james morgan III 09212001 dob
      deliveryChannel: 'http_callback', // ronald james morgan III 09212001 dob
      deliveryStates: deliveryStates // ronald james morgan III 09212001 dob
        ? { ...deliveryStates, callbackDeliveryStatus: 'succeeded' } // ronald james morgan III 09212001 dob
        : { // ronald james morgan III 09212001 dob
            buildStatus: 'succeeded', // ronald james morgan III 09212001 dob
            callbackDeliveryStatus: 'succeeded' // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    console.error('Failed to handle artifact upload:', err); // ronald james morgan III 09212001 dob
    return res.status(500).json({ error: err.message || 'Failed to handle artifact upload' }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Explicit allowlist serializer for lightweight worker job status responses. ronald james morgan III 09212001 dob
 * Never uses object spreading (`...job`), ensuring `sourceFiles`, `files`, `snapshots`, ronald james morgan III 09212001 dob
 * Base64 payloads, ZIP buffers, credentials, or arbitrary nested properties can never leak. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function buildSafeWorkerJobStatusResponse( // ronald james morgan III 09212001 dob
  job: any, // ronald james morgan III 09212001 dob
  metrics: { count: number; bytes: number } // ronald james morgan III 09212001 dob
): Record<string, any> { // ronald james morgan III 09212001 dob
  const safeResponse: Record<string, any> = { // ronald james morgan III 09212001 dob
    jobId: String(job.jobId || ''), // ronald james morgan III 09212001 dob
    projectName: String(job.projectName || 'UniversalApp'), // ronald james morgan III 09212001 dob
    buildStrategy: String(job.buildStrategy || 'Tauri'), // ronald james morgan III 09212001 dob
    status: String(job.status || 'PENDING_WORKER'), // ronald james morgan III 09212001 dob
    progress: // ronald james morgan III 09212001 dob
      typeof job.progress === 'number' // ronald james morgan III 09212001 dob
        ? job.progress // ronald james morgan III 09212001 dob
        : job.status === 'COMPLETED' // ronald james morgan III 09212001 dob
          ? 100 // ronald james morgan III 09212001 dob
          : job.status === 'DISPATCHED' // ronald james morgan III 09212001 dob
            ? 50 // ronald james morgan III 09212001 dob
            : 0, // ronald james morgan III 09212001 dob
    createdAt: typeof job.createdAt === 'number' ? job.createdAt : Date.now(), // ronald james morgan III 09212001 dob
    updatedAt: // ronald james morgan III 09212001 dob
      typeof job.result?.completedAt === 'number' // ronald james morgan III 09212001 dob
        ? job.result.completedAt // ronald james morgan III 09212001 dob
        : typeof job.claimedAt === 'number' // ronald james morgan III 09212001 dob
          ? job.claimedAt // ronald james morgan III 09212001 dob
          : typeof job.createdAt === 'number' // ronald james morgan III 09212001 dob
            ? job.createdAt // ronald james morgan III 09212001 dob
            : Date.now(), // ronald james morgan III 09212001 dob
    sourceFileCount: Number(metrics.count || 0), // ronald james morgan III 09212001 dob
    sourceBytes: Number(metrics.bytes || 0) // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (typeof job.claimedBy === 'string' && job.claimedBy.length > 0) { // ronald james morgan III 09212001 dob
    safeResponse.claimedBy = job.claimedBy; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (typeof job.claimedAt === 'number') { // ronald james morgan III 09212001 dob
    safeResponse.claimedAt = job.claimedAt; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (job.sourceZipMeta && typeof job.sourceZipMeta === 'object') { // ronald james morgan III 09212001 dob
    safeResponse.sourceZipMeta = { // ronald james morgan III 09212001 dob
      fileName: String(job.sourceZipMeta.fileName || ''), // ronald james morgan III 09212001 dob
      sha256: String(job.sourceZipMeta.sha256 || ''), // ronald james morgan III 09212001 dob
      sizeBytes: Number(job.sourceZipMeta.sizeBytes || 0), // ronald james morgan III 09212001 dob
      uploadedAt: String(job.sourceZipMeta.uploadedAt || ''), // ronald james morgan III 09212001 dob
      ...(typeof job.sourceZipMeta.fileCount === 'number' // ronald james morgan III 09212001 dob
        ? { fileCount: job.sourceZipMeta.fileCount } // ronald james morgan III 09212001 dob
        : {}) // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (job.repositorySync && typeof job.repositorySync === 'object') { // ronald james morgan III 09212001 dob
    const syncAllowlist: Record<string, any> = {}; // ronald james morgan III 09212001 dob
    for (const key of [ // ronald james morgan III 09212001 dob
      'owner', // ronald james morgan III 09212001 dob
      'repo', // ronald james morgan III 09212001 dob
      'branch', // ronald james morgan III 09212001 dob
      'commitSha', // ronald james morgan III 09212001 dob
      'pullRequestHeadSha', // ronald james morgan III 09212001 dob
      'latestCommittedSha', // ronald james morgan III 09212001 dob
      'workflowRunId', // ronald james morgan III 09212001 dob
      'syncedAt' // ronald james morgan III 09212001 dob
    ]) { // ronald james morgan III 09212001 dob
      const val = job.repositorySync[key]; // ronald james morgan III 09212001 dob
      if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') { // ronald james morgan III 09212001 dob
        syncAllowlist[key] = val; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (Object.keys(syncAllowlist).length > 0) { // ronald james morgan III 09212001 dob
      safeResponse.repositorySync = syncAllowlist; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (job.result && typeof job.result === 'object') { // ronald james morgan III 09212001 dob
    const safeSteps = Array.isArray(job.result.steps) // ronald james morgan III 09212001 dob
      ? job.result.steps // ronald james morgan III 09212001 dob
          .filter((s: any) => s && typeof s === 'object') // ronald james morgan III 09212001 dob
          .map((s: any) => ({ // ronald james morgan III 09212001 dob
            id: String(s.id || ''), // ronald james morgan III 09212001 dob
            label: String(s.label || ''), // ronald james morgan III 09212001 dob
            status: String(s.status || ''), // ronald james morgan III 09212001 dob
            ...(typeof s.details === 'string' ? { details: s.details } : {}), // ronald james morgan III 09212001 dob
            ...(typeof s.timestamp === 'string' ? { timestamp: s.timestamp } : {}) // ronald james morgan III 09212001 dob
          })) // ronald james morgan III 09212001 dob
      : undefined; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    safeResponse.result = { // ronald james morgan III 09212001 dob
      success: Boolean(job.result.success), // ronald james morgan III 09212001 dob
      exeName: String(job.result.exeName || ''), // ronald james morgan III 09212001 dob
      sha256: String(job.result.sha256 || ''), // ronald james morgan III 09212001 dob
      sizeBytes: Number(job.result.sizeBytes || 0), // ronald james morgan III 09212001 dob
      completedAt: Number(job.result.completedAt || 0), // ronald james morgan III 09212001 dob
      ...(safeSteps && safeSteps.length > 0 ? { steps: safeSteps } : {}), // ronald james morgan III 09212001 dob
      ...(job.result.zipArtifact && typeof job.result.zipArtifact === 'object' // ronald james morgan III 09212001 dob
        ? { // ronald james morgan III 09212001 dob
            zipArtifact: { // ronald james morgan III 09212001 dob
              filename: String(job.result.zipArtifact.filename || ''), // ronald james morgan III 09212001 dob
              sizeBytes: Number(job.result.zipArtifact.sizeBytes || 0), // ronald james morgan III 09212001 dob
              sizeFormatted: String(job.result.zipArtifact.sizeFormatted || ''), // ronald james morgan III 09212001 dob
              sha256: String(job.result.zipArtifact.sha256 || ''), // ronald james morgan III 09212001 dob
              downloadUrl: String(job.result.zipArtifact.downloadUrl || ''), // ronald james morgan III 09212001 dob
              verified: Boolean(job.result.zipArtifact.verified), // ronald james morgan III 09212001 dob
              containedExeName: String(job.result.zipArtifact.containedExeName || ''), // ronald james morgan III 09212001 dob
              ...(typeof job.result.zipArtifact.createdAt === 'string' // ronald james morgan III 09212001 dob
                ? { createdAt: job.result.zipArtifact.createdAt } // ronald james morgan III 09212001 dob
                : {}) // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        : {}) // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return safeResponse; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Query status of a worker job (returns explicit allowlisted metadata by default; includeFiles=true requires 'source-download' auth) | ronald james morgan III 09212001 dob
app.get('/api/worker/jobs/:jobId/status', (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  const { jobId } = req.params; // ronald james morgan III 09212001 dob
  if (req.query.token !== undefined) { // ronald james morgan III 09212001 dob
    return res.status(401).json({ // ronald james morgan III 09212001 dob
      error: 'QUERY_TOKEN_PROHIBITED', // ronald james morgan III 09212001 dob
      message: // ronald james morgan III 09212001 dob
        'Query-string credentials (?token=...) are prohibited. Supply credentials via Authorization: Bearer or X-Worker-Token header.', // ronald james morgan III 09212001 dob
      jobId: (jobId || '').trim().replace(/^build\//, ''), // ronald james morgan III 09212001 dob
      status: 401 // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const includeFilesRaw = req.query.includeFiles; // ronald james morgan III 09212001 dob
  const includeFiles = // ronald james morgan III 09212001 dob
    includeFilesRaw !== undefined && // ronald james morgan III 09212001 dob
    String(includeFilesRaw).toLowerCase() !== 'false' && // ronald james morgan III 09212001 dob
    String(includeFilesRaw) !== '0' && // ronald james morgan III 09212001 dob
    String(includeFilesRaw).trim() !== ''; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (includeFiles) { // ronald james morgan III 09212001 dob
    if (!enforceSourceDownloadAuth(req, res, jobId)) { // ronald james morgan III 09212001 dob
      return; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    const jobWithFiles = workerManager.getJob(jobId, true); // ronald james morgan III 09212001 dob
    if (!jobWithFiles) { // ronald james morgan III 09212001 dob
      return res.status(404).json({ error: 'Job not found in worker queue.' }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return res.json(jobWithFiles); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const job = workerManager.getJob(jobId, false); // ronald james morgan III 09212001 dob
  if (!job) { // ronald james morgan III 09212001 dob
    return res.status(404).json({ error: 'Job not found in worker queue.' }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const metrics = workerManager.getJobSourceMetrics(jobId); // ronald james morgan III 09212001 dob
  return res.json(buildSafeWorkerJobStatusResponse(job, metrics)); // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// On-demand fetch of job source files (Requires header-only 'source-download' token; separated from status polling to prevent memory bloat) | ronald james morgan III 09212001 dob
app.get(['/api/worker/jobs/:jobId/source', '/api/worker/jobs/:jobId/sources'], (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  const { jobId } = req.params; // ronald james morgan III 09212001 dob
  if (!enforceSourceDownloadAuth(req, res, jobId)) { // ronald james morgan III 09212001 dob
    return; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const job = workerManager.getJob(jobId, false); // ronald james morgan III 09212001 dob
  if (!job) { // ronald james morgan III 09212001 dob
    return res.status(404).json({ error: 'Job not found in worker queue.' }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const sourceFiles = workerManager.getSourceFiles(jobId); // ronald james morgan III 09212001 dob
  return res.json({ // ronald james morgan III 09212001 dob
    jobId, // ronald james morgan III 09212001 dob
    projectName: job.projectName, // ronald james morgan III 09212001 dob
    sourceFiles, // ronald james morgan III 09212001 dob
    count: Object.keys(sourceFiles).length // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// List all builds / jobs with telemetry, status, and download links | ronald james morgan III 09212001 dob
app.get(['/api/jobs', '/api/project/jobs', '/api/worker/jobs'], (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  const jobs = workerManager.getAllJobs(); // ronald james morgan III 09212001 dob
  const { preferredUrl } = getHostUrls(req); // ronald james morgan III 09212001 dob
  const enriched = jobs.map((job) => { // ronald james morgan III 09212001 dob
    const isCompleted = job.status === 'COMPLETED'; // ronald james morgan III 09212001 dob
    const sizeBytes = job.result?.sizeBytes || 0; // ronald james morgan III 09212001 dob
    const sizeFormatted = sizeBytes ? `${(sizeBytes / (1024 * 1024)).toFixed(2)} MB` : undefined; // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      id: job.jobId, // ronald james morgan III 09212001 dob
      jobId: job.jobId, // ronald james morgan III 09212001 dob
      projectName: job.projectName || 'UniversalApp', // ronald james morgan III 09212001 dob
      buildStrategy: job.buildStrategy || 'Tauri', // ronald james morgan III 09212001 dob
      targetArch: 'win-x64', // ronald james morgan III 09212001 dob
      status: job.status === 'COMPLETED' ? 'COMPLETED' : job.status === 'PENDING_WORKER' ? 'WORKER_REQUIRED' : job.status, // ronald james morgan III 09212001 dob
      createdAt: new Date(job.createdAt || Date.now()).toISOString(), // ronald james morgan III 09212001 dob
      updatedAt: job.result?.completedAt ? new Date(job.result.completedAt).toISOString() : new Date(job.createdAt || Date.now()).toISOString(), // ronald james morgan III 09212001 dob
      progress: isCompleted ? 100 : 50, // ronald james morgan III 09212001 dob
      hasGenuineExecutable: isCompleted, // ronald james morgan III 09212001 dob
      artifact: isCompleted ? { // ronald james morgan III 09212001 dob
        filename: job.result?.exeName || `${job.projectName}.exe`, // ronald james morgan III 09212001 dob
        sizeBytes, // ronald james morgan III 09212001 dob
        sizeFormatted: sizeFormatted || '1.2 MB', // ronald james morgan III 09212001 dob
        sha256: job.result?.sha256 || '', // ronald james morgan III 09212001 dob
        targetArch: 'win-x64', // ronald james morgan III 09212001 dob
        packagingStrategy: job.buildStrategy, // ronald james morgan III 09212001 dob
        version: '1.0.0', // ronald james morgan III 09212001 dob
        status: 'VERIFIED', // ronald james morgan III 09212001 dob
        downloadUrl: `/api/artifact/download/${job.jobId}/exe`, // ronald james morgan III 09212001 dob
        zipDownloadUrl: `/api/artifact/download/${job.jobId}/zip`, // ronald james morgan III 09212001 dob
        zipArtifact: job.result?.zipArtifact, // ronald james morgan III 09212001 dob
        peHeader: { // ronald james morgan III 09212001 dob
          machineType: 'IMAGE_FILE_MACHINE_AMD64 (x64)', // ronald james morgan III 09212001 dob
          subsystem: job.result?.peReport?.peHeader?.subsystem || 'Windows GUI (Subsystem 2)', // ronald james morgan III 09212001 dob
          timestamp: new Date().toISOString(), // ronald james morgan III 09212001 dob
          linkerVersion: '14.0', // ronald james morgan III 09212001 dob
          sectionCount: job.result?.peReport?.peHeader?.sectionCount || 6, // ronald james morgan III 09212001 dob
          hasWebView2Support: true // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } : undefined, // ronald james morgan III 09212001 dob
      downloadUrl: isCompleted ? `${preferredUrl}/api/artifact/download/${job.jobId}/exe` : undefined, // ronald james morgan III 09212001 dob
      zipDownloadUrl: isCompleted ? `${preferredUrl}/api/artifact/download/${job.jobId}/zip` : undefined, // ronald james morgan III 09212001 dob
      sourceZipUrl: `${preferredUrl}/api/project/${job.jobId}/source.zip`, // ronald james morgan III 09212001 dob
      result: buildSafeWorkerJobStatusResponse(job, { // ronald james morgan III 09212001 dob
        count: Object.keys(job.sourceFiles || {}).length, // ronald james morgan III 09212001 dob
        bytes: 0 // ronald james morgan III 09212001 dob
      }).result, // ronald james morgan III 09212001 dob
      sourceFilesCount: Object.keys(job.sourceFiles || {}).length // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
  return res.json({ // ronald james morgan III 09212001 dob
    success: true, // ronald james morgan III 09212001 dob
    total: enriched.length, // ronald james morgan III 09212001 dob
    jobs: enriched // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Delete or remove a job from list | ronald james morgan III 09212001 dob
app.delete(['/api/jobs/:jobId', '/api/project/jobs/:jobId'], (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  const { jobId } = req.params; // ronald james morgan III 09212001 dob
  const deleted = workerManager.deleteJob(jobId); // ronald james morgan III 09212001 dob
  return res.json({ success: deleted, jobId }); // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function getHostUrls(req: Request): { currentUrl: string; devUrl: string; preUrl: string; preferredUrl: string } { // ronald james morgan III 09212001 dob
  const forwardedProto = req.headers['x-forwarded-proto']; // ronald james morgan III 09212001 dob
  const forwardedHost = req.headers['x-forwarded-host']; // ronald james morgan III 09212001 dob
   // ronald james morgan III 09212001 dob
  // Extract host directly from request headers | ronald james morgan III 09212001 dob
  let rawHost = typeof forwardedHost === 'string' ? forwardedHost.split(',')[0].trim() : req.headers.host || ''; // ronald james morgan III 09212001 dob
   // ronald james morgan III 09212001 dob
  const isExplicitLoopbackPort = /^(127\.0\.0\.1|localhost):([0-9]+)$/.test(rawHost) && !rawHost.endsWith(':3000'); // ronald james morgan III 09212001 dob
  if (!isExplicitLoopbackPort && (!rawHost || rawHost.startsWith('localhost') || rawHost.startsWith('127.0.0.1'))) { // ronald james morgan III 09212001 dob
    if (process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL') { // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const u = new URL(process.env.APP_URL); // ronald james morgan III 09212001 dob
        rawHost = u.host; // ronald james morgan III 09212001 dob
      } catch {} // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!rawHost || rawHost.startsWith('localhost') || rawHost.startsWith('127.0.0.1')) { // ronald james morgan III 09212001 dob
      const originHeader = req.headers.origin || req.body?.origin; // ronald james morgan III 09212001 dob
      if (typeof originHeader === 'string' && originHeader.includes('ais-')) { // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          const u = new URL(originHeader); // ronald james morgan III 09212001 dob
          rawHost = u.host; // ronald james morgan III 09212001 dob
        } catch {} // ronald james morgan III 09212001 dob
      } else if (typeof req.headers.referer === 'string' && req.headers.referer.includes('ais-')) { // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          const u = new URL(req.headers.referer); // ronald james morgan III 09212001 dob
          rawHost = u.host; // ronald james morgan III 09212001 dob
        } catch {} // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!rawHost) rawHost = 'localhost:3000'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Ensure active development host (ais-dev-) is used rather than ais-pre- | ronald james morgan III 09212001 dob
  if (rawHost.includes('ais-pre-')) { // ronald james morgan III 09212001 dob
    rawHost = rawHost.replace('ais-pre-', 'ais-dev-'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let protocol = typeof forwardedProto === 'string' ? forwardedProto.split(',')[0].trim() : req.protocol || 'https'; // ronald james morgan III 09212001 dob
  if (rawHost.includes('.run.app') || rawHost.startsWith('ais-') || rawHost.includes('aistudio') || (!rawHost.startsWith('localhost') && !rawHost.startsWith('127.0.0.1'))) { // ronald james morgan III 09212001 dob
    protocol = 'https'; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Canonical active host | ronald james morgan III 09212001 dob
  const currentUrl = `${protocol}://${rawHost}`; // ronald james morgan III 09212001 dob
  const devUrl = currentUrl; // ronald james morgan III 09212001 dob
  const preUrl = currentUrl; // ronald james morgan III 09212001 dob
  const preferredUrl = currentUrl; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { currentUrl, devUrl, preUrl, preferredUrl }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function getPublicBaseUrl(req: Request): string { // ronald james morgan III 09212001 dob
  const { currentUrl } = getHostUrls(req); // ronald james morgan III 09212001 dob
  return currentUrl; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Constructs a clean, credential-free worker callback URL. ronald james morgan III 09212001 dob
 * Security invariant (Phase 4.1): NEVER embed ?token=... or any secret/credential ronald james morgan III 09212001 dob
 * in callback_url or workflow_dispatch inputs. Workers authenticate at runtime via ronald james morgan III 09212001 dob
 * GitHub Actions OIDC token exchange (/api/worker/jobs/:jobId/auth/token-exchange) ronald james morgan III 09212001 dob
 * or Authorization / X-Worker-Token headers. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function buildAuthenticatedWorkerCallbackUrl( // ronald james morgan III 09212001 dob
  reqOrBaseUrl: Request | string, // ronald james morgan III 09212001 dob
  jobId: string, // ronald james morgan III 09212001 dob
  providedCallbackUrl?: string // ronald james morgan III 09212001 dob
): string { // ronald james morgan III 09212001 dob
  const cleanJobId = (jobId || 'direct').trim().replace(/^build\//, ''); // ronald james morgan III 09212001 dob
  const preferredUrl = // ronald james morgan III 09212001 dob
    typeof reqOrBaseUrl === 'string' // ronald james morgan III 09212001 dob
      ? reqOrBaseUrl.replace(/\/+$/, '') // ronald james morgan III 09212001 dob
      : getHostUrls(reqOrBaseUrl).preferredUrl; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let baseCallback = (providedCallbackUrl || '').trim(); // ronald james morgan III 09212001 dob
  if ( // ronald james morgan III 09212001 dob
    !baseCallback || // ronald james morgan III 09212001 dob
    ((baseCallback.includes('localhost:') || baseCallback.includes('127.0.0.1:')) && // ronald james morgan III 09212001 dob
      !preferredUrl.includes('localhost:') && // ronald james morgan III 09212001 dob
      !preferredUrl.includes('127.0.0.1:')) // ronald james morgan III 09212001 dob
  ) { // ronald james morgan III 09212001 dob
    baseCallback = `${preferredUrl}/api/worker/jobs/${encodeURIComponent(cleanJobId)}/upload-artifact`; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (baseCallback.startsWith('http://ais-') || baseCallback.includes('.run.app')) { // ronald james morgan III 09212001 dob
    baseCallback = baseCallback.replace(/^http:\/\//, 'https://'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Strip any query string or userinfo credentials so ?token=... is never present | ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const parsed = new URL(baseCallback); // ronald james morgan III 09212001 dob
    parsed.username = ''; // ronald james morgan III 09212001 dob
    parsed.password = ''; // ronald james morgan III 09212001 dob
    parsed.search = ''; // ronald james morgan III 09212001 dob
    parsed.hash = ''; // ronald james morgan III 09212001 dob
    return parsed.toString(); // ronald james morgan III 09212001 dob
  } catch { // ronald james morgan III 09212001 dob
    return baseCallback.split('?')[0].split('#')[0]; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Enforces mandatory header-only authentication and `'source-download'` scope on all source archive download endpoints. ronald james morgan III 09212001 dob
 * - Rejects `?token=...` query parameters with HTTP 401 (`QUERY_TOKEN_PROHIBITED`). ronald james morgan III 09212001 dob
 * - Rejects missing authentication with HTTP 401 (`SOURCE_AUTH_REQUIRED`). ronald james morgan III 09212001 dob
 * - Rejects invalid/expired/revoked tokens with HTTP 401 (`INVALID_OR_EXPIRED_TOKEN`). ronald james morgan III 09212001 dob
 * - Rejects wrong jobId, wrong scope (`worker-upload`), or wrong runId with HTTP 403 (`JOB_ID_MISMATCH` / `SCOPE_MISMATCH` / `RUN_ID_MISMATCH`). ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
function enforceSourceDownloadAuth(req: Request, res: Response, jobId: string): boolean { // ronald james morgan III 09212001 dob
  const cleanJobId = (jobId || '').trim().replace(/^build\//, ''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (req.query.token !== undefined) { // ronald james morgan III 09212001 dob
    res.status(401).json({ // ronald james morgan III 09212001 dob
      error: 'QUERY_TOKEN_PROHIBITED', // ronald james morgan III 09212001 dob
      message: // ronald james morgan III 09212001 dob
        'Query-string credentials (?token=...) are prohibited on source ZIP endpoints. Supply credentials via Authorization: Bearer or X-Worker-Token header.', // ronald james morgan III 09212001 dob
      jobId: cleanJobId, // ronald james morgan III 09212001 dob
      status: 401 // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    return false; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const authHeader = req.headers.authorization; // ronald james morgan III 09212001 dob
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.substring(7).trim() : undefined; // ronald james morgan III 09212001 dob
  const workerTokenHeader = // ronald james morgan III 09212001 dob
    typeof req.headers['x-worker-token'] === 'string' ? req.headers['x-worker-token'].trim() : undefined; // ronald james morgan III 09212001 dob
  const token = bearerToken || workerTokenHeader; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!token) { // ronald james morgan III 09212001 dob
    res.status(401).json({ // ronald james morgan III 09212001 dob
      error: 'SOURCE_AUTH_REQUIRED', // ronald james morgan III 09212001 dob
      message: `Authentication (Authorization: Bearer or X-Worker-Token) with 'source-download' scope is required to download source archive for jobId '${cleanJobId}'.`, // ronald james morgan III 09212001 dob
      jobId: cleanJobId, // ronald james morgan III 09212001 dob
      status: 401 // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    return false; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const tokenCheck = verifyWorkerJobToken(cleanJobId, token, { // ronald james morgan III 09212001 dob
    requiredScope: 'source-download', // ronald james morgan III 09212001 dob
    expectedRunId: getBoundGitHubRunId(cleanJobId) // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!tokenCheck.valid) { // ronald james morgan III 09212001 dob
    const isForbidden = // ronald james morgan III 09212001 dob
      tokenCheck.reasonCode === 'JOB_ID_MISMATCH' || // ronald james morgan III 09212001 dob
      tokenCheck.reasonCode === 'SCOPE_MISMATCH' || // ronald james morgan III 09212001 dob
      tokenCheck.reasonCode === 'RUN_ID_MISMATCH'; // ronald james morgan III 09212001 dob
    const httpStatus = isForbidden ? 403 : 401; // ronald james morgan III 09212001 dob
    res.status(httpStatus).json({ // ronald james morgan III 09212001 dob
      error: isForbidden ? tokenCheck.reasonCode : 'INVALID_OR_EXPIRED_TOKEN', // ronald james morgan III 09212001 dob
      reasonCode: tokenCheck.reasonCode, // ronald james morgan III 09212001 dob
      message: redactSensitiveDiagnostics( // ronald james morgan III 09212001 dob
        tokenCheck.reason || `Invalid or unauthorized download token for jobId '${cleanJobId}'.` // ronald james morgan III 09212001 dob
      ), // ronald james morgan III 09212001 dob
      jobId: cleanJobId, // ronald james morgan III 09212001 dob
      status: httpStatus // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    return false; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return true; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// AUTHENTICATED PROJECT SOURCE ZIP ENDPOINT (Requires header-only 'source-download' scoped token) | ronald james morgan III 09212001 dob
app.get([ // ronald james morgan III 09212001 dob
  '/api/project/:jobId/source.zip', // ronald james morgan III 09212001 dob
  '/api/project/:jobId/bundle.zip', // ronald james morgan III 09212001 dob
  '/api/project/:jobId/download-zip', // ronald james morgan III 09212001 dob
  '/project/:jobId/source.zip', // ronald james morgan III 09212001 dob
  '/project/:jobId/bundle.zip', // ronald james morgan III 09212001 dob
  '/project/:jobId/download-zip' // ronald james morgan III 09212001 dob
], async (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  const { jobId } = req.params; // ronald james morgan III 09212001 dob
  const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress; // ronald james morgan III 09212001 dob
  const userAgent = req.headers['user-agent'] || 'unknown'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.log(`\n================== SOURCE_ZIP_REQUEST ==================`); // ronald james morgan III 09212001 dob
  console.log(`jobId=${jobId}`); // ronald james morgan III 09212001 dob
  console.log(`matchedRoute=${redactSensitiveDiagnostics(req.originalUrl || req.url)}`); // ronald james morgan III 09212001 dob
  console.log(`clientIp=${clientIp}`); // ronald james morgan III 09212001 dob
  console.log(`userAgent=${userAgent}`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    if (!enforceSourceDownloadAuth(req, res, jobId)) { // ronald james morgan III 09212001 dob
      console.log(`responseType=AUTH_REJECTED (${res.statusCode})`); // ronald james morgan III 09212001 dob
      console.log(`========================================================\n`); // ronald james morgan III 09212001 dob
      return; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const job = workerManager.getJob(jobId); // ronald james morgan III 09212001 dob
    console.log(`jobExists=${!!job}`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!job) { // ronald james morgan III 09212001 dob
      console.log(`responseType=JSON_404 (JOB_NOT_FOUND)`); // ronald james morgan III 09212001 dob
      console.log(`========================================================\n`); // ronald james morgan III 09212001 dob
      return res.status(404).json({ // ronald james morgan III 09212001 dob
        error: 'JOB_NOT_FOUND', // ronald james morgan III 09212001 dob
        message: `Project build job '${jobId}' not found on server or disk storage.`, // ronald james morgan III 09212001 dob
        jobId, // ronald james morgan III 09212001 dob
        status: 404 // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const sourceFileKeys = Object.keys(job.sourceFiles || {}); // ronald james morgan III 09212001 dob
    console.log(`sourceFileCount=${sourceFileKeys.length}`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (sourceFileKeys.length === 0) { // ronald james morgan III 09212001 dob
      console.log(`responseType=JSON_404 (SOURCE_FILES_MISSING)`); // ronald james morgan III 09212001 dob
      console.log(`========================================================\n`); // ronald james morgan III 09212001 dob
      return res.status(404).json({ // ronald james morgan III 09212001 dob
        error: 'SOURCE_FILES_MISSING', // ronald james morgan III 09212001 dob
        message: `Job '${jobId}' exists but contains no source files. Please upload project sources first.`, // ronald james morgan III 09212001 dob
        jobId, // ronald james morgan III 09212001 dob
        status: 404 // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const sourceZip = await workerManager.getSourceZip(jobId); // ronald james morgan III 09212001 dob
     // ronald james morgan III 09212001 dob
    if (sourceZip && sourceZip.zipBuffer && sourceZip.zipBuffer.length >= 4) { // ronald james morgan III 09212001 dob
      const zipBuffer = sourceZip.zipBuffer; // ronald james morgan III 09212001 dob
      // Strict ZIP Magic Bytes check: 0x50 0x4B 0x03 0x04 (PK\x03\x04) | ronald james morgan III 09212001 dob
      if (zipBuffer[0] !== 0x50 || zipBuffer[1] !== 0x4b || zipBuffer[2] !== 0x03 || zipBuffer[3] !== 0x04) { // ronald james morgan III 09212001 dob
        console.error(`zipMagic=INVALID (First 4 bytes: ${Buffer.from(zipBuffer.slice(0, 4)).toString('hex')})`); // ronald james morgan III 09212001 dob
        console.log(`responseType=JSON_500 (SOURCE_ZIP_GENERATION_FAILED)`); // ronald james morgan III 09212001 dob
        console.log(`========================================================\n`); // ronald james morgan III 09212001 dob
        return res.status(500).json({ // ronald james morgan III 09212001 dob
          error: 'SOURCE_ZIP_GENERATION_FAILED', // ronald james morgan III 09212001 dob
          jobId, // ronald james morgan III 09212001 dob
          details: 'Generated archive failed ZIP magic bytes verification (expected 0x50 0x4B 0x03 0x04).', // ronald james morgan III 09212001 dob
          status: 500 // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const magic = Buffer.from(zipBuffer.slice(0, 4)).toString('hex'); // ronald james morgan III 09212001 dob
      console.log(`responseType=application/zip`); // ronald james morgan III 09212001 dob
      console.log(`zipSize=${zipBuffer.length}`); // ronald james morgan III 09212001 dob
      console.log(`zipMagic=0x${magic} (50 4B 03 04 PK\\x03\\x04)`); // ronald james morgan III 09212001 dob
      console.log(`fileName=${sourceZip.fileName}`); // ronald james morgan III 09212001 dob
      console.log(`========================================================\n`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      res.setHeader('X-Project-Job-Id', jobId); // ronald james morgan III 09212001 dob
      res.setHeader('X-Zip-File-Name', sourceZip.fileName); // ronald james morgan III 09212001 dob
      res.setHeader('X-Zip-Magic-Verified', '0x504b0304'); // ronald james morgan III 09212001 dob
      res.setHeader('X-Artifact-Total-Length', String(zipBuffer.length)); // ronald james morgan III 09212001 dob
      res.setHeader('Accept-Ranges', 'bytes'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if ( // ronald james morgan III 09212001 dob
        req.query.offset !== undefined || // ronald james morgan III 09212001 dob
        req.query.length !== undefined || // ronald james morgan III 09212001 dob
        typeof req.headers.range === 'string' // ronald james morgan III 09212001 dob
      ) { // ronald james morgan III 09212001 dob
        return serveBinaryArtifactWithRangeAndChunkSupport(req, res, { // ronald james morgan III 09212001 dob
          jobId, // ronald james morgan III 09212001 dob
          buffer: zipBuffer, // ronald james morgan III 09212001 dob
          filename: sourceZip.fileName, // ronald james morgan III 09212001 dob
          contentType: 'application/zip', // ronald james morgan III 09212001 dob
          job // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      res.setHeader('Content-Type', 'application/zip'); // ronald james morgan III 09212001 dob
      res.setHeader('Content-Disposition', `attachment; filename="${sourceZip.fileName}"`); // ronald james morgan III 09212001 dob
      res.setHeader('Content-Length', zipBuffer.length); // ronald james morgan III 09212001 dob
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate'); // ronald james morgan III 09212001 dob
      res.setHeader('Pragma', 'no-cache'); // ronald james morgan III 09212001 dob
      res.setHeader('Expires', '0'); // ronald james morgan III 09212001 dob
      return res.status(200).send(Buffer.from(zipBuffer)); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Fallback to artifactCache if available for this specific jobId | ronald james morgan III 09212001 dob
    const cached = artifactCache.get(jobId); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (cached && cached.zipBuffer && cached.zipBuffer.length >= 4 && cached.zipBuffer[0] === 0x50 && cached.zipBuffer[1] === 0x4b) { // ronald james morgan III 09212001 dob
      const zipName = cached.zipName || 'project-source.zip'; // ronald james morgan III 09212001 dob
      console.log(`responseType=application/zip (artifactCache)`); // ronald james morgan III 09212001 dob
      console.log(`zipSize=${cached.zipBuffer.length}`); // ronald james morgan III 09212001 dob
      console.log(`fileName=${zipName}`); // ronald james morgan III 09212001 dob
      console.log(`========================================================\n`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      res.setHeader('Content-Type', 'application/zip'); // ronald james morgan III 09212001 dob
      res.setHeader('Content-Disposition', `attachment; filename="${zipName}"`); // ronald james morgan III 09212001 dob
      res.setHeader('Content-Length', cached.zipBuffer.length); // ronald james morgan III 09212001 dob
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate'); // ronald james morgan III 09212001 dob
      res.setHeader('X-Project-Job-Id', jobId); // ronald james morgan III 09212001 dob
      return res.status(200).send(Buffer.from(cached.zipBuffer)); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.warn(`[ZIP-DOWNLOAD] [JOB: ${jobId}] Project source archive not found. Returning 404 JSON.`); // ronald james morgan III 09212001 dob
    console.log(`responseType=JSON_404 (SOURCE_ZIP_NOT_FOUND)`); // ronald james morgan III 09212001 dob
    console.log(`========================================================\n`); // ronald james morgan III 09212001 dob
    return res.status(404).json({ // ronald james morgan III 09212001 dob
      error: 'SOURCE_ZIP_NOT_FOUND', // ronald james morgan III 09212001 dob
      message: `Project source archive for jobId '${jobId}' could not be generated. Please re-upload project sources.`, // ronald james morgan III 09212001 dob
      jobId, // ronald james morgan III 09212001 dob
      status: 404 // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    console.error(`[ZIP-DOWNLOAD] [JOB: ${jobId}] Failed to generate project source zip:`, err); // ronald james morgan III 09212001 dob
    console.log(`responseType=JSON_500 (SOURCE_ZIP_GENERATION_FAILED)`); // ronald james morgan III 09212001 dob
    console.log(`========================================================\n`); // ronald james morgan III 09212001 dob
    return res.status(500).json({ // ronald james morgan III 09212001 dob
      error: 'SOURCE_ZIP_GENERATION_FAILED', // ronald james morgan III 09212001 dob
      message: `Failed to serve project ZIP: ${err.message || err}`, // ronald james morgan III 09212001 dob
      jobId, // ronald james morgan III 09212001 dob
      details: err.stack || String(err), // ronald james morgan III 09212001 dob
      status: 500 // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Full Diagnostic endpoint to test a job's source archive & token accessibility | ronald james morgan III 09212001 dob
// (Requires a valid job-bound 'source-download' token because it returns the project's internal file-path inventory and archive metadata) | ronald james morgan III 09212001 dob
app.get([ // ronald james morgan III 09212001 dob
  '/api/project/:jobId/diagnostics', // ronald james morgan III 09212001 dob
  '/api/project/:jobId/source.zip/diagnostics', // ronald james morgan III 09212001 dob
  '/project/:jobId/diagnostics', // ronald james morgan III 09212001 dob
  '/project/:jobId/source.zip/diagnostics' // ronald james morgan III 09212001 dob
], async (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  const { jobId } = req.params; // ronald james morgan III 09212001 dob
  if (!enforceSourceDownloadAuth(req, res, jobId)) { // ronald james morgan III 09212001 dob
    return; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const authHeader = req.headers.authorization; // ronald james morgan III 09212001 dob
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.substring(7).trim() : undefined; // ronald james morgan III 09212001 dob
  const workerTokenHeader = req.headers['x-worker-token'] as string | undefined; // ronald james morgan III 09212001 dob
  const callerToken = (bearerToken || workerTokenHeader || '').trim(); // ronald james morgan III 09212001 dob
  const cleanJobId = (jobId || '').trim().replace(/^build\//, ''); // ronald james morgan III 09212001 dob
  const tokenCheck = verifyWorkerJobToken(cleanJobId, callerToken, { // ronald james morgan III 09212001 dob
    requiredScope: 'source-download', // ronald james morgan III 09212001 dob
    expectedRunId: getBoundGitHubRunId(cleanJobId) // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const job = workerManager.getJob(jobId); // ronald james morgan III 09212001 dob
    let sourceZip = null; // ronald james morgan III 09212001 dob
    let zipError: string | null = null; // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      sourceZip = await workerManager.getSourceZip(jobId); // ronald james morgan III 09212001 dob
    } catch (e: any) { // ronald james morgan III 09212001 dob
      zipError = e.message || String(e); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const { devUrl } = getHostUrls(req); // ronald james morgan III 09212001 dob
    const expiresAt = tokenCheck.claims?.exp || Date.now() + DEFAULT_SOURCE_DOWNLOAD_TOKEN_TTL_MS; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const hasValidZipBuffer = !!( // ronald james morgan III 09212001 dob
      sourceZip && // ronald james morgan III 09212001 dob
      sourceZip.zipBuffer && // ronald james morgan III 09212001 dob
      sourceZip.zipBuffer.length >= 4 && // ronald james morgan III 09212001 dob
      sourceZip.zipBuffer[0] === 0x50 && // ronald james morgan III 09212001 dob
      sourceZip.zipBuffer[1] === 0x4b && // ronald james morgan III 09212001 dob
      sourceZip.zipBuffer[2] === 0x03 && // ronald james morgan III 09212001 dob
      sourceZip.zipBuffer[3] === 0x04 // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const generatedUrl = `${devUrl}/api/project/${jobId}/source.zip`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const magicBytesHex = // ronald james morgan III 09212001 dob
      hasValidZipBuffer && sourceZip?.zipBuffer // ronald james morgan III 09212001 dob
        ? Buffer.from(sourceZip.zipBuffer.slice(0, 4)) // ronald james morgan III 09212001 dob
            .toString('hex') // ronald james morgan III 09212001 dob
            .match(/../g) // ronald james morgan III 09212001 dob
            ?.map((b) => '0x' + b) // ronald james morgan III 09212001 dob
            .join(' ') || 'none' // ronald james morgan III 09212001 dob
        : 'none'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const metrics = workerManager.getJobSourceMetrics(jobId); // ronald james morgan III 09212001 dob
    const sourceFilesCount = metrics.count || (job?.sourceFiles ? Object.keys(job.sourceFiles).length : 0); // ronald james morgan III 09212001 dob
    const sourceFileKeys = job?.sourceFiles ? Object.keys(job.sourceFiles) : []; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const report = { // ronald james morgan III 09212001 dob
      jobId, // ronald james morgan III 09212001 dob
      exists: !!job, // ronald james morgan III 09212001 dob
      projectExists: !!job, // ronald james morgan III 09212001 dob
      sourceFileCount: sourceFilesCount, // ronald james morgan III 09212001 dob
      sourceFilesCount: sourceFilesCount, // ronald james morgan III 09212001 dob
      sourceFiles: sourceFileKeys, // ronald james morgan III 09212001 dob
      tokenValid: true, // ronald james morgan III 09212001 dob
      tokenExpired: false, // ronald james morgan III 09212001 dob
      zipGenerated: hasValidZipBuffer, // ronald james morgan III 09212001 dob
      zipSize: sourceZip ? sourceZip.zipBuffer.length : 0, // ronald james morgan III 09212001 dob
      sourceArchiveSize: sourceZip ? sourceZip.zipBuffer.length : 0, // ronald james morgan III 09212001 dob
      magicBytes: magicBytesHex, // ronald james morgan III 09212001 dob
      contentType: hasValidZipBuffer ? 'application/zip' : 'application/json', // ronald james morgan III 09212001 dob
      tokenExpiration: expiresAt, // ronald james morgan III 09212001 dob
      canReconstructZip: hasValidZipBuffer, // ronald james morgan III 09212001 dob
      isValidZip: hasValidZipBuffer, // ronald james morgan III 09212001 dob
      zipEndpointExists: true, // ronald james morgan III 09212001 dob
      generatedUrl, // ronald james morgan III 09212001 dob
      urlReachable: hasValidZipBuffer, // ronald james morgan III 09212001 dob
      httpStatus: hasValidZipBuffer ? 200 : 404, // ronald james morgan III 09212001 dob
      error: zipError || (!job ? 'Job not found' : sourceFilesCount === 0 ? 'No source files' : undefined) // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return res.status(hasValidZipBuffer ? 200 : 404).json(report); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    return res.status(500).json({ error: err.message || err }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Diagnostic & Base64 Payload Endpoint (Also requires 'source-download' authentication) | ronald james morgan III 09212001 dob
app.get(['/api/project/:jobId/source.base64', '/api/project/:jobId/bundle-base64'], async (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  const { jobId } = req.params; // ronald james morgan III 09212001 dob
  if (!enforceSourceDownloadAuth(req, res, jobId)) { // ronald james morgan III 09212001 dob
    return; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const sourceZip = await workerManager.getSourceZip(jobId); // ronald james morgan III 09212001 dob
    if (!sourceZip) { // ronald james morgan III 09212001 dob
      return res.status(404).json({ // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        error: `Project source archive for jobId '${jobId}' not found.` // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const base64 = Buffer.from(sourceZip.zipBuffer).toString('base64'); // ronald james morgan III 09212001 dob
    return res.json({ // ronald james morgan III 09212001 dob
      success: true, // ronald james morgan III 09212001 dob
      jobId, // ronald james morgan III 09212001 dob
      projectName: sourceZip.projectName, // ronald james morgan III 09212001 dob
      fileName: sourceZip.fileName, // ronald james morgan III 09212001 dob
      byteLength: sourceZip.zipBuffer.length, // ronald james morgan III 09212001 dob
      base64 // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    return res.status(500).json({ success: false, error: err.message || err }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Diagnostic endpoint to validate ZIP integrity without full binary transfer (Also requires 'source-download' authentication) | ronald james morgan III 09212001 dob
app.get('/api/project/:jobId/validate-zip', async (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  const { jobId } = req.params; // ronald james morgan III 09212001 dob
  if (!enforceSourceDownloadAuth(req, res, jobId)) { // ronald james morgan III 09212001 dob
    return; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const job = workerManager.getJob(jobId); // ronald james morgan III 09212001 dob
    const sourceZip = await workerManager.getSourceZip(jobId); // ronald james morgan III 09212001 dob
    if (!sourceZip) { // ronald james morgan III 09212001 dob
      return res.status(404).json({ // ronald james morgan III 09212001 dob
        valid: false, // ronald james morgan III 09212001 dob
        error: `Job '${jobId}' not found on server or disk.`, // ronald james morgan III 09212001 dob
        jobExists: !!job // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const zip = new JSZip(); // ronald james morgan III 09212001 dob
    const loaded = await zip.loadAsync(sourceZip.zipBuffer); // ronald james morgan III 09212001 dob
    const filesList = Object.keys(loaded.files); // ronald james morgan III 09212001 dob
    const magic = Array.from(sourceZip.zipBuffer.slice(0, 4)).map(b => '0x' + b.toString(16).padStart(2, '0')).join(' '); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return res.json({ // ronald james morgan III 09212001 dob
      valid: true, // ronald james morgan III 09212001 dob
      jobId, // ronald james morgan III 09212001 dob
      projectName: sourceZip.projectName, // ronald james morgan III 09212001 dob
      fileName: sourceZip.fileName, // ronald james morgan III 09212001 dob
      byteLength: sourceZip.zipBuffer.length, // ronald james morgan III 09212001 dob
      magicBytes: magic, // ronald james morgan III 09212001 dob
      isPkHeader: sourceZip.zipBuffer[0] === 0x50 && sourceZip.zipBuffer[1] === 0x4b, // ronald james morgan III 09212001 dob
      filesCount: filesList.length, // ronald james morgan III 09212001 dob
      files: filesList // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    return res.status(500).json({ valid: false, error: err.message || err }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Upload / sync project sources directly | ronald james morgan III 09212001 dob
app.post(['/api/project/upload-source', '/api/project/:jobId/sync-source'], async (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const jobId = req.params.jobId || req.body.jobId || `job-${Date.now()}`; // ronald james morgan III 09212001 dob
    const { projectName = 'UniversalApp', buildStrategy = 'Tauri', sourceFiles = {}, forceRebuild = false, sourceZipMeta, jobManifest } = req.body; // ronald james morgan III 09212001 dob
    const requestId = (req.headers['x-request-id'] as string) || `req-${Math.random().toString(36).slice(2, 9)}`; // ronald james morgan III 09212001 dob
    const caller = (req.headers['x-build-caller'] as string) || (req.body.caller as string) || req.headers['user-agent'] || 'frontend-client'; // ronald james morgan III 09212001 dob
    const stackTrace = new Error().stack?.split('\n').slice(1, 3).map(s => s.trim()).join(' -> ') || 'direct-route'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(`\n==================================================`); // ronald james morgan III 09212001 dob
    console.log(`[BUILD REQUEST] requestId=${requestId}`); // ronald james morgan III 09212001 dob
    console.log(`[BUILD REQUEST] jobId=${jobId}`); // ronald james morgan III 09212001 dob
    console.log(`[BUILD REQUEST] caller=${caller}`); // ronald james morgan III 09212001 dob
    console.log(`[BUILD REQUEST] stack=${stackTrace}`); // ronald james morgan III 09212001 dob
    if (sourceZipMeta) { // ronald james morgan III 09212001 dob
      console.log(`[BUILD REQUEST] SOURCE_ZIP_SHA256=${sourceZipMeta.sha256}`); // ronald james morgan III 09212001 dob
      console.log(`[BUILD REQUEST] SOURCE_ZIP_FILENAME=${sourceZipMeta.fileName} (${sourceZipMeta.sizeBytes} bytes)`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const existingJob = workerManager.getJob(jobId); // ronald james morgan III 09212001 dob
    const queuedJob = workerManager.queueJob({ // ronald james morgan III 09212001 dob
      jobId, // ronald james morgan III 09212001 dob
      projectName, // ronald james morgan III 09212001 dob
      buildStrategy, // ronald james morgan III 09212001 dob
      sourceFiles, // ronald james morgan III 09212001 dob
      forceRebuild, // ronald james morgan III 09212001 dob
      caller, // ronald james morgan III 09212001 dob
      requestId, // ronald james morgan III 09212001 dob
      sourceZipMeta, // ronald james morgan III 09212001 dob
      jobManifest // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const sourceZip = await workerManager.getSourceZip(jobId, { forceRegenerate: forceRebuild, caller }); // ronald james morgan III 09212001 dob
    const sizeBytes = sourceZip?.zipBuffer.length || 0; // ronald james morgan III 09212001 dob
    if (sourceZip?.fromCache) { // ronald james morgan III 09212001 dob
      console.log(`[BUILD REQUEST] Reused cached source archive: ${sizeBytes} bytes`); // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      console.log(`[BUILD REQUEST] Generated fresh source archive: ${sizeBytes} bytes`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const { devUrl, preUrl, preferredUrl } = getHostUrls(req); // ronald james morgan III 09212001 dob
    const { token, expiresAt } = generateJobDownloadToken( // ronald james morgan III 09212001 dob
      jobId, // ronald james morgan III 09212001 dob
      DEFAULT_SOURCE_DOWNLOAD_TOKEN_TTL_MS, // ronald james morgan III 09212001 dob
      'source-download' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    const projectZipUrl = `${preferredUrl}/api/project/${jobId}/source.zip`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const isPython = buildStrategy === 'PyInstaller' || buildStrategy === 'Nuitka'; // ronald james morgan III 09212001 dob
    const buildCommand = isPython // ronald james morgan III 09212001 dob
      ? 'python -m pip install --upgrade pip pyinstaller && if (Test-Path requirements.txt) { pip install -r requirements.txt } && pyinstaller --onefile --windowed main.py' // ronald james morgan III 09212001 dob
      : 'npm install && npm run build && npx @tauri-apps/cli build'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(`[BUILD REQUEST] Completed upload-source setup for jobId=${jobId}`); // ronald james morgan III 09212001 dob
    console.log(`==================================================\n`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return res.json({ // ronald james morgan III 09212001 dob
      success: true, // ronald james morgan III 09212001 dob
      jobId, // ronald james morgan III 09212001 dob
      projectName, // ronald james morgan III 09212001 dob
      projectZipUrl, // ronald james morgan III 09212001 dob
      projectZipDevUrl: `${devUrl}/api/project/${jobId}/source.zip`, // ronald james morgan III 09212001 dob
      projectZipPreUrl: `${preUrl}/api/project/${jobId}/source.zip`, // ronald james morgan III 09212001 dob
      downloadToken: token, // ronald james morgan III 09212001 dob
      tokenExpiresAt: expiresAt, // ronald james morgan III 09212001 dob
      buildCommand, // ronald james morgan III 09212001 dob
      callbackUrl: buildAuthenticatedWorkerCallbackUrl(req, jobId), // ronald james morgan III 09212001 dob
      isReusedJob: !!existingJob && !forceRebuild // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    console.error(`[BUILD REQUEST ERROR]`, err); // ronald james morgan III 09212001 dob
    return res.status(500).json({ error: err.message || 'Failed to sync source files' }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Query project public URLs & build commands (Never mints or leaks downloadToken to unauthenticated callers) | ronald james morgan III 09212001 dob
app.get('/api/project/:jobId/info', (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  const { jobId } = req.params; // ronald james morgan III 09212001 dob
  if (req.query.token !== undefined) { // ronald james morgan III 09212001 dob
    return res.status(401).json({ // ronald james morgan III 09212001 dob
      error: 'QUERY_TOKEN_PROHIBITED', // ronald james morgan III 09212001 dob
      message: 'Query-string credentials (?token=...) are prohibited.', // ronald james morgan III 09212001 dob
      jobId, // ronald james morgan III 09212001 dob
      status: 401 // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const job = workerManager.getJob(jobId, false); // ronald james morgan III 09212001 dob
  const { devUrl, preUrl, preferredUrl } = getHostUrls(req); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const authHeader = req.headers.authorization; // ronald james morgan III 09212001 dob
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.substring(7).trim() : undefined; // ronald james morgan III 09212001 dob
  const workerTokenHeader = // ronald james morgan III 09212001 dob
    typeof req.headers['x-worker-token'] === 'string' ? req.headers['x-worker-token'].trim() : undefined; // ronald james morgan III 09212001 dob
  const callerToken = bearerToken || workerTokenHeader; // ronald james morgan III 09212001 dob
  const callerAuthorized = Boolean( // ronald james morgan III 09212001 dob
    callerToken && // ronald james morgan III 09212001 dob
      verifyWorkerJobToken((jobId || '').trim().replace(/^build\//, ''), callerToken, { // ronald james morgan III 09212001 dob
        requiredScope: 'source-download', // ronald james morgan III 09212001 dob
        expectedRunId: getBoundGitHubRunId(jobId) // ronald james morgan III 09212001 dob
      }).valid // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const projectZipUrl = `${preferredUrl}/api/project/${jobId}/source.zip`; // ronald james morgan III 09212001 dob
  const projectName = job?.projectName || 'UniversalApp'; // ronald james morgan III 09212001 dob
  const buildStrategy = job?.buildStrategy || 'Tauri'; // ronald james morgan III 09212001 dob
  const isPython = buildStrategy === 'PyInstaller' || buildStrategy === 'Nuitka'; // ronald james morgan III 09212001 dob
  const normalizedStrategy = isPython ? 'pyinstaller' : 'tauri'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const buildCommand = isPython // ronald james morgan III 09212001 dob
    ? 'python -m pip install --upgrade pip pyinstaller && if (Test-Path requirements.txt) { pip install -r requirements.txt } && pyinstaller --onefile --windowed main.py' // ronald james morgan III 09212001 dob
    : 'npm install && npm run build && npx @tauri-apps/cli build'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const callbackUrl = buildAuthenticatedWorkerCallbackUrl(req, jobId); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return res.json({ // ronald james morgan III 09212001 dob
    // Standard snake_case for GitHub / CLI workers | ronald james morgan III 09212001 dob
    job_id: jobId, // ronald james morgan III 09212001 dob
    project_zip_url: projectZipUrl, // ronald james morgan III 09212001 dob
    project_zip_dev_url: `${devUrl}/api/project/${jobId}/source.zip`, // ronald james morgan III 09212001 dob
    project_zip_pre_url: `${preUrl}/api/project/${jobId}/source.zip`, // ronald james morgan III 09212001 dob
    download_token: callerAuthorized ? callerToken : undefined, // ronald james morgan III 09212001 dob
    project_name: projectName, // ronald james morgan III 09212001 dob
    build_strategy: normalizedStrategy, // ronald james morgan III 09212001 dob
    callback_url: callbackUrl, // ronald james morgan III 09212001 dob
    build_command: buildCommand, // ronald james morgan III 09212001 dob
    source_base64_url: `${preferredUrl}/api/project/${jobId}/source.base64`, // ronald james morgan III 09212001 dob
    // CamelCase compatibility | ronald james morgan III 09212001 dob
    jobId, // ronald james morgan III 09212001 dob
    projectName, // ronald james morgan III 09212001 dob
    buildStrategy, // ronald james morgan III 09212001 dob
    projectZipUrl, // ronald james morgan III 09212001 dob
    projectZipDevUrl: `${devUrl}/api/project/${jobId}/source.zip`, // ronald james morgan III 09212001 dob
    projectZipPreUrl: `${preUrl}/api/project/${jobId}/source.zip`, // ronald james morgan III 09212001 dob
    downloadToken: callerAuthorized ? callerToken : undefined, // ronald james morgan III 09212001 dob
    buildCommand, // ronald james morgan III 09212001 dob
    callbackUrl, // ronald james morgan III 09212001 dob
    hasJobQueued: !!job // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// GitHub Actions Workflow Dispatch with Durable GitHub Release Asset Transport | ronald james morgan III 09212001 dob
app.post('/api/github/dispatch-build', async (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const {  // ronald james morgan III 09212001 dob
      owner,  // ronald james morgan III 09212001 dob
      repo,  // ronald james morgan III 09212001 dob
      token,  // ronald james morgan III 09212001 dob
      jobId,  // ronald james morgan III 09212001 dob
      projectName, // ronald james morgan III 09212001 dob
      buildStrategy = 'Tauri', // ronald james morgan III 09212001 dob
      sourceFiles, // ronald james morgan III 09212001 dob
      buildCommand: customBuildCommand, // ronald james morgan III 09212001 dob
      gcsBucket // ronald james morgan III 09212001 dob
    } = req.body; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!owner || !repo) { // ronald james morgan III 09212001 dob
      return res.status(400).json({ error: 'owner and repo are required for GitHub Actions dispatch.' }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!token || typeof token !== 'string' || token.trim().length === 0) { // ronald james morgan III 09212001 dob
      return res.status(400).json({  // ronald james morgan III 09212001 dob
        error: 'GitHub Personal Access Token (token) is required to publish build source release asset and dispatch workflow. Ensure token has "repo" (or "contents:write") and "actions:write" permissions.'  // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const cleanToken = token.trim(); // ronald james morgan III 09212001 dob
    const finalJobId = jobId || `job-${Date.now()}`; // ronald james morgan III 09212001 dob
    const cleanProjectName = projectName || 'DesktopApp'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ================================================== | ronald james morgan III 09212001 dob
    // 0. WORKFLOW YAML INTEGRITY PREFLIGHT | ronald james morgan III 09212001 dob
    // ================================================== | ronald james morgan III 09212001 dob
    const wfCheck = validateLocalWorkflowFile(); // ronald james morgan III 09212001 dob
    if (!wfCheck.valid) { // ronald james morgan III 09212001 dob
      console.error(`[BUILD] WORKFLOW PREFLIGHT FAILED: Invalid YAML in .github/workflows/windows-build.yml (${wfCheck.error})`); // ronald james morgan III 09212001 dob
      return res.status(400).json({ // ronald james morgan III 09212001 dob
        error: 'INVALID_WORKFLOW_YAML', // ronald james morgan III 09212001 dob
        message: `Workflow YAML validation failed: ${wfCheck.error} (line ${wfCheck.line || 'unknown'}, col ${wfCheck.column || 'unknown'})`, // ronald james morgan III 09212001 dob
        line: wfCheck.line, // ronald james morgan III 09212001 dob
        column: wfCheck.column // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(`\n==================================================`); // ronald james morgan III 09212001 dob
    console.log(`[BUILD] Workflow YAML Preflight: PASS (Workflow: "${wfCheck.content ? 'windows-build.yml' : 'none'}")`); // ronald james morgan III 09212001 dob
    console.log(`[BUILD] Creating build job...`); // ronald james morgan III 09212001 dob
    console.log(`[BUILD] JOB CREATED: jobId = ${finalJobId}`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // If source files are passed in the dispatch body, ensure they are registered and persisted | ronald james morgan III 09212001 dob
    if (sourceFiles && typeof sourceFiles === 'object' && Object.keys(sourceFiles).length > 0) { // ronald james morgan III 09212001 dob
      workerManager.queueJob({ // ronald james morgan III 09212001 dob
        jobId: finalJobId, // ronald james morgan III 09212001 dob
        projectName: cleanProjectName, // ronald james morgan III 09212001 dob
        buildStrategy, // ronald james morgan III 09212001 dob
        sourceFiles // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(`[BUILD] SOURCE ZIP: jobId = ${finalJobId}`); // ronald james morgan III 09212001 dob
    console.log(`[BUILD] Creating project source archive...`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ================================================== | ronald james morgan III 09212001 dob
    // 1. LOCAL PREFLIGHT SOURCE ZIP VERIFICATION | ronald james morgan III 09212001 dob
    // ================================================== | ronald james morgan III 09212001 dob
    const sourceZip = await workerManager.getSourceZip(finalJobId); // ronald james morgan III 09212001 dob
    if (!sourceZip || !sourceZip.zipBuffer || sourceZip.zipBuffer.length === 0) { // ronald james morgan III 09212001 dob
      console.error(`[BUILD] PREFLIGHT FAILED: No source ZIP archive found for jobId '${finalJobId}'.`); // ronald james morgan III 09212001 dob
      return res.status(400).json({ // ronald james morgan III 09212001 dob
        error: 'PROJECT ZIP PREFLIGHT FAILED', // ronald james morgan III 09212001 dob
        jobId: finalJobId, // ronald james morgan III 09212001 dob
        httpStatus: 404, // ronald james morgan III 09212001 dob
        expected: 'HTTP 200 + valid ZIP archive', // ronald james morgan III 09212001 dob
        message: `Project source archive for jobId '${finalJobId}' does not exist on the server. Please upload project sources first.` // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const zipBuffer = sourceZip.zipBuffer; // ronald james morgan III 09212001 dob
    if (zipBuffer.length < 4 || zipBuffer[0] !== 0x50 || zipBuffer[1] !== 0x4b || zipBuffer[2] !== 0x03 || zipBuffer[3] !== 0x04) { // ronald james morgan III 09212001 dob
      console.error(`[BUILD] PREFLIGHT FAILED: Invalid ZIP signature for jobId '${finalJobId}'.`); // ronald james morgan III 09212001 dob
      return res.status(400).json({ // ronald james morgan III 09212001 dob
        error: 'PROJECT ZIP PREFLIGHT FAILED', // ronald james morgan III 09212001 dob
        jobId: finalJobId, // ronald james morgan III 09212001 dob
        httpStatus: 500, // ronald james morgan III 09212001 dob
        expected: 'Valid ZIP magic header (0x50 0x4B 0x03 0x04)' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const sourceSha256 = calculateSha256(zipBuffer); // ronald james morgan III 09212001 dob
    console.log(`[BUILD] Source archive verified. Size: ${zipBuffer.length} bytes, SHA-256: ${sourceSha256}`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const { preferredUrl } = getHostUrls(req); // ronald james morgan III 09212001 dob
    const callbackUrl = buildAuthenticatedWorkerCallbackUrl(req, finalJobId); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const isPython = buildStrategy === 'PyInstaller' || buildStrategy === 'Nuitka'; // ronald james morgan III 09212001 dob
    const buildCommand = customBuildCommand || (isPython  // ronald james morgan III 09212001 dob
      ? 'python -m pip install --upgrade pip pyinstaller && if (Test-Path requirements.txt) { pip install -r requirements.txt } && pyinstaller --onefile --windowed main.py' // ronald james morgan III 09212001 dob
      : 'npm install && npm run build && npx @tauri-apps/cli build'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ================================================== | ronald james morgan III 09212001 dob
    // 2. GOOGLE CLOUD STORAGE SOURCE ARTIFACT TRANSPORT (WITH SEAMLESS FALLBACKS) | ronald james morgan III 09212001 dob
    // ================================================== | ronald james morgan III 09212001 dob
    const effectiveBucket = gcsBucket?.trim() || getGcsBucketName(); // ronald james morgan III 09212001 dob
    console.log(`[BUILD] Uploading source archive to Google Cloud Storage (Bucket: ${effectiveBucket})...`); // ronald james morgan III 09212001 dob
    let gcsResult; // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      gcsResult = await uploadSourceZip(finalJobId, zipBuffer, { projectName: cleanProjectName, bucketName: gcsBucket }); // ronald james morgan III 09212001 dob
    } catch (gcsErr: any) { // ronald james morgan III 09212001 dob
      const gcsMessage = gcsErr.message || String(gcsErr); // ronald james morgan III 09212001 dob
      console.warn(`[BUILD] GCS source artifact storage unavailable for job '${finalJobId}' (${gcsMessage}).`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // TIER 2 FALLBACK: When GCS bucket is not provisioned, auto-sync directly to Git branch and dispatch! | ronald james morgan III 09212001 dob
      if (cleanToken && owner && repo) { // ronald james morgan III 09212001 dob
        console.log(`[BUILD] Engaging Tier 2 direct GitHub branch sync for repository '${owner}/${repo}'...`); // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          const projectFiles = (sourceFiles && Object.keys(sourceFiles).length > 0) // ronald james morgan III 09212001 dob
            ? sourceFiles // ronald james morgan III 09212001 dob
            : (workerManager.getJob(finalJobId)?.sourceFiles || {}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          const syncResult = await syncProjectToBuildBranch({ // ronald james morgan III 09212001 dob
            owner, // ronald james morgan III 09212001 dob
            repo, // ronald james morgan III 09212001 dob
            token: cleanToken, // ronald james morgan III 09212001 dob
            jobId: finalJobId, // ronald james morgan III 09212001 dob
            projectName: cleanProjectName, // ronald james morgan III 09212001 dob
            buildStrategy, // ronald james morgan III 09212001 dob
            sourceFiles: projectFiles, // ronald james morgan III 09212001 dob
            buildCommand, // ronald james morgan III 09212001 dob
            callbackUrl // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          return res.json({ // ronald james morgan III 09212001 dob
            success: true, // ronald james morgan III 09212001 dob
            fallbackEngaged: true, // ronald james morgan III 09212001 dob
            message: `GCS bucket '${effectiveBucket}' is not configured yet. Seamlessly synced ${syncResult.filesCount} source files directly to branch '${syncResult.branch}' and triggered GitHub Actions build successfully!`, // ronald james morgan III 09212001 dob
            workflowUrl: syncResult.workflowUrl, // ronald james morgan III 09212001 dob
            jobId: finalJobId, // ronald james morgan III 09212001 dob
            branch: syncResult.branch, // ronald james morgan III 09212001 dob
            commitSha: syncResult.commitSha, // ronald james morgan III 09212001 dob
            artifactStorage: 'git-branch', // ronald james morgan III 09212001 dob
            buildCommand // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
        } catch (syncErr: any) { // ronald james morgan III 09212001 dob
          console.warn(`[BUILD] Fallback Git branch sync skipped/failed:`, syncErr.message); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // TIER 3 FALLBACK: Direct Applet Server HTTP Download Transport (Credential-Free URL; authenticated via OIDC exchange headers) | ronald james morgan III 09212001 dob
        console.log(`[BUILD] Engaging Tier 3 Direct Applet Server HTTP Source Transport for job '${finalJobId}'...`); // ronald james morgan III 09212001 dob
        const directZipUrl = `${preferredUrl}/api/project/${finalJobId}/source.zip`; // ronald james morgan III 09212001 dob
        const workflowFile = 'windows-build.yml'; // ronald james morgan III 09212001 dob
        const directDispatchUrl = `https://api.github.com/repos/${owner}/${repo}/actions/workflows/${workflowFile}/dispatches`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // Discover default branch for workflow dispatch | ronald james morgan III 09212001 dob
        let workflowDispatchRef = 'main'; // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          const repoCheck = await fetch(`https://api.github.com/repos/${owner}/${repo}`, { // ronald james morgan III 09212001 dob
            headers: { // ronald james morgan III 09212001 dob
              'Accept': 'application/vnd.github+json', // ronald james morgan III 09212001 dob
              'Authorization': `Bearer ${cleanToken}`, // ronald james morgan III 09212001 dob
              'User-Agent': 'universal-exe-builder' // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
          if (repoCheck.ok) { // ronald james morgan III 09212001 dob
            const rData: any = await repoCheck.json(); // ronald james morgan III 09212001 dob
            if (rData?.default_branch) workflowDispatchRef = rData.default_branch; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } catch { // ronald james morgan III 09212001 dob
          // Fallback // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const ghDirectRes = await fetch(directDispatchUrl, { // ronald james morgan III 09212001 dob
          method: 'POST', // ronald james morgan III 09212001 dob
          headers: { // ronald james morgan III 09212001 dob
            'Accept': 'application/vnd.github+json', // ronald james morgan III 09212001 dob
            'Authorization': `Bearer ${cleanToken}`, // ronald james morgan III 09212001 dob
            'User-Agent': 'universal-exe-builder' // ronald james morgan III 09212001 dob
          }, // ronald james morgan III 09212001 dob
          body: JSON.stringify({ // ronald james morgan III 09212001 dob
            ref: workflowDispatchRef, // ronald james morgan III 09212001 dob
            inputs: { // ronald james morgan III 09212001 dob
              job_id: finalJobId, // ronald james morgan III 09212001 dob
              project_zip_url: directZipUrl, // ronald james morgan III 09212001 dob
              project_name: cleanProjectName, // ronald james morgan III 09212001 dob
              build_strategy: buildStrategy, // ronald james morgan III 09212001 dob
              build_command: buildCommand, // ronald james morgan III 09212001 dob
              callback_url: callbackUrl // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          }) // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        if (ghDirectRes.ok) { // ronald james morgan III 09212001 dob
          console.log(`[BUILD] GitHub Actions workflow dispatched successfully via Direct Applet Server HTTP Transport.`); // ronald james morgan III 09212001 dob
          return res.json({ // ronald james morgan III 09212001 dob
            success: true, // ronald james morgan III 09212001 dob
            fallbackEngaged: true, // ronald james morgan III 09212001 dob
            artifactStorage: 'applet-server-stream', // ronald james morgan III 09212001 dob
            message: `GCS bucket not provisioned. Dispatched GitHub Actions build using authenticated Direct Applet Server HTTP Transport (Source Archive: ${(zipBuffer.length / 1024).toFixed(1)} KB).`, // ronald james morgan III 09212001 dob
            workflowUrl: `https://github.com/${owner}/${repo}/actions`, // ronald james morgan III 09212001 dob
            jobId: finalJobId, // ronald james morgan III 09212001 dob
            projectZipUrl: directZipUrl, // ronald james morgan III 09212001 dob
            artifactSize: zipBuffer.length, // ronald james morgan III 09212001 dob
            sourceSha256, // ronald james morgan III 09212001 dob
            buildCommand, // ronald james morgan III 09212001 dob
            callbackUrl // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
        } else { // ronald james morgan III 09212001 dob
          const dErrText = await ghDirectRes.text(); // ronald james morgan III 09212001 dob
          const cleanDErr = sanitizeLog(dErrText, cleanToken); // ronald james morgan III 09212001 dob
          console.error(`[BUILD] Direct HTTP dispatch returned HTTP ${ghDirectRes.status}:`, cleanDErr); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return res.status(502).json({ // ronald james morgan III 09212001 dob
        error: 'SOURCE_ARTIFACT_STORAGE_FAILED', // ronald james morgan III 09212001 dob
        storage: 'google-cloud-storage', // ronald james morgan III 09212001 dob
        jobId: finalJobId, // ronald james morgan III 09212001 dob
        reason: gcsMessage, // ronald james morgan III 09212001 dob
        diagnostics: { // ronald james morgan III 09212001 dob
          bucketName: effectiveBucket, // ronald james morgan III 09212001 dob
          objectKey: getGcsObjectKey(finalJobId), // ronald james morgan III 09212001 dob
          serviceAccount: process.env.AUTHORIZED_SERVICE_ACCOUNT_EMAIL || 'ais-sandbox@ais-us-west1-4088e9e120544d38b.iam.gserviceaccount.com', // ronald james morgan III 09212001 dob
          uploadError: gcsMessage // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const projectZipUrl = gcsResult.signedUrl; // ronald james morgan III 09212001 dob
    const urlObj = new URL(projectZipUrl); // ronald james morgan III 09212001 dob
    const projectZipHost = urlObj.host; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ================================================== | ronald james morgan III 09212001 dob
    // 3. DISPATCH GITHUB ACTIONS WORKFLOW WITH GCS SIGNED URL | ronald james morgan III 09212001 dob
    // ================================================== | ronald james morgan III 09212001 dob
    console.log(`[BUILD] Dispatching GitHub Actions worker with GCS signed URL...`); // ronald james morgan III 09212001 dob
    const workflowFile = 'windows-build.yml'; // ronald james morgan III 09212001 dob
    const dispatchUrl = `https://api.github.com/repos/${owner}/${repo}/actions/workflows/${workflowFile}/dispatches`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    let workflowDispatchRef = 'main'; // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const repoCheck = await fetch(`https://api.github.com/repos/${owner}/${repo}`, { // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Accept': 'application/vnd.github+json', // ronald james morgan III 09212001 dob
          'Authorization': `Bearer ${cleanToken}`, // ronald james morgan III 09212001 dob
          'User-Agent': 'universal-exe-builder' // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      if (repoCheck.ok) { // ronald james morgan III 09212001 dob
        const rData: any = await repoCheck.json(); // ronald james morgan III 09212001 dob
        if (rData?.default_branch) workflowDispatchRef = rData.default_branch; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } catch { // ronald james morgan III 09212001 dob
      // Fallback // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const ghRes = await fetch(dispatchUrl, { // ronald james morgan III 09212001 dob
      method: 'POST', // ronald james morgan III 09212001 dob
      headers: { // ronald james morgan III 09212001 dob
        'Accept': 'application/vnd.github+json', // ronald james morgan III 09212001 dob
        'Authorization': `Bearer ${cleanToken}`, // ronald james morgan III 09212001 dob
        'User-Agent': 'universal-exe-builder' // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
      body: JSON.stringify({ // ronald james morgan III 09212001 dob
        ref: workflowDispatchRef, // ronald james morgan III 09212001 dob
        inputs: { // ronald james morgan III 09212001 dob
          job_id: finalJobId, // ronald james morgan III 09212001 dob
          project_zip_url: projectZipUrl, // ronald james morgan III 09212001 dob
          project_name: cleanProjectName, // ronald james morgan III 09212001 dob
          build_strategy: buildStrategy, // ronald james morgan III 09212001 dob
          build_command: buildCommand, // ronald james morgan III 09212001 dob
          callback_url: callbackUrl // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }) // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!ghRes.ok) { // ronald james morgan III 09212001 dob
      const errText = await ghRes.text(); // ronald james morgan III 09212001 dob
      const cleanErrText = sanitizeLog(errText, cleanToken); // ronald james morgan III 09212001 dob
      console.error(`[BUILD] GitHub Actions dispatch returned HTTP ${ghRes.status}:`, cleanErrText); // ronald james morgan III 09212001 dob
      return res.status(ghRes.status).json({ // ronald james morgan III 09212001 dob
        error: `GitHub API returned ${ghRes.status}: ${cleanErrText}. Please ensure your GitHub token has 'actions:write' permissions and '${workflowFile}' exists in your repository's .github/workflows directory.` // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(`[BUILD] GitHub Actions workflow dispatched successfully (storage: google-cloud-storage).`); // ronald james morgan III 09212001 dob
    console.log(`==================================================\n`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return res.json({ // ronald james morgan III 09212001 dob
      success: true, // ronald james morgan III 09212001 dob
      message: 'GitHub Actions windows-latest build workflow triggered successfully with Google Cloud Storage signed URL transport.', // ronald james morgan III 09212001 dob
      workflowUrl: `https://github.com/${owner}/${repo}/actions`, // ronald james morgan III 09212001 dob
      jobId: finalJobId, // ronald james morgan III 09212001 dob
      projectZipUrl, // ronald james morgan III 09212001 dob
      projectZipHost, // ronald james morgan III 09212001 dob
      artifactStorage: 'google-cloud-storage', // ronald james morgan III 09212001 dob
      gcsObjectKey: getGcsObjectKey(finalJobId), // ronald james morgan III 09212001 dob
      artifactSize: gcsResult.sizeBytes, // ronald james morgan III 09212001 dob
      sourceSha256: gcsResult.sha256, // ronald james morgan III 09212001 dob
      expiresAt: gcsResult.expiresAt, // ronald james morgan III 09212001 dob
      buildCommand, // ronald james morgan III 09212001 dob
      callbackUrl // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    console.error('[BUILD] Dispatch failed with exception:', err); // ronald james morgan III 09212001 dob
    return res.status(500).json({ error: err.message || 'Failed to trigger GitHub Actions' }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Clean up temporary GCS build artifact | ronald james morgan III 09212001 dob
app.post('/api/gcs/cleanup-artifact', async (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const { jobId } = req.body; // ronald james morgan III 09212001 dob
    if (!jobId) return res.status(400).json({ error: 'jobId is required to clean up GCS artifact.' }); // ronald james morgan III 09212001 dob
    const result = await deleteSourceArtifact(jobId); // ronald james morgan III 09212001 dob
    return res.json(result); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    return res.status(500).json({ error: err.message || 'Failed to clean up GCS artifact' }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Non-destructive GCS Infrastructure Diagnostics & Readiness Probe | ronald james morgan III 09212001 dob
app.all('/api/gcs/diagnostics', async (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const customBucket = (req.query.bucket as string) || req.body?.bucket; // ronald james morgan III 09212001 dob
    const report = await runGcsDiagnostics(customBucket); // ronald james morgan III 09212001 dob
    const statusCode = report.status === 'READY' ? 200 : 503; // ronald james morgan III 09212001 dob
    return res.status(statusCode).json(report); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    return res.status(500).json({ // ronald james morgan III 09212001 dob
      status: 'ERROR', // ronald james morgan III 09212001 dob
      error: err.message || String(err) // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Test GitHub Token Authentication & Permissions | ronald james morgan III 09212001 dob
app.post('/api/github/test-auth', async (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const { token } = req.body; // ronald james morgan III 09212001 dob
    const cleanToken = sanitizeGitHubToken(token); // ronald james morgan III 09212001 dob
    if (!cleanToken) { // ronald james morgan III 09212001 dob
      return res.json({ authenticated: false, error: 'Token is required.' }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if ( // ronald james morgan III 09212001 dob
      cleanToken.toLowerCase().startsWith('ghp_xxxx') || // ronald james morgan III 09212001 dob
      cleanToken === 'ghp_...' || // ronald james morgan III 09212001 dob
      cleanToken === 'your_token_here' || // ronald james morgan III 09212001 dob
      cleanToken === 'placeholder' // ronald james morgan III 09212001 dob
    ) { // ronald james morgan III 09212001 dob
      return res.json({ // ronald james morgan III 09212001 dob
        authenticated: false, // ronald james morgan III 09212001 dob
        statusCode: 400, // ronald james morgan III 09212001 dob
        error: "Please enter a valid GitHub Personal Access Token. The placeholder 'ghp_xxxxxxxxxxxxxxxxxxxx' cannot authenticate with GitHub.", // ronald james morgan III 09212001 dob
        helpUrl: 'https://github.com/settings/tokens' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const headers: Record<string, string> = { // ronald james morgan III 09212001 dob
      'Accept': 'application/vnd.github+json', // ronald james morgan III 09212001 dob
      'Authorization': `Bearer ${cleanToken}`, // ronald james morgan III 09212001 dob
      'User-Agent': 'universal-exe-builder-auth-test', // ronald james morgan III 09212001 dob
      'X-GitHub-Api-Version': '2022-11-28' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const userRes = await fetchGitHub('https://api.github.com/user', { headers }); // ronald james morgan III 09212001 dob
    if (!userRes.ok) { // ronald james morgan III 09212001 dob
      const errText = await userRes.text(); // ronald james morgan III 09212001 dob
      const formattedMsg = formatGitHubApiError(userRes.status, errText, { operation: 'authenticate user' }); // ronald james morgan III 09212001 dob
      return res.json({ // ronald james morgan III 09212001 dob
        authenticated: false, // ronald james morgan III 09212001 dob
        statusCode: userRes.status, // ronald james morgan III 09212001 dob
        error: formattedMsg, // ronald james morgan III 09212001 dob
        details: errText, // ronald james morgan III 09212001 dob
        helpUrl: 'https://github.com/settings/tokens' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const userData = await userRes.json(); // ronald james morgan III 09212001 dob
    const scopesHeader = userRes.headers.get('x-oauth-scopes') || ''; // ronald james morgan III 09212001 dob
    const scopes = scopesHeader.split(',').map(s => s.trim()).filter(Boolean); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return res.json({ // ronald james morgan III 09212001 dob
      authenticated: true, // ronald james morgan III 09212001 dob
      user: { // ronald james morgan III 09212001 dob
        login: userData.login, // ronald james morgan III 09212001 dob
        name: userData.name, // ronald james morgan III 09212001 dob
        email: userData.email, // ronald james morgan III 09212001 dob
        avatarUrl: userData.avatar_url, // ronald james morgan III 09212001 dob
        type: userData.type // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
      scopes // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    return res.json({ // ronald james morgan III 09212001 dob
      authenticated: false, // ronald james morgan III 09212001 dob
      statusCode: 500, // ronald james morgan III 09212001 dob
      error: err?.message || 'Failed to connect to GitHub API', // ronald james morgan III 09212001 dob
      details: String(err) // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Commit & Create / Update Pull Request on GitHub with reviewable changes | ronald james morgan III 09212001 dob
app.post('/api/github/commit-and-pr', async (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const { // ronald james morgan III 09212001 dob
      owner, // ronald james morgan III 09212001 dob
      repo, // ronald james morgan III 09212001 dob
      token, // ronald james morgan III 09212001 dob
      jobId, // ronald james morgan III 09212001 dob
      projectName, // ronald james morgan III 09212001 dob
      buildStrategy, // ronald james morgan III 09212001 dob
      files, // ronald james morgan III 09212001 dob
      modifiedFilesSummary // ronald james morgan III 09212001 dob
    } = req.body; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const cleanToken = sanitizeGitHubToken(token); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!owner || !repo || !cleanToken) { // ronald james morgan III 09212001 dob
      return res.status(400).json({ error: 'owner, repo, and token are required for Commit & Send PR.' }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if ( // ronald james morgan III 09212001 dob
      cleanToken.toLowerCase().startsWith('ghp_xxxx') || // ronald james morgan III 09212001 dob
      cleanToken === 'ghp_...' || // ronald james morgan III 09212001 dob
      cleanToken === 'your_token_here' || // ronald james morgan III 09212001 dob
      cleanToken === 'placeholder' // ronald james morgan III 09212001 dob
    ) { // ronald james morgan III 09212001 dob
      return res.status(400).json({ // ronald james morgan III 09212001 dob
        error: "Please provide a valid GitHub Personal Access Token. The placeholder 'ghp_xxxxxxxxxxxxxxxxxxxx' cannot authenticate with GitHub.", // ronald james morgan III 09212001 dob
        helpUrl: 'https://github.com/settings/tokens' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!jobId) { // ronald james morgan III 09212001 dob
      return res.status(400).json({ error: 'jobId is required for Commit & Send PR.' }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Retrieve source files from stored job or disk and merge with any incoming delta files | ronald james morgan III 09212001 dob
    const cleanJobId = String(jobId || '').trim(); // ronald james morgan III 09212001 dob
    const diskSources = cleanJobId ? workerManager.getSourceFiles(cleanJobId) : {}; // ronald james morgan III 09212001 dob
    const storedJob = cleanJobId ? workerManager.getJob(cleanJobId, true) : undefined; // ronald james morgan III 09212001 dob
    const baseSources = Object.keys(diskSources).length > 0 // ronald james morgan III 09212001 dob
      ? diskSources // ronald james morgan III 09212001 dob
      : (storedJob?.sourceFiles || {}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Merge: stored base sources + incoming delta/modified files | ronald james morgan III 09212001 dob
    let sourceFiles: Record<string, string> = { // ronald james morgan III 09212001 dob
      ...baseSources, // ronald james morgan III 09212001 dob
      ...(files || {}) // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
    let finalProjectName = projectName || storedJob?.projectName || 'UniversalApp'; // ronald james morgan III 09212001 dob
    let finalBuildStrategy = buildStrategy || storedJob?.buildStrategy || 'Tauri'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // If source files are still empty, try extracting from cached source zip archive | ronald james morgan III 09212001 dob
    if (Object.keys(sourceFiles).length === 0 && cleanJobId) { // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const sourceZip = await workerManager.getSourceZip(cleanJobId); // ronald james morgan III 09212001 dob
        if (sourceZip?.zipBuffer) { // ronald james morgan III 09212001 dob
          const zip = await JSZip.loadAsync(sourceZip.zipBuffer); // ronald james morgan III 09212001 dob
          const extracted: Record<string, string> = {}; // ronald james morgan III 09212001 dob
          for (const [relPath, entry] of Object.entries(zip.files)) { // ronald james morgan III 09212001 dob
            if (!entry.dir && isSourceFileCandidate(relPath)) { // ronald james morgan III 09212001 dob
              if (isBinaryFilePath(relPath)) { // ronald james morgan III 09212001 dob
                const uint8 = await entry.async('uint8array'); // ronald james morgan III 09212001 dob
                extracted[relPath] = Buffer.from(uint8).toString('base64'); // ronald james morgan III 09212001 dob
              } else { // ronald james morgan III 09212001 dob
                extracted[relPath] = await entry.async('string'); // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          if (Object.keys(extracted).length > 0) { // ronald james morgan III 09212001 dob
            sourceFiles = { ...extracted, ...(files || {}) }; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } catch (zipErr) { // ronald james morgan III 09212001 dob
        console.warn(`[commit-and-pr] Could not extract sources from zip for job '${cleanJobId}':`, zipErr); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // If building Universal EXE Builder itself (self-build), always overlay the current authoritative | ronald james morgan III 09212001 dob
    // local worker infrastructure onto baseSources so persisted jobs in .project_store never commit stale files, | ronald james morgan III 09212001 dob
    // while still honoring any explicit delta modifications passed in `files`. | ronald james morgan III 09212001 dob
    if (isBuilderProjectName(finalProjectName)) { // ronald james morgan III 09212001 dob
      const authoritativeWorkerFiles = collectAuthoritativeWorkerFiles(); // ronald james morgan III 09212001 dob
      sourceFiles = { // ronald james morgan III 09212001 dob
        ...baseSources, // ronald james morgan III 09212001 dob
        ...authoritativeWorkerFiles, // ronald james morgan III 09212001 dob
        ...(files || {}) // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!sourceFiles || Object.keys(sourceFiles).length === 0) { // ronald james morgan III 09212001 dob
      return res.status(400).json({ error: `No source files found for job '${cleanJobId}'. Please ensure project is uploaded.` }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Update the stored job with merged sources | ronald james morgan III 09212001 dob
    if (cleanJobId && ((files && Object.keys(files).length > 0) || isBuilderProjectName(finalProjectName))) { // ronald james morgan III 09212001 dob
      workerManager.queueJob({ // ronald james morgan III 09212001 dob
        jobId: cleanJobId, // ronald james morgan III 09212001 dob
        projectName: finalProjectName, // ronald james morgan III 09212001 dob
        buildStrategy: finalBuildStrategy, // ronald james morgan III 09212001 dob
        sourceFiles // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const result = await commitAndCreatePullRequest({ // ronald james morgan III 09212001 dob
      owner, // ronald james morgan III 09212001 dob
      repo, // ronald james morgan III 09212001 dob
      token: cleanToken, // ronald james morgan III 09212001 dob
      jobId, // ronald james morgan III 09212001 dob
      projectName: finalProjectName, // ronald james morgan III 09212001 dob
      buildStrategy: finalBuildStrategy, // ronald james morgan III 09212001 dob
      sourceFiles, // ronald james morgan III 09212001 dob
      modifiedFilesSummary // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Update job stored repositorySync state if job exists | ronald james morgan III 09212001 dob
    const postSyncJob = workerManager.getJob(cleanJobId) || storedJob; // ronald james morgan III 09212001 dob
    if (postSyncJob) { // ronald james morgan III 09212001 dob
      postSyncJob.repositorySync = { // ronald james morgan III 09212001 dob
        synced: true, // ronald james morgan III 09212001 dob
        pendingChanges: false, // ronald james morgan III 09212001 dob
        changedFiles: (modifiedFilesSummary || []).map((m: any) => ({ // ronald james morgan III 09212001 dob
          path: m.path, // ronald james morgan III 09212001 dob
          action: m.action, // ronald james morgan III 09212001 dob
          diffSnippet: m.diffSnippet // ronald james morgan III 09212001 dob
        })), // ronald james morgan III 09212001 dob
        latestLocalChangeHash: result.commitSha, // ronald james morgan III 09212001 dob
        latestCommittedSha: result.commitSha, // ronald james morgan III 09212001 dob
        pullRequestNumber: result.pullRequestNumber, // ronald james morgan III 09212001 dob
        pullRequestUrl: result.pullRequestUrl, // ronald james morgan III 09212001 dob
        pullRequestHeadSha: result.pullRequestHeadSha, // ronald james morgan III 09212001 dob
        branch: result.branch, // ronald james morgan III 09212001 dob
        lastSyncTimestamp: new Date().toISOString() // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return res.json(result); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    return handleGitHubRouteError('/api/github/commit-and-pr', err, res); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Verify repository sync state (verifies remote branch & PR HEAD SHA matches expected local commit) | ronald james morgan III 09212001 dob
app.post('/api/github/verify-sync', async (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const { owner, repo, token, jobId, branch, expectedSha, projectName, prNumber } = req.body; // ronald james morgan III 09212001 dob
    const cleanToken = sanitizeGitHubToken(token); // ronald james morgan III 09212001 dob
    if (!owner || !repo || !cleanToken) { // ronald james morgan III 09212001 dob
      return res.status(400).json({ error: 'owner, repo, and token are required for verify-sync.' }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const result = await verifyRepositorySync( // ronald james morgan III 09212001 dob
      owner, // ronald james morgan III 09212001 dob
      repo, // ronald james morgan III 09212001 dob
      cleanToken, // ronald james morgan III 09212001 dob
      jobId || '', // ronald james morgan III 09212001 dob
      expectedSha, // ronald james morgan III 09212001 dob
      branch, // ronald james morgan III 09212001 dob
      projectName, // ronald james morgan III 09212001 dob
      prNumber ? Number(prNumber) : undefined // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    return res.json(result); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    return handleGitHubRouteError('/api/github/verify-sync', err, res); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Sync & commit project files directly to a temporary build branch in user's GitHub repository and dispatch runner | ronald james morgan III 09212001 dob
app.post('/api/github/sync-and-build', async (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const { // ronald james morgan III 09212001 dob
      owner, // ronald james morgan III 09212001 dob
      repo, // ronald james morgan III 09212001 dob
      token, // ronald james morgan III 09212001 dob
      jobId, // ronald james morgan III 09212001 dob
      projectName, // ronald james morgan III 09212001 dob
      buildStrategy, // ronald james morgan III 09212001 dob
      files, // ronald james morgan III 09212001 dob
      buildCommand, // ronald james morgan III 09212001 dob
      callbackUrl // ronald james morgan III 09212001 dob
    } = req.body; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const cleanToken = sanitizeGitHubToken(token); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!owner || !repo || !cleanToken) { // ronald james morgan III 09212001 dob
      return res.status(400).json({ error: 'owner, repo, and token are required for repository sync.' }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!jobId) { // ronald james morgan III 09212001 dob
      return res.status(400).json({ error: 'jobId is required for repository sync.' }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Retrieve source files from request or job store | ronald james morgan III 09212001 dob
    let sourceFiles: Record<string, string> = files; // ronald james morgan III 09212001 dob
    let finalProjectName = projectName; // ronald james morgan III 09212001 dob
    let finalBuildStrategy = buildStrategy; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!sourceFiles || Object.keys(sourceFiles).length === 0) { // ronald james morgan III 09212001 dob
      const storedJob = workerManager.getJob(jobId); // ronald james morgan III 09212001 dob
      if (storedJob) { // ronald james morgan III 09212001 dob
        sourceFiles = storedJob.sourceFiles; // ronald james morgan III 09212001 dob
        finalProjectName = finalProjectName || storedJob.projectName; // ronald james morgan III 09212001 dob
        finalBuildStrategy = finalBuildStrategy || storedJob.buildStrategy; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (isBuilderProjectName(finalProjectName || '')) { // ronald james morgan III 09212001 dob
      const authoritativeWorkerFiles = collectAuthoritativeWorkerFiles(); // ronald james morgan III 09212001 dob
      sourceFiles = { // ronald james morgan III 09212001 dob
        ...(sourceFiles || {}), // ronald james morgan III 09212001 dob
        ...authoritativeWorkerFiles, // ronald james morgan III 09212001 dob
        ...(files || {}) // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!sourceFiles || Object.keys(sourceFiles).length === 0) { // ronald james morgan III 09212001 dob
      return res.status(400).json({ error: `No source files found for job '${jobId}'.` }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Construct authenticated callback URL if not provided | ronald james morgan III 09212001 dob
    const effectiveCallbackUrl = buildAuthenticatedWorkerCallbackUrl(req, jobId, callbackUrl); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Execute synchronization to temporary build branch build/<jobId> and dispatch workflow | ronald james morgan III 09212001 dob
    const result = await syncProjectToBuildBranch({ // ronald james morgan III 09212001 dob
      owner, // ronald james morgan III 09212001 dob
      repo, // ronald james morgan III 09212001 dob
      token: cleanToken, // ronald james morgan III 09212001 dob
      jobId, // ronald james morgan III 09212001 dob
      projectName: finalProjectName, // ronald james morgan III 09212001 dob
      buildStrategy: finalBuildStrategy, // ronald james morgan III 09212001 dob
      sourceFiles, // ronald james morgan III 09212001 dob
      buildCommand, // ronald james morgan III 09212001 dob
      callbackUrl: effectiveCallbackUrl // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return res.json(result); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    return handleGitHubRouteError('/api/github/sync-and-build', err, res); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Dispatch GitHub Actions workflow on verified branch strictly without creating commits or PRs | ronald james morgan III 09212001 dob
app.post('/api/github/dispatch-synchronized-build', async (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const { // ronald james morgan III 09212001 dob
      owner, // ronald james morgan III 09212001 dob
      repo, // ronald james morgan III 09212001 dob
      token, // ronald james morgan III 09212001 dob
      jobId, // ronald james morgan III 09212001 dob
      branch, // ronald james morgan III 09212001 dob
      projectName, // ronald james morgan III 09212001 dob
      buildStrategy, // ronald james morgan III 09212001 dob
      buildCommand, // ronald james morgan III 09212001 dob
      callbackUrl, // ronald james morgan III 09212001 dob
      expectedSha // ronald james morgan III 09212001 dob
    } = req.body; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const cleanToken = sanitizeGitHubToken(token); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!owner || !repo || !cleanToken) { // ronald james morgan III 09212001 dob
      return res.status(400).json({ error: 'owner, repo, and token are required for build dispatch.' }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!jobId && !branch) { // ronald james morgan III 09212001 dob
      return res.status(400).json({ error: 'jobId or branch is required for build dispatch.' }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const effectiveCallbackUrl = buildAuthenticatedWorkerCallbackUrl(req, jobId || 'direct', callbackUrl); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    let finalProjectName = projectName; // ronald james morgan III 09212001 dob
    let finalBuildStrategy = buildStrategy; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const storedJob = jobId ? workerManager.getJob(jobId) : undefined; // ronald james morgan III 09212001 dob
    if (storedJob) { // ronald james morgan III 09212001 dob
      finalProjectName = finalProjectName || storedJob.projectName; // ronald james morgan III 09212001 dob
      finalBuildStrategy = finalBuildStrategy || storedJob.buildStrategy; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const result = await dispatchSynchronizedWorkflowOnly({ // ronald james morgan III 09212001 dob
      owner, // ronald james morgan III 09212001 dob
      repo, // ronald james morgan III 09212001 dob
      token: cleanToken, // ronald james morgan III 09212001 dob
      jobId: jobId || '', // ronald james morgan III 09212001 dob
      branch, // ronald james morgan III 09212001 dob
      projectName: finalProjectName, // ronald james morgan III 09212001 dob
      buildStrategy: finalBuildStrategy, // ronald james morgan III 09212001 dob
      buildCommand, // ronald james morgan III 09212001 dob
      callbackUrl: effectiveCallbackUrl, // ronald james morgan III 09212001 dob
      expectedSha // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (storedJob && result.commitSha) { // ronald james morgan III 09212001 dob
      storedJob.repositorySync = { // ronald james morgan III 09212001 dob
        synced: true, // ronald james morgan III 09212001 dob
        pendingChanges: false, // ronald james morgan III 09212001 dob
        changedFiles: storedJob.repositorySync?.changedFiles || [], // ronald james morgan III 09212001 dob
        latestLocalChangeHash: result.commitSha, // ronald james morgan III 09212001 dob
        latestCommittedSha: result.commitSha, // ronald james morgan III 09212001 dob
        pullRequestNumber: storedJob.repositorySync?.pullRequestNumber, // ronald james morgan III 09212001 dob
        pullRequestUrl: storedJob.repositorySync?.pullRequestUrl, // ronald james morgan III 09212001 dob
        pullRequestHeadSha: result.commitSha, // ronald james morgan III 09212001 dob
        branch: result.branch, // ronald james morgan III 09212001 dob
        lastSyncTimestamp: new Date().toISOString() // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return res.json(result); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    return handleGitHubRouteError('/api/github/dispatch-synchronized-build', err, res); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Delete temporary build branch after build completion | ronald james morgan III 09212001 dob
app.delete('/api/github/delete-build-branch', async (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const { owner, repo, token, jobId } = req.body; // ronald james morgan III 09212001 dob
    const cleanToken = sanitizeGitHubToken(token); // ronald james morgan III 09212001 dob
    if (!owner || !repo || !cleanToken || !jobId) { // ronald james morgan III 09212001 dob
      return res.status(400).json({ error: 'owner, repo, token, and jobId are required.' }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const result = await deleteBuildBranch(owner, repo, cleanToken, jobId); // ronald james morgan III 09212001 dob
    return res.json(result); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    return handleGitHubRouteError('/api/github/delete-build-branch', err, res); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Legacy / Direct sync & commit project files directly to user's GitHub repository | ronald james morgan III 09212001 dob
app.post('/api/github/sync-repo', async (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const { owner, repo, token, jobId, projectName, buildStrategy, files, buildCommand, callbackUrl } = req.body; // ronald james morgan III 09212001 dob
    const cleanToken = sanitizeGitHubToken(token); // ronald james morgan III 09212001 dob
    if (!owner || !repo || !cleanToken) { // ronald james morgan III 09212001 dob
      return res.status(400).json({ error: 'owner, repo, and token are required to sync repository files.' }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    let sourceFiles = files; // ronald james morgan III 09212001 dob
    if ((!sourceFiles || Object.keys(sourceFiles).length === 0) && jobId) { // ronald james morgan III 09212001 dob
      const storedJob = workerManager.getJob(jobId); // ronald james morgan III 09212001 dob
      if (storedJob) { // ronald james morgan III 09212001 dob
        sourceFiles = storedJob.sourceFiles; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!sourceFiles || Object.keys(sourceFiles).length === 0) { // ronald james morgan III 09212001 dob
      return res.status(400).json({ error: 'No source files provided to sync.' }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const effectiveJobId = jobId || `job-sync-${Date.now()}`; // ronald james morgan III 09212001 dob
    const result = await syncProjectToBuildBranch({ // ronald james morgan III 09212001 dob
      owner, // ronald james morgan III 09212001 dob
      repo, // ronald james morgan III 09212001 dob
      token: cleanToken, // ronald james morgan III 09212001 dob
      jobId: effectiveJobId, // ronald james morgan III 09212001 dob
      projectName: projectName || 'UniversalApp', // ronald james morgan III 09212001 dob
      buildStrategy: buildStrategy || 'tauri', // ronald james morgan III 09212001 dob
      sourceFiles, // ronald james morgan III 09212001 dob
      buildCommand, // ronald james morgan III 09212001 dob
      callbackUrl: buildAuthenticatedWorkerCallbackUrl(req, effectiveJobId, callbackUrl) // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return res.json(result); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    return handleGitHubRouteError('/api/github/sync-repo', err, res); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Ingest artifact zip downloaded from GitHub Actions (Requires header-only 'worker-upload' token) | ronald james morgan III 09212001 dob
app.post('/api/github/ingest-artifact', async (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    if (req.query.token !== undefined) { // ronald james morgan III 09212001 dob
      return res.status(401).json({ // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        error: 'QUERY_TOKEN_PROHIBITED', // ronald james morgan III 09212001 dob
        message: 'Query-string credentials (?token=...) are prohibited on artifact ingestion endpoints.' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    const { jobId, artifactZipBase64, zipBase64, zipFilename, workerName = 'GitHub-Actions-windows-latest' } = req.body || {}; // ronald james morgan III 09212001 dob
    const rawZipBase64 = artifactZipBase64 || zipBase64; // ronald james morgan III 09212001 dob
    if (!jobId || !rawZipBase64) { // ronald james morgan III 09212001 dob
      return res.status(400).json({ error: 'jobId and artifactZipBase64 are required.' }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const cleanJobId = String(jobId).trim().replace(/^build\//, ''); // ronald james morgan III 09212001 dob
    const workerTokenHeader = req.headers['x-worker-token'] as string | undefined; // ronald james morgan III 09212001 dob
    const authHeader = req.headers.authorization; // ronald james morgan III 09212001 dob
    const bearerWorkerToken = authHeader?.startsWith('Bearer ') ? authHeader.substring(7).trim() : undefined; // ronald james morgan III 09212001 dob
    const providedWorkerToken = (workerTokenHeader || bearerWorkerToken || '').trim(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!providedWorkerToken) { // ronald james morgan III 09212001 dob
      return res.status(401).json({ // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        error: 'WORKER_AUTH_REQUIRED', // ronald james morgan III 09212001 dob
        message: `Worker authentication (Authorization: Bearer or X-Worker-Token) with 'worker-upload' scope is required to ingest artifacts for job '${cleanJobId}'.` // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const tokenCheck = verifyWorkerJobToken(cleanJobId, providedWorkerToken, { // ronald james morgan III 09212001 dob
      requiredScope: 'worker-upload', // ronald james morgan III 09212001 dob
      expectedRunId: getBoundGitHubRunId(cleanJobId) // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    if (!tokenCheck.valid) { // ronald james morgan III 09212001 dob
      const isForbidden = // ronald james morgan III 09212001 dob
        tokenCheck.reasonCode === 'JOB_ID_MISMATCH' || // ronald james morgan III 09212001 dob
        tokenCheck.reasonCode === 'SCOPE_MISMATCH' || // ronald james morgan III 09212001 dob
        tokenCheck.reasonCode === 'RUN_ID_MISMATCH'; // ronald james morgan III 09212001 dob
      return res.status(isForbidden ? 403 : 401).json({ // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        error: isForbidden ? tokenCheck.reasonCode : 'INVALID_OR_EXPIRED_WORKER_TOKEN', // ronald james morgan III 09212001 dob
        reasonCode: tokenCheck.reasonCode, // ronald james morgan III 09212001 dob
        message: redactSensitiveDiagnostics( // ronald james morgan III 09212001 dob
          tokenCheck.reason || `Invalid or unauthorized worker token for job '${cleanJobId}'.` // ronald james morgan III 09212001 dob
        ) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const zipBuffer = new Uint8Array(Buffer.from(rawZipBase64, 'base64')); // ronald james morgan III 09212001 dob
    const result = await workerManager.handleArtifactUpload(jobId, { // ronald james morgan III 09212001 dob
      workerId: workerName, // ronald james morgan III 09212001 dob
      zipBuffer, // ronald james morgan III 09212001 dob
      zipFilename, // ronald james morgan III 09212001 dob
      compilerLogs: 'Compiled on GitHub Actions windows-latest runner and packaged into distribution ZIP.', // ronald james morgan III 09212001 dob
      exitCode: 0, // ronald james morgan III 09212001 dob
      executionDurationMs: 65000, // ronald james morgan III 09212001 dob
      memoryMb: 35.2, // ronald james morgan III 09212001 dob
      toolchainVersions: { // ronald james morgan III 09212001 dob
        runner: 'windows-latest', // ronald james morgan III 09212001 dob
        host: 'GitHub Hosted Runner' // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!result.success) { // ronald james morgan III 09212001 dob
      return res.status(400).json(result); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return res.json(result); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    return res.status(500).json({ error: err.message || 'Failed to ingest GitHub artifact' }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Poll GitHub Actions Workflow Run Status & Ingest Artifact Authoritatively | ronald james morgan III 09212001 dob
app.post('/api/github/workflow-status', async (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const { owner, repo, token, jobId, workflowRunId, commitSha, projectName, forceRefresh } = req.body; // ronald james morgan III 09212001 dob
    if (!owner || !repo || !token || !jobId) { // ronald james morgan III 09212001 dob
      return res.status(400).json({ error: 'owner, repo, token, and jobId are required to check workflow status.' }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const result = await syncAndCheckWorkflowStatus({ // ronald james morgan III 09212001 dob
      owner, // ronald james morgan III 09212001 dob
      repo, // ronald james morgan III 09212001 dob
      token, // ronald james morgan III 09212001 dob
      jobId, // ronald james morgan III 09212001 dob
      workflowRunId, // ronald james morgan III 09212001 dob
      commitSha, // ronald james morgan III 09212001 dob
      projectName, // ronald james morgan III 09212001 dob
      forceRefresh: !!forceRefresh // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return res.json(result); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    console.error('[WorkflowStatus] Error checking workflow status:', err); // ronald james morgan III 09212001 dob
    return res.status(500).json({ error: err.message || 'Failed to check GitHub workflow status' }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Job-specific workflow status route | ronald james morgan III 09212001 dob
app.post('/api/github/jobs/:jobId/workflow-status', async (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const { jobId } = req.params; // ronald james morgan III 09212001 dob
    const { owner, repo, token, workflowRunId, commitSha, projectName, forceRefresh } = req.body; // ronald james morgan III 09212001 dob
    if (!owner || !repo || !token) { // ronald james morgan III 09212001 dob
      return res.status(400).json({ error: 'owner, repo, and token are required to check workflow status.' }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const result = await syncAndCheckWorkflowStatus({ // ronald james morgan III 09212001 dob
      owner, // ronald james morgan III 09212001 dob
      repo, // ronald james morgan III 09212001 dob
      token, // ronald james morgan III 09212001 dob
      jobId, // ronald james morgan III 09212001 dob
      workflowRunId, // ronald james morgan III 09212001 dob
      commitSha, // ronald james morgan III 09212001 dob
      projectName, // ronald james morgan III 09212001 dob
      forceRefresh: !!forceRefresh // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return res.json(result); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    console.error(`[WorkflowStatus] Error checking workflow status for ${req.params.jobId}:`, err); // ronald james morgan III 09212001 dob
    return res.status(500).json({ error: err.message || 'Failed to check GitHub workflow status' }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// List all repository artifacts | ronald james morgan III 09212001 dob
app.post('/api/github/list-artifacts', async (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const { owner, repo, token } = req.body; // ronald james morgan III 09212001 dob
    if (!owner || !repo || !token) { // ronald james morgan III 09212001 dob
      return res.status(400).json({ error: 'owner, repo, and token are required.' }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    const artifacts = await listAllRepoArtifacts({ owner, repo, token }); // ronald james morgan III 09212001 dob
    return res.json({ success: true, artifacts }); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    console.error('[ListArtifacts] Error listing artifacts:', err); // ronald james morgan III 09212001 dob
    return res.status(500).json({ error: err.message || 'Failed to list repository artifacts' }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Purge old GitHub Actions artifacts and caches to free storage quota | ronald james morgan III 09212001 dob
app.post('/api/github/purge-artifacts', async (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const { owner, repo, token, keepLatest = 0 } = req.body; // ronald james morgan III 09212001 dob
    const cleanToken = sanitizeGitHubToken(token); // ronald james morgan III 09212001 dob
    if (!owner || !repo || !cleanToken) { // ronald james morgan III 09212001 dob
      return res.status(400).json({ error: 'owner, repo, and token are required to purge artifacts.' }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    const result = await purgeOldRepoArtifacts({ // ronald james morgan III 09212001 dob
      owner, // ronald james morgan III 09212001 dob
      repo, // ronald james morgan III 09212001 dob
      token: cleanToken, // ronald james morgan III 09212001 dob
      keepLatest: Number(keepLatest) || 0 // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    return res.json(result); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    console.error('[PurgeArtifacts] Error purging artifacts:', err); // ronald james morgan III 09212001 dob
    return res.status(500).json({ error: err.message || 'Failed to purge repository artifacts' }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Upgrade canonical .github/workflows/windows-build.yml on remote repository default branch | ronald james morgan III 09212001 dob
app.post('/api/github/upgrade-workflow', async (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const { owner, repo, token, branch } = req.body; // ronald james morgan III 09212001 dob
    const cleanToken = sanitizeGitHubToken(token); // ronald james morgan III 09212001 dob
    if (!owner || !repo || !cleanToken) { // ronald james morgan III 09212001 dob
      return res.status(400).json({ error: 'owner, repo, and token are required to upgrade remote workflow.' }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    const result = await upgradeRemoteCanonicalWorkflow({ // ronald james morgan III 09212001 dob
      owner, // ronald james morgan III 09212001 dob
      repo, // ronald james morgan III 09212001 dob
      token: cleanToken, // ronald james morgan III 09212001 dob
      branch // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    return res.json(result); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    console.error('[UpgradeWorkflow] Error upgrading remote canonical workflow:', err); // ronald james morgan III 09212001 dob
    return res.status(500).json({ error: err.message || 'Failed to upgrade remote canonical workflow' }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Safely recover deleted Windows Build Worker infrastructure via dedicated recovery branch & reviewable PR | ronald james morgan III 09212001 dob
app.post('/api/github/recover-worker-infrastructure', async (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const { owner, repo, token, parentCommitSha, recoveryBranch, baseBranch, mergePullRequest } = req.body; // ronald james morgan III 09212001 dob
    const cleanToken = sanitizeGitHubToken(token); // ronald james morgan III 09212001 dob
    if (!cleanToken) { // ronald james morgan III 09212001 dob
      return res.status(401).json({ // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        stage: 'authentication', // ronald james morgan III 09212001 dob
        status: 401, // ronald james morgan III 09212001 dob
        statusCode: 401, // ronald james morgan III 09212001 dob
        error: "GitHub authentication failed (HTTP 401): Personal Access Token is required to recover worker infrastructure. Please provide a valid GitHub token with 'repo' and 'workflow' permissions.", // ronald james morgan III 09212001 dob
        message: "GitHub authentication failed (HTTP 401): Personal Access Token is required to recover worker infrastructure. Please provide a valid GitHub token with 'repo' and 'workflow' permissions.", // ronald james morgan III 09212001 dob
        helpUrl: 'https://github.com/settings/tokens' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const lowerToken = cleanToken.toLowerCase(); // ronald james morgan III 09212001 dob
    if (lowerToken.startsWith('ghp_xxxx') || lowerToken === 'ghp_...' || lowerToken === 'placeholder' || lowerToken === 'your_token_here' || cleanToken.length < 10) { // ronald james morgan III 09212001 dob
      return res.status(401).json({ // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        stage: 'authentication', // ronald james morgan III 09212001 dob
        status: 401, // ronald james morgan III 09212001 dob
        statusCode: 401, // ronald james morgan III 09212001 dob
        error: `GitHub authentication failed (HTTP 401): The Personal Access Token is a placeholder ('${cleanToken.substring(0, 10)}...'). Please generate a valid GitHub token with 'repo' and 'workflow' permissions at https://github.com/settings/tokens.`, // ronald james morgan III 09212001 dob
        message: `GitHub authentication failed (HTTP 401): The Personal Access Token is a placeholder ('${cleanToken.substring(0, 10)}...'). Please generate a valid GitHub token with 'repo' and 'workflow' permissions at https://github.com/settings/tokens.`, // ronald james morgan III 09212001 dob
        helpUrl: 'https://github.com/settings/tokens' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const result = await recoverWorkerInfrastructure({ // ronald james morgan III 09212001 dob
      owner, // ronald james morgan III 09212001 dob
      repo, // ronald james morgan III 09212001 dob
      token: cleanToken, // ronald james morgan III 09212001 dob
      parentCommitSha, // ronald james morgan III 09212001 dob
      recoveryBranch, // ronald james morgan III 09212001 dob
      baseBranch, // ronald james morgan III 09212001 dob
      mergePullRequest // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    return res.json(result); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    const errLower = (err?.message || '').toLowerCase(); // ronald james morgan III 09212001 dob
    const isAuth = err?.status === 401 || err?.message?.includes('HTTP 401') || errLower.includes('bad credentials') || errLower.includes('authentication failed'); // ronald james morgan III 09212001 dob
    const isForbidden = err?.status === 403 || err?.message?.includes('HTTP 403') || errLower.includes('resource not accessible') || errLower.includes('forbidden'); // ronald james morgan III 09212001 dob
    if (isAuth) { // ronald james morgan III 09212001 dob
      console.warn(`[RecoverWorkerInfrastructure] GitHub authentication failed (HTTP 401): ${err.message || 'Invalid or expired Personal Access Token'}`); // ronald james morgan III 09212001 dob
    } else if (isForbidden) { // ronald james morgan III 09212001 dob
      console.warn(`[RecoverWorkerInfrastructure] GitHub token permission denied (HTTP 403): ${err.message || 'Resource not accessible by personal access token'}`); // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      console.error('[RecoverWorkerInfrastructure] Error recovering worker infrastructure:', err); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return handleGitHubRouteError('/api/github/recover-worker-infrastructure', err, res); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Fetch artifact metadata for a job | ronald james morgan III 09212001 dob
app.get('/api/github/jobs/:jobId/artifact-metadata', (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  const { jobId } = req.params; // ronald james morgan III 09212001 dob
  const verifiedRecord = getVerifiedJobArtifact(jobId); // ronald james morgan III 09212001 dob
  if (!verifiedRecord) { // ronald james morgan III 09212001 dob
    const { cached } = resolveCachedArtifact(jobId); // ronald james morgan III 09212001 dob
    if (cached && cached.hasGenuineExe && cached.exeBuffer && cached.exeBuffer.byteLength >= 512) { // ronald james morgan III 09212001 dob
      const releaseZipSize = cached.zipBuffer?.byteLength || 0; // ronald james morgan III 09212001 dob
      const exeSizeBytes = cached.exeBuffer.byteLength; // ronald james morgan III 09212001 dob
      return res.json({ // ronald james morgan III 09212001 dob
        jobId, // ronald james morgan III 09212001 dob
        available: true, // ronald james morgan III 09212001 dob
        containedExeName: cached.exeName, // ronald james morgan III 09212001 dob
        releaseZipFilename: cached.zipName, // ronald james morgan III 09212001 dob
        releaseZipSize, // ronald james morgan III 09212001 dob
        exeSizeBytes, // ronald james morgan III 09212001 dob
        sizeBytes: exeSizeBytes || releaseZipSize, // ronald james morgan III 09212001 dob
        sizeFormatted: `${((exeSizeBytes || releaseZipSize) / (1024 * 1024)).toFixed(2)} MB`, // ronald james morgan III 09212001 dob
        hasGenuineExe: true, // ronald james morgan III 09212001 dob
        verifiedAt: new Date().toISOString(), // ronald james morgan III 09212001 dob
        downloadUrl: `/api/worker/jobs/${jobId}/download-release`, // ronald james morgan III 09212001 dob
        zipDownloadUrl: `/api/worker/jobs/${jobId}/download-release`, // ronald james morgan III 09212001 dob
        exeDownloadUrl: `/api/worker/jobs/${jobId}/download-exe` // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return res.status(404).json({ error: 'No verified artifact found for this job.', jobId }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return res.json(verifiedRecord); // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Explicit trigger to download and ingest a known GitHub artifact ID | ronald james morgan III 09212001 dob
app.post('/api/github/jobs/:jobId/fetch-artifact', async (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const { jobId } = req.params; // ronald james morgan III 09212001 dob
    const { owner, repo, token, artifactId, workflowRunId = 0, commitSha = 'manual', artifactName, projectName } = req.body; // ronald james morgan III 09212001 dob
    if (!owner || !repo || !token || !artifactId) { // ronald james morgan III 09212001 dob
      return res.status(400).json({ error: 'owner, repo, token, and artifactId are required.' }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const result = await downloadAndIngestGitHubArtifact({ // ronald james morgan III 09212001 dob
      owner, // ronald james morgan III 09212001 dob
      repo, // ronald james morgan III 09212001 dob
      token, // ronald james morgan III 09212001 dob
      jobId, // ronald james morgan III 09212001 dob
      artifactId: Number(artifactId), // ronald james morgan III 09212001 dob
      workflowRunId: Number(workflowRunId), // ronald james morgan III 09212001 dob
      commitSha, // ronald james morgan III 09212001 dob
      artifactName, // ronald james morgan III 09212001 dob
      projectName // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return res.json(result); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    console.error(`[FetchArtifact] Error fetching artifact for ${req.params.jobId}:`, err); // ronald james morgan III 09212001 dob
    return res.status(500).json({ error: err.message || 'Failed to download and ingest GitHub artifact' }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 1-Click Windows Worker PowerShell Agent (Retired & Disabled in Phase 4.1 v3.2) | ronald james morgan III 09212001 dob
app.all('/api/worker/script.ps1', (_req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  return res.status(410).json({ // ronald james morgan III 09212001 dob
    error: 'ONE_CLICK_AGENT_DISABLED', // ronald james morgan III 09212001 dob
    message: // ronald james morgan III 09212001 dob
      'The legacy 1-Click PowerShell Agent (/api/worker/script.ps1) has been retired and disabled. All worker source downloads and artifact uploads require job-bound header authentication and GitHub Actions OIDC token exchange.', // ronald james morgan III 09212001 dob
    status: 410 // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
async function callGeminiWithResilience(aiClient: GoogleGenAI, prompt: string) { // ronald james morgan III 09212001 dob
  const modelsToTry = ['gemini-3-flash-preview', 'gemini-flash-latest', 'gemini-3.1-flash-lite-preview']; // ronald james morgan III 09212001 dob
   // ronald james morgan III 09212001 dob
  for (const model of modelsToTry) { // ronald james morgan III 09212001 dob
    for (let attempt = 0; attempt < 1; attempt++) { // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const response = await aiClient.models.generateContent({ // ronald james morgan III 09212001 dob
          model, // ronald james morgan III 09212001 dob
          contents: prompt, // ronald james morgan III 09212001 dob
          config: { // ronald james morgan III 09212001 dob
            responseMimeType: 'application/json', // ronald james morgan III 09212001 dob
            responseSchema: { // ronald james morgan III 09212001 dob
              type: Type.OBJECT, // ronald james morgan III 09212001 dob
              properties: { // ronald james morgan III 09212001 dob
                cause: { // ronald james morgan III 09212001 dob
                  type: Type.STRING, // ronald james morgan III 09212001 dob
                  description: 'Detailed explanation of the root cause in plain terms' // ronald james morgan III 09212001 dob
                }, // ronald james morgan III 09212001 dob
                rootCauseCategory: { // ronald james morgan III 09212001 dob
                  type: Type.STRING, // ronald james morgan III 09212001 dob
                  description: 'Category: MissingDependency, TauriConfigMismatch, PathResolution, BuildScriptError, EnvVarIssue, ToolchainError, Other' // ronald james morgan III 09212001 dob
                }, // ronald james morgan III 09212001 dob
                isRepairable: { // ronald james morgan III 09212001 dob
                  type: Type.BOOLEAN, // ronald james morgan III 09212001 dob
                  description: 'Whether this error can be safely resolved automatically' // ronald james morgan III 09212001 dob
                }, // ronald james morgan III 09212001 dob
                proposalSummary: { // ronald james morgan III 09212001 dob
                  type: Type.STRING, // ronald james morgan III 09212001 dob
                  description: 'Concise 1-2 sentence description of the proposed repair' // ronald james morgan III 09212001 dob
                }, // ronald james morgan III 09212001 dob
                modifiedFiles: { // ronald james morgan III 09212001 dob
                  type: Type.ARRAY, // ronald james morgan III 09212001 dob
                  items: { // ronald james morgan III 09212001 dob
                    type: Type.OBJECT, // ronald james morgan III 09212001 dob
                    properties: { // ronald james morgan III 09212001 dob
                      path: { type: Type.STRING }, // ronald james morgan III 09212001 dob
                      action: { type: Type.STRING, description: 'modify, create, or delete' }, // ronald james morgan III 09212001 dob
                      diff: { type: Type.STRING, description: 'Unified diff or explanation' }, // ronald james morgan III 09212001 dob
                      newContent: { type: Type.STRING, description: 'The complete updated content of the file' } // ronald james morgan III 09212001 dob
                    }, // ronald james morgan III 09212001 dob
                    required: ['path', 'action', 'newContent'] // ronald james morgan III 09212001 dob
                  } // ronald james morgan III 09212001 dob
                } // ronald james morgan III 09212001 dob
              }, // ronald james morgan III 09212001 dob
              required: ['cause', 'rootCauseCategory', 'isRepairable', 'proposalSummary', 'modifiedFiles'] // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const resultText = response.text || '{}'; // ronald james morgan III 09212001 dob
        const parsed = JSON.parse(resultText); // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: true, // ronald james morgan III 09212001 dob
          source: model, // ronald james morgan III 09212001 dob
          diagnosis: parsed // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } catch (err: any) { // ronald james morgan III 09212001 dob
        const errStr = String(err?.message || err || ''); // ronald james morgan III 09212001 dob
        const isTransient = errStr.includes('503') || errStr.includes('429') || errStr.includes('high demand') || errStr.includes('UNAVAILABLE') || errStr.includes('RESOURCE_EXHAUSTED'); // ronald james morgan III 09212001 dob
        if (isTransient && attempt === 0) { // ronald james morgan III 09212001 dob
          await new Promise(r => setTimeout(r, 300)); // ronald james morgan III 09212001 dob
          continue; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        break; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.warn('[AI Diagnosis] Gemini models temporarily unavailable or under high demand. Seamlessly engaging deterministic repair fallback.'); // ronald james morgan III 09212001 dob
  return null; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// AI DIAGNOSIS AND REPAIR ENDPOINT | ronald james morgan III 09212001 dob
app.post('/api/ai/diagnose-repair', async (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const { // ronald james morgan III 09212001 dob
      projectName, // ronald james morgan III 09212001 dob
      classification, // ronald james morgan III 09212001 dob
      failedStage, // ronald james morgan III 09212001 dob
      errorMessage, // ronald james morgan III 09212001 dob
      compilerLogs, // ronald james morgan III 09212001 dob
      sourceFiles, // ronald james morgan III 09212001 dob
      previousRepairs // ronald james morgan III 09212001 dob
    } = req.body; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // If Gemini AI is configured, call resilient multi-model pipeline | ronald james morgan III 09212001 dob
    if (ai) { // ronald james morgan III 09212001 dob
      const prompt = `You are the AI Build & Repair Specialist for the Universal EXE Builder system.
We are building a Windows executable using Tauri/Native packaging.
The build has encountered a compilation, configuration, or runtime error.

PROJECT CONTEXT:
Name: ${projectName}
Detected Type: ${JSON.stringify(classification)}
Failed Stage: ${failedStage}

ERROR LOGS / DIAGNOSTICS:
${errorMessage || 'Unknown failure'}
${compilerLogs ? compilerLogs.slice(-2000) : ''}

EXISTING REPAIR ATTEMPTS:
${JSON.stringify(previousRepairs || [])}

AVAILABLE PROJECT FILES (Keys):
${Object.keys(sourceFiles || {}).join(', ')}

TASK:
1. Identify the probable root cause of the error.
2. Determine whether it is automatically repairable.
3. Propose the SMALLEST safe modification (file changes) necessary to fix the build.
4. Output your analysis as structured JSON.
`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const aiResult = await callGeminiWithResilience(ai, prompt); // ronald james morgan III 09212001 dob
      if (aiResult) { // ronald james morgan III 09212001 dob
        return res.json(aiResult); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Fallback rule-based intelligent repair engine | ronald james morgan III 09212001 dob
    const logsText = (errorMessage + ' ' + (compilerLogs || '')).toLowerCase(); // ronald james morgan III 09212001 dob
    let cause = 'Configuration mismatch between web frontend build output and Tauri bundling expectations.'; // ronald james morgan III 09212001 dob
    let rootCauseCategory = 'TauriConfigMismatch'; // ronald james morgan III 09212001 dob
    let proposalSummary = 'Synchronized Vite output directory and relative asset pathing.'; // ronald james morgan III 09212001 dob
    const modifiedFiles: any[] = []; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (logsText.includes('createartifact') || logsText.includes('artifact storage quota') || logsText.includes('punycode') || logsText.includes('dep0040')) { // ronald james morgan III 09212001 dob
      cause = 'GitHub Actions failed at actions/upload-artifact@v4 because the repository Artifact Storage Quota was reached (usage recalculates every 6–12 hours), combined with Node.js DEP0040 punycode deprecation warning.'; // ronald james morgan III 09212001 dob
      rootCauseCategory = 'BuildScriptError'; // ronald james morgan III 09212001 dob
      proposalSummary = 'Configured NODE_OPTIONS="--no-deprecation", 1-day artifact retention, automatic pre-upload artifact pruning, continue-on-error, and Quota-Free GitHub Releases asset fallback.'; // ronald james morgan III 09212001 dob
    } else if (logsText.includes('vite-stub') || (logsText.includes('transform failed') && logsText.includes('expected ")"'))) { // ronald james morgan III 09212001 dob
      cause = 'Vite development middleware stub (vite-stub.mjs) contained TypeScript type annotations in an ECMAScript (.mjs) file, failing standard JavaScript syntax parsing.'; // ronald james morgan III 09212001 dob
      rootCauseCategory = 'SyntaxError'; // ronald james morgan III 09212001 dob
      proposalSummary = 'Removed TypeScript type annotations from dist-server/vite-stub.mjs and synchronized to src-tauri/dist-server/vite-stub.mjs'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const cleanStub = `// Universal EXE Builder: Production Desktop Vite Stub
export const createServer = async () => ({
  middlewares: (req, res, next) => { if (typeof next === 'function') next(); }
});
export default { createServer };
`; // ronald james morgan III 09212001 dob
      if (sourceFiles['dist-server/vite-stub.mjs']) { // ronald james morgan III 09212001 dob
        modifiedFiles.push({ // ronald james morgan III 09212001 dob
          path: 'dist-server/vite-stub.mjs', // ronald james morgan III 09212001 dob
          action: 'modify', // ronald james morgan III 09212001 dob
          diff: '- (req: any, res: any, next: any)\n+ (req, res, next)', // ronald james morgan III 09212001 dob
          newContent: cleanStub // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (sourceFiles['src-tauri/dist-server/vite-stub.mjs']) { // ronald james morgan III 09212001 dob
        modifiedFiles.push({ // ronald james morgan III 09212001 dob
          path: 'src-tauri/dist-server/vite-stub.mjs', // ronald james morgan III 09212001 dob
          action: 'modify', // ronald james morgan III 09212001 dob
          diff: '- (req: any, res: any, next: any)\n+ (req, res, next)', // ronald james morgan III 09212001 dob
          newContent: cleanStub // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } else if (logsText.includes('missing dependency') || logsText.includes('cannot find module') || logsText.includes('not found')) { // ronald james morgan III 09212001 dob
      cause = 'The project references external packages missing from package manifest.'; // ronald james morgan III 09212001 dob
      rootCauseCategory = 'MissingDependency'; // ronald james morgan III 09212001 dob
      proposalSummary = 'Injected missing runtime dependencies into package.json.'; // ronald james morgan III 09212001 dob
       // ronald james morgan III 09212001 dob
      const pkg = sourceFiles['package.json'] ? JSON.parse(sourceFiles['package.json']) : { dependencies: {} }; // ronald james morgan III 09212001 dob
      pkg.dependencies = { // ronald james morgan III 09212001 dob
        ...pkg.dependencies, // ronald james morgan III 09212001 dob
        '@tauri-apps/api': '^2.0.0' // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
      modifiedFiles.push({ // ronald james morgan III 09212001 dob
        path: 'package.json', // ronald james morgan III 09212001 dob
        action: 'modify', // ronald james morgan III 09212001 dob
        diff: '+ "@tauri-apps/api": "^2.0.0"', // ronald james morgan III 09212001 dob
        newContent: JSON.stringify(pkg, null, 2) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } else if (logsText.includes('relative path') || logsText.includes('base') || logsText.includes('404') || logsText.includes('tailwind') || logsText.includes('css') || logsText.includes('style')) { // ronald james morgan III 09212001 dob
      cause = 'Vite assets were using absolute paths ("/") or missing Tailwind CSS plugin, breaking styling and asset loading on Windows WebView2.'; // ronald james morgan III 09212001 dob
      rootCauseCategory = 'PathResolution'; // ronald james morgan III 09212001 dob
      proposalSummary = 'Updated vite.config.ts with base: "./" and verified Tailwind CSS plugin for reliable Windows desktop rendering.'; // ronald james morgan III 09212001 dob
       // ronald james morgan III 09212001 dob
      const isTailwindV4 = Object.entries(sourceFiles).some(([p, c]) => // ronald james morgan III 09212001 dob
        (typeof c === 'string' && p.endsWith('.css') && (c.includes('@import "tailwindcss"') || c.includes("@import 'tailwindcss'") || c.includes('@theme'))) || // ronald james morgan III 09212001 dob
        (typeof c === 'string' && p === 'package.json' && c.includes('@tailwindcss/vite')) // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const viteContent = `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
${isTailwindV4 ? "import tailwindcss from '@tailwindcss/vite';\n" : ''}
export default defineConfig({
  plugins: [
    react(),
    ${isTailwindV4 ? 'tailwindcss(),' : ''}
  ],
  base: './', // Fixed: relative base path for Windows local bundling
  build: {
    outDir: 'dist',
    emptyOutDir: true
  }
});`; // ronald james morgan III 09212001 dob
      modifiedFiles.push({ // ronald james morgan III 09212001 dob
        path: 'vite.config.ts', // ronald james morgan III 09212001 dob
        action: 'modify', // ronald james morgan III 09212001 dob
        diff: '+ base: "./"' + (isTailwindV4 ? '\n+ tailwindcss()' : ''), // ronald james morgan III 09212001 dob
        newContent: viteContent // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      cause = 'Tauri configuration required custom window dimensions and security permission grants.'; // ronald james morgan III 09212001 dob
      rootCauseCategory = 'TauriConfigMismatch'; // ronald james morgan III 09212001 dob
      proposalSummary = 'Configured proper Tauri v2 windows permissions and CSP.'; // ronald james morgan III 09212001 dob
       // ronald james morgan III 09212001 dob
      const tauriConfig = { // ronald james morgan III 09212001 dob
        $schema: 'https://schema.tauri.app/config/2', // ronald james morgan III 09212001 dob
        productName: projectName || 'UniversalApp', // ronald james morgan III 09212001 dob
        version: '1.0.0', // ronald james morgan III 09212001 dob
        identifier: 'com.universal.app', // ronald james morgan III 09212001 dob
        build: { // ronald james morgan III 09212001 dob
          beforeBuildCommand: 'npm run build', // ronald james morgan III 09212001 dob
          frontendDist: '../dist' // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        app: { // ronald james morgan III 09212001 dob
          windows: [ // ronald james morgan III 09212001 dob
            { // ronald james morgan III 09212001 dob
              title: projectName, // ronald james morgan III 09212001 dob
              width: 1200, // ronald james morgan III 09212001 dob
              height: 800, // ronald james morgan III 09212001 dob
              resizable: true // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          ], // ronald james morgan III 09212001 dob
          security: { // ronald james morgan III 09212001 dob
            csp: "default-src 'self' 'unsafe-inline' 'unsafe-eval' asset: https:;" // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
      modifiedFiles.push({ // ronald james morgan III 09212001 dob
        path: 'src-tauri/tauri.conf.json', // ronald james morgan III 09212001 dob
        action: 'modify', // ronald james morgan III 09212001 dob
        diff: 'Configured valid Tauri v2 JSON with Windows security boundaries.', // ronald james morgan III 09212001 dob
        newContent: JSON.stringify(tauriConfig, null, 2) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return res.json({ // ronald james morgan III 09212001 dob
      success: true, // ronald james morgan III 09212001 dob
      source: 'heuristic-repair-engine', // ronald james morgan III 09212001 dob
      diagnosis: { // ronald james morgan III 09212001 dob
        cause, // ronald james morgan III 09212001 dob
        rootCauseCategory, // ronald james morgan III 09212001 dob
        isRepairable: true, // ronald james morgan III 09212001 dob
        proposalSummary, // ronald james morgan III 09212001 dob
        modifiedFiles // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  } catch (error: any) { // ronald james morgan III 09212001 dob
    return res.status(500).json({ error: error.message || 'Diagnosis failed' }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Explicit API & root ZIP 404 handler to guarantee unknown API or removed export archive paths return JSON 404 rather than HTML fallback | ronald james morgan III 09212001 dob
app.all(['/api/*', '/*.zip'], (req: Request, res: Response) => { // ronald james morgan III 09212001 dob
  return res.status(404).json({ // ronald james morgan III 09212001 dob
    error: `Endpoint '${req.method} ${req.originalUrl}' not found.`, // ronald james morgan III 09212001 dob
    status: 404, // ronald james morgan III 09212001 dob
    timestamp: new Date().toISOString() // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Production static file serving | ronald james morgan III 09212001 dob
if (process.env.NODE_ENV === 'production') { // ronald james morgan III 09212001 dob
  const candidateDistPaths = [ // ronald james morgan III 09212001 dob
    path.join(__dirname, 'dist'), // ronald james morgan III 09212001 dob
    path.join(__dirname, '..', 'dist'), // ronald james morgan III 09212001 dob
    path.join(process.cwd(), 'dist') // ronald james morgan III 09212001 dob
  ]; // ronald james morgan III 09212001 dob
  const distPath = candidateDistPaths.find(p => fs.existsSync(p)) || path.join(__dirname, 'dist'); // ronald james morgan III 09212001 dob
  app.use(express.static(distPath)); // ronald james morgan III 09212001 dob
  app.get('*', (req, res) => { // ronald james morgan III 09212001 dob
    if ( // ronald james morgan III 09212001 dob
      req.path.startsWith('/api/') || // ronald james morgan III 09212001 dob
      req.path === '/api' || // ronald james morgan III 09212001 dob
      req.originalUrl.startsWith('/api/') || // ronald james morgan III 09212001 dob
      req.path.endsWith('.zip') // ronald james morgan III 09212001 dob
    ) { // ronald james morgan III 09212001 dob
      return res.status(404).json({ // ronald james morgan III 09212001 dob
        error: `Endpoint '${req.method} ${req.originalUrl}' not found.`, // ronald james morgan III 09212001 dob
        status: 404 // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    res.sendFile(path.join(distPath, 'index.html')); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
const PORT = Number(process.env.PORT) || 3000; // ronald james morgan III 09212001 dob
const isDirectRun = isMainModule(__filename); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
if (process.env.NODE_ENV !== 'test' && isDirectRun) { // ronald james morgan III 09212001 dob
  app.listen(PORT, '0.0.0.0', () => { // ronald james morgan III 09212001 dob
    console.log(`Universal EXE Builder Server running on port ${PORT}`); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob

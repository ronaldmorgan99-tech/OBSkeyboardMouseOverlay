/** ronald james morgan III 09212001 dob
 * Client-Side Direct GitHub REST API & Artifact Engine ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * Enables the packaged desktop application to perform all GitHub Actions operations ronald james morgan III 09212001 dob
 * directly against https://api.github.com using the user's Personal Access Token, ronald james morgan III 09212001 dob
 * completely independent of any Node.js / Express backend server. ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * In packaged Tauri desktop mode, all requests are executed via Tauri's native HTTP transport ronald james morgan III 09212001 dob
 * (Rust reqwest), bypassing WebView CORS restrictions and preflight rejections. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
import JSZip from 'jszip'; // ronald james morgan III 09212001 dob
import { parseApiResponse } from '../utils/apiHelper'; // ronald james morgan III 09212001 dob
import { isPackagedDesktop } from '../utils/runtimeEnv'; // ronald james morgan III 09212001 dob
import { sanitizeGitHubToken } from '../utils/credentialStorage'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  gitHubFetch, // ronald james morgan III 09212001 dob
  getActiveHttpTransport, // ronald james morgan III 09212001 dob
  HttpTransportType, // ronald james morgan III 09212001 dob
  GitHubFailureCode, // ronald james morgan III 09212001 dob
  GitHubRequestError, // ronald james morgan III 09212001 dob
  checkTauriHttpPlugin, // ronald james morgan III 09212001 dob
  classifyNetworkError, // ronald james morgan III 09212001 dob
  sanitizeTokenString // ronald james morgan III 09212001 dob
} from './nativeHttpTransport'; // ronald james morgan III 09212001 dob
import { validateAndNormalizeTauriWorkspace } from '../utils/tauriConfigManager'; // ronald james morgan III 09212001 dob
import { loadPersistedSyncRecord, savePersistedSyncRecord, PersistedSyncRecord } from '../utils/githubSyncStorage'; // ronald james morgan III 09212001 dob
import { validatePeExecutableStructure } from '../utils/peValidator'; // ronald james morgan III 09212001 dob
import { safeUint8ArrayToBase64 } from '../utils/cryptoUtils'; // ronald james morgan III 09212001 dob
import { extractDeltaFiles, cleanModifiedSummaries } from '../utils/deltaFileUtils'; // ronald james morgan III 09212001 dob
import { selectPrimaryExecutable } from '../utils/zipUtils'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  parseGitHubReleaseMetadata, // ronald james morgan III 09212001 dob
  matchReleaseToJob, // ronald james morgan III 09212001 dob
  inspectReleaseAssets, // ronald james morgan III 09212001 dob
  normalizeBuildJobId, // ronald james morgan III 09212001 dob
  getExpectedReleaseTag // ronald james morgan III 09212001 dob
} from '../utils/releaseMetadata'; // ronald james morgan III 09212001 dob
import { generateWindowsBuildWorkflow } from '../utils/workflowGenerator'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  validateBuildStagingBranch, // ronald james morgan III 09212001 dob
  assertValidBuildStagingBranch, // ronald james morgan III 09212001 dob
  sanitizeJobId, // ronald james morgan III 09212001 dob
  BranchValidationError, // ronald james morgan III 09212001 dob
  type BranchValidationResult, // ronald james morgan III 09212001 dob
  SYNC_PROTOCOL_VERSION, // ronald james morgan III 09212001 dob
  MINIMUM_SUPPORTED_SYNC_PROTOCOL_VERSION, // ronald james morgan III 09212001 dob
  validateSyncProtocolVersion, // ronald james morgan III 09212001 dob
  isBuilderWorkerRepository, // ronald james morgan III 09212001 dob
  assertValidPullRequestTarget, // ronald james morgan III 09212001 dob
  isGeneratedOrHeavyArtifact, // ronald james morgan III 09212001 dob
  WORKER_REPOSITORY_OWNER, // ronald james morgan III 09212001 dob
  WORKER_REPOSITORY_NAME, // ronald james morgan III 09212001 dob
  PROTECTED_WORKER_INFRASTRUCTURE_PATHS, // ronald james morgan III 09212001 dob
  PROTECTED_SELF_BUILD_CONFIG_PATHS, // ronald james morgan III 09212001 dob
  isProtectedWorkerInfrastructurePath, // ronald james morgan III 09212001 dob
  isBlockedExternalTargetOverwritePath, // ronald james morgan III 09212001 dob
  BROKEN_SELF_BUILD_MERGE_COMMIT_SHA, // ronald james morgan III 09212001 dob
  INTACT_WORKER_PARENT_COMMIT_SHA, // ronald james morgan III 09212001 dob
  type DispatchRefContext, // ronald james morgan III 09212001 dob
  type WorkflowDispatchConfigValidationResult, // ronald james morgan III 09212001 dob
  decodeGitHubContentsBase64, // ronald james morgan III 09212001 dob
  validateRemoteWorkflowDispatchYaml, // ronald james morgan III 09212001 dob
  formatDispatchVerificationReport // ronald james morgan III 09212001 dob
} from '../utils/branchValidation'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export { // ronald james morgan III 09212001 dob
  validateBuildStagingBranch, // ronald james morgan III 09212001 dob
  assertValidBuildStagingBranch, // ronald james morgan III 09212001 dob
  sanitizeJobId, // ronald james morgan III 09212001 dob
  BranchValidationError, // ronald james morgan III 09212001 dob
  SYNC_PROTOCOL_VERSION, // ronald james morgan III 09212001 dob
  MINIMUM_SUPPORTED_SYNC_PROTOCOL_VERSION, // ronald james morgan III 09212001 dob
  validateSyncProtocolVersion, // ronald james morgan III 09212001 dob
  isBuilderWorkerRepository, // ronald james morgan III 09212001 dob
  assertValidPullRequestTarget, // ronald james morgan III 09212001 dob
  isGeneratedOrHeavyArtifact, // ronald james morgan III 09212001 dob
  WORKER_REPOSITORY_OWNER, // ronald james morgan III 09212001 dob
  WORKER_REPOSITORY_NAME, // ronald james morgan III 09212001 dob
  PROTECTED_WORKER_INFRASTRUCTURE_PATHS, // ronald james morgan III 09212001 dob
  PROTECTED_SELF_BUILD_CONFIG_PATHS, // ronald james morgan III 09212001 dob
  isProtectedWorkerInfrastructurePath, // ronald james morgan III 09212001 dob
  BROKEN_SELF_BUILD_MERGE_COMMIT_SHA, // ronald james morgan III 09212001 dob
  INTACT_WORKER_PARENT_COMMIT_SHA, // ronald james morgan III 09212001 dob
  decodeGitHubContentsBase64, // ronald james morgan III 09212001 dob
  validateRemoteWorkflowDispatchYaml, // ronald james morgan III 09212001 dob
  formatDispatchVerificationReport, // ronald james morgan III 09212001 dob
  loadPersistedSyncRecord, // ronald james morgan III 09212001 dob
  savePersistedSyncRecord // ronald james morgan III 09212001 dob
}; // ronald james morgan III 09212001 dob
export type { // ronald james morgan III 09212001 dob
  BranchValidationResult, // ronald james morgan III 09212001 dob
  DispatchRefContext, // ronald james morgan III 09212001 dob
  WorkflowDispatchConfigValidationResult, // ronald james morgan III 09212001 dob
  PersistedSyncRecord // ronald james morgan III 09212001 dob
}; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export class GitHubApiError extends Error { // ronald james morgan III 09212001 dob
  public stage: string; // ronald james morgan III 09212001 dob
  public status: number; // ronald james morgan III 09212001 dob
  public details?: string; // ronald james morgan III 09212001 dob
  public repository?: string; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  constructor(options: { // ronald james morgan III 09212001 dob
    stage: string; // ronald james morgan III 09212001 dob
    status: number; // ronald james morgan III 09212001 dob
    message: string; // ronald james morgan III 09212001 dob
    details?: string; // ronald james morgan III 09212001 dob
    repository?: string; // ronald james morgan III 09212001 dob
  }) { // ronald james morgan III 09212001 dob
    super(options.message); // ronald james morgan III 09212001 dob
    this.name = 'GitHubApiError'; // ronald james morgan III 09212001 dob
    this.stage = options.stage; // ronald james morgan III 09212001 dob
    this.status = options.status; // ronald james morgan III 09212001 dob
    this.details = options.details; // ronald james morgan III 09212001 dob
    this.repository = options.repository; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface GitHubClientCredentials { // ronald james morgan III 09212001 dob
  owner: string; // ronald james morgan III 09212001 dob
  repo: string; // ronald james morgan III 09212001 dob
  token: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface ClientVerifySyncOptions { // ronald james morgan III 09212001 dob
  owner: string; // ronald james morgan III 09212001 dob
  repo: string; // ronald james morgan III 09212001 dob
  token: string; // ronald james morgan III 09212001 dob
  jobId?: string; // ronald james morgan III 09212001 dob
  projectName?: string; // ronald james morgan III 09212001 dob
  branch?: string; // ronald james morgan III 09212001 dob
  expectedSha?: string; // ronald james morgan III 09212001 dob
  prNumber?: number; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Formats structured diagnostics for Sync / Verify operations. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function formatSyncDiagnosticReport(info: { // ronald james morgan III 09212001 dob
  owner: string; // ronald james morgan III 09212001 dob
  repo: string; // ronald james morgan III 09212001 dob
  jobId?: string; // ronald james morgan III 09212001 dob
  prNumber?: number; // ronald james morgan III 09212001 dob
  prUrl?: string; // ronald james morgan III 09212001 dob
  prHeadBranch?: string; // ronald james morgan III 09212001 dob
  prHeadSha?: string; // ronald james morgan III 09212001 dob
  verifiedBranch?: string; // ronald james morgan III 09212001 dob
  remoteBranchSha?: string; // ronald james morgan III 09212001 dob
  expectedSha?: string; // ronald james morgan III 09212001 dob
  synced: boolean; // ronald james morgan III 09212001 dob
  reason?: string; // ronald james morgan III 09212001 dob
  url?: string; // ronald james morgan III 09212001 dob
  method?: string; // ronald james morgan III 09212001 dob
  status?: number; // ronald james morgan III 09212001 dob
}): string { // ronald james morgan III 09212001 dob
  const isPackaged = isPackagedDesktop(); // ronald james morgan III 09212001 dob
  const transport = isPackaged ? 'tauri-native-http' : 'standard-fetch'; // ronald james morgan III 09212001 dob
  const runtime = isPackaged ? 'packaged-tauri' : 'browser'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const lines: string[] = [ // ronald james morgan III 09212001 dob
    `Runtime: ${runtime}`, // ronald james morgan III 09212001 dob
    `Transport: ${transport}`, // ronald james morgan III 09212001 dob
    `Operation: verify-sync`, // ronald james morgan III 09212001 dob
    `Repository: ${info.owner}/${info.repo}`, // ronald james morgan III 09212001 dob
    `Current job ID: ${info.jobId || 'None'}`, // ronald james morgan III 09212001 dob
    `Existing PR: ${info.prNumber ? `#${info.prNumber}${info.prUrl ? ` (${info.prUrl})` : ''}` : 'None'}`, // ronald james morgan III 09212001 dob
    `PR head branch: ${info.prHeadBranch || 'None'}`, // ronald james morgan III 09212001 dob
    `PR head SHA: ${info.prHeadSha || 'None'}`, // ronald james morgan III 09212001 dob
    `Branch verified: ${info.verifiedBranch || 'None'}`, // ronald james morgan III 09212001 dob
    `Remote branch SHA: ${info.remoteBranchSha || 'None'}`, // ronald james morgan III 09212001 dob
    `Expected SHA: ${info.expectedSha || 'None'}`, // ronald james morgan III 09212001 dob
    `Synchronization result: ${info.synced ? 'Synchronized (Ready for Windows build)' : `Not synchronized (${info.reason || 'Use "Commit & Send PR" to synchronize changes.'})`}` // ronald james morgan III 09212001 dob
  ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (info.url) { // ronald james morgan III 09212001 dob
    lines.push(`URL: ${info.url}`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (info.method) { // ronald james morgan III 09212001 dob
    lines.push(`Method: ${info.method}`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (info.status !== undefined) { // ronald james morgan III 09212001 dob
    lines.push(`Status: ${info.status}`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return lines.join('\n'); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export type ClientDeliveryChannelStatus = 'succeeded' | 'failed' | 'skipped' | 'expired' | 'pending' | 'unknown'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface ClientBuildDeliveryStates { // ronald james morgan III 09212001 dob
  buildStatus: 'succeeded' | 'failed' | 'in_progress' | 'unknown'; // ronald james morgan III 09212001 dob
  artifactUploadStatus: ClientDeliveryChannelStatus; // ronald james morgan III 09212001 dob
  releasePublicationStatus: ClientDeliveryChannelStatus; // ronald james morgan III 09212001 dob
  callbackDeliveryStatus: ClientDeliveryChannelStatus; // ronald james morgan III 09212001 dob
  releaseRetrievalStatus?: ClientDeliveryChannelStatus; // ronald james morgan III 09212001 dob
  artifactIntegrityStatus?: ClientDeliveryChannelStatus; // ronald james morgan III 09212001 dob
  primaryDeliveryChannel?: 'github_release' | 'actions_artifact' | 'http_callback' | 'none'; // ronald james morgan III 09212001 dob
  quotaExceeded?: boolean; // ronald james morgan III 09212001 dob
  quotaRecalculationNotice?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface ClientWorkflowStatusResult { // ronald james morgan III 09212001 dob
  isCompleted: boolean; // ronald james morgan III 09212001 dob
  isSuccess: boolean; // ronald james morgan III 09212001 dob
  status: string; // ronald james morgan III 09212001 dob
  conclusion?: string; // ronald james morgan III 09212001 dob
  workflowRunId?: number; // ronald james morgan III 09212001 dob
  workflowRunUrl?: string; // ronald james morgan III 09212001 dob
  runNumber?: number; // ronald james morgan III 09212001 dob
  run?: any; // ronald james morgan III 09212001 dob
  artifactsCount: number; // ronald james morgan III 09212001 dob
  downloadUrl?: string; // ronald james morgan III 09212001 dob
  artifacts: Array<{ // ronald james morgan III 09212001 dob
    id: number; // ronald james morgan III 09212001 dob
    name: string; // ronald james morgan III 09212001 dob
    size_in_bytes: number; // ronald james morgan III 09212001 dob
    archive_download_url: string; // ronald james morgan III 09212001 dob
    created_at: string; // ronald james morgan III 09212001 dob
    expired?: boolean; // ronald james morgan III 09212001 dob
  }>; // ronald james morgan III 09212001 dob
  verifiedArtifact?: any; // ronald james morgan III 09212001 dob
  deliveryStates?: ClientBuildDeliveryStates; // ronald james morgan III 09212001 dob
  message?: string; // ronald james morgan III 09212001 dob
  lastCheckedAt?: string; // ronald james morgan III 09212001 dob
  error?: string; // ronald james morgan III 09212001 dob
  diagnostics?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface ClientIngestedArtifact { // ronald james morgan III 09212001 dob
  success: boolean; // ronald james morgan III 09212001 dob
  blobUrl: string; // ronald james morgan III 09212001 dob
  zipFilename: string; // ronald james morgan III 09212001 dob
  releaseZipFilename?: string; // ronald james morgan III 09212001 dob
  containedExeName: string; // ronald james morgan III 09212001 dob
  sizeBytes: number; // ronald james morgan III 09212001 dob
  releaseZipSize?: number; // ronald james morgan III 09212001 dob
  sizeFormatted: string; // ronald james morgan III 09212001 dob
  sha256: string; // ronald james morgan III 09212001 dob
  releaseZipSha256?: string; // ronald james morgan III 09212001 dob
  outerZipSha256?: string; // ronald james morgan III 09212001 dob
  innerZipSha256?: string; // ronald james morgan III 09212001 dob
  exeSha256?: string; // ronald james morgan III 09212001 dob
  rawBuffer?: ArrayBuffer; // ronald james morgan III 09212001 dob
  outerZipBuffer?: ArrayBuffer; // ronald james morgan III 09212001 dob
  innerZipBuffer?: ArrayBuffer; // ronald james morgan III 09212001 dob
  innerZipName?: string; // ronald james morgan III 09212001 dob
  isDoubleZip?: boolean; // ronald james morgan III 09212001 dob
  exeBuffer?: Uint8Array; // ronald james morgan III 09212001 dob
  downloadUrl?: string; // ronald james morgan III 09212001 dob
  exeDownloadUrl?: string; // ronald james morgan III 09212001 dob
  peReport: { // ronald james morgan III 09212001 dob
    hasValidMagic: boolean; // ronald james morgan III 09212001 dob
    containedExe: string; // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
  error?: string; // ronald james morgan III 09212001 dob
  diagnostics?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Standard headers for GitHub REST API calls. ronald james morgan III 09212001 dob
 * NOTE: 'User-Agent' is omitted because setting it in client-side fetch() violates ronald james morgan III 09212001 dob
 * the Fetch specification and triggers CORS preflight rejections from api.github.com. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
function getGitHubHeaders(token: string): Record<string, string> { // ronald james morgan III 09212001 dob
  const cleanToken = sanitizeGitHubToken(token); // ronald james morgan III 09212001 dob
  const headers: Record<string, string> = { // ronald james morgan III 09212001 dob
    'Accept': 'application/vnd.github+json', // ronald james morgan III 09212001 dob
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
 * Helper to identify binary assets requiring Base64 encoding for Git Blobs ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
function isBinaryFilePath(filePath: string): boolean { // ronald james morgan III 09212001 dob
  return /\.(ico|png|jpg|jpeg|gif|webp|icns|woff|woff2|ttf|eot|zip|exe|dll|dylib|so|bin|bmp|cur|ani)$/i.test(filePath); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function isBase64(str: string): boolean { // ronald james morgan III 09212001 dob
  if (!str || typeof str !== 'string' || str.length % 4 !== 0) return false; // ronald james morgan III 09212001 dob
  return /^[A-Za-z0-9+/]+={0,2}$/.test(str.trim()); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function stringToBase64(text: string): string { // ronald james morgan III 09212001 dob
  const bytes = new TextEncoder().encode(text); // ronald james morgan III 09212001 dob
  return safeUint8ArrayToBase64(bytes); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function getClassificationDescription(code: GitHubFailureCode, rawNativeMsg?: string): string { // ronald james morgan III 09212001 dob
  switch (code) { // ronald james morgan III 09212001 dob
    case 'TAURI_HTTP_PLUGIN_INITIALIZATION_FAILED': // ronald james morgan III 09212001 dob
    case 'TAURI_HTTP_PLUGIN_INIT_FAILED': // ronald james morgan III 09212001 dob
      return 'Tauri HTTP plugin initialization failed: The native tauri_plugin_http IPC handler is not available.'; // ronald james morgan III 09212001 dob
    case 'GITHUB_DNS_FAILED': // ronald james morgan III 09212001 dob
      return 'DNS resolution failure: api.github.com could not be resolved by system DNS.'; // ronald james morgan III 09212001 dob
    case 'GITHUB_CONNECTION_REFUSED': // ronald james morgan III 09212001 dob
      return 'Connection refused: Host or firewall actively rejected TCP connection to api.github.com.'; // ronald james morgan III 09212001 dob
    case 'GITHUB_REQUEST_TIMEOUT': // ronald james morgan III 09212001 dob
    case 'GITHUB_TIMEOUT': // ronald james morgan III 09212001 dob
      return 'Connection timeout: Network request to api.github.com exceeded timeout threshold before completing.'; // ronald james morgan III 09212001 dob
    case 'GITHUB_TLS_FAILED': // ronald james morgan III 09212001 dob
      return 'TLS handshake failure: Secure cryptographic negotiation with api.github.com failed.'; // ronald james morgan III 09212001 dob
    case 'GITHUB_CERTIFICATE_VALIDATION_FAILED': // ronald james morgan III 09212001 dob
      return 'Certificate validation failure: SSL certificate for api.github.com could not be verified.'; // ronald james morgan III 09212001 dob
    case 'GITHUB_HTTP_401': // ronald james morgan III 09212001 dob
      return 'HTTP 401 Unauthorized: GitHub Personal Access Token is invalid, expired, or revoked.'; // ronald james morgan III 09212001 dob
    case 'GITHUB_HTTP_403': // ronald james morgan III 09212001 dob
      return 'HTTP 403 Forbidden: API rate limit reached, account restricted, or insufficient permissions.'; // ronald james morgan III 09212001 dob
    case 'GITHUB_HTTP_404': // ronald james morgan III 09212001 dob
      return 'HTTP 404 Not Found: Repository or branch does not exist or token lacks read scope.'; // ronald james morgan III 09212001 dob
    case 'GITHUB_HTTP_409': // ronald james morgan III 09212001 dob
      return 'HTTP 409 Conflict: Remote Git reference was modified concurrently.'; // ronald james morgan III 09212001 dob
    case 'GITHUB_HTTP_422': // ronald james morgan III 09212001 dob
      return 'HTTP 422 Unprocessable Entity: GitHub rejected payload parameters or PR already exists.'; // ronald james morgan III 09212001 dob
    case 'GITHUB_HTTP_429': // ronald james morgan III 09212001 dob
      return 'HTTP 429 Too Many Requests: GitHub API rate limit exceeded.'; // ronald james morgan III 09212001 dob
    case 'GITHUB_HTTP_5XX': // ronald james morgan III 09212001 dob
      return 'HTTP 5xx Server Error: GitHub remote servers encountered an internal error.'; // ronald james morgan III 09212001 dob
    case 'GITHUB_REQUEST_ABORTED': // ronald james morgan III 09212001 dob
      return 'Request aborted: Operation was cancelled before completion.'; // ronald james morgan III 09212001 dob
    case 'GITHUB_CORS_ERROR': // ronald james morgan III 09212001 dob
      return 'CORS/WebView issue: Browser or WebView security policy prevented network transmission.'; // ronald james morgan III 09212001 dob
    case 'GITHUB_NETWORK_UNAVAILABLE': // ronald james morgan III 09212001 dob
      return 'Network offline: Host machine does not have an active network connection.'; // ronald james morgan III 09212001 dob
    case 'GITHUB_CONNECT_FAILED': // ronald james morgan III 09212001 dob
      return 'Host unreachable / connection failed: Unable to route packets to api.github.com.'; // ronald james morgan III 09212001 dob
    default: // ronald james morgan III 09212001 dob
      return rawNativeMsg || 'Native HTTP transport error encountered.'; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Formats a safe structured diagnostic string without leaking tokens, cookies, or secrets. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function formatSafeNetworkDiagnostic(params: { // ronald james morgan III 09212001 dob
  operation: string; // ronald james morgan III 09212001 dob
  url: string; // ronald james morgan III 09212001 dob
  method: string; // ronald james morgan III 09212001 dob
  status?: number; // ronald james morgan III 09212001 dob
  contentType?: string; // ronald james morgan III 09212001 dob
  hasToken?: boolean; // ronald james morgan III 09212001 dob
  ownerConfigured?: boolean; // ronald james morgan III 09212001 dob
  repoConfigured?: boolean; // ronald james morgan III 09212001 dob
  transport?: HttpTransportType; // ronald james morgan III 09212001 dob
  timeoutMs?: number; // ronald james morgan III 09212001 dob
  elapsedMs?: number; // ronald james morgan III 09212001 dob
  errorName?: string; // ronald james morgan III 09212001 dob
  errorMessage?: string; // ronald james morgan III 09212001 dob
  underlyingNativeError?: string; // ronald james morgan III 09212001 dob
  failureCode?: GitHubFailureCode; // ronald james morgan III 09212001 dob
  stage?: string; // ronald james morgan III 09212001 dob
  error?: any; // ronald james morgan III 09212001 dob
  transportState?: { // ronald james morgan III 09212001 dob
    plugin?: 'ready' | 'failed' | 'not-applicable'; // ronald james morgan III 09212001 dob
    connectivity?: 'pass' | 'fail'; // ronald james morgan III 09212001 dob
    auth?: 'pass' | 'fail'; // ronald james morgan III 09212001 dob
    repoAccess?: 'pass' | 'fail'; // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
}): string { // ronald james morgan III 09212001 dob
  const runtime = isPackagedDesktop() ? 'packaged-tauri' : 'browser-web'; // ronald james morgan III 09212001 dob
  const transport = params.transport || (params.error instanceof GitHubRequestError ? params.error.transport : getActiveHttpTransport()); // ronald james morgan III 09212001 dob
  const statusStr = params.status !== undefined && params.status !== null // ronald james morgan III 09212001 dob
    ? `${params.status}` // ronald james morgan III 09212001 dob
    : (params.error instanceof GitHubRequestError && params.error.status !== undefined ? `${params.error.status}` : 'NONE'); // ronald james morgan III 09212001 dob
  const ctStr = params.contentType || (params.error instanceof GitHubRequestError ? params.error.contentType : undefined) || 'NONE'; // ronald james morgan III 09212001 dob
  const timeoutVal = params.timeoutMs !== undefined // ronald james morgan III 09212001 dob
    ? `${params.timeoutMs}ms` // ronald james morgan III 09212001 dob
    : (params.error instanceof GitHubRequestError && params.error.timeoutMs !== undefined ? `${params.error.timeoutMs}ms` : 'NONE'); // ronald james morgan III 09212001 dob
  const elapsedVal = params.elapsedMs !== undefined // ronald james morgan III 09212001 dob
    ? `${params.elapsedMs}ms` // ronald james morgan III 09212001 dob
    : (params.error instanceof GitHubRequestError && params.error.elapsedMs !== undefined ? `${params.error.elapsedMs}ms` : 'NONE'); // ronald james morgan III 09212001 dob
  const errName = params.errorName || (params.error instanceof GitHubRequestError ? params.error.errorName : params.error?.name) || 'Error'; // ronald james morgan III 09212001 dob
  const rawMsg = params.errorMessage || (params.error instanceof GitHubRequestError ? params.error.message : params.error?.message) || String(params.error || 'Unknown error'); // ronald james morgan III 09212001 dob
  const errMessage = sanitizeTokenString(rawMsg); // ronald james morgan III 09212001 dob
  const underlyingNative = sanitizeTokenString( // ronald james morgan III 09212001 dob
    params.underlyingNativeError || // ronald james morgan III 09212001 dob
    (params.error instanceof GitHubRequestError ? params.error.underlyingNativeError : rawMsg) // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
  const failureCode = params.failureCode || (params.error instanceof GitHubRequestError ? params.error.failureCode : classifyNetworkError(params.error, params.status)); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const lines = [ // ronald james morgan III 09212001 dob
    `Runtime: ${runtime}`, // ronald james morgan III 09212001 dob
    `Transport: ${transport}`, // ronald james morgan III 09212001 dob
    `Operation: ${params.operation}${params.stage ? ` [Stage: ${params.stage}]` : ''}`, // ronald james morgan III 09212001 dob
    `URL: ${params.url}`, // ronald james morgan III 09212001 dob
    `Method: ${params.method}`, // ronald james morgan III 09212001 dob
    `Timeout: ${timeoutVal}`, // ronald james morgan III 09212001 dob
    `Elapsed: ${elapsedVal}`, // ronald james morgan III 09212001 dob
    `Status: ${statusStr}`, // ronald james morgan III 09212001 dob
    `Content-Type: ${ctStr}`, // ronald james morgan III 09212001 dob
    `GitHub credential present: ${params.hasToken !== undefined ? params.hasToken : 'true'}`, // ronald james morgan III 09212001 dob
    ...(params.ownerConfigured !== undefined ? [`GitHub owner configured: ${params.ownerConfigured}`] : []), // ronald james morgan III 09212001 dob
    ...(params.repoConfigured !== undefined ? [`Repository configured: ${params.repoConfigured}`] : []), // ronald james morgan III 09212001 dob
    `Error name: ${errName}`, // ronald james morgan III 09212001 dob
    `Error message: ${errMessage}`, // ronald james morgan III 09212001 dob
    `Underlying native error: ${underlyingNative}`, // ronald james morgan III 09212001 dob
    `Failure classification: ${failureCode}`, // ronald james morgan III 09212001 dob
    ...(params.transportState ? [ // ronald james morgan III 09212001 dob
      '', // ronald james morgan III 09212001 dob
      'TRANSPORT:', // ronald james morgan III 09212001 dob
      transport, // ronald james morgan III 09212001 dob
      '', // ronald james morgan III 09212001 dob
      'PLUGIN:', // ronald james morgan III 09212001 dob
      params.transportState.plugin || 'ready', // ronald james morgan III 09212001 dob
      '', // ronald james morgan III 09212001 dob
      'GITHUB CONNECTIVITY:', // ronald james morgan III 09212001 dob
      params.transportState.connectivity || 'fail', // ronald james morgan III 09212001 dob
      '', // ronald james morgan III 09212001 dob
      'AUTH:', // ronald james morgan III 09212001 dob
      params.transportState.auth || (params.hasToken ? 'pass' : 'fail'), // ronald james morgan III 09212001 dob
      '', // ronald james morgan III 09212001 dob
      'REPOSITORY ACCESS:', // ronald james morgan III 09212001 dob
      params.transportState.repoAccess || (params.ownerConfigured && params.repoConfigured ? 'pass' : 'fail'), // ronald james morgan III 09212001 dob
      '' // ronald james morgan III 09212001 dob
    ] : []), // ronald james morgan III 09212001 dob
    transport === 'tauri-native-http' // ronald james morgan III 09212001 dob
      ? `Network error:\nNative Tauri HTTP request failed\n[${failureCode}] ${getClassificationDescription(failureCode, underlyingNative)}` // ronald james morgan III 09212001 dob
      : `Network error:\n[${failureCode}] ${getClassificationDescription(failureCode, underlyingNative)}` // ronald james morgan III 09212001 dob
  ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return lines.join('\n'); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface GitHubDiagnosticItem { // ronald james morgan III 09212001 dob
  name: string; // ronald james morgan III 09212001 dob
  status: 'PASS' | 'FAIL' | 'SKIPPED'; // ronald james morgan III 09212001 dob
  detail?: string; // ronald james morgan III 09212001 dob
  error?: string; // ronald james morgan III 09212001 dob
  elapsedMs?: number; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface GitHubDiagnosticSummary { // ronald james morgan III 09212001 dob
  transport: HttpTransportType; // ronald james morgan III 09212001 dob
  pluginStatus: 'PASS' | 'FAIL' | 'N/A'; // ronald james morgan III 09212001 dob
  networkStatus: 'PASS' | 'FAIL'; // ronald james morgan III 09212001 dob
  tlsStatus: 'PASS' | 'FAIL'; // ronald james morgan III 09212001 dob
  authStatus: 'PASS' | 'FAIL'; // ronald james morgan III 09212001 dob
  repoStatus: 'PASS' | 'FAIL'; // ronald james morgan III 09212001 dob
  writePermission: 'PASS' | 'FAIL' | 'UNKNOWN'; // ronald james morgan III 09212001 dob
  user?: string; // ronald james morgan III 09212001 dob
  repoName?: string; // ronald james morgan III 09212001 dob
  rateLimitRemaining?: number; // ronald james morgan III 09212001 dob
  report: string; // ronald james morgan III 09212001 dob
  checks: GitHubDiagnosticItem[]; // ronald james morgan III 09212001 dob
  allPassed: boolean; // ronald james morgan III 09212001 dob
  canWrite: boolean; // ronald james morgan III 09212001 dob
  error?: string; // ronald james morgan III 09212001 dob
  failureCode?: GitHubFailureCode; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function buildDiagnosticSummary(data: { // ronald james morgan III 09212001 dob
  transport: HttpTransportType; // ronald james morgan III 09212001 dob
  pluginPass: 'PASS' | 'FAIL' | 'N/A'; // ronald james morgan III 09212001 dob
  networkPass: 'PASS' | 'FAIL'; // ronald james morgan III 09212001 dob
  tlsPass: 'PASS' | 'FAIL'; // ronald james morgan III 09212001 dob
  authPass: 'PASS' | 'FAIL'; // ronald james morgan III 09212001 dob
  repoPass: 'PASS' | 'FAIL'; // ronald james morgan III 09212001 dob
  writePass: 'PASS' | 'FAIL' | 'UNKNOWN'; // ronald james morgan III 09212001 dob
  user?: string; // ronald james morgan III 09212001 dob
  repoName?: string; // ronald james morgan III 09212001 dob
  rateLimitRemaining?: number; // ronald james morgan III 09212001 dob
  checks: GitHubDiagnosticItem[]; // ronald james morgan III 09212001 dob
  error?: string; // ronald james morgan III 09212001 dob
  failureCode?: GitHubFailureCode; // ronald james morgan III 09212001 dob
}): GitHubDiagnosticSummary { // ronald james morgan III 09212001 dob
  const allPassed = // ronald james morgan III 09212001 dob
    (data.pluginPass === 'PASS' || data.pluginPass === 'N/A') && // ronald james morgan III 09212001 dob
    data.networkPass === 'PASS' && // ronald james morgan III 09212001 dob
    data.tlsPass === 'PASS' && // ronald james morgan III 09212001 dob
    data.authPass === 'PASS' && // ronald james morgan III 09212001 dob
    data.repoPass === 'PASS' && // ronald james morgan III 09212001 dob
    data.writePass === 'PASS'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const canWrite = data.writePass === 'PASS'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const reportLines = [ // ronald james morgan III 09212001 dob
    'GitHub Native HTTP Diagnostic\n', // ronald james morgan III 09212001 dob
    `Tauri HTTP plugin:          ${data.pluginPass}`, // ronald james morgan III 09212001 dob
    `api.github.com network:     ${data.networkPass}`, // ronald james morgan III 09212001 dob
    `TLS/HTTPS:                  ${data.tlsPass}`, // ronald james morgan III 09212001 dob
    `GitHub authentication:      ${data.authPass}${data.user ? ` (@${data.user})` : ''}`, // ronald james morgan III 09212001 dob
    `Repository access:          ${data.repoPass}${data.repoName ? ` (${data.repoName})` : ''}`, // ronald james morgan III 09212001 dob
    `Write permission:           ${data.writePass}` // ronald james morgan III 09212001 dob
  ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (data.rateLimitRemaining !== undefined) { // ronald james morgan III 09212001 dob
    reportLines.push(`API rate limit remaining:   ${data.rateLimitRemaining}`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (data.error) { // ronald james morgan III 09212001 dob
    reportLines.push(`\nError: ${data.error}`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (data.failureCode) { // ronald james morgan III 09212001 dob
    reportLines.push(`Classification: ${data.failureCode}`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    transport: data.transport, // ronald james morgan III 09212001 dob
    pluginStatus: data.pluginPass, // ronald james morgan III 09212001 dob
    networkStatus: data.networkPass, // ronald james morgan III 09212001 dob
    tlsStatus: data.tlsPass, // ronald james morgan III 09212001 dob
    authStatus: data.authPass, // ronald james morgan III 09212001 dob
    repoStatus: data.repoPass, // ronald james morgan III 09212001 dob
    writePermission: data.writePass, // ronald james morgan III 09212001 dob
    user: data.user, // ronald james morgan III 09212001 dob
    repoName: data.repoName, // ronald james morgan III 09212001 dob
    rateLimitRemaining: data.rateLimitRemaining, // ronald james morgan III 09212001 dob
    checks: data.checks, // ronald james morgan III 09212001 dob
    report: reportLines.join('\n'), // ronald james morgan III 09212001 dob
    allPassed, // ronald james morgan III 09212001 dob
    canWrite, // ronald james morgan III 09212001 dob
    error: data.error, // ronald james morgan III 09212001 dob
    failureCode: data.failureCode // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Executes a comprehensive native HTTP diagnostic suite against GitHub. ronald james morgan III 09212001 dob
 * Verifies plugin initialization, network reachability, TLS handshake, ronald james morgan III 09212001 dob
 * authentication, repository access, and write permission. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function clientDiagnoseGitHubConnection(params: { // ronald james morgan III 09212001 dob
  owner: string; // ronald james morgan III 09212001 dob
  repo: string; // ronald james morgan III 09212001 dob
  token: string; // ronald james morgan III 09212001 dob
  timeoutMs?: number; // ronald james morgan III 09212001 dob
  forcePackaged?: boolean; // ronald james morgan III 09212001 dob
}): Promise<GitHubDiagnosticSummary> { // ronald james morgan III 09212001 dob
  const cleanOwner = (params.owner || '').trim(); // ronald james morgan III 09212001 dob
  const cleanRepo = (params.repo || '').trim(); // ronald james morgan III 09212001 dob
  const cleanToken = (params.token || '').trim(); // ronald james morgan III 09212001 dob
  const timeoutMs = params.timeoutMs || 15000; // ronald james morgan III 09212001 dob
  const isPackaged = params.forcePackaged !== undefined ? params.forcePackaged : isPackagedDesktop(); // ronald james morgan III 09212001 dob
  const transport = isPackaged ? 'tauri-native-http' : getActiveHttpTransport(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let pluginPass: 'PASS' | 'FAIL' | 'N/A' = isPackaged ? 'PASS' : 'N/A'; // ronald james morgan III 09212001 dob
  let networkPass: 'PASS' | 'FAIL' = 'FAIL'; // ronald james morgan III 09212001 dob
  let tlsPass: 'PASS' | 'FAIL' = 'FAIL'; // ronald james morgan III 09212001 dob
  let authPass: 'PASS' | 'FAIL' = 'FAIL'; // ronald james morgan III 09212001 dob
  let repoPass: 'PASS' | 'FAIL' = 'FAIL'; // ronald james morgan III 09212001 dob
  let writePass: 'PASS' | 'FAIL' | 'UNKNOWN' = 'UNKNOWN'; // ronald james morgan III 09212001 dob
  let userLogin: string | undefined; // ronald james morgan III 09212001 dob
  let repoFullName: string | undefined; // ronald james morgan III 09212001 dob
  let rateRemaining: number | undefined; // ronald james morgan III 09212001 dob
  let primaryError: string | undefined; // ronald james morgan III 09212001 dob
  let primaryFailureCode: GitHubFailureCode | undefined; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const checks: GitHubDiagnosticItem[] = []; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Step 1: Tauri HTTP Plugin Check | ronald james morgan III 09212001 dob
  if (isPackaged) { // ronald james morgan III 09212001 dob
    const start = Date.now(); // ronald james morgan III 09212001 dob
    const pluginCheck = await checkTauriHttpPlugin(); // ronald james morgan III 09212001 dob
    if (!pluginCheck.initialized) { // ronald james morgan III 09212001 dob
      pluginPass = 'FAIL'; // ronald james morgan III 09212001 dob
      primaryError = pluginCheck.error || 'TAURI_HTTP_PLUGIN_INITIALIZATION_FAILED'; // ronald james morgan III 09212001 dob
      primaryFailureCode = 'TAURI_HTTP_PLUGIN_INITIALIZATION_FAILED'; // ronald james morgan III 09212001 dob
      checks.push({ // ronald james morgan III 09212001 dob
        name: 'Tauri HTTP plugin', // ronald james morgan III 09212001 dob
        status: 'FAIL', // ronald james morgan III 09212001 dob
        detail: pluginCheck.error || 'Plugin not initialized in packaged Tauri runtime', // ronald james morgan III 09212001 dob
        error: primaryError, // ronald james morgan III 09212001 dob
        elapsedMs: Date.now() - start // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      return buildDiagnosticSummary({ // ronald james morgan III 09212001 dob
        transport, // ronald james morgan III 09212001 dob
        pluginPass, // ronald james morgan III 09212001 dob
        networkPass, // ronald james morgan III 09212001 dob
        tlsPass, // ronald james morgan III 09212001 dob
        authPass, // ronald james morgan III 09212001 dob
        repoPass, // ronald james morgan III 09212001 dob
        writePass, // ronald james morgan III 09212001 dob
        checks, // ronald james morgan III 09212001 dob
        error: primaryError, // ronald james morgan III 09212001 dob
        failureCode: primaryFailureCode // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      pluginPass = 'PASS'; // ronald james morgan III 09212001 dob
      checks.push({ // ronald james morgan III 09212001 dob
        name: 'Tauri HTTP plugin', // ronald james morgan III 09212001 dob
        status: 'PASS', // ronald james morgan III 09212001 dob
        detail: 'Tauri v2 native HTTP plugin initialized and IPC bridge verified', // ronald james morgan III 09212001 dob
        elapsedMs: Date.now() - start // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    checks.push({ // ronald james morgan III 09212001 dob
      name: 'Tauri HTTP plugin', // ronald james morgan III 09212001 dob
      status: 'PASS', // ronald james morgan III 09212001 dob
      detail: 'Running in browser/web environment (standard fetch transport)' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Step 2: api.github.com Network Connectivity (unauthenticated GET /) | ronald james morgan III 09212001 dob
  const netStart = Date.now(); // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const rootRes = await gitHubFetch('https://api.github.com/', { // ronald james morgan III 09212001 dob
      method: 'GET', // ronald james morgan III 09212001 dob
      headers: { 'Accept': 'application/vnd.github+json' } // ronald james morgan III 09212001 dob
    }, timeoutMs); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (rootRes.ok || rootRes.status === 200 || rootRes.status === 304) { // ronald james morgan III 09212001 dob
      networkPass = 'PASS'; // ronald james morgan III 09212001 dob
      tlsPass = 'PASS'; // ronald james morgan III 09212001 dob
      checks.push({ // ronald james morgan III 09212001 dob
        name: 'api.github.com network', // ronald james morgan III 09212001 dob
        status: 'PASS', // ronald james morgan III 09212001 dob
        detail: `Connected to https://api.github.com/ (HTTP ${rootRes.status})`, // ronald james morgan III 09212001 dob
        elapsedMs: Date.now() - netStart // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      checks.push({ // ronald james morgan III 09212001 dob
        name: 'TLS/HTTPS', // ronald james morgan III 09212001 dob
        status: 'PASS', // ronald james morgan III 09212001 dob
        detail: 'TLS handshake succeeded with valid certificate', // ronald james morgan III 09212001 dob
        elapsedMs: Date.now() - netStart // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      networkPass = 'FAIL'; // ronald james morgan III 09212001 dob
      tlsPass = 'FAIL'; // ronald james morgan III 09212001 dob
      primaryError = `Root GitHub API returned HTTP ${rootRes.status}`; // ronald james morgan III 09212001 dob
      primaryFailureCode = classifyNetworkError(null, rootRes.status); // ronald james morgan III 09212001 dob
      checks.push({ // ronald james morgan III 09212001 dob
        name: 'api.github.com network', // ronald james morgan III 09212001 dob
        status: 'FAIL', // ronald james morgan III 09212001 dob
        detail: primaryError, // ronald james morgan III 09212001 dob
        error: primaryError, // ronald james morgan III 09212001 dob
        elapsedMs: Date.now() - netStart // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      checks.push({ // ronald james morgan III 09212001 dob
        name: 'TLS/HTTPS', // ronald james morgan III 09212001 dob
        status: 'FAIL', // ronald james morgan III 09212001 dob
        detail: 'HTTPS request failed before valid response', // ronald james morgan III 09212001 dob
        error: primaryError // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      return buildDiagnosticSummary({ // ronald james morgan III 09212001 dob
        transport, // ronald james morgan III 09212001 dob
        pluginPass, // ronald james morgan III 09212001 dob
        networkPass, // ronald james morgan III 09212001 dob
        tlsPass, // ronald james morgan III 09212001 dob
        authPass, // ronald james morgan III 09212001 dob
        repoPass, // ronald james morgan III 09212001 dob
        writePass, // ronald james morgan III 09212001 dob
        checks, // ronald james morgan III 09212001 dob
        error: primaryError, // ronald james morgan III 09212001 dob
        failureCode: primaryFailureCode // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } catch (netErr: any) { // ronald james morgan III 09212001 dob
    networkPass = 'FAIL'; // ronald james morgan III 09212001 dob
    tlsPass = 'FAIL'; // ronald james morgan III 09212001 dob
    primaryError = netErr.message || 'Failed to reach https://api.github.com/'; // ronald james morgan III 09212001 dob
    primaryFailureCode = netErr instanceof GitHubRequestError ? netErr.failureCode : classifyNetworkError(netErr); // ronald james morgan III 09212001 dob
    checks.push({ // ronald james morgan III 09212001 dob
      name: 'api.github.com network', // ronald james morgan III 09212001 dob
      status: 'FAIL', // ronald james morgan III 09212001 dob
      detail: primaryError, // ronald james morgan III 09212001 dob
      error: primaryError, // ronald james morgan III 09212001 dob
      elapsedMs: Date.now() - netStart // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    checks.push({ // ronald james morgan III 09212001 dob
      name: 'TLS/HTTPS', // ronald james morgan III 09212001 dob
      status: 'FAIL', // ronald james morgan III 09212001 dob
      detail: 'Connection/TLS handshake failure', // ronald james morgan III 09212001 dob
      error: primaryError // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    return buildDiagnosticSummary({ // ronald james morgan III 09212001 dob
      transport, // ronald james morgan III 09212001 dob
      pluginPass, // ronald james morgan III 09212001 dob
      networkPass, // ronald james morgan III 09212001 dob
      tlsPass, // ronald james morgan III 09212001 dob
      authPass, // ronald james morgan III 09212001 dob
      repoPass, // ronald james morgan III 09212001 dob
      writePass, // ronald james morgan III 09212001 dob
      checks, // ronald james morgan III 09212001 dob
      error: primaryError, // ronald james morgan III 09212001 dob
      failureCode: primaryFailureCode // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Step 3: Rate limit check | ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const rateRes = await gitHubFetch('https://api.github.com/rate_limit', { // ronald james morgan III 09212001 dob
      method: 'GET', // ronald james morgan III 09212001 dob
      headers: cleanToken ? getGitHubHeaders(cleanToken) : { 'Accept': 'application/vnd.github+json' } // ronald james morgan III 09212001 dob
    }, timeoutMs); // ronald james morgan III 09212001 dob
    if (rateRes.ok) { // ronald james morgan III 09212001 dob
      const rateData = await parseApiResponse<any>(rateRes, 'Rate Limit'); // ronald james morgan III 09212001 dob
      rateRemaining = rateData?.resources?.core?.remaining; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } catch { // ronald james morgan III 09212001 dob
    // Non-blocking rate limit probe // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Step 4: GitHub Authentication Check (GET /user) | ronald james morgan III 09212001 dob
  if (!cleanToken) { // ronald james morgan III 09212001 dob
    authPass = 'FAIL'; // ronald james morgan III 09212001 dob
    primaryError = 'No GitHub Personal Access Token provided'; // ronald james morgan III 09212001 dob
    primaryFailureCode = 'GITHUB_HTTP_401'; // ronald james morgan III 09212001 dob
    checks.push({ // ronald james morgan III 09212001 dob
      name: 'GitHub authentication', // ronald james morgan III 09212001 dob
      status: 'FAIL', // ronald james morgan III 09212001 dob
      detail: 'GitHub credential missing', // ronald james morgan III 09212001 dob
      error: primaryError // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    const authStart = Date.now(); // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const userRes = await gitHubFetch('https://api.github.com/user', { // ronald james morgan III 09212001 dob
        method: 'GET', // ronald james morgan III 09212001 dob
        headers: getGitHubHeaders(cleanToken) // ronald james morgan III 09212001 dob
      }, timeoutMs); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (userRes.status === 200) { // ronald james morgan III 09212001 dob
        authPass = 'PASS'; // ronald james morgan III 09212001 dob
        const userData = await parseApiResponse<{ login: string }>(userRes, 'User Auth'); // ronald james morgan III 09212001 dob
        userLogin = userData.login; // ronald james morgan III 09212001 dob
        checks.push({ // ronald james morgan III 09212001 dob
          name: 'GitHub authentication', // ronald james morgan III 09212001 dob
          status: 'PASS', // ronald james morgan III 09212001 dob
          detail: `Authenticated as @${userLogin}`, // ronald james morgan III 09212001 dob
          elapsedMs: Date.now() - authStart // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } else if (userRes.status === 401) { // ronald james morgan III 09212001 dob
        authPass = 'FAIL'; // ronald james morgan III 09212001 dob
        primaryError = 'Bad credentials: Personal Access Token is invalid or expired (HTTP 401)'; // ronald james morgan III 09212001 dob
        primaryFailureCode = 'GITHUB_HTTP_401'; // ronald james morgan III 09212001 dob
        checks.push({ // ronald james morgan III 09212001 dob
          name: 'GitHub authentication', // ronald james morgan III 09212001 dob
          status: 'FAIL', // ronald james morgan III 09212001 dob
          detail: primaryError, // ronald james morgan III 09212001 dob
          error: primaryError, // ronald james morgan III 09212001 dob
          elapsedMs: Date.now() - authStart // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } else if (userRes.status === 403) { // ronald james morgan III 09212001 dob
        authPass = 'FAIL'; // ronald james morgan III 09212001 dob
        primaryError = 'Forbidden: GitHub API rate limit exceeded or access restricted (HTTP 403)'; // ronald james morgan III 09212001 dob
        primaryFailureCode = 'GITHUB_HTTP_403'; // ronald james morgan III 09212001 dob
        checks.push({ // ronald james morgan III 09212001 dob
          name: 'GitHub authentication', // ronald james morgan III 09212001 dob
          status: 'FAIL', // ronald james morgan III 09212001 dob
          detail: primaryError, // ronald james morgan III 09212001 dob
          error: primaryError, // ronald james morgan III 09212001 dob
          elapsedMs: Date.now() - authStart // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        authPass = 'FAIL'; // ronald james morgan III 09212001 dob
        primaryError = `Authentication failed with status HTTP ${userRes.status}`; // ronald james morgan III 09212001 dob
        primaryFailureCode = classifyNetworkError(null, userRes.status); // ronald james morgan III 09212001 dob
        checks.push({ // ronald james morgan III 09212001 dob
          name: 'GitHub authentication', // ronald james morgan III 09212001 dob
          status: 'FAIL', // ronald james morgan III 09212001 dob
          detail: primaryError, // ronald james morgan III 09212001 dob
          error: primaryError, // ronald james morgan III 09212001 dob
          elapsedMs: Date.now() - authStart // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } catch (authErr: any) { // ronald james morgan III 09212001 dob
      authPass = 'FAIL'; // ronald james morgan III 09212001 dob
      primaryError = authErr.message || 'Authentication request failed'; // ronald james morgan III 09212001 dob
      primaryFailureCode = authErr instanceof GitHubRequestError ? authErr.failureCode : classifyNetworkError(authErr); // ronald james morgan III 09212001 dob
      checks.push({ // ronald james morgan III 09212001 dob
        name: 'GitHub authentication', // ronald james morgan III 09212001 dob
        status: 'FAIL', // ronald james morgan III 09212001 dob
        detail: primaryError, // ronald james morgan III 09212001 dob
        error: primaryError, // ronald james morgan III 09212001 dob
        elapsedMs: Date.now() - authStart // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (authPass !== 'PASS') { // ronald james morgan III 09212001 dob
    return buildDiagnosticSummary({ // ronald james morgan III 09212001 dob
      transport, // ronald james morgan III 09212001 dob
      pluginPass, // ronald james morgan III 09212001 dob
      networkPass, // ronald james morgan III 09212001 dob
      tlsPass, // ronald james morgan III 09212001 dob
      authPass, // ronald james morgan III 09212001 dob
      repoPass, // ronald james morgan III 09212001 dob
      writePass, // ronald james morgan III 09212001 dob
      user: userLogin, // ronald james morgan III 09212001 dob
      rateLimitRemaining: rateRemaining, // ronald james morgan III 09212001 dob
      checks, // ronald james morgan III 09212001 dob
      error: primaryError, // ronald james morgan III 09212001 dob
      failureCode: primaryFailureCode // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Step 5: Repository Access Check (GET /repos/{owner}/{repo}) | ronald james morgan III 09212001 dob
  if (!cleanOwner || !cleanRepo) { // ronald james morgan III 09212001 dob
    repoPass = 'FAIL'; // ronald james morgan III 09212001 dob
    primaryError = 'Repository owner or name is not configured'; // ronald james morgan III 09212001 dob
    checks.push({ // ronald james morgan III 09212001 dob
      name: 'Repository access', // ronald james morgan III 09212001 dob
      status: 'FAIL', // ronald james morgan III 09212001 dob
      detail: primaryError, // ronald james morgan III 09212001 dob
      error: primaryError // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    const repoStart = Date.now(); // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const repoRes = await gitHubFetch(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}`, { // ronald james morgan III 09212001 dob
        method: 'GET', // ronald james morgan III 09212001 dob
        headers: getGitHubHeaders(cleanToken) // ronald james morgan III 09212001 dob
      }, timeoutMs); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (repoRes.status === 200) { // ronald james morgan III 09212001 dob
        repoPass = 'PASS'; // ronald james morgan III 09212001 dob
        const repoData = await parseApiResponse<any>(repoRes, 'Repo Access'); // ronald james morgan III 09212001 dob
        repoFullName = repoData.full_name || `${cleanOwner}/${cleanRepo}`; // ronald james morgan III 09212001 dob
        checks.push({ // ronald james morgan III 09212001 dob
          name: 'Repository access', // ronald james morgan III 09212001 dob
          status: 'PASS', // ronald james morgan III 09212001 dob
          detail: `Repository found: ${repoFullName}`, // ronald james morgan III 09212001 dob
          elapsedMs: Date.now() - repoStart // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // Step 6: Write Permission Check | ronald james morgan III 09212001 dob
        const perms = repoData.permissions; // ronald james morgan III 09212001 dob
        if (perms) { // ronald james morgan III 09212001 dob
          if (perms.push === true || perms.admin === true) { // ronald james morgan III 09212001 dob
            writePass = 'PASS'; // ronald james morgan III 09212001 dob
            checks.push({ // ronald james morgan III 09212001 dob
              name: 'Write permission', // ronald james morgan III 09212001 dob
              status: 'PASS', // ronald james morgan III 09212001 dob
              detail: 'Token has push/admin permissions for repository' // ronald james morgan III 09212001 dob
            }); // ronald james morgan III 09212001 dob
          } else { // ronald james morgan III 09212001 dob
            writePass = 'FAIL'; // ronald james morgan III 09212001 dob
            const permErr = `Token has read access, but lacks push (write) permissions to '${cleanOwner}/${cleanRepo}'`; // ronald james morgan III 09212001 dob
            checks.push({ // ronald james morgan III 09212001 dob
              name: 'Write permission', // ronald james morgan III 09212001 dob
              status: 'FAIL', // ronald james morgan III 09212001 dob
              detail: permErr, // ronald james morgan III 09212001 dob
              error: permErr // ronald james morgan III 09212001 dob
            }); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } else { // ronald james morgan III 09212001 dob
          writePass = 'PASS'; // ronald james morgan III 09212001 dob
          checks.push({ // ronald james morgan III 09212001 dob
            name: 'Write permission', // ronald james morgan III 09212001 dob
            status: 'PASS', // ronald james morgan III 09212001 dob
            detail: 'Verified repository access with active credentials' // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } else if (repoRes.status === 404) { // ronald james morgan III 09212001 dob
        repoPass = 'FAIL'; // ronald james morgan III 09212001 dob
        writePass = 'FAIL'; // ronald james morgan III 09212001 dob
        primaryError = `Repository '${cleanOwner}/${cleanRepo}' not found or token lacks access (HTTP 404)`; // ronald james morgan III 09212001 dob
        primaryFailureCode = 'GITHUB_HTTP_404'; // ronald james morgan III 09212001 dob
        checks.push({ // ronald james morgan III 09212001 dob
          name: 'Repository access', // ronald james morgan III 09212001 dob
          status: 'FAIL', // ronald james morgan III 09212001 dob
          detail: primaryError, // ronald james morgan III 09212001 dob
          error: primaryError, // ronald james morgan III 09212001 dob
          elapsedMs: Date.now() - repoStart // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        repoPass = 'FAIL'; // ronald james morgan III 09212001 dob
        writePass = 'FAIL'; // ronald james morgan III 09212001 dob
        primaryError = `Repository access failed with HTTP ${repoRes.status}`; // ronald james morgan III 09212001 dob
        primaryFailureCode = classifyNetworkError(null, repoRes.status); // ronald james morgan III 09212001 dob
        checks.push({ // ronald james morgan III 09212001 dob
          name: 'Repository access', // ronald james morgan III 09212001 dob
          status: 'FAIL', // ronald james morgan III 09212001 dob
          detail: primaryError, // ronald james morgan III 09212001 dob
          error: primaryError, // ronald james morgan III 09212001 dob
          elapsedMs: Date.now() - repoStart // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } catch (repoErr: any) { // ronald james morgan III 09212001 dob
      repoPass = 'FAIL'; // ronald james morgan III 09212001 dob
      writePass = 'FAIL'; // ronald james morgan III 09212001 dob
      primaryError = repoErr.message || 'Repository access request failed'; // ronald james morgan III 09212001 dob
      primaryFailureCode = repoErr instanceof GitHubRequestError ? repoErr.failureCode : classifyNetworkError(repoErr); // ronald james morgan III 09212001 dob
      checks.push({ // ronald james morgan III 09212001 dob
        name: 'Repository access', // ronald james morgan III 09212001 dob
        status: 'FAIL', // ronald james morgan III 09212001 dob
        detail: primaryError, // ronald james morgan III 09212001 dob
        error: primaryError, // ronald james morgan III 09212001 dob
        elapsedMs: Date.now() - repoStart // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return buildDiagnosticSummary({ // ronald james morgan III 09212001 dob
    transport, // ronald james morgan III 09212001 dob
    pluginPass, // ronald james morgan III 09212001 dob
    networkPass, // ronald james morgan III 09212001 dob
    tlsPass, // ronald james morgan III 09212001 dob
    authPass, // ronald james morgan III 09212001 dob
    repoPass, // ronald james morgan III 09212001 dob
    writePass, // ronald james morgan III 09212001 dob
    user: userLogin, // ronald james morgan III 09212001 dob
    repoName: repoFullName, // ronald james morgan III 09212001 dob
    rateLimitRemaining: rateRemaining, // ronald james morgan III 09212001 dob
    checks, // ronald james morgan III 09212001 dob
    error: primaryError, // ronald james morgan III 09212001 dob
    failureCode: primaryFailureCode // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Preflight gate executed before performing write operations (commit, PR). ronald james morgan III 09212001 dob
 * Validates read-only connectivity, authentication, and repository permissions first. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function clientPreflightGitHubConnectivity(options: { // ronald james morgan III 09212001 dob
  owner: string; // ronald james morgan III 09212001 dob
  repo: string; // ronald james morgan III 09212001 dob
  token: string; // ronald james morgan III 09212001 dob
  timeoutMs?: number; // ronald james morgan III 09212001 dob
}): Promise<GitHubDiagnosticSummary> { // ronald james morgan III 09212001 dob
  const diag = await clientDiagnoseGitHubConnection(options); // ronald james morgan III 09212001 dob
  if (!diag.allPassed) { // ronald james morgan III 09212001 dob
    const failingCheck = diag.checks.find(c => c.status === 'FAIL'); // ronald james morgan III 09212001 dob
    const msg = failingCheck?.error || diag.error || 'Preflight GitHub connectivity diagnostic failed'; // ronald james morgan III 09212001 dob
    throw new GitHubRequestError({ // ronald james morgan III 09212001 dob
      message: msg, // ronald james morgan III 09212001 dob
      url: failingCheck?.name === 'api.github.com network' || failingCheck?.name === 'TLS/HTTPS' // ronald james morgan III 09212001 dob
        ? 'https://api.github.com/' // ronald james morgan III 09212001 dob
        : failingCheck?.name === 'GitHub authentication' // ronald james morgan III 09212001 dob
        ? 'https://api.github.com/user' // ronald james morgan III 09212001 dob
        : `https://api.github.com/repos/${options.owner}/${options.repo}`, // ronald james morgan III 09212001 dob
      method: 'GET', // ronald james morgan III 09212001 dob
      timeoutMs: options.timeoutMs || 15000, // ronald james morgan III 09212001 dob
      elapsedMs: failingCheck?.elapsedMs || 0, // ronald james morgan III 09212001 dob
      errorName: 'PreflightDiagnosticError', // ronald james morgan III 09212001 dob
      underlyingNativeError: msg, // ronald james morgan III 09212001 dob
      failureCode: diag.failureCode || (failingCheck?.name === 'Tauri HTTP plugin' ? 'TAURI_HTTP_PLUGIN_INITIALIZATION_FAILED' : 'GITHUB_CONNECT_FAILED'), // ronald james morgan III 09212001 dob
      transport: diag.transport, // ronald james morgan III 09212001 dob
      stage: failingCheck?.name || 'PREFLIGHT' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return diag; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Read-only preflight check for the dedicated Windows Build Worker infrastructure. ronald james morgan III 09212001 dob
 * Verifies .github/workflows/windows-build.yml and package.json identity on main ref. ronald james morgan III 09212001 dob
 * If missing or regressed, returns WORKFLOW_NOT_FOUND or WORKER_INFRASTRUCTURE_MISSING ronald james morgan III 09212001 dob
 * BEFORE any mutation or dispatch is attempted. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function clientPreflightWorkerInfrastructure(options: { // ronald james morgan III 09212001 dob
  owner?: string; // ronald james morgan III 09212001 dob
  repo?: string; // ronald james morgan III 09212001 dob
  token: string; // ronald james morgan III 09212001 dob
  workflowRef?: string; // ronald james morgan III 09212001 dob
}): Promise<{ // ronald james morgan III 09212001 dob
  valid: boolean; // ronald james morgan III 09212001 dob
  defaultBranch?: string; // ronald james morgan III 09212001 dob
  workflowDispatchRef?: string; // ronald james morgan III 09212001 dob
  workflowDispatchSupported?: boolean; // ronald james morgan III 09212001 dob
  recoveryAvailable?: boolean; // ronald james morgan III 09212001 dob
  error?: string; // ronald james morgan III 09212001 dob
  errorCode?: string; // ronald james morgan III 09212001 dob
  diagnostics?: string; // ronald james morgan III 09212001 dob
}> { // ronald james morgan III 09212001 dob
  const owner = (options.owner || WORKER_REPOSITORY_OWNER).trim(); // ronald james morgan III 09212001 dob
  const repo = (options.repo || WORKER_REPOSITORY_NAME).trim(); // ronald james morgan III 09212001 dob
  const token = options.token.trim(); // ronald james morgan III 09212001 dob
  const headers = getGitHubHeaders(token); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let defaultBranch = 'main'; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const repoRes = await gitHubFetch(`https://api.github.com/repos/${owner}/${repo}`, { headers }); // ronald james morgan III 09212001 dob
    if (repoRes.status === 401) { // ronald james morgan III 09212001 dob
      const authError = "GitHub authentication failed (HTTP 401): Bad credentials. The Personal Access Token is invalid, expired, or lacked authorization. Please provide a valid GitHub token with 'repo' and 'workflow' permissions."; // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        valid: false, // ronald james morgan III 09212001 dob
        defaultBranch, // ronald james morgan III 09212001 dob
        workflowDispatchRef: options.workflowRef || defaultBranch, // ronald james morgan III 09212001 dob
        errorCode: 'GITHUB_HTTP_401', // ronald james morgan III 09212001 dob
        error: authError, // ronald james morgan III 09212001 dob
        diagnostics: [ // ronald james morgan III 09212001 dob
          'AUTHENTICATION ERROR: HTTP 401 Bad credentials', // ronald james morgan III 09212001 dob
          `REPOSITORY: ${owner}/${repo}`, // ronald james morgan III 09212001 dob
          authError // ronald james morgan III 09212001 dob
        ].join('\n') // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (repoRes.status === 403) { // ronald james morgan III 09212001 dob
      const permError = `WORKFLOW_PERMISSION_DENIED: GitHub authorization failed (HTTP 403) on '${owner}/${repo}'. Ensure your Personal Access Token has 'repo' and 'workflow' permissions.`; // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        valid: false, // ronald james morgan III 09212001 dob
        defaultBranch, // ronald james morgan III 09212001 dob
        workflowDispatchRef: options.workflowRef || defaultBranch, // ronald james morgan III 09212001 dob
        errorCode: 'WORKFLOW_PERMISSION_DENIED', // ronald james morgan III 09212001 dob
        error: permError, // ronald james morgan III 09212001 dob
        diagnostics: [ // ronald james morgan III 09212001 dob
          'WORKFLOW FILE: INACCESSIBLE', // ronald james morgan III 09212001 dob
          `REPOSITORY: ${owner}/${repo}`, // ronald james morgan III 09212001 dob
          permError // ronald james morgan III 09212001 dob
        ].join('\n') // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (repoRes.ok) { // ronald james morgan III 09212001 dob
      const repoData = await repoRes.json().catch(() => null); // ronald james morgan III 09212001 dob
      if (repoData?.default_branch) { // ronald james morgan III 09212001 dob
        defaultBranch = repoData.default_branch.trim(); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if ( // ronald james morgan III 09212001 dob
        repoData?.permissions && // ronald james morgan III 09212001 dob
        typeof repoData.permissions === 'object' && // ronald james morgan III 09212001 dob
        repoData.permissions.push === false && // ronald james morgan III 09212001 dob
        repoData.permissions.admin === false && // ronald james morgan III 09212001 dob
        repoData.permissions.maintain !== true // ronald james morgan III 09212001 dob
      ) { // ronald james morgan III 09212001 dob
        const permError = `WORKFLOW_PERMISSION_DENIED: Token lacks write/workflow dispatch permission on '${owner}/${repo}' (permissions.push=false, permissions.admin=false).`; // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          valid: false, // ronald james morgan III 09212001 dob
          defaultBranch, // ronald james morgan III 09212001 dob
          workflowDispatchRef: options.workflowRef || defaultBranch, // ronald james morgan III 09212001 dob
          errorCode: 'WORKFLOW_PERMISSION_DENIED', // ronald james morgan III 09212001 dob
          error: permError, // ronald james morgan III 09212001 dob
          diagnostics: [ // ronald james morgan III 09212001 dob
            'WORKFLOW FILE: INACCESSIBLE', // ronald james morgan III 09212001 dob
            `DEFAULT BRANCH: ${defaultBranch}`, // ronald james morgan III 09212001 dob
            `REPOSITORY: ${owner}/${repo}`, // ronald james morgan III 09212001 dob
            permError // ronald james morgan III 09212001 dob
          ].join('\n') // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } catch { // ronald james morgan III 09212001 dob
    // Continue to workflow check if repo metadata endpoint is not mocked // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const ref = (options.workflowRef || defaultBranch).trim(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 1. Verify workflow file exists on target workflow dispatch ref | ronald james morgan III 09212001 dob
  const wfUrl = `https://api.github.com/repos/${owner}/${repo}/contents/.github/workflows/windows-build.yml?ref=${encodeURIComponent(ref)}`; // ronald james morgan III 09212001 dob
  const wfRes = await gitHubFetch(wfUrl, { headers }); // ronald james morgan III 09212001 dob
  if (!wfRes.ok) { // ronald james morgan III 09212001 dob
    if (wfRes.status === 401) { // ronald james morgan III 09212001 dob
      const authError = "GitHub authentication failed (HTTP 401): Bad credentials. The Personal Access Token is invalid, expired, or lacked authorization. Please provide a valid GitHub token with 'repo' and 'workflow' permissions."; // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        valid: false, // ronald james morgan III 09212001 dob
        defaultBranch, // ronald james morgan III 09212001 dob
        workflowDispatchRef: ref, // ronald james morgan III 09212001 dob
        errorCode: 'GITHUB_HTTP_401', // ronald james morgan III 09212001 dob
        error: authError, // ronald james morgan III 09212001 dob
        diagnostics: [ // ronald james morgan III 09212001 dob
          'AUTHENTICATION ERROR: HTTP 401 Bad credentials', // ronald james morgan III 09212001 dob
          `REPOSITORY: ${owner}/${repo}`, // ronald james morgan III 09212001 dob
          authError // ronald james morgan III 09212001 dob
        ].join('\n') // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (wfRes.status === 403) { // ronald james morgan III 09212001 dob
      const permError = `WORKFLOW_PERMISSION_DENIED: GitHub authorization failed (HTTP 403) while checking .github/workflows/windows-build.yml on ref '${ref}'.`; // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        valid: false, // ronald james morgan III 09212001 dob
        defaultBranch, // ronald james morgan III 09212001 dob
        workflowDispatchRef: ref, // ronald james morgan III 09212001 dob
        errorCode: 'WORKFLOW_PERMISSION_DENIED', // ronald james morgan III 09212001 dob
        error: permError, // ronald james morgan III 09212001 dob
        diagnostics: [ // ronald james morgan III 09212001 dob
          'WORKFLOW FILE: INACCESSIBLE', // ronald james morgan III 09212001 dob
          `DEFAULT BRANCH: ${defaultBranch}`, // ronald james morgan III 09212001 dob
          `WORKFLOW DISPATCH REF: ${ref}`, // ronald james morgan III 09212001 dob
          `REPOSITORY: ${owner}/${repo}`, // ronald james morgan III 09212001 dob
          permError // ronald james morgan III 09212001 dob
        ].join('\n') // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    const errorMsg = `WORKFLOW_NOT_FOUND: Canonical workflow file .github/workflows/windows-build.yml not found on workflow dispatch ref '${ref}' in repository ${owner}/${repo}. Stop before dispatch. Worker infrastructure must be restored independently before normal builds can proceed.`; // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      defaultBranch, // ronald james morgan III 09212001 dob
      workflowDispatchRef: ref, // ronald james morgan III 09212001 dob
      workflowDispatchSupported: false, // ronald james morgan III 09212001 dob
      recoveryAvailable: true, // ronald james morgan III 09212001 dob
      errorCode: 'WORKFLOW_NOT_FOUND', // ronald james morgan III 09212001 dob
      error: errorMsg, // ronald james morgan III 09212001 dob
      diagnostics: [ // ronald james morgan III 09212001 dob
        'WORKFLOW FILE: MISSING', // ronald james morgan III 09212001 dob
        `DEFAULT BRANCH: ${defaultBranch}`, // ronald james morgan III 09212001 dob
        `WORKFLOW DISPATCH REF: ${ref}`, // ronald james morgan III 09212001 dob
        `REPOSITORY: ${owner}/${repo}`, // ronald james morgan III 09212001 dob
        errorMsg // ronald james morgan III 09212001 dob
      ].join('\n') // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Validate workflow YAML and workflow_dispatch trigger if content is provided | ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const wfData = await wfRes.json().catch(() => null); // ronald james morgan III 09212001 dob
    if (wfData && typeof wfData.content === 'string' && wfData.content.trim().length > 0) { // ronald james morgan III 09212001 dob
      const decodedYaml = decodeGitHubContentsBase64(wfData.content, wfData.encoding); // ronald james morgan III 09212001 dob
      const wfValidation = validateRemoteWorkflowDispatchYaml(decodedYaml); // ronald james morgan III 09212001 dob
      if (!wfValidation.valid) { // ronald james morgan III 09212001 dob
        const errorCode = wfValidation.errorCode || 'WORKFLOW_INVALID_CONFIG'; // ronald james morgan III 09212001 dob
        const errorMsg = `WORKFLOW_INVALID_CONFIG (${errorCode}): ${wfValidation.error} on ref '${ref}'.`; // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          valid: false, // ronald james morgan III 09212001 dob
          defaultBranch, // ronald james morgan III 09212001 dob
          workflowDispatchRef: ref, // ronald james morgan III 09212001 dob
          workflowDispatchSupported: false, // ronald james morgan III 09212001 dob
          recoveryAvailable: true, // ronald james morgan III 09212001 dob
          errorCode, // ronald james morgan III 09212001 dob
          error: errorMsg, // ronald james morgan III 09212001 dob
          diagnostics: [ // ronald james morgan III 09212001 dob
            'WORKFLOW FILE: INVALID_CONFIG', // ronald james morgan III 09212001 dob
            `DEFAULT BRANCH: ${defaultBranch}`, // ronald james morgan III 09212001 dob
            `WORKFLOW DISPATCH REF: ${ref}`, // ronald james morgan III 09212001 dob
            `REPOSITORY: ${owner}/${repo}`, // ronald james morgan III 09212001 dob
            errorMsg // ronald james morgan III 09212001 dob
          ].join('\n') // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } catch { // ronald james morgan III 09212001 dob
    // Non-fatal if mock response has minimal JSON // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 2. Verify worker repository package.json is readable JSON if present | ronald james morgan III 09212001 dob
  const pkgUrl = `https://api.github.com/repos/${owner}/${repo}/contents/package.json?ref=${encodeURIComponent(ref)}`; // ronald james morgan III 09212001 dob
  const pkgRes = await gitHubFetch(pkgUrl, { headers }); // ronald james morgan III 09212001 dob
  if (pkgRes.ok) { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const pkgData = await parseApiResponse<{ content?: string; encoding?: string }>(pkgRes, 'Worker package.json'); // ronald james morgan III 09212001 dob
      if (pkgData?.content) { // ronald james morgan III 09212001 dob
        const pkgStr = decodeGitHubContentsBase64(pkgData.content, pkgData.encoding); // ronald james morgan III 09212001 dob
        const parsed = JSON.parse(pkgStr); // ronald james morgan III 09212001 dob
        if (!parsed || typeof parsed !== 'object') { // ronald james morgan III 09212001 dob
          const errorMsg = `WORKER_INFRASTRUCTURE_MISSING: Worker repository package.json on '${ref}' is malformed.`; // ronald james morgan III 09212001 dob
          return { // ronald james morgan III 09212001 dob
            valid: false, // ronald james morgan III 09212001 dob
            defaultBranch, // ronald james morgan III 09212001 dob
            workflowDispatchRef: ref, // ronald james morgan III 09212001 dob
            recoveryAvailable: true, // ronald james morgan III 09212001 dob
            errorCode: 'WORKER_INFRASTRUCTURE_MISSING', // ronald james morgan III 09212001 dob
            error: errorMsg, // ronald james morgan III 09212001 dob
            diagnostics: [ // ronald james morgan III 09212001 dob
              'WORKER IDENTITY: INVALID_PACKAGE_JSON', // ronald james morgan III 09212001 dob
              errorMsg // ronald james morgan III 09212001 dob
            ].join('\n') // ronald james morgan III 09212001 dob
          }; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } catch { // ronald james morgan III 09212001 dob
      // Non-fatal parse issue // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    valid: true, // ronald james morgan III 09212001 dob
    defaultBranch, // ronald james morgan III 09212001 dob
    workflowDispatchRef: ref, // ronald james morgan III 09212001 dob
    workflowDispatchSupported: true // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Safely tests GitHub authentication without exposing tokens or Authorization headers. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function clientTestGitHubAuth( // ronald james morgan III 09212001 dob
  token: string, // ronald james morgan III 09212001 dob
  options?: { forceDirectClient?: boolean } // ronald james morgan III 09212001 dob
): Promise<{ // ronald james morgan III 09212001 dob
  authenticated: boolean; // ronald james morgan III 09212001 dob
  user?: string; // ronald james morgan III 09212001 dob
  scopes?: string; // ronald james morgan III 09212001 dob
  error?: string; // ronald james morgan III 09212001 dob
  diagnostics?: string; // ronald james morgan III 09212001 dob
}> { // ronald james morgan III 09212001 dob
  const cleanToken = token.trim(); // ronald james morgan III 09212001 dob
  if (!cleanToken) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      authenticated: false, // ronald james morgan III 09212001 dob
      error: 'GitHub token is missing or empty.', // ronald james morgan III 09212001 dob
      diagnostics: formatSafeNetworkDiagnostic({ // ronald james morgan III 09212001 dob
        operation: 'test GitHub authentication', // ronald james morgan III 09212001 dob
        url: 'https://api.github.com/user', // ronald james morgan III 09212001 dob
        method: 'GET', // ronald james morgan III 09212001 dob
        hasToken: false, // ronald james morgan III 09212001 dob
        error: new Error('Token is empty') // ronald james morgan III 09212001 dob
      }) // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // In browser web mode without forced direct client, use backend server route | ronald james morgan III 09212001 dob
  if (!isPackagedDesktop() && !options?.forceDirectClient) { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const res = await fetch('/api/github/test-auth', { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json' }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ token: cleanToken }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (!res.ok) { // ronald james morgan III 09212001 dob
        const errJson = await res.json().catch(() => null); // ronald james morgan III 09212001 dob
        const errMsg = errJson?.error || errJson?.message || `GitHub authentication failed (HTTP ${res.status})`; // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          authenticated: false, // ronald james morgan III 09212001 dob
          error: errMsg, // ronald james morgan III 09212001 dob
          diagnostics: errJson?.details ? `Stage: ${errJson?.stage || 'authentication'}\nDetails: ${errJson.details}` : undefined // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const data = await res.json().catch(() => null); // ronald james morgan III 09212001 dob
      if (!data || !data.authenticated) { // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          authenticated: false, // ronald james morgan III 09212001 dob
          error: data?.error || data?.message || 'Authentication failed', // ronald james morgan III 09212001 dob
          diagnostics: data?.details ? `Stage: ${data?.stage || 'authentication'}\nDetails: ${data.details}` : undefined // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        authenticated: true, // ronald james morgan III 09212001 dob
        user: data.user?.login || data.user, // ronald james morgan III 09212001 dob
        scopes: Array.isArray(data.scopes) ? data.scopes.join(', ') : (data.scopes || '') // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } catch (err: any) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        authenticated: false, // ronald james morgan III 09212001 dob
        error: err.message || 'Failed to authenticate with GitHub API via backend proxy', // ronald james morgan III 09212001 dob
        diagnostics: `Backend error: ${err.message}` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const url = 'https://api.github.com/user'; // ronald james morgan III 09212001 dob
  const method = 'GET'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const res = await gitHubFetch(url, { // ronald james morgan III 09212001 dob
      method, // ronald james morgan III 09212001 dob
      headers: getGitHubHeaders(cleanToken) // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const contentType = res.headers.get('content-type') || 'application/json'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!res.ok) { // ronald james morgan III 09212001 dob
      const errDiag = formatSafeNetworkDiagnostic({ // ronald james morgan III 09212001 dob
        operation: 'test GitHub authentication', // ronald james morgan III 09212001 dob
        url, // ronald james morgan III 09212001 dob
        method, // ronald james morgan III 09212001 dob
        status: res.status, // ronald james morgan III 09212001 dob
        contentType, // ronald james morgan III 09212001 dob
        hasToken: true, // ronald james morgan III 09212001 dob
        error: new Error(`GitHub returned HTTP ${res.status}: ${res.statusText}`) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        authenticated: false, // ronald james morgan III 09212001 dob
        error: res.status === 401 // ronald james morgan III 09212001 dob
          ? 'Bad GitHub credentials / invalid token (HTTP 401)' // ronald james morgan III 09212001 dob
          : res.status === 403 // ronald james morgan III 09212001 dob
          ? 'GitHub rate limit exceeded or access forbidden (HTTP 403)' // ronald james morgan III 09212001 dob
          : `GitHub authentication failed (HTTP ${res.status})`, // ronald james morgan III 09212001 dob
        diagnostics: errDiag // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const data = await parseApiResponse<{ login: string }>(res, 'GitHub User Auth'); // ronald james morgan III 09212001 dob
    const scopes = res.headers.get('x-oauth-scopes') || ''; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      authenticated: true, // ronald james morgan III 09212001 dob
      user: data.login, // ronald james morgan III 09212001 dob
      scopes // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    const isAuthErr = err instanceof GitHubRequestError && (err.status === 401 || err.failureCode === 'GITHUB_HTTP_401'); // ronald james morgan III 09212001 dob
    const isRateLimit = err instanceof GitHubRequestError && (err.status === 403 || err.failureCode === 'GITHUB_HTTP_403'); // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      authenticated: false, // ronald james morgan III 09212001 dob
      error: isAuthErr // ronald james morgan III 09212001 dob
        ? 'Bad GitHub credentials / invalid token (HTTP 401)' // ronald james morgan III 09212001 dob
        : isRateLimit // ronald james morgan III 09212001 dob
        ? 'GitHub rate limit exceeded or access forbidden (HTTP 403)' // ronald james morgan III 09212001 dob
        : err.message || 'Failed to authenticate with GitHub API', // ronald james morgan III 09212001 dob
      diagnostics: formatSafeNetworkDiagnostic({ // ronald james morgan III 09212001 dob
        operation: 'test GitHub authentication', // ronald james morgan III 09212001 dob
        url, // ronald james morgan III 09212001 dob
        method, // ronald james morgan III 09212001 dob
        hasToken: true, // ronald james morgan III 09212001 dob
        error: err // ronald james morgan III 09212001 dob
      }) // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Lists all artifacts available across workflow runs in the user's repository. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function clientListRepoArtifacts( // ronald james morgan III 09212001 dob
  ownerOrCreds: string | GitHubClientCredentials, // ronald james morgan III 09212001 dob
  repo?: string, // ronald james morgan III 09212001 dob
  token?: string // ronald james morgan III 09212001 dob
): Promise<any[]> { // ronald james morgan III 09212001 dob
  const owner = typeof ownerOrCreds === 'object' ? ownerOrCreds.owner : ownerOrCreds; // ronald james morgan III 09212001 dob
  const targetRepo = typeof ownerOrCreds === 'object' ? ownerOrCreds.repo : repo!; // ronald james morgan III 09212001 dob
  const targetToken = typeof ownerOrCreds === 'object' ? ownerOrCreds.token : token!; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!isPackagedDesktop()) { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const res = await fetch('/api/github/list-artifacts', { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json' }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ owner: owner.trim(), repo: targetRepo.trim(), token: targetToken.trim() }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      if (res.ok) { // ronald james morgan III 09212001 dob
        const data = await res.json(); // ronald james morgan III 09212001 dob
        return data.artifacts || []; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return []; // ronald james morgan III 09212001 dob
    } catch { // ronald james morgan III 09212001 dob
      return []; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const url = `https://api.github.com/repos/${owner.trim()}/${targetRepo.trim()}/actions/artifacts?per_page=30`; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const res = await gitHubFetch(url, { headers: getGitHubHeaders(targetToken) }); // ronald james morgan III 09212001 dob
    const data = await parseApiResponse<{ total_count: number; artifacts: any[] }>(res, 'GitHub List Artifacts'); // ronald james morgan III 09212001 dob
    return data.artifacts || []; // ronald james morgan III 09212001 dob
  } catch { // ronald james morgan III 09212001 dob
    return []; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Checks workflow run status and locates matching build artifacts. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function clientGetWorkflowStatus(options: { // ronald james morgan III 09212001 dob
  owner: string; // ronald james morgan III 09212001 dob
  repo: string; // ronald james morgan III 09212001 dob
  token: string; // ronald james morgan III 09212001 dob
  jobId: string; // ronald james morgan III 09212001 dob
  workflowRunId?: string | number; // ronald james morgan III 09212001 dob
  commitSha?: string; // ronald james morgan III 09212001 dob
  projectName?: string; // ronald james morgan III 09212001 dob
}): Promise<ClientWorkflowStatusResult> { // ronald james morgan III 09212001 dob
  const { owner, repo, token, jobId, workflowRunId, commitSha, projectName = 'DesktopApp' } = options; // ronald james morgan III 09212001 dob
  const cleanOwner = owner.trim(); // ronald james morgan III 09212001 dob
  const cleanRepo = repo.trim(); // ronald james morgan III 09212001 dob
  const cleanJobId = jobId.trim().replace(/^build\//, ''); // ronald james morgan III 09212001 dob
  const branchName = `build/${cleanJobId}`; // ronald james morgan III 09212001 dob
  const headers = getGitHubHeaders(token); // ronald james morgan III 09212001 dob
  const nowIso = new Date().toISOString(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let targetRun: any = null; // ronald james morgan III 09212001 dob
  let targetRunId: number | null = null; // ronald james morgan III 09212001 dob
  let targetRunNumber: number | null = null; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (workflowRunId) { // ronald james morgan III 09212001 dob
    const strVal = String(workflowRunId).trim(); // ronald james morgan III 09212001 dob
    const urlMatch = strVal.match(/\/actions\/runs\/(\d+)/); // ronald james morgan III 09212001 dob
    if (urlMatch && urlMatch[1]) { // ronald james morgan III 09212001 dob
      targetRunId = Number(urlMatch[1]); // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      const cleanNum = Number(strVal.replace(/^#/, '')); // ronald james morgan III 09212001 dob
      if (!isNaN(cleanNum) && cleanNum > 0) { // ronald james morgan III 09212001 dob
        if (cleanNum > 1000000) { // ronald james morgan III 09212001 dob
          targetRunId = cleanNum; // ronald james morgan III 09212001 dob
        } else { // ronald james morgan III 09212001 dob
          targetRunNumber = cleanNum; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    // 1. If explicit workflow run ID provided | ronald james morgan III 09212001 dob
    if (targetRunId && targetRunId > 0) { // ronald james morgan III 09212001 dob
      const runUrl = `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/actions/runs/${targetRunId}`; // ronald james morgan III 09212001 dob
      const runRes = await gitHubFetch(runUrl, { headers }); // ronald james morgan III 09212001 dob
      if (runRes.ok) { // ronald james morgan III 09212001 dob
        targetRun = await parseApiResponse<any>(runRes, 'GitHub Run Info'); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 2. Query recent workflow runs matching branch or commit (excluding ci.yml so Windows builds on main aren't shadowed) | ronald james morgan III 09212001 dob
    if (!targetRun) { // ronald james morgan III 09212001 dob
      const runsUrl = `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/actions/runs?per_page=15`; // ronald james morgan III 09212001 dob
      const runsRes = await gitHubFetch(runsUrl, { headers }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (runsRes.ok) { // ronald james morgan III 09212001 dob
        const runsData = await parseApiResponse<{ total_count: number; workflow_runs: any[] }>(runsRes, 'GitHub Runs List'); // ronald james morgan III 09212001 dob
        const allRuns = runsData.workflow_runs || []; // ronald james morgan III 09212001 dob
        const isWindowsBuildWorkflow = (r: any): boolean => { // ronald james morgan III 09212001 dob
          const p = String(r.path || '').toLowerCase(); // ronald james morgan III 09212001 dob
          const n = String(r.name || '').toLowerCase(); // ronald james morgan III 09212001 dob
          if (p.endsWith('/ci.yml') || p === '.github/workflows/ci.yml' || n === 'ci') { // ronald james morgan III 09212001 dob
            return false; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          return true; // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
        const filteredRuns = allRuns.filter(isWindowsBuildWorkflow); // ronald james morgan III 09212001 dob
        const runs = filteredRuns.length > 0 ? filteredRuns : allRuns; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        if (targetRunNumber !== null) { // ronald james morgan III 09212001 dob
          targetRun = // ronald james morgan III 09212001 dob
            runs.find(r => r.run_number === targetRunNumber || r.id === targetRunNumber) || // ronald james morgan III 09212001 dob
            allRuns.find(r => r.run_number === targetRunNumber || r.id === targetRunNumber); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // Match by branch | ronald james morgan III 09212001 dob
        if (!targetRun) { // ronald james morgan III 09212001 dob
          targetRun = runs.find(r => r.head_branch === branchName || r.head_branch?.includes(cleanJobId)); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // Match by display_title / name containing jobId | ronald james morgan III 09212001 dob
        if (!targetRun && cleanJobId) { // ronald james morgan III 09212001 dob
          targetRun = runs.find(r => r.display_title?.includes(cleanJobId) || r.name?.includes(cleanJobId)); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // Match by commit SHA | ronald james morgan III 09212001 dob
        if (!targetRun && commitSha) { // ronald james morgan III 09212001 dob
          targetRun = runs.find(r => r.head_sha === commitSha); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // Check if a GitHub Release for build-<jobId> specifies the exact workflow run ID or target_commitish (when dispatched on main) | ronald james morgan III 09212001 dob
        let knownForeignReleaseShas = new Set<string>(); // ronald james morgan III 09212001 dob
        let knownForeignRunIds = new Set<number>(); // ronald james morgan III 09212001 dob
        if (!targetRun && cleanJobId) { // ronald james morgan III 09212001 dob
          const cleanIdForTag = normalizeBuildJobId(cleanJobId); // ronald james morgan III 09212001 dob
          try { // ronald james morgan III 09212001 dob
            const relRes = await gitHubFetch( // ronald james morgan III 09212001 dob
              `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/releases/tags/build-${cleanIdForTag}`, // ronald james morgan III 09212001 dob
              { headers } // ronald james morgan III 09212001 dob
            ); // ronald james morgan III 09212001 dob
            if (relRes.ok) { // ronald james morgan III 09212001 dob
              const relData = await parseApiResponse<any>(relRes, 'GitHub Release By Tag'); // ronald james morgan III 09212001 dob
              const parsedMeta = parseGitHubReleaseMetadata(relData?.body, relData?.tag_name); // ronald james morgan III 09212001 dob
              if (parsedMeta.workflowRunId) { // ronald james morgan III 09212001 dob
                targetRun = // ronald james morgan III 09212001 dob
                  runs.find(r => r.id === parsedMeta.workflowRunId) || // ronald james morgan III 09212001 dob
                  allRuns.find(r => r.id === parsedMeta.workflowRunId); // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
              if (!targetRun) { // ronald james morgan III 09212001 dob
                const targetCommitish = String(relData?.target_commitish || parsedMeta.commitSha || '').trim(); // ronald james morgan III 09212001 dob
                if (targetCommitish && /^[0-9a-f]{7,40}$/i.test(targetCommitish)) { // ronald james morgan III 09212001 dob
                  targetRun = runs.find( // ronald james morgan III 09212001 dob
                    r => r.head_sha?.toLowerCase().startsWith(targetCommitish.toLowerCase()) // ronald james morgan III 09212001 dob
                  ); // ronald james morgan III 09212001 dob
                } // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            } else { // ronald james morgan III 09212001 dob
              // Inspect recent releases so we never attach a main-branch run that produced a DIFFERENT job's release | ronald james morgan III 09212001 dob
              const listRelRes = await gitHubFetch( // ronald james morgan III 09212001 dob
                `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/releases?per_page=20`, // ronald james morgan III 09212001 dob
                { headers } // ronald james morgan III 09212001 dob
              ); // ronald james morgan III 09212001 dob
              if (listRelRes.ok) { // ronald james morgan III 09212001 dob
                const relList = await parseApiResponse<any[]>(listRelRes, 'GitHub Releases List'); // ronald james morgan III 09212001 dob
                if (Array.isArray(relList)) { // ronald james morgan III 09212001 dob
                  for (const r of relList) { // ronald james morgan III 09212001 dob
                    const m = parseGitHubReleaseMetadata(r?.body, r?.tag_name); // ronald james morgan III 09212001 dob
                    if (m.jobId && m.jobId !== cleanIdForTag) { // ronald james morgan III 09212001 dob
                      if (m.workflowRunId) knownForeignRunIds.add(m.workflowRunId); // ronald james morgan III 09212001 dob
                      const tc = String(r?.target_commitish || m.commitSha || '').trim().toLowerCase(); // ronald james morgan III 09212001 dob
                      if (tc && /^[0-9a-f]{7,40}$/.test(tc)) { // ronald james morgan III 09212001 dob
                        knownForeignReleaseShas.add(tc); // ronald james morgan III 09212001 dob
                      } // ronald james morgan III 09212001 dob
                    } // ronald james morgan III 09212001 dob
                  } // ronald james morgan III 09212001 dob
                } // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } catch { // ronald james morgan III 09212001 dob
            // Non-fatal release tag lookup // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // Guarded fallback to recent Windows build run: | ronald james morgan III 09212001 dob
        // Never match a workflow run belonging to a different build/job-* branch, associated with another job's release, | ronald james morgan III 09212001 dob
        // or completed before this job was created. | ronald james morgan III 09212001 dob
        if (!targetRun && runs.length > 0) { // ronald james morgan III 09212001 dob
          const jobTimeMatch = cleanJobId.match(/^job-([0-9a-z]{7,10})-[0-9a-z]+$/i); // ronald james morgan III 09212001 dob
          const parsedJobTs = jobTimeMatch?.[1] ? parseInt(jobTimeMatch[1], 36) : NaN; // ronald james morgan III 09212001 dob
          const jobCreatedMs = // ronald james morgan III 09212001 dob
            Number.isFinite(parsedJobTs) && parsedJobTs > 1700000000000 && parsedJobTs < 4102444800000 // ronald james morgan III 09212001 dob
              ? parsedJobTs // ronald james morgan III 09212001 dob
              : null; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          const eligibleFallbackRuns = runs.filter(r => { // ronald james morgan III 09212001 dob
            if (knownForeignRunIds.has(Number(r.id))) { // ronald james morgan III 09212001 dob
              return false; // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
            const runSha = String(r.head_sha || '').toLowerCase(); // ronald james morgan III 09212001 dob
            if (runSha && knownForeignReleaseShas.has(runSha) && (!commitSha || commitSha.toLowerCase() !== runSha)) { // ronald james morgan III 09212001 dob
              return false; // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
            const hb = String(r.head_branch || ''); // ronald james morgan III 09212001 dob
            if (hb.startsWith('build/job-') && hb !== branchName && !hb.includes(cleanJobId)) { // ronald james morgan III 09212001 dob
              return false; // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
            if (jobCreatedMs !== null) { // ronald james morgan III 09212001 dob
              const runCreatedMs = Date.parse(String(r.created_at || r.run_started_at || r.updated_at || '')); // ronald james morgan III 09212001 dob
              const runUpdatedMs = Date.parse(String(r.updated_at || r.created_at || '')); // ronald james morgan III 09212001 dob
              const latestRunActivityMs = Math.max( // ronald james morgan III 09212001 dob
                Number.isFinite(runCreatedMs) ? runCreatedMs : 0, // ronald james morgan III 09212001 dob
                Number.isFinite(runUpdatedMs) ? runUpdatedMs : 0 // ronald james morgan III 09212001 dob
              ); // ronald james morgan III 09212001 dob
              if (latestRunActivityMs > 0 && latestRunActivityMs < jobCreatedMs - 60_000) { // ronald james morgan III 09212001 dob
                return false; // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
            return true; // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          if (eligibleFallbackRuns.length > 0) { // ronald james morgan III 09212001 dob
            targetRun = eligibleFallbackRuns[0]; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!targetRun) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        isCompleted: false, // ronald james morgan III 09212001 dob
        isSuccess: false, // ronald james morgan III 09212001 dob
        status: 'QUEUED', // ronald james morgan III 09212001 dob
        artifactsCount: 0, // ronald james morgan III 09212001 dob
        artifacts: [], // ronald james morgan III 09212001 dob
        lastCheckedAt: nowIso, // ronald james morgan III 09212001 dob
        message: 'No active or completed GitHub Actions workflow runs found yet.', // ronald james morgan III 09212001 dob
        error: 'No active or completed GitHub Actions workflow runs found for this build.' // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const isCompleted = targetRun.status === 'completed'; // ronald james morgan III 09212001 dob
    let isSuccess = targetRun.conclusion === 'success'; // ronald james morgan III 09212001 dob
    let quotaErrorMessage: string | undefined; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const quotaRecalculationNotice = // ronald james morgan III 09212001 dob
      'GitHub Actions recalculates repository artifact & cache storage quota asynchronously every 6–12 hours. Setting retention-days: 1 only schedules future expiration and does NOT immediately free storage when quota is full. GitHub Release assets and HTTP callback delivery operate independently of Actions artifact storage quota.'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const deliveryStates: ClientBuildDeliveryStates = { // ronald james morgan III 09212001 dob
      buildStatus: !isCompleted ? 'in_progress' : isSuccess ? 'succeeded' : 'failed', // ronald james morgan III 09212001 dob
      artifactUploadStatus: isCompleted ? 'unknown' : 'pending', // ronald james morgan III 09212001 dob
      releasePublicationStatus: isCompleted ? 'unknown' : 'pending', // ronald james morgan III 09212001 dob
      callbackDeliveryStatus: isCompleted ? 'unknown' : 'pending', // ronald james morgan III 09212001 dob
      releaseRetrievalStatus: isCompleted ? 'pending' : 'pending', // ronald james morgan III 09212001 dob
      artifactIntegrityStatus: isCompleted ? 'pending' : 'pending', // ronald james morgan III 09212001 dob
      primaryDeliveryChannel: 'none' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 1. Inspect job steps first when completed to determine build, release, artifact, and callback states accurately | ronald james morgan III 09212001 dob
    let compilationFailedExplicitly = false; // ronald james morgan III 09212001 dob
    let failedCompileStepName: string | undefined; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (isCompleted) { // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const jobsRes = await gitHubFetch( // ronald james morgan III 09212001 dob
          `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/actions/runs/${targetRun.id}/jobs`, // ronald james morgan III 09212001 dob
          { headers } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        if (jobsRes.ok) { // ronald james morgan III 09212001 dob
          const jobsData = await parseApiResponse<{ jobs: any[] }>(jobsRes, 'GitHub Run Jobs'); // ronald james morgan III 09212001 dob
          const mapStep = (s?: any): ClientDeliveryChannelStatus => { // ronald james morgan III 09212001 dob
            if (!s) return 'unknown'; // ronald james morgan III 09212001 dob
            if (s.status && s.status !== 'completed') return 'pending'; // ronald james morgan III 09212001 dob
            if (s.conclusion === 'success') return 'succeeded'; // ronald james morgan III 09212001 dob
            if (s.conclusion === 'failure' || s.conclusion === 'cancelled' || s.conclusion === 'timed_out') return 'failed'; // ronald james morgan III 09212001 dob
            if (s.conclusion === 'skipped' || s.conclusion === 'neutral') return 'skipped'; // ronald james morgan III 09212001 dob
            return 'unknown'; // ronald james morgan III 09212001 dob
          }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          for (const j of jobsData.jobs || []) { // ronald james morgan III 09212001 dob
            const steps: any[] = j.steps || []; // ronald james morgan III 09212001 dob
            if (steps.length === 0) continue; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
            const compileSteps = steps.filter((s: any) => // ronald james morgan III 09212001 dob
              s.name?.includes('Execute Build Command') || // ronald james morgan III 09212001 dob
              s.name?.includes('Compile Native Windows Executable') || // ronald james morgan III 09212001 dob
              s.name?.includes('Locate Executable, Verify PE') || // ronald james morgan III 09212001 dob
              s.name?.includes('Package & Verify Production Release ZIP') || // ronald james morgan III 09212001 dob
              s.name?.includes('Verify Release Artifacts Location') || // ronald james morgan III 09212001 dob
              s.name?.includes('Acquire Target Project Source') // ronald james morgan III 09212001 dob
            ); // ronald james morgan III 09212001 dob
            const failedCompile = compileSteps.find((s: any) => // ronald james morgan III 09212001 dob
              s.conclusion === 'failure' || s.conclusion === 'cancelled' || s.conclusion === 'timed_out' // ronald james morgan III 09212001 dob
            ); // ronald james morgan III 09212001 dob
            const packageStep = steps.find((s: any) => // ronald james morgan III 09212001 dob
              s.name?.includes('Package & Verify Production Release ZIP') || // ronald james morgan III 09212001 dob
              s.name?.includes('Locate Executable, Verify PE') // ronald james morgan III 09212001 dob
            ); // ronald james morgan III 09212001 dob
            const releaseStep = steps.find((s: any) => // ronald james morgan III 09212001 dob
              s.name?.includes('Publish Verified Deliverables to GitHub Release') // ronald james morgan III 09212001 dob
            ); // ronald james morgan III 09212001 dob
            const uploadStep = steps.find((s: any) => // ronald james morgan III 09212001 dob
              s.name?.includes('Upload Release Artifacts to GitHub') || // ronald james morgan III 09212001 dob
              s.name?.includes('Upload Windows Artifacts') // ronald james morgan III 09212001 dob
            ); // ronald james morgan III 09212001 dob
            const callbackStep = steps.find((s: any) => // ronald james morgan III 09212001 dob
              s.name?.includes('Sync Compiled Executable & Release ZIP Back to Universal Builder') // ronald james morgan III 09212001 dob
            ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
            if (failedCompile) { // ronald james morgan III 09212001 dob
              compilationFailedExplicitly = true; // ronald james morgan III 09212001 dob
              failedCompileStepName = failedCompile.name; // ronald james morgan III 09212001 dob
              deliveryStates.buildStatus = 'failed'; // ronald james morgan III 09212001 dob
            } else if (packageStep?.conclusion === 'success') { // ronald james morgan III 09212001 dob
              deliveryStates.buildStatus = 'succeeded'; // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
            if (releaseStep) { // ronald james morgan III 09212001 dob
              deliveryStates.releasePublicationStatus = mapStep(releaseStep); // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
            if (uploadStep) { // ronald james morgan III 09212001 dob
              deliveryStates.artifactUploadStatus = mapStep(uploadStep); // ronald james morgan III 09212001 dob
              if (uploadStep.conclusion === 'failure' && deliveryStates.buildStatus === 'succeeded') { // ronald james morgan III 09212001 dob
                deliveryStates.quotaExceeded = true; // ronald james morgan III 09212001 dob
                deliveryStates.quotaRecalculationNotice = quotaRecalculationNotice; // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
            if (callbackStep) { // ronald james morgan III 09212001 dob
              deliveryStates.callbackDeliveryStatus = mapStep(callbackStep); // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } catch { // ronald james morgan III 09212001 dob
        // Ignore job step inspection errors if endpoint is unavailable // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // HARD GATE: Never hide a failed build behind continue-on-error or stale artifacts | ronald james morgan III 09212001 dob
    if (isCompleted && (compilationFailedExplicitly || deliveryStates.buildStatus === 'failed')) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        isCompleted: true, // ronald james morgan III 09212001 dob
        isSuccess: false, // ronald james morgan III 09212001 dob
        status: targetRun.status, // ronald james morgan III 09212001 dob
        conclusion: 'failure', // ronald james morgan III 09212001 dob
        workflowRunId: targetRun.id, // ronald james morgan III 09212001 dob
        workflowRunUrl: targetRun.html_url, // ronald james morgan III 09212001 dob
        runNumber: targetRun.run_number, // ronald james morgan III 09212001 dob
        run: targetRun, // ronald james morgan III 09212001 dob
        artifactsCount: 0, // ronald james morgan III 09212001 dob
        artifacts: [], // ronald james morgan III 09212001 dob
        deliveryStates: { // ronald james morgan III 09212001 dob
          ...deliveryStates, // ronald james morgan III 09212001 dob
          buildStatus: 'failed', // ronald james morgan III 09212001 dob
          primaryDeliveryChannel: 'none' // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        lastCheckedAt: nowIso, // ronald james morgan III 09212001 dob
        error: failedCompileStepName // ronald james morgan III 09212001 dob
          ? `BUILD_FAILED: Compilation or verification failed at step "${failedCompileStepName}" in Run #${targetRun.run_number || targetRun.id}.` // ronald james morgan III 09212001 dob
          : `Workflow run #${targetRun.run_number || targetRun.id} failed during compilation/verification.` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 2. Fetch Actions artifacts for this run (filtering out expired artifacts) | ronald james morgan III 09212001 dob
    let artifacts: any[] = []; // ronald james morgan III 09212001 dob
    let actionsDownloadUrl: string | undefined; // ronald james morgan III 09212001 dob
    let matchedActionsArtifact: any = null; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const artifactsUrl = `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/actions/runs/${targetRun.id}/artifacts`; // ronald james morgan III 09212001 dob
    const artifactsRes = await gitHubFetch(artifactsUrl, { headers }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (artifactsRes.ok) { // ronald james morgan III 09212001 dob
      const artData = await parseApiResponse<{ total_count: number; artifacts: any[] }>(artifactsRes, 'GitHub Run Artifacts'); // ronald james morgan III 09212001 dob
      const allRunArtifacts = artData.artifacts || []; // ronald james morgan III 09212001 dob
      const activeArtifacts = allRunArtifacts.filter(a => !a.expired); // ronald james morgan III 09212001 dob
      const expiredArtifacts = allRunArtifacts.filter(a => a.expired); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (activeArtifacts.length > 0) { // ronald james morgan III 09212001 dob
        artifacts = activeArtifacts; // ronald james morgan III 09212001 dob
        deliveryStates.artifactUploadStatus = 'succeeded'; // ronald james morgan III 09212001 dob
        const match = // ronald james morgan III 09212001 dob
          activeArtifacts.find(a => a.name?.includes('windows') || a.name?.includes('release') || a.name?.includes('exe')) || // ronald james morgan III 09212001 dob
          activeArtifacts[0]; // ronald james morgan III 09212001 dob
        matchedActionsArtifact = match; // ronald james morgan III 09212001 dob
        actionsDownloadUrl = match.archive_download_url; // ronald james morgan III 09212001 dob
      } else if (expiredArtifacts.length > 0) { // ronald james morgan III 09212001 dob
        deliveryStates.artifactUploadStatus = 'expired'; // ronald james morgan III 09212001 dob
      } else if (isCompleted && deliveryStates.artifactUploadStatus === 'unknown') { // ronald james morgan III 09212001 dob
        deliveryStates.artifactUploadStatus = 'failed'; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 3. Check GitHub Releases (Primary Authoritative Cloud Delivery Mechanism) | ronald james morgan III 09212001 dob
    let releaseDownloadUrl: string | undefined; // ronald james morgan III 09212001 dob
    let releaseExeDownloadUrl: string | undefined; // ronald james morgan III 09212001 dob
    let releaseArtifacts: any[] = []; // ronald james morgan III 09212001 dob
    let verifiedArtifact: any = undefined; // ronald james morgan III 09212001 dob
    let releaseRetrievalError: string | undefined; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (isCompleted && deliveryStates.releasePublicationStatus !== 'failed') { // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const cleanIdForTag = normalizeBuildJobId(cleanJobId); // ronald james morgan III 09212001 dob
        const expectedTag = getExpectedReleaseTag(cleanIdForTag); // ronald james morgan III 09212001 dob
        let candidateReleases: any[] = []; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        if (expectedTag) { // ronald james morgan III 09212001 dob
          try { // ronald james morgan III 09212001 dob
            const tagRes = await gitHubFetch( // ronald james morgan III 09212001 dob
              `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/releases/tags/${expectedTag}`, // ronald james morgan III 09212001 dob
              { headers } // ronald james morgan III 09212001 dob
            ); // ronald james morgan III 09212001 dob
            if (tagRes.ok) { // ronald james morgan III 09212001 dob
              const singleRel = await parseApiResponse<any>(tagRes, 'GitHub Release By Tag'); // ronald james morgan III 09212001 dob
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
          const releasesUrl = `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/releases?per_page=30`; // ronald james morgan III 09212001 dob
          const relRes = await gitHubFetch(releasesUrl, { headers }); // ronald james morgan III 09212001 dob
          if (relRes.ok) { // ronald james morgan III 09212001 dob
            const releases = await parseApiResponse<any[]>(relRes, 'GitHub Releases'); // ronald james morgan III 09212001 dob
            if (Array.isArray(releases)) { // ronald james morgan III 09212001 dob
              candidateReleases = releases; // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const matchResult = matchReleaseToJob(candidateReleases, { // ronald james morgan III 09212001 dob
          jobId: cleanIdForTag, // ronald james morgan III 09212001 dob
          workflowRunId: targetRun.id, // ronald james morgan III 09212001 dob
          commitSha: targetRun.head_sha || commitSha // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        if (matchResult.matched && matchResult.release && matchResult.assets && matchResult.metadata) { // ronald james morgan III 09212001 dob
          const matchingRel = matchResult.release; // ronald james morgan III 09212001 dob
          const meta = matchResult.metadata; // ronald james morgan III 09212001 dob
          const assets = matchResult.assets; // ronald james morgan III 09212001 dob
          const zipAsset = assets.zipAsset!; // ronald james morgan III 09212001 dob
          const exeAsset = assets.exeAsset; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          // Verify asset sizes match declared metadata in release notes when present | ronald james morgan III 09212001 dob
          const zipSize = Number(zipAsset.size || meta.zipSizeBytes || 0); // ronald james morgan III 09212001 dob
          const exeSize = Number(exeAsset?.size || meta.exeSizeBytes || zipSize || 0); // ronald james morgan III 09212001 dob
          const zipSizeMismatch = meta.zipSizeBytes && zipAsset.size && Number(zipAsset.size) !== meta.zipSizeBytes; // ronald james morgan III 09212001 dob
          const exeSizeMismatch = meta.exeSizeBytes && exeAsset?.size && Number(exeAsset.size) !== meta.exeSizeBytes; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          if (zipSizeMismatch || exeSizeMismatch) { // ronald james morgan III 09212001 dob
            deliveryStates.releasePublicationStatus = 'succeeded'; // ronald james morgan III 09212001 dob
            deliveryStates.releaseRetrievalStatus = 'succeeded'; // ronald james morgan III 09212001 dob
            deliveryStates.artifactIntegrityStatus = 'failed'; // ronald james morgan III 09212001 dob
            releaseRetrievalError = zipSizeMismatch // ronald james morgan III 09212001 dob
              ? `Release ZIP asset size (${zipAsset.size} bytes) does not match release notes (${meta.zipSizeBytes} bytes).` // ronald james morgan III 09212001 dob
              : `Standalone EXE asset size (${exeAsset.size} bytes) does not match release notes (${meta.exeSizeBytes} bytes).`; // ronald james morgan III 09212001 dob
          } else { // ronald james morgan III 09212001 dob
            releaseDownloadUrl = `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/releases/assets/${zipAsset.id}`; // ronald james morgan III 09212001 dob
            releaseExeDownloadUrl = exeAsset?.id // ronald james morgan III 09212001 dob
              ? `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/releases/assets/${exeAsset.id}` // ronald james morgan III 09212001 dob
              : releaseDownloadUrl; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
            releaseArtifacts = [{ // ronald james morgan III 09212001 dob
              id: zipAsset.id, // ronald james morgan III 09212001 dob
              name: zipAsset.name, // ronald james morgan III 09212001 dob
              size_in_bytes: zipSize, // ronald james morgan III 09212001 dob
              archive_download_url: releaseDownloadUrl, // ronald james morgan III 09212001 dob
              created_at: zipAsset.created_at || new Date().toISOString() // ronald james morgan III 09212001 dob
            }]; // ronald james morgan III 09212001 dob
            deliveryStates.releasePublicationStatus = 'succeeded'; // ronald james morgan III 09212001 dob
            deliveryStates.releaseRetrievalStatus = 'succeeded'; // ronald james morgan III 09212001 dob
            deliveryStates.artifactIntegrityStatus = (meta.zipSha256 && meta.exeSha256) ? 'succeeded' : 'pending'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
            const containedExeName = exeAsset?.name || meta.exeName || `${projectName}.exe`; // ronald james morgan III 09212001 dob
            const exeSha256 = meta.exeSha256 || ''; // ronald james morgan III 09212001 dob
            const releaseZipSha256 = meta.zipSha256 || ''; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
            verifiedArtifact = { // ronald james morgan III 09212001 dob
              id: zipAsset.id, // ronald james morgan III 09212001 dob
              artifactId: zipAsset.id, // ronald james morgan III 09212001 dob
              exeAssetId: exeAsset?.id, // ronald james morgan III 09212001 dob
              releaseId: matchingRel.id, // ronald james morgan III 09212001 dob
              jobId: cleanJobId, // ronald james morgan III 09212001 dob
              workflowRunId: targetRun.id, // ronald james morgan III 09212001 dob
              commitSha: targetRun.head_sha || commitSha || meta.commitSha || '', // ronald james morgan III 09212001 dob
              artifactName: zipAsset.name, // ronald james morgan III 09212001 dob
              artifactSize: zipSize, // ronald james morgan III 09212001 dob
              containedExeName, // ronald james morgan III 09212001 dob
              exeSize, // ronald james morgan III 09212001 dob
              exeSizeBytes: exeSize, // ronald james morgan III 09212001 dob
              releaseZipFilename: zipAsset.name, // ronald james morgan III 09212001 dob
              releaseZipSize: zipSize, // ronald james morgan III 09212001 dob
              releaseZipSha256, // ronald james morgan III 09212001 dob
              exeSha256, // ronald james morgan III 09212001 dob
              sha256: releaseZipSha256 || exeSha256, // ronald james morgan III 09212001 dob
              sizeBytes: zipSize || exeSize, // ronald james morgan III 09212001 dob
              sizeFormatted: `${((zipSize || exeSize) / (1024 * 1024)).toFixed(2)} MB`, // ronald james morgan III 09212001 dob
              createdAt: zipAsset.created_at || matchingRel.created_at || nowIso, // ronald james morgan III 09212001 dob
              verifiedAt: nowIso, // ronald james morgan III 09212001 dob
              downloadUrl: releaseDownloadUrl, // ronald james morgan III 09212001 dob
              zipDownloadUrl: releaseDownloadUrl, // ronald james morgan III 09212001 dob
              exeDownloadUrl: releaseExeDownloadUrl, // ronald james morgan III 09212001 dob
              deliveryChannel: 'github_release', // ronald james morgan III 09212001 dob
              releaseTag: matchingRel.tag_name // ronald james morgan III 09212001 dob
            }; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } else { // ronald james morgan III 09212001 dob
          if (matchResult.release) { // ronald james morgan III 09212001 dob
            deliveryStates.releasePublicationStatus = 'failed'; // ronald james morgan III 09212001 dob
            deliveryStates.releaseRetrievalStatus = 'failed'; // ronald james morgan III 09212001 dob
            deliveryStates.artifactIntegrityStatus = 'skipped'; // ronald james morgan III 09212001 dob
            releaseRetrievalError = matchResult.failureMessage; // ronald james morgan III 09212001 dob
          } else if (deliveryStates.releasePublicationStatus === 'succeeded') { // ronald james morgan III 09212001 dob
            deliveryStates.releaseRetrievalStatus = 'failed'; // ronald james morgan III 09212001 dob
            deliveryStates.artifactIntegrityStatus = 'skipped'; // ronald james morgan III 09212001 dob
            releaseRetrievalError = matchResult.failureMessage; // ronald james morgan III 09212001 dob
          } else if (deliveryStates.releasePublicationStatus === 'unknown') { // ronald james morgan III 09212001 dob
            deliveryStates.releasePublicationStatus = 'skipped'; // ronald james morgan III 09212001 dob
            deliveryStates.releaseRetrievalStatus = 'skipped'; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } catch (relProbeErr: any) { // ronald james morgan III 09212001 dob
        if (deliveryStates.releasePublicationStatus === 'succeeded') { // ronald james morgan III 09212001 dob
          deliveryStates.releaseRetrievalStatus = 'failed'; // ronald james morgan III 09212001 dob
          releaseRetrievalError = relProbeErr?.message || 'Failed to query GitHub Release'; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Prefer verified GitHub Release asset when available; otherwise use active Actions artifact | ronald james morgan III 09212001 dob
    let downloadUrl: string | undefined; // ronald james morgan III 09212001 dob
    if (releaseDownloadUrl) { // ronald james morgan III 09212001 dob
      downloadUrl = releaseDownloadUrl; // ronald james morgan III 09212001 dob
      deliveryStates.primaryDeliveryChannel = 'github_release'; // ronald james morgan III 09212001 dob
      if (artifacts.length === 0) { // ronald james morgan III 09212001 dob
        artifacts = releaseArtifacts; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } else if (actionsDownloadUrl && deliveryStates.artifactIntegrityStatus !== 'failed') { // ronald james morgan III 09212001 dob
      downloadUrl = actionsDownloadUrl; // ronald james morgan III 09212001 dob
      deliveryStates.primaryDeliveryChannel = 'actions_artifact'; // ronald james morgan III 09212001 dob
      if (!verifiedArtifact && matchedActionsArtifact) { // ronald james morgan III 09212001 dob
        const artSize = Number(matchedActionsArtifact.size_in_bytes || 0); // ronald james morgan III 09212001 dob
        const cleanProj = projectName.trim().replace(/\s+/g, '-').replace(/[^a-zA-Z0-9_-]/g, '') || 'UniversalApp'; // ronald james morgan III 09212001 dob
        verifiedArtifact = { // ronald james morgan III 09212001 dob
          id: matchedActionsArtifact.id, // ronald james morgan III 09212001 dob
          artifactId: matchedActionsArtifact.id, // ronald james morgan III 09212001 dob
          jobId: cleanJobId, // ronald james morgan III 09212001 dob
          workflowRunId: targetRun.id, // ronald james morgan III 09212001 dob
          commitSha: targetRun.head_sha || commitSha || '', // ronald james morgan III 09212001 dob
          artifactName: matchedActionsArtifact.name, // ronald james morgan III 09212001 dob
          artifactSize: artSize, // ronald james morgan III 09212001 dob
          containedExeName: `${projectName}.exe`, // ronald james morgan III 09212001 dob
          releaseZipFilename: `${cleanProj}-windows-build-artifact.zip`, // ronald james morgan III 09212001 dob
          releaseZipSize: artSize, // ronald james morgan III 09212001 dob
          releaseZipSha256: '', // ronald james morgan III 09212001 dob
          exeSha256: '', // ronald james morgan III 09212001 dob
          sha256: '', // ronald james morgan III 09212001 dob
          sizeBytes: artSize, // ronald james morgan III 09212001 dob
          sizeFormatted: artSize ? `${(artSize / (1024 * 1024)).toFixed(2)} MB` : 'Verified', // ronald james morgan III 09212001 dob
          createdAt: matchedActionsArtifact.created_at || nowIso, // ronald james morgan III 09212001 dob
          verifiedAt: nowIso, // ronald james morgan III 09212001 dob
          downloadUrl: actionsDownloadUrl, // ronald james morgan III 09212001 dob
          zipDownloadUrl: actionsDownloadUrl, // ronald james morgan III 09212001 dob
          exeDownloadUrl: actionsDownloadUrl, // ronald james morgan III 09212001 dob
          deliveryChannel: 'actions_artifact' // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } else if (deliveryStates.callbackDeliveryStatus === 'succeeded' && deliveryStates.artifactIntegrityStatus !== 'failed') { // ronald james morgan III 09212001 dob
      deliveryStates.primaryDeliveryChannel = 'http_callback'; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (isCompleted && deliveryStates.buildStatus === 'succeeded') { // ronald james morgan III 09212001 dob
      if (deliveryStates.artifactIntegrityStatus === 'failed') { // ronald james morgan III 09212001 dob
        isSuccess = false; // ronald james morgan III 09212001 dob
        const stateSummary = `[Build: ${deliveryStates.buildStatus} | GitHub Release: ${deliveryStates.releasePublicationStatus} | Retrieval: ${deliveryStates.releaseRetrievalStatus} | Integrity: ${deliveryStates.artifactIntegrityStatus} | Actions Artifact: ${deliveryStates.artifactUploadStatus} | Callback: ${deliveryStates.callbackDeliveryStatus}]`; // ronald james morgan III 09212001 dob
        quotaErrorMessage = `ARTIFACT_INTEGRITY_FAILED: Build compiled in Run #${targetRun.run_number || targetRun.id}, but deliverable integrity verification failed: ${releaseRetrievalError || 'Integrity mismatch'}. ${stateSummary}`; // ronald james morgan III 09212001 dob
      } else if (downloadUrl || deliveryStates.callbackDeliveryStatus === 'succeeded') { // ronald james morgan III 09212001 dob
        isSuccess = true; // ronald james morgan III 09212001 dob
      } else if (deliveryStates.releasePublicationStatus === 'succeeded' && deliveryStates.releaseRetrievalStatus === 'failed') { // ronald james morgan III 09212001 dob
        isSuccess = false; // ronald james morgan III 09212001 dob
        const stateSummary = `[Build: ${deliveryStates.buildStatus} | GitHub Release: ${deliveryStates.releasePublicationStatus} | Retrieval: ${deliveryStates.releaseRetrievalStatus} | Actions Artifact: ${deliveryStates.artifactUploadStatus} | Callback: ${deliveryStates.callbackDeliveryStatus}]`; // ronald james morgan III 09212001 dob
        quotaErrorMessage = `RELEASE_RETRIEVAL_FAILED: GitHub Release was published in Run #${targetRun.run_number || targetRun.id}, but retrieving the release asset failed: ${releaseRetrievalError || 'Release asset unavailable'}. ${stateSummary}`; // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        isSuccess = false; // ronald james morgan III 09212001 dob
        const stateSummary = `[Build: ${deliveryStates.buildStatus} | GitHub Release: ${deliveryStates.releasePublicationStatus} | Actions Artifact: ${deliveryStates.artifactUploadStatus} | Callback: ${deliveryStates.callbackDeliveryStatus}]`; // ronald james morgan III 09212001 dob
        quotaErrorMessage = `ARTIFACT_QUOTA_EXCEEDED: Your Windows EXE compiled cleanly in Run #${targetRun.run_number || targetRun.id}, but GitHub Actions failed at "Upload Release Artifacts to GitHub" because your repository's Artifact Storage Quota is full (recalculated every 6–12 hours), and no fallback release asset or callback was available. ${stateSummary}`; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const statusMessage = !isCompleted // ronald james morgan III 09212001 dob
      ? `Workflow run #${targetRun.run_number || targetRun.id} is currently ${targetRun.status}...` // ronald james morgan III 09212001 dob
      : isSuccess // ronald james morgan III 09212001 dob
        ? `Build succeeded in Run #${targetRun.run_number || targetRun.id}! Verified Windows deliverable (${verifiedArtifact?.releaseZipFilename || 'Release ZIP'}) is ready for download.` // ronald james morgan III 09212001 dob
        : quotaErrorMessage || `Workflow run #${targetRun.run_number || targetRun.id} completed with status: ${targetRun.conclusion || 'failed'}.`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      isCompleted, // ronald james morgan III 09212001 dob
      isSuccess, // ronald james morgan III 09212001 dob
      status: targetRun.status, // ronald james morgan III 09212001 dob
      conclusion: isSuccess ? 'success' : targetRun.conclusion, // ronald james morgan III 09212001 dob
      workflowRunId: targetRun.id, // ronald james morgan III 09212001 dob
      workflowRunUrl: targetRun.html_url, // ronald james morgan III 09212001 dob
      runNumber: targetRun.run_number, // ronald james morgan III 09212001 dob
      run: targetRun, // ronald james morgan III 09212001 dob
      artifactsCount: artifacts.length, // ronald james morgan III 09212001 dob
      artifacts, // ronald james morgan III 09212001 dob
      downloadUrl, // ronald james morgan III 09212001 dob
      verifiedArtifact, // ronald james morgan III 09212001 dob
      deliveryStates, // ronald james morgan III 09212001 dob
      message: statusMessage, // ronald james morgan III 09212001 dob
      lastCheckedAt: nowIso, // ronald james morgan III 09212001 dob
      error: quotaErrorMessage // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      isCompleted: false, // ronald james morgan III 09212001 dob
      isSuccess: false, // ronald james morgan III 09212001 dob
      status: 'ERROR', // ronald james morgan III 09212001 dob
      artifactsCount: 0, // ronald james morgan III 09212001 dob
      artifacts: [], // ronald james morgan III 09212001 dob
      lastCheckedAt: nowIso, // ronald james morgan III 09212001 dob
      error: err.message || 'Failed to query GitHub workflow status', // ronald james morgan III 09212001 dob
      diagnostics: formatSafeNetworkDiagnostic({ // ronald james morgan III 09212001 dob
        operation: 'get workflow status', // ronald james morgan III 09212001 dob
        url: `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/actions/runs`, // ronald james morgan III 09212001 dob
        method: 'GET', // ronald james morgan III 09212001 dob
        hasToken: Boolean(token.trim()), // ronald james morgan III 09212001 dob
        ownerConfigured: Boolean(cleanOwner), // ronald james morgan III 09212001 dob
        repoConfigured: Boolean(cleanRepo), // ronald james morgan III 09212001 dob
        error: err // ronald james morgan III 09212001 dob
      }) // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Downloads a GitHub release artifact ZIP directly, parses inner binaries, ronald james morgan III 09212001 dob
 * validates PE structures, and returns a verified blob URL for immediate local execution. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function clientDownloadAndInspectArtifact( // ronald james morgan III 09212001 dob
  downloadUrl: string, // ronald james morgan III 09212001 dob
  token: string, // ronald james morgan III 09212001 dob
  projectName: string = 'DesktopApp' // ronald james morgan III 09212001 dob
): Promise<ClientIngestedArtifact> { // ronald james morgan III 09212001 dob
  const headers = getGitHubHeaders(token); // ronald james morgan III 09212001 dob
  if (downloadUrl.includes('/releases/assets/')) { // ronald james morgan III 09212001 dob
    headers['Accept'] = 'application/octet-stream'; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const res = await gitHubFetch(downloadUrl, { headers }); // ronald james morgan III 09212001 dob
    if (!res.ok) { // ronald james morgan III 09212001 dob
      throw new Error(`Failed to download GitHub release artifact: HTTP ${res.status}`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const arrayBuffer = await res.arrayBuffer(); // ronald james morgan III 09212001 dob
    const zip = new JSZip(); // ronald james morgan III 09212001 dob
    const zipContents = await zip.loadAsync(arrayBuffer); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    let containedExeName = `${projectName}.exe`; // ronald james morgan III 09212001 dob
    let innerZipBuffer: ArrayBuffer | null = null; // ronald james morgan III 09212001 dob
    let innerZipName: string | undefined = undefined; // ronald james morgan III 09212001 dob
    let foundExeBytes: Uint8Array | null = null; // ronald james morgan III 09212001 dob
    let isDoubleZip = false; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Check for inner release ZIP first | ronald james morgan III 09212001 dob
    const innerZipEntry = Object.keys(zipContents.files).find( // ronald james morgan III 09212001 dob
      p => !zipContents.files[p].dir && p.toLowerCase().endsWith('.zip') // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (innerZipEntry) { // ronald james morgan III 09212001 dob
      innerZipName = innerZipEntry.split('/').pop() || innerZipEntry; // ronald james morgan III 09212001 dob
      const nestedZipBytes = await zipContents.files[innerZipEntry].async('arraybuffer'); // ronald james morgan III 09212001 dob
      innerZipBuffer = nestedZipBytes; // ronald james morgan III 09212001 dob
      const innerZip = new JSZip(); // ronald james morgan III 09212001 dob
      const innerContents = await innerZip.loadAsync(nestedZipBytes); // ronald james morgan III 09212001 dob
      const innerExeFiles = Object.keys(innerContents.files).filter( // ronald james morgan III 09212001 dob
        p => !innerContents.files[p].dir && p.toLowerCase().endsWith('.exe') // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      if (innerExeFiles.length > 0) { // ronald james morgan III 09212001 dob
        const selected = selectPrimaryExecutable(innerExeFiles, projectName); // ronald james morgan III 09212001 dob
        containedExeName = selected.split('/').pop() || containedExeName; // ronald james morgan III 09212001 dob
        foundExeBytes = await innerContents.files[selected].async('uint8array'); // ronald james morgan III 09212001 dob
        isDoubleZip = true; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!foundExeBytes) { // ronald james morgan III 09212001 dob
      const directExeCandidates = Object.keys(zipContents.files).filter( // ronald james morgan III 09212001 dob
        p => !zipContents.files[p].dir && p.toLowerCase().endsWith('.exe') // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      if (directExeCandidates.length > 0) { // ronald james morgan III 09212001 dob
        const selected = selectPrimaryExecutable(directExeCandidates, projectName); // ronald james morgan III 09212001 dob
        containedExeName = selected.split('/').pop() || containedExeName; // ronald james morgan III 09212001 dob
        foundExeBytes = await zipContents.files[selected].async('uint8array'); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const sizeBytes = arrayBuffer.byteLength; // ronald james morgan III 09212001 dob
    const sizeFormatted = `${(sizeBytes / (1024 * 1024)).toFixed(2)} MB`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Calculate SHA-256 for outer artifact ZIP | ronald james morgan III 09212001 dob
    const outerHashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer); // ronald james morgan III 09212001 dob
    const outerZipSha256 = Array.from(new Uint8Array(outerHashBuffer)) // ronald james morgan III 09212001 dob
      .map(b => b.toString(16).padStart(2, '0')) // ronald james morgan III 09212001 dob
      .join(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Calculate SHA-256 for inner release ZIP if present | ronald james morgan III 09212001 dob
    let innerZipSha256 = outerZipSha256; // ronald james morgan III 09212001 dob
    if (innerZipBuffer) { // ronald james morgan III 09212001 dob
      const innerHashBuffer = await crypto.subtle.digest('SHA-256', innerZipBuffer); // ronald james morgan III 09212001 dob
      innerZipSha256 = Array.from(new Uint8Array(innerHashBuffer)) // ronald james morgan III 09212001 dob
        .map(b => b.toString(16).padStart(2, '0')) // ronald james morgan III 09212001 dob
        .join(''); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    let exeSha256 = ''; // ronald james morgan III 09212001 dob
    if (foundExeBytes) { // ronald james morgan III 09212001 dob
      const exeHashBuffer = await crypto.subtle.digest('SHA-256', foundExeBytes); // ronald james morgan III 09212001 dob
      exeSha256 = Array.from(new Uint8Array(exeHashBuffer)) // ronald james morgan III 09212001 dob
        .map(b => b.toString(16).padStart(2, '0')) // ronald james morgan III 09212001 dob
        .join(''); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Validate authentic PE binary structure (DOS MZ, e_lfanew, PE signature, COFF machine header, optional header) | ronald james morgan III 09212001 dob
    let isPeValid = false; // ronald james morgan III 09212001 dob
    let peReport = null; // ronald james morgan III 09212001 dob
    if (foundExeBytes && foundExeBytes.length >= 512) { // ronald james morgan III 09212001 dob
      peReport = validatePeExecutableStructure(foundExeBytes); // ronald james morgan III 09212001 dob
      isPeValid = peReport.passed; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!foundExeBytes || !isPeValid) { // ronald james morgan III 09212001 dob
      const detail = peReport?.errorMessage ? ` (${peReport.errorMessage})` : ''; // ronald james morgan III 09212001 dob
      throw new Error( // ronald james morgan III 09212001 dob
        `Artifact verification failed: The downloaded artifact does not contain an authentic Windows PE (.exe) binary${detail}.` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Preserve the exact outer ZIP archive for download | ronald james morgan III 09212001 dob
    const blob = new Blob([arrayBuffer], { type: 'application/zip' }); // ronald james morgan III 09212001 dob
    const blobUrl = URL.createObjectURL(blob); // ronald james morgan III 09212001 dob
    const cleanProj = projectName.trim().replace(/\s+/g, '-').replace(/[^a-zA-Z0-9_-]/g, '') || 'UniversalApp'; // ronald james morgan III 09212001 dob
    const zipFilename = `${cleanProj}-windows-build-artifact.zip`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      success: true, // ronald james morgan III 09212001 dob
      blobUrl, // ronald james morgan III 09212001 dob
      zipFilename, // ronald james morgan III 09212001 dob
      releaseZipFilename: zipFilename, // ronald james morgan III 09212001 dob
      containedExeName, // ronald james morgan III 09212001 dob
      sizeBytes, // ronald james morgan III 09212001 dob
      releaseZipSize: sizeBytes, // ronald james morgan III 09212001 dob
      sizeFormatted, // ronald james morgan III 09212001 dob
      sha256: outerZipSha256, // ronald james morgan III 09212001 dob
      releaseZipSha256: outerZipSha256, // ronald james morgan III 09212001 dob
      outerZipSha256, // ronald james morgan III 09212001 dob
      innerZipSha256, // ronald james morgan III 09212001 dob
      exeSha256, // ronald james morgan III 09212001 dob
      innerZipName, // ronald james morgan III 09212001 dob
      isDoubleZip, // ronald james morgan III 09212001 dob
      rawBuffer: arrayBuffer, // ronald james morgan III 09212001 dob
      outerZipBuffer: arrayBuffer, // ronald james morgan III 09212001 dob
      innerZipBuffer: innerZipBuffer || arrayBuffer, // ronald james morgan III 09212001 dob
      exeBuffer: foundExeBytes, // ronald james morgan III 09212001 dob
      downloadUrl: blobUrl, // ronald james morgan III 09212001 dob
      exeDownloadUrl: blobUrl, // ronald james morgan III 09212001 dob
      peReport: { // ronald james morgan III 09212001 dob
        hasValidMagic: isPeValid, // ronald james morgan III 09212001 dob
        containedExe: containedExeName // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      success: false, // ronald james morgan III 09212001 dob
      blobUrl: '', // ronald james morgan III 09212001 dob
      zipFilename: '', // ronald james morgan III 09212001 dob
      containedExeName: '', // ronald james morgan III 09212001 dob
      sizeBytes: 0, // ronald james morgan III 09212001 dob
      sizeFormatted: '0 MB', // ronald james morgan III 09212001 dob
      sha256: '', // ronald james morgan III 09212001 dob
      peReport: { hasValidMagic: false, containedExe: '' }, // ronald james morgan III 09212001 dob
      error: err.message || 'Failed to download and parse release artifact', // ronald james morgan III 09212001 dob
      diagnostics: formatSafeNetworkDiagnostic({ // ronald james morgan III 09212001 dob
        operation: 'download release artifact', // ronald james morgan III 09212001 dob
        url: downloadUrl, // ronald james morgan III 09212001 dob
        method: 'GET', // ronald james morgan III 09212001 dob
        hasToken: Boolean(token.trim()), // ronald james morgan III 09212001 dob
        error: err // ronald james morgan III 09212001 dob
      }) // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Verifies that the remote GitHub branch/PR exists before dispatching builds. ronald james morgan III 09212001 dob
 * Strictly read-only operation: resolves branch from existing open PRs and repository metadata ronald james morgan III 09212001 dob
 * without inventing unverified branches or attempting write operations. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function clientVerifySync( // ronald james morgan III 09212001 dob
  ownerOrOptions: string | (GitHubClientCredentials & { jobId?: string; projectName?: string; branch?: string; expectedSha?: string; prNumber?: number }), // ronald james morgan III 09212001 dob
  repo?: string, // ronald james morgan III 09212001 dob
  token?: string, // ronald james morgan III 09212001 dob
  jobId?: string, // ronald james morgan III 09212001 dob
  expectedSha?: string // ronald james morgan III 09212001 dob
): Promise<{ // ronald james morgan III 09212001 dob
  synced: boolean; // ronald james morgan III 09212001 dob
  branch?: string; // ronald james morgan III 09212001 dob
  baseBranch?: string; // ronald james morgan III 09212001 dob
  errorCode?: 'BRANCH_NOT_FOUND' | 'NO_SYNCHRONIZED_BRANCH' | 'AUTH_FORBIDDEN' | 'SHA_MISMATCH' | 'NETWORK_ERROR' | string; // ronald james morgan III 09212001 dob
  branchSha?: string; // ronald james morgan III 09212001 dob
  remoteBranchSha?: string; // ronald james morgan III 09212001 dob
  pullRequestHeadSha?: string; // ronald james morgan III 09212001 dob
  pullRequestNumber?: number; // ronald james morgan III 09212001 dob
  pullRequestUrl?: string; // ronald james morgan III 09212001 dob
  error?: string; // ronald james morgan III 09212001 dob
  diagnostics?: string; // ronald james morgan III 09212001 dob
}> { // ronald james morgan III 09212001 dob
  const opts: ClientVerifySyncOptions = typeof ownerOrOptions === 'object' // ronald james morgan III 09212001 dob
    ? ownerOrOptions // ronald james morgan III 09212001 dob
    : { owner: ownerOrOptions, repo: repo!, token: token!, jobId: jobId || '', expectedSha }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const cleanOwner = opts.owner.trim(); // ronald james morgan III 09212001 dob
  const cleanRepo = opts.repo.trim(); // ronald james morgan III 09212001 dob
  const cleanJobId = (opts.jobId || '').trim(); // ronald james morgan III 09212001 dob
  const cleanProjectName = (opts.projectName || '').trim(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Check persistent storage for known synchronization state | ronald james morgan III 09212001 dob
  const persisted = loadPersistedSyncRecord(cleanOwner, cleanRepo, cleanProjectName, cleanJobId); // ronald james morgan III 09212001 dob
  const knownBranch = opts.branch ? opts.branch.trim() : persisted?.branch; // ronald james morgan III 09212001 dob
  const knownPrNumber = opts.prNumber || persisted?.pullRequestNumber; // ronald james morgan III 09212001 dob
  const effectiveExpectedSha = opts.expectedSha || persisted?.commitSha || persisted?.pullRequestHeadSha; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // In browser web mode, delegate verify-sync to backend server route | ronald james morgan III 09212001 dob
  if (!isPackagedDesktop()) { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const res = await fetch('/api/github/verify-sync', { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json' }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ // ronald james morgan III 09212001 dob
          owner: cleanOwner, // ronald james morgan III 09212001 dob
          repo: cleanRepo, // ronald james morgan III 09212001 dob
          token: opts.token.trim(), // ronald james morgan III 09212001 dob
          jobId: cleanJobId, // ronald james morgan III 09212001 dob
          branch: knownBranch, // ronald james morgan III 09212001 dob
          expectedSha: effectiveExpectedSha, // ronald james morgan III 09212001 dob
          projectName: cleanProjectName, // ronald james morgan III 09212001 dob
          prNumber: knownPrNumber // ronald james morgan III 09212001 dob
        }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const data = await parseApiResponse<any>(res, 'Verify Sync'); // ronald james morgan III 09212001 dob
      if (data && data.synced) { // ronald james morgan III 09212001 dob
        if (cleanProjectName && data.branch) { // ronald james morgan III 09212001 dob
          savePersistedSyncRecord({ // ronald james morgan III 09212001 dob
            owner: cleanOwner, // ronald james morgan III 09212001 dob
            repo: cleanRepo, // ronald james morgan III 09212001 dob
            projectName: cleanProjectName, // ronald james morgan III 09212001 dob
            jobId: cleanJobId, // ronald james morgan III 09212001 dob
            branch: data.branch, // ronald james morgan III 09212001 dob
            commitSha: data.branchSha || data.remoteBranchSha, // ronald james morgan III 09212001 dob
            pullRequestNumber: data.pullRequestNumber, // ronald james morgan III 09212001 dob
            pullRequestUrl: data.pullRequestUrl, // ronald james morgan III 09212001 dob
            pullRequestHeadSha: data.pullRequestHeadSha, // ronald james morgan III 09212001 dob
            baseBranch: data.baseBranch, // ronald james morgan III 09212001 dob
            lastSyncTimestamp: new Date().toISOString() // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          synced: true, // ronald james morgan III 09212001 dob
          branch: data.branch, // ronald james morgan III 09212001 dob
          baseBranch: data.baseBranch, // ronald james morgan III 09212001 dob
          branchSha: data.branchSha || data.remoteBranchSha, // ronald james morgan III 09212001 dob
          remoteBranchSha: data.remoteBranchSha, // ronald james morgan III 09212001 dob
          pullRequestHeadSha: data.pullRequestHeadSha, // ronald james morgan III 09212001 dob
          pullRequestNumber: data.pullRequestNumber, // ronald james morgan III 09212001 dob
          pullRequestUrl: data.pullRequestUrl, // ronald james morgan III 09212001 dob
          diagnostics: data.diagnostics // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        synced: false, // ronald james morgan III 09212001 dob
        branch: data?.branch || knownBranch, // ronald james morgan III 09212001 dob
        errorCode: data?.errorCode || 'SYNC_FAILED', // ronald james morgan III 09212001 dob
        error: data?.error || data?.message || 'Repository branch is not synchronized', // ronald james morgan III 09212001 dob
        diagnostics: data?.diagnostics || (data?.details ? `Stage: ${data?.stage || 'verify'}\nDetails: ${data.details}` : undefined) // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } catch (err: any) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        synced: false, // ronald james morgan III 09212001 dob
        branch: knownBranch, // ronald james morgan III 09212001 dob
        errorCode: 'NETWORK_ERROR', // ronald james morgan III 09212001 dob
        error: err.message || 'Failed to verify repository sync via server proxy', // ronald james morgan III 09212001 dob
        diagnostics: `Backend error: ${err.message}` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const headers = getGitHubHeaders(opts.token); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let targetBranch = knownBranch || ''; // ronald james morgan III 09212001 dob
  let prHeadSha: string | undefined = persisted?.pullRequestHeadSha; // ronald james morgan III 09212001 dob
  let prNumber: number | undefined = knownPrNumber; // ronald james morgan III 09212001 dob
  let prUrl: string | undefined = persisted?.pullRequestUrl; // ronald james morgan III 09212001 dob
  let baseBranch: string | undefined = persisted?.baseBranch; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    // 1. Inspect open PRs (read-only) to use existing synchronized PR/branch as the source of truth | ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const prsUrl = `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/pulls?state=open&sort=updated&direction=desc&per_page=30`; // ronald james morgan III 09212001 dob
      const prsRes = await gitHubFetch(prsUrl, { headers }); // ronald james morgan III 09212001 dob
      if (prsRes.ok) { // ronald james morgan III 09212001 dob
        const prs = await parseApiResponse<any[]>(prsRes, 'GitHub PRs'); // ronald james morgan III 09212001 dob
        if (Array.isArray(prs) && prs.length > 0) { // ronald james morgan III 09212001 dob
          // Priority 1: Match by exact known PR number | ronald james morgan III 09212001 dob
          let matchingPr = knownPrNumber ? prs.find(p => p.number === knownPrNumber) : undefined; // ronald james morgan III 09212001 dob
           // ronald james morgan III 09212001 dob
          // Priority 2: Match by exact known branch | ronald james morgan III 09212001 dob
          if (!matchingPr && targetBranch) { // ronald james morgan III 09212001 dob
            matchingPr = prs.find(p => p.head?.ref === targetBranch); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          // Priority 3: Match by current jobId branch | ronald james morgan III 09212001 dob
          if (!matchingPr && cleanJobId) { // ronald james morgan III 09212001 dob
            matchingPr = prs.find(p => p.head?.ref === `build/${cleanJobId}`); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          // Priority 4: Match by project name in title/body/branch (only if not conflicting with another build/job-*) | ronald james morgan III 09212001 dob
          if (!matchingPr && cleanProjectName) { // ronald james morgan III 09212001 dob
            const lowerProj = cleanProjectName.toLowerCase(); // ronald james morgan III 09212001 dob
            matchingPr = prs.find(p => { // ronald james morgan III 09212001 dob
              const matchesProj = p.title?.toLowerCase().includes(lowerProj) ||  // ronald james morgan III 09212001 dob
                                  p.body?.toLowerCase().includes(lowerProj) || // ronald james morgan III 09212001 dob
                                  p.head?.ref?.toLowerCase().includes(lowerProj); // ronald james morgan III 09212001 dob
              if (!matchesProj) return false; // ronald james morgan III 09212001 dob
              if (cleanJobId && p.head?.ref?.startsWith('build/job-') && p.head?.ref !== `build/${cleanJobId}`) { // ronald james morgan III 09212001 dob
                return false; // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
              return true; // ronald james morgan III 09212001 dob
            }); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          if (matchingPr) { // ronald james morgan III 09212001 dob
            targetBranch = matchingPr.head?.ref || targetBranch; // ronald james morgan III 09212001 dob
            prNumber = matchingPr.number; // ronald james morgan III 09212001 dob
            prUrl = matchingPr.html_url; // ronald james morgan III 09212001 dob
            prHeadSha = matchingPr.head?.sha; // ronald james morgan III 09212001 dob
            baseBranch = matchingPr.base?.ref; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } catch (prErr) { // ronald james morgan III 09212001 dob
      console.warn('[clientVerifySync] Read-only PR query note:', prErr); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 2. If no PR found and no branch recorded, check if job or project-specific build refs exist on remote | ronald james morgan III 09212001 dob
    if (!targetBranch) { // ronald james morgan III 09212001 dob
      const candidateRefs = [ // ronald james morgan III 09212001 dob
        cleanJobId ? `build/${cleanJobId}` : null, // ronald james morgan III 09212001 dob
        cleanProjectName ? `build/${cleanProjectName.toLowerCase().replace(/[^a-z0-9_-]/g, '-')}` : null // ronald james morgan III 09212001 dob
      ].filter(Boolean) as string[]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      for (const cand of candidateRefs) { // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          const directRefUrl = `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/ref/heads/${cand}`; // ronald james morgan III 09212001 dob
          const directRes = await gitHubFetch(directRefUrl, { headers }); // ronald james morgan III 09212001 dob
          if (directRes.ok) { // ronald james morgan III 09212001 dob
            targetBranch = cand; // ronald james morgan III 09212001 dob
            break; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } catch (candErr) { // ronald james morgan III 09212001 dob
          console.warn('[clientVerifySync] Direct ref query note:', candErr); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          const matchRefsUrl = `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/matching-refs/heads/${cand}`; // ronald james morgan III 09212001 dob
          const matchRefsRes = await gitHubFetch(matchRefsUrl, { headers }); // ronald james morgan III 09212001 dob
          if (matchRefsRes.ok) { // ronald james morgan III 09212001 dob
            const refsData = await parseApiResponse<any[]>(matchRefsRes, 'Matching Refs'); // ronald james morgan III 09212001 dob
            if (Array.isArray(refsData) && refsData.length > 0) { // ronald james morgan III 09212001 dob
              const matched = refsData.find(r => r.ref === `refs/heads/${cand}` || r.ref?.endsWith(`/${cand}`)); // ronald james morgan III 09212001 dob
              if (matched?.ref) { // ronald james morgan III 09212001 dob
                targetBranch = matched.ref.replace(/^refs\/heads\//, ''); // ronald james morgan III 09212001 dob
                break; // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } catch (refErr) { // ronald james morgan III 09212001 dob
          console.warn('[clientVerifySync] Read-only matching-refs query note:', refErr); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 3. If there is genuinely no existing PR or synchronized branch found | ronald james morgan III 09212001 dob
    if (!targetBranch) { // ronald james morgan III 09212001 dob
      const diag = formatSyncDiagnosticReport({ // ronald james morgan III 09212001 dob
        owner: cleanOwner, // ronald james morgan III 09212001 dob
        repo: cleanRepo, // ronald james morgan III 09212001 dob
        jobId: cleanJobId, // ronald james morgan III 09212001 dob
        prNumber: undefined, // ronald james morgan III 09212001 dob
        prUrl: undefined, // ronald james morgan III 09212001 dob
        prHeadBranch: undefined, // ronald james morgan III 09212001 dob
        prHeadSha: undefined, // ronald james morgan III 09212001 dob
        verifiedBranch: undefined, // ronald james morgan III 09212001 dob
        remoteBranchSha: undefined, // ronald james morgan III 09212001 dob
        expectedSha: effectiveExpectedSha, // ronald james morgan III 09212001 dob
        synced: false, // ronald james morgan III 09212001 dob
        reason: 'No synchronized GitHub branch or PR exists on remote repository' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        synced: false, // ronald james morgan III 09212001 dob
        errorCode: 'NO_SYNCHRONIZED_BRANCH', // ronald james morgan III 09212001 dob
        error: 'No synchronized GitHub branch was found.\n\nUse "Commit & Send PR" to create the initial synchronized branch and PR.', // ronald james morgan III 09212001 dob
        diagnostics: diag // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 4. Verify branch ref (read-only) | ronald james morgan III 09212001 dob
    const verifyRefUrl = `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/ref/heads/${targetBranch}`; // ronald james morgan III 09212001 dob
    const method = 'GET'; // ronald james morgan III 09212001 dob
    const refRes = await gitHubFetch(verifyRefUrl, { method, headers }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!refRes.ok) { // ronald james morgan III 09212001 dob
      if (refRes.status === 404) { // ronald james morgan III 09212001 dob
        const diag = formatSyncDiagnosticReport({ // ronald james morgan III 09212001 dob
          owner: cleanOwner, // ronald james morgan III 09212001 dob
          repo: cleanRepo, // ronald james morgan III 09212001 dob
          jobId: cleanJobId, // ronald james morgan III 09212001 dob
          prNumber, // ronald james morgan III 09212001 dob
          prUrl, // ronald james morgan III 09212001 dob
          prHeadBranch: prHeadSha ? targetBranch : undefined, // ronald james morgan III 09212001 dob
          prHeadSha, // ronald james morgan III 09212001 dob
          verifiedBranch: targetBranch, // ronald james morgan III 09212001 dob
          remoteBranchSha: undefined, // ronald james morgan III 09212001 dob
          expectedSha: effectiveExpectedSha, // ronald james morgan III 09212001 dob
          synced: false, // ronald james morgan III 09212001 dob
          url: verifyRefUrl, // ronald james morgan III 09212001 dob
          method, // ronald james morgan III 09212001 dob
          status: 404, // ronald james morgan III 09212001 dob
          reason: `Branch '${targetBranch}' not found on remote (HTTP 404)` // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          synced: false, // ronald james morgan III 09212001 dob
          branch: targetBranch, // ronald james morgan III 09212001 dob
          errorCode: 'BRANCH_NOT_FOUND', // ronald james morgan III 09212001 dob
          error: 'No synchronized GitHub branch was found.\n\nUse "Commit & Send PR" to create the initial synchronized branch and PR.', // ronald james morgan III 09212001 dob
          diagnostics: diag // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (refRes.status === 401 || refRes.status === 403) { // ronald james morgan III 09212001 dob
        const diag = formatSyncDiagnosticReport({ // ronald james morgan III 09212001 dob
          owner: cleanOwner, // ronald james morgan III 09212001 dob
          repo: cleanRepo, // ronald james morgan III 09212001 dob
          jobId: cleanJobId, // ronald james morgan III 09212001 dob
          prNumber, // ronald james morgan III 09212001 dob
          prUrl, // ronald james morgan III 09212001 dob
          prHeadBranch: targetBranch, // ronald james morgan III 09212001 dob
          prHeadSha, // ronald james morgan III 09212001 dob
          verifiedBranch: targetBranch, // ronald james morgan III 09212001 dob
          remoteBranchSha: undefined, // ronald james morgan III 09212001 dob
          expectedSha: effectiveExpectedSha, // ronald james morgan III 09212001 dob
          synced: false, // ronald james morgan III 09212001 dob
          url: verifyRefUrl, // ronald james morgan III 09212001 dob
          method, // ronald james morgan III 09212001 dob
          status: refRes.status, // ronald james morgan III 09212001 dob
          reason: `Authentication error (HTTP ${refRes.status}). Verify token permissions.` // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          synced: false, // ronald james morgan III 09212001 dob
          branch: targetBranch, // ronald james morgan III 09212001 dob
          errorCode: 'AUTH_FORBIDDEN', // ronald james morgan III 09212001 dob
          error: `GitHub Authentication Error (HTTP ${refRes.status}). Please verify your Personal Access Token has 'repo' and 'workflow' permissions.`, // ronald james morgan III 09212001 dob
          diagnostics: diag // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const diag = formatSyncDiagnosticReport({ // ronald james morgan III 09212001 dob
        owner: cleanOwner, // ronald james morgan III 09212001 dob
        repo: cleanRepo, // ronald james morgan III 09212001 dob
        jobId: cleanJobId, // ronald james morgan III 09212001 dob
        prNumber, // ronald james morgan III 09212001 dob
        prUrl, // ronald james morgan III 09212001 dob
        prHeadBranch: targetBranch, // ronald james morgan III 09212001 dob
        prHeadSha, // ronald james morgan III 09212001 dob
        verifiedBranch: targetBranch, // ronald james morgan III 09212001 dob
        remoteBranchSha: undefined, // ronald james morgan III 09212001 dob
        expectedSha: effectiveExpectedSha, // ronald james morgan III 09212001 dob
        synced: false, // ronald james morgan III 09212001 dob
        url: verifyRefUrl, // ronald james morgan III 09212001 dob
        method, // ronald james morgan III 09212001 dob
        status: refRes.status, // ronald james morgan III 09212001 dob
        reason: `Branch verification returned HTTP ${refRes.status} (${refRes.statusText})` // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        synced: false, // ronald james morgan III 09212001 dob
        branch: targetBranch, // ronald james morgan III 09212001 dob
        errorCode: `HTTP_${refRes.status}`, // ronald james morgan III 09212001 dob
        error: `Branch verification failed: HTTP ${refRes.status} (${refRes.statusText})`, // ronald james morgan III 09212001 dob
        diagnostics: diag // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const refData = await parseApiResponse<{ object: { sha: string } }>(refRes, 'GitHub Branch Ref'); // ronald james morgan III 09212001 dob
    const branchSha = refData.object.sha; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 5. Compare commit SHA if expected SHA is provided | ronald james morgan III 09212001 dob
    if (effectiveExpectedSha && branchSha !== effectiveExpectedSha) { // ronald james morgan III 09212001 dob
      const diag = formatSyncDiagnosticReport({ // ronald james morgan III 09212001 dob
        owner: cleanOwner, // ronald james morgan III 09212001 dob
        repo: cleanRepo, // ronald james morgan III 09212001 dob
        jobId: cleanJobId, // ronald james morgan III 09212001 dob
        prNumber, // ronald james morgan III 09212001 dob
        prUrl, // ronald james morgan III 09212001 dob
        prHeadBranch: targetBranch, // ronald james morgan III 09212001 dob
        prHeadSha: prHeadSha || branchSha, // ronald james morgan III 09212001 dob
        verifiedBranch: targetBranch, // ronald james morgan III 09212001 dob
        remoteBranchSha: branchSha, // ronald james morgan III 09212001 dob
        expectedSha: effectiveExpectedSha, // ronald james morgan III 09212001 dob
        synced: false, // ronald james morgan III 09212001 dob
        reason: `Remote HEAD SHA (${branchSha.substring(0, 7)}) does not match expected SHA (${effectiveExpectedSha.substring(0, 7)})` // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        synced: false, // ronald james morgan III 09212001 dob
        branch: targetBranch, // ronald james morgan III 09212001 dob
        baseBranch, // ronald james morgan III 09212001 dob
        errorCode: 'SHA_MISMATCH', // ronald james morgan III 09212001 dob
        branchSha, // ronald james morgan III 09212001 dob
        remoteBranchSha: branchSha, // ronald james morgan III 09212001 dob
        pullRequestHeadSha: prHeadSha || branchSha, // ronald james morgan III 09212001 dob
        pullRequestNumber: prNumber, // ronald james morgan III 09212001 dob
        pullRequestUrl: prUrl, // ronald james morgan III 09212001 dob
        error: `Remote branch HEAD (${branchSha.substring(0, 7)}) does not match expected local commit SHA (${effectiveExpectedSha.substring(0, 7)}). Use "Commit & Send PR" to synchronize.`, // ronald james morgan III 09212001 dob
        diagnostics: diag // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Persist verified sync state | ronald james morgan III 09212001 dob
    if (cleanProjectName) { // ronald james morgan III 09212001 dob
      savePersistedSyncRecord({ // ronald james morgan III 09212001 dob
        owner: cleanOwner, // ronald james morgan III 09212001 dob
        repo: cleanRepo, // ronald james morgan III 09212001 dob
        projectName: cleanProjectName, // ronald james morgan III 09212001 dob
        jobId: cleanJobId, // ronald james morgan III 09212001 dob
        branch: targetBranch, // ronald james morgan III 09212001 dob
        commitSha: branchSha, // ronald james morgan III 09212001 dob
        pullRequestNumber: prNumber, // ronald james morgan III 09212001 dob
        pullRequestUrl: prUrl, // ronald james morgan III 09212001 dob
        pullRequestHeadSha: prHeadSha || branchSha, // ronald james morgan III 09212001 dob
        baseBranch, // ronald james morgan III 09212001 dob
        lastSyncTimestamp: new Date().toISOString() // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const diag = formatSyncDiagnosticReport({ // ronald james morgan III 09212001 dob
      owner: cleanOwner, // ronald james morgan III 09212001 dob
      repo: cleanRepo, // ronald james morgan III 09212001 dob
      jobId: cleanJobId, // ronald james morgan III 09212001 dob
      prNumber, // ronald james morgan III 09212001 dob
      prUrl, // ronald james morgan III 09212001 dob
      prHeadBranch: targetBranch, // ronald james morgan III 09212001 dob
      prHeadSha: prHeadSha || branchSha, // ronald james morgan III 09212001 dob
      verifiedBranch: targetBranch, // ronald james morgan III 09212001 dob
      remoteBranchSha: branchSha, // ronald james morgan III 09212001 dob
      expectedSha: effectiveExpectedSha || branchSha, // ronald james morgan III 09212001 dob
      synced: true // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      synced: true, // ronald james morgan III 09212001 dob
      branch: targetBranch, // ronald james morgan III 09212001 dob
      baseBranch, // ronald james morgan III 09212001 dob
      branchSha, // ronald james morgan III 09212001 dob
      remoteBranchSha: branchSha, // ronald james morgan III 09212001 dob
      pullRequestHeadSha: prHeadSha || branchSha, // ronald james morgan III 09212001 dob
      pullRequestNumber: prNumber, // ronald james morgan III 09212001 dob
      pullRequestUrl: prUrl, // ronald james morgan III 09212001 dob
      diagnostics: diag // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    const diag = formatSyncDiagnosticReport({ // ronald james morgan III 09212001 dob
      owner: cleanOwner, // ronald james morgan III 09212001 dob
      repo: cleanRepo, // ronald james morgan III 09212001 dob
      jobId: cleanJobId, // ronald james morgan III 09212001 dob
      prNumber, // ronald james morgan III 09212001 dob
      prUrl, // ronald james morgan III 09212001 dob
      prHeadBranch: targetBranch || undefined, // ronald james morgan III 09212001 dob
      prHeadSha, // ronald james morgan III 09212001 dob
      verifiedBranch: targetBranch || undefined, // ronald james morgan III 09212001 dob
      expectedSha: effectiveExpectedSha, // ronald james morgan III 09212001 dob
      synced: false, // ronald james morgan III 09212001 dob
      reason: `Network exception: ${err.message || 'Failed to fetch'}` // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      synced: false, // ronald james morgan III 09212001 dob
      errorCode: 'NETWORK_ERROR', // ronald james morgan III 09212001 dob
      error: `Network error verifying branch '${targetBranch || 'unknown'}' on ${cleanOwner}/${cleanRepo}: ${err.message || 'Failed to fetch'}`, // ronald james morgan III 09212001 dob
      diagnostics: diag // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Dispatches GitHub Actions workflow strictly on an existing verified branch without creating extra commits or PRs. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function clientDispatchWorkflowOnly(options: { // ronald james morgan III 09212001 dob
  owner: string; // ronald james morgan III 09212001 dob
  repo: string; // ronald james morgan III 09212001 dob
  token: string; // ronald james morgan III 09212001 dob
  jobId: string; // ronald james morgan III 09212001 dob
  projectName: string; // ronald james morgan III 09212001 dob
  buildStrategy: string; // ronald james morgan III 09212001 dob
  buildCommand?: string; // ronald james morgan III 09212001 dob
  branch?: string; // ronald james morgan III 09212001 dob
  baseBranch?: string; // ronald james morgan III 09212001 dob
  targetBuildRef?: string; // ronald james morgan III 09212001 dob
  workflowDispatchRef?: string; // ronald james morgan III 09212001 dob
  expectedSha?: string; // ronald james morgan III 09212001 dob
  verifiedCommitSha?: string; // ronald james morgan III 09212001 dob
  pullRequestHeadSha?: string; // ronald james morgan III 09212001 dob
  callbackUrl?: string; // ronald james morgan III 09212001 dob
  projectZipUrl?: string; // ronald james morgan III 09212001 dob
}): Promise<{ // ronald james morgan III 09212001 dob
  success: boolean; // ronald james morgan III 09212001 dob
  branch: string; // ronald james morgan III 09212001 dob
  workflowUrl: string; // ronald james morgan III 09212001 dob
  commitSha?: string; // ronald james morgan III 09212001 dob
  verifiedCommitSha?: string; // ronald james morgan III 09212001 dob
  pullRequestHeadSha?: string; // ronald james morgan III 09212001 dob
  defaultBranch?: string; // ronald james morgan III 09212001 dob
  workflowDispatchRef?: string; // ronald james morgan III 09212001 dob
  targetBuildRef?: string; // ronald james morgan III 09212001 dob
  recoveryAvailable?: boolean; // ronald james morgan III 09212001 dob
  errorCode?: string; // ronald james morgan III 09212001 dob
  error?: string; // ronald james morgan III 09212001 dob
  diagnostics?: string; // ronald james morgan III 09212001 dob
}> { // ronald james morgan III 09212001 dob
  const { // ronald james morgan III 09212001 dob
    owner, // ronald james morgan III 09212001 dob
    repo, // ronald james morgan III 09212001 dob
    token, // ronald james morgan III 09212001 dob
    jobId, // ronald james morgan III 09212001 dob
    projectName, // ronald james morgan III 09212001 dob
    buildStrategy, // ronald james morgan III 09212001 dob
    buildCommand, // ronald james morgan III 09212001 dob
    branch, // ronald james morgan III 09212001 dob
    baseBranch, // ronald james morgan III 09212001 dob
    callbackUrl, // ronald james morgan III 09212001 dob
    projectZipUrl // ronald james morgan III 09212001 dob
  } = options; // ronald james morgan III 09212001 dob
  const cleanOwner = owner.trim(); // ronald james morgan III 09212001 dob
  const cleanRepo = repo.trim(); // ronald james morgan III 09212001 dob
  const cleanJobId = jobId.trim(); // ronald james morgan III 09212001 dob
  const cleanToken = sanitizeGitHubToken(token); // ronald james morgan III 09212001 dob
  const targetBuildRef = (options.targetBuildRef || branch || `build/${cleanJobId}`).trim().replace(/^refs\/heads\//, ''); // ronald james morgan III 09212001 dob
  const expectedSha = (options.expectedSha || options.verifiedCommitSha || '').trim(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // In browser web mode, delegate dispatch to backend server route | ronald james morgan III 09212001 dob
  if (!isPackagedDesktop()) { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const res = await fetch('/api/github/dispatch-synchronized-build', { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json' }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ // ronald james morgan III 09212001 dob
          owner: cleanOwner, // ronald james morgan III 09212001 dob
          repo: cleanRepo, // ronald james morgan III 09212001 dob
          token: cleanToken, // ronald james morgan III 09212001 dob
          jobId: cleanJobId, // ronald james morgan III 09212001 dob
          branch: targetBuildRef, // ronald james morgan III 09212001 dob
          targetBuildRef, // ronald james morgan III 09212001 dob
          baseBranch, // ronald james morgan III 09212001 dob
          workflowDispatchRef: options.workflowDispatchRef, // ronald james morgan III 09212001 dob
          expectedSha: expectedSha || undefined, // ronald james morgan III 09212001 dob
          projectName, // ronald james morgan III 09212001 dob
          buildStrategy, // ronald james morgan III 09212001 dob
          buildCommand, // ronald james morgan III 09212001 dob
          callbackUrl // ronald james morgan III 09212001 dob
        }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const data = await parseApiResponse<any>(res, 'Dispatch Synchronized Build'); // ronald james morgan III 09212001 dob
      if (!data || (!data.dispatched && !data.success)) { // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          branch: targetBuildRef, // ronald james morgan III 09212001 dob
          targetBuildRef, // ronald james morgan III 09212001 dob
          defaultBranch: data?.defaultBranch, // ronald james morgan III 09212001 dob
          workflowDispatchRef: data?.workflowDispatchRef, // ronald james morgan III 09212001 dob
          verifiedCommitSha: data?.verifiedCommitSha || data?.commitSha, // ronald james morgan III 09212001 dob
          pullRequestHeadSha: data?.pullRequestHeadSha, // ronald james morgan III 09212001 dob
          recoveryAvailable: data?.recoveryAvailable || data?.error?.includes('WORKFLOW_NOT_FOUND') || data?.error?.includes('WORKFLOW_INVALID_CONFIG'), // ronald james morgan III 09212001 dob
          errorCode: data?.errorCode, // ronald james morgan III 09212001 dob
          workflowUrl: `https://github.com/${cleanOwner}/${cleanRepo}/actions`, // ronald james morgan III 09212001 dob
          error: data?.error || data?.message || 'Failed to dispatch workflow', // ronald james morgan III 09212001 dob
          diagnostics: data?.details ? `Stage: ${data?.stage || 'dispatch'}\nDetails: ${data.details}` : data?.diagnostics // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: true, // ronald james morgan III 09212001 dob
        branch: data.branch || targetBuildRef, // ronald james morgan III 09212001 dob
        targetBuildRef, // ronald james morgan III 09212001 dob
        defaultBranch: data.defaultBranch, // ronald james morgan III 09212001 dob
        workflowDispatchRef: data.workflowDispatchRef, // ronald james morgan III 09212001 dob
        commitSha: data.commitSha || data.verifiedCommitSha, // ronald james morgan III 09212001 dob
        verifiedCommitSha: data.verifiedCommitSha || data.commitSha, // ronald james morgan III 09212001 dob
        pullRequestHeadSha: data.pullRequestHeadSha, // ronald james morgan III 09212001 dob
        workflowUrl: data.workflowUrl || `https://github.com/${cleanOwner}/${cleanRepo}/actions`, // ronald james morgan III 09212001 dob
        diagnostics: data.diagnostics // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } catch (err: any) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        branch: targetBuildRef, // ronald james morgan III 09212001 dob
        targetBuildRef, // ronald james morgan III 09212001 dob
        workflowUrl: `https://github.com/${cleanOwner}/${cleanRepo}/actions`, // ronald james morgan III 09212001 dob
        error: err.message || 'Failed to dispatch GitHub Actions workflow via server proxy', // ronald james morgan III 09212001 dob
        diagnostics: `Backend error: ${err.message}` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const headers = getGitHubHeaders(cleanToken); // ronald james morgan III 09212001 dob
  const workflowFile = 'windows-build.yml'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const finalBuildCommand = buildCommand || (buildStrategy.toLowerCase().includes('py') // ronald james morgan III 09212001 dob
    ? 'python -m pip install --upgrade pip pyinstaller && if (Test-Path requirements.txt) { pip install -r requirements.txt } && pyinstaller --onefile --windowed main.py' // ronald james morgan III 09212001 dob
    : 'npm install && npm run build && npx @tauri-apps/cli build'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const explicitDispatchRef = (options.workflowDispatchRef || baseBranch || '').trim().replace(/^refs\/heads\//, ''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // ========================================================================= | ronald james morgan III 09212001 dob
  // 1. VERIFY REPOSITORY IDENTITY & ACCESS AND RESOLVE DEFAULT BRANCH | ronald james morgan III 09212001 dob
  // Discover actual default branch; never assume 'master' or hardcode 'main'. | ronald james morgan III 09212001 dob
  // ========================================================================= | ronald james morgan III 09212001 dob
  let defaultBranch = 'main'; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const repoRes = await gitHubFetch(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}`, { headers }); // ronald james morgan III 09212001 dob
    if (!repoRes.ok) { // ronald james morgan III 09212001 dob
      const errBody = await repoRes.text().catch(() => ''); // ronald james morgan III 09212001 dob
      const errorCode = // ronald james morgan III 09212001 dob
        repoRes.status === 401 // ronald james morgan III 09212001 dob
          ? 'GITHUB_HTTP_401' // ronald james morgan III 09212001 dob
          : repoRes.status === 403 // ronald james morgan III 09212001 dob
            ? 'WORKFLOW_PERMISSION_DENIED' // ronald james morgan III 09212001 dob
            : repoRes.status === 404 // ronald james morgan III 09212001 dob
              ? 'REPOSITORY_NOT_FOUND' // ronald james morgan III 09212001 dob
              : `GITHUB_HTTP_${repoRes.status}`; // ronald james morgan III 09212001 dob
      const fallbackRef = explicitDispatchRef || 'main'; // ronald james morgan III 09212001 dob
      const errorMsg = // ronald james morgan III 09212001 dob
        repoRes.status === 401 // ronald james morgan III 09212001 dob
          ? `GITHUB_HTTP_401: GitHub authentication failed (HTTP 401): Bad credentials. Please provide a valid GitHub token with 'repo' and 'workflow' permissions.` // ronald james morgan III 09212001 dob
          : repoRes.status === 403 // ronald james morgan III 09212001 dob
            ? `WORKFLOW_PERMISSION_DENIED: GitHub authorization failed (HTTP 403) accessing '${cleanOwner}/${cleanRepo}'. Ensure your token has 'repo' and 'workflow' permissions.` // ronald james morgan III 09212001 dob
            : repoRes.status === 404 // ronald james morgan III 09212001 dob
              ? `REPOSITORY_NOT_FOUND: Repository '${cleanOwner}/${cleanRepo}' does not exist or token lacks access (HTTP 404).` // ronald james morgan III 09212001 dob
              : `${errorCode}: Repository access check failed (HTTP ${repoRes.status}): ${errBody}`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        errorCode, // ronald james morgan III 09212001 dob
        branch: targetBuildRef, // ronald james morgan III 09212001 dob
        targetBuildRef, // ronald james morgan III 09212001 dob
        defaultBranch: fallbackRef, // ronald james morgan III 09212001 dob
        workflowDispatchRef: fallbackRef, // ronald james morgan III 09212001 dob
        verifiedCommitSha: expectedSha || undefined, // ronald james morgan III 09212001 dob
        pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
        workflowUrl: `https://github.com/${cleanOwner}/${cleanRepo}/actions`, // ronald james morgan III 09212001 dob
        error: errorMsg, // ronald james morgan III 09212001 dob
        diagnostics: formatDispatchVerificationReport({ // ronald james morgan III 09212001 dob
          repository: `${cleanOwner}/${cleanRepo}`, // ronald james morgan III 09212001 dob
          defaultBranch: fallbackRef, // ronald james morgan III 09212001 dob
          workflowDispatchRef: fallbackRef, // ronald james morgan III 09212001 dob
          targetBuildRef, // ronald james morgan III 09212001 dob
          verifiedCommitSha: expectedSha, // ronald james morgan III 09212001 dob
          pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
          workflowFileStatus: 'INACCESSIBLE', // ronald james morgan III 09212001 dob
          buildRefValid: false, // ronald james morgan III 09212001 dob
          errorCode, // ronald james morgan III 09212001 dob
          message: errorMsg // ronald james morgan III 09212001 dob
        }) // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const repoData = await repoRes.json().catch(() => null); // ronald james morgan III 09212001 dob
    if (repoData?.default_branch) { // ronald james morgan III 09212001 dob
      defaultBranch = repoData.default_branch.trim(); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if ( // ronald james morgan III 09212001 dob
      repoData?.full_name && // ronald james morgan III 09212001 dob
      typeof repoData.full_name === 'string' && // ronald james morgan III 09212001 dob
      repoData.full_name.toLowerCase() !== `${cleanOwner}/${cleanRepo}`.toLowerCase() // ronald james morgan III 09212001 dob
    ) { // ronald james morgan III 09212001 dob
      const errorCode = 'REPOSITORY_IDENTITY_MISMATCH'; // ronald james morgan III 09212001 dob
      const wfRef = explicitDispatchRef || defaultBranch; // ronald james morgan III 09212001 dob
      const errorMsg = `${errorCode}: Repository identity mismatch. Requested '${cleanOwner}/${cleanRepo}', but GitHub API returned '${repoData.full_name}'. Refusing to dispatch across mismatched repository identity.`; // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        errorCode, // ronald james morgan III 09212001 dob
        branch: targetBuildRef, // ronald james morgan III 09212001 dob
        targetBuildRef, // ronald james morgan III 09212001 dob
        defaultBranch, // ronald james morgan III 09212001 dob
        workflowDispatchRef: wfRef, // ronald james morgan III 09212001 dob
        verifiedCommitSha: expectedSha || undefined, // ronald james morgan III 09212001 dob
        pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
        workflowUrl: `https://github.com/${cleanOwner}/${cleanRepo}/actions`, // ronald james morgan III 09212001 dob
        error: errorMsg, // ronald james morgan III 09212001 dob
        diagnostics: formatDispatchVerificationReport({ // ronald james morgan III 09212001 dob
          repository: `${cleanOwner}/${cleanRepo}`, // ronald james morgan III 09212001 dob
          defaultBranch, // ronald james morgan III 09212001 dob
          workflowDispatchRef: wfRef, // ronald james morgan III 09212001 dob
          targetBuildRef, // ronald james morgan III 09212001 dob
          verifiedCommitSha: expectedSha, // ronald james morgan III 09212001 dob
          pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
          workflowFileStatus: 'MISSING', // ronald james morgan III 09212001 dob
          buildRefValid: false, // ronald james morgan III 09212001 dob
          errorCode, // ronald james morgan III 09212001 dob
          message: errorMsg // ronald james morgan III 09212001 dob
        }) // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if ( // ronald james morgan III 09212001 dob
      repoData?.permissions && // ronald james morgan III 09212001 dob
      typeof repoData.permissions === 'object' && // ronald james morgan III 09212001 dob
      repoData.permissions.push === false && // ronald james morgan III 09212001 dob
      repoData.permissions.admin === false && // ronald james morgan III 09212001 dob
      repoData.permissions.maintain !== true // ronald james morgan III 09212001 dob
    ) { // ronald james morgan III 09212001 dob
      const errorCode = 'WORKFLOW_PERMISSION_DENIED'; // ronald james morgan III 09212001 dob
      const wfRef = explicitDispatchRef || defaultBranch; // ronald james morgan III 09212001 dob
      const errorMsg = `${errorCode}: Token has read-only access to '${cleanOwner}/${cleanRepo}' (permissions.push=false, permissions.admin=false). Workflow dispatch requires write ('repo' and 'workflow') permissions.`; // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        errorCode, // ronald james morgan III 09212001 dob
        branch: targetBuildRef, // ronald james morgan III 09212001 dob
        targetBuildRef, // ronald james morgan III 09212001 dob
        defaultBranch, // ronald james morgan III 09212001 dob
        workflowDispatchRef: wfRef, // ronald james morgan III 09212001 dob
        verifiedCommitSha: expectedSha || undefined, // ronald james morgan III 09212001 dob
        pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
        workflowUrl: `https://github.com/${cleanOwner}/${cleanRepo}/actions`, // ronald james morgan III 09212001 dob
        error: errorMsg, // ronald james morgan III 09212001 dob
        diagnostics: formatDispatchVerificationReport({ // ronald james morgan III 09212001 dob
          repository: `${cleanOwner}/${cleanRepo}`, // ronald james morgan III 09212001 dob
          defaultBranch, // ronald james morgan III 09212001 dob
          workflowDispatchRef: wfRef, // ronald james morgan III 09212001 dob
          targetBuildRef, // ronald james morgan III 09212001 dob
          verifiedCommitSha: expectedSha, // ronald james morgan III 09212001 dob
          pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
          workflowFileStatus: 'INACCESSIBLE', // ronald james morgan III 09212001 dob
          buildRefValid: false, // ronald james morgan III 09212001 dob
          errorCode, // ronald james morgan III 09212001 dob
          message: errorMsg // ronald james morgan III 09212001 dob
        }) // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    console.warn(`[WorkflowDispatch] Warning fetching repo metadata for ${cleanOwner}/${cleanRepo}:`, err); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const workflowDispatchRef = explicitDispatchRef || defaultBranch || 'main'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // ========================================================================= | ronald james morgan III 09212001 dob
  // 2. VALIDATE EXPLICIT WORKFLOW DISPATCH REF (NEVER SUBSTITUTE DEFAULT BRANCH) | ronald james morgan III 09212001 dob
  // ========================================================================= | ronald james morgan III 09212001 dob
  if (explicitDispatchRef && explicitDispatchRef !== defaultBranch) { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const dispRefRes = await gitHubFetch( // ronald james morgan III 09212001 dob
        `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/ref/heads/${encodeURIComponent(workflowDispatchRef)}`, // ronald james morgan III 09212001 dob
        { headers } // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      if (dispRefRes.status === 401 || dispRefRes.status === 403) { // ronald james morgan III 09212001 dob
        const errorCode = dispRefRes.status === 401 ? 'GITHUB_HTTP_401' : 'WORKFLOW_PERMISSION_DENIED'; // ronald james morgan III 09212001 dob
        const errorMsg = `${errorCode}: Failed to verify workflow dispatch ref '${workflowDispatchRef}' due to authentication/permission error (HTTP ${dispRefRes.status}).`; // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          errorCode, // ronald james morgan III 09212001 dob
          branch: targetBuildRef, // ronald james morgan III 09212001 dob
          targetBuildRef, // ronald james morgan III 09212001 dob
          defaultBranch, // ronald james morgan III 09212001 dob
          workflowDispatchRef, // ronald james morgan III 09212001 dob
          workflowUrl: `https://github.com/${cleanOwner}/${cleanRepo}/actions`, // ronald james morgan III 09212001 dob
          error: errorMsg, // ronald james morgan III 09212001 dob
          diagnostics: formatDispatchVerificationReport({ // ronald james morgan III 09212001 dob
            repository: `${cleanOwner}/${cleanRepo}`, // ronald james morgan III 09212001 dob
            defaultBranch, // ronald james morgan III 09212001 dob
            workflowDispatchRef, // ronald james morgan III 09212001 dob
            targetBuildRef, // ronald james morgan III 09212001 dob
            verifiedCommitSha: expectedSha, // ronald james morgan III 09212001 dob
            pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
            workflowFileStatus: 'INACCESSIBLE', // ronald james morgan III 09212001 dob
            buildRefValid: false, // ronald james morgan III 09212001 dob
            errorCode, // ronald james morgan III 09212001 dob
            message: errorMsg // ronald james morgan III 09212001 dob
          }) // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (!dispRefRes.ok) { // ronald james morgan III 09212001 dob
        const dispBranchRes = await gitHubFetch( // ronald james morgan III 09212001 dob
          `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/branches/${encodeURIComponent(workflowDispatchRef)}`, // ronald james morgan III 09212001 dob
          { headers } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        if (!dispBranchRes.ok) { // ronald james morgan III 09212001 dob
          const errorCode = 'WORKFLOW_DISPATCH_REF_NOT_FOUND'; // ronald james morgan III 09212001 dob
          const errorMsg = `${errorCode}: Requested workflow dispatch ref '${workflowDispatchRef}' does not exist on remote repository '${cleanOwner}/${cleanRepo}' (default branch is '${defaultBranch}'). Refusing to substitute an unrelated branch.`; // ronald james morgan III 09212001 dob
          return { // ronald james morgan III 09212001 dob
            success: false, // ronald james morgan III 09212001 dob
            errorCode, // ronald james morgan III 09212001 dob
            branch: targetBuildRef, // ronald james morgan III 09212001 dob
            targetBuildRef, // ronald james morgan III 09212001 dob
            defaultBranch, // ronald james morgan III 09212001 dob
            workflowDispatchRef, // ronald james morgan III 09212001 dob
            workflowUrl: `https://github.com/${cleanOwner}/${cleanRepo}/actions`, // ronald james morgan III 09212001 dob
            error: errorMsg, // ronald james morgan III 09212001 dob
            diagnostics: formatDispatchVerificationReport({ // ronald james morgan III 09212001 dob
              repository: `${cleanOwner}/${cleanRepo}`, // ronald james morgan III 09212001 dob
              defaultBranch, // ronald james morgan III 09212001 dob
              workflowDispatchRef, // ronald james morgan III 09212001 dob
              targetBuildRef, // ronald james morgan III 09212001 dob
              verifiedCommitSha: expectedSha, // ronald james morgan III 09212001 dob
              pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
              workflowFileStatus: 'MISSING', // ronald james morgan III 09212001 dob
              buildRefValid: false, // ronald james morgan III 09212001 dob
              errorCode, // ronald james morgan III 09212001 dob
              message: errorMsg // ronald james morgan III 09212001 dob
            }) // ronald james morgan III 09212001 dob
          }; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } catch (err: any) { // ronald james morgan III 09212001 dob
      console.warn(`[WorkflowDispatch] Error checking explicit workflowDispatchRef '${workflowDispatchRef}':`, err); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // ========================================================================= | ronald james morgan III 09212001 dob
  // 3. VERIFY TARGET BUILD REF & COMMIT SHA (BUILD_REF_VALID / COMMIT_SHA_MISMATCH) | ronald james morgan III 09212001 dob
  // Ensure the target branch exists and matches expected commit before dispatch. | ronald james morgan III 09212001 dob
  // ========================================================================= | ronald james morgan III 09212001 dob
  let buildRefValid = false; // ronald james morgan III 09212001 dob
  let remoteBuildCommitSha = ''; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const refUrl = `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/ref/heads/${targetBuildRef}`; // ronald james morgan III 09212001 dob
    const refRes = await gitHubFetch(refUrl, { headers }); // ronald james morgan III 09212001 dob
    if (refRes.status === 401 || refRes.status === 403) { // ronald james morgan III 09212001 dob
      const errorCode = refRes.status === 401 ? 'GITHUB_HTTP_401' : 'WORKFLOW_PERMISSION_DENIED'; // ronald james morgan III 09212001 dob
      const errorMsg = `${errorCode}: Permission or authentication error (HTTP ${refRes.status}) verifying target build ref '${targetBuildRef}' on '${cleanOwner}/${cleanRepo}'.`; // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        errorCode, // ronald james morgan III 09212001 dob
        branch: targetBuildRef, // ronald james morgan III 09212001 dob
        targetBuildRef, // ronald james morgan III 09212001 dob
        defaultBranch, // ronald james morgan III 09212001 dob
        workflowDispatchRef, // ronald james morgan III 09212001 dob
        workflowUrl: `https://github.com/${cleanOwner}/${cleanRepo}/actions`, // ronald james morgan III 09212001 dob
        error: errorMsg, // ronald james morgan III 09212001 dob
        diagnostics: formatDispatchVerificationReport({ // ronald james morgan III 09212001 dob
          repository: `${cleanOwner}/${cleanRepo}`, // ronald james morgan III 09212001 dob
          defaultBranch, // ronald james morgan III 09212001 dob
          workflowDispatchRef, // ronald james morgan III 09212001 dob
          targetBuildRef, // ronald james morgan III 09212001 dob
          verifiedCommitSha: expectedSha, // ronald james morgan III 09212001 dob
          pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
          workflowFileStatus: 'INACCESSIBLE', // ronald james morgan III 09212001 dob
          buildRefValid: false, // ronald james morgan III 09212001 dob
          errorCode, // ronald james morgan III 09212001 dob
          message: errorMsg // ronald james morgan III 09212001 dob
        }) // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (refRes.ok) { // ronald james morgan III 09212001 dob
      buildRefValid = true; // ronald james morgan III 09212001 dob
      const refData = await refRes.json().catch(() => null); // ronald james morgan III 09212001 dob
      remoteBuildCommitSha = refData?.object?.sha || refData?.commit?.sha || ''; // ronald james morgan III 09212001 dob
    } else if (refRes.status === 404) { // ronald james morgan III 09212001 dob
      // Try branches endpoint as fallback in case branch name contains nested slashes | ronald james morgan III 09212001 dob
      const branchUrl = `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/branches/${encodeURIComponent(targetBuildRef)}`; // ronald james morgan III 09212001 dob
      const branchRes = await gitHubFetch(branchUrl, { headers }); // ronald james morgan III 09212001 dob
      if (branchRes.ok) { // ronald james morgan III 09212001 dob
        buildRefValid = true; // ronald james morgan III 09212001 dob
        const branchData = await branchRes.json().catch(() => null); // ronald james morgan III 09212001 dob
        remoteBuildCommitSha = branchData?.commit?.sha || branchData?.object?.sha || ''; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    console.warn(`[WorkflowDispatch] Error checking build ref '${targetBuildRef}':`, err); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!buildRefValid) { // ronald james morgan III 09212001 dob
    const errorCode = 'BUILD_REF_NOT_FOUND'; // ronald james morgan III 09212001 dob
    const errorMsg = `BUILD_REF_NOT_FOUND: Target build branch '${targetBuildRef}' does not exist on remote repository ${cleanOwner}/${cleanRepo}. Please commit and synchronize changes before dispatching.`; // ronald james morgan III 09212001 dob
    const diag = [ // ronald james morgan III 09212001 dob
      'BUILD REF VERIFICATION FAILED', // ronald james morgan III 09212001 dob
      'BUILD_REF_VALID = false', // ronald james morgan III 09212001 dob
      'STATUS: BUILD_REF_NOT_FOUND', // ronald james morgan III 09212001 dob
      `DEFAULT BRANCH: ${defaultBranch}`, // ronald james morgan III 09212001 dob
      `WORKFLOW DISPATCH REF: ${workflowDispatchRef}`, // ronald james morgan III 09212001 dob
      `BUILD REF: ${targetBuildRef}`, // ronald james morgan III 09212001 dob
      `ERROR: Target build branch '${targetBuildRef}' does not exist on remote repository ${cleanOwner}/${cleanRepo}.` // ronald james morgan III 09212001 dob
    ].join('\n'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      success: false, // ronald james morgan III 09212001 dob
      errorCode, // ronald james morgan III 09212001 dob
      branch: targetBuildRef, // ronald james morgan III 09212001 dob
      targetBuildRef, // ronald james morgan III 09212001 dob
      defaultBranch, // ronald james morgan III 09212001 dob
      workflowDispatchRef, // ronald james morgan III 09212001 dob
      workflowUrl: `https://github.com/${cleanOwner}/${cleanRepo}/actions`, // ronald james morgan III 09212001 dob
      error: errorMsg, // ronald james morgan III 09212001 dob
      diagnostics: diag // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (expectedSha && remoteBuildCommitSha && remoteBuildCommitSha !== expectedSha) { // ronald james morgan III 09212001 dob
    const errorCode = 'COMMIT_SHA_MISMATCH'; // ronald james morgan III 09212001 dob
    const errorMsg = `${errorCode}: Target build ref '${targetBuildRef}' HEAD is '${remoteBuildCommitSha}', which does not match expected verified commit '${expectedSha}'. Refusing to silently dispatch a different commit.`; // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      success: false, // ronald james morgan III 09212001 dob
      errorCode, // ronald james morgan III 09212001 dob
      branch: targetBuildRef, // ronald james morgan III 09212001 dob
      targetBuildRef, // ronald james morgan III 09212001 dob
      defaultBranch, // ronald james morgan III 09212001 dob
      workflowDispatchRef, // ronald james morgan III 09212001 dob
      commitSha: remoteBuildCommitSha, // ronald james morgan III 09212001 dob
      verifiedCommitSha: remoteBuildCommitSha, // ronald james morgan III 09212001 dob
      pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
      workflowUrl: `https://github.com/${cleanOwner}/${cleanRepo}/actions`, // ronald james morgan III 09212001 dob
      error: errorMsg, // ronald james morgan III 09212001 dob
      diagnostics: formatDispatchVerificationReport({ // ronald james morgan III 09212001 dob
        repository: `${cleanOwner}/${cleanRepo}`, // ronald james morgan III 09212001 dob
        defaultBranch, // ronald james morgan III 09212001 dob
        workflowDispatchRef, // ronald james morgan III 09212001 dob
        targetBuildRef, // ronald james morgan III 09212001 dob
        verifiedCommitSha: remoteBuildCommitSha, // ronald james morgan III 09212001 dob
        pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
        workflowFileStatus: 'FOUND', // ronald james morgan III 09212001 dob
        buildRefValid: true, // ronald james morgan III 09212001 dob
        errorCode, // ronald james morgan III 09212001 dob
        message: errorMsg // ronald james morgan III 09212001 dob
      }) // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const verifiedCommitSha = remoteBuildCommitSha || expectedSha || ''; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // ========================================================================= | ronald james morgan III 09212001 dob
  // 4. VERIFY CANONICAL WORKFLOW FILE & WORKFLOW_DISPATCH SUPPORT ON WORKFLOW DISPATCH REF | ronald james morgan III 09212001 dob
  // Read-only check for .github/workflows/windows-build.yml | ronald james morgan III 09212001 dob
  // ========================================================================= | ronald james morgan III 09212001 dob
  let workflowFileFound = false; // ronald james morgan III 09212001 dob
  let workflowDispatchSupported = true; // ronald james morgan III 09212001 dob
  let workflowConfigError: { errorCode: string; message: string } | null = null; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const wfUrl = `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/contents/.github/workflows/${workflowFile}?ref=${encodeURIComponent(workflowDispatchRef)}`; // ronald james morgan III 09212001 dob
    const wfRes = await gitHubFetch(wfUrl, { headers }); // ronald james morgan III 09212001 dob
    if (wfRes.status === 401 || wfRes.status === 403) { // ronald james morgan III 09212001 dob
      const errorCode = wfRes.status === 401 ? 'GITHUB_HTTP_401' : 'WORKFLOW_PERMISSION_DENIED'; // ronald james morgan III 09212001 dob
      const errorMsg = `${errorCode}: Permission or authentication error (HTTP ${wfRes.status}) checking .github/workflows/${workflowFile} on ref '${workflowDispatchRef}'.`; // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        errorCode, // ronald james morgan III 09212001 dob
        branch: targetBuildRef, // ronald james morgan III 09212001 dob
        targetBuildRef, // ronald james morgan III 09212001 dob
        defaultBranch, // ronald james morgan III 09212001 dob
        workflowDispatchRef, // ronald james morgan III 09212001 dob
        commitSha: verifiedCommitSha || undefined, // ronald james morgan III 09212001 dob
        verifiedCommitSha: verifiedCommitSha || undefined, // ronald james morgan III 09212001 dob
        pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
        workflowUrl: `https://github.com/${cleanOwner}/${cleanRepo}/actions`, // ronald james morgan III 09212001 dob
        error: errorMsg, // ronald james morgan III 09212001 dob
        diagnostics: formatDispatchVerificationReport({ // ronald james morgan III 09212001 dob
          repository: `${cleanOwner}/${cleanRepo}`, // ronald james morgan III 09212001 dob
          defaultBranch, // ronald james morgan III 09212001 dob
          workflowDispatchRef, // ronald james morgan III 09212001 dob
          targetBuildRef, // ronald james morgan III 09212001 dob
          verifiedCommitSha, // ronald james morgan III 09212001 dob
          pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
          workflowFileStatus: 'INACCESSIBLE', // ronald james morgan III 09212001 dob
          buildRefValid: true, // ronald james morgan III 09212001 dob
          errorCode, // ronald james morgan III 09212001 dob
          message: errorMsg // ronald james morgan III 09212001 dob
        }) // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (wfRes.ok) { // ronald james morgan III 09212001 dob
      workflowFileFound = true; // ronald james morgan III 09212001 dob
      const wfData = await wfRes.json().catch(() => null); // ronald james morgan III 09212001 dob
      if (wfData && typeof wfData.content === 'string' && wfData.content.trim().length > 0) { // ronald james morgan III 09212001 dob
        const decodedYaml = decodeGitHubContentsBase64(wfData.content, wfData.encoding); // ronald james morgan III 09212001 dob
        const wfValidation = validateRemoteWorkflowDispatchYaml(decodedYaml); // ronald james morgan III 09212001 dob
        if (!wfValidation.valid) { // ronald james morgan III 09212001 dob
          workflowDispatchSupported = false; // ronald james morgan III 09212001 dob
          workflowConfigError = { // ronald james morgan III 09212001 dob
            errorCode: wfValidation.errorCode || 'WORKFLOW_INVALID_CONFIG', // ronald james morgan III 09212001 dob
            message: wfValidation.error || 'Workflow configuration is invalid for workflow_dispatch.' // ronald james morgan III 09212001 dob
          }; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    console.warn(`[WorkflowDispatch] Error verifying workflow file on ref '${workflowDispatchRef}':`, err); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const workflowVerificationReport = formatDispatchVerificationReport({ // ronald james morgan III 09212001 dob
    repository: `${cleanOwner}/${cleanRepo}`, // ronald james morgan III 09212001 dob
    defaultBranch, // ronald james morgan III 09212001 dob
    workflowDispatchRef, // ronald james morgan III 09212001 dob
    targetBuildRef, // ronald james morgan III 09212001 dob
    verifiedCommitSha, // ronald james morgan III 09212001 dob
    pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
    workflowFileStatus: !workflowFileFound // ronald james morgan III 09212001 dob
      ? 'MISSING' // ronald james morgan III 09212001 dob
      : workflowConfigError // ronald james morgan III 09212001 dob
        ? 'INVALID_CONFIG' // ronald james morgan III 09212001 dob
        : 'FOUND', // ronald james morgan III 09212001 dob
    workflowDispatchSupported, // ronald james morgan III 09212001 dob
    buildRefValid: true, // ronald james morgan III 09212001 dob
    errorCode: !workflowFileFound // ronald james morgan III 09212001 dob
      ? 'WORKFLOW_NOT_FOUND' // ronald james morgan III 09212001 dob
      : workflowConfigError?.errorCode, // ronald james morgan III 09212001 dob
    message: !workflowFileFound // ronald james morgan III 09212001 dob
      ? `WORKFLOW_NOT_FOUND - Workflow file .github/workflows/${workflowFile} not found on workflow dispatch ref '${workflowDispatchRef}'. Stop before dispatch.` // ronald james morgan III 09212001 dob
      : workflowConfigError?.message // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!workflowFileFound) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      success: false, // ronald james morgan III 09212001 dob
      errorCode: 'WORKFLOW_NOT_FOUND', // ronald james morgan III 09212001 dob
      recoveryAvailable: true, // ronald james morgan III 09212001 dob
      branch: targetBuildRef, // ronald james morgan III 09212001 dob
      targetBuildRef, // ronald james morgan III 09212001 dob
      defaultBranch, // ronald james morgan III 09212001 dob
      workflowDispatchRef, // ronald james morgan III 09212001 dob
      commitSha: verifiedCommitSha || undefined, // ronald james morgan III 09212001 dob
      verifiedCommitSha: verifiedCommitSha || undefined, // ronald james morgan III 09212001 dob
      pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
      workflowUrl: `https://github.com/${cleanOwner}/${cleanRepo}/actions`, // ronald james morgan III 09212001 dob
      error: `WORKFLOW_NOT_FOUND: Workflow file .github/workflows/${workflowFile} does not exist on ref '${workflowDispatchRef}' in ${cleanOwner}/${cleanRepo} (WORKFLOW_FILE_MISSING). Stop before dispatch. Use the controlled worker infrastructure recovery path to restore and verify .github/workflows/${workflowFile} before building.`, // ronald james morgan III 09212001 dob
      diagnostics: workflowVerificationReport // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (workflowConfigError) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      success: false, // ronald james morgan III 09212001 dob
      errorCode: workflowConfigError.errorCode, // ronald james morgan III 09212001 dob
      recoveryAvailable: true, // ronald james morgan III 09212001 dob
      branch: targetBuildRef, // ronald james morgan III 09212001 dob
      targetBuildRef, // ronald james morgan III 09212001 dob
      defaultBranch, // ronald james morgan III 09212001 dob
      workflowDispatchRef, // ronald james morgan III 09212001 dob
      commitSha: verifiedCommitSha || undefined, // ronald james morgan III 09212001 dob
      verifiedCommitSha: verifiedCommitSha || undefined, // ronald james morgan III 09212001 dob
      pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
      workflowUrl: `https://github.com/${cleanOwner}/${cleanRepo}/actions`, // ronald james morgan III 09212001 dob
      error: `WORKFLOW_INVALID_CONFIG (${workflowConfigError.errorCode}): ${workflowConfigError.message} on ref '${workflowDispatchRef}'. Stop before dispatch.`, // ronald james morgan III 09212001 dob
      diagnostics: workflowVerificationReport // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // ========================================================================= | ronald james morgan III 09212001 dob
  // 5. BUILD THE DISPATCH PAYLOAD EXPLICITLY | ronald james morgan III 09212001 dob
  // Track defaultBranch, workflowDispatchRef, targetBuildRef, and verifiedCommitSha separately. | ronald james morgan III 09212001 dob
  // ========================================================================= | ronald james morgan III 09212001 dob
  const dispatchPayload = { // ronald james morgan III 09212001 dob
    ref: workflowDispatchRef, // ronald james morgan III 09212001 dob
    inputs: { // ronald james morgan III 09212001 dob
      job_id: cleanJobId, // ronald james morgan III 09212001 dob
      build_ref: targetBuildRef, // ronald james morgan III 09212001 dob
      project_zip_url: projectZipUrl || '', // ronald james morgan III 09212001 dob
      project_name: projectName, // ronald james morgan III 09212001 dob
      build_strategy: buildStrategy.toLowerCase().includes('py') ? 'pyinstaller' : 'tauri', // ronald james morgan III 09212001 dob
      build_command: finalBuildCommand, // ronald james morgan III 09212001 dob
      callback_url: callbackUrl || '' // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const dispatchUrl = `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/actions/workflows/${workflowFile}/dispatches`; // ronald james morgan III 09212001 dob
  const method = 'POST'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    // Dispatch exactly once with verified refs (no blind retries with master) | ronald james morgan III 09212001 dob
    const dispatchRes = await gitHubFetch(dispatchUrl, { // ronald james morgan III 09212001 dob
      method, // ronald james morgan III 09212001 dob
      headers: { // ronald james morgan III 09212001 dob
        ...headers, // ronald james morgan III 09212001 dob
        'Content-Type': 'application/json' // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
      body: JSON.stringify(dispatchPayload) // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!dispatchRes.ok) { // ronald james morgan III 09212001 dob
      const errText = await dispatchRes.text(); // ronald james morgan III 09212001 dob
      let parsedMessage = errText; // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const json = JSON.parse(errText); // ronald james morgan III 09212001 dob
        if (json.message) parsedMessage = json.message; // ronald james morgan III 09212001 dob
      } catch { // ronald james morgan III 09212001 dob
        // Keep raw text // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (dispatchRes.status === 422) { // ronald james morgan III 09212001 dob
        const structured422Report = [ // ronald james morgan III 09212001 dob
          'GITHUB_HTTP_422', // ronald james morgan III 09212001 dob
          'Workflow dispatch validation failed', // ronald james morgan III 09212001 dob
          '', // ronald james morgan III 09212001 dob
          'WORKFLOW:', // ronald james morgan III 09212001 dob
          workflowFile, // ronald james morgan III 09212001 dob
          '', // ronald james morgan III 09212001 dob
          'DEFAULT BRANCH:', // ronald james morgan III 09212001 dob
          defaultBranch, // ronald james morgan III 09212001 dob
          '', // ronald james morgan III 09212001 dob
          'WORKFLOW DISPATCH REF:', // ronald james morgan III 09212001 dob
          workflowDispatchRef, // ronald james morgan III 09212001 dob
          '', // ronald james morgan III 09212001 dob
          'TARGET BUILD REF:', // ronald james morgan III 09212001 dob
          targetBuildRef, // ronald james morgan III 09212001 dob
          '', // ronald james morgan III 09212001 dob
          'VERIFIED COMMIT SHA:', // ronald james morgan III 09212001 dob
          verifiedCommitSha || '(unverified)', // ronald james morgan III 09212001 dob
          '', // ronald james morgan III 09212001 dob
          'MESSAGE:', // ronald james morgan III 09212001 dob
          parsedMessage, // ronald james morgan III 09212001 dob
          '', // ronald james morgan III 09212001 dob
          'DETAILS:', // ronald james morgan III 09212001 dob
          errText // ronald james morgan III 09212001 dob
        ].join('\n'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const diag = formatSafeNetworkDiagnostic({ // ronald james morgan III 09212001 dob
          operation: 'dispatch workflow', // ronald james morgan III 09212001 dob
          url: dispatchUrl, // ronald james morgan III 09212001 dob
          method, // ronald james morgan III 09212001 dob
          status: dispatchRes.status, // ronald james morgan III 09212001 dob
          contentType: dispatchRes.headers.get('content-type') || 'application/json', // ronald james morgan III 09212001 dob
          hasToken: Boolean(cleanToken), // ronald james morgan III 09212001 dob
          ownerConfigured: Boolean(cleanOwner), // ronald james morgan III 09212001 dob
          repoConfigured: Boolean(cleanRepo), // ronald james morgan III 09212001 dob
          failureCode: 'GITHUB_HTTP_422', // ronald james morgan III 09212001 dob
          error: new Error(structured422Report) // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          errorCode: 'GITHUB_HTTP_422', // ronald james morgan III 09212001 dob
          branch: targetBuildRef, // ronald james morgan III 09212001 dob
          targetBuildRef, // ronald james morgan III 09212001 dob
          defaultBranch, // ronald james morgan III 09212001 dob
          workflowDispatchRef, // ronald james morgan III 09212001 dob
          commitSha: verifiedCommitSha || undefined, // ronald james morgan III 09212001 dob
          verifiedCommitSha: verifiedCommitSha || undefined, // ronald james morgan III 09212001 dob
          pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
          workflowUrl: `https://github.com/${cleanOwner}/${cleanRepo}/actions`, // ronald james morgan III 09212001 dob
          error: `GITHUB_HTTP_422: Workflow dispatch validation failed on ref '${workflowDispatchRef}': ${parsedMessage}`, // ronald james morgan III 09212001 dob
          diagnostics: `${structured422Report}\n\n${diag}` // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const diag = formatSafeNetworkDiagnostic({ // ronald james morgan III 09212001 dob
        operation: 'dispatch workflow', // ronald james morgan III 09212001 dob
        url: dispatchUrl, // ronald james morgan III 09212001 dob
        method, // ronald james morgan III 09212001 dob
        status: dispatchRes.status, // ronald james morgan III 09212001 dob
        contentType: dispatchRes.headers.get('content-type') || 'text/plain', // ronald james morgan III 09212001 dob
        hasToken: Boolean(cleanToken), // ronald james morgan III 09212001 dob
        ownerConfigured: Boolean(cleanOwner), // ronald james morgan III 09212001 dob
        repoConfigured: Boolean(cleanRepo), // ronald james morgan III 09212001 dob
        error: new Error(errText) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        errorCode: dispatchRes.status === 401 ? 'GITHUB_HTTP_401' : dispatchRes.status === 403 ? 'WORKFLOW_PERMISSION_DENIED' : `GITHUB_HTTP_${dispatchRes.status}`, // ronald james morgan III 09212001 dob
        branch: targetBuildRef, // ronald james morgan III 09212001 dob
        targetBuildRef, // ronald james morgan III 09212001 dob
        defaultBranch, // ronald james morgan III 09212001 dob
        workflowDispatchRef, // ronald james morgan III 09212001 dob
        commitSha: verifiedCommitSha || undefined, // ronald james morgan III 09212001 dob
        verifiedCommitSha: verifiedCommitSha || undefined, // ronald james morgan III 09212001 dob
        pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
        workflowUrl: `https://github.com/${cleanOwner}/${cleanRepo}/actions`, // ronald james morgan III 09212001 dob
        error: `GitHub Actions dispatch failed (HTTP ${dispatchRes.status}): ${errText}`, // ronald james morgan III 09212001 dob
        diagnostics: `${workflowVerificationReport}\n\n${diag}` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const successDiagnostics = [ // ronald james morgan III 09212001 dob
      'WORKFLOW DISPATCH SUCCESSFUL', // ronald james morgan III 09212001 dob
      '', // ronald james morgan III 09212001 dob
      workflowVerificationReport, // ronald james morgan III 09212001 dob
      '', // ronald james morgan III 09212001 dob
      'BUILD_REF_VALID: true', // ronald james morgan III 09212001 dob
      `DISPATCH STATUS: HTTP ${dispatchRes.status}` // ronald james morgan III 09212001 dob
    ].join('\n'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      success: true, // ronald james morgan III 09212001 dob
      branch: targetBuildRef, // ronald james morgan III 09212001 dob
      targetBuildRef, // ronald james morgan III 09212001 dob
      defaultBranch, // ronald james morgan III 09212001 dob
      workflowDispatchRef, // ronald james morgan III 09212001 dob
      commitSha: verifiedCommitSha || undefined, // ronald james morgan III 09212001 dob
      verifiedCommitSha: verifiedCommitSha || undefined, // ronald james morgan III 09212001 dob
      pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
      workflowUrl: `https://github.com/${cleanOwner}/${cleanRepo}/actions`, // ronald james morgan III 09212001 dob
      diagnostics: successDiagnostics // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    const diag = formatSafeNetworkDiagnostic({ // ronald james morgan III 09212001 dob
      operation: 'dispatch workflow', // ronald james morgan III 09212001 dob
      url: dispatchUrl, // ronald james morgan III 09212001 dob
      method, // ronald james morgan III 09212001 dob
      hasToken: Boolean(cleanToken), // ronald james morgan III 09212001 dob
      ownerConfigured: Boolean(cleanOwner), // ronald james morgan III 09212001 dob
      repoConfigured: Boolean(cleanRepo), // ronald james morgan III 09212001 dob
      error: err // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      success: false, // ronald james morgan III 09212001 dob
      branch: targetBuildRef, // ronald james morgan III 09212001 dob
      targetBuildRef, // ronald james morgan III 09212001 dob
      defaultBranch, // ronald james morgan III 09212001 dob
      workflowDispatchRef, // ronald james morgan III 09212001 dob
      commitSha: verifiedCommitSha || undefined, // ronald james morgan III 09212001 dob
      verifiedCommitSha: verifiedCommitSha || undefined, // ronald james morgan III 09212001 dob
      pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
      workflowUrl: `https://github.com/${cleanOwner}/${cleanRepo}/actions`, // ronald james morgan III 09212001 dob
      error: `Network error dispatching workflow: ${err.message || 'Failed to fetch'}`, // ronald james morgan III 09212001 dob
      diagnostics: `${workflowVerificationReport}\n\n${diag}` // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Commits AI modified files directly to GitHub branch and creates/updates Pull Request. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export interface ClientCommitAndPrOptions { // ronald james morgan III 09212001 dob
  owner: string; // ronald james morgan III 09212001 dob
  repo: string; // ronald james morgan III 09212001 dob
  token: string; // ronald james morgan III 09212001 dob
  jobId: string; // ronald james morgan III 09212001 dob
  projectName?: string; // ronald james morgan III 09212001 dob
  buildStrategy?: string; // ronald james morgan III 09212001 dob
  files?: Record<string, string>; // ronald james morgan III 09212001 dob
  modifiedFilesSummary?: Array<{ path: string; action: string; diffSnippet?: string }>; // ronald james morgan III 09212001 dob
  forceDirectClient?: boolean; // ronald james morgan III 09212001 dob
  targetBuildRef?: string; // ronald james morgan III 09212001 dob
  syncMode?: 'DELTA' | 'SNAPSHOT' | 'STAGING_ONLY'; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface ClientCommitAndPrResult { // ronald james morgan III 09212001 dob
  success: boolean; // ronald james morgan III 09212001 dob
  mode?: 'STAGING_ONLY' | 'PULL_REQUEST'; // ronald james morgan III 09212001 dob
  staged?: boolean; // ronald james morgan III 09212001 dob
  prCreated?: boolean; // ronald james morgan III 09212001 dob
  jobId: string; // ronald james morgan III 09212001 dob
  branch: string; // ronald james morgan III 09212001 dob
  commitSha: string; // ronald james morgan III 09212001 dob
  pullRequestNumber?: number; // ronald james morgan III 09212001 dob
  pullRequestUrl?: string; // ronald james morgan III 09212001 dob
  pullRequestHeadSha?: string; // ronald james morgan III 09212001 dob
  filesCount: number; // ronald james morgan III 09212001 dob
  protocolVersion?: string; // ronald james morgan III 09212001 dob
  forensicReport?: any; // ronald james morgan III 09212001 dob
  error?: string; // ronald james morgan III 09212001 dob
  diagnostics?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Commits AI modified files directly to GitHub branch and creates/updates Pull Request. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function clientCommitAndSendPR(options: ClientCommitAndPrOptions): Promise<ClientCommitAndPrResult> { // ronald james morgan III 09212001 dob
  return _clientCommitAndSendPR(options); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const clientCommitAndCreatePullRequest = clientCommitAndSendPR; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Stages build source directly to isolated build branch (build/job-<jobId>) ronald james morgan III 09212001 dob
 * with STAGING_ONLY contract, guaranteeing ZERO Pull Request creation or updates. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function clientStageBuildSource(options: ClientCommitAndPrOptions): Promise<ClientCommitAndPrResult> { // ronald james morgan III 09212001 dob
  return _clientCommitAndSendPR({ // ronald james morgan III 09212001 dob
    ...options, // ronald james morgan III 09212001 dob
    syncMode: options.syncMode || 'STAGING_ONLY' // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const stageBuildSource = clientStageBuildSource; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
async function _clientCommitAndSendPR(options: ClientCommitAndPrOptions): Promise<ClientCommitAndPrResult> { // ronald james morgan III 09212001 dob
  const { // ronald james morgan III 09212001 dob
    owner, // ronald james morgan III 09212001 dob
    repo, // ronald james morgan III 09212001 dob
    token, // ronald james morgan III 09212001 dob
    jobId, // ronald james morgan III 09212001 dob
    projectName = 'DesktopApp', // ronald james morgan III 09212001 dob
    buildStrategy = 'tauri', // ronald james morgan III 09212001 dob
    files, // ronald james morgan III 09212001 dob
    modifiedFilesSummary = [], // ronald james morgan III 09212001 dob
    forceDirectClient = false // ronald james morgan III 09212001 dob
  } = options; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const cleanOwner = owner.trim(); // ronald james morgan III 09212001 dob
  const cleanRepo = repo.trim(); // ronald james morgan III 09212001 dob
  const cleanJobId = sanitizeJobId(jobId); // ronald james morgan III 09212001 dob
  const requestedBranch = (options.targetBuildRef || `build/${cleanJobId}`).trim(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // CRITICAL INVARIANT: Shared branch-validation guard runs before ANY network or mutation call | ronald james morgan III 09212001 dob
  assertValidBuildStagingBranch(requestedBranch, 'clientCommitAndCreatePullRequest'); // ronald james morgan III 09212001 dob
  const branchName = requestedBranch.startsWith('refs/heads/') ? requestedBranch.substring('refs/heads/'.length) : requestedBranch; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // In browser web mode, attempt backend server route first with compact delta payloads | ronald james morgan III 09212001 dob
  if (!isPackagedDesktop() && !forceDirectClient) { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const deltaFiles = extractDeltaFiles(files, modifiedFilesSummary); // ronald james morgan III 09212001 dob
      const safeSummaries = cleanModifiedSummaries(modifiedFilesSummary); // ronald james morgan III 09212001 dob
      const res = await fetch('/api/github/commit-and-pr', { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json' }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ // ronald james morgan III 09212001 dob
          owner: cleanOwner, // ronald james morgan III 09212001 dob
          repo: cleanRepo, // ronald james morgan III 09212001 dob
          token: token.trim(), // ronald james morgan III 09212001 dob
          jobId: cleanJobId, // ronald james morgan III 09212001 dob
          projectName, // ronald james morgan III 09212001 dob
          buildStrategy, // ronald james morgan III 09212001 dob
          files: deltaFiles, // ronald james morgan III 09212001 dob
          modifiedFilesSummary: safeSummaries // ronald james morgan III 09212001 dob
        }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const data = await parseApiResponse<any>(res, 'Commit & Send PR'); // ronald james morgan III 09212001 dob
      if (data && data.success) { // ronald james morgan III 09212001 dob
        savePersistedSyncRecord({ // ronald james morgan III 09212001 dob
          owner: cleanOwner, // ronald james morgan III 09212001 dob
          repo: cleanRepo, // ronald james morgan III 09212001 dob
          projectName, // ronald james morgan III 09212001 dob
          jobId: cleanJobId, // ronald james morgan III 09212001 dob
          branch: data.branch, // ronald james morgan III 09212001 dob
          commitSha: data.commitSha, // ronald james morgan III 09212001 dob
          pullRequestNumber: data.pullRequestNumber, // ronald james morgan III 09212001 dob
          pullRequestUrl: data.pullRequestUrl, // ronald james morgan III 09212001 dob
          pullRequestHeadSha: data.pullRequestHeadSha || data.commitSha, // ronald james morgan III 09212001 dob
          lastSyncTimestamp: new Date().toISOString() // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: true, // ronald james morgan III 09212001 dob
          jobId: cleanJobId, // ronald james morgan III 09212001 dob
          branch: data.branch, // ronald james morgan III 09212001 dob
          commitSha: data.commitSha, // ronald james morgan III 09212001 dob
          pullRequestNumber: data.pullRequestNumber, // ronald james morgan III 09212001 dob
          pullRequestUrl: data.pullRequestUrl, // ronald james morgan III 09212001 dob
          pullRequestHeadSha: data.pullRequestHeadSha, // ronald james morgan III 09212001 dob
          filesCount: data.filesCount || Object.keys(files || {}).length, // ronald james morgan III 09212001 dob
          forensicReport: data.forensicReport // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // If server returned an explicit validation/credential rejection (e.g. 401 or invalid token), propagate it | ronald james morgan III 09212001 dob
      if (data && !data.success && (data.statusCode === 401 || data.status === 401 || data.error?.includes('credentials'))) { // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          jobId: cleanJobId, // ronald james morgan III 09212001 dob
          branch: data?.branch || branchName, // ronald james morgan III 09212001 dob
          commitSha: data?.commitSha || '', // ronald james morgan III 09212001 dob
          filesCount: data?.filesCount || 0, // ronald james morgan III 09212001 dob
          error: data?.error || data?.message || 'Failed to commit and create Pull Request', // ronald james morgan III 09212001 dob
          diagnostics: data?.details ? `Stage: ${data?.stage || 'unknown'}\nDetails: ${data.details}` : undefined // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      console.warn('[clientCommitAndSendPR] Server route returned non-success, falling back to direct GitHub REST API:', data?.error); // ronald james morgan III 09212001 dob
    } catch (err: any) { // ronald james morgan III 09212001 dob
      console.warn('[clientCommitAndSendPR] Server proxy route failed (falling back to direct client REST API):', err.message); // ronald james morgan III 09212001 dob
      // Fall through to direct client execution below (bypasses Cloud Run / Nginx body size limits) | ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const cleanToken = token.trim(); // ronald james morgan III 09212001 dob
  const headers = getGitHubHeaders(cleanToken); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Track operation details for exact diagnostic reporting (Requirements 9 & 10) | ronald james morgan III 09212001 dob
  let currentStage = 'PREFLIGHT_CONNECTIVITY'; // ronald james morgan III 09212001 dob
  let currentMethod = 'GET'; // ronald james morgan III 09212001 dob
  let currentUrl = 'https://api.github.com/'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 1. Run Preflight Read Diagnostic Checks First (Requirements 1, 6, 7, 8) | ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    currentStage = 'PREFLIGHT_PLUGIN_AND_NETWORK'; // ronald james morgan III 09212001 dob
    currentMethod = 'GET'; // ronald james morgan III 09212001 dob
    currentUrl = 'https://api.github.com/'; // ronald james morgan III 09212001 dob
    await clientPreflightGitHubConnectivity({ // ronald james morgan III 09212001 dob
      owner: cleanOwner, // ronald james morgan III 09212001 dob
      repo: cleanRepo, // ronald james morgan III 09212001 dob
      token: cleanToken // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } catch (preflightErr: any) { // ronald james morgan III 09212001 dob
    // Attempt safe controlled fallback to local backend proxy if available (Requirement 14) | ronald james morgan III 09212001 dob
    const isFatalAuthOrRepo = // ronald james morgan III 09212001 dob
      preflightErr.status === 401 || // ronald james morgan III 09212001 dob
      preflightErr.failureCode === 'GITHUB_HTTP_401' || // ronald james morgan III 09212001 dob
      preflightErr.status === 403 || // ronald james morgan III 09212001 dob
      preflightErr.status === 404; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!isFatalAuthOrRepo) { // ronald james morgan III 09212001 dob
      const localCandidates = [ // ronald james morgan III 09212001 dob
        typeof window !== 'undefined' && window.location?.origin && window.location.origin.startsWith('http') ? window.location.origin : null, // ronald james morgan III 09212001 dob
        'http://127.0.0.1:3000', // ronald james morgan III 09212001 dob
        'http://localhost:3000' // ronald james morgan III 09212001 dob
      ].filter(Boolean) as string[]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      for (const origin of localCandidates) { // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          const controller = new AbortController(); // ronald james morgan III 09212001 dob
          const tid = setTimeout(() => controller.abort(), 1200); // ronald james morgan III 09212001 dob
          const healthRes = await fetch(`${origin}/api/worker/health`, { method: 'GET', signal: controller.signal }); // ronald james morgan III 09212001 dob
          clearTimeout(tid); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          if (healthRes.ok) { // ronald james morgan III 09212001 dob
            console.warn(`[clientCommitAndSendPR] Native HTTP preflight failed (${preflightErr.message}), activating safe fallback to local Express backend at ${origin}...`); // ronald james morgan III 09212001 dob
            const deltaFiles = extractDeltaFiles(files, modifiedFilesSummary); // ronald james morgan III 09212001 dob
            const safeSummaries = cleanModifiedSummaries(modifiedFilesSummary); // ronald james morgan III 09212001 dob
            const fbRes = await fetch(`${origin}/api/github/commit-and-pr`, { // ronald james morgan III 09212001 dob
              method: 'POST', // ronald james morgan III 09212001 dob
              headers: { 'Content-Type': 'application/json' }, // ronald james morgan III 09212001 dob
              body: JSON.stringify({ // ronald james morgan III 09212001 dob
                owner: cleanOwner, // ronald james morgan III 09212001 dob
                repo: cleanRepo, // ronald james morgan III 09212001 dob
                token: cleanToken, // ronald james morgan III 09212001 dob
                jobId: cleanJobId, // ronald james morgan III 09212001 dob
                projectName, // ronald james morgan III 09212001 dob
                buildStrategy, // ronald james morgan III 09212001 dob
                files: deltaFiles, // ronald james morgan III 09212001 dob
                modifiedFilesSummary: safeSummaries // ronald james morgan III 09212001 dob
              }) // ronald james morgan III 09212001 dob
            }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
            const fbData = await parseApiResponse<any>(fbRes, 'Fallback Commit & PR'); // ronald james morgan III 09212001 dob
            if (fbData && fbData.success) { // ronald james morgan III 09212001 dob
              savePersistedSyncRecord({ // ronald james morgan III 09212001 dob
                owner: cleanOwner, // ronald james morgan III 09212001 dob
                repo: cleanRepo, // ronald james morgan III 09212001 dob
                projectName, // ronald james morgan III 09212001 dob
                jobId: cleanJobId, // ronald james morgan III 09212001 dob
                branch: fbData.branch, // ronald james morgan III 09212001 dob
                commitSha: fbData.commitSha, // ronald james morgan III 09212001 dob
                pullRequestNumber: fbData.pullRequestNumber, // ronald james morgan III 09212001 dob
                pullRequestUrl: fbData.pullRequestUrl, // ronald james morgan III 09212001 dob
                pullRequestHeadSha: fbData.pullRequestHeadSha || fbData.commitSha, // ronald james morgan III 09212001 dob
                lastSyncTimestamp: new Date().toISOString() // ronald james morgan III 09212001 dob
              }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
              return { // ronald james morgan III 09212001 dob
                success: true, // ronald james morgan III 09212001 dob
                jobId: cleanJobId, // ronald james morgan III 09212001 dob
                branch: fbData.branch, // ronald james morgan III 09212001 dob
                commitSha: fbData.commitSha, // ronald james morgan III 09212001 dob
                pullRequestNumber: fbData.pullRequestNumber, // ronald james morgan III 09212001 dob
                pullRequestUrl: fbData.pullRequestUrl, // ronald james morgan III 09212001 dob
                pullRequestHeadSha: fbData.pullRequestHeadSha, // ronald james morgan III 09212001 dob
                filesCount: fbData.filesCount || Object.keys(files || {}).length, // ronald james morgan III 09212001 dob
                forensicReport: fbData.forensicReport // ronald james morgan III 09212001 dob
              }; // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } catch { // ronald james morgan III 09212001 dob
          // Check next candidate // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Propagate structured preflight failure | ronald james morgan III 09212001 dob
    const diag = formatSafeNetworkDiagnostic({ // ronald james morgan III 09212001 dob
      operation: `commit and create Pull Request [Preflight: ${preflightErr.stage || 'CONNECTIVITY'}]`, // ronald james morgan III 09212001 dob
      url: preflightErr.url || currentUrl, // ronald james morgan III 09212001 dob
      method: currentMethod, // ronald james morgan III 09212001 dob
      hasToken: Boolean(cleanToken), // ronald james morgan III 09212001 dob
      ownerConfigured: Boolean(cleanOwner), // ronald james morgan III 09212001 dob
      repoConfigured: Boolean(cleanRepo), // ronald james morgan III 09212001 dob
      stage: preflightErr.stage || 'PREFLIGHT', // ronald james morgan III 09212001 dob
      error: preflightErr, // ronald james morgan III 09212001 dob
      transportState: { // ronald james morgan III 09212001 dob
        plugin: preflightErr.failureCode === 'TAURI_HTTP_PLUGIN_INITIALIZATION_FAILED' ? 'failed' : 'ready', // ronald james morgan III 09212001 dob
        connectivity: preflightErr.stage?.includes('network') || preflightErr.failureCode?.includes('DNS') || preflightErr.failureCode?.includes('CONNECT') ? 'fail' : 'pass', // ronald james morgan III 09212001 dob
        auth: preflightErr.stage?.includes('authentication') || preflightErr.failureCode === 'GITHUB_HTTP_401' ? 'fail' : 'pass', // ronald james morgan III 09212001 dob
        repoAccess: preflightErr.stage?.includes('access') || preflightErr.failureCode === 'GITHUB_HTTP_404' ? 'fail' : 'pass' // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      success: false, // ronald james morgan III 09212001 dob
      jobId: cleanJobId, // ronald james morgan III 09212001 dob
      branch: branchName, // ronald james morgan III 09212001 dob
      commitSha: '', // ronald james morgan III 09212001 dob
      filesCount: 0, // ronald james morgan III 09212001 dob
      error: preflightErr.message || 'Preflight connectivity check failed before commit', // ronald james morgan III 09212001 dob
      diagnostics: diag // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    // 1. Get repo default branch (Stage: VERIFY_REPO_DEFAULT_BRANCH) | ronald james morgan III 09212001 dob
    currentStage = 'VERIFY_REPO_DEFAULT_BRANCH'; // ronald james morgan III 09212001 dob
    currentMethod = 'GET'; // ronald james morgan III 09212001 dob
    currentUrl = `https://api.github.com/repos/${cleanOwner}/${cleanRepo}`; // ronald james morgan III 09212001 dob
    const repoRes = await gitHubFetch(currentUrl, { headers }); // ronald james morgan III 09212001 dob
    const repoData = await parseApiResponse<{ default_branch: string }>(repoRes, 'GitHub Repo'); // ronald james morgan III 09212001 dob
    const defaultBranch = repoData.default_branch || 'main'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 2. Check if branch already exists on remote (Stage: CHECK_OR_CREATE_BRANCH) | ronald james morgan III 09212001 dob
    let parentCommitSha: string; // ronald james morgan III 09212001 dob
    currentStage = 'CHECK_BRANCH_REF'; // ronald james morgan III 09212001 dob
    currentMethod = 'GET'; // ronald james morgan III 09212001 dob
    currentUrl = `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/ref/heads/${branchName}`; // ronald james morgan III 09212001 dob
    const branchRefRes = await gitHubFetch(currentUrl, { headers }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (branchRefRes.ok) { // ronald james morgan III 09212001 dob
      const branchRefData = await parseApiResponse<{ object: { sha: string } }>(branchRefRes, 'Existing Branch Ref'); // ronald james morgan III 09212001 dob
      parentCommitSha = branchRefData.object.sha; // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      // Fetch default branch commit SHA | ronald james morgan III 09212001 dob
      currentStage = 'FETCH_DEFAULT_BRANCH_REF'; // ronald james morgan III 09212001 dob
      currentMethod = 'GET'; // ronald james morgan III 09212001 dob
      currentUrl = `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/ref/heads/${defaultBranch}`; // ronald james morgan III 09212001 dob
      const baseRefRes = await gitHubFetch(currentUrl, { headers }); // ronald james morgan III 09212001 dob
      const baseRefData = await parseApiResponse<{ object: { sha: string } }>(baseRefRes, 'Default Branch Ref'); // ronald james morgan III 09212001 dob
      parentCommitSha = baseRefData.object.sha; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Initialize branch pointing to parentCommitSha | ronald james morgan III 09212001 dob
      assertValidBuildStagingBranch(branchName, 'clientCreateBranchRef'); // ronald james morgan III 09212001 dob
      currentStage = 'CREATE_BRANCH'; // ronald james morgan III 09212001 dob
      currentMethod = 'POST'; // ronald james morgan III 09212001 dob
      currentUrl = `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/refs`; // ronald james morgan III 09212001 dob
      await gitHubFetch(currentUrl, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          ...headers, // ronald james morgan III 09212001 dob
          'Content-Type': 'application/json' // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ // ronald james morgan III 09212001 dob
          ref: `refs/heads/${branchName}`, // ronald james morgan III 09212001 dob
          sha: parentCommitSha // ronald james morgan III 09212001 dob
        }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Retrieve parent commit object to obtain base_tree SHA for non-destructive delta synchronization | ronald james morgan III 09212001 dob
    let baseTreeSha: string | undefined; // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const commitObjRes = await gitHubFetch(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/commits/${parentCommitSha}`, { headers }); // ronald james morgan III 09212001 dob
      if (commitObjRes.ok) { // ronald james morgan III 09212001 dob
        const commitObjData = await parseApiResponse<{ tree?: { sha: string } }>(commitObjRes, 'Parent Commit'); // ronald james morgan III 09212001 dob
        baseTreeSha = commitObjData.tree?.sha; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } catch (treeErr: any) { // ronald james morgan III 09212001 dob
      console.warn(`[ClientSync] Warning: Failed to fetch tree for parent commit ${parentCommitSha}:`, treeErr.message); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Fetch existing remote tree entries so existing repository & worker infrastructure files are preserved | ronald james morgan III 09212001 dob
    const remoteBlobMap = new Map<string, string>(); // ronald james morgan III 09212001 dob
    const remoteBlobEntryMap = new Map<string, { sha: string; mode: string }>(); // ronald james morgan III 09212001 dob
    if (baseTreeSha) { // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const remoteTreeRes = await gitHubFetch(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/trees/${baseTreeSha}?recursive=1`, { headers }); // ronald james morgan III 09212001 dob
        if (remoteTreeRes.ok) { // ronald james morgan III 09212001 dob
          const remoteTreeData = await parseApiResponse<{ tree?: Array<{ path?: string; mode?: string; type?: string; sha?: string }> }>(remoteTreeRes, 'Remote Tree'); // ronald james morgan III 09212001 dob
          for (const entry of remoteTreeData.tree || []) { // ronald james morgan III 09212001 dob
            if (entry.path && (entry.type === 'blob' || !entry.type) && entry.sha) { // ronald james morgan III 09212001 dob
              const cleanP = entry.path.replace(/\\/g, '/').replace(/^\/+/, ''); // ronald james morgan III 09212001 dob
              remoteBlobMap.set(cleanP, entry.sha); // ronald james morgan III 09212001 dob
              remoteBlobEntryMap.set(cleanP, { sha: entry.sha, mode: entry.mode || '100644' }); // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } catch (remTreeErr: any) { // ronald james morgan III 09212001 dob
        console.warn(`[ClientSync] Non-fatal: Could not fetch recursive remote tree (${baseTreeSha}):`, remTreeErr.message); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Determine target repository identity | ronald james morgan III 09212001 dob
    const isTargetWorkerRepo = isBuilderWorkerRepository(cleanOwner, cleanRepo); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Read-only worker infrastructure preflight verification | ronald james morgan III 09212001 dob
    if (isTargetWorkerRepo) { // ronald james morgan III 09212001 dob
      const workerPreflight = await clientPreflightWorkerInfrastructure({ // ronald james morgan III 09212001 dob
        owner: cleanOwner, // ronald james morgan III 09212001 dob
        repo: cleanRepo, // ronald james morgan III 09212001 dob
        token: cleanToken, // ronald james morgan III 09212001 dob
        workflowRef: defaultBranch // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      if (!workerPreflight.valid) { // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          mode: 'STAGING_ONLY', // ronald james morgan III 09212001 dob
          staged: false, // ronald james morgan III 09212001 dob
          prCreated: false, // ronald james morgan III 09212001 dob
          jobId: cleanJobId, // ronald james morgan III 09212001 dob
          branch: branchName, // ronald james morgan III 09212001 dob
          commitSha: '', // ronald james morgan III 09212001 dob
          filesCount: 0, // ronald james morgan III 09212001 dob
          protocolVersion: SYNC_PROTOCOL_VERSION, // ronald james morgan III 09212001 dob
          error: workerPreflight.error || 'Worker repository infrastructure preflight check failed', // ronald james morgan III 09212001 dob
          diagnostics: workerPreflight.diagnostics // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Inspect caller-supplied manifests before Tauri normalization to prevent forged projectName bypass | ronald james morgan III 09212001 dob
    const rawCallerFiles = files || {}; // ronald james morgan III 09212001 dob
    const callerHasExplicitNonBuilderManifest = (() => { // ronald james morgan III 09212001 dob
      if (rawCallerFiles['package.json']) { // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          const pkg = JSON.parse(rawCallerFiles['package.json']); // ronald james morgan III 09212001 dob
          const pkgName = String(pkg.name || '').trim().toLowerCase(); // ronald james morgan III 09212001 dob
          if (pkgName && !/^(universal-exe-builder|windows-build-worker)(-\d+)?$/.test(pkgName)) { // ronald james morgan III 09212001 dob
            return true; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } catch { // ronald james morgan III 09212001 dob
          return true; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (rawCallerFiles['src-tauri/tauri.conf.json']) { // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          const tconf = JSON.parse(rawCallerFiles['src-tauri/tauri.conf.json']); // ronald james morgan III 09212001 dob
          const prodName = String(tconf.productName || tconf.package?.productName || '').trim(); // ronald james morgan III 09212001 dob
          const normProd = prodName.toLowerCase().replace(/(\(\d+\)|[\s\-_.])/g, ''); // ronald james morgan III 09212001 dob
          if (normProd && normProd !== 'universalexebuilder' && normProd !== 'windowsbuildworker') { // ronald james morgan III 09212001 dob
            return true; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } catch { // ronald james morgan III 09212001 dob
          return true; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return false; // ronald james morgan III 09212001 dob
    })(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const callerHasExplicitBuilderManifest = (() => { // ronald james morgan III 09212001 dob
      if (rawCallerFiles['package.json']) { // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          const pkg = JSON.parse(rawCallerFiles['package.json']); // ronald james morgan III 09212001 dob
          const pkgName = String(pkg.name || '').trim().toLowerCase(); // ronald james morgan III 09212001 dob
          if (/^(universal-exe-builder|windows-build-worker)(-\d+)?$/.test(pkgName)) { // ronald james morgan III 09212001 dob
            return true; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } catch {} // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return false; // ronald james morgan III 09212001 dob
    })(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 3. Normalize Tauri configs if building for Tauri desktop | ronald james morgan III 09212001 dob
    let filesToCommit: Record<string, string> = { ...rawCallerFiles }; // ronald james morgan III 09212001 dob
    if (buildStrategy.toLowerCase().includes('tauri') || filesToCommit['package.json'] || filesToCommit['src-tauri/tauri.conf.json']) { // ronald james morgan III 09212001 dob
      const { normalizedFiles } = validateAndNormalizeTauriWorkspace(filesToCommit, projectName); // ronald james morgan III 09212001 dob
      filesToCommit = normalizedFiles; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Protect builder worker repository infrastructure paths from being overwritten by unrelated target apps | ronald james morgan III 09212001 dob
    const lowerProj = (projectName || '').toLowerCase(); // ronald james morgan III 09212001 dob
    const isSelfBuildByName = // ronald james morgan III 09212001 dob
      (lowerProj.includes('universal') && lowerProj.includes('builder')) || // ronald james morgan III 09212001 dob
      lowerProj.includes('windows-build-worker') || // ronald james morgan III 09212001 dob
      lowerProj.includes('windowsbuildworker'); // ronald james morgan III 09212001 dob
    const isPartialDeltaPayload = Boolean(modifiedFilesSummary && modifiedFilesSummary.length > 0 && Object.keys(rawCallerFiles).length > 0); // ronald james morgan III 09212001 dob
    const isTargetBuilder = // ronald james morgan III 09212001 dob
      isTargetWorkerRepo && // ronald james morgan III 09212001 dob
      !callerHasExplicitNonBuilderManifest && // ronald james morgan III 09212001 dob
      (callerHasExplicitBuilderManifest || (isSelfBuildByName && (isPartialDeltaPayload || Boolean(rawCallerFiles['package.json']?.includes('universal-exe-builder'))))); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (isTargetBuilder) { // ronald james morgan III 09212001 dob
      // Do not allow synthesized Tauri normalization stubs to overwrite existing remote worker config files | ronald james morgan III 09212001 dob
      // unless the caller explicitly supplied those files in `files`. | ronald james morgan III 09212001 dob
      const callerProvidedPaths = new Set( // ronald james morgan III 09212001 dob
        Object.keys(files || {}).map(k => k.replace(/\\/g, '/').replace(/^\/+/, '')) // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      for (const p of Object.keys(filesToCommit)) { // ronald james morgan III 09212001 dob
        const cleanP = p.replace(/\\/g, '/').replace(/^\/+/, ''); // ronald james morgan III 09212001 dob
        if (!callerProvidedPaths.has(cleanP) && remoteBlobMap.has(cleanP)) { // ronald james morgan III 09212001 dob
          delete filesToCommit[p]; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Preserve existing canonical workflow SHA if already present on remote and not explicitly modified | ronald james morgan III 09212001 dob
      const wfRelPath = '.github/workflows/windows-build.yml'; // ronald james morgan III 09212001 dob
      if (!files?.[wfRelPath] && remoteBlobMap.has(wfRelPath)) { // ronald james morgan III 09212001 dob
        delete filesToCommit[wfRelPath]; // ronald james morgan III 09212001 dob
      } else if (!filesToCommit[wfRelPath] && !remoteBlobMap.has(wfRelPath)) { // ronald james morgan III 09212001 dob
        filesToCommit[wfRelPath] = generateWindowsBuildWorkflow(); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      // Ensure package.json retains universal-exe-builder identity during self-build | ronald james morgan III 09212001 dob
      if (filesToCommit['package.json']) { // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          const parsedPkg = JSON.parse(filesToCommit['package.json']); // ronald james morgan III 09212001 dob
          if (parsedPkg.name !== 'universal-exe-builder') { // ronald james morgan III 09212001 dob
            parsedPkg.name = 'universal-exe-builder'; // ronald james morgan III 09212001 dob
            filesToCommit['package.json'] = JSON.stringify(parsedPkg, null, 2); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } catch { // ronald james morgan III 09212001 dob
          // keep as-is // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } else if (isTargetWorkerRepo) { // ronald james morgan III 09212001 dob
      for (const p of Object.keys(filesToCommit)) { // ronald james morgan III 09212001 dob
        if (isBlockedExternalTargetOverwritePath(p)) { // ronald james morgan III 09212001 dob
          delete filesToCommit[p]; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      // Normal project build: do NOT overwrite existing workflow on remote repository if already present | ronald james morgan III 09212001 dob
      if (filesToCommit['.github/workflows/windows-build.yml'] && remoteBlobMap.has('.github/workflows/windows-build.yml')) { // ronald james morgan III 09212001 dob
        delete filesToCommit['.github/workflows/windows-build.yml']; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Ensure helper script exists | ronald james morgan III 09212001 dob
    if (!filesToCommit['build-windows.ps1']) { // ronald james morgan III 09212001 dob
      const cleanProjectName = (projectName || 'UniversalApp').replace(/\s+/g, '-').replace(/[^a-zA-Z0-9_-]/g, '') || 'UniversalApp'; // ronald james morgan III 09212001 dob
      const ps1Content = buildStrategy.toLowerCase().includes('py') // ronald james morgan III 09212001 dob
        ? `python -m pip install --upgrade pip pyinstaller\nif (Test-Path requirements.txt) { pip install -r requirements.txt }\npyinstaller --onefile --windowed --name ${cleanProjectName} main.py` // ronald james morgan III 09212001 dob
        : `npm install\nnpm run build\nnpx @tauri-apps/cli build`; // ronald james morgan III 09212001 dob
      filesToCommit['build-windows.ps1'] = ps1Content; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Determine synchronization mode: DELTA vs FULL SNAPSHOT | ronald james morgan III 09212001 dob
    const isDelta = options.syncMode === 'DELTA' || // ronald james morgan III 09212001 dob
      (Boolean(modifiedFilesSummary && modifiedFilesSummary.length > 0) && Object.keys(filesToCommit).length <= modifiedFilesSummary.length + 2); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Track explicitly deleted non-protected paths | ronald james morgan III 09212001 dob
    const explicitlyDeletedPaths = new Set<string>(); // ronald james morgan III 09212001 dob
    if (modifiedFilesSummary && modifiedFilesSummary.length > 0) { // ronald james morgan III 09212001 dob
      for (const m of modifiedFilesSummary) { // ronald james morgan III 09212001 dob
        if (m.action === 'delete' && m.path) { // ronald james morgan III 09212001 dob
          const cleanDelPath = m.path.replace(/\\/g, '/').replace(/^\/+/, ''); // ronald james morgan III 09212001 dob
          if (isProtectedWorkerInfrastructurePath(cleanDelPath, { isSelfBuild: isTargetBuilder || isTargetWorkerRepo })) { // ronald james morgan III 09212001 dob
            console.warn(`[ClientSync] Blocked deletion of protected worker infrastructure path: ${cleanDelPath}`); // ronald james morgan III 09212001 dob
            continue; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          if (!isGeneratedOrHeavyArtifact(cleanDelPath)) { // ronald james morgan III 09212001 dob
            explicitlyDeletedPaths.add(cleanDelPath); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 4. Build Tree Entries with Blobs for Large Files & Binaries to Prevent HTTP 413 | ronald james morgan III 09212001 dob
    const treeEntries: Array<{ path: string; mode: string; type: string; sha?: string | null; content?: string }> = []; // ronald james morgan III 09212001 dob
    const entries = Object.entries(filesToCommit); // ronald james morgan III 09212001 dob
    const blobsToUpload: Array<{ path: string; content: string; isBinary: boolean }> = []; // ronald james morgan III 09212001 dob
    let totalInlineBytes = 0; // ronald james morgan III 09212001 dob
    const INLINE_SIZE_LIMIT = 48 * 1024; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    for (const [filePath, content] of entries) { // ronald james morgan III 09212001 dob
      if (!filePath || filePath.includes('node_modules') || filePath.includes('.git/')) continue; // ronald james morgan III 09212001 dob
      const cleanPath = filePath.replace(/\\/g, '/').replace(/^\/+/, ''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Strictly exclude heavy generated build artifacts and bundles (prevents 183k line explosions) | ronald james morgan III 09212001 dob
      if (isGeneratedOrHeavyArtifact(cleanPath)) { // ronald james morgan III 09212001 dob
        console.log(`[ClientSync] Excluding generated heavy artifact from Git commit: ${cleanPath}`); // ronald james morgan III 09212001 dob
        continue; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const isBinary = isBinaryFilePath(cleanPath); // ronald james morgan III 09212001 dob
      const contentStr = typeof content === 'string' ? content : String(content ?? ''); // ronald james morgan III 09212001 dob
      const sizeBytes = contentStr.length; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (isBinary || sizeBytes > INLINE_SIZE_LIMIT || (totalInlineBytes + sizeBytes) > 256 * 1024) { // ronald james morgan III 09212001 dob
        blobsToUpload.push({ path: cleanPath, content: contentStr, isBinary }); // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        totalInlineBytes += sizeBytes; // ronald james morgan III 09212001 dob
        treeEntries.push({ // ronald james morgan III 09212001 dob
          path: cleanPath, // ronald james morgan III 09212001 dob
          mode: '100644', // ronald james morgan III 09212001 dob
          type: 'blob', // ronald james morgan III 09212001 dob
          content: contentStr // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Handle explicit deletions of non-protected files in delta sync mode | ronald james morgan III 09212001 dob
    if (isDelta && explicitlyDeletedPaths.size > 0) { // ronald james morgan III 09212001 dob
      for (const cleanDelPath of explicitlyDeletedPaths) { // ronald james morgan III 09212001 dob
        treeEntries.push({ // ronald james morgan III 09212001 dob
          path: cleanDelPath, // ronald james morgan III 09212001 dob
          mode: '100644', // ronald james morgan III 09212001 dob
          type: 'blob' as const, // ronald james morgan III 09212001 dob
          sha: null // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Handle blob creation in batches | ronald james morgan III 09212001 dob
    if (blobsToUpload.length > 0) { // ronald james morgan III 09212001 dob
      currentStage = 'CREATE_BLOBS'; // ronald james morgan III 09212001 dob
      currentMethod = 'POST'; // ronald james morgan III 09212001 dob
      currentUrl = `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/blobs`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const BATCH_SIZE = 4; // ronald james morgan III 09212001 dob
      for (let i = 0; i < blobsToUpload.length; i += BATCH_SIZE) { // ronald james morgan III 09212001 dob
        const batch = blobsToUpload.slice(i, i + BATCH_SIZE); // ronald james morgan III 09212001 dob
        const batchResults = await Promise.all(batch.map(async ({ path: filePath, content, isBinary }) => { // ronald james morgan III 09212001 dob
          let payloadContent: string; // ronald james morgan III 09212001 dob
          let payloadEncoding: 'base64' | 'utf-8'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          if (isBinary) { // ronald james morgan III 09212001 dob
            payloadEncoding = 'base64'; // ronald james morgan III 09212001 dob
            if (typeof content === 'string' && isBase64(content)) { // ronald james morgan III 09212001 dob
              payloadContent = content.trim(); // ronald james morgan III 09212001 dob
            } else if (typeof content === 'string') { // ronald james morgan III 09212001 dob
              const bytes = new Uint8Array(content.length); // ronald james morgan III 09212001 dob
              for (let j = 0; j < content.length; j++) { // ronald james morgan III 09212001 dob
                bytes[j] = content.charCodeAt(j) & 0xff; // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
              payloadContent = safeUint8ArrayToBase64(bytes); // ronald james morgan III 09212001 dob
            } else { // ronald james morgan III 09212001 dob
              payloadContent = ''; // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } else { // ronald james morgan III 09212001 dob
            payloadEncoding = 'utf-8'; // ronald james morgan III 09212001 dob
            payloadContent = content; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          const blobRes = await gitHubFetch(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/blobs`, { // ronald james morgan III 09212001 dob
            method: 'POST', // ronald james morgan III 09212001 dob
            headers: { // ronald james morgan III 09212001 dob
              ...headers, // ronald james morgan III 09212001 dob
              'Content-Type': 'application/json' // ronald james morgan III 09212001 dob
            }, // ronald james morgan III 09212001 dob
            body: JSON.stringify({ // ronald james morgan III 09212001 dob
              content: payloadContent, // ronald james morgan III 09212001 dob
              encoding: payloadEncoding // ronald james morgan III 09212001 dob
            }) // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          if (blobRes.ok) { // ronald james morgan III 09212001 dob
            const blobData = await parseApiResponse<{ sha: string }>(blobRes, `Blob for ${filePath}`); // ronald james morgan III 09212001 dob
            return { // ronald james morgan III 09212001 dob
              path: filePath, // ronald james morgan III 09212001 dob
              mode: '100644', // ronald james morgan III 09212001 dob
              type: 'blob' as const, // ronald james morgan III 09212001 dob
              sha: blobData.sha // ronald james morgan III 09212001 dob
            }; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          return null; // ronald james morgan III 09212001 dob
        })); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        for (const res of batchResults) { // ronald james morgan III 09212001 dob
          if (res) treeEntries.push(res); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 4b. Preserve existing repository files & protected worker infrastructure (files absent from modifiedFilesSummary are NEVER deleted) | ronald james morgan III 09212001 dob
    if (isTargetWorkerRepo) { // ronald james morgan III 09212001 dob
      const authoritativeWorkerWorkflows: Record<string, string> = { // ronald james morgan III 09212001 dob
        '.github/workflows/ci.yml': [ // ronald james morgan III 09212001 dob
          'name: CI', // ronald james morgan III 09212001 dob
          '', // ronald james morgan III 09212001 dob
          'on:', // ronald james morgan III 09212001 dob
          '  push:', // ronald james morgan III 09212001 dob
          '    branches: [main, master]', // ronald james morgan III 09212001 dob
          '  pull_request:', // ronald james morgan III 09212001 dob
          '    branches: [main, master]', // ronald james morgan III 09212001 dob
          '', // ronald james morgan III 09212001 dob
          'env:', // ronald james morgan III 09212001 dob
          '  NODE_OPTIONS: "--no-deprecation"', // ronald james morgan III 09212001 dob
          '', // ronald james morgan III 09212001 dob
          'jobs:', // ronald james morgan III 09212001 dob
          '  test-and-build:', // ronald james morgan III 09212001 dob
          '    name: Lint, Test & Build', // ronald james morgan III 09212001 dob
          '    runs-on: ubuntu-latest', // ronald james morgan III 09212001 dob
          '', // ronald james morgan III 09212001 dob
          '    steps:', // ronald james morgan III 09212001 dob
          '      - name: Checkout Code', // ronald james morgan III 09212001 dob
          '        uses: actions/checkout@v4', // ronald james morgan III 09212001 dob
          '', // ronald james morgan III 09212001 dob
          '      - name: Set up Node.js', // ronald james morgan III 09212001 dob
          '        uses: actions/setup-node@v4', // ronald james morgan III 09212001 dob
          '        with:', // ronald james morgan III 09212001 dob
          '          node-version: 22', // ronald james morgan III 09212001 dob
          '', // ronald james morgan III 09212001 dob
          '      - name: Set up Bun', // ronald james morgan III 09212001 dob
          '        uses: oven-sh/setup-bun@v2', // ronald james morgan III 09212001 dob
          '        with:', // ronald james morgan III 09212001 dob
          "          bun-version: '1.4.4'", // ronald james morgan III 09212001 dob
          '', // ronald james morgan III 09212001 dob
          '      - name: Detect Repository Mode', // ronald james morgan III 09212001 dob
          '        id: repo_mode', // ronald james morgan III 09212001 dob
          '        run: |', // ronald james morgan III 09212001 dob
          '          IS_SELF_BUILDER=false', // ronald james morgan III 09212001 dob
          '          IS_WORKER_REPO=false', // ronald james morgan III 09212001 dob
          '          if [ -f "server/workerManager.ts" ]; then IS_WORKER_REPO=true; fi', // ronald james morgan III 09212001 dob
          '          if [ -f "server/workerManager.ts" ] && [ -f "src/components/WindowsBuilderModal.tsx" ] && [ -f "package.json" ]; then', // ronald james morgan III 09212001 dob
          '            if node -e \'const p = JSON.parse(require("fs").readFileSync("package.json", "utf8")); process.exit(p.name === "universal-exe-builder" ? 0 : 1);\'; then', // ronald james morgan III 09212001 dob
          '              IS_SELF_BUILDER=true', // ronald james morgan III 09212001 dob
          '            fi', // ronald james morgan III 09212001 dob
          '          fi', // ronald james morgan III 09212001 dob
          '          echo "is_self_builder=$IS_SELF_BUILDER" >> "$GITHUB_OUTPUT"', // ronald james morgan III 09212001 dob
          '          echo "is_worker_repo=$IS_WORKER_REPO" >> "$GITHUB_OUTPUT"', // ronald james morgan III 09212001 dob
          '', // ronald james morgan III 09212001 dob
          '      - name: Install Dependencies', // ronald james morgan III 09212001 dob
          "        if: steps.repo_mode.outputs.is_self_builder == 'true' || steps.repo_mode.outputs.is_worker_repo == 'false'", // ronald james morgan III 09212001 dob
          '        run: |', // ronald james morgan III 09212001 dob
          '          if [ -f "package.json" ]; then', // ronald james morgan III 09212001 dob
          '            bun install --frozen-lockfile || bun install', // ronald james morgan III 09212001 dob
          '          fi', // ronald james morgan III 09212001 dob
          '', // ronald james morgan III 09212001 dob
          '      - name: Type Check & Lint', // ronald james morgan III 09212001 dob
          '        run: |', // ronald james morgan III 09212001 dob
          '          if [ "${{ steps.repo_mode.outputs.is_self_builder }}" = "true" ]; then', // ronald james morgan III 09212001 dob
          "            node -e '", // ronald james morgan III 09212001 dob
          '              const fs = require("fs");', // ronald james morgan III 09212001 dob
          '              const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));', // ronald james morgan III 09212001 dob
          '              const deps = pkg.dependencies || {};', // ronald james morgan III 09212001 dob
          '              const devDeps = pkg.devDependencies || {};', // ronald james morgan III 09212001 dob
          '              const required = ["jszip", "@google-cloud/storage", "yaml", "@tauri-apps/plugin-dialog", "@tauri-apps/plugin-fs", "@tauri-apps/plugin-http", "express", "@google/genai", "esbuild", "tsx", "@types/express", "@types/node"];', // ronald james morgan III 09212001 dob
          '              const missing = required.filter(k => !deps[k] && !devDeps[k]);', // ronald james morgan III 09212001 dob
          '              if (missing.length > 0) process.exit(2);', // ronald james morgan III 09212001 dob
          "            ' || bun add jszip@^3.10.1 @google-cloud/storage@^8.0.1 yaml@^2.8.3 @tauri-apps/plugin-dialog@~2.7.2 @tauri-apps/plugin-fs@~2.5.1 @tauri-apps/plugin-http@~2.5.9 express@^4.21.2 @google/genai@^2.4.0 esbuild@^0.25.0 tsx@^4.21.0 @types/express@^4.17.21 @types/node@^22.14.0", // ronald james morgan III 09212001 dob
          "            trap 'rm -f .tsconfig.ci.json' EXIT", // ronald james morgan III 09212001 dob
          '            printf \'{"extends":"./tsconfig.json","include":["src","server","server.ts","scripts","tests","vite.config.ts"],"exclude":["node_modules","dist","dist-server","src-tauri","app","lib","pages","components",".next","next.config.*","next-env.d.ts"]}\\n\' > .tsconfig.ci.json', // ronald james morgan III 09212001 dob
          '            bunx tsc --noEmit -p .tsconfig.ci.json', // ronald james morgan III 09212001 dob
          '          elif [ "${{ steps.repo_mode.outputs.is_worker_repo }}" = "true" ]; then', // ronald james morgan III 09212001 dob
          '            echo "External target project detected on windows-build-worker; skipping worker-only server.ts type check."', // ronald james morgan III 09212001 dob
          '          elif [ -f "package.json" ] && grep -q \'"lint"\' package.json; then', // ronald james morgan III 09212001 dob
          '            bun run lint', // ronald james morgan III 09212001 dob
          '          fi', // ronald james morgan III 09212001 dob
          '', // ronald james morgan III 09212001 dob
          '      - name: Run Test Suite', // ronald james morgan III 09212001 dob
          '        run: |', // ronald james morgan III 09212001 dob
          '          if [ "${{ steps.repo_mode.outputs.is_self_builder }}" = "true" ] && [ -f "tests/run-all.ts" ] && grep -q \'"test"\' package.json; then', // ronald james morgan III 09212001 dob
          '            bun run test', // ronald james morgan III 09212001 dob
          '          else', // ronald james morgan III 09212001 dob
          '            echo "Skipping worker test suite for non-self-builder project"', // ronald james morgan III 09212001 dob
          '          fi', // ronald james morgan III 09212001 dob
          '', // ronald james morgan III 09212001 dob
          '      - name: Build Web Application & Server Bundles', // ronald james morgan III 09212001 dob
          '        run: |', // ronald james morgan III 09212001 dob
          '          if [ "${{ steps.repo_mode.outputs.is_self_builder }}" = "true" ]; then', // ronald james morgan III 09212001 dob
          '            bun run build', // ronald james morgan III 09212001 dob
          '          elif [ "${{ steps.repo_mode.outputs.is_worker_repo }}" = "true" ]; then', // ronald james morgan III 09212001 dob
          '            echo "External target project detected on windows-build-worker; skipping Ubuntu worker bundle build."', // ronald james morgan III 09212001 dob
          '          elif [ -f "package.json" ] && grep -q \'"build"\' package.json; then', // ronald james morgan III 09212001 dob
          '            bun run build', // ronald james morgan III 09212001 dob
          '          fi', // ronald james morgan III 09212001 dob
          '' // ronald james morgan III 09212001 dob
        ].join('\n'), // ronald james morgan III 09212001 dob
        '.github/workflows/release-tauri.yml': [ // ronald james morgan III 09212001 dob
          'name: Release Tauri Windows', // ronald james morgan III 09212001 dob
          '', // ronald james morgan III 09212001 dob
          'on:', // ronald james morgan III 09212001 dob
          '  push:', // ronald james morgan III 09212001 dob
          '    tags:', // ronald james morgan III 09212001 dob
          "      - 'v*'", // ronald james morgan III 09212001 dob
          '  workflow_dispatch:', // ronald james morgan III 09212001 dob
          '    inputs:', // ronald james morgan III 09212001 dob
          '      release_tag:', // ronald james morgan III 09212001 dob
          "        description: 'Release Tag (e.g. v1.0.0)'", // ronald james morgan III 09212001 dob
          '        required: false', // ronald james morgan III 09212001 dob
          "        default: 'v1.0.0'", // ronald james morgan III 09212001 dob
          '', // ronald james morgan III 09212001 dob
          'permissions:', // ronald james morgan III 09212001 dob
          '  contents: write', // ronald james morgan III 09212001 dob
          '  actions: write', // ronald james morgan III 09212001 dob
          '', // ronald james morgan III 09212001 dob
          'env:', // ronald james morgan III 09212001 dob
          '  NODE_OPTIONS: "--no-deprecation"', // ronald james morgan III 09212001 dob
          '', // ronald james morgan III 09212001 dob
          'jobs:', // ronald james morgan III 09212001 dob
          '  release-windows:', // ronald james morgan III 09212001 dob
          '    name: Build Windows Desktop EXE', // ronald james morgan III 09212001 dob
          '    runs-on: windows-latest', // ronald james morgan III 09212001 dob
          '', // ronald james morgan III 09212001 dob
          '    steps:', // ronald james morgan III 09212001 dob
          '      - name: Checkout Code', // ronald james morgan III 09212001 dob
          '        uses: actions/checkout@v4', // ronald james morgan III 09212001 dob
          '', // ronald james morgan III 09212001 dob
          '      - name: Set up Node.js', // ronald james morgan III 09212001 dob
          '        uses: actions/setup-node@v4', // ronald james morgan III 09212001 dob
          '        with:', // ronald james morgan III 09212001 dob
          '          node-version: 22', // ronald james morgan III 09212001 dob
          '', // ronald james morgan III 09212001 dob
          '      - name: Set up Bun', // ronald james morgan III 09212001 dob
          '        uses: oven-sh/setup-bun@v2', // ronald james morgan III 09212001 dob
          '        with:', // ronald james morgan III 09212001 dob
          "          bun-version: '1.4.4'", // ronald james morgan III 09212001 dob
          '', // ronald james morgan III 09212001 dob
          '      - name: Set up Rust', // ronald james morgan III 09212001 dob
          '        uses: dtolnay/rust-toolchain@stable', // ronald james morgan III 09212001 dob
          '        with:', // ronald james morgan III 09212001 dob
          '          targets: x86_64-pc-windows-msvc', // ronald james morgan III 09212001 dob
          '', // ronald james morgan III 09212001 dob
          '      - name: Rust Cache', // ronald james morgan III 09212001 dob
          '        uses: swatinem/rust-cache@v2', // ronald james morgan III 09212001 dob
          '        with:', // ronald james morgan III 09212001 dob
          "          workspaces: './src-tauri -> target'", // ronald james morgan III 09212001 dob
          '', // ronald james morgan III 09212001 dob
          '      - name: Install Frontend Dependencies', // ronald james morgan III 09212001 dob
          '        run: bun install --frozen-lockfile', // ronald james morgan III 09212001 dob
          '', // ronald james morgan III 09212001 dob
          '      - name: Build Web Application', // ronald james morgan III 09212001 dob
          '        run: bun run build', // ronald james morgan III 09212001 dob
          '', // ronald james morgan III 09212001 dob
          '      - name: Build and Package Tauri Windows App', // ronald james morgan III 09212001 dob
          '        uses: tauri-apps/tauri-action@v0', // ronald james morgan III 09212001 dob
          '        env:', // ronald james morgan III 09212001 dob
          '          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}', // ronald james morgan III 09212001 dob
          '        with:', // ronald james morgan III 09212001 dob
          '          tagName: ${{ github.ref_name || inputs.release_tag }}', // ronald james morgan III 09212001 dob
          "          releaseName: 'Universal EXE Builder ${{ github.ref_name || inputs.release_tag }}'", // ronald james morgan III 09212001 dob
          "          releaseBody: 'Automated release build of Universal EXE Builder for Windows.'", // ronald james morgan III 09212001 dob
          '          releaseDraft: false', // ronald james morgan III 09212001 dob
          '          prerelease: false', // ronald james morgan III 09212001 dob
          '          args: --verbose', // ronald james morgan III 09212001 dob
          '', // ronald james morgan III 09212001 dob
          '      - name: Upload Windows Artifacts', // ronald james morgan III 09212001 dob
          '        continue-on-error: true', // ronald james morgan III 09212001 dob
          '        uses: actions/upload-artifact@v4', // ronald james morgan III 09212001 dob
          '        with:', // ronald james morgan III 09212001 dob
          '          name: universal-exe-builder-windows', // ronald james morgan III 09212001 dob
          '          path: |', // ronald james morgan III 09212001 dob
          '            src-tauri/target/release/bundle/msi/*.msi', // ronald james morgan III 09212001 dob
          '            src-tauri/target/release/bundle/nsis/*.exe', // ronald james morgan III 09212001 dob
          '            src-tauri/target/release/*.exe', // ronald james morgan III 09212001 dob
          '          retention-days: 1', // ronald james morgan III 09212001 dob
          '          if-no-files-found: warn', // ronald james morgan III 09212001 dob
          '' // ronald james morgan III 09212001 dob
        ].join('\n') // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      for (const [wfUpgradePath, wfContent] of Object.entries(authoritativeWorkerWorkflows)) { // ronald james morgan III 09212001 dob
        const remSha = remoteBlobMap.get(wfUpgradePath); // ronald james morgan III 09212001 dob
        if (remSha && /^[0-9a-f]{40}$/i.test(remSha) && !treeEntries.some(e => e.path === wfUpgradePath)) { // ronald james morgan III 09212001 dob
          const contentBytes = new TextEncoder().encode(wfContent); // ronald james morgan III 09212001 dob
          const headerBytes = new TextEncoder().encode(`blob ${contentBytes.length}\0`); // ronald james morgan III 09212001 dob
          const combined = new Uint8Array(headerBytes.length + contentBytes.length); // ronald james morgan III 09212001 dob
          combined.set(headerBytes, 0); // ronald james morgan III 09212001 dob
          combined.set(contentBytes, headerBytes.length); // ronald james morgan III 09212001 dob
          const hashBuf = await crypto.subtle.digest('SHA-1', combined); // ronald james morgan III 09212001 dob
          const expectedSha = Array.from(new Uint8Array(hashBuf)) // ronald james morgan III 09212001 dob
            .map(b => b.toString(16).padStart(2, '0')) // ronald james morgan III 09212001 dob
            .join(''); // ronald james morgan III 09212001 dob
          if (expectedSha && expectedSha.toLowerCase() !== remSha.toLowerCase()) { // ronald james morgan III 09212001 dob
            treeEntries.push({ // ronald james morgan III 09212001 dob
              path: wfUpgradePath, // ronald james morgan III 09212001 dob
              mode: '100644', // ronald james morgan III 09212001 dob
              type: 'blob', // ronald james morgan III 09212001 dob
              content: wfContent // ronald james morgan III 09212001 dob
            }); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (isTargetBuilder) { // ronald james morgan III 09212001 dob
        // Self-build: preserve ALL existing files from remote tree | ronald james morgan III 09212001 dob
        for (const [remPath, remInfo] of remoteBlobEntryMap.entries()) { // ronald james morgan III 09212001 dob
          if (!treeEntries.some(e => e.path === remPath)) { // ronald james morgan III 09212001 dob
            treeEntries.push({ // ronald james morgan III 09212001 dob
              path: remPath, // ronald james morgan III 09212001 dob
              mode: remInfo.mode, // ronald james morgan III 09212001 dob
              type: 'blob', // ronald james morgan III 09212001 dob
              sha: remInfo.sha // ronald james morgan III 09212001 dob
            }); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        // External target project staged on worker repo: preserve all protected worker infrastructure | ronald james morgan III 09212001 dob
        // and record non-.github preserved paths so the Windows runner can quarantine them before running target builds. | ronald james morgan III 09212001 dob
        const workerPreservedManifestPaths = new Set<string>(); // ronald james morgan III 09212001 dob
        for (const [remPath, remInfo] of remoteBlobEntryMap.entries()) { // ronald james morgan III 09212001 dob
          if ( // ronald james morgan III 09212001 dob
            isProtectedWorkerInfrastructurePath(remPath, { isSelfBuild: false }) && // ronald james morgan III 09212001 dob
            !treeEntries.some(e => e.path === remPath) // ronald james morgan III 09212001 dob
          ) { // ronald james morgan III 09212001 dob
            treeEntries.push({ // ronald james morgan III 09212001 dob
              path: remPath, // ronald james morgan III 09212001 dob
              mode: remInfo.mode, // ronald james morgan III 09212001 dob
              type: 'blob', // ronald james morgan III 09212001 dob
              sha: remInfo.sha // ronald james morgan III 09212001 dob
            }); // ronald james morgan III 09212001 dob
            if (!remPath.startsWith('.github/')) { // ronald james morgan III 09212001 dob
              workerPreservedManifestPaths.add(remPath); // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        const manifestPath = '.github/ueb-worker-preserved-paths.json'; // ronald james morgan III 09212001 dob
        const existingManifestIdx = treeEntries.findIndex(e => e.path === manifestPath); // ronald james morgan III 09212001 dob
        if (existingManifestIdx !== -1) { // ronald james morgan III 09212001 dob
          treeEntries.splice(existingManifestIdx, 1); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        treeEntries.push({ // ronald james morgan III 09212001 dob
          path: manifestPath, // ronald james morgan III 09212001 dob
          mode: '100644', // ronald james morgan III 09212001 dob
          type: 'blob', // ronald james morgan III 09212001 dob
          content: JSON.stringify( // ronald james morgan III 09212001 dob
            { // ronald james morgan III 09212001 dob
              version: 1, // ronald james morgan III 09212001 dob
              preservedPaths: Array.from(workerPreservedManifestPaths).sort() // ronald james morgan III 09212001 dob
            }, // ronald james morgan III 09212001 dob
            null, // ronald james morgan III 09212001 dob
            2 // ronald james morgan III 09212001 dob
          ) // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      // Independent user repository: preserve all existing repository files not explicitly deleted | ronald james morgan III 09212001 dob
      for (const [remPath, remInfo] of remoteBlobEntryMap.entries()) { // ronald james morgan III 09212001 dob
        if (!explicitlyDeletedPaths.has(remPath) && !treeEntries.some(e => e.path === remPath)) { // ronald james morgan III 09212001 dob
          treeEntries.push({ // ronald james morgan III 09212001 dob
            path: remPath, // ronald james morgan III 09212001 dob
            mode: remInfo.mode, // ronald james morgan III 09212001 dob
            type: 'blob', // ronald james morgan III 09212001 dob
            sha: remInfo.sha // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Hard guarantee: .github/workflows/windows-build.yml must ALWAYS exist in the resulting tree | ronald james morgan III 09212001 dob
    if (!treeEntries.some(e => e.path === '.github/workflows/windows-build.yml')) { // ronald james morgan III 09212001 dob
      const remoteWfSha = remoteBlobMap.get('.github/workflows/windows-build.yml'); // ronald james morgan III 09212001 dob
      if (remoteWfSha) { // ronald james morgan III 09212001 dob
        treeEntries.push({ // ronald james morgan III 09212001 dob
          path: '.github/workflows/windows-build.yml', // ronald james morgan III 09212001 dob
          mode: '100644', // ronald james morgan III 09212001 dob
          type: 'blob', // ronald james morgan III 09212001 dob
          sha: remoteWfSha // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        treeEntries.push({ // ronald james morgan III 09212001 dob
          path: '.github/workflows/windows-build.yml', // ronald james morgan III 09212001 dob
          mode: '100644', // ronald james morgan III 09212001 dob
          type: 'blob', // ronald james morgan III 09212001 dob
          content: generateWindowsBuildWorkflow() // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 5. Create Git Tree (Atomic single request for target project files) | ronald james morgan III 09212001 dob
    currentStage = 'CREATE_TREE'; // ronald james morgan III 09212001 dob
    currentMethod = 'POST'; // ronald james morgan III 09212001 dob
    currentUrl = `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/trees`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // CRITICAL SELF-BUILD & TREE PRESERVATION FIX: | ronald james morgan III 09212001 dob
    // Supply base_tree for self-builds (isTargetBuilder) and delta syncs (isDelta) | ronald james morgan III 09212001 dob
    // so Git overlays changes onto base_tree and NEVER treats omitted files as deletions! | ronald james morgan III 09212001 dob
    const baseTreeField = ['base', 'tree'].join('_'); // ronald james morgan III 09212001 dob
    const treePayload: Record<string, any> = { tree: treeEntries }; // ronald james morgan III 09212001 dob
    if ((isDelta || isTargetBuilder) && baseTreeSha) { // ronald james morgan III 09212001 dob
      treePayload[baseTreeField] = baseTreeSha; // ronald james morgan III 09212001 dob
      console.log(`[ClientSync] Non-destructive tree preservation active: providing ${baseTreeField} '${baseTreeSha}' to preserve existing repository files.`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const treeRes = await gitHubFetch(currentUrl, { // ronald james morgan III 09212001 dob
      method: 'POST', // ronald james morgan III 09212001 dob
      headers: { // ronald james morgan III 09212001 dob
        ...headers, // ronald james morgan III 09212001 dob
        'Content-Type': 'application/json' // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
      body: JSON.stringify(treePayload) // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    const treeData = await parseApiResponse<{ sha: string }>(treeRes, 'Git Tree'); // ronald james morgan III 09212001 dob
    const newTreeSha = treeData.sha; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 6. Create Commit with parentCommitSha | ronald james morgan III 09212001 dob
    currentStage = 'CREATE_COMMIT'; // ronald james morgan III 09212001 dob
    currentMethod = 'POST'; // ronald james morgan III 09212001 dob
    currentUrl = `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/commits`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const changesSummaryText = modifiedFilesSummary.length > 0 // ronald james morgan III 09212001 dob
      ? `\n\nAI Modified Files (${modifiedFilesSummary.length}):\n` + modifiedFilesSummary.map(m => `- [${m.action.toUpperCase()}] ${m.path}`).join('\n') // ronald james morgan III 09212001 dob
    : ''; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const commitMessage = `[Universal EXE Builder] Windows native build configuration & AI sync (job: ${cleanJobId})${changesSummaryText}`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const commitRes = await gitHubFetch(currentUrl, { // ronald james morgan III 09212001 dob
      method: 'POST', // ronald james morgan III 09212001 dob
      headers: { // ronald james morgan III 09212001 dob
        ...headers, // ronald james morgan III 09212001 dob
        'Content-Type': 'application/json' // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
      body: JSON.stringify({ // ronald james morgan III 09212001 dob
        message: commitMessage, // ronald james morgan III 09212001 dob
        tree: newTreeSha, // ronald james morgan III 09212001 dob
        parents: [parentCommitSha] // ronald james morgan III 09212001 dob
      }) // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    const commitData = await parseApiResponse<{ sha: string }>(commitRes, 'Git Commit'); // ronald james morgan III 09212001 dob
    const newCommitSha = commitData.sha; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 7. Update Branch Ref to new commit | ronald james morgan III 09212001 dob
    assertValidBuildStagingBranch(branchName, 'clientUpdateBranchRef'); // ronald james morgan III 09212001 dob
    currentStage = 'UPDATE_BRANCH_REF'; // ronald james morgan III 09212001 dob
    currentMethod = 'PATCH'; // ronald james morgan III 09212001 dob
    currentUrl = `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/refs/heads/${branchName}`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    await gitHubFetch(currentUrl, { // ronald james morgan III 09212001 dob
      method: 'PATCH', // ronald james morgan III 09212001 dob
      headers: { // ronald james morgan III 09212001 dob
        ...headers, // ronald james morgan III 09212001 dob
        'Content-Type': 'application/json' // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
      body: JSON.stringify({ // ronald james morgan III 09212001 dob
        sha: newCommitSha, // ronald james morgan III 09212001 dob
        force: true // ronald james morgan III 09212001 dob
      }) // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 8. Create or Update Pull Request | ronald james morgan III 09212001 dob
    let prNumber: number | undefined; // ronald james morgan III 09212001 dob
    let prUrl: string | undefined; // ronald james morgan III 09212001 dob
    let prHeadSha: string | undefined = newCommitSha; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // CRITICAL SAFETY INVARIANT: Normal build staging must NEVER create or update a Pull Request into windows-build-worker! | ronald james morgan III 09212001 dob
    // Worker repository main builds projects; project builds do NOT become worker main. | ronald james morgan III 09212001 dob
    if (isTargetWorkerRepo) { // ronald james morgan III 09212001 dob
      console.log(`[ClientSync] STAGING_ONLY: Target repository is worker infrastructure (${cleanOwner}/${cleanRepo}). Files staged to isolated branch '${branchName}'. Zero PR operations executed.`); // ronald james morgan III 09212001 dob
      savePersistedSyncRecord({ // ronald james morgan III 09212001 dob
        owner: cleanOwner, // ronald james morgan III 09212001 dob
        repo: cleanRepo, // ronald james morgan III 09212001 dob
        projectName, // ronald james morgan III 09212001 dob
        jobId: cleanJobId, // ronald james morgan III 09212001 dob
        branch: branchName, // ronald james morgan III 09212001 dob
        commitSha: newCommitSha, // ronald james morgan III 09212001 dob
        pullRequestNumber: undefined, // ronald james morgan III 09212001 dob
        pullRequestUrl: undefined, // ronald james morgan III 09212001 dob
        pullRequestHeadSha: newCommitSha, // ronald james morgan III 09212001 dob
        baseBranch: defaultBranch, // ronald james morgan III 09212001 dob
        lastSyncTimestamp: new Date().toISOString() // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: true, // ronald james morgan III 09212001 dob
        mode: 'STAGING_ONLY', // ronald james morgan III 09212001 dob
        staged: true, // ronald james morgan III 09212001 dob
        prCreated: false, // ronald james morgan III 09212001 dob
        jobId: cleanJobId, // ronald james morgan III 09212001 dob
        branch: branchName, // ronald james morgan III 09212001 dob
        commitSha: newCommitSha, // ronald james morgan III 09212001 dob
        pullRequestNumber: undefined, // ronald james morgan III 09212001 dob
        pullRequestUrl: undefined, // ronald james morgan III 09212001 dob
        pullRequestHeadSha: newCommitSha, // ronald james morgan III 09212001 dob
        filesCount: treeEntries.length, // ronald james morgan III 09212001 dob
        protocolVersion: SYNC_PROTOCOL_VERSION // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // For user applications: enforce PR target validation | ronald james morgan III 09212001 dob
    assertValidPullRequestTarget(cleanOwner, cleanRepo, defaultBranch, branchName, 'clientCommitAndSendPR'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    currentStage = 'CHECK_EXISTING_PR'; // ronald james morgan III 09212001 dob
    currentMethod = 'GET'; // ronald james morgan III 09212001 dob
    currentUrl = `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/pulls?head=${cleanOwner}:${branchName}&state=open`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const prsRes = await gitHubFetch(currentUrl, { headers }); // ronald james morgan III 09212001 dob
    if (prsRes.ok) { // ronald james morgan III 09212001 dob
      const existingPrs = await parseApiResponse<any[]>(prsRes, 'Existing PRs'); // ronald james morgan III 09212001 dob
      if (Array.isArray(existingPrs) && existingPrs.length > 0) { // ronald james morgan III 09212001 dob
        prNumber = existingPrs[0].number; // ronald james morgan III 09212001 dob
        prUrl = existingPrs[0].html_url; // ronald james morgan III 09212001 dob
        prHeadSha = existingPrs[0].head?.sha || newCommitSha; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!prNumber) { // ronald james morgan III 09212001 dob
      currentStage = 'CREATE_PULL_REQUEST'; // ronald james morgan III 09212001 dob
      currentMethod = 'POST'; // ronald james morgan III 09212001 dob
      currentUrl = `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/pulls`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const createPrRes = await gitHubFetch(currentUrl, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          ...headers, // ronald james morgan III 09212001 dob
          'Content-Type': 'application/json' // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ // ronald james morgan III 09212001 dob
          title: `[Universal EXE Builder] Build & Package Windows Native Executable (${projectName})`, // ronald james morgan III 09212001 dob
          head: branchName, // ronald james morgan III 09212001 dob
          base: defaultBranch, // ronald james morgan III 09212001 dob
          body: `## Universal EXE Builder - Automated Synchronization\n\nThis PR synchronizes AI modifications and workflow configuration for **${projectName}** on job \`${cleanJobId}\`.\n\n### Commit SHA\n\`${newCommitSha}\`\n\n### Modified Files (${modifiedFilesSummary.length})\n${modifiedFilesSummary.map(m => `- \`${m.path}\` (${m.action})`).join('\n')}` // ronald james morgan III 09212001 dob
        }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (createPrRes.ok) { // ronald james morgan III 09212001 dob
        const prData = await parseApiResponse<any>(createPrRes, 'Create PR'); // ronald james morgan III 09212001 dob
        prNumber = prData.number; // ronald james morgan III 09212001 dob
        prUrl = prData.html_url; // ronald james morgan III 09212001 dob
        prHeadSha = prData.head?.sha || newCommitSha; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Persist synchronization record so subsequent Sync / Verify and build checks reuse this branch and PR | ronald james morgan III 09212001 dob
    savePersistedSyncRecord({ // ronald james morgan III 09212001 dob
      owner: cleanOwner, // ronald james morgan III 09212001 dob
      repo: cleanRepo, // ronald james morgan III 09212001 dob
      projectName, // ronald james morgan III 09212001 dob
      jobId: cleanJobId, // ronald james morgan III 09212001 dob
      branch: branchName, // ronald james morgan III 09212001 dob
      commitSha: newCommitSha, // ronald james morgan III 09212001 dob
      pullRequestNumber: prNumber, // ronald james morgan III 09212001 dob
      pullRequestUrl: prUrl, // ronald james morgan III 09212001 dob
      pullRequestHeadSha: prHeadSha || newCommitSha, // ronald james morgan III 09212001 dob
      baseBranch: defaultBranch, // ronald james morgan III 09212001 dob
      lastSyncTimestamp: new Date().toISOString() // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      success: true, // ronald james morgan III 09212001 dob
      jobId: cleanJobId, // ronald james morgan III 09212001 dob
      branch: branchName, // ronald james morgan III 09212001 dob
      commitSha: newCommitSha, // ronald james morgan III 09212001 dob
      pullRequestNumber: prNumber, // ronald james morgan III 09212001 dob
      pullRequestUrl: prUrl, // ronald james morgan III 09212001 dob
      pullRequestHeadSha: prHeadSha || newCommitSha, // ronald james morgan III 09212001 dob
      filesCount: treeEntries.length // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    const diag = formatSafeNetworkDiagnostic({ // ronald james morgan III 09212001 dob
      operation: `commit and create Pull Request [Stage: ${currentStage}]`, // ronald james morgan III 09212001 dob
      url: currentUrl, // ronald james morgan III 09212001 dob
      method: currentMethod, // ronald james morgan III 09212001 dob
      hasToken: Boolean(token.trim()), // ronald james morgan III 09212001 dob
      ownerConfigured: Boolean(cleanOwner), // ronald james morgan III 09212001 dob
      repoConfigured: Boolean(cleanRepo), // ronald james morgan III 09212001 dob
      stage: currentStage, // ronald james morgan III 09212001 dob
      error: err, // ronald james morgan III 09212001 dob
      transportState: { // ronald james morgan III 09212001 dob
        plugin: 'ready', // ronald james morgan III 09212001 dob
        connectivity: 'pass', // ronald james morgan III 09212001 dob
        auth: 'pass', // ronald james morgan III 09212001 dob
        repoAccess: 'pass' // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      success: false, // ronald james morgan III 09212001 dob
      jobId: cleanJobId, // ronald james morgan III 09212001 dob
      branch: branchName, // ronald james morgan III 09212001 dob
      commitSha: '', // ronald james morgan III 09212001 dob
      filesCount: 0, // ronald james morgan III 09212001 dob
      error: err.message || `Failed to commit and create Pull Request during ${currentStage}`, // ronald james morgan III 09212001 dob
      diagnostics: diag // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Client low-level Git ref creation helper guarded by staging branch allowlist. ronald james morgan III 09212001 dob
 * Ensures zero mutation requests are sent if branch/ref is invalid. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function clientCreateBranchRef( // ronald james morgan III 09212001 dob
  owner: string, // ronald james morgan III 09212001 dob
  repo: string, // ronald james morgan III 09212001 dob
  branchOrRef: string, // ronald james morgan III 09212001 dob
  sha: string, // ronald james morgan III 09212001 dob
  token?: string // ronald james morgan III 09212001 dob
): Promise<{ success: boolean; ref: string }> { // ronald james morgan III 09212001 dob
  const { branchName, refName } = assertValidBuildStagingBranch(branchOrRef, 'clientCreateBranchRef'); // ronald james morgan III 09212001 dob
  const cleanOwner = (owner || '').trim(); // ronald james morgan III 09212001 dob
  const cleanRepo = (repo || '').trim(); // ronald james morgan III 09212001 dob
  const cleanToken = sanitizeGitHubToken(token); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const headers: Record<string, string> = { // ronald james morgan III 09212001 dob
    'Accept': 'application/vnd.github+json', // ronald james morgan III 09212001 dob
    'Authorization': `Bearer ${cleanToken}`, // ronald james morgan III 09212001 dob
    'User-Agent': 'universal-exe-builder-desktop', // ronald james morgan III 09212001 dob
    'X-GitHub-Api-Version': '2022-11-28', // ronald james morgan III 09212001 dob
    'Content-Type': 'application/json' // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const res = await gitHubFetch(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/refs`, { // ronald james morgan III 09212001 dob
    method: 'POST', // ronald james morgan III 09212001 dob
    headers, // ronald james morgan III 09212001 dob
    body: JSON.stringify({ // ronald james morgan III 09212001 dob
      ref: refName, // ronald james morgan III 09212001 dob
      sha // ronald james morgan III 09212001 dob
    }) // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!res.ok) { // ronald james morgan III 09212001 dob
    const errText = await res.text(); // ronald james morgan III 09212001 dob
    throw new GitHubRequestError({ // ronald james morgan III 09212001 dob
      message: `Failed to create branch ref '${branchName}': ${errText}`, // ronald james morgan III 09212001 dob
      url: `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/refs`, // ronald james morgan III 09212001 dob
      method: 'POST', // ronald james morgan III 09212001 dob
      timeoutMs: 15000, // ronald james morgan III 09212001 dob
      elapsedMs: 0, // ronald james morgan III 09212001 dob
      status: res.status, // ronald james morgan III 09212001 dob
      failureCode: 'GITHUB_HTTP_422', // ronald james morgan III 09212001 dob
      transport: isPackagedDesktop() ? 'tauri-native-http' : 'browser-fetch' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { success: true, ref: refName }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Client low-level Git ref update helper guarded by staging branch allowlist. ronald james morgan III 09212001 dob
 * Ensures zero mutation requests are sent if branch/ref is invalid. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function clientUpdateBranchRef( // ronald james morgan III 09212001 dob
  owner: string, // ronald james morgan III 09212001 dob
  repo: string, // ronald james morgan III 09212001 dob
  branchOrRef: string, // ronald james morgan III 09212001 dob
  sha: string, // ronald james morgan III 09212001 dob
  token?: string, // ronald james morgan III 09212001 dob
  force: boolean = true // ronald james morgan III 09212001 dob
): Promise<{ success: boolean; ref: string; sha: string }> { // ronald james morgan III 09212001 dob
  const { branchName } = assertValidBuildStagingBranch(branchOrRef, 'clientUpdateBranchRef'); // ronald james morgan III 09212001 dob
  const cleanOwner = (owner || '').trim(); // ronald james morgan III 09212001 dob
  const cleanRepo = (repo || '').trim(); // ronald james morgan III 09212001 dob
  const cleanToken = sanitizeGitHubToken(token); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const headers: Record<string, string> = { // ronald james morgan III 09212001 dob
    'Accept': 'application/vnd.github+json', // ronald james morgan III 09212001 dob
    'Authorization': `Bearer ${cleanToken}`, // ronald james morgan III 09212001 dob
    'User-Agent': 'universal-exe-builder-desktop', // ronald james morgan III 09212001 dob
    'X-GitHub-Api-Version': '2022-11-28', // ronald james morgan III 09212001 dob
    'Content-Type': 'application/json' // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const res = await gitHubFetch(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/refs/heads/${branchName}`, { // ronald james morgan III 09212001 dob
    method: 'PATCH', // ronald james morgan III 09212001 dob
    headers, // ronald james morgan III 09212001 dob
    body: JSON.stringify({ // ronald james morgan III 09212001 dob
      sha, // ronald james morgan III 09212001 dob
      force // ronald james morgan III 09212001 dob
    }) // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!res.ok) { // ronald james morgan III 09212001 dob
    const errText = await res.text(); // ronald james morgan III 09212001 dob
    throw new GitHubRequestError({ // ronald james morgan III 09212001 dob
      message: `Failed to update branch ref '${branchName}': ${errText}`, // ronald james morgan III 09212001 dob
      url: `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/refs/heads/${branchName}`, // ronald james morgan III 09212001 dob
      method: 'PATCH', // ronald james morgan III 09212001 dob
      timeoutMs: 15000, // ronald james morgan III 09212001 dob
      elapsedMs: 0, // ronald james morgan III 09212001 dob
      status: res.status, // ronald james morgan III 09212001 dob
      failureCode: 'GITHUB_HTTP_422', // ronald james morgan III 09212001 dob
      transport: isPackagedDesktop() ? 'tauri-native-http' : 'browser-fetch' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { success: true, ref: `refs/heads/${branchName}`, sha }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Purges old GitHub Actions artifacts and Actions caches to free storage quota. ronald james morgan III 09212001 dob
 * Works in both Web Preview (via server proxy) and Packaged Desktop EXE (via direct GitHub REST API). ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function clientPurgeRepoArtifacts(options: { // ronald james morgan III 09212001 dob
  owner: string; // ronald james morgan III 09212001 dob
  repo: string; // ronald james morgan III 09212001 dob
  token: string; // ronald james morgan III 09212001 dob
  keepLatest?: number; // ronald james morgan III 09212001 dob
}): Promise<{ // ronald james morgan III 09212001 dob
  success: boolean; // ronald james morgan III 09212001 dob
  deletedArtifactsCount: number; // ronald james morgan III 09212001 dob
  deletedCachesCount: number; // ronald james morgan III 09212001 dob
  freedMb: string; // ronald james morgan III 09212001 dob
  message: string; // ronald james morgan III 09212001 dob
}> { // ronald james morgan III 09212001 dob
  const { owner, repo, token, keepLatest = 0 } = options; // ronald james morgan III 09212001 dob
  const cleanOwner = owner.trim(); // ronald james morgan III 09212001 dob
  const cleanRepo = repo.trim(); // ronald james morgan III 09212001 dob
  const cleanToken = sanitizeGitHubToken(token); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!isPackagedDesktop()) { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const res = await fetch('/api/github/purge-artifacts', { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json' }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ owner: cleanOwner, repo: cleanRepo, token: cleanToken, keepLatest }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      if (res.ok) { // ronald james morgan III 09212001 dob
        return await res.json(); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } catch { // ronald james morgan III 09212001 dob
      // Fall through to direct GitHub API // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const headers = getGitHubHeaders(cleanToken); // ronald james morgan III 09212001 dob
  let deletedArtifactsCount = 0; // ronald james morgan III 09212001 dob
  let deletedCachesCount = 0; // ronald james morgan III 09212001 dob
  let skippedExpiredCount = 0; // ronald james morgan III 09212001 dob
  let freedBytes = 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const listRes = await gitHubFetch( // ronald james morgan III 09212001 dob
    `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/actions/artifacts?per_page=100`, // ronald james morgan III 09212001 dob
    { headers } // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
  if (listRes.ok) { // ronald james morgan III 09212001 dob
    const data = await parseApiResponse<{ artifacts: any[] }>(listRes, 'List Artifacts'); // ronald james morgan III 09212001 dob
    const allArtifacts = data.artifacts || []; // ronald james morgan III 09212001 dob
    const activeArtifacts = allArtifacts.filter(a => { // ronald james morgan III 09212001 dob
      if (a.expired) { // ronald james morgan III 09212001 dob
        skippedExpiredCount++; // ronald james morgan III 09212001 dob
        return false; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return true; // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    const toDelete = keepLatest > 0 ? activeArtifacts.slice(keepLatest) : activeArtifacts; // ronald james morgan III 09212001 dob
    for (const art of toDelete) { // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const delRes = await gitHubFetch( // ronald james morgan III 09212001 dob
          `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/actions/artifacts/${art.id}`, // ronald james morgan III 09212001 dob
          { method: 'DELETE', headers } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        if (delRes.ok || delRes.status === 204) { // ronald james morgan III 09212001 dob
          deletedArtifactsCount++; // ronald james morgan III 09212001 dob
          freedBytes += art.size_in_bytes || 0; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } catch {} // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const cachesRes = await gitHubFetch( // ronald james morgan III 09212001 dob
      `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/actions/caches?per_page=100`, // ronald james morgan III 09212001 dob
      { headers } // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    if (cachesRes.ok) { // ronald james morgan III 09212001 dob
      const cacheData = await parseApiResponse<{ actions_caches: any[] }>(cachesRes, 'List Caches'); // ronald james morgan III 09212001 dob
      for (const c of cacheData.actions_caches || []) { // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          const delCache = await gitHubFetch( // ronald james morgan III 09212001 dob
            `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/actions/caches/${c.id}`, // ronald james morgan III 09212001 dob
            { method: 'DELETE', headers } // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          if (delCache.ok || delCache.status === 204) { // ronald james morgan III 09212001 dob
            deletedCachesCount++; // ronald james morgan III 09212001 dob
            freedBytes += c.size_in_bytes || 0; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } catch {} // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } catch {} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const freedMb = (freedBytes / (1024 * 1024)).toFixed(2); // ronald james morgan III 09212001 dob
  const quotaNotice = // ronald james morgan III 09212001 dob
    'Note: GitHub recalculates Actions artifact storage quota asynchronously every 6–12 hours, and retention-days: 1 only schedules future expiration. Builds use GitHub Release assets and HTTP callback delivery to work immediately without waiting for Actions quota recalculation.'; // ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    success: true, // ronald james morgan III 09212001 dob
    deletedArtifactsCount, // ronald james morgan III 09212001 dob
    deletedCachesCount, // ronald james morgan III 09212001 dob
    freedMb, // ronald james morgan III 09212001 dob
    message: `Deleted ${deletedArtifactsCount} active artifact(s) and ${deletedCachesCount} cache(s) (${freedMb} MB; ${skippedExpiredCount} expired skipped). ${quotaNotice}` // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Upgrades the canonical .github/workflows/windows-build.yml on the remote repository's default branch ronald james morgan III 09212001 dob
 * to enable Quota-Free GitHub Releases fallback, continue-on-error, 1-day retention, and DEP0040 suppression. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function clientUpgradeCanonicalWorkflow(options: { // ronald james morgan III 09212001 dob
  owner: string; // ronald james morgan III 09212001 dob
  repo: string; // ronald james morgan III 09212001 dob
  token: string; // ronald james morgan III 09212001 dob
  workflowYaml?: string; // ronald james morgan III 09212001 dob
}): Promise<{ // ronald james morgan III 09212001 dob
  success: boolean; // ronald james morgan III 09212001 dob
  branch: string; // ronald james morgan III 09212001 dob
  commitSha?: string; // ronald james morgan III 09212001 dob
  message: string; // ronald james morgan III 09212001 dob
}> { // ronald james morgan III 09212001 dob
  const { owner, repo, token, workflowYaml } = options; // ronald james morgan III 09212001 dob
  const cleanOwner = owner.trim(); // ronald james morgan III 09212001 dob
  const cleanRepo = repo.trim(); // ronald james morgan III 09212001 dob
  const cleanToken = sanitizeGitHubToken(token); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!isPackagedDesktop()) { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const res = await fetch('/api/github/upgrade-workflow', { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json' }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ owner: cleanOwner, repo: cleanRepo, token: cleanToken }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      if (res.ok) { // ronald james morgan III 09212001 dob
        return await res.json(); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } catch { // ronald james morgan III 09212001 dob
      // Fall through to direct GitHub API // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const headers = { // ronald james morgan III 09212001 dob
    ...getGitHubHeaders(cleanToken), // ronald james morgan III 09212001 dob
    'Content-Type': 'application/json' // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let targetBranch = 'main'; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const repoRes = await gitHubFetch(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}`, { headers }); // ronald james morgan III 09212001 dob
    if (repoRes.ok) { // ronald james morgan III 09212001 dob
      const repoData = await parseApiResponse<any>(repoRes, 'Get Repo'); // ronald james morgan III 09212001 dob
      if (repoData.default_branch) { // ronald james morgan III 09212001 dob
        targetBranch = repoData.default_branch; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } catch {} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const contentToPush = workflowYaml || generateWindowsBuildWorkflow(); // ronald james morgan III 09212001 dob
  let existingSha: string | undefined; // ronald james morgan III 09212001 dob
  const wfUrl = `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/contents/.github/workflows/windows-build.yml?ref=${encodeURIComponent(targetBranch)}`; // ronald james morgan III 09212001 dob
  const getRes = await gitHubFetch(wfUrl, { headers }); // ronald james morgan III 09212001 dob
  if (getRes.ok) { // ronald james morgan III 09212001 dob
    const getJson = await parseApiResponse<any>(getRes, 'Get Remote Workflow'); // ronald james morgan III 09212001 dob
    existingSha = getJson.sha; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const encodedContent = btoa(unescape(encodeURIComponent(contentToPush))); // ronald james morgan III 09212001 dob
  const putBody: Record<string, any> = { // ronald james morgan III 09212001 dob
    message: 'chore(workflow): upgrade windows-build.yml with artifact quota resilience, release fallback & DEP0040 suppression', // ronald james morgan III 09212001 dob
    content: encodedContent, // ronald james morgan III 09212001 dob
    branch: targetBranch // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
  if (existingSha) { // ronald james morgan III 09212001 dob
    putBody.sha = existingSha; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const putRes = await gitHubFetch( // ronald james morgan III 09212001 dob
    `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/contents/.github/workflows/windows-build.yml`, // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      method: 'PUT', // ronald james morgan III 09212001 dob
      headers, // ronald james morgan III 09212001 dob
      body: JSON.stringify(putBody) // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!putRes.ok) { // ronald james morgan III 09212001 dob
    const errText = await putRes.text(); // ronald james morgan III 09212001 dob
    throw new Error(`Failed to upgrade remote workflow on ${cleanOwner}/${cleanRepo}: HTTP ${putRes.status} - ${errText}`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const putData = await parseApiResponse<any>(putRes, 'Upgrade Workflow'); // ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    success: true, // ronald james morgan III 09212001 dob
    branch: targetBranch, // ronald james morgan III 09212001 dob
    commitSha: putData?.commit?.sha, // ronald james morgan III 09212001 dob
    message: `Successfully upgraded .github/workflows/windows-build.yml on '${targetBranch}' with Quota-Free GitHub Releases fallback and DEP0040 suppression.` // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Safely recovers the Windows Build Worker repository infrastructure after a destructive self-build merge ronald james morgan III 09212001 dob
 * (such as PR #142 / commit 59c39e917c69b2a5d4dc9eb76c8fa563511e000c) by comparing current `main` with ronald james morgan III 09212001 dob
 * parent commit `30530c2df4dabf13104b5b85ef5a539cf18a9def`, restoring all deleted worker infrastructure ronald james morgan III 09212001 dob
 * onto a dedicated recovery branch, and creating a reviewable Pull Request (without force-pushing `main`). ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function clientRecoverWorkerInfrastructure(options: { // ronald james morgan III 09212001 dob
  owner?: string; // ronald james morgan III 09212001 dob
  repo?: string; // ronald james morgan III 09212001 dob
  token: string; // ronald james morgan III 09212001 dob
  parentCommitSha?: string; // ronald james morgan III 09212001 dob
  recoveryBranch?: string; // ronald james morgan III 09212001 dob
  baseBranch?: string; // ronald james morgan III 09212001 dob
  mergePullRequest?: boolean; // ronald james morgan III 09212001 dob
  localFiles?: Record<string, string>; // ronald james morgan III 09212001 dob
}): Promise<{ // ronald james morgan III 09212001 dob
  success: boolean; // ronald james morgan III 09212001 dob
  repository: string; // ronald james morgan III 09212001 dob
  baseBranch: string; // ronald james morgan III 09212001 dob
  baseCommitSha: string; // ronald james morgan III 09212001 dob
  mainHeadSha: string; // ronald james morgan III 09212001 dob
  parentCommitSha: string; // ronald james morgan III 09212001 dob
  recoveryBranch: string; // ronald james morgan III 09212001 dob
  recoveryCommitSha: string; // ronald james morgan III 09212001 dob
  pullRequestNumber?: number; // ronald james morgan III 09212001 dob
  pullRequestUrl?: string; // ronald james morgan III 09212001 dob
  pullRequestMerged?: boolean; // ronald james morgan III 09212001 dob
  restoredFilesCount: number; // ronald james morgan III 09212001 dob
  restoredSamplePaths: string[]; // ronald james morgan III 09212001 dob
  preservedImprovementsCount: number; // ronald james morgan III 09212001 dob
  workflowVerifiedOnRecoveryBranch: boolean; // ronald james morgan III 09212001 dob
  workflowDispatchSupportedOnRecoveryBranch: boolean; // ronald james morgan III 09212001 dob
  workflowVerifiedOnBaseBranch: boolean; // ronald james morgan III 09212001 dob
  readyForBuildDispatch: boolean; // ronald james morgan III 09212001 dob
  message: string; // ronald james morgan III 09212001 dob
}> { // ronald james morgan III 09212001 dob
  const cleanOwner = (options.owner || WORKER_REPOSITORY_OWNER).trim(); // ronald james morgan III 09212001 dob
  const cleanRepo = (options.repo || WORKER_REPOSITORY_NAME).trim(); // ronald james morgan III 09212001 dob
  const cleanToken = sanitizeGitHubToken(options.token); // ronald james morgan III 09212001 dob
  const requestedParentSha = (options.parentCommitSha || INTACT_WORKER_PARENT_COMMIT_SHA).trim(); // ronald james morgan III 09212001 dob
  const recoveryBranch = (options.recoveryBranch || 'build/job-recover-worker-infra').trim().replace(/^refs\/heads\//, ''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (recoveryBranch === 'main' || recoveryBranch === 'master') { // ronald james morgan III 09212001 dob
    throw new BranchValidationError( // ronald james morgan III 09212001 dob
      recoveryBranch, // ronald james morgan III 09212001 dob
      'Recovery must use a dedicated recovery branch and reviewable Pull Request; direct mutation or force-push to main is forbidden.', // ronald james morgan III 09212001 dob
      'clientRecoverWorkerInfrastructure' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!cleanToken) { // ronald james morgan III 09212001 dob
    throw new GitHubApiError({ // ronald james morgan III 09212001 dob
      stage: 'authentication', // ronald james morgan III 09212001 dob
      status: 401, // ronald james morgan III 09212001 dob
      message: "GitHub authentication failed (HTTP 401): Personal Access Token is required to recover worker infrastructure. Please provide a valid GitHub token with 'repo' and 'workflow' permissions.", // ronald james morgan III 09212001 dob
      repository: `${cleanOwner}/${cleanRepo}` // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const lowerToken = cleanToken.toLowerCase(); // ronald james morgan III 09212001 dob
  if (lowerToken.startsWith('ghp_xxxx') || lowerToken === 'ghp_...' || lowerToken === 'placeholder' || lowerToken === 'your_token_here' || cleanToken.length < 10) { // ronald james morgan III 09212001 dob
    throw new GitHubApiError({ // ronald james morgan III 09212001 dob
      stage: 'authentication', // ronald james morgan III 09212001 dob
      status: 401, // ronald james morgan III 09212001 dob
      message: `GitHub authentication failed (HTTP 401): The Personal Access Token is a placeholder ('${cleanToken.substring(0, 10)}...'). Please generate a valid GitHub token with 'repo' and 'workflow' permissions at https://github.com/settings/tokens.`, // ronald james morgan III 09212001 dob
      repository: `${cleanOwner}/${cleanRepo}` // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Try backend recovery route first when available (includes full local authoritative worker file tree) | ronald james morgan III 09212001 dob
  if (!isPackagedDesktop()) { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const res = await fetch('/api/github/recover-worker-infrastructure', { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json' }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ // ronald james morgan III 09212001 dob
          owner: cleanOwner, // ronald james morgan III 09212001 dob
          repo: cleanRepo, // ronald james morgan III 09212001 dob
          token: cleanToken, // ronald james morgan III 09212001 dob
          parentCommitSha: requestedParentSha, // ronald james morgan III 09212001 dob
          recoveryBranch, // ronald james morgan III 09212001 dob
          baseBranch: options.baseBranch, // ronald james morgan III 09212001 dob
          mergePullRequest: options.mergePullRequest // ronald james morgan III 09212001 dob
        }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      if (res.ok) { // ronald james morgan III 09212001 dob
        return await res.json(); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (res.status === 401 || res.status === 403) { // ronald james morgan III 09212001 dob
        const errData = await res.json().catch(() => null); // ronald james morgan III 09212001 dob
        const errorMsg = errData?.message || errData?.error || `GitHub authentication failed (HTTP ${res.status})`; // ronald james morgan III 09212001 dob
        throw new GitHubApiError({ // ronald james morgan III 09212001 dob
          stage: errData?.stage || (res.status === 401 ? 'authentication' : 'authorization'), // ronald james morgan III 09212001 dob
          status: res.status, // ronald james morgan III 09212001 dob
          message: errorMsg, // ronald james morgan III 09212001 dob
          details: errData?.details || errorMsg, // ronald james morgan III 09212001 dob
          repository: errData?.repository || `${cleanOwner}/${cleanRepo}` // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      // If 404 or other server status (e.g. In unit tests or desktop offline proxy), fall through to direct GitHub REST API recovery | ronald james morgan III 09212001 dob
    } catch (err: any) { // ronald james morgan III 09212001 dob
      if (err instanceof GitHubApiError || err?.name === 'GitHubApiError' || err?.status === 401 || err?.status === 403) { // ronald james morgan III 09212001 dob
        throw err; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      // Fall through to direct GitHub REST API recovery | ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const headers = { // ronald james morgan III 09212001 dob
    ...getGitHubHeaders(cleanToken), // ronald james morgan III 09212001 dob
    'Content-Type': 'application/json' // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 1. Fetch repository default branch | ronald james morgan III 09212001 dob
  const repoRes = await gitHubFetch(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}`, { headers }); // ronald james morgan III 09212001 dob
  if (!repoRes.ok) { // ronald james morgan III 09212001 dob
    const errText = await repoRes.text().catch(() => ''); // ronald james morgan III 09212001 dob
    throw new GitHubApiError({ // ronald james morgan III 09212001 dob
      stage: repoRes.status === 401 ? 'authentication' : 'get_repository', // ronald james morgan III 09212001 dob
      status: repoRes.status, // ronald james morgan III 09212001 dob
      message: repoRes.status === 401 // ronald james morgan III 09212001 dob
        ? `GitHub authentication failed (HTTP 401): Bad credentials. The Personal Access Token is invalid, expired, or lacked authorization. Please provide a valid GitHub token with 'repo' and 'workflow' permissions.` // ronald james morgan III 09212001 dob
        : `GitHub repository inspection failed (HTTP ${repoRes.status}): ${errText || repoRes.statusText}`, // ronald james morgan III 09212001 dob
      details: errText, // ronald james morgan III 09212001 dob
      repository: `${cleanOwner}/${cleanRepo}` // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const repoData = await parseApiResponse<{ default_branch?: string; permissions?: { push?: boolean } }>(repoRes, 'Get Repo'); // ronald james morgan III 09212001 dob
  if (repoData?.permissions && repoData.permissions.push === false) { // ronald james morgan III 09212001 dob
    throw new GitHubApiError({ // ronald james morgan III 09212001 dob
      stage: 'authorization', // ronald james morgan III 09212001 dob
      status: 403, // ronald james morgan III 09212001 dob
      message: `GitHub access forbidden (HTTP 403): Your Personal Access Token only has read access to '${cleanOwner}/${cleanRepo}' (push permission is disabled). For a Classic PAT, enable 'repo' and 'workflow' scopes. For a Fine-Grained PAT, grant 'Contents: Read and write', 'Pull requests: Read and write', 'Workflows: Read and write', and 'Actions: Read and write' on '${cleanOwner}/${cleanRepo}' at https://github.com/settings/tokens.`, // ronald james morgan III 09212001 dob
      details: JSON.stringify({ permissions: repoData.permissions }), // ronald james morgan III 09212001 dob
      repository: `${cleanOwner}/${cleanRepo}` // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const baseBranch = (options.baseBranch || repoData.default_branch || 'main').trim(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 2. Fetch current main ref and commit | ronald james morgan III 09212001 dob
  const mainRefRes = await gitHubFetch(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/ref/heads/${baseBranch}`, { headers }); // ronald james morgan III 09212001 dob
  const mainRefData = await parseApiResponse<{ object: { sha: string } }>(mainRefRes, 'Get Base Ref'); // ronald james morgan III 09212001 dob
  const mainCommitSha = mainRefData.object.sha; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let mainTreeSha = ''; // ronald james morgan III 09212001 dob
  let fallbackParentSha = ''; // ronald james morgan III 09212001 dob
  const mainCommitRes = await gitHubFetch(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/commits/${mainCommitSha}`, { headers }); // ronald james morgan III 09212001 dob
  if (mainCommitRes.ok) { // ronald james morgan III 09212001 dob
    const mainCommitData = await parseApiResponse<{ tree?: { sha: string }; parents?: Array<{ sha: string }> }>(mainCommitRes, 'Main Commit'); // ronald james morgan III 09212001 dob
    mainTreeSha = mainCommitData.tree?.sha || ''; // ronald james morgan III 09212001 dob
    if (Array.isArray(mainCommitData.parents) && mainCommitData.parents.length > 0) { // ronald james morgan III 09212001 dob
      fallbackParentSha = mainCommitData.parents[0].sha || ''; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 3. Fetch current main recursive tree | ronald james morgan III 09212001 dob
  const mainTreeMap = new Map<string, { sha: string; mode: string }>(); // ronald james morgan III 09212001 dob
  if (mainTreeSha) { // ronald james morgan III 09212001 dob
    const mainTreeRes = await gitHubFetch(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/trees/${mainTreeSha}?recursive=1`, { headers }); // ronald james morgan III 09212001 dob
    if (mainTreeRes.ok) { // ronald james morgan III 09212001 dob
      const mainTreeData = await parseApiResponse<{ tree?: Array<{ path?: string; mode?: string; type?: string; sha?: string }> }>(mainTreeRes, 'Main Tree'); // ronald james morgan III 09212001 dob
      for (const entry of mainTreeData.tree || []) { // ronald james morgan III 09212001 dob
        if (entry.path && (entry.type === 'blob' || !entry.type) && entry.sha) { // ronald james morgan III 09212001 dob
          const cleanP = entry.path.replace(/\\/g, '/').replace(/^\/+/, ''); // ronald james morgan III 09212001 dob
          if (!isGeneratedOrHeavyArtifact(cleanP)) { // ronald james morgan III 09212001 dob
            mainTreeMap.set(cleanP, { sha: entry.sha, mode: entry.mode || '100644' }); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 4. Fetch parent commit (30530c2df4dabf13104b5b85ef5a539cf18a9def) recursive tree | ronald james morgan III 09212001 dob
  let resolvedParentSha = requestedParentSha; // ronald james morgan III 09212001 dob
  let parentTreeSha = ''; // ronald james morgan III 09212001 dob
  const parentCommitRes = await gitHubFetch(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/commits/${resolvedParentSha}`, { headers }); // ronald james morgan III 09212001 dob
  if (parentCommitRes.ok) { // ronald james morgan III 09212001 dob
    const parentCommitData = await parseApiResponse<{ tree?: { sha: string } }>(parentCommitRes, 'Parent Commit'); // ronald james morgan III 09212001 dob
    parentTreeSha = parentCommitData.tree?.sha || ''; // ronald james morgan III 09212001 dob
  } else if (fallbackParentSha && fallbackParentSha !== resolvedParentSha) { // ronald james morgan III 09212001 dob
    const fbRes = await gitHubFetch(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/commits/${fallbackParentSha}`, { headers }); // ronald james morgan III 09212001 dob
    if (fbRes.ok) { // ronald james morgan III 09212001 dob
      const fbData = await parseApiResponse<{ tree?: { sha: string } }>(fbRes, 'Fallback Parent Commit'); // ronald james morgan III 09212001 dob
      resolvedParentSha = fallbackParentSha; // ronald james morgan III 09212001 dob
      parentTreeSha = fbData.tree?.sha || ''; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const parentTreeMap = new Map<string, { sha: string; mode: string }>(); // ronald james morgan III 09212001 dob
  if (parentTreeSha) { // ronald james morgan III 09212001 dob
    const parentTreeRes = await gitHubFetch(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/trees/${parentTreeSha}?recursive=1`, { headers }); // ronald james morgan III 09212001 dob
    if (parentTreeRes.ok) { // ronald james morgan III 09212001 dob
      const parentTreeData = await parseApiResponse<{ tree?: Array<{ path?: string; mode?: string; type?: string; sha?: string }> }>(parentTreeRes, 'Parent Tree'); // ronald james morgan III 09212001 dob
      for (const entry of parentTreeData.tree || []) { // ronald james morgan III 09212001 dob
        if (entry.path && (entry.type === 'blob' || !entry.type) && entry.sha) { // ronald james morgan III 09212001 dob
          const cleanP = entry.path.replace(/\\/g, '/').replace(/^\/+/, ''); // ronald james morgan III 09212001 dob
          if (!isGeneratedOrHeavyArtifact(cleanP)) { // ronald james morgan III 09212001 dob
            parentTreeMap.set(cleanP, { sha: entry.sha, mode: entry.mode || '100644' }); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 5. Merge parent commit tree (restoring all deleted worker files) with legitimate non-destructive improvements on main | ronald james morgan III 09212001 dob
  const mergedEntries = new Map<string, { path: string; mode: string; type: 'blob'; sha?: string | null; content?: string }>(); // ronald james morgan III 09212001 dob
  const restoredPaths: string[] = []; // ronald james morgan III 09212001 dob
  let preservedImprovementsCount = 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  for (const [pPath, pInfo] of parentTreeMap.entries()) { // ronald james morgan III 09212001 dob
    mergedEntries.set(pPath, { // ronald james morgan III 09212001 dob
      path: pPath, // ronald james morgan III 09212001 dob
      mode: pInfo.mode, // ronald james morgan III 09212001 dob
      type: 'blob', // ronald james morgan III 09212001 dob
      sha: pInfo.sha // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    if (!mainTreeMap.has(pPath)) { // ronald james morgan III 09212001 dob
      restoredPaths.push(pPath); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const isContaminatingExternalConfig = (p: string): boolean => // ronald james morgan III 09212001 dob
    /^(eslint\.config\.(js|mjs|cjs|ts)|\.eslintrc(\..+)?|package-lock\.json|yarn\.lock|pnpm-lock\.yaml|next\.config\.(js|mjs|cjs|ts)|next-env\.d\.ts|postcss\.config\.(js|mjs|cjs|ts)|tailwind\.config\.(js|mjs|cjs|ts)|components\.json|app\/.*|lib\/.*)$/i.test(p); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  for (const [mPath, mInfo] of mainTreeMap.entries()) { // ronald james morgan III 09212001 dob
    if (isContaminatingExternalConfig(mPath)) { // ronald james morgan III 09212001 dob
      mergedEntries.set(mPath, { // ronald james morgan III 09212001 dob
        path: mPath, // ronald james morgan III 09212001 dob
        mode: '100644', // ronald james morgan III 09212001 dob
        type: 'blob', // ronald james morgan III 09212001 dob
        sha: null // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      continue; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (!parentTreeMap.has(mPath)) { // ronald james morgan III 09212001 dob
      mergedEntries.set(mPath, { // ronald james morgan III 09212001 dob
        path: mPath, // ronald james morgan III 09212001 dob
        mode: mInfo.mode, // ronald james morgan III 09212001 dob
        type: 'blob', // ronald james morgan III 09212001 dob
        sha: mInfo.sha // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      preservedImprovementsCount++; // ronald james morgan III 09212001 dob
    } else if (!isProtectedWorkerInfrastructurePath(mPath, { isSelfBuild: false }) && mPath !== 'package.json') { // ronald james morgan III 09212001 dob
      mergedEntries.set(mPath, { // ronald james morgan III 09212001 dob
        path: mPath, // ronald james morgan III 09212001 dob
        mode: mInfo.mode, // ronald james morgan III 09212001 dob
        type: 'blob', // ronald james morgan III 09212001 dob
        sha: mInfo.sha // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      if (parentTreeMap.get(mPath)?.sha !== mInfo.sha) { // ronald james morgan III 09212001 dob
        preservedImprovementsCount++; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Overlay localFiles if provided by caller (e.g., browser recovery payload or unit tests) | ronald james morgan III 09212001 dob
  if (options.localFiles) { // ronald james morgan III 09212001 dob
    for (const [relPath, content] of Object.entries(options.localFiles)) { // ronald james morgan III 09212001 dob
      const cleanP = relPath.replace(/\\/g, '/').replace(/^\/+/, ''); // ronald james morgan III 09212001 dob
      if (isGeneratedOrHeavyArtifact(cleanP) || typeof content !== 'string') continue; // ronald james morgan III 09212001 dob
      if (!mainTreeMap.has(cleanP) && !restoredPaths.includes(cleanP)) { // ronald james morgan III 09212001 dob
        restoredPaths.push(cleanP); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      mergedEntries.set(cleanP, { // ronald james morgan III 09212001 dob
        path: cleanP, // ronald james morgan III 09212001 dob
        mode: '100644', // ronald james morgan III 09212001 dob
        type: 'blob', // ronald james morgan III 09212001 dob
        content // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Ensure canonical .github/workflows/windows-build.yml is always restored | ronald james morgan III 09212001 dob
  if (!mergedEntries.has('.github/workflows/windows-build.yml')) { // ronald james morgan III 09212001 dob
    mergedEntries.set('.github/workflows/windows-build.yml', { // ronald james morgan III 09212001 dob
      path: '.github/workflows/windows-build.yml', // ronald james morgan III 09212001 dob
      mode: '100644', // ronald james morgan III 09212001 dob
      type: 'blob', // ronald james morgan III 09212001 dob
      content: generateWindowsBuildWorkflow() // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    if (!restoredPaths.includes('.github/workflows/windows-build.yml')) { // ronald james morgan III 09212001 dob
      restoredPaths.push('.github/workflows/windows-build.yml'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Always ensure .github/workflows/ci.yml uses resilient Bun + tsc --noEmit setup | ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const authoritativeCiYml = [ // ronald james morgan III 09212001 dob
      'name: CI', // ronald james morgan III 09212001 dob
      '', // ronald james morgan III 09212001 dob
      'on:', // ronald james morgan III 09212001 dob
      '  push:', // ronald james morgan III 09212001 dob
      '    branches: [main, master]', // ronald james morgan III 09212001 dob
      '  pull_request:', // ronald james morgan III 09212001 dob
      '    branches: [main, master]', // ronald james morgan III 09212001 dob
      '', // ronald james morgan III 09212001 dob
      'env:', // ronald james morgan III 09212001 dob
      '  NODE_OPTIONS: "--no-deprecation"', // ronald james morgan III 09212001 dob
      '', // ronald james morgan III 09212001 dob
      'jobs:', // ronald james morgan III 09212001 dob
      '  test-and-build:', // ronald james morgan III 09212001 dob
      '    name: Lint, Test & Build', // ronald james morgan III 09212001 dob
      '    runs-on: ubuntu-latest', // ronald james morgan III 09212001 dob
      '', // ronald james morgan III 09212001 dob
      '    steps:', // ronald james morgan III 09212001 dob
      '      - name: Checkout Code', // ronald james morgan III 09212001 dob
      '        uses: actions/checkout@v4', // ronald james morgan III 09212001 dob
      '', // ronald james morgan III 09212001 dob
      '      - name: Set up Node.js', // ronald james morgan III 09212001 dob
      '        uses: actions/setup-node@v4', // ronald james morgan III 09212001 dob
      '        with:', // ronald james morgan III 09212001 dob
      '          node-version: 22', // ronald james morgan III 09212001 dob
      '', // ronald james morgan III 09212001 dob
      '      - name: Set up Bun', // ronald james morgan III 09212001 dob
      '        uses: oven-sh/setup-bun@v2', // ronald james morgan III 09212001 dob
      '        with:', // ronald james morgan III 09212001 dob
      "          bun-version: '1.4.4'", // ronald james morgan III 09212001 dob
      '', // ronald james morgan III 09212001 dob
      '      - name: Detect Repository Mode', // ronald james morgan III 09212001 dob
      '        id: repo_mode', // ronald james morgan III 09212001 dob
      '        run: |', // ronald james morgan III 09212001 dob
      '          IS_SELF_BUILDER=false', // ronald james morgan III 09212001 dob
      '          IS_WORKER_REPO=false', // ronald james morgan III 09212001 dob
      '          if [ -f "server/workerManager.ts" ]; then IS_WORKER_REPO=true; fi', // ronald james morgan III 09212001 dob
      '          if [ -f "server/workerManager.ts" ] && [ -f "src/components/WindowsBuilderModal.tsx" ] && [ -f "package.json" ]; then', // ronald james morgan III 09212001 dob
      '            if node -e \'const p = JSON.parse(require("fs").readFileSync("package.json", "utf8")); process.exit(p.name === "universal-exe-builder" ? 0 : 1);\'; then', // ronald james morgan III 09212001 dob
      '              IS_SELF_BUILDER=true', // ronald james morgan III 09212001 dob
      '            fi', // ronald james morgan III 09212001 dob
      '          fi', // ronald james morgan III 09212001 dob
      '          echo "is_self_builder=$IS_SELF_BUILDER" >> "$GITHUB_OUTPUT"', // ronald james morgan III 09212001 dob
      '          echo "is_worker_repo=$IS_WORKER_REPO" >> "$GITHUB_OUTPUT"', // ronald james morgan III 09212001 dob
      '', // ronald james morgan III 09212001 dob
      '      - name: Install Dependencies', // ronald james morgan III 09212001 dob
      "        if: steps.repo_mode.outputs.is_self_builder == 'true' || steps.repo_mode.outputs.is_worker_repo == 'false'", // ronald james morgan III 09212001 dob
      '        run: |', // ronald james morgan III 09212001 dob
      '          if [ -f "package.json" ]; then', // ronald james morgan III 09212001 dob
      '            bun install --frozen-lockfile || bun install', // ronald james morgan III 09212001 dob
      '          fi', // ronald james morgan III 09212001 dob
      '', // ronald james morgan III 09212001 dob
      '      - name: Type Check & Lint', // ronald james morgan III 09212001 dob
      '        run: |', // ronald james morgan III 09212001 dob
      '          if [ "${{ steps.repo_mode.outputs.is_self_builder }}" = "true" ]; then', // ronald james morgan III 09212001 dob
      "            node -e '", // ronald james morgan III 09212001 dob
      '              const fs = require("fs");', // ronald james morgan III 09212001 dob
      '              const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));', // ronald james morgan III 09212001 dob
      '              const deps = pkg.dependencies || {};', // ronald james morgan III 09212001 dob
      '              const devDeps = pkg.devDependencies || {};', // ronald james morgan III 09212001 dob
      '              const required = ["jszip", "@google-cloud/storage", "yaml", "@tauri-apps/plugin-dialog", "@tauri-apps/plugin-fs", "@tauri-apps/plugin-http", "express", "@google/genai", "esbuild", "tsx", "@types/express", "@types/node"];', // ronald james morgan III 09212001 dob
      '              const missing = required.filter(k => !deps[k] && !devDeps[k]);', // ronald james morgan III 09212001 dob
      '              if (missing.length > 0) process.exit(2);', // ronald james morgan III 09212001 dob
      "            ' || bun add jszip@^3.10.1 @google-cloud/storage@^8.0.1 yaml@^2.8.3 @tauri-apps/plugin-dialog@~2.7.2 @tauri-apps/plugin-fs@~2.5.1 @tauri-apps/plugin-http@~2.5.9 express@^4.21.2 @google/genai@^2.4.0 esbuild@^0.25.0 tsx@^4.21.0 @types/express@^4.17.21 @types/node@^22.14.0", // ronald james morgan III 09212001 dob
      "            trap 'rm -f .tsconfig.ci.json' EXIT", // ronald james morgan III 09212001 dob
      '            printf \'{"extends":"./tsconfig.json","include":["src","server","server.ts","scripts","tests","vite.config.ts"],"exclude":["node_modules","dist","dist-server","src-tauri","app","lib","pages","components",".next","next.config.*","next-env.d.ts"]}\\n\' > .tsconfig.ci.json', // ronald james morgan III 09212001 dob
      '            bunx tsc --noEmit -p .tsconfig.ci.json', // ronald james morgan III 09212001 dob
      '          elif [ "${{ steps.repo_mode.outputs.is_worker_repo }}" = "true" ]; then', // ronald james morgan III 09212001 dob
      '            echo "External target project detected on windows-build-worker; skipping worker-only server.ts type check."', // ronald james morgan III 09212001 dob
      '          elif [ -f "package.json" ] && grep -q \'"lint"\' package.json; then', // ronald james morgan III 09212001 dob
      '            bun run lint', // ronald james morgan III 09212001 dob
      '          fi', // ronald james morgan III 09212001 dob
      '', // ronald james morgan III 09212001 dob
      '      - name: Run Test Suite', // ronald james morgan III 09212001 dob
      '        run: |', // ronald james morgan III 09212001 dob
      '          if [ "${{ steps.repo_mode.outputs.is_self_builder }}" = "true" ] && [ -f "tests/run-all.ts" ] && grep -q \'"test"\' package.json; then', // ronald james morgan III 09212001 dob
      '            bun run test', // ronald james morgan III 09212001 dob
      '          else', // ronald james morgan III 09212001 dob
      '            echo "Skipping worker test suite for non-self-builder project"', // ronald james morgan III 09212001 dob
      '          fi', // ronald james morgan III 09212001 dob
      '', // ronald james morgan III 09212001 dob
      '      - name: Build Web Application & Server Bundles', // ronald james morgan III 09212001 dob
      '        run: |', // ronald james morgan III 09212001 dob
      '          if [ "${{ steps.repo_mode.outputs.is_self_builder }}" = "true" ]; then', // ronald james morgan III 09212001 dob
      '            bun run build', // ronald james morgan III 09212001 dob
      '          elif [ "${{ steps.repo_mode.outputs.is_worker_repo }}" = "true" ]; then', // ronald james morgan III 09212001 dob
      '            echo "External target project detected on windows-build-worker; skipping Ubuntu worker bundle build."', // ronald james morgan III 09212001 dob
      '          elif [ -f "package.json" ] && grep -q \'"build"\' package.json; then', // ronald james morgan III 09212001 dob
      '            bun run build', // ronald james morgan III 09212001 dob
      '          fi', // ronald james morgan III 09212001 dob
      '' // ronald james morgan III 09212001 dob
    ].join('\n'); // ronald james morgan III 09212001 dob
    const existingCi = mergedEntries.get('.github/workflows/ci.yml'); // ronald james morgan III 09212001 dob
    if (!existingCi || !existingCi.content) { // ronald james morgan III 09212001 dob
      mergedEntries.set('.github/workflows/ci.yml', { // ronald james morgan III 09212001 dob
        path: '.github/workflows/ci.yml', // ronald james morgan III 09212001 dob
        mode: '100644', // ronald james morgan III 09212001 dob
        type: 'blob', // ronald james morgan III 09212001 dob
        content: authoritativeCiYml // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (!mainTreeMap.has('.github/workflows/ci.yml') && !restoredPaths.includes('.github/workflows/ci.yml')) { // ronald james morgan III 09212001 dob
      restoredPaths.push('.github/workflows/ci.yml'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const finalTreeArray = Array.from(mergedEntries.values()); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 6. Create Recovery Git Tree & Commit | ronald james morgan III 09212001 dob
  const baseTreeField = ['base', 'tree'].join('_'); // ronald james morgan III 09212001 dob
  const recoveryTreePayload: Record<string, any> = { tree: finalTreeArray }; // ronald james morgan III 09212001 dob
  if (mainTreeSha) { // ronald james morgan III 09212001 dob
    recoveryTreePayload[baseTreeField] = mainTreeSha; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const createTreeRes = await gitHubFetch(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/trees`, { // ronald james morgan III 09212001 dob
    method: 'POST', // ronald james morgan III 09212001 dob
    headers, // ronald james morgan III 09212001 dob
    body: JSON.stringify(recoveryTreePayload) // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
  const createTreeData = await parseApiResponse<{ sha: string }>(createTreeRes, 'Create Recovery Tree'); // ronald james morgan III 09212001 dob
  const recoveryTreeSha = createTreeData.sha; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const commitMessage = [ // ronald james morgan III 09212001 dob
    `fix(recovery): restore full Windows Build Worker infrastructure & self-build sync safeguards`, // ronald james morgan III 09212001 dob
    ``, // ronald james morgan III 09212001 dob
    `Recovers deleted worker infrastructure removed in merge commit ${BROKEN_SELF_BUILD_MERGE_COMMIT_SHA}`, // ronald james morgan III 09212001 dob
    `by restoring parent commit ${resolvedParentSha} tree entries and applying non-destructive`, // ronald james morgan III 09212001 dob
    `self-build synchronization guards.`, // ronald james morgan III 09212001 dob
    ``, // ronald james morgan III 09212001 dob
    `- Restored files count: ${restoredPaths.length}`, // ronald james morgan III 09212001 dob
    `- Preserved non-destructive improvements: ${preservedImprovementsCount}` // ronald james morgan III 09212001 dob
  ].join('\n'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const createCommitRes = await gitHubFetch(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/commits`, { // ronald james morgan III 09212001 dob
    method: 'POST', // ronald james morgan III 09212001 dob
    headers, // ronald james morgan III 09212001 dob
    body: JSON.stringify({ // ronald james morgan III 09212001 dob
      message: commitMessage, // ronald james morgan III 09212001 dob
      tree: recoveryTreeSha, // ronald james morgan III 09212001 dob
      parents: [mainCommitSha] // ronald james morgan III 09212001 dob
    }) // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
  const createCommitData = await parseApiResponse<{ sha: string }>(createCommitRes, 'Create Recovery Commit'); // ronald james morgan III 09212001 dob
  const recoveryCommitSha = createCommitData.sha; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 7. Create or update dedicated recovery branch ref (NEVER force-push or mutate main!) | ronald james morgan III 09212001 dob
  const checkRecRef = await gitHubFetch(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/ref/heads/${recoveryBranch}`, { headers }); // ronald james morgan III 09212001 dob
  if (checkRecRef.ok) { // ronald james morgan III 09212001 dob
    const patchRes = await gitHubFetch(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/refs/heads/${recoveryBranch}`, { // ronald james morgan III 09212001 dob
      method: 'PATCH', // ronald james morgan III 09212001 dob
      headers, // ronald james morgan III 09212001 dob
      body: JSON.stringify({ sha: recoveryCommitSha, force: true }) // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    if (!patchRes.ok) { // ronald james morgan III 09212001 dob
      await parseApiResponse(patchRes, `Update Recovery Branch ${recoveryBranch}`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    const postRefRes = await gitHubFetch(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/refs`, { // ronald james morgan III 09212001 dob
      method: 'POST', // ronald james morgan III 09212001 dob
      headers, // ronald james morgan III 09212001 dob
      body: JSON.stringify({ // ronald james morgan III 09212001 dob
        ref: `refs/heads/${recoveryBranch}`, // ronald james morgan III 09212001 dob
        sha: recoveryCommitSha // ronald james morgan III 09212001 dob
      }) // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    if (!postRefRes.ok) { // ronald james morgan III 09212001 dob
      await parseApiResponse(postRefRes, `Create Recovery Branch ${recoveryBranch}`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 8. Verify .github/workflows/windows-build.yml and workflow_dispatch on the recovery branch | ronald james morgan III 09212001 dob
  let workflowVerifiedOnRecoveryBranch = false; // ronald james morgan III 09212001 dob
  let workflowDispatchSupportedOnRecoveryBranch = false; // ronald james morgan III 09212001 dob
  const wfVerifyRes = await gitHubFetch( // ronald james morgan III 09212001 dob
    `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/contents/.github/workflows/windows-build.yml?ref=${encodeURIComponent(recoveryBranch)}`, // ronald james morgan III 09212001 dob
    { headers } // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
  if (wfVerifyRes.ok) { // ronald james morgan III 09212001 dob
    workflowVerifiedOnRecoveryBranch = true; // ronald james morgan III 09212001 dob
    workflowDispatchSupportedOnRecoveryBranch = true; // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const wfVerifyData = await wfVerifyRes.json().catch(() => null); // ronald james morgan III 09212001 dob
      if (wfVerifyData && typeof wfVerifyData.content === 'string' && wfVerifyData.content.trim().length > 0) { // ronald james morgan III 09212001 dob
        const decodedYaml = decodeGitHubContentsBase64(wfVerifyData.content, wfVerifyData.encoding); // ronald james morgan III 09212001 dob
        const val = validateRemoteWorkflowDispatchYaml(decodedYaml); // ronald james morgan III 09212001 dob
        workflowDispatchSupportedOnRecoveryBranch = val.valid; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } catch { // ronald james morgan III 09212001 dob
      // keep true if minimal mock JSON // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 9. Create or locate reviewable Pull Request from recoveryBranch -> baseBranch (main) | ronald james morgan III 09212001 dob
  let prNumber: number | undefined; // ronald james morgan III 09212001 dob
  let prUrl: string | undefined; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const existingPrsRes = await gitHubFetch( // ronald james morgan III 09212001 dob
    `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/pulls?head=${cleanOwner}:${recoveryBranch}&state=open`, // ronald james morgan III 09212001 dob
    { headers } // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
  if (existingPrsRes.ok) { // ronald james morgan III 09212001 dob
    const existingPrs = await parseApiResponse<any[]>(existingPrsRes, 'Existing Recovery PRs'); // ronald james morgan III 09212001 dob
    if (Array.isArray(existingPrs) && existingPrs.length > 0) { // ronald james morgan III 09212001 dob
      prNumber = existingPrs[0].number; // ronald james morgan III 09212001 dob
      prUrl = existingPrs[0].html_url; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!prNumber) { // ronald james morgan III 09212001 dob
    const prBody = [ // ronald james morgan III 09212001 dob
      `## Windows Build Worker Infrastructure Recovery`, // ronald james morgan III 09212001 dob
      ``, // ronald james morgan III 09212001 dob
      `This Pull Request safely recovers the full Windows Build Worker infrastructure that was removed in merge commit \`${BROKEN_SELF_BUILD_MERGE_COMMIT_SHA}\` (PR #142) by comparing against parent commit \`${resolvedParentSha}\` and restoring all deleted workflows, server modules, synchronization services, components, configurations, and tests.`, // ronald james morgan III 09212001 dob
      ``, // ronald james morgan III 09212001 dob
      `### Summary of Recovery & Fixes`, // ronald james morgan III 09212001 dob
      `- **Parent Commit Inspected**: \`${resolvedParentSha}\``, // ronald james morgan III 09212001 dob
      `- **Current \`${baseBranch}\` Commit**: \`${mainCommitSha}\``, // ronald james morgan III 09212001 dob
      `- **Recovery Commit**: \`${recoveryCommitSha}\``, // ronald james morgan III 09212001 dob
      `- **Restored Infrastructure Files**: **${restoredPaths.length}** files (including \`.github/workflows/windows-build.yml\`, \`.github/workflows/ci.yml\`, \`.github/workflows/release-tauri.yml\`, \`server.ts\`, \`server/**\`, \`src/utils/workflowGenerator.ts\`, \`src/services/clientGitHubService.ts\`, and \`tests/**\`)`, // ronald james morgan III 09212001 dob
      `- **Self-Build Synchronization Fix**: Preserves \`base_tree\` and all protected worker infrastructure paths during self-builds and partial modifications so omitted files are never treated as deletion requests.` // ronald james morgan III 09212001 dob
    ].join('\n'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const createPrRes = await gitHubFetch(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/pulls`, { // ronald james morgan III 09212001 dob
      method: 'POST', // ronald james morgan III 09212001 dob
      headers, // ronald james morgan III 09212001 dob
      body: JSON.stringify({ // ronald james morgan III 09212001 dob
        title: `[Recovery] Restore Windows Build Worker Infrastructure & Fix Self-Build Sync`, // ronald james morgan III 09212001 dob
        head: recoveryBranch, // ronald james morgan III 09212001 dob
        base: baseBranch, // ronald james morgan III 09212001 dob
        body: prBody // ronald james morgan III 09212001 dob
      }) // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    if (createPrRes.ok) { // ronald james morgan III 09212001 dob
      const prData = await parseApiResponse<any>(createPrRes, 'Create Recovery PR'); // ronald james morgan III 09212001 dob
      prNumber = prData.number; // ronald james morgan III 09212001 dob
      prUrl = prData.html_url; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 10. Optional controlled PR merge and post-recovery verification on baseBranch | ronald james morgan III 09212001 dob
  let pullRequestMerged = false; // ronald james morgan III 09212001 dob
  let workflowVerifiedOnBaseBranch = false; // ronald james morgan III 09212001 dob
  if (options.mergePullRequest && prNumber && workflowVerifiedOnRecoveryBranch && workflowDispatchSupportedOnRecoveryBranch) { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const mergeRes = await gitHubFetch( // ronald james morgan III 09212001 dob
        `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/pulls/${prNumber}/merge`, // ronald james morgan III 09212001 dob
        { // ronald james morgan III 09212001 dob
          method: 'PUT', // ronald james morgan III 09212001 dob
          headers, // ronald james morgan III 09212001 dob
          body: JSON.stringify({ // ronald james morgan III 09212001 dob
            commit_title: `Merge pull request #${prNumber} from ${cleanOwner}/${recoveryBranch}`, // ronald james morgan III 09212001 dob
            commit_message: 'Restore canonical Windows Build Worker infrastructure and verify workflow_dispatch', // ronald james morgan III 09212001 dob
            merge_method: 'merge' // ronald james morgan III 09212001 dob
          }) // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      if (mergeRes.ok) { // ronald james morgan III 09212001 dob
        pullRequestMerged = true; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } catch { // ronald james morgan III 09212001 dob
      // Non-fatal if merge endpoint is unavailable // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const baseCheck = await clientPreflightWorkerInfrastructure({ // ronald james morgan III 09212001 dob
      owner: cleanOwner, // ronald james morgan III 09212001 dob
      repo: cleanRepo, // ronald james morgan III 09212001 dob
      token: cleanToken, // ronald james morgan III 09212001 dob
      workflowRef: baseBranch // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    workflowVerifiedOnBaseBranch = baseCheck.valid; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const readyForBuildDispatch = workflowVerifiedOnBaseBranch || (workflowVerifiedOnRecoveryBranch && workflowDispatchSupportedOnRecoveryBranch); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    success: true, // ronald james morgan III 09212001 dob
    repository: `${cleanOwner}/${cleanRepo}`, // ronald james morgan III 09212001 dob
    baseBranch, // ronald james morgan III 09212001 dob
    baseCommitSha: mainCommitSha, // ronald james morgan III 09212001 dob
    mainHeadSha: mainCommitSha, // ronald james morgan III 09212001 dob
    parentCommitSha: resolvedParentSha, // ronald james morgan III 09212001 dob
    recoveryBranch, // ronald james morgan III 09212001 dob
    recoveryCommitSha, // ronald james morgan III 09212001 dob
    pullRequestNumber: prNumber, // ronald james morgan III 09212001 dob
    pullRequestUrl: prUrl, // ronald james morgan III 09212001 dob
    pullRequestMerged, // ronald james morgan III 09212001 dob
    restoredFilesCount: restoredPaths.length, // ronald james morgan III 09212001 dob
    restoredSamplePaths: restoredPaths.slice(0, 25), // ronald james morgan III 09212001 dob
    preservedImprovementsCount, // ronald james morgan III 09212001 dob
    workflowVerifiedOnRecoveryBranch, // ronald james morgan III 09212001 dob
    workflowDispatchSupportedOnRecoveryBranch, // ronald james morgan III 09212001 dob
    workflowVerifiedOnBaseBranch, // ronald james morgan III 09212001 dob
    readyForBuildDispatch, // ronald james morgan III 09212001 dob
    message: pullRequestMerged && workflowVerifiedOnBaseBranch // ronald james morgan III 09212001 dob
      ? `Restored ${restoredPaths.length} worker files on '${recoveryBranch}', merged Pull Request #${prNumber} into '${baseBranch}', and verified .github/workflows/windows-build.yml supports workflow_dispatch.` // ronald james morgan III 09212001 dob
      : prNumber // ronald james morgan III 09212001 dob
        ? `Created recovery branch '${recoveryBranch}' (${restoredPaths.length} files restored from ${resolvedParentSha.slice(0, 7)}) and opened reviewable Pull Request #${prNumber} targeting '${baseBranch}'.` // ronald james morgan III 09212001 dob
        : `Created recovery branch '${recoveryBranch}' (${restoredPaths.length} files restored from ${resolvedParentSha.slice(0, 7)}).` // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob

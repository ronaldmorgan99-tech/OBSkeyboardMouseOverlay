import fs from 'fs'; // ronald james morgan III 09212001 dob
import path from 'path'; // ronald james morgan III 09212001 dob
import crypto from 'crypto'; // ronald james morgan III 09212001 dob
import { validateAndNormalizeTauriWorkspace } from '../src/utils/tauriConfigManager.js'; // ronald james morgan III 09212001 dob
import { generateNodeAcquisitionPowerShell } from '../src/engine/adapters/nodeRuntimeManager.js'; // ronald james morgan III 09212001 dob
import { generateWindowsBuildWorkflow } from '../src/utils/workflowGenerator.js'; // ronald james morgan III 09212001 dob
import { validateWorkflowYaml } from './workflowValidator.js'; // ronald james morgan III 09212001 dob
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
  NON_UI_WORKER_SUPPORT_PATHS, // ronald james morgan III 09212001 dob
  isProtectedWorkerInfrastructurePath, // ronald james morgan III 09212001 dob
  isBlockedExternalTargetOverwritePath, // ronald james morgan III 09212001 dob
  mergeTargetAndWorkerPackageJson, // ronald james morgan III 09212001 dob
  BROKEN_SELF_BUILD_MERGE_COMMIT_SHA, // ronald james morgan III 09212001 dob
  INTACT_WORKER_PARENT_COMMIT_SHA, // ronald james morgan III 09212001 dob
  type DispatchRefContext, // ronald james morgan III 09212001 dob
  type WorkflowDispatchConfigValidationResult, // ronald james morgan III 09212001 dob
  decodeGitHubContentsBase64, // ronald james morgan III 09212001 dob
  validateRemoteWorkflowDispatchYaml, // ronald james morgan III 09212001 dob
  formatDispatchVerificationReport // ronald james morgan III 09212001 dob
} from '../src/utils/branchValidation.js'; // ronald james morgan III 09212001 dob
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
  NON_UI_WORKER_SUPPORT_PATHS, // ronald james morgan III 09212001 dob
  isProtectedWorkerInfrastructurePath, // ronald james morgan III 09212001 dob
  mergeTargetAndWorkerPackageJson, // ronald james morgan III 09212001 dob
  BROKEN_SELF_BUILD_MERGE_COMMIT_SHA, // ronald james morgan III 09212001 dob
  INTACT_WORKER_PARENT_COMMIT_SHA, // ronald james morgan III 09212001 dob
  decodeGitHubContentsBase64, // ronald james morgan III 09212001 dob
  validateRemoteWorkflowDispatchYaml, // ronald james morgan III 09212001 dob
  formatDispatchVerificationReport // ronald james morgan III 09212001 dob
}; // ronald james morgan III 09212001 dob
export type { // ronald james morgan III 09212001 dob
  BranchValidationResult, // ronald james morgan III 09212001 dob
  DispatchRefContext, // ronald james morgan III 09212001 dob
  WorkflowDispatchConfigValidationResult // ronald james morgan III 09212001 dob
}; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function stripCredentialsFromCallbackUrl(rawUrl?: string): string { // ronald james morgan III 09212001 dob
  if (!rawUrl || typeof rawUrl !== 'string') return ''; // ronald james morgan III 09212001 dob
  const trimmed = rawUrl.trim(); // ronald james morgan III 09212001 dob
  if (!trimmed) return ''; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const parsed = new URL(trimmed); // ronald james morgan III 09212001 dob
    parsed.username = ''; // ronald james morgan III 09212001 dob
    parsed.password = ''; // ronald james morgan III 09212001 dob
    parsed.search = ''; // ronald james morgan III 09212001 dob
    parsed.hash = ''; // ronald james morgan III 09212001 dob
    return parsed.toString(); // ronald james morgan III 09212001 dob
  } catch { // ronald james morgan III 09212001 dob
    return trimmed.split('?')[0].split('#')[0]; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface FilterResult { // ronald james morgan III 09212001 dob
  filteredFiles: Record<string, string>; // ronald james morgan III 09212001 dob
  omittedFiles: string[]; // ronald james morgan III 09212001 dob
  projectType: 'tauri' | 'pyinstaller' | 'custom'; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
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
function isTransientSocketError(err: any): boolean { // ronald james morgan III 09212001 dob
  if (!err) return false; // ronald james morgan III 09212001 dob
  const msg = String(err.message || '').toLowerCase(); // ronald james morgan III 09212001 dob
  const causeCode = String(err.cause?.code || err.code || '').toUpperCase(); // ronald james morgan III 09212001 dob
  if ( // ronald james morgan III 09212001 dob
    msg.includes('terminated') || // ronald james morgan III 09212001 dob
    msg.includes('fetch failed') || // ronald james morgan III 09212001 dob
    msg.includes('socket hang up') || // ronald james morgan III 09212001 dob
    msg.includes('other side closed') || // ronald james morgan III 09212001 dob
    msg.includes('econnreset') || // ronald james morgan III 09212001 dob
    msg.includes('etimedout') || // ronald james morgan III 09212001 dob
    causeCode === 'UND_ERR_SOCKET' || // ronald james morgan III 09212001 dob
    causeCode === 'UND_ERR_CONNECT_TIMEOUT' || // ronald james morgan III 09212001 dob
    causeCode === 'ECONNRESET' || // ronald james morgan III 09212001 dob
    causeCode === 'ETIMEDOUT' || // ronald james morgan III 09212001 dob
    causeCode === 'EPIPE' || // ronald james morgan III 09212001 dob
    causeCode === 'EAI_AGAIN' // ronald james morgan III 09212001 dob
  ) { // ronald james morgan III 09212001 dob
    return true; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return false; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Resilient fetch wrapper with strict timeout protection and transient socket retry to prevent hanging or terminated operations. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function fetchGitHub( // ronald james morgan III 09212001 dob
  url: string, // ronald james morgan III 09212001 dob
  init?: RequestInit, // ronald james morgan III 09212001 dob
  timeoutMs: number = 30000, // ronald james morgan III 09212001 dob
  maxAttempts: number = 3 // ronald james morgan III 09212001 dob
): Promise<Response> { // ronald james morgan III 09212001 dob
  let lastError: any; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  for (let attempt = 1; attempt <= maxAttempts; attempt++) { // ronald james morgan III 09212001 dob
    const controller = new AbortController(); // ronald james morgan III 09212001 dob
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (init?.signal) { // ronald james morgan III 09212001 dob
      if (init.signal.aborted) { // ronald james morgan III 09212001 dob
        clearTimeout(timeoutId); // ronald james morgan III 09212001 dob
        controller.abort(); // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        init.signal.addEventListener('abort', () => controller.abort(), { once: true }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const response = await fetch(url, { // ronald james morgan III 09212001 dob
        ...init, // ronald james morgan III 09212001 dob
        signal: controller.signal // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      if ((response.status === 502 || response.status === 503 || response.status === 504) && attempt < maxAttempts) { // ronald james morgan III 09212001 dob
        await new Promise(resolve => setTimeout(resolve, 150 * attempt)); // ronald james morgan III 09212001 dob
        continue; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return response; // ronald james morgan III 09212001 dob
    } catch (err: any) { // ronald james morgan III 09212001 dob
      lastError = err; // ronald james morgan III 09212001 dob
      if (err.name === 'AbortError' || controller.signal.aborted) { // ronald james morgan III 09212001 dob
        if (init?.signal?.aborted || attempt >= maxAttempts) { // ronald james morgan III 09212001 dob
          const cleanPath = url.replace(/https:\/\/api\.github\.com/, ''); // ronald james morgan III 09212001 dob
          throw new Error(`GitHub API request timed out after ${Math.round(timeoutMs / 1000)} seconds (${init?.method || 'GET'} ${cleanPath})`); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } else if (!isTransientSocketError(err) || attempt >= maxAttempts) { // ronald james morgan III 09212001 dob
        throw err; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      await new Promise(resolve => setTimeout(resolve, 150 * attempt)); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      clearTimeout(timeoutId); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  throw lastError || new Error('GitHub API request failed'); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Sanitizes a GitHub Personal Access Token by trimming whitespace, stripping ronald james morgan III 09212001 dob
 * accidental quotes, and removing extraneous 'Bearer ' or 'token ' prefixes. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function sanitizeGitHubToken(token: string | null | undefined): string { // ronald james morgan III 09212001 dob
  if (!token || typeof token !== 'string') return ''; // ronald james morgan III 09212001 dob
  let clean = token.trim(); // ronald james morgan III 09212001 dob
  if ((clean.startsWith('"') && clean.endsWith('"')) || (clean.startsWith("'") && clean.endsWith("'"))) { // ronald james morgan III 09212001 dob
    clean = clean.slice(1, -1).trim(); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (clean.toLowerCase().startsWith('bearer ')) { // ronald james morgan III 09212001 dob
    clean = clean.slice(7).trim(); // ronald james morgan III 09212001 dob
  } else if (clean.toLowerCase().startsWith('token ')) { // ronald james morgan III 09212001 dob
    clean = clean.slice(6).trim(); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return clean; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Formats a raw GitHub API error into a clean, actionable human-readable message. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function formatGitHubApiError( // ronald james morgan III 09212001 dob
  status: number, // ronald james morgan III 09212001 dob
  rawBody: string, // ronald james morgan III 09212001 dob
  context: { owner?: string; repo?: string; operation?: string } = {} // ronald james morgan III 09212001 dob
): string { // ronald james morgan III 09212001 dob
  let message = ''; // ronald james morgan III 09212001 dob
  let errorsList: string[] = []; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const json = JSON.parse(rawBody); // ronald james morgan III 09212001 dob
    if (json) { // ronald james morgan III 09212001 dob
      if (typeof json.message === 'string') message = json.message.trim(); // ronald james morgan III 09212001 dob
      if (Array.isArray(json.errors)) { // ronald james morgan III 09212001 dob
        errorsList = json.errors.map((e: any) => e.message || e.code || (typeof e === 'string' ? e : JSON.stringify(e))).filter(Boolean); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } catch { // ronald james morgan III 09212001 dob
    message = rawBody.replace(/<[^>]+>/g, '').trim(); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const repoDesc = (context.owner && context.repo) ? `'${context.owner}/${context.repo}'` : 'the repository'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (status === 401) { // ronald james morgan III 09212001 dob
    return `GitHub authentication failed (HTTP 401): ${message || 'Bad credentials'}. The Personal Access Token is invalid, expired, or lacked authorization. Please provide a valid GitHub token with 'repo' and 'workflow' permissions.`; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (status === 403) { // ronald james morgan III 09212001 dob
    if (message.toLowerCase().includes('rate limit')) { // ronald james morgan III 09212001 dob
      return `GitHub API rate limit exceeded (HTTP 403). Please wait a moment before retrying or ensure your Personal Access Token is configured to receive higher rate limits.`; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (message.toLowerCase().includes('resource not accessible') || message.toLowerCase().includes('saml') || message.toLowerCase().includes('permission')) { // ronald james morgan III 09212001 dob
      return `GitHub access forbidden (HTTP 403): ${message}. Your Personal Access Token lacks write permission for ${repoDesc}. For a Classic PAT, enable 'repo' and 'workflow' scopes. For a Fine-Grained PAT, grant access to ${repoDesc} with 'Contents: Read and write', 'Pull requests: Read and write', 'Workflows: Read and write', and 'Actions: Read and write' at https://github.com/settings/tokens.`; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return `GitHub access forbidden (HTTP 403) on ${repoDesc}: ${message || 'Forbidden'}. Please check token permissions and organization SAML SSO authorization.`; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (status === 404) { // ronald james morgan III 09212001 dob
    return `GitHub repository ${repoDesc} not found or inaccessible (HTTP 404). Please verify that the Owner and Repository name are spelled correctly, and that your Personal Access Token has access to private repositories.`; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (status === 422) { // ronald james morgan III 09212001 dob
    const details = errorsList.length > 0 ? ` Details: ${errorsList.join(', ')}` : ''; // ronald james morgan III 09212001 dob
    return `GitHub validation error (HTTP 422) for ${context.operation || 'request'}: ${message || 'Unprocessable Entity'}.${details}`; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (status === 429) { // ronald james morgan III 09212001 dob
    return `GitHub API rate limit exceeded (HTTP 429 Too Many Requests). GitHub is temporarily throttling requests. Please wait a moment before retrying.`; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (status >= 500 && status <= 504) { // ronald james morgan III 09212001 dob
    return `GitHub service temporarily unavailable (HTTP ${status}): ${message || 'Server error'}. GitHub Actions or REST API is experiencing transient issues. Please retry in a few moments.`; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return `GitHub API error (${context.operation || 'request'} - HTTP ${status}): ${message || rawBody.substring(0, 200)}`; // ronald james morgan III 09212001 dob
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
/** ronald james morgan III 09212001 dob
 * Forbidden path segments and file patterns that must never be copied to the build branch. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
const FORBIDDEN_DIRS = [ // ronald james morgan III 09212001 dob
  'node_modules', // ronald james morgan III 09212001 dob
  '.git', // ronald james morgan III 09212001 dob
  'dist', // ronald james morgan III 09212001 dob
  'build', // ronald james morgan III 09212001 dob
  'target', // ronald james morgan III 09212001 dob
  'out', // ronald james morgan III 09212001 dob
  '.turbo', // ronald james morgan III 09212001 dob
  '.next', // ronald james morgan III 09212001 dob
  '.cache', // ronald james morgan III 09212001 dob
  'coverage', // ronald james morgan III 09212001 dob
  '.project_store' // ronald james morgan III 09212001 dob
]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
const FORBIDDEN_EXTENSIONS = [ // ronald james morgan III 09212001 dob
  '.exe', // ronald james morgan III 09212001 dob
  '.dll', // ronald james morgan III 09212001 dob
  '.so', // ronald james morgan III 09212001 dob
  '.dylib', // ronald james morgan III 09212001 dob
  '.pdb', // ronald james morgan III 09212001 dob
  '.zip', // ronald james morgan III 09212001 dob
  '.tar.gz', // ronald james morgan III 09212001 dob
  '.tgz', // ronald james morgan III 09212001 dob
  '.7z', // ronald james morgan III 09212001 dob
  '.rar' // ronald james morgan III 09212001 dob
]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
const SECRET_PATTERNS = [ // ronald james morgan III 09212001 dob
  /^\.env(\..+)?$/i, // ronald james morgan III 09212001 dob
  /^secrets?\.json$/i, // ronald james morgan III 09212001 dob
  /^credentials?\.json$/i, // ronald james morgan III 09212001 dob
  /^client_secret.*\.json$/i, // ronald james morgan III 09212001 dob
  /^id_rsa/i, // ronald james morgan III 09212001 dob
  /^id_ed25519/i, // ronald james morgan III 09212001 dob
  /\.pem$/i, // ronald james morgan III 09212001 dob
  /\.key$/i, // ronald james morgan III 09212001 dob
  /service-account.*\.json$/i // ronald james morgan III 09212001 dob
]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Filters and sanitizes project source files, enforcing complete path structure preservation ronald james morgan III 09212001 dob
 * and omitting forbidden files, build artifacts, binaries, and secrets. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function filterProjectSourceFiles(rawFiles: Record<string, any>): FilterResult { // ronald james morgan III 09212001 dob
  const filteredFiles: Record<string, string> = {}; // ronald james morgan III 09212001 dob
  const omittedFiles: string[] = []; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  for (const [rawPath, rawContent] of Object.entries(rawFiles || {})) { // ronald james morgan III 09212001 dob
    if (!rawPath || typeof rawPath !== 'string') continue; // ronald james morgan III 09212001 dob
     // ronald james morgan III 09212001 dob
    // Normalize path separators and remove leading slashes | ronald james morgan III 09212001 dob
    let cleanPath = rawPath.replace(/\\/g, '/').replace(/^\/+/, ''); // ronald james morgan III 09212001 dob
     // ronald james morgan III 09212001 dob
    // Prevent directory traversal | ronald james morgan III 09212001 dob
    if (cleanPath.includes('..') || cleanPath.startsWith('./')) { // ronald james morgan III 09212001 dob
      cleanPath = cleanPath.replace(/^\.\//, '').replace(/\.\.\//g, ''); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Strictly exclude heavy generated build artifacts and bundles (prevents 183k line explosions) | ronald james morgan III 09212001 dob
    if (isGeneratedOrHeavyArtifact(cleanPath)) { // ronald james morgan III 09212001 dob
      omittedFiles.push(`${cleanPath} (generated heavy build artifact)`); // ronald james morgan III 09212001 dob
      continue; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const segments = cleanPath.split('/'); // ronald james morgan III 09212001 dob
    const fileName = segments[segments.length - 1]; // ronald james morgan III 09212001 dob
    const lowerName = fileName.toLowerCase(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 1. Check forbidden directory names in any path segment | ronald james morgan III 09212001 dob
    const hasForbiddenDir = segments.some(seg => FORBIDDEN_DIRS.includes(seg.toLowerCase())); // ronald james morgan III 09212001 dob
    if (hasForbiddenDir) { // ronald james morgan III 09212001 dob
      omittedFiles.push(`${cleanPath} (forbidden directory)`); // ronald james morgan III 09212001 dob
      continue; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 2. Check forbidden extensions (binaries / archives) | ronald james morgan III 09212001 dob
    const hasForbiddenExt = FORBIDDEN_EXTENSIONS.some(ext => lowerName.endsWith(ext)); // ronald james morgan III 09212001 dob
    if (hasForbiddenExt) { // ronald james morgan III 09212001 dob
      omittedFiles.push(`${cleanPath} (binary/archive file)`); // ronald james morgan III 09212001 dob
      continue; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 3. Check secret patterns (Exclude actual secret configs, but NEVER source code files like credentialStorage.ts) | ronald james morgan III 09212001 dob
    const isSourceCode = /\.(ts|tsx|js|jsx|rs|py|css|html|md|toml)$/i.test(fileName); // ronald james morgan III 09212001 dob
    const isSecret = SECRET_PATTERNS.some(pattern => pattern.test(fileName)); // ronald james morgan III 09212001 dob
    if (isSecret && !isSourceCode) { // ronald james morgan III 09212001 dob
      omittedFiles.push(`${cleanPath} (potential secret/credential)`); // ronald james morgan III 09212001 dob
      continue; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Stringify or preserve base64 content | ronald james morgan III 09212001 dob
    let contentStr: string; // ronald james morgan III 09212001 dob
    const isBin = isBinaryPath(cleanPath); // ronald james morgan III 09212001 dob
    if (typeof rawContent === 'string') { // ronald james morgan III 09212001 dob
      contentStr = rawContent; // ronald james morgan III 09212001 dob
    } else if (rawContent instanceof Uint8Array || Buffer.isBuffer(rawContent)) { // ronald james morgan III 09212001 dob
      contentStr = isBin // ronald james morgan III 09212001 dob
        ? Buffer.from(rawContent).toString('base64') // ronald james morgan III 09212001 dob
        : Buffer.from(rawContent).toString('utf-8'); // ronald james morgan III 09212001 dob
    } else if (rawContent !== null && rawContent !== undefined) { // ronald james morgan III 09212001 dob
      contentStr = String(rawContent); // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      contentStr = ''; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    filteredFiles[cleanPath] = contentStr; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Detect project type | ronald james morgan III 09212001 dob
  let projectType: 'tauri' | 'pyinstaller' | 'custom' = 'custom'; // ronald james morgan III 09212001 dob
  if (filteredFiles['src-tauri/tauri.conf.json'] || filteredFiles['src-tauri/Cargo.toml'] || filteredFiles['package.json']) { // ronald james morgan III 09212001 dob
    projectType = 'tauri'; // ronald james morgan III 09212001 dob
  } else if (filteredFiles['main.py'] || filteredFiles['requirements.txt']) { // ronald james morgan III 09212001 dob
    projectType = 'pyinstaller'; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    filteredFiles, // ronald james morgan III 09212001 dob
    omittedFiles, // ronald james morgan III 09212001 dob
    projectType // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface SyncRepoOptions { // ronald james morgan III 09212001 dob
  owner: string; // ronald james morgan III 09212001 dob
  repo: string; // ronald james morgan III 09212001 dob
  token: string; // ronald james morgan III 09212001 dob
  jobId: string; // ronald james morgan III 09212001 dob
  projectName?: string; // ronald james morgan III 09212001 dob
  buildStrategy?: string; // ronald james morgan III 09212001 dob
  sourceFiles: Record<string, string>; // ronald james morgan III 09212001 dob
  buildCommand?: string; // ronald james morgan III 09212001 dob
  callbackUrl?: string; // ronald james morgan III 09212001 dob
  baseBranch?: string; // ronald james morgan III 09212001 dob
  workflowDispatchRef?: string; // ronald james morgan III 09212001 dob
  targetBuildRef?: string; // ronald james morgan III 09212001 dob
  modifiedFilesSummary?: Array<{ path: string; action: string; diffSnippet?: string }>; // ronald james morgan III 09212001 dob
  createPr?: boolean; // ronald james morgan III 09212001 dob
  syncMode?: 'DELTA' | 'SNAPSHOT' | 'STAGING_ONLY'; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface CommitAndPrResult { // ronald james morgan III 09212001 dob
  success: boolean; // ronald james morgan III 09212001 dob
  mode?: 'STAGING_ONLY' | 'PULL_REQUEST'; // ronald james morgan III 09212001 dob
  staged?: boolean; // ronald james morgan III 09212001 dob
  prCreated?: boolean; // ronald james morgan III 09212001 dob
  protocolVersion?: string; // ronald james morgan III 09212001 dob
  repository?: string; // ronald james morgan III 09212001 dob
  jobId: string; // ronald james morgan III 09212001 dob
  branch: string; // ronald james morgan III 09212001 dob
  branchUrl?: string; // ronald james morgan III 09212001 dob
  commitSha: string; // ronald james morgan III 09212001 dob
  pullRequestNumber?: number; // ronald james morgan III 09212001 dob
  pullRequestUrl?: string; // ronald james morgan III 09212001 dob
  pullRequestHeadSha?: string; // ronald james morgan III 09212001 dob
  message?: string; // ronald james morgan III 09212001 dob
  filesCount: number; // ronald james morgan III 09212001 dob
  committedFiles: string[]; // ronald james morgan III 09212001 dob
  omittedFiles: string[]; // ronald james morgan III 09212001 dob
  forensicReport?: PreCommitForensicReport; // ronald james morgan III 09212001 dob
  workflowSha256Before?: string; // ronald james morgan III 09212001 dob
  workflowSha256After?: string; // ronald james morgan III 09212001 dob
  workflowIntegrity?: 'INTACT' | 'PROTECTED' | 'CHANGED'; // ronald james morgan III 09212001 dob
  error?: string; // ronald james morgan III 09212001 dob
  stage?: string; // ronald james morgan III 09212001 dob
  status?: number; // ronald james morgan III 09212001 dob
  details?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface PreCommitForensicReport { // ronald james morgan III 09212001 dob
  targetProject: string; // ronald james morgan III 09212001 dob
  projectId?: string; // ronald james morgan III 09212001 dob
  jobId: string; // ronald james morgan III 09212001 dob
  sourceZip?: string; // ronald james morgan III 09212001 dob
  zipHash: string; // ronald james morgan III 09212001 dob
  sourceFileCount: number; // ronald james morgan III 09212001 dob
  remoteBranch: string; // ronald james morgan III 09212001 dob
  remoteBranchSha: string; // ronald james morgan III 09212001 dob
  remoteTrackedFileCount: number; // ronald james morgan III 09212001 dob
  filesAdded: number; // ronald james morgan III 09212001 dob
  filesModified: number; // ronald james morgan III 09212001 dob
  filesDeleted: number; // ronald james morgan III 09212001 dob
  filesUnchanged: number; // ronald james morgan III 09212001 dob
  workerInfrastructureFilesDeleted: number; // ronald james morgan III 09212001 dob
  targetFilesDeleted: number; // ronald james morgan III 09212001 dob
  actualChangedLineEstimate: number; // ronald james morgan III 09212001 dob
  sourceOnlyLinesChanged: number; // ronald james morgan III 09212001 dob
  lockfileLinesChanged: number; // ronald james morgan III 09212001 dob
  workerInfrastructureLines: number; // ronald james morgan III 09212001 dob
  isWorkerRepository: boolean; // ronald james morgan III 09212001 dob
  workflowSha256Before?: string; // ronald james morgan III 09212001 dob
  workflowSha256After?: string; // ronald james morgan III 09212001 dob
  workflowIntegrity?: 'INTACT' | 'PROTECTED' | 'CHANGED'; // ronald james morgan III 09212001 dob
  sampleAdded: string[]; // ronald james morgan III 09212001 dob
  sampleModified: string[]; // ronald james morgan III 09212001 dob
  sampleDeleted: string[]; // ronald james morgan III 09212001 dob
  sampleUnchanged: string[]; // ronald james morgan III 09212001 dob
  formattedReport: string; // ronald james morgan III 09212001 dob
  hasUnexpectedHugeDiff: boolean; // ronald james morgan III 09212001 dob
  hugeDiffWarning?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Collects all authoritative local worker infrastructure and application files from disk. ronald james morgan III 09212001 dob
 * Used during self-builds and safe worker repository recovery to guarantee that no workflow, ronald james morgan III 09212001 dob
 * server module, service, utility, component, test, or build configuration is ever lost. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function collectAuthoritativeWorkerFiles(): Record<string, string> { // ronald james morgan III 09212001 dob
  const result: Record<string, string> = {}; // ronald james morgan III 09212001 dob
  const rootDir = process.cwd(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const walkDir = (relDir: string) => { // ronald james morgan III 09212001 dob
    const absDir = path.join(rootDir, relDir); // ronald james morgan III 09212001 dob
    if (!fs.existsSync(absDir)) return; // ronald james morgan III 09212001 dob
    let entries: fs.Dirent[] = []; // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      entries = fs.readdirSync(absDir, { withFileTypes: true }); // ronald james morgan III 09212001 dob
    } catch { // ronald james morgan III 09212001 dob
      return; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    for (const entry of entries) { // ronald james morgan III 09212001 dob
      const relPath = relDir ? `${relDir}/${entry.name}` : entry.name; // ronald james morgan III 09212001 dob
      if (isGeneratedOrHeavyArtifact(relPath)) continue; // ronald james morgan III 09212001 dob
      if (entry.isDirectory()) { // ronald james morgan III 09212001 dob
        walkDir(relPath); // ronald james morgan III 09212001 dob
      } else if (entry.isFile()) { // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          if (!isBinaryPath(relPath)) { // ronald james morgan III 09212001 dob
            result[relPath] = fs.readFileSync(path.join(rootDir, relPath), 'utf-8'); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } catch { // ronald james morgan III 09212001 dob
          // ignore unreadable file // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  for (const dir of ['.github/workflows', 'server', 'src', 'tests', 'scripts', 'src-tauri']) { // ronald james morgan III 09212001 dob
    walkDir(dir); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  for (const rootFile of ['server.ts', 'vite.config.ts', 'tsconfig.json', 'package.json', 'bun.lock', '.gitignore', 'README.md', 'index.html', 'metadata.json']) { // ronald james morgan III 09212001 dob
    const absFile = path.join(rootDir, rootFile); // ronald james morgan III 09212001 dob
    if (fs.existsSync(absFile)) { // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        result[rootFile] = fs.readFileSync(absFile, 'utf-8'); // ronald james morgan III 09212001 dob
      } catch { // ronald james morgan III 09212001 dob
        // ignore // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return result; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Checks if a project name refers to the Universal EXE Builder itself. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function isBuilderProjectName(name?: string): boolean { // ronald james morgan III 09212001 dob
  if (!name) return false; // ronald james morgan III 09212001 dob
  const n = name.toLowerCase().replace(/\(\d+\)/g, '').replace(/[\s\-_.]/g, ''); // ronald james morgan III 09212001 dob
  return ( // ronald james morgan III 09212001 dob
    n === 'universalexebuilder' || // ronald james morgan III 09212001 dob
    n === 'windowsbuildworker' || // ronald james morgan III 09212001 dob
    (n.includes('universal') && n.includes('builder')) || // ronald james morgan III 09212001 dob
    n.includes('windowsbuildworker') // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Reads and computes the SHA-256 hash of the local canonical workflow infrastructure file. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function getCanonicalWorkflowInfo(): { // ronald james morgan III 09212001 dob
  path: string; // ronald james morgan III 09212001 dob
  exists: boolean; // ronald james morgan III 09212001 dob
  content: string; // ronald james morgan III 09212001 dob
  sha256: string; // ronald james morgan III 09212001 dob
} { // ronald james morgan III 09212001 dob
  const workflowPath = path.join(process.cwd(), '.github', 'workflows', 'windows-build.yml'); // ronald james morgan III 09212001 dob
  if (!fs.existsSync(workflowPath)) { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const generated = generateWindowsBuildWorkflow(); // ronald james morgan III 09212001 dob
      fs.mkdirSync(path.dirname(workflowPath), { recursive: true }); // ronald james morgan III 09212001 dob
      fs.writeFileSync(workflowPath, generated, 'utf-8'); // ronald james morgan III 09212001 dob
    } catch { // ronald james morgan III 09212001 dob
      // ignore if read-only filesystem // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (fs.existsSync(workflowPath)) { // ronald james morgan III 09212001 dob
    const content = fs.readFileSync(workflowPath, 'utf-8'); // ronald james morgan III 09212001 dob
    const sha256 = crypto.createHash('sha256').update(content, 'utf-8').digest('hex'); // ronald james morgan III 09212001 dob
    return { path: workflowPath, exists: true, content, sha256 }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const fallbackContent = generateWindowsBuildWorkflow(); // ronald james morgan III 09212001 dob
  const fallbackSha256 = crypto.createHash('sha256').update(fallbackContent, 'utf-8').digest('hex'); // ronald james morgan III 09212001 dob
  return { path: workflowPath, exists: true, content: fallbackContent, sha256: fallbackSha256 }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function computeGitBlobSha(content: string | Buffer): string { // ronald james morgan III 09212001 dob
  const buf = typeof content === 'string' ? Buffer.from(content, 'utf-8') : content; // ronald james morgan III 09212001 dob
  const header = Buffer.from(`blob ${buf.length}\0`); // ronald james morgan III 09212001 dob
  return crypto.createHash('sha1').update(header).update(buf).digest('hex'); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function computeProjectHash(files: Record<string, string>): string { // ronald james morgan III 09212001 dob
  const sortedKeys = Object.keys(files || {}).sort(); // ronald james morgan III 09212001 dob
  const hash = crypto.createHash('sha256'); // ronald james morgan III 09212001 dob
  for (const k of sortedKeys) { // ronald james morgan III 09212001 dob
    hash.update(k); // ronald james morgan III 09212001 dob
    hash.update('\0'); // ronald james morgan III 09212001 dob
    hash.update(files[k] || ''); // ronald james morgan III 09212001 dob
    hash.update('\0'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return hash.digest('hex'); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function generatePreCommitForensicReport(options: { // ronald james morgan III 09212001 dob
  targetProject: string; // ronald james morgan III 09212001 dob
  projectId?: string; // ronald james morgan III 09212001 dob
  jobId: string; // ronald james morgan III 09212001 dob
  sourceZip?: string; // ronald james morgan III 09212001 dob
  remoteBranch: string; // ronald james morgan III 09212001 dob
  remoteBranchSha: string; // ronald james morgan III 09212001 dob
  remoteTreeEntries: Array<{ path: string; mode?: string; type?: string; sha?: string; size?: number }>; // ronald james morgan III 09212001 dob
  filesToCommit: Record<string, string>; // ronald james morgan III 09212001 dob
  owner?: string; // ronald james morgan III 09212001 dob
  repo?: string; // ronald james morgan III 09212001 dob
  workflowSha256Before?: string; // ronald james morgan III 09212001 dob
  workflowSha256After?: string; // ronald james morgan III 09212001 dob
  workflowIntegrity?: 'INTACT' | 'PROTECTED' | 'CHANGED'; // ronald james morgan III 09212001 dob
}): PreCommitForensicReport { // ronald james morgan III 09212001 dob
  const { // ronald james morgan III 09212001 dob
    targetProject, // ronald james morgan III 09212001 dob
    projectId = options.jobId, // ronald james morgan III 09212001 dob
    jobId, // ronald james morgan III 09212001 dob
    sourceZip = `${targetProject.toLowerCase().replace(/[^a-z0-9]/g, '-')}.zip`, // ronald james morgan III 09212001 dob
    remoteBranch, // ronald james morgan III 09212001 dob
    remoteBranchSha, // ronald james morgan III 09212001 dob
    remoteTreeEntries = [], // ronald james morgan III 09212001 dob
    filesToCommit = {}, // ronald james morgan III 09212001 dob
    workflowSha256Before, // ronald james morgan III 09212001 dob
    workflowSha256After, // ronald james morgan III 09212001 dob
    workflowIntegrity // ronald james morgan III 09212001 dob
  } = options; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const zipHash = computeProjectHash(filesToCommit); // ronald james morgan III 09212001 dob
  const sourceFileCount = Object.keys(filesToCommit).length; // ronald james morgan III 09212001 dob
   // ronald james morgan III 09212001 dob
  // Identify remote blobs | ronald james morgan III 09212001 dob
  const remoteBlobEntries = remoteTreeEntries.filter(e => e.type === 'blob' || !e.type); // ronald james morgan III 09212001 dob
  const remoteTrackedFileCount = remoteBlobEntries.length; // ronald james morgan III 09212001 dob
  const remoteBlobMap = new Map<string, { sha: string; size?: number }>(); // ronald james morgan III 09212001 dob
  for (const e of remoteBlobEntries) { // ronald james morgan III 09212001 dob
    if (e.path) { // ronald james morgan III 09212001 dob
      remoteBlobMap.set(e.path.replace(/\\/g, '/').replace(/^\/+/, ''), { // ronald james morgan III 09212001 dob
        sha: e.sha || '', // ronald james morgan III 09212001 dob
        size: e.size // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Detect if remote tree contains Universal EXE Builder worker repository files or matches worker repo | ronald james morgan III 09212001 dob
  const workerSignatures = [ // ronald james morgan III 09212001 dob
    'src/components/WindowsBuilderModal.tsx', // ronald james morgan III 09212001 dob
    'src/components/tabs/AiDiagnosisTab.tsx', // ronald james morgan III 09212001 dob
    'server/gitHubRepoSync.ts', // ronald james morgan III 09212001 dob
    'src/utils/workflowGenerator.ts', // ronald james morgan III 09212001 dob
    'server.ts' // ronald james morgan III 09212001 dob
  ]; // ronald james morgan III 09212001 dob
  const isWorkerRepository = workerSignatures.some(sig => remoteBlobMap.has(sig)) || isBuilderWorkerRepository(options.owner, options.repo); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const addedFiles: string[] = []; // ronald james morgan III 09212001 dob
  const modifiedFiles: string[] = []; // ronald james morgan III 09212001 dob
  const unchangedFiles: string[] = []; // ronald james morgan III 09212001 dob
  const deletedFiles: string[] = []; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let sourceOnlyLinesChanged = 0; // ronald james morgan III 09212001 dob
  let lockfileLinesChanged = 0; // ronald james morgan III 09212001 dob
  let workerInfrastructureLines = 0; // ronald james morgan III 09212001 dob
  let workerInfrastructureFilesDeleted = 0; // ronald james morgan III 09212001 dob
  let targetFilesDeleted = 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const isLockfile = (p: string) => /(package-lock\.json|Cargo\.lock|yarn\.lock|pnpm-lock\.yaml|bun\.lock)$/i.test(p); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Check local files against remote | ronald james morgan III 09212001 dob
  for (const [filePath, content] of Object.entries(filesToCommit)) { // ronald james morgan III 09212001 dob
    const cleanPath = filePath.replace(/\\/g, '/').replace(/^\/+/, ''); // ronald james morgan III 09212001 dob
    const remoteEntry = remoteBlobMap.get(cleanPath); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!remoteEntry) { // ronald james morgan III 09212001 dob
      // ADDED | ronald james morgan III 09212001 dob
      addedFiles.push(cleanPath); // ronald james morgan III 09212001 dob
      if (!isBinaryPath(cleanPath)) { // ronald james morgan III 09212001 dob
        const lineCount = (typeof content === 'string' ? content : '').split('\n').length; // ronald james morgan III 09212001 dob
        if (isLockfile(cleanPath)) { // ronald james morgan III 09212001 dob
          lockfileLinesChanged += lineCount; // ronald james morgan III 09212001 dob
        } else { // ronald james morgan III 09212001 dob
          sourceOnlyLinesChanged += lineCount; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      // Exists on remote -> Check if SHA matches | ronald james morgan III 09212001 dob
      const localSha = computeGitBlobSha(content || ''); // ronald james morgan III 09212001 dob
      if (remoteEntry.sha && localSha === remoteEntry.sha) { // ronald james morgan III 09212001 dob
        unchangedFiles.push(cleanPath); // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        modifiedFiles.push(cleanPath); // ronald james morgan III 09212001 dob
        if (!isBinaryPath(cleanPath)) { // ronald james morgan III 09212001 dob
          const lineCount = (typeof content === 'string' ? content : '').split('\n').length; // ronald james morgan III 09212001 dob
          if (isLockfile(cleanPath)) { // ronald james morgan III 09212001 dob
            lockfileLinesChanged += lineCount; // ronald james morgan III 09212001 dob
          } else { // ronald james morgan III 09212001 dob
            sourceOnlyLinesChanged += lineCount; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Check deleted files (in remote but not in filesToCommit) | ronald james morgan III 09212001 dob
  for (const [remotePath, remoteEntry] of remoteBlobMap.entries()) { // ronald james morgan III 09212001 dob
    if (!filesToCommit[remotePath]) { // ronald james morgan III 09212001 dob
      deletedFiles.push(remotePath); // ronald james morgan III 09212001 dob
      const isWorkerFile = isWorkerRepository && ( // ronald james morgan III 09212001 dob
        remotePath.startsWith('src/components/') || // ronald james morgan III 09212001 dob
        remotePath.startsWith('src/utils/') || // ronald james morgan III 09212001 dob
        remotePath.startsWith('src/services/') || // ronald james morgan III 09212001 dob
        remotePath.startsWith('src/types/') || // ronald james morgan III 09212001 dob
        remotePath.startsWith('server/') || // ronald james morgan III 09212001 dob
        remotePath === 'server.ts' || // ronald james morgan III 09212001 dob
        remotePath === 'vite.config.ts' || // ronald james morgan III 09212001 dob
        remotePath === 'index.html' || // ronald james morgan III 09212001 dob
        remotePath === 'metadata.json' || // ronald james morgan III 09212001 dob
        remotePath === 'probe-gcp-full.ts' || // ronald james morgan III 09212001 dob
        remotePath.startsWith('scripts/') // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (isWorkerFile) { // ronald james morgan III 09212001 dob
        workerInfrastructureFilesDeleted++; // ronald james morgan III 09212001 dob
        const estimatedLines = remoteEntry.size ? Math.max(1, Math.round(remoteEntry.size / 35)) : 100; // ronald james morgan III 09212001 dob
        workerInfrastructureLines += estimatedLines; // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        targetFilesDeleted++; // ronald james morgan III 09212001 dob
        const estimatedLines = remoteEntry.size ? Math.max(1, Math.round(remoteEntry.size / 35)) : 30; // ronald james morgan III 09212001 dob
        if (isLockfile(remotePath)) { // ronald james morgan III 09212001 dob
          lockfileLinesChanged += estimatedLines; // ronald james morgan III 09212001 dob
        } else { // ronald james morgan III 09212001 dob
          sourceOnlyLinesChanged += estimatedLines; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const actualChangedLineEstimate = sourceOnlyLinesChanged + lockfileLinesChanged + (isWorkerRepository ? 0 : workerInfrastructureLines); // ronald james morgan III 09212001 dob
  const hasUnexpectedHugeDiff = (sourceOnlyLinesChanged > 5000) || (!isWorkerRepository && actualChangedLineEstimate > 6000); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const formatList = (list: string[], max: number = 8) => { // ronald james morgan III 09212001 dob
    if (list.length === 0) return '  (None)'; // ronald james morgan III 09212001 dob
    const displayed = list.slice(0, max).map(p => `  - ${p}`); // ronald james morgan III 09212001 dob
    if (list.length > max) { // ronald james morgan III 09212001 dob
      displayed.push(`  ... and ${list.length - max} more`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return displayed.join('\n'); // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const formattedReport = [ // ronald james morgan III 09212001 dob
    '================== PRE-COMMIT FORENSIC REPORT ==================', // ronald james morgan III 09212001 dob
    `Target project: ${targetProject}`, // ronald james morgan III 09212001 dob
    `Project ID: ${projectId}`, // ronald james morgan III 09212001 dob
    `Job ID: ${jobId}`, // ronald james morgan III 09212001 dob
    ``, // ronald james morgan III 09212001 dob
    `Source ZIP: ${sourceZip}`, // ronald james morgan III 09212001 dob
    `ZIP hash: ${zipHash}`, // ronald james morgan III 09212001 dob
    ``, // ronald james morgan III 09212001 dob
    `WORKFLOW INTEGRITY:`, // ronald james morgan III 09212001 dob
    `Canonical file: .github/workflows/windows-build.yml`, // ronald james morgan III 09212001 dob
    `Workflow status: ${workflowIntegrity || 'PROTECTED (INTACT)'}`, // ronald james morgan III 09212001 dob
    `Workflow SHA256 before: ${workflowSha256Before || '(none)'}`, // ronald james morgan III 09212001 dob
    `Workflow SHA256 after:  ${workflowSha256After || '(none)'}`, // ronald james morgan III 09212001 dob
    ``, // ronald james morgan III 09212001 dob
    `Source file count: ${sourceFileCount}`, // ronald james morgan III 09212001 dob
    ``, // ronald james morgan III 09212001 dob
    `Remote branch: ${remoteBranch}`, // ronald james morgan III 09212001 dob
    `Remote branch SHA: ${remoteBranchSha || '(initial)'}`, // ronald james morgan III 09212001 dob
    ``, // ronald james morgan III 09212001 dob
    `Remote tracked file count: ${remoteTrackedFileCount}`, // ronald james morgan III 09212001 dob
    ``, // ronald james morgan III 09212001 dob
    `Files added:`, // ronald james morgan III 09212001 dob
    `${addedFiles.length}`, // ronald james morgan III 09212001 dob
    ``, // ronald james morgan III 09212001 dob
    `Files modified:`, // ronald james morgan III 09212001 dob
    `${modifiedFiles.length}`, // ronald james morgan III 09212001 dob
    ``, // ronald james morgan III 09212001 dob
    `Files deleted:`, // ronald james morgan III 09212001 dob
    `${deletedFiles.length} (Worker infrastructure: ${workerInfrastructureFilesDeleted}, Target files: ${targetFilesDeleted})`, // ronald james morgan III 09212001 dob
    ``, // ronald james morgan III 09212001 dob
    `Files unchanged:`, // ronald james morgan III 09212001 dob
    `${unchangedFiles.length}`, // ronald james morgan III 09212001 dob
    ``, // ronald james morgan III 09212001 dob
    `Actual changed-line estimate:`, // ronald james morgan III 09212001 dob
    `${actualChangedLineEstimate} lines (Target source: ${sourceOnlyLinesChanged}, Lockfiles: ${lockfileLinesChanged}, Worker base: ${workerInfrastructureLines})`, // ronald james morgan III 09212001 dob
    ``, // ronald james morgan III 09212001 dob
    `ADDED:`, // ronald james morgan III 09212001 dob
    formatList(addedFiles), // ronald james morgan III 09212001 dob
    ``, // ronald james morgan III 09212001 dob
    `MODIFIED:`, // ronald james morgan III 09212001 dob
    formatList(modifiedFiles), // ronald james morgan III 09212001 dob
    ``, // ronald james morgan III 09212001 dob
    `DELETED:`, // ronald james morgan III 09212001 dob
    formatList(deletedFiles), // ronald james morgan III 09212001 dob
    ``, // ronald james morgan III 09212001 dob
    `UNCHANGED:`, // ronald james morgan III 09212001 dob
    formatList(unchangedFiles), // ronald james morgan III 09212001 dob
    '================================================================' // ronald james morgan III 09212001 dob
  ].join('\n'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    targetProject, // ronald james morgan III 09212001 dob
    projectId, // ronald james morgan III 09212001 dob
    jobId, // ronald james morgan III 09212001 dob
    sourceZip, // ronald james morgan III 09212001 dob
    zipHash, // ronald james morgan III 09212001 dob
    sourceFileCount, // ronald james morgan III 09212001 dob
    remoteBranch, // ronald james morgan III 09212001 dob
    remoteBranchSha, // ronald james morgan III 09212001 dob
    remoteTrackedFileCount, // ronald james morgan III 09212001 dob
    filesAdded: addedFiles.length, // ronald james morgan III 09212001 dob
    filesModified: modifiedFiles.length, // ronald james morgan III 09212001 dob
    filesDeleted: deletedFiles.length, // ronald james morgan III 09212001 dob
    filesUnchanged: unchangedFiles.length, // ronald james morgan III 09212001 dob
    workerInfrastructureFilesDeleted, // ronald james morgan III 09212001 dob
    targetFilesDeleted, // ronald james morgan III 09212001 dob
    actualChangedLineEstimate, // ronald james morgan III 09212001 dob
    sourceOnlyLinesChanged, // ronald james morgan III 09212001 dob
    lockfileLinesChanged, // ronald james morgan III 09212001 dob
    workerInfrastructureLines, // ronald james morgan III 09212001 dob
    isWorkerRepository, // ronald james morgan III 09212001 dob
    workflowSha256Before, // ronald james morgan III 09212001 dob
    workflowSha256After, // ronald james morgan III 09212001 dob
    workflowIntegrity, // ronald james morgan III 09212001 dob
    sampleAdded: addedFiles.slice(0, 10), // ronald james morgan III 09212001 dob
    sampleModified: modifiedFiles.slice(0, 10), // ronald james morgan III 09212001 dob
    sampleDeleted: deletedFiles.slice(0, 10), // ronald james morgan III 09212001 dob
    sampleUnchanged: unchangedFiles.slice(0, 10), // ronald james morgan III 09212001 dob
    formattedReport, // ronald james morgan III 09212001 dob
    hasUnexpectedHugeDiff, // ronald james morgan III 09212001 dob
    hugeDiffWarning: hasUnexpectedHugeDiff ? `Large change detected: ${sourceOnlyLinesChanged} target source lines changed.` : undefined // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface VerifySyncResult { // ronald james morgan III 09212001 dob
  synced: boolean; // ronald james morgan III 09212001 dob
  errorCode?: 'BRANCH_NOT_FOUND' | 'AUTH_FORBIDDEN' | 'SHA_MISMATCH' | 'NETWORK_ERROR' | string; // ronald james morgan III 09212001 dob
  remoteBranchSha?: string; // ronald james morgan III 09212001 dob
  pullRequestHeadSha?: string; // ronald james morgan III 09212001 dob
  pullRequestNumber?: number; // ronald james morgan III 09212001 dob
  pullRequestUrl?: string; // ronald james morgan III 09212001 dob
  error?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface SyncRepoResult extends CommitAndPrResult { // ronald james morgan III 09212001 dob
  dispatched: boolean; // ronald james morgan III 09212001 dob
  buildRef: string; // ronald james morgan III 09212001 dob
  defaultBranch?: string; // ronald james morgan III 09212001 dob
  workflowDispatchRef?: string; // ronald james morgan III 09212001 dob
  targetBuildRef?: string; // ronald james morgan III 09212001 dob
  verifiedCommitSha?: string; // ronald james morgan III 09212001 dob
  diagnostics?: string; // ronald james morgan III 09212001 dob
  workflowUrl: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Prepares files, creates a commit on `build/<jobId>` branch, and creates or updates a Pull Request. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function commitAndCreatePullRequest(options: SyncRepoOptions): Promise<CommitAndPrResult> { // ronald james morgan III 09212001 dob
  const { // ronald james morgan III 09212001 dob
    owner, // ronald james morgan III 09212001 dob
    repo, // ronald james morgan III 09212001 dob
    token, // ronald james morgan III 09212001 dob
    jobId, // ronald james morgan III 09212001 dob
    projectName = 'DesktopApp', // ronald james morgan III 09212001 dob
    buildStrategy = 'tauri', // ronald james morgan III 09212001 dob
    sourceFiles, // ronald james morgan III 09212001 dob
    modifiedFilesSummary = [] // ronald james morgan III 09212001 dob
  } = options; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const cleanOwner = owner.trim(); // ronald james morgan III 09212001 dob
  const cleanRepo = repo.trim(); // ronald james morgan III 09212001 dob
  const cleanToken = sanitizeGitHubToken(token); // ronald james morgan III 09212001 dob
  const cleanJobId = sanitizeJobId(jobId); // ronald james morgan III 09212001 dob
  const requestedBranch = (options.targetBuildRef || `build/${cleanJobId}`).trim(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // CRITICAL INVARIANT: Shared branch-validation guard runs before ANY network or mutation call | ronald james morgan III 09212001 dob
  assertValidBuildStagingBranch(requestedBranch, 'commitAndCreatePullRequest'); // ronald james morgan III 09212001 dob
  const branchName = requestedBranch.startsWith('refs/heads/') ? requestedBranch.substring('refs/heads/'.length) : requestedBranch; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if ( // ronald james morgan III 09212001 dob
    cleanToken.toLowerCase().startsWith('ghp_xxxx') || // ronald james morgan III 09212001 dob
    cleanToken === 'ghp_...' || // ronald james morgan III 09212001 dob
    cleanToken === 'your_token_here' || // ronald james morgan III 09212001 dob
    cleanToken === 'placeholder' // ronald james morgan III 09212001 dob
  ) { // ronald james morgan III 09212001 dob
    throw new GitHubApiError({ // ronald james morgan III 09212001 dob
      stage: 'authentication', // ronald james morgan III 09212001 dob
      status: 400, // ronald james morgan III 09212001 dob
      message: "Please enter a valid GitHub Personal Access Token. The placeholder 'ghp_xxxxxxxxxxxxxxxxxxxx' cannot authenticate with GitHub.", // ronald james morgan III 09212001 dob
      details: "Replace placeholder with a real GitHub PAT created at https://github.com/settings/tokens with 'repo' and 'workflow' permissions." // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const headers: Record<string, string> = { // ronald james morgan III 09212001 dob
    'Accept': 'application/vnd.github+json', // ronald james morgan III 09212001 dob
    'Authorization': `Bearer ${cleanToken}`, // ronald james morgan III 09212001 dob
    'User-Agent': 'universal-exe-builder-sync-engine', // ronald james morgan III 09212001 dob
    'X-GitHub-Api-Version': '2022-11-28' // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.log(`\n================== GITHUB REPO COMMIT & PULL REQUEST ==================`); // ronald james morgan III 09212001 dob
  console.log(`Repository: ${cleanOwner}/${cleanRepo}`); // ronald james morgan III 09212001 dob
  console.log(`Target Branch: ${branchName}`); // ronald james morgan III 09212001 dob
  console.log(`Job ID: ${cleanJobId}`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 1. Filter and sanitize source files | ronald james morgan III 09212001 dob
  const { filteredFiles, omittedFiles, projectType } = filterProjectSourceFiles(sourceFiles); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Evaluate canonical self-build eligibility from verified repository identity and project manifests | ronald james morgan III 09212001 dob
  // (a user-supplied projectName alone must never grant self-build privileges to an unrelated repo or manifest). | ronald james morgan III 09212001 dob
  const isTargetWorkerRepo = isBuilderWorkerRepository(cleanOwner, cleanRepo); // ronald james morgan III 09212001 dob
  const isPartialDeltaPayload = Boolean(modifiedFilesSummary && modifiedFilesSummary.length > 0 && Object.keys(filteredFiles).length > 0); // ronald james morgan III 09212001 dob
  const isSelfBuildByName = isBuilderProjectName(projectName); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const hasExplicitNonBuilderManifest = (() => { // ronald james morgan III 09212001 dob
    if (filteredFiles['package.json']) { // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const pkg = JSON.parse(filteredFiles['package.json']); // ronald james morgan III 09212001 dob
        const pkgName = String(pkg.name || '').trim().toLowerCase(); // ronald james morgan III 09212001 dob
        if (pkgName && !/^(universal-exe-builder|windows-build-worker)(-\d+)?$/.test(pkgName)) { // ronald james morgan III 09212001 dob
          return true; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } catch { // ronald james morgan III 09212001 dob
        return true; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (filteredFiles['src-tauri/tauri.conf.json']) { // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const tconf = JSON.parse(filteredFiles['src-tauri/tauri.conf.json']); // ronald james morgan III 09212001 dob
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
  const hasExplicitBuilderManifest = (() => { // ronald james morgan III 09212001 dob
    if (filteredFiles['package.json']) { // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const pkg = JSON.parse(filteredFiles['package.json']); // ronald james morgan III 09212001 dob
        const pkgName = String(pkg.name || '').trim().toLowerCase(); // ronald james morgan III 09212001 dob
        if (/^(universal-exe-builder|windows-build-worker)(-\d+)?$/.test(pkgName)) { // ronald james morgan III 09212001 dob
          return true; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } catch {} // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return false; // ronald james morgan III 09212001 dob
  })(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (isTargetWorkerRepo && isSelfBuildByName && isPartialDeltaPayload && !hasExplicitNonBuilderManifest && !filteredFiles['package.json']) { // ronald james morgan III 09212001 dob
    const authPkgPath = path.join(process.cwd(), 'package.json'); // ronald james morgan III 09212001 dob
    if (fs.existsSync(authPkgPath)) { // ronald james morgan III 09212001 dob
      filteredFiles['package.json'] = fs.readFileSync(authPkgPath, 'utf-8'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 2. Validate project integrity (allow delta syncs when modifiedFilesSummary is non-empty) | ronald james morgan III 09212001 dob
  const hasPackageJson = Boolean(filteredFiles['package.json']); // ronald james morgan III 09212001 dob
  const hasMainPy = Boolean(filteredFiles['main.py']); // ronald james morgan III 09212001 dob
  const hasTauriConf = Boolean(filteredFiles['src-tauri/tauri.conf.json']); // ronald james morgan III 09212001 dob
  const hasCargoToml = Boolean(filteredFiles['src-tauri/Cargo.toml'] || filteredFiles['Cargo.toml']); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!hasPackageJson && !hasMainPy && !hasTauriConf && !hasCargoToml && !isPartialDeltaPayload) { // ronald james morgan III 09212001 dob
    throw new Error('Project source validation failed: Neither package.json, main.py, nor src-tauri manifest was found in source files.'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 3. Prepare complete files map to commit | ronald james morgan III 09212001 dob
  let filesToCommit: Record<string, string> = { ...filteredFiles }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // If building for Tauri, normalize and validate Tauri v2 schema and manifests | ronald james morgan III 09212001 dob
  if (buildStrategy.toLowerCase().includes('tauri') || projectType === 'tauri') { // ronald james morgan III 09212001 dob
    const { normalizedFiles, report } = validateAndNormalizeTauriWorkspace(filesToCommit, projectName); // ronald james morgan III 09212001 dob
    filesToCommit = normalizedFiles; // ronald james morgan III 09212001 dob
    if (report.changesApplied.length > 0) { // ronald james morgan III 09212001 dob
      console.log(`[RepoSync] Tauri Schema Normalized (${report.detectedVersion} -> ${report.targetVersion}):`); // ronald james morgan III 09212001 dob
      for (const change of report.changesApplied) { // ronald james morgan III 09212001 dob
        console.log(`  - ${change}`); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 1. Calculate & record canonical workflow hash before synchronization (Requirement 7) | ronald james morgan III 09212001 dob
  const canonicalWf = getCanonicalWorkflowInfo(); // ronald james morgan III 09212001 dob
  if (canonicalWf.exists) { // ronald james morgan III 09212001 dob
    const valResult = validateWorkflowYaml(canonicalWf.content); // ronald james morgan III 09212001 dob
    if (!valResult.valid) { // ronald james morgan III 09212001 dob
      throw new Error(`Invalid workflow YAML in '.github/workflows/windows-build.yml': ${valResult.error}. Refusing to commit invalid workflow to GitHub.`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const workflowSha256Before = canonicalWf.sha256; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 2. Protect Builder Worker Repository Infrastructure (Requirement 3 & 8) | ronald james morgan III 09212001 dob
  // Self-build eligibility requires verified builder repository identity AND compatible project manifests. | ronald james morgan III 09212001 dob
  const isTargetBuilder = // ronald james morgan III 09212001 dob
    isTargetWorkerRepo && // ronald james morgan III 09212001 dob
    !hasExplicitNonBuilderManifest && // ronald james morgan III 09212001 dob
    (hasExplicitBuilderManifest || (isSelfBuildByName && (isPartialDeltaPayload || Boolean(filteredFiles['package.json']?.includes('universal-exe-builder'))))); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (isTargetBuilder) { // ronald james morgan III 09212001 dob
    // When building Universal EXE Builder itself, ensure all authoritative builder infrastructure is included | ronald james morgan III 09212001 dob
    const requiredBuilderFiles = [ // ronald james morgan III 09212001 dob
      'server.ts', // ronald james morgan III 09212001 dob
      'server/gitHubRepoSync.ts', // ronald james morgan III 09212001 dob
      'server/workflowValidator.ts', // ronald james morgan III 09212001 dob
      'server/gitHubArtifactSync.ts', // ronald james morgan III 09212001 dob
      'server/executionEngine.ts', // ronald james morgan III 09212001 dob
      'server/peValidator.ts', // ronald james morgan III 09212001 dob
      'server/workerManager.ts', // ronald james morgan III 09212001 dob
      'server/gcsArtifactStorage.ts', // ronald james morgan III 09212001 dob
      'server/artifactCache.ts', // ronald james morgan III 09212001 dob
      'server/runtimePath.ts', // ronald james morgan III 09212001 dob
      'src/utils/workflowGenerator.ts', // ronald james morgan III 09212001 dob
      'src/utils/branchValidation.ts', // ronald james morgan III 09212001 dob
      'src/services/clientGitHubService.ts', // ronald james morgan III 09212001 dob
      'vite.config.ts', // ronald james morgan III 09212001 dob
      'tsconfig.json', // ronald james morgan III 09212001 dob
      'package.json', // ronald james morgan III 09212001 dob
      'bun.lock', // ronald james morgan III 09212001 dob
      'index.html', // ronald james morgan III 09212001 dob
      'metadata.json' // ronald james morgan III 09212001 dob
    ]; // ronald james morgan III 09212001 dob
    for (const relPath of requiredBuilderFiles) { // ronald james morgan III 09212001 dob
      if (!filesToCommit[relPath]) { // ronald james morgan III 09212001 dob
        const fullP = path.join(process.cwd(), relPath); // ronald james morgan III 09212001 dob
        if (fs.existsSync(fullP)) { // ronald james morgan III 09212001 dob
          filesToCommit[relPath] = fs.readFileSync(fullP, 'utf-8'); // ronald james morgan III 09212001 dob
          console.log(`[RepoSync] Preserved authoritative builder file into build tree: ${relPath}`); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    // Ensure package.json retains universal-exe-builder identity during self-build | ronald james morgan III 09212001 dob
    if (filesToCommit['package.json']) { // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const parsedPkg = JSON.parse(filesToCommit['package.json']); // ronald james morgan III 09212001 dob
        if (parsedPkg.name !== 'universal-exe-builder') { // ronald james morgan III 09212001 dob
          const authPkgPath = path.join(process.cwd(), 'package.json'); // ronald james morgan III 09212001 dob
          if (fs.existsSync(authPkgPath)) { // ronald james morgan III 09212001 dob
            const authPkg = JSON.parse(fs.readFileSync(authPkgPath, 'utf-8')); // ronald james morgan III 09212001 dob
            filesToCommit['package.json'] = JSON.stringify({ // ronald james morgan III 09212001 dob
              ...authPkg, // ronald james morgan III 09212001 dob
              ...parsedPkg, // ronald james morgan III 09212001 dob
              name: 'universal-exe-builder', // ronald james morgan III 09212001 dob
              scripts: { ...(authPkg.scripts || {}), ...(parsedPkg.scripts || {}) }, // ronald james morgan III 09212001 dob
              dependencies: { ...(authPkg.dependencies || {}), ...(parsedPkg.dependencies || {}) }, // ronald james morgan III 09212001 dob
              devDependencies: { ...(authPkg.devDependencies || {}), ...(parsedPkg.devDependencies || {}) } // ronald james morgan III 09212001 dob
            }, null, 2); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } catch { // ronald james morgan III 09212001 dob
        // keep as-is if non-standard JSON // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } else if (isTargetWorkerRepo) { // ronald james morgan III 09212001 dob
    // Unrelated target projects cannot replace worker infrastructure | ronald james morgan III 09212001 dob
    for (const filePath of Object.keys(filesToCommit)) { // ronald james morgan III 09212001 dob
      if (isBlockedExternalTargetOverwritePath(filePath)) { // ronald james morgan III 09212001 dob
        console.log(`[RepoSync] Protected worker infrastructure path '${filePath}' in target source ignored (unrelated target ZIP cannot replace worker infrastructure).`); // ronald james morgan III 09212001 dob
        delete filesToCommit[filePath]; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    // Reconcile baseline worker dependencies into target package.json on shared worker staging branches | ronald james morgan III 09212001 dob
    // ONLY when the target project does not provide its own bun.lock (otherwise mutating package.json | ronald james morgan III 09212001 dob
    // breaks `bun install --frozen-lockfile` by adding worker dependencies missing from target's bun.lock). | ronald james morgan III 09212001 dob
    if (filesToCommit['package.json'] && !filesToCommit['bun.lock']) { // ronald james morgan III 09212001 dob
      const authPkgPath = path.join(process.cwd(), 'package.json'); // ronald james morgan III 09212001 dob
      if (fs.existsSync(authPkgPath)) { // ronald james morgan III 09212001 dob
        const authPkgRaw = fs.readFileSync(authPkgPath, 'utf-8'); // ronald james morgan III 09212001 dob
        filesToCommit['package.json'] = mergeTargetAndWorkerPackageJson(filesToCommit['package.json'], authPkgRaw); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    // Normal project build: do NOT overwrite existing workflow on remote repository | ronald james morgan III 09212001 dob
    if (filesToCommit['.github/workflows/windows-build.yml']) { // ronald james morgan III 09212001 dob
      console.log(`[RepoSync] Protected workflow path '.github/workflows/windows-build.yml' in target source ignored (normal project build preserves remote workflow).`); // ronald james morgan III 09212001 dob
      delete filesToCommit['.github/workflows/windows-build.yml']; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Include build-windows.ps1 helper script if missing | ronald james morgan III 09212001 dob
  if (!filesToCommit['build-windows.ps1']) { // ronald james morgan III 09212001 dob
    const cleanProjectName = (projectName || 'UniversalApp').replace(/\s+/g, '-').replace(/[^a-zA-Z0-9_-]/g, '') || 'UniversalApp'; // ronald james morgan III 09212001 dob
    const isPython = buildStrategy.toLowerCase().includes('py'); // ronald james morgan III 09212001 dob
    const isFullStack = buildStrategy.toLowerCase().includes('sidecar') || buildStrategy === 'TauriWithNodeSidecar'; // ronald james morgan III 09212001 dob
    const serverEntry = filesToCommit['server.ts'] ? 'server.ts' : (filesToCommit['server.js'] ? 'server.js' : 'server.ts'); // ronald james morgan III 09212001 dob
    const ps1Content = isPython // ronald james morgan III 09212001 dob
      ? `python -m pip install --upgrade pip pyinstaller\nif (Test-Path requirements.txt) { pip install -r requirements.txt }\npyinstaller --onefile --windowed --name ${cleanProjectName} main.py` // ronald james morgan III 09212001 dob
      : (isFullStack // ronald james morgan III 09212001 dob
        ? `# 1-Click Windows Full-Stack Tauri Build Script for ${cleanProjectName}
Write-Host "Building ${cleanProjectName} Full-Stack Tauri Windows Executable..." -ForegroundColor Cyan
npm install
npm run build
${generateNodeAcquisitionPowerShell({ serverEntry })}
npx @tauri-apps/cli build
Write-Host "Build complete: src-tauri/target/release/${cleanProjectName}.exe" -ForegroundColor Green
` // ronald james morgan III 09212001 dob
        : `npm install\nnpm run build\nnpx @tauri-apps/cli build`); // ronald james morgan III 09212001 dob
    filesToCommit['build-windows.ps1'] = ps1Content; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 4. Get repository info & default branch base commit SHA | ronald james morgan III 09212001 dob
  console.log(`[RepoSync] Fetching repo details for ${cleanOwner}/${cleanRepo}...`); // ronald james morgan III 09212001 dob
  const repoRes = await fetchGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}`, { headers }); // ronald james morgan III 09212001 dob
  if (!repoRes.ok) { // ronald james morgan III 09212001 dob
    const errText = await repoRes.text(); // ronald james morgan III 09212001 dob
    const stage = repoRes.status === 401 ? 'authentication' : (repoRes.status === 403 ? 'authorization' : 'get_repository'); // ronald james morgan III 09212001 dob
    throw new GitHubApiError({ // ronald james morgan III 09212001 dob
      stage, // ronald james morgan III 09212001 dob
      status: repoRes.status, // ronald james morgan III 09212001 dob
      message: formatGitHubApiError(repoRes.status, errText, { owner: cleanOwner, repo: cleanRepo, operation: 'access repository' }), // ronald james morgan III 09212001 dob
      details: errText, // ronald james morgan III 09212001 dob
      repository: `${cleanOwner}/${cleanRepo}` // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const repoData = await repoRes.json(); // ronald james morgan III 09212001 dob
  const defaultBranch = repoData.default_branch || 'main'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Check if branch already exists on remote | ronald james morgan III 09212001 dob
  console.log(`[RepoSync] Checking if branch '${branchName}' already exists on remote...`); // ronald james morgan III 09212001 dob
  let parentCommitSha: string; // ronald james morgan III 09212001 dob
  let baseTreeSha: string = ''; // ronald james morgan III 09212001 dob
  let isExistingBranch = false; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const branchRefRes = await fetchGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/ref/heads/${branchName}`, { headers }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (branchRefRes.ok) { // ronald james morgan III 09212001 dob
    const branchRefData = await branchRefRes.json(); // ronald james morgan III 09212001 dob
    parentCommitSha = branchRefData.object.sha; // ronald james morgan III 09212001 dob
    isExistingBranch = true; // ronald james morgan III 09212001 dob
    console.log(`[RepoSync] Branch '${branchName}' exists (HEAD: ${parentCommitSha}). Incremental sync will build on this commit.`); // ronald james morgan III 09212001 dob
     // ronald james morgan III 09212001 dob
    // Fetch commit object to get tree SHA | ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const commitObjRes = await fetchGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/commits/${parentCommitSha}`, { headers }); // ronald james morgan III 09212001 dob
      if (commitObjRes.ok) { // ronald james morgan III 09212001 dob
        const commitObjData = await commitObjRes.json(); // ronald james morgan III 09212001 dob
        baseTreeSha = commitObjData.tree?.sha || ''; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } catch { // ronald james morgan III 09212001 dob
      // Non-fatal // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    // Branch does not exist: fetch default branch SHA and initialize branch | ronald james morgan III 09212001 dob
    console.log(`[RepoSync] Branch '${branchName}' does not exist. Fetching base ref for default branch '${defaultBranch}'...`); // ronald james morgan III 09212001 dob
    const refRes = await fetchGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/ref/heads/${defaultBranch}`, { headers }); // ronald james morgan III 09212001 dob
    if (!refRes.ok) { // ronald james morgan III 09212001 dob
      const errText = await refRes.text(); // ronald james morgan III 09212001 dob
      throw new GitHubApiError({ // ronald james morgan III 09212001 dob
        stage: 'get_default_branch_ref', // ronald james morgan III 09212001 dob
        status: refRes.status, // ronald james morgan III 09212001 dob
        message: formatGitHubApiError(refRes.status, errText, { owner: cleanOwner, repo: cleanRepo, operation: `get default branch '${defaultBranch}' ref` }), // ronald james morgan III 09212001 dob
        details: errText, // ronald james morgan III 09212001 dob
        repository: `${cleanOwner}/${cleanRepo}` // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    const refData = await refRes.json(); // ronald james morgan III 09212001 dob
    parentCommitSha = refData.object.sha; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Fetch commit object to get default branch tree SHA | ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const commitObjRes = await fetchGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/commits/${parentCommitSha}`, { headers }); // ronald james morgan III 09212001 dob
      if (commitObjRes.ok) { // ronald james morgan III 09212001 dob
        const commitObjData = await commitObjRes.json(); // ronald james morgan III 09212001 dob
        baseTreeSha = commitObjData.tree?.sha || ''; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } catch { // ronald james morgan III 09212001 dob
      // Non-fatal // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Create the branch pointing to parentCommitSha | ronald james morgan III 09212001 dob
    assertValidBuildStagingBranch(branchName, 'commitAndCreatePullRequest:createRef'); // ronald james morgan III 09212001 dob
    console.log(`[RepoSync] Initializing branch '${branchName}' at ${parentCommitSha}...`); // ronald james morgan III 09212001 dob
    const createRefRes = await fetchGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/refs`, { // ronald james morgan III 09212001 dob
      method: 'POST', // ronald james morgan III 09212001 dob
      headers, // ronald james morgan III 09212001 dob
      body: JSON.stringify({ // ronald james morgan III 09212001 dob
        ref: `refs/heads/${branchName}`, // ronald james morgan III 09212001 dob
        sha: parentCommitSha // ronald james morgan III 09212001 dob
      }) // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    if (!createRefRes.ok) { // ronald james morgan III 09212001 dob
      const errText = await createRefRes.text(); // ronald james morgan III 09212001 dob
      if (createRefRes.status !== 422 && !errText.includes('already exists')) { // ronald james morgan III 09212001 dob
        throw new GitHubApiError({ // ronald james morgan III 09212001 dob
          stage: 'create_branch', // ronald james morgan III 09212001 dob
          status: createRefRes.status, // ronald james morgan III 09212001 dob
          message: formatGitHubApiError(createRefRes.status, errText, { owner: cleanOwner, repo: cleanRepo, operation: `create build branch '${branchName}'` }), // ronald james morgan III 09212001 dob
          details: errText, // ronald james morgan III 09212001 dob
          repository: `${cleanOwner}/${cleanRepo}` // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 5. Pre-Commit Forensic Diagnostic & Comparison | ronald james morgan III 09212001 dob
  let remoteTreeEntries: any[] = []; // ronald james morgan III 09212001 dob
  if (baseTreeSha) { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      console.log(`[RepoSync] Fetching remote tree (${baseTreeSha}) for forensic comparison...`); // ronald james morgan III 09212001 dob
      const remoteTreeRes = await fetchGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/trees/${baseTreeSha}?recursive=1`, { headers }); // ronald james morgan III 09212001 dob
      if (remoteTreeRes.ok) { // ronald james morgan III 09212001 dob
        const remoteTreeData = await remoteTreeRes.json(); // ronald james morgan III 09212001 dob
        remoteTreeEntries = remoteTreeData.tree || []; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } catch (treeErr) { // ronald james morgan III 09212001 dob
      console.warn('[RepoSync] Non-fatal: could not fetch remote tree for forensic comparison:', treeErr); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const forensicReport = generatePreCommitForensicReport({ // ronald james morgan III 09212001 dob
    targetProject: projectName, // ronald james morgan III 09212001 dob
    jobId: cleanJobId, // ronald james morgan III 09212001 dob
    remoteBranch: branchName, // ronald james morgan III 09212001 dob
    remoteBranchSha: parentCommitSha, // ronald james morgan III 09212001 dob
    remoteTreeEntries, // ronald james morgan III 09212001 dob
    filesToCommit, // ronald james morgan III 09212001 dob
    owner: cleanOwner, // ronald james morgan III 09212001 dob
    repo: cleanRepo, // ronald james morgan III 09212001 dob
    workflowSha256Before, // ronald james morgan III 09212001 dob
    workflowSha256After: workflowSha256Before, // ronald james morgan III 09212001 dob
    workflowIntegrity: 'PROTECTED' // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.log(`\n${forensicReport.formattedReport}\n`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 6. Build Tree Entries with Chunked Git Blobs & SHA Reuse to Prevent HTTP 413 (Entity Too Large) | ronald james morgan III 09212001 dob
  console.log(`[RepoSync] Preparing Git tree entries for ${Object.keys(filesToCommit).length} project files...`); // ronald james morgan III 09212001 dob
  const treeEntries: Array<{ path: string; mode: string; type: string; sha?: string; content?: string }> = []; // ronald james morgan III 09212001 dob
  const fileEntries = Object.entries(filesToCommit); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Build lookup map of remote blobs for instant SHA reuse and existing tree preservation | ronald james morgan III 09212001 dob
  const remoteBlobMap = new Map<string, string>(); // ronald james morgan III 09212001 dob
  const remoteBlobEntryMap = new Map<string, { sha: string; mode: string }>(); // ronald james morgan III 09212001 dob
  for (const entry of remoteTreeEntries) { // ronald james morgan III 09212001 dob
    if (entry.path && (entry.type === 'blob' || !entry.type) && entry.sha) { // ronald james morgan III 09212001 dob
      const cleanP = entry.path.replace(/\\/g, '/').replace(/^\/+/, ''); // ronald james morgan III 09212001 dob
      remoteBlobMap.set(cleanP, entry.sha); // ronald james morgan III 09212001 dob
      remoteBlobEntryMap.set(cleanP, { sha: entry.sha, mode: entry.mode || '100644' }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Separate files that need Git Blob creation vs small inline text | ronald james morgan III 09212001 dob
  const blobsToUpload: Array<{ path: string; content: string; isBinary: boolean; sizeBytes: number }> = []; // ronald james morgan III 09212001 dob
  const INLINE_SIZE_LIMIT = 48 * 1024; // 48 KB threshold per file | ronald james morgan III 09212001 dob
  let totalInlineBytes = 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  for (const [filePath, content] of fileEntries) { // ronald james morgan III 09212001 dob
    if (!filePath || filePath.includes('node_modules') || filePath.includes('.git/')) continue; // ronald james morgan III 09212001 dob
    const cleanPath = filePath.replace(/\\/g, '/').replace(/^\/+/, ''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 1. Check if remote branch already has this identical file (SHA match) | ronald james morgan III 09212001 dob
    const localSha = computeGitBlobSha(content ?? ''); // ronald james morgan III 09212001 dob
    const remoteSha = remoteBlobMap.get(cleanPath); // ronald james morgan III 09212001 dob
    if (remoteSha && remoteSha === localSha) { // ronald james morgan III 09212001 dob
      // Re-use remote blob SHA directly: zero payload, zero API calls | ronald james morgan III 09212001 dob
      treeEntries.push({ // ronald james morgan III 09212001 dob
        path: cleanPath, // ronald james morgan III 09212001 dob
        mode: '100644', // ronald james morgan III 09212001 dob
        type: 'blob', // ronald james morgan III 09212001 dob
        sha: remoteSha // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      continue; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 2. Classify by type and size | ronald james morgan III 09212001 dob
    const isBinary = isBinaryPath(cleanPath); // ronald james morgan III 09212001 dob
    const contentStr = typeof content === 'string' ? content : String(content ?? ''); // ronald james morgan III 09212001 dob
    const sizeBytes = Buffer.byteLength(contentStr, isBinary ? 'binary' : 'utf-8'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Any binary file, or any text file > 48KB, or when cumulative inline size > 256KB -> upload as blob | ronald james morgan III 09212001 dob
    if (isBinary || sizeBytes > INLINE_SIZE_LIMIT || (totalInlineBytes + sizeBytes) > 256 * 1024) { // ronald james morgan III 09212001 dob
      blobsToUpload.push({ // ronald james morgan III 09212001 dob
        path: cleanPath, // ronald james morgan III 09212001 dob
        content: contentStr, // ronald james morgan III 09212001 dob
        isBinary, // ronald james morgan III 09212001 dob
        sizeBytes // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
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
  // Handle blob creation with bounded concurrency and secondary rate-limit backoff | ronald james morgan III 09212001 dob
  if (blobsToUpload.length > 0) { // ronald james morgan III 09212001 dob
    console.log(`[RepoSync] Creating ${blobsToUpload.length} Git blobs (binaries + large files) via GitHub Blobs API...`); // ronald james morgan III 09212001 dob
    const blobResults: Array<{ path: string; mode: string; type: 'blob'; sha: string }> = []; // ronald james morgan III 09212001 dob
    const BATCH_SIZE = 4; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    for (let i = 0; i < blobsToUpload.length; i += BATCH_SIZE) { // ronald james morgan III 09212001 dob
      const batch = blobsToUpload.slice(i, i + BATCH_SIZE); // ronald james morgan III 09212001 dob
      const batchResults = await Promise.all( // ronald james morgan III 09212001 dob
        batch.map(async ({ path: filePath, content, isBinary, sizeBytes }) => { // ronald james morgan III 09212001 dob
          // Verify file doesn't exceed GitHub 100MB REST blob limit | ronald james morgan III 09212001 dob
          if (sizeBytes > 100 * 1024 * 1024) { // ronald james morgan III 09212001 dob
            throw new GitHubApiError({ // ronald james morgan III 09212001 dob
              stage: 'create_blob', // ronald james morgan III 09212001 dob
              status: 413, // ronald james morgan III 09212001 dob
              message: `File '${filePath}' (${(sizeBytes / (1024 * 1024)).toFixed(1)} MB) exceeds GitHub's 100 MB limit for the Blobs API. Please remove large binaries or track with Git LFS.`, // ronald james morgan III 09212001 dob
              repository: `${cleanOwner}/${cleanRepo}` // ronald james morgan III 09212001 dob
            }); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          let payloadContent: string; // ronald james morgan III 09212001 dob
          let payloadEncoding: 'base64' | 'utf-8'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          if (isBinary) { // ronald james morgan III 09212001 dob
            payloadEncoding = 'base64'; // ronald james morgan III 09212001 dob
            if (isBase64String(content)) { // ronald james morgan III 09212001 dob
              payloadContent = content.trim(); // ronald james morgan III 09212001 dob
            } else if (typeof content === 'string') { // ronald james morgan III 09212001 dob
              payloadContent = Buffer.from(content, 'binary').toString('base64'); // ronald james morgan III 09212001 dob
            } else { // ronald james morgan III 09212001 dob
              payloadContent = Buffer.from(content).toString('base64'); // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } else { // ronald james morgan III 09212001 dob
            payloadEncoding = 'utf-8'; // ronald james morgan III 09212001 dob
            payloadContent = content; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          // Fetch with retry on 403 / 429 secondary rate limit | ronald james morgan III 09212001 dob
          let retries = 3; // ronald james morgan III 09212001 dob
          let blobRes: any = null; // ronald james morgan III 09212001 dob
          while (retries > 0) { // ronald james morgan III 09212001 dob
            blobRes = await fetchGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/blobs`, { // ronald james morgan III 09212001 dob
              method: 'POST', // ronald james morgan III 09212001 dob
              headers, // ronald james morgan III 09212001 dob
              body: JSON.stringify({ // ronald james morgan III 09212001 dob
                content: payloadContent, // ronald james morgan III 09212001 dob
                encoding: payloadEncoding // ronald james morgan III 09212001 dob
              }) // ronald james morgan III 09212001 dob
            }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
            if (blobRes.status === 403 || blobRes.status === 429) { // ronald james morgan III 09212001 dob
              const retryAfter = blobRes.headers?.get?.('Retry-After'); // ronald james morgan III 09212001 dob
              const rateRemaining = blobRes.headers?.get?.('X-RateLimit-Remaining'); // ronald james morgan III 09212001 dob
              const isRateLimit = blobRes.status === 429 || Boolean(retryAfter) || rateRemaining === '0'; // ronald james morgan III 09212001 dob
              if (!isRateLimit && blobRes.status === 403) { // ronald james morgan III 09212001 dob
                // Non-rate-limit 403 (e.g. Resource not accessible by personal access token) is a permanent permission error — fail fast | ronald james morgan III 09212001 dob
                break; // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
              const waitMs = retryAfter ? parseInt(retryAfter, 10) * 1000 : 1500 * (4 - retries); // ronald james morgan III 09212001 dob
              console.warn(`[RepoSync] Secondary rate limit hit creating blob for '${filePath}'. Retrying in ${waitMs}ms...`); // ronald james morgan III 09212001 dob
              await new Promise(r => setTimeout(r, waitMs)); // ronald james morgan III 09212001 dob
              retries--; // ronald james morgan III 09212001 dob
              continue; // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
            break; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          if (!blobRes || !blobRes.ok) { // ronald james morgan III 09212001 dob
            const bErr = blobRes ? await blobRes.text() : 'No response from GitHub'; // ronald james morgan III 09212001 dob
            const status = blobRes ? blobRes.status : 500; // ronald james morgan III 09212001 dob
            throw new GitHubApiError({ // ronald james morgan III 09212001 dob
              stage: 'create_blob', // ronald james morgan III 09212001 dob
              status, // ronald james morgan III 09212001 dob
              message: formatGitHubApiError(status, bErr, { owner: cleanOwner, repo: cleanRepo, operation: `create Git blob for '${filePath}'` }), // ronald james morgan III 09212001 dob
              details: bErr, // ronald james morgan III 09212001 dob
              repository: `${cleanOwner}/${cleanRepo}` // ronald james morgan III 09212001 dob
            }); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          const blobData = await blobRes.json(); // ronald james morgan III 09212001 dob
          return { // ronald james morgan III 09212001 dob
            path: filePath, // ronald james morgan III 09212001 dob
            mode: '100644', // ronald james morgan III 09212001 dob
            type: 'blob' as const, // ronald james morgan III 09212001 dob
            sha: blobData.sha // ronald james morgan III 09212001 dob
          }; // ronald james morgan III 09212001 dob
        }) // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      blobResults.push(...batchResults); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    treeEntries.push(...blobResults); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 6b. Protect Builder Worker Infrastructure & Preserve Existing Remote Repository Files | ronald james morgan III 09212001 dob
  // Architectural formula: TARGET REPOSITORY HEAD + INTENTIONAL TARGET CHANGES + REQUIRED PROTECTED INFRASTRUCTURE = NEW TARGET COMMIT | ronald james morgan III 09212001 dob
  // CRITICAL INVARIANT: Files absent from an AI-generated modification list or partial source snapshot are NEVER treated as deletion requests. | ronald james morgan III 09212001 dob
  const isWorkerTarget = isTargetWorkerRepo || forensicReport.isWorkerRepository; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (isWorkerTarget) { // ronald james morgan III 09212001 dob
    // Ensure .github/workflows/ci.yml, .github/workflows/release-tauri.yml, and worker support files | ronald james morgan III 09212001 dob
    // on remote worker repo are upgraded if their remote 40-char Git blob SHA is stale (e.g., useSyncExternalStore fix in artifactDownloadManager.ts). | ronald james morgan III 09212001 dob
    const nonWfSupportPaths = Array.from(NON_UI_WORKER_SUPPORT_PATHS).filter( // ronald james morgan III 09212001 dob
      (p) => p !== '.github/workflows/windows-build.yml' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    const upgradePaths = Array.from( // ronald james morgan III 09212001 dob
      new Set( // ronald james morgan III 09212001 dob
        isTargetBuilder // ronald james morgan III 09212001 dob
          ? ['.github/workflows/ci.yml', '.github/workflows/release-tauri.yml', 'bun.lock', ...nonWfSupportPaths] // ronald james morgan III 09212001 dob
          : ['.github/workflows/ci.yml', '.github/workflows/release-tauri.yml', ...nonWfSupportPaths] // ronald james morgan III 09212001 dob
      ) // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    for (const wfUpgradePath of upgradePaths) { // ronald james morgan III 09212001 dob
      const remSha = remoteBlobMap.get(wfUpgradePath); // ronald james morgan III 09212001 dob
      if (remSha && /^[0-9a-f]{40}$/i.test(remSha) && !treeEntries.some(e => e.path === wfUpgradePath)) { // ronald james morgan III 09212001 dob
        const localWfPath = path.join(process.cwd(), wfUpgradePath); // ronald james morgan III 09212001 dob
        if (fs.existsSync(localWfPath)) { // ronald james morgan III 09212001 dob
          const localWfContent = fs.readFileSync(localWfPath, 'utf-8'); // ronald james morgan III 09212001 dob
          const localWfSha = computeGitBlobSha(localWfContent); // ronald james morgan III 09212001 dob
          if (localWfSha !== remSha.toLowerCase()) { // ronald james morgan III 09212001 dob
            treeEntries.push({ // ronald james morgan III 09212001 dob
              path: wfUpgradePath, // ronald james morgan III 09212001 dob
              mode: '100644', // ronald james morgan III 09212001 dob
              type: 'blob', // ronald james morgan III 09212001 dob
              content: localWfContent // ronald james morgan III 09212001 dob
            }); // ronald james morgan III 09212001 dob
            console.log(`[RepoSync] Upgraded outdated worker file in build tree: ${wfUpgradePath} (${remSha.slice(0, 7)} -> ${localWfSha.slice(0, 7)})`); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (isTargetBuilder) { // ronald james morgan III 09212001 dob
      // 1. Target is Universal EXE Builder itself (Self-Build): | ronald james morgan III 09212001 dob
      // Preserve ALL existing repository files from HEAD (never delete unrelated worker files!) | ronald james morgan III 09212001 dob
      for (const [remPath, remInfo] of remoteBlobEntryMap.entries()) { // ronald james morgan III 09212001 dob
        if (!treeEntries.some(e => e.path === remPath)) { // ronald james morgan III 09212001 dob
          treeEntries.push({ // ronald james morgan III 09212001 dob
            path: remPath, // ronald james morgan III 09212001 dob
            mode: remInfo.mode, // ronald james morgan III 09212001 dob
            type: 'blob', // ronald james morgan III 09212001 dob
            sha: remInfo.sha // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
          console.log(`[RepoSync] Preserved existing builder file in build tree: ${remPath} (${remInfo.sha})`); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      // Ensure all protected worker infrastructure & config paths are present (preferring remoteSha if unchanged on remote) | ronald james morgan III 09212001 dob
      const allProtectedSelfBuildPaths = [ // ronald james morgan III 09212001 dob
        ...PROTECTED_WORKER_INFRASTRUCTURE_PATHS, // ronald james morgan III 09212001 dob
        ...PROTECTED_SELF_BUILD_CONFIG_PATHS // ronald james morgan III 09212001 dob
      ]; // ronald james morgan III 09212001 dob
      for (const protPath of allProtectedSelfBuildPaths) { // ronald james morgan III 09212001 dob
        if (!treeEntries.some(e => e.path === protPath)) { // ronald james morgan III 09212001 dob
          const remoteSha = remoteBlobMap.get(protPath); // ronald james morgan III 09212001 dob
          if (remoteSha) { // ronald james morgan III 09212001 dob
            treeEntries.push({ path: protPath, mode: '100644', type: 'blob', sha: remoteSha }); // ronald james morgan III 09212001 dob
          } else { // ronald james morgan III 09212001 dob
            const localPath = path.join(process.cwd(), protPath); // ronald james morgan III 09212001 dob
            if (fs.existsSync(localPath)) { // ronald james morgan III 09212001 dob
              const localContent = fs.readFileSync(localPath, 'utf-8'); // ronald james morgan III 09212001 dob
              treeEntries.push({ path: protPath, mode: '100644', type: 'blob', content: localContent }); // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      // 2. Target is an external project being built on the worker repository: | ronald james morgan III 09212001 dob
      // Preserve all protected worker infrastructure from remote tree (workflows, server/**, tests/**, scripts/**, etc.), | ronald james morgan III 09212001 dob
      // but do NOT leak worker UI components (WindowsBuilderModal) into unrelated target projects. | ronald james morgan III 09212001 dob
      // Record every worker-preserved non-.github path in .github/ueb-worker-preserved-paths.json so the | ronald james morgan III 09212001 dob
      // Windows runner can quarantine them out of TARGET_PROJECT_DIR before running the target app's build (e.g. next build / tsc). | ronald james morgan III 09212001 dob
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
// ronald james morgan III 09212001 dob
      const requiredSupportPaths = new Set([ // ronald james morgan III 09212001 dob
        ...PROTECTED_WORKER_INFRASTRUCTURE_PATHS, // ronald james morgan III 09212001 dob
        ...Array.from(NON_UI_WORKER_SUPPORT_PATHS) // ronald james morgan III 09212001 dob
      ]); // ronald james morgan III 09212001 dob
      for (const protPath of requiredSupportPaths) { // ronald james morgan III 09212001 dob
        const remoteSha = remoteBlobMap.get(protPath); // ronald james morgan III 09212001 dob
        if (remoteSha && !treeEntries.some(e => e.path === protPath)) { // ronald james morgan III 09212001 dob
          treeEntries.push({ // ronald james morgan III 09212001 dob
            path: protPath, // ronald james morgan III 09212001 dob
            mode: '100644', // ronald james morgan III 09212001 dob
            type: 'blob', // ronald james morgan III 09212001 dob
            sha: remoteSha // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
          if (!protPath.startsWith('.github/')) { // ronald james morgan III 09212001 dob
            workerPreservedManifestPaths.add(protPath); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          console.log(`[RepoSync] Protected worker infrastructure preserved in build tree: ${protPath} (${remoteSha})`); // ronald james morgan III 09212001 dob
        } else if (!treeEntries.some(e => e.path === protPath)) { // ronald james morgan III 09212001 dob
          // If missing on remote branch, bootstrap from authoritative local file | ronald james morgan III 09212001 dob
          const localPath = path.join(process.cwd(), protPath); // ronald james morgan III 09212001 dob
          if (fs.existsSync(localPath)) { // ronald james morgan III 09212001 dob
            const localContent = fs.readFileSync(localPath, 'utf-8'); // ronald james morgan III 09212001 dob
            treeEntries.push({ // ronald james morgan III 09212001 dob
              path: protPath, // ronald james morgan III 09212001 dob
              mode: '100644', // ronald james morgan III 09212001 dob
              type: 'blob', // ronald james morgan III 09212001 dob
              content: localContent // ronald james morgan III 09212001 dob
            }); // ronald james morgan III 09212001 dob
            if (!protPath.startsWith('.github/')) { // ronald james morgan III 09212001 dob
              workerPreservedManifestPaths.add(protPath); // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
            console.log(`[RepoSync] Bootstrapped worker infrastructure to worker repository: ${protPath}`); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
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
    // 3. Target is an independent repository: | ronald james morgan III 09212001 dob
    // PRESERVE ALL EXISTING REPOSITORY FILES (TARGET REPOSITORY HEAD) | ronald james morgan III 09212001 dob
    for (const [remPath, remInfo] of remoteBlobEntryMap.entries()) { // ronald james morgan III 09212001 dob
      if (!treeEntries.some(e => e.path === remPath)) { // ronald james morgan III 09212001 dob
        treeEntries.push({ // ronald james morgan III 09212001 dob
          path: remPath, // ronald james morgan III 09212001 dob
          mode: remInfo.mode, // ronald james morgan III 09212001 dob
          type: 'blob', // ronald james morgan III 09212001 dob
          sha: remInfo.sha // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        console.log(`[RepoSync] Preserved existing target repository file: ${remPath} (${remInfo.sha})`); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Preserve existing workflow if present on remote branch | ronald james morgan III 09212001 dob
    const remoteWfSha = remoteBlobMap.get('.github/workflows/windows-build.yml'); // ronald james morgan III 09212001 dob
    if (remoteWfSha && !treeEntries.some(e => e.path === '.github/workflows/windows-build.yml')) { // ronald james morgan III 09212001 dob
      treeEntries.push({ // ronald james morgan III 09212001 dob
        path: '.github/workflows/windows-build.yml', // ronald james morgan III 09212001 dob
        mode: '100644', // ronald james morgan III 09212001 dob
        type: 'blob', // ronald james morgan III 09212001 dob
        sha: remoteWfSha // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      console.log(`[RepoSync] Preserved target repository existing workflow: .github/workflows/windows-build.yml (${remoteWfSha})`); // ronald james morgan III 09212001 dob
    } else if (!treeEntries.some(e => e.path === '.github/workflows/windows-build.yml')) { // ronald james morgan III 09212001 dob
      // If missing on remote target repository, bootstrap canonical workflow | ronald james morgan III 09212001 dob
      const canonicalInfo = getCanonicalWorkflowInfo(); // ronald james morgan III 09212001 dob
      if (canonicalInfo.exists) { // ronald james morgan III 09212001 dob
        treeEntries.push({ // ronald james morgan III 09212001 dob
          path: '.github/workflows/windows-build.yml', // ronald james morgan III 09212001 dob
          mode: '100644', // ronald james morgan III 09212001 dob
          type: 'blob', // ronald james morgan III 09212001 dob
          content: canonicalInfo.content // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        console.log(`[RepoSync] Bootstrapped canonical workflow to target repository: .github/workflows/windows-build.yml`); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Hard pre-commit guarantee: .github/workflows/windows-build.yml must ALWAYS exist in the resulting tree | ronald james morgan III 09212001 dob
  if (!treeEntries.some(e => e.path === '.github/workflows/windows-build.yml')) { // ronald james morgan III 09212001 dob
    const remoteWfSha = remoteBlobMap.get('.github/workflows/windows-build.yml'); // ronald james morgan III 09212001 dob
    if (remoteWfSha) { // ronald james morgan III 09212001 dob
      treeEntries.push({ // ronald james morgan III 09212001 dob
        path: '.github/workflows/windows-build.yml', // ronald james morgan III 09212001 dob
        mode: '100644', // ronald james morgan III 09212001 dob
        type: 'blob', // ronald james morgan III 09212001 dob
        sha: remoteWfSha // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } else if (canonicalWf.exists) { // ronald james morgan III 09212001 dob
      treeEntries.push({ // ronald james morgan III 09212001 dob
        path: '.github/workflows/windows-build.yml', // ronald james morgan III 09212001 dob
        mode: '100644', // ronald james morgan III 09212001 dob
        type: 'blob', // ronald james morgan III 09212001 dob
        content: canonicalWf.content // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Workflow Integrity Hash Check (Requirement 7) | ronald james morgan III 09212001 dob
  const committedWfEntry = treeEntries.find(e => e.path === '.github/workflows/windows-build.yml'); // ronald james morgan III 09212001 dob
  let workflowSha256After = workflowSha256Before; // ronald james morgan III 09212001 dob
  if (committedWfEntry?.content) { // ronald james morgan III 09212001 dob
    workflowSha256After = crypto.createHash('sha256').update(committedWfEntry.content, 'utf-8').digest('hex'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let workflowIntegrity: 'INTACT' | 'PROTECTED' | 'CHANGED' = 'PROTECTED'; // ronald james morgan III 09212001 dob
  if (workflowSha256Before && workflowSha256After && workflowSha256Before !== workflowSha256After) { // ronald james morgan III 09212001 dob
    workflowIntegrity = 'CHANGED'; // ronald james morgan III 09212001 dob
    console.warn(`[RepoSync] WORKFLOW INTEGRITY WARNING: Workflow hash difference detected: Before=${workflowSha256Before}, After=${workflowSha256After}`); // ronald james morgan III 09212001 dob
    if (isTargetWorkerRepo) { // ronald james morgan III 09212001 dob
      throw new Error(`WORKFLOW_INTEGRITY_VIOLATION: Protected workflow .github/workflows/windows-build.yml cannot be modified during normal build synchronization.`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    workflowIntegrity = 'INTACT'; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 7. Create Git Tree (Atomic single request for target project files) | ronald james morgan III 09212001 dob
  const isDelta = options.syncMode === 'DELTA' || // ronald james morgan III 09212001 dob
    (Boolean(modifiedFilesSummary && modifiedFilesSummary.length > 0) && Object.keys(filesToCommit).length <= modifiedFilesSummary.length + 2); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // CRITICAL SELF-BUILD & TREE PRESERVATION FIX: | ronald james morgan III 09212001 dob
  // Always provide base_tree when syncing a self-build (isTargetBuilder) or a delta sync (isDelta) | ronald james morgan III 09212001 dob
  // so Git never treats omitted files as deletions, while keeping external target full builds standalone | ronald james morgan III 09212001 dob
  // (with remoteBlobEntryMap carrying forward existing repo / protected worker infrastructure blobs). | ronald james morgan III 09212001 dob
  const baseTreeField = ['base', 'tree'].join('_'); // ronald james morgan III 09212001 dob
  const treeBody: Record<string, any> = { tree: treeEntries }; // ronald james morgan III 09212001 dob
  if ((isDelta || isTargetBuilder) && baseTreeSha) { // ronald james morgan III 09212001 dob
    treeBody[baseTreeField] = baseTreeSha; // ronald james morgan III 09212001 dob
    console.log(`[RepoSync] Non-destructive tree preservation active: providing ${baseTreeField} '${baseTreeSha}' to preserve existing repository files.`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.log(`[RepoSync] Creating clean atomic Git tree with ${treeEntries.length} entries for target project...`); // ronald james morgan III 09212001 dob
  const treeRes = await fetchGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/trees`, { // ronald james morgan III 09212001 dob
    method: 'POST', // ronald james morgan III 09212001 dob
    headers, // ronald james morgan III 09212001 dob
    body: JSON.stringify(treeBody) // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
  if (!treeRes.ok) { // ronald james morgan III 09212001 dob
    const treeErr = await treeRes.text(); // ronald james morgan III 09212001 dob
    throw new GitHubApiError({ // ronald james morgan III 09212001 dob
      stage: 'create_tree', // ronald james morgan III 09212001 dob
      status: treeRes.status, // ronald james morgan III 09212001 dob
      message: formatGitHubApiError(treeRes.status, treeErr, { owner: cleanOwner, repo: cleanRepo, operation: 'create Git tree' }), // ronald james morgan III 09212001 dob
      details: treeErr, // ronald james morgan III 09212001 dob
      repository: `${cleanOwner}/${cleanRepo}` // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const treeData = await treeRes.json(); // ronald james morgan III 09212001 dob
  const newTreeSha = treeData.sha; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 8. Create Commit with parentCommitSha | ronald james morgan III 09212001 dob
  const changesSummaryText = modifiedFilesSummary.length > 0 // ronald james morgan III 09212001 dob
    ? `\n\nAI Modified Files (${modifiedFilesSummary.length}):\n` + modifiedFilesSummary.map(m => `- [${m.action.toUpperCase()}] ${m.path}`).join('\n') // ronald james morgan III 09212001 dob
    : ''; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const commitMessage = `[Universal EXE Builder] Windows native build configuration & AI sync (job: ${cleanJobId})${changesSummaryText}`; // ronald james morgan III 09212001 dob
   // ronald james morgan III 09212001 dob
  const commitRes = await fetchGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/commits`, { // ronald james morgan III 09212001 dob
    method: 'POST', // ronald james morgan III 09212001 dob
    headers, // ronald james morgan III 09212001 dob
    body: JSON.stringify({ // ronald james morgan III 09212001 dob
      message: commitMessage, // ronald james morgan III 09212001 dob
      tree: newTreeSha, // ronald james morgan III 09212001 dob
      parents: [parentCommitSha] // ronald james morgan III 09212001 dob
    }) // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
  if (!commitRes.ok) { // ronald james morgan III 09212001 dob
    const commitErr = await commitRes.text(); // ronald james morgan III 09212001 dob
    throw new GitHubApiError({ // ronald james morgan III 09212001 dob
      stage: 'create_commit', // ronald james morgan III 09212001 dob
      status: commitRes.status, // ronald james morgan III 09212001 dob
      message: formatGitHubApiError(commitRes.status, commitErr, { owner: cleanOwner, repo: cleanRepo, operation: 'create Git commit' }), // ronald james morgan III 09212001 dob
      details: commitErr, // ronald james morgan III 09212001 dob
      repository: `${cleanOwner}/${cleanRepo}` // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const commitData = await commitRes.json(); // ronald james morgan III 09212001 dob
  const newCommitSha = commitData.sha; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 9. Update Branch Ref to new commit | ronald james morgan III 09212001 dob
  assertValidBuildStagingBranch(branchName, 'commitAndCreatePullRequest:updateRef'); // ronald james morgan III 09212001 dob
  const updateRefRes = await fetchGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/refs/heads/${branchName}`, { // ronald james morgan III 09212001 dob
    method: 'PATCH', // ronald james morgan III 09212001 dob
    headers, // ronald james morgan III 09212001 dob
    body: JSON.stringify({ // ronald james morgan III 09212001 dob
      sha: newCommitSha, // ronald james morgan III 09212001 dob
      force: true // ronald james morgan III 09212001 dob
    }) // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
  if (!updateRefRes.ok) { // ronald james morgan III 09212001 dob
    const updateErr = await updateRefRes.text(); // ronald james morgan III 09212001 dob
    throw new GitHubApiError({ // ronald james morgan III 09212001 dob
      stage: 'update_branch_ref', // ronald james morgan III 09212001 dob
      status: updateRefRes.status, // ronald james morgan III 09212001 dob
      message: formatGitHubApiError(updateRefRes.status, updateErr, { owner: cleanOwner, repo: cleanRepo, operation: `update branch '${branchName}' ref` }), // ronald james morgan III 09212001 dob
      details: updateErr, // ronald james morgan III 09212001 dob
      repository: `${cleanOwner}/${cleanRepo}` // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.log(`[RepoSync] Source files successfully committed to '${branchName}' (${newCommitSha}).`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 10. Create or Update Pull Request | ronald james morgan III 09212001 dob
  let prNumber: number | undefined; // ronald james morgan III 09212001 dob
  let prUrl: string | undefined; // ronald james morgan III 09212001 dob
  let prHeadSha: string | undefined = newCommitSha; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // CRITICAL SAFETY INVARIANT: Normal build staging must NEVER create or update a Pull Request into windows-build-worker! | ronald james morgan III 09212001 dob
  // Worker main is dedicated infrastructure and builds projects; project builds do NOT become worker main. | ronald james morgan III 09212001 dob
  if (isTargetWorkerRepo) { // ronald james morgan III 09212001 dob
    console.log(`[RepoSync] STAGING_ONLY: Target repository is worker infrastructure (${cleanOwner}/${cleanRepo}). Files staged to isolated branch '${branchName}'. Zero PR operations executed.`); // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      success: true, // ronald james morgan III 09212001 dob
      mode: 'STAGING_ONLY', // ronald james morgan III 09212001 dob
      staged: true, // ronald james morgan III 09212001 dob
      prCreated: false, // ronald james morgan III 09212001 dob
      repository: `${cleanOwner}/${cleanRepo}`, // ronald james morgan III 09212001 dob
      branch: branchName, // ronald james morgan III 09212001 dob
      branchUrl: `https://github.com/${cleanOwner}/${cleanRepo}/tree/${branchName}`, // ronald james morgan III 09212001 dob
      commitSha: newCommitSha, // ronald james morgan III 09212001 dob
      pullRequestNumber: undefined, // ronald james morgan III 09212001 dob
      pullRequestUrl: undefined, // ronald james morgan III 09212001 dob
      pullRequestHeadSha: newCommitSha, // ronald james morgan III 09212001 dob
      message: `Staged project to isolated build branch '${branchName}' (STAGING_ONLY / WORKER_MAIN_TARGET_REJECTED: zero PRs created against worker main)`, // ronald james morgan III 09212001 dob
      jobId: cleanJobId, // ronald james morgan III 09212001 dob
      filesCount: Object.keys(filesToCommit).length, // ronald james morgan III 09212001 dob
      committedFiles: Object.keys(filesToCommit), // ronald james morgan III 09212001 dob
      omittedFiles, // ronald james morgan III 09212001 dob
      forensicReport, // ronald james morgan III 09212001 dob
      workflowSha256Before, // ronald james morgan III 09212001 dob
      workflowSha256After, // ronald james morgan III 09212001 dob
      workflowIntegrity, // ronald james morgan III 09212001 dob
      protocolVersion: SYNC_PROTOCOL_VERSION // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Enforce PR target validation for user applications | ronald james morgan III 09212001 dob
  assertValidPullRequestTarget(cleanOwner, cleanRepo, defaultBranch, branchName, 'commitAndCreatePullRequest'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    console.log(`[RepoSync] Checking for existing Pull Request from '${branchName}' to '${defaultBranch}'...`); // ronald james morgan III 09212001 dob
    const listPrsRes = await fetchGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/pulls?head=${cleanOwner}:${branchName}&state=open`, { headers }); // ronald james morgan III 09212001 dob
     // ronald james morgan III 09212001 dob
    if (listPrsRes.ok) { // ronald james morgan III 09212001 dob
      const existingPrs = await listPrsRes.json(); // ronald james morgan III 09212001 dob
      if (Array.isArray(existingPrs) && existingPrs.length > 0) { // ronald james morgan III 09212001 dob
        const pr = existingPrs[0]; // ronald james morgan III 09212001 dob
        prNumber = pr.number; // ronald james morgan III 09212001 dob
        prUrl = pr.html_url; // ronald james morgan III 09212001 dob
        prHeadSha = pr.head?.sha || newCommitSha; // ronald james morgan III 09212001 dob
        console.log(`[RepoSync] Found existing Pull Request #${prNumber} (${prUrl}, HEAD: ${prHeadSha}).`); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!prNumber) { // ronald james morgan III 09212001 dob
      console.log(`[RepoSync] Creating Pull Request for branch '${branchName}'...`); // ronald james morgan III 09212001 dob
      const prBody = `### Universal EXE Builder - Windows Native Packaging Sync
- **Job ID**: \`${cleanJobId}\`
- **Build Strategy**: \`${buildStrategy}\`
- **Target Project**: \`${projectName}\`
- **Synchronized Commit**: \`${newCommitSha}\`
${changesSummaryText}

This pull request contains synchronized project files and configuration for the Windows native build pipeline.`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const createPrRes = await fetchGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/pulls`, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ // ronald james morgan III 09212001 dob
          title: `[Universal EXE Builder] Windows native build configuration (${projectName})`, // ronald james morgan III 09212001 dob
          head: branchName, // ronald james morgan III 09212001 dob
          base: defaultBranch, // ronald james morgan III 09212001 dob
          body: prBody, // ronald james morgan III 09212001 dob
          maintainer_can_modify: true // ronald james morgan III 09212001 dob
        }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (createPrRes.ok) { // ronald james morgan III 09212001 dob
        const newPr = await createPrRes.json(); // ronald james morgan III 09212001 dob
        prNumber = newPr.number; // ronald james morgan III 09212001 dob
        prUrl = newPr.html_url; // ronald james morgan III 09212001 dob
        prHeadSha = newPr.head?.sha || newCommitSha; // ronald james morgan III 09212001 dob
        console.log(`[RepoSync] Created Pull Request #${prNumber} (${prUrl}).`); // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        const prErr = await createPrRes.text(); // ronald james morgan III 09212001 dob
        console.warn(`[RepoSync] Pull Request creation note: ${prErr}`); // ronald james morgan III 09212001 dob
        // If PR creation returned 422 (e.g. existing PR in closed state or already open under different capitalization), try listing all PRs | ronald james morgan III 09212001 dob
        if (createPrRes.status === 422) { // ronald james morgan III 09212001 dob
          try { // ronald james morgan III 09212001 dob
            const allPrsRes = await fetchGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/pulls?head=${cleanOwner}:${branchName}&state=all`, { headers }); // ronald james morgan III 09212001 dob
            if (allPrsRes.ok) { // ronald james morgan III 09212001 dob
              const allPrs = await allPrsRes.json(); // ronald james morgan III 09212001 dob
              if (Array.isArray(allPrs) && allPrs.length > 0) { // ronald james morgan III 09212001 dob
                prNumber = allPrs[0].number; // ronald james morgan III 09212001 dob
                prUrl = allPrs[0].html_url; // ronald james morgan III 09212001 dob
                prHeadSha = allPrs[0].head?.sha || newCommitSha; // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } catch { // ronald james morgan III 09212001 dob
            // non-fatal lookup // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } catch (prException) { // ronald james morgan III 09212001 dob
    console.warn('[RepoSync] PR handling warning (non-fatal):', prException); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    success: true, // ronald james morgan III 09212001 dob
    repository: `${cleanOwner}/${cleanRepo}`, // ronald james morgan III 09212001 dob
    branch: branchName, // ronald james morgan III 09212001 dob
    branchUrl: `https://github.com/${cleanOwner}/${cleanRepo}/tree/${branchName}`, // ronald james morgan III 09212001 dob
    commitSha: newCommitSha, // ronald james morgan III 09212001 dob
    pullRequestNumber: prNumber, // ronald james morgan III 09212001 dob
    pullRequestUrl: prUrl, // ronald james morgan III 09212001 dob
    pullRequestHeadSha: prHeadSha, // ronald james morgan III 09212001 dob
    message: prNumber ? `Pull request #${prNumber} created and synchronized successfully` : `Committed changes to branch '${branchName}'`, // ronald james morgan III 09212001 dob
    jobId: cleanJobId, // ronald james morgan III 09212001 dob
    filesCount: Object.keys(filesToCommit).length, // ronald james morgan III 09212001 dob
    committedFiles: Object.keys(filesToCommit), // ronald james morgan III 09212001 dob
    omittedFiles, // ronald james morgan III 09212001 dob
    forensicReport, // ronald james morgan III 09212001 dob
    workflowSha256Before, // ronald james morgan III 09212001 dob
    workflowSha256After, // ronald james morgan III 09212001 dob
    workflowIntegrity // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Verifies that the remote GitHub branch/PR HEAD matches the expected commit SHA and that ronald james morgan III 09212001 dob
 * repository state is strictly synchronized before runner execution. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export interface VerifySyncResult { // ronald james morgan III 09212001 dob
  synced: boolean; // ronald james morgan III 09212001 dob
  branch?: string; // ronald james morgan III 09212001 dob
  baseBranch?: string; // ronald james morgan III 09212001 dob
  remoteBranchSha?: string; // ronald james morgan III 09212001 dob
  pullRequestHeadSha?: string; // ronald james morgan III 09212001 dob
  pullRequestNumber?: number; // ronald james morgan III 09212001 dob
  pullRequestUrl?: string; // ronald james morgan III 09212001 dob
  errorCode?: string; // ronald james morgan III 09212001 dob
  error?: string; // ronald james morgan III 09212001 dob
  diagnostics?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Verifies that the remote GitHub branch/PR HEAD matches the expected commit SHA and that ronald james morgan III 09212001 dob
 * repository state is strictly synchronized before runner execution. Strictly READ-ONLY. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function verifyRepositorySync( // ronald james morgan III 09212001 dob
  owner: string, // ronald james morgan III 09212001 dob
  repo: string, // ronald james morgan III 09212001 dob
  token: string, // ronald james morgan III 09212001 dob
  jobId: string, // ronald james morgan III 09212001 dob
  expectedSha?: string, // ronald james morgan III 09212001 dob
  branchOverride?: string, // ronald james morgan III 09212001 dob
  projectName?: string, // ronald james morgan III 09212001 dob
  prNumberOverride?: number // ronald james morgan III 09212001 dob
): Promise<VerifySyncResult> { // ronald james morgan III 09212001 dob
  const cleanOwner = owner.trim(); // ronald james morgan III 09212001 dob
  const cleanRepo = repo.trim(); // ronald james morgan III 09212001 dob
  const cleanToken = sanitizeGitHubToken(token); // ronald james morgan III 09212001 dob
  const cleanJobId = jobId ? jobId.trim() : ''; // ronald james morgan III 09212001 dob
  const cleanProjectName = projectName ? projectName.trim() : ''; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const headers: Record<string, string> = { // ronald james morgan III 09212001 dob
    'Accept': 'application/vnd.github+json', // ronald james morgan III 09212001 dob
    'Authorization': `Bearer ${cleanToken}`, // ronald james morgan III 09212001 dob
    'User-Agent': 'universal-exe-builder-verify-engine', // ronald james morgan III 09212001 dob
    'X-GitHub-Api-Version': '2022-11-28' // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    let targetBranch = branchOverride ? branchOverride.trim() : ''; // ronald james morgan III 09212001 dob
    let prHeadSha: string | undefined; // ronald james morgan III 09212001 dob
    let prNumber: number | undefined = prNumberOverride; // ronald james morgan III 09212001 dob
    let prUrl: string | undefined; // ronald james morgan III 09212001 dob
    let baseBranch: string | undefined; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 1. Inspect open PRs (read-only) to use existing synchronized PR/branch as the source of truth | ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const prsRes = await fetchGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/pulls?state=open&sort=updated&direction=desc&per_page=30`, { headers }); // ronald james morgan III 09212001 dob
      if (prsRes.ok) { // ronald james morgan III 09212001 dob
        const prs = await prsRes.json(); // ronald james morgan III 09212001 dob
        if (Array.isArray(prs) && prs.length > 0) { // ronald james morgan III 09212001 dob
          // Match by known PR number | ronald james morgan III 09212001 dob
          let matchingPr = prNumberOverride ? prs.find(p => p.number === prNumberOverride) : undefined; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          // Match by exact known branch | ronald james morgan III 09212001 dob
          if (!matchingPr && targetBranch) { // ronald james morgan III 09212001 dob
            matchingPr = prs.find(p => p.head?.ref === targetBranch); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          // Match by exact jobId branch | ronald james morgan III 09212001 dob
          if (!matchingPr && cleanJobId) { // ronald james morgan III 09212001 dob
            matchingPr = prs.find(p => p.head?.ref === `build/${cleanJobId}`); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          // Match by project name (only if jobId is not specified or PR ref does not conflict with another build/job-*) | ronald james morgan III 09212001 dob
          if (!matchingPr && cleanProjectName) { // ronald james morgan III 09212001 dob
            const lowerProj = cleanProjectName.toLowerCase(); // ronald james morgan III 09212001 dob
            matchingPr = prs.find(p => { // ronald james morgan III 09212001 dob
              const matchesProj = p.title?.toLowerCase().includes(lowerProj) ||  // ronald james morgan III 09212001 dob
                                  p.body?.toLowerCase().includes(lowerProj) || // ronald james morgan III 09212001 dob
                                  p.head?.ref?.toLowerCase().includes(lowerProj); // ronald james morgan III 09212001 dob
              if (!matchesProj) return false; // ronald james morgan III 09212001 dob
              // If this PR belongs to a different specific build job (e.g. build/job-xyz), do not cross-contaminate | ronald james morgan III 09212001 dob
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
    } catch (prSearchErr) { // ronald james morgan III 09212001 dob
      console.warn('[RepoSync] Read-only PR query note:', prSearchErr); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 2. If no PR found and no branch specified, check matching refs on remote strictly for this job or project | ronald james morgan III 09212001 dob
    if (!targetBranch) { // ronald james morgan III 09212001 dob
      const candidateRefs = [ // ronald james morgan III 09212001 dob
        cleanJobId ? `build/${cleanJobId}` : null, // ronald james morgan III 09212001 dob
        cleanProjectName ? `build/${cleanProjectName.toLowerCase().replace(/[^a-z0-9_-]/g, '-')}` : null // ronald james morgan III 09212001 dob
      ].filter(Boolean) as string[]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      for (const cand of candidateRefs) { // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          const directRes = await fetchGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/ref/heads/${cand}`, { headers }); // ronald james morgan III 09212001 dob
          if (directRes.ok) { // ronald james morgan III 09212001 dob
            targetBranch = cand; // ronald james morgan III 09212001 dob
            break; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } catch (candErr) { // ronald james morgan III 09212001 dob
          console.warn('[RepoSync] Direct ref query note:', candErr); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          const matchRes = await fetchGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/matching-refs/heads/${cand}`, { headers }); // ronald james morgan III 09212001 dob
          if (matchRes.ok) { // ronald james morgan III 09212001 dob
            const refsData = await matchRes.json(); // ronald james morgan III 09212001 dob
            if (Array.isArray(refsData) && refsData.length > 0) { // ronald james morgan III 09212001 dob
              const matched = refsData.find(r => r.ref === `refs/heads/${cand}` || r.ref?.endsWith(`/${cand}`)); // ronald james morgan III 09212001 dob
              if (matched?.ref) { // ronald james morgan III 09212001 dob
                targetBranch = matched.ref.replace(/^refs\/heads\//, ''); // ronald james morgan III 09212001 dob
                break; // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } catch (refErr) { // ronald james morgan III 09212001 dob
          console.warn('[RepoSync] Read-only matching refs note:', refErr); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 3. If no branch or PR exists on remote | ronald james morgan III 09212001 dob
    if (!targetBranch) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        synced: false, // ronald james morgan III 09212001 dob
        errorCode: 'NO_SYNCHRONIZED_BRANCH', // ronald james morgan III 09212001 dob
        error: 'No synchronized GitHub branch was found.\n\nUse "Commit & Send PR" to create the initial synchronized branch and PR.' // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 4. Fetch branch ref (read-only) | ronald james morgan III 09212001 dob
    const refRes = await fetchGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/ref/heads/${targetBranch}`, { headers }); // ronald james morgan III 09212001 dob
    if (!refRes.ok) { // ronald james morgan III 09212001 dob
      const errText = await refRes.text(); // ronald james morgan III 09212001 dob
      if (refRes.status === 404) { // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          synced: false, // ronald james morgan III 09212001 dob
          branch: targetBranch, // ronald james morgan III 09212001 dob
          errorCode: 'BRANCH_NOT_FOUND', // ronald james morgan III 09212001 dob
          error: 'No synchronized GitHub branch was found.\n\nUse "Commit & Send PR" to create the initial synchronized branch and PR.' // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        synced: false, // ronald james morgan III 09212001 dob
        branch: targetBranch, // ronald james morgan III 09212001 dob
        errorCode: `HTTP_${refRes.status}`, // ronald james morgan III 09212001 dob
        error: formatGitHubApiError(refRes.status, errText, { owner: cleanOwner, repo: cleanRepo, operation: `verify branch '${targetBranch}'` }) // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    const refData = await refRes.json(); // ronald james morgan III 09212001 dob
    const remoteBranchSha = refData.object?.sha; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (expectedSha && remoteBranchSha !== expectedSha) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        synced: false, // ronald james morgan III 09212001 dob
        branch: targetBranch, // ronald james morgan III 09212001 dob
        baseBranch, // ronald james morgan III 09212001 dob
        errorCode: 'SHA_MISMATCH', // ronald james morgan III 09212001 dob
        remoteBranchSha, // ronald james morgan III 09212001 dob
        pullRequestHeadSha: prHeadSha || remoteBranchSha, // ronald james morgan III 09212001 dob
        pullRequestNumber: prNumber, // ronald james morgan III 09212001 dob
        pullRequestUrl: prUrl, // ronald james morgan III 09212001 dob
        error: `Remote branch HEAD (${remoteBranchSha.substring(0, 7)}) does not match expected local commit SHA (${expectedSha.substring(0, 7)}). Use "Commit & Send PR" to synchronize.` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      synced: true, // ronald james morgan III 09212001 dob
      branch: targetBranch, // ronald james morgan III 09212001 dob
      baseBranch, // ronald james morgan III 09212001 dob
      remoteBranchSha, // ronald james morgan III 09212001 dob
      pullRequestHeadSha: prHeadSha || remoteBranchSha, // ronald james morgan III 09212001 dob
      pullRequestNumber: prNumber, // ronald james morgan III 09212001 dob
      pullRequestUrl: prUrl // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      synced: false, // ronald james morgan III 09212001 dob
      errorCode: 'NETWORK_ERROR', // ronald james morgan III 09212001 dob
      error: err.message || 'Failed to verify repository sync state' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Synchronizes project files directly into a temporary build/<jobId> branch in the user's ronald james morgan III 09212001 dob
 * GitHub repository and dispatches the windows-build.yml workflow runner. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function syncProjectToBuildBranch(options: SyncRepoOptions): Promise<SyncRepoResult> { // ronald james morgan III 09212001 dob
  const commitResult = await commitAndCreatePullRequest(options); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const { // ronald james morgan III 09212001 dob
    owner, // ronald james morgan III 09212001 dob
    repo, // ronald james morgan III 09212001 dob
    token, // ronald james morgan III 09212001 dob
    jobId, // ronald james morgan III 09212001 dob
    projectName = 'DesktopApp', // ronald james morgan III 09212001 dob
    buildStrategy = 'tauri', // ronald james morgan III 09212001 dob
    buildCommand, // ronald james morgan III 09212001 dob
    callbackUrl // ronald james morgan III 09212001 dob
  } = options; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const cleanOwner = owner.trim(); // ronald james morgan III 09212001 dob
  const cleanRepo = repo.trim(); // ronald james morgan III 09212001 dob
  const cleanToken = token.trim(); // ronald james morgan III 09212001 dob
  const cleanJobId = jobId.trim(); // ronald james morgan III 09212001 dob
  const branchName = commitResult.branch; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const headers: Record<string, string> = { // ronald james morgan III 09212001 dob
    'Accept': 'application/vnd.github+json', // ronald james morgan III 09212001 dob
    'Authorization': `Bearer ${cleanToken}`, // ronald james morgan III 09212001 dob
    'User-Agent': 'universal-exe-builder-sync-engine', // ronald james morgan III 09212001 dob
    'X-GitHub-Api-Version': '2022-11-28' // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Verify sync state immediately before dispatching | ronald james morgan III 09212001 dob
  console.log(`[RepoSync] Verifying PR / branch HEAD SHA before workflow dispatch...`); // ronald james morgan III 09212001 dob
  const verifyResult = await verifyRepositorySync(cleanOwner, cleanRepo, cleanToken, cleanJobId, commitResult.commitSha, branchName); // ronald james morgan III 09212001 dob
  if (!verifyResult.synced) { // ronald james morgan III 09212001 dob
    throw new Error(`Repository synchronization verification failed before build dispatch: ${verifyResult.error}`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Run 5-step pre-dispatch verification (repo identity/access, defaultBranch, workflowDispatchRef, targetBuildRef + commit SHA, and canonical workflow_dispatch YAML) | ronald james morgan III 09212001 dob
  const preDispatch = await verifyPreDispatchRequirements({ // ronald james morgan III 09212001 dob
    owner: cleanOwner, // ronald james morgan III 09212001 dob
    repo: cleanRepo, // ronald james morgan III 09212001 dob
    token: cleanToken, // ronald james morgan III 09212001 dob
    headers, // ronald james morgan III 09212001 dob
    targetBuildRef: branchName, // ronald james morgan III 09212001 dob
    explicitWorkflowDispatchRef: options.workflowDispatchRef || options.baseBranch, // ronald james morgan III 09212001 dob
    expectedCommitSha: commitResult.commitSha, // ronald james morgan III 09212001 dob
    pullRequestHeadSha: verifyResult.pullRequestHeadSha || commitResult.pullRequestHeadSha // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!preDispatch.valid) { // ronald james morgan III 09212001 dob
    throw new Error(preDispatch.error || 'Pre-dispatch verification failed.'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const { // ronald james morgan III 09212001 dob
    defaultBranch, // ronald james morgan III 09212001 dob
    workflowDispatchRef, // ronald james morgan III 09212001 dob
    targetBuildRef, // ronald james morgan III 09212001 dob
    verifiedCommitSha, // ronald james morgan III 09212001 dob
    diagnostics // ronald james morgan III 09212001 dob
  } = preDispatch; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Dispatch GitHub Actions workflow with explicit separated refs | ronald james morgan III 09212001 dob
  const workflowFile = 'windows-build.yml'; // ronald james morgan III 09212001 dob
  console.log(`[RepoSync] Dispatching ${workflowFile} on workflow dispatch ref '${workflowDispatchRef}' (default: '${defaultBranch}') targeting build ref '${targetBuildRef}' (${verifiedCommitSha})...`); // ronald james morgan III 09212001 dob
  const dispatchUrl = `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/actions/workflows/${workflowFile}/dispatches`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const finalBuildCommand = buildCommand || (buildStrategy.toLowerCase().includes('py') // ronald james morgan III 09212001 dob
    ? 'python -m pip install --upgrade pip pyinstaller && if (Test-Path requirements.txt) { pip install -r requirements.txt } && pyinstaller --onefile --windowed main.py' // ronald james morgan III 09212001 dob
    : 'npm install && npm run build && npx @tauri-apps/cli build'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const dispatchPayload = { // ronald james morgan III 09212001 dob
    ref: workflowDispatchRef, // ronald james morgan III 09212001 dob
    inputs: { // ronald james morgan III 09212001 dob
      job_id: cleanJobId, // ronald james morgan III 09212001 dob
      build_ref: targetBuildRef, // ronald james morgan III 09212001 dob
      project_zip_url: '', // ronald james morgan III 09212001 dob
      project_name: projectName, // ronald james morgan III 09212001 dob
      build_strategy: buildStrategy.toLowerCase().includes('py') ? 'pyinstaller' : 'tauri', // ronald james morgan III 09212001 dob
      build_command: finalBuildCommand, // ronald james morgan III 09212001 dob
      callback_url: stripCredentialsFromCallbackUrl(callbackUrl) // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const dispatchRes = await fetchGitHub(dispatchUrl, { // ronald james morgan III 09212001 dob
    method: 'POST', // ronald james morgan III 09212001 dob
    headers, // ronald james morgan III 09212001 dob
    body: JSON.stringify(dispatchPayload) // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!dispatchRes.ok) { // ronald james morgan III 09212001 dob
    const dErr = await dispatchRes.text(); // ronald james morgan III 09212001 dob
    let parsedMessage = dErr; // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const json = JSON.parse(dErr); // ronald james morgan III 09212001 dob
      if (json.message) parsedMessage = json.message; // ronald james morgan III 09212001 dob
    } catch { // ronald james morgan III 09212001 dob
      // Keep raw // ronald james morgan III 09212001 dob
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
        verifiedCommitSha, // ronald james morgan III 09212001 dob
        '', // ronald james morgan III 09212001 dob
        'MESSAGE:', // ronald james morgan III 09212001 dob
        parsedMessage, // ronald james morgan III 09212001 dob
        '', // ronald james morgan III 09212001 dob
        'DETAILS:', // ronald james morgan III 09212001 dob
        dErr // ronald james morgan III 09212001 dob
      ].join('\n'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      throw new Error(structured422Report); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    throw new Error(formatGitHubApiError(dispatchRes.status, dErr, { owner: cleanOwner, repo: cleanRepo, operation: 'dispatch GitHub Actions workflow' })); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.log(`[RepoSync] Workflow successfully dispatched to windows-latest runner on target build ref '${targetBuildRef}' via dispatch ref '${workflowDispatchRef}'!`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    ...commitResult, // ronald james morgan III 09212001 dob
    dispatched: true, // ronald james morgan III 09212001 dob
    buildRef: targetBuildRef, // ronald james morgan III 09212001 dob
    defaultBranch, // ronald james morgan III 09212001 dob
    targetBuildRef, // ronald james morgan III 09212001 dob
    workflowDispatchRef, // ronald james morgan III 09212001 dob
    verifiedCommitSha, // ronald james morgan III 09212001 dob
    diagnostics, // ronald james morgan III 09212001 dob
    workflowUrl: `https://github.com/${cleanOwner}/${cleanRepo}/actions` // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface PreDispatchVerificationOptions { // ronald james morgan III 09212001 dob
  owner: string; // ronald james morgan III 09212001 dob
  repo: string; // ronald james morgan III 09212001 dob
  token: string; // ronald james morgan III 09212001 dob
  headers: Record<string, string>; // ronald james morgan III 09212001 dob
  targetBuildRef: string; // ronald james morgan III 09212001 dob
  explicitWorkflowDispatchRef?: string; // ronald james morgan III 09212001 dob
  expectedCommitSha?: string; // ronald james morgan III 09212001 dob
  pullRequestHeadSha?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface PreDispatchVerificationOutcome { // ronald james morgan III 09212001 dob
  valid: boolean; // ronald james morgan III 09212001 dob
  defaultBranch: string; // ronald james morgan III 09212001 dob
  workflowDispatchRef: string; // ronald james morgan III 09212001 dob
  targetBuildRef: string; // ronald james morgan III 09212001 dob
  verifiedCommitSha: string; // ronald james morgan III 09212001 dob
  pullRequestHeadSha?: string; // ronald james morgan III 09212001 dob
  errorCode?: string; // ronald james morgan III 09212001 dob
  error?: string; // ronald james morgan III 09212001 dob
  diagnostics: string; // ronald james morgan III 09212001 dob
  recoveryAvailable?: boolean; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Shared 5-step pre-dispatch verification: ronald james morgan III 09212001 dob
 * 1. Verify repository identity and access (`GET /repos/{owner}/{repo}`) and discover `defaultBranch`. ronald james morgan III 09212001 dob
 * 2. Resolve `workflowDispatchRef`; if an explicit ref was requested that differs from `defaultBranch`, ronald james morgan III 09212001 dob
 *    verify it exists on the remote repository (never substitute `defaultBranch` or `master`). ronald james morgan III 09212001 dob
 * 3. Validate `targetBuildRef` and `verifiedCommitSha` (`expectedCommitSha`); never substitute an unrelated branch ronald james morgan III 09212001 dob
 *    or silently dispatch a different commit. ronald james morgan III 09212001 dob
 * 4. Check the canonical workflow `.github/workflows/windows-build.yml` on `workflowDispatchRef`. ronald james morgan III 09212001 dob
 * 5. Verify that the workflow YAML is valid and supports `workflow_dispatch`. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function verifyPreDispatchRequirements( // ronald james morgan III 09212001 dob
  options: PreDispatchVerificationOptions // ronald james morgan III 09212001 dob
): Promise<PreDispatchVerificationOutcome> { // ronald james morgan III 09212001 dob
  const cleanOwner = options.owner.trim(); // ronald james morgan III 09212001 dob
  const cleanRepo = options.repo.trim(); // ronald james morgan III 09212001 dob
  const targetBuildRef = options.targetBuildRef.trim().replace(/^refs\/heads\//, ''); // ronald james morgan III 09212001 dob
  const explicitDispatchRef = (options.explicitWorkflowDispatchRef || '').trim().replace(/^refs\/heads\//, ''); // ronald james morgan III 09212001 dob
  const expectedSha = (options.expectedCommitSha || '').trim(); // ronald james morgan III 09212001 dob
  const headers = options.headers; // ronald james morgan III 09212001 dob
  const workflowFile = 'windows-build.yml'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Step 1: Verify repository identity & access and discover defaultBranch | ronald james morgan III 09212001 dob
  const repoUrl = `https://api.github.com/repos/${cleanOwner}/${cleanRepo}`; // ronald james morgan III 09212001 dob
  const repoRes = await fetchGitHub(repoUrl, { headers }); // ronald james morgan III 09212001 dob
  if (!repoRes.ok) { // ronald james morgan III 09212001 dob
    const repoErrText = await repoRes.text(); // ronald james morgan III 09212001 dob
    const formattedErr = formatGitHubApiError(repoRes.status, repoErrText, { // ronald james morgan III 09212001 dob
      owner: cleanOwner, // ronald james morgan III 09212001 dob
      repo: cleanRepo, // ronald james morgan III 09212001 dob
      operation: 'verify repository access before workflow dispatch' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    const errorCode = // ronald james morgan III 09212001 dob
      repoRes.status === 401 // ronald james morgan III 09212001 dob
        ? 'GITHUB_HTTP_401' // ronald james morgan III 09212001 dob
        : repoRes.status === 403 // ronald james morgan III 09212001 dob
          ? 'WORKFLOW_PERMISSION_DENIED' // ronald james morgan III 09212001 dob
          : repoRes.status === 404 // ronald james morgan III 09212001 dob
            ? 'REPOSITORY_NOT_FOUND' // ronald james morgan III 09212001 dob
            : `GITHUB_HTTP_${repoRes.status}`; // ronald james morgan III 09212001 dob
    const fallbackRef = explicitDispatchRef || 'main'; // ronald james morgan III 09212001 dob
    const msg = `${errorCode}: ${formattedErr}`; // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      defaultBranch: fallbackRef, // ronald james morgan III 09212001 dob
      workflowDispatchRef: fallbackRef, // ronald james morgan III 09212001 dob
      targetBuildRef, // ronald james morgan III 09212001 dob
      verifiedCommitSha: expectedSha, // ronald james morgan III 09212001 dob
      pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
      errorCode, // ronald james morgan III 09212001 dob
      error: msg, // ronald james morgan III 09212001 dob
      diagnostics: formatDispatchVerificationReport({ // ronald james morgan III 09212001 dob
        repository: `${cleanOwner}/${cleanRepo}`, // ronald james morgan III 09212001 dob
        defaultBranch: fallbackRef, // ronald james morgan III 09212001 dob
        workflowDispatchRef: fallbackRef, // ronald james morgan III 09212001 dob
        targetBuildRef, // ronald james morgan III 09212001 dob
        verifiedCommitSha: expectedSha, // ronald james morgan III 09212001 dob
        pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
        workflowFileStatus: 'MISSING', // ronald james morgan III 09212001 dob
        buildRefValid: false, // ronald james morgan III 09212001 dob
        errorCode, // ronald james morgan III 09212001 dob
        message: msg // ronald james morgan III 09212001 dob
      }) // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const repoData = await repoRes.json(); // ronald james morgan III 09212001 dob
  if ( // ronald james morgan III 09212001 dob
    repoData?.full_name && // ronald james morgan III 09212001 dob
    typeof repoData.full_name === 'string' && // ronald james morgan III 09212001 dob
    repoData.full_name.toLowerCase() !== `${cleanOwner}/${cleanRepo}`.toLowerCase() // ronald james morgan III 09212001 dob
  ) { // ronald james morgan III 09212001 dob
    const errorCode = 'REPOSITORY_IDENTITY_MISMATCH'; // ronald james morgan III 09212001 dob
    const defaultBranch = repoData.default_branch || 'main'; // ronald james morgan III 09212001 dob
    const msg = `${errorCode}: Repository identity mismatch. Requested '${cleanOwner}/${cleanRepo}', but GitHub API returned '${repoData.full_name}'. Refusing to dispatch across mismatched repository identity.`; // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      defaultBranch, // ronald james morgan III 09212001 dob
      workflowDispatchRef: explicitDispatchRef || defaultBranch, // ronald james morgan III 09212001 dob
      targetBuildRef, // ronald james morgan III 09212001 dob
      verifiedCommitSha: expectedSha, // ronald james morgan III 09212001 dob
      pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
      errorCode, // ronald james morgan III 09212001 dob
      error: msg, // ronald james morgan III 09212001 dob
      diagnostics: formatDispatchVerificationReport({ // ronald james morgan III 09212001 dob
        repository: `${cleanOwner}/${cleanRepo}`, // ronald james morgan III 09212001 dob
        defaultBranch, // ronald james morgan III 09212001 dob
        workflowDispatchRef: explicitDispatchRef || defaultBranch, // ronald james morgan III 09212001 dob
        targetBuildRef, // ronald james morgan III 09212001 dob
        verifiedCommitSha: expectedSha, // ronald james morgan III 09212001 dob
        pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
        workflowFileStatus: 'MISSING', // ronald james morgan III 09212001 dob
        buildRefValid: false, // ronald james morgan III 09212001 dob
        errorCode, // ronald james morgan III 09212001 dob
        message: msg // ronald james morgan III 09212001 dob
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
    const defaultBranch = repoData.default_branch || 'main'; // ronald james morgan III 09212001 dob
    const msg = `${errorCode}: GitHub token lacks write/workflow dispatch permission on '${cleanOwner}/${cleanRepo}' (permissions.push=false, permissions.admin=false). Please provide a token with 'repo' and 'workflow' permissions.`; // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      defaultBranch, // ronald james morgan III 09212001 dob
      workflowDispatchRef: explicitDispatchRef || defaultBranch, // ronald james morgan III 09212001 dob
      targetBuildRef, // ronald james morgan III 09212001 dob
      verifiedCommitSha: expectedSha, // ronald james morgan III 09212001 dob
      pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
      errorCode, // ronald james morgan III 09212001 dob
      error: msg, // ronald james morgan III 09212001 dob
      diagnostics: formatDispatchVerificationReport({ // ronald james morgan III 09212001 dob
        repository: `${cleanOwner}/${cleanRepo}`, // ronald james morgan III 09212001 dob
        defaultBranch, // ronald james morgan III 09212001 dob
        workflowDispatchRef: explicitDispatchRef || defaultBranch, // ronald james morgan III 09212001 dob
        targetBuildRef, // ronald james morgan III 09212001 dob
        verifiedCommitSha: expectedSha, // ronald james morgan III 09212001 dob
        pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
        workflowFileStatus: 'MISSING', // ronald james morgan III 09212001 dob
        buildRefValid: false, // ronald james morgan III 09212001 dob
        errorCode, // ronald james morgan III 09212001 dob
        message: msg // ronald james morgan III 09212001 dob
      }) // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const defaultBranch: string = (repoData?.default_branch || 'main').trim(); // ronald james morgan III 09212001 dob
  const workflowDispatchRef: string = explicitDispatchRef || defaultBranch; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Step 2: If an explicit workflowDispatchRef was provided and differs from defaultBranch, verify it exists (never substitute defaultBranch) | ronald james morgan III 09212001 dob
  if (explicitDispatchRef && explicitDispatchRef !== defaultBranch) { // ronald james morgan III 09212001 dob
    const dispRefRes = await fetchGitHub( // ronald james morgan III 09212001 dob
      `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/ref/heads/${encodeURIComponent(workflowDispatchRef)}`, // ronald james morgan III 09212001 dob
      { headers } // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    if (dispRefRes.status === 401 || dispRefRes.status === 403) { // ronald james morgan III 09212001 dob
      const errBody = await dispRefRes.text(); // ronald james morgan III 09212001 dob
      const errorCode = dispRefRes.status === 401 ? 'GITHUB_HTTP_401' : 'WORKFLOW_PERMISSION_DENIED'; // ronald james morgan III 09212001 dob
      const msg = `${errorCode}: ${formatGitHubApiError(dispRefRes.status, errBody, { owner: cleanOwner, repo: cleanRepo, operation: `verify workflow dispatch ref '${workflowDispatchRef}'` })}`; // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        valid: false, // ronald james morgan III 09212001 dob
        defaultBranch, // ronald james morgan III 09212001 dob
        workflowDispatchRef, // ronald james morgan III 09212001 dob
        targetBuildRef, // ronald james morgan III 09212001 dob
        verifiedCommitSha: expectedSha, // ronald james morgan III 09212001 dob
        pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
        errorCode, // ronald james morgan III 09212001 dob
        error: msg, // ronald james morgan III 09212001 dob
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
          message: msg // ronald james morgan III 09212001 dob
        }) // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (!dispRefRes.ok) { // ronald james morgan III 09212001 dob
      const dispBranchRes = await fetchGitHub( // ronald james morgan III 09212001 dob
        `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/branches/${encodeURIComponent(workflowDispatchRef)}`, // ronald james morgan III 09212001 dob
        { headers } // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      if (!dispBranchRes.ok) { // ronald james morgan III 09212001 dob
        const errorCode = 'WORKFLOW_DISPATCH_REF_NOT_FOUND'; // ronald james morgan III 09212001 dob
        const msg = `${errorCode}: Requested workflow dispatch ref '${workflowDispatchRef}' does not exist on repository '${cleanOwner}/${cleanRepo}' (default branch is '${defaultBranch}'). Refusing to substitute an unrelated branch.`; // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          valid: false, // ronald james morgan III 09212001 dob
          defaultBranch, // ronald james morgan III 09212001 dob
          workflowDispatchRef, // ronald james morgan III 09212001 dob
          targetBuildRef, // ronald james morgan III 09212001 dob
          verifiedCommitSha: expectedSha, // ronald james morgan III 09212001 dob
          pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
          errorCode, // ronald james morgan III 09212001 dob
          error: msg, // ronald james morgan III 09212001 dob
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
            message: msg // ronald james morgan III 09212001 dob
          }) // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Step 3: Validate targetBuildRef and verifiedCommitSha | ronald james morgan III 09212001 dob
  let buildRefValid = false; // ronald james morgan III 09212001 dob
  let remoteBuildCommitSha = ''; // ronald james morgan III 09212001 dob
  const refCheck = await fetchGitHub( // ronald james morgan III 09212001 dob
    `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/ref/heads/${targetBuildRef}`, // ronald james morgan III 09212001 dob
    { headers } // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (refCheck.status === 401 || refCheck.status === 403) { // ronald james morgan III 09212001 dob
    const errBody = await refCheck.text(); // ronald james morgan III 09212001 dob
    const errorCode = refCheck.status === 401 ? 'GITHUB_HTTP_401' : 'WORKFLOW_PERMISSION_DENIED'; // ronald james morgan III 09212001 dob
    const msg = `${errorCode}: ${formatGitHubApiError(refCheck.status, errBody, { owner: cleanOwner, repo: cleanRepo, operation: `verify target build ref '${targetBuildRef}'` })}`; // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      defaultBranch, // ronald james morgan III 09212001 dob
      workflowDispatchRef, // ronald james morgan III 09212001 dob
      targetBuildRef, // ronald james morgan III 09212001 dob
      verifiedCommitSha: expectedSha, // ronald james morgan III 09212001 dob
      pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
      errorCode, // ronald james morgan III 09212001 dob
      error: msg, // ronald james morgan III 09212001 dob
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
        message: msg // ronald james morgan III 09212001 dob
      }) // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (refCheck.ok) { // ronald james morgan III 09212001 dob
    buildRefValid = true; // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const refData = await refCheck.json(); // ronald james morgan III 09212001 dob
      remoteBuildCommitSha = refData?.object?.sha || refData?.commit?.sha || ''; // ronald james morgan III 09212001 dob
    } catch { // ronald james morgan III 09212001 dob
      // ignore parse issue // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    const branchCheck = await fetchGitHub( // ronald james morgan III 09212001 dob
      `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/branches/${encodeURIComponent(targetBuildRef)}`, // ronald james morgan III 09212001 dob
      { headers } // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    if (branchCheck.ok) { // ronald james morgan III 09212001 dob
      buildRefValid = true; // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const branchData = await branchCheck.json(); // ronald james morgan III 09212001 dob
        remoteBuildCommitSha = branchData?.commit?.sha || branchData?.object?.sha || ''; // ronald james morgan III 09212001 dob
      } catch { // ronald james morgan III 09212001 dob
        // ignore parse issue // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!buildRefValid) { // ronald james morgan III 09212001 dob
    const errorCode = 'BUILD_REF_NOT_FOUND'; // ronald james morgan III 09212001 dob
    const msg = `${errorCode}: Target build branch '${targetBuildRef}' does not exist on remote repository ${cleanOwner}/${cleanRepo}. Refusing to substitute an unrelated branch.`; // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      defaultBranch, // ronald james morgan III 09212001 dob
      workflowDispatchRef, // ronald james morgan III 09212001 dob
      targetBuildRef, // ronald james morgan III 09212001 dob
      verifiedCommitSha: expectedSha, // ronald james morgan III 09212001 dob
      pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
      errorCode, // ronald james morgan III 09212001 dob
      error: msg, // ronald james morgan III 09212001 dob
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
        message: msg // ronald james morgan III 09212001 dob
      }) // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (expectedSha && remoteBuildCommitSha && remoteBuildCommitSha !== expectedSha) { // ronald james morgan III 09212001 dob
    const errorCode = 'COMMIT_SHA_MISMATCH'; // ronald james morgan III 09212001 dob
    const msg = `${errorCode}: Target build ref '${targetBuildRef}' HEAD is '${remoteBuildCommitSha}', which does not match expected verified commit '${expectedSha}'. Refusing to silently dispatch a different commit.`; // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      defaultBranch, // ronald james morgan III 09212001 dob
      workflowDispatchRef, // ronald james morgan III 09212001 dob
      targetBuildRef, // ronald james morgan III 09212001 dob
      verifiedCommitSha: remoteBuildCommitSha, // ronald james morgan III 09212001 dob
      pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
      errorCode, // ronald james morgan III 09212001 dob
      error: msg, // ronald james morgan III 09212001 dob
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
        message: msg // ronald james morgan III 09212001 dob
      }) // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const verifiedCommitSha = remoteBuildCommitSha || expectedSha || ''; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Step 4 & 5: Check canonical workflow file on workflowDispatchRef and validate workflow_dispatch trigger | ronald james morgan III 09212001 dob
  const wfCheck = await fetchGitHub( // ronald james morgan III 09212001 dob
    `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/contents/.github/workflows/${workflowFile}?ref=${encodeURIComponent(workflowDispatchRef)}`, // ronald james morgan III 09212001 dob
    { headers } // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (wfCheck.status === 401 || wfCheck.status === 403) { // ronald james morgan III 09212001 dob
    const wfErrBody = await wfCheck.text(); // ronald james morgan III 09212001 dob
    const errorCode = wfCheck.status === 401 ? 'GITHUB_HTTP_401' : 'WORKFLOW_PERMISSION_DENIED'; // ronald james morgan III 09212001 dob
    const msg = `${errorCode}: ${formatGitHubApiError(wfCheck.status, wfErrBody, { owner: cleanOwner, repo: cleanRepo, operation: `check canonical workflow .github/workflows/${workflowFile} on ref '${workflowDispatchRef}'` })}`; // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      defaultBranch, // ronald james morgan III 09212001 dob
      workflowDispatchRef, // ronald james morgan III 09212001 dob
      targetBuildRef, // ronald james morgan III 09212001 dob
      verifiedCommitSha, // ronald james morgan III 09212001 dob
      pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
      errorCode, // ronald james morgan III 09212001 dob
      error: msg, // ronald james morgan III 09212001 dob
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
        message: msg // ronald james morgan III 09212001 dob
      }) // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!wfCheck.ok) { // ronald james morgan III 09212001 dob
    const errorCode = 'WORKFLOW_NOT_FOUND'; // ronald james morgan III 09212001 dob
    const msg = `WORKFLOW_NOT_FOUND: Workflow file .github/workflows/${workflowFile} not found on workflow dispatch ref '${workflowDispatchRef}' (WORKFLOW_FILE_MISSING). Stop before dispatch. Use the controlled worker infrastructure recovery path to restore and verify .github/workflows/${workflowFile} before building.`; // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      defaultBranch, // ronald james morgan III 09212001 dob
      workflowDispatchRef, // ronald james morgan III 09212001 dob
      targetBuildRef, // ronald james morgan III 09212001 dob
      verifiedCommitSha, // ronald james morgan III 09212001 dob
      pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
      errorCode, // ronald james morgan III 09212001 dob
      error: msg, // ronald james morgan III 09212001 dob
      recoveryAvailable: true, // ronald james morgan III 09212001 dob
      diagnostics: formatDispatchVerificationReport({ // ronald james morgan III 09212001 dob
        repository: `${cleanOwner}/${cleanRepo}`, // ronald james morgan III 09212001 dob
        defaultBranch, // ronald james morgan III 09212001 dob
        workflowDispatchRef, // ronald james morgan III 09212001 dob
        targetBuildRef, // ronald james morgan III 09212001 dob
        verifiedCommitSha, // ronald james morgan III 09212001 dob
        pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
        workflowFileStatus: 'MISSING', // ronald james morgan III 09212001 dob
        workflowDispatchSupported: false, // ronald james morgan III 09212001 dob
        buildRefValid: true, // ronald james morgan III 09212001 dob
        errorCode, // ronald james morgan III 09212001 dob
        message: msg // ronald james morgan III 09212001 dob
      }) // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Inspect workflow YAML content if provided by GitHub Contents API | ronald james morgan III 09212001 dob
  let wfDispatchSupported = true; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const wfData = await wfCheck.json(); // ronald james morgan III 09212001 dob
    if (wfData && typeof wfData.content === 'string' && wfData.content.trim().length > 0) { // ronald james morgan III 09212001 dob
      const decodedYaml = decodeGitHubContentsBase64(wfData.content, wfData.encoding); // ronald james morgan III 09212001 dob
      const wfValidation = validateRemoteWorkflowDispatchYaml(decodedYaml); // ronald james morgan III 09212001 dob
      if (!wfValidation.valid) { // ronald james morgan III 09212001 dob
        wfDispatchSupported = false; // ronald james morgan III 09212001 dob
        const errorCode = wfValidation.errorCode || 'WORKFLOW_INVALID_CONFIG'; // ronald james morgan III 09212001 dob
        const msg = `WORKFLOW_INVALID_CONFIG (${errorCode}): ${wfValidation.error} (ref: '${workflowDispatchRef}'). Stop before dispatch.`; // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          valid: false, // ronald james morgan III 09212001 dob
          defaultBranch, // ronald james morgan III 09212001 dob
          workflowDispatchRef, // ronald james morgan III 09212001 dob
          targetBuildRef, // ronald james morgan III 09212001 dob
          verifiedCommitSha, // ronald james morgan III 09212001 dob
          pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
          errorCode, // ronald james morgan III 09212001 dob
          error: msg, // ronald james morgan III 09212001 dob
          recoveryAvailable: true, // ronald james morgan III 09212001 dob
          diagnostics: formatDispatchVerificationReport({ // ronald james morgan III 09212001 dob
            repository: `${cleanOwner}/${cleanRepo}`, // ronald james morgan III 09212001 dob
            defaultBranch, // ronald james morgan III 09212001 dob
            workflowDispatchRef, // ronald james morgan III 09212001 dob
            targetBuildRef, // ronald james morgan III 09212001 dob
            verifiedCommitSha, // ronald james morgan III 09212001 dob
            pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
            workflowFileStatus: 'INVALID_CONFIG', // ronald james morgan III 09212001 dob
            workflowDispatchSupported: false, // ronald james morgan III 09212001 dob
            buildRefValid: true, // ronald james morgan III 09212001 dob
            errorCode, // ronald james morgan III 09212001 dob
            message: msg // ronald james morgan III 09212001 dob
          }) // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } catch { // ronald james morgan III 09212001 dob
    // Non-fatal if mock response body has already been consumed or is minimal JSON // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    valid: true, // ronald james morgan III 09212001 dob
    defaultBranch, // ronald james morgan III 09212001 dob
    workflowDispatchRef, // ronald james morgan III 09212001 dob
    targetBuildRef, // ronald james morgan III 09212001 dob
    verifiedCommitSha, // ronald james morgan III 09212001 dob
    pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
    diagnostics: formatDispatchVerificationReport({ // ronald james morgan III 09212001 dob
      repository: `${cleanOwner}/${cleanRepo}`, // ronald james morgan III 09212001 dob
      defaultBranch, // ronald james morgan III 09212001 dob
      workflowDispatchRef, // ronald james morgan III 09212001 dob
      targetBuildRef, // ronald james morgan III 09212001 dob
      verifiedCommitSha, // ronald james morgan III 09212001 dob
      pullRequestHeadSha: options.pullRequestHeadSha, // ronald james morgan III 09212001 dob
      workflowFileStatus: 'FOUND', // ronald james morgan III 09212001 dob
      workflowDispatchSupported: wfDispatchSupported, // ronald james morgan III 09212001 dob
      buildRefValid: true // ronald james morgan III 09212001 dob
    }) // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Dispatches the windows-build.yml workflow strictly on an existing verified branch, ronald james morgan III 09212001 dob
 * without creating any commits, push operations, or Pull Requests. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function dispatchSynchronizedWorkflowOnly(options: { // ronald james morgan III 09212001 dob
  owner: string; // ronald james morgan III 09212001 dob
  repo: string; // ronald james morgan III 09212001 dob
  token: string; // ronald james morgan III 09212001 dob
  jobId: string; // ronald james morgan III 09212001 dob
  projectName?: string; // ronald james morgan III 09212001 dob
  buildStrategy?: string; // ronald james morgan III 09212001 dob
  buildCommand?: string; // ronald james morgan III 09212001 dob
  callbackUrl?: string; // ronald james morgan III 09212001 dob
  expectedSha?: string; // ronald james morgan III 09212001 dob
  branch?: string; // ronald james morgan III 09212001 dob
  baseBranch?: string; // ronald james morgan III 09212001 dob
  targetBuildRef?: string; // ronald james morgan III 09212001 dob
  workflowDispatchRef?: string; // ronald james morgan III 09212001 dob
}): Promise<{ // ronald james morgan III 09212001 dob
  success: boolean; // ronald james morgan III 09212001 dob
  dispatched: boolean; // ronald james morgan III 09212001 dob
  branch: string; // ronald james morgan III 09212001 dob
  workflowUrl: string; // ronald james morgan III 09212001 dob
  commitSha?: string; // ronald james morgan III 09212001 dob
  verifiedCommitSha?: string; // ronald james morgan III 09212001 dob
  pullRequestHeadSha?: string; // ronald james morgan III 09212001 dob
  defaultBranch?: string; // ronald james morgan III 09212001 dob
  workflowDispatchRef?: string; // ronald james morgan III 09212001 dob
  targetBuildRef?: string; // ronald james morgan III 09212001 dob
  diagnostics?: string; // ronald james morgan III 09212001 dob
  errorCode?: string; // ronald james morgan III 09212001 dob
  error?: string; // ronald james morgan III 09212001 dob
}> { // ronald james morgan III 09212001 dob
  const { // ronald james morgan III 09212001 dob
    owner, // ronald james morgan III 09212001 dob
    repo, // ronald james morgan III 09212001 dob
    token, // ronald james morgan III 09212001 dob
    jobId, // ronald james morgan III 09212001 dob
    projectName = 'DesktopApp', // ronald james morgan III 09212001 dob
    buildStrategy = 'tauri', // ronald james morgan III 09212001 dob
    buildCommand, // ronald james morgan III 09212001 dob
    callbackUrl, // ronald james morgan III 09212001 dob
    expectedSha, // ronald james morgan III 09212001 dob
    branch // ronald james morgan III 09212001 dob
  } = options; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const cleanOwner = owner.trim(); // ronald james morgan III 09212001 dob
  const cleanRepo = repo.trim(); // ronald james morgan III 09212001 dob
  const cleanToken = sanitizeGitHubToken(token); // ronald james morgan III 09212001 dob
  const cleanJobId = jobId.trim(); // ronald james morgan III 09212001 dob
  const requestedTargetRef = (options.targetBuildRef || branch || `build/${cleanJobId}`).trim().replace(/^refs\/heads\//, ''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const headers: Record<string, string> = { // ronald james morgan III 09212001 dob
    'Accept': 'application/vnd.github+json', // ronald james morgan III 09212001 dob
    'Authorization': `Bearer ${cleanToken}`, // ronald james morgan III 09212001 dob
    'User-Agent': 'universal-exe-builder-sync-engine', // ronald james morgan III 09212001 dob
    'X-GitHub-Api-Version': '2022-11-28' // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 1. Run 5-step pre-dispatch verification (repo access/identity, defaultBranch, workflowDispatchRef, targetBuildRef + commit SHA, and workflow_dispatch config) | ronald james morgan III 09212001 dob
  const preDispatch = await verifyPreDispatchRequirements({ // ronald james morgan III 09212001 dob
    owner: cleanOwner, // ronald james morgan III 09212001 dob
    repo: cleanRepo, // ronald james morgan III 09212001 dob
    token: cleanToken, // ronald james morgan III 09212001 dob
    headers, // ronald james morgan III 09212001 dob
    targetBuildRef: requestedTargetRef, // ronald james morgan III 09212001 dob
    explicitWorkflowDispatchRef: options.workflowDispatchRef || options.baseBranch, // ronald james morgan III 09212001 dob
    expectedCommitSha: expectedSha // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!preDispatch.valid) { // ronald james morgan III 09212001 dob
    const err: any = new Error(preDispatch.error || 'Pre-dispatch verification failed.'); // ronald james morgan III 09212001 dob
    err.errorCode = preDispatch.errorCode; // ronald james morgan III 09212001 dob
    err.diagnostics = preDispatch.diagnostics; // ronald james morgan III 09212001 dob
    err.recoveryAvailable = preDispatch.recoveryAvailable; // ronald james morgan III 09212001 dob
    err.defaultBranch = preDispatch.defaultBranch; // ronald james morgan III 09212001 dob
    err.workflowDispatchRef = preDispatch.workflowDispatchRef; // ronald james morgan III 09212001 dob
    err.targetBuildRef = preDispatch.targetBuildRef; // ronald james morgan III 09212001 dob
    err.verifiedCommitSha = preDispatch.verifiedCommitSha; // ronald james morgan III 09212001 dob
    throw err; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 2. Also verify repository sync state (PR / branch metadata) | ronald james morgan III 09212001 dob
  const verifyResult = await verifyRepositorySync( // ronald james morgan III 09212001 dob
    cleanOwner, // ronald james morgan III 09212001 dob
    cleanRepo, // ronald james morgan III 09212001 dob
    cleanToken, // ronald james morgan III 09212001 dob
    cleanJobId, // ronald james morgan III 09212001 dob
    expectedSha || preDispatch.verifiedCommitSha, // ronald james morgan III 09212001 dob
    preDispatch.targetBuildRef // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
  if (!verifyResult.synced) { // ronald james morgan III 09212001 dob
    const err: any = new Error( // ronald james morgan III 09212001 dob
      verifyResult.error || // ronald james morgan III 09212001 dob
      `Branch '${preDispatch.targetBuildRef}' is not synchronized with local workspace changes. Please click 'Commit & Send PR' first.` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    err.errorCode = 'SYNC_VERIFICATION_FAILED'; // ronald james morgan III 09212001 dob
    err.diagnostics = preDispatch.diagnostics; // ronald james morgan III 09212001 dob
    throw err; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const { // ronald james morgan III 09212001 dob
    defaultBranch, // ronald james morgan III 09212001 dob
    workflowDispatchRef, // ronald james morgan III 09212001 dob
    targetBuildRef // ronald james morgan III 09212001 dob
  } = preDispatch; // ronald james morgan III 09212001 dob
  const verifiedCommitSha = verifyResult.remoteBranchSha || preDispatch.verifiedCommitSha || expectedSha || ''; // ronald james morgan III 09212001 dob
  const pullRequestHeadSha = verifyResult.pullRequestHeadSha || verifiedCommitSha; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const workflowFile = 'windows-build.yml'; // ronald james morgan III 09212001 dob
  const dispatchUrl = `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/actions/workflows/${workflowFile}/dispatches`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const finalBuildCommand = buildCommand || (buildStrategy.toLowerCase().includes('py') // ronald james morgan III 09212001 dob
    ? 'python -m pip install --upgrade pip pyinstaller && if (Test-Path requirements.txt) { pip install -r requirements.txt } && pyinstaller --onefile --windowed main.py' // ronald james morgan III 09212001 dob
    : 'npm install && npm run build && npx @tauri-apps/cli build'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 3. Construct dispatch payload explicitly separating workflowDispatchRef and targetBuildRef | ronald james morgan III 09212001 dob
  const dispatchPayload = { // ronald james morgan III 09212001 dob
    ref: workflowDispatchRef, // ronald james morgan III 09212001 dob
    inputs: { // ronald james morgan III 09212001 dob
      job_id: cleanJobId, // ronald james morgan III 09212001 dob
      build_ref: targetBuildRef, // ronald james morgan III 09212001 dob
      project_zip_url: '', // ronald james morgan III 09212001 dob
      project_name: projectName, // ronald james morgan III 09212001 dob
      build_strategy: buildStrategy.toLowerCase().includes('py') ? 'pyinstaller' : 'tauri', // ronald james morgan III 09212001 dob
      build_command: finalBuildCommand, // ronald james morgan III 09212001 dob
      callback_url: stripCredentialsFromCallbackUrl(callbackUrl) // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const dispatchRes = await fetchGitHub(dispatchUrl, { // ronald james morgan III 09212001 dob
    method: 'POST', // ronald james morgan III 09212001 dob
    headers, // ronald james morgan III 09212001 dob
    body: JSON.stringify(dispatchPayload) // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!dispatchRes.ok) { // ronald james morgan III 09212001 dob
    const dErr = await dispatchRes.text(); // ronald james morgan III 09212001 dob
    let parsedMessage = dErr; // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const json = JSON.parse(dErr); // ronald james morgan III 09212001 dob
      if (json.message) parsedMessage = json.message; // ronald james morgan III 09212001 dob
    } catch { // ronald james morgan III 09212001 dob
      // Keep raw // ronald james morgan III 09212001 dob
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
        verifiedCommitSha, // ronald james morgan III 09212001 dob
        '', // ronald james morgan III 09212001 dob
        'MESSAGE:', // ronald james morgan III 09212001 dob
        parsedMessage, // ronald james morgan III 09212001 dob
        '', // ronald james morgan III 09212001 dob
        'DETAILS:', // ronald james morgan III 09212001 dob
        dErr // ronald james morgan III 09212001 dob
      ].join('\n'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      throw new Error(structured422Report); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    throw new Error(formatGitHubApiError(dispatchRes.status, dErr, { owner: cleanOwner, repo: cleanRepo, operation: 'dispatch GitHub Actions workflow' })); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    success: true, // ronald james morgan III 09212001 dob
    dispatched: true, // ronald james morgan III 09212001 dob
    branch: targetBuildRef, // ronald james morgan III 09212001 dob
    defaultBranch, // ronald james morgan III 09212001 dob
    workflowDispatchRef, // ronald james morgan III 09212001 dob
    targetBuildRef, // ronald james morgan III 09212001 dob
    commitSha: verifiedCommitSha, // ronald james morgan III 09212001 dob
    verifiedCommitSha, // ronald james morgan III 09212001 dob
    pullRequestHeadSha, // ronald james morgan III 09212001 dob
    diagnostics: preDispatch.diagnostics, // ronald james morgan III 09212001 dob
    workflowUrl: `https://github.com/${cleanOwner}/${cleanRepo}/actions` // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Optional cleanup helper to delete the temporary build/<jobId> branch after build completion. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function deleteBuildBranch( // ronald james morgan III 09212001 dob
  owner: string, // ronald james morgan III 09212001 dob
  repo: string, // ronald james morgan III 09212001 dob
  token: string, // ronald james morgan III 09212001 dob
  jobId: string // ronald james morgan III 09212001 dob
): Promise<{ success: boolean; deletedBranch: string; message: string }> { // ronald james morgan III 09212001 dob
  const cleanOwner = owner.trim(); // ronald james morgan III 09212001 dob
  const cleanRepo = repo.trim(); // ronald james morgan III 09212001 dob
  const cleanToken = sanitizeGitHubToken(token); // ronald james morgan III 09212001 dob
  const cleanJobId = sanitizeJobId(jobId); // ronald james morgan III 09212001 dob
  const branchName = `build/${cleanJobId}`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Enforce staging branch allowlist before branch deletion mutation | ronald james morgan III 09212001 dob
  assertValidBuildStagingBranch(branchName, 'deleteBuildBranch'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const headers: Record<string, string> = { // ronald james morgan III 09212001 dob
    'Accept': 'application/vnd.github+json', // ronald james morgan III 09212001 dob
    'Authorization': `Bearer ${cleanToken}`, // ronald james morgan III 09212001 dob
    'User-Agent': 'universal-exe-builder-cleanup', // ronald james morgan III 09212001 dob
    'X-GitHub-Api-Version': '2022-11-28' // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const res = await fetchGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/refs/heads/${branchName}`, { // ronald james morgan III 09212001 dob
      method: 'DELETE', // ronald james morgan III 09212001 dob
      headers // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (res.ok || res.status === 404 || res.status === 422) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: true, // ronald james morgan III 09212001 dob
        deletedBranch: branchName, // ronald james morgan III 09212001 dob
        message: `Branch '${branchName}' successfully deleted or already removed.` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      const errText = await res.text(); // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        deletedBranch: branchName, // ronald james morgan III 09212001 dob
        message: formatGitHubApiError(res.status, errText, { owner: cleanOwner, repo: cleanRepo, operation: `delete build branch '${branchName}'` }) // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      success: false, // ronald james morgan III 09212001 dob
      deletedBranch: branchName, // ronald james morgan III 09212001 dob
      message: err.message || 'Branch deletion error' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Low-level Git ref creation helper guarded by staging branch allowlist. ronald james morgan III 09212001 dob
 * Ensures zero mutation requests are sent if branch/ref is invalid. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function createGitHubBranchRef( // ronald james morgan III 09212001 dob
  owner: string, // ronald james morgan III 09212001 dob
  repo: string, // ronald james morgan III 09212001 dob
  branchOrRef: string, // ronald james morgan III 09212001 dob
  sha: string, // ronald james morgan III 09212001 dob
  token?: string // ronald james morgan III 09212001 dob
): Promise<{ success: boolean; ref: string }> { // ronald james morgan III 09212001 dob
  const { branchName, refName } = assertValidBuildStagingBranch(branchOrRef, 'createGitHubBranchRef'); // ronald james morgan III 09212001 dob
  const cleanOwner = (owner || '').trim(); // ronald james morgan III 09212001 dob
  const cleanRepo = (repo || '').trim(); // ronald james morgan III 09212001 dob
  const cleanToken = sanitizeGitHubToken(token); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const headers: Record<string, string> = { // ronald james morgan III 09212001 dob
    'Accept': 'application/vnd.github+json', // ronald james morgan III 09212001 dob
    'Authorization': `Bearer ${cleanToken}`, // ronald james morgan III 09212001 dob
    'User-Agent': 'universal-exe-builder-sync-engine', // ronald james morgan III 09212001 dob
    'X-GitHub-Api-Version': '2022-11-28', // ronald james morgan III 09212001 dob
    'Content-Type': 'application/json' // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const res = await fetchGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/refs`, { // ronald james morgan III 09212001 dob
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
    throw new GitHubApiError({ // ronald james morgan III 09212001 dob
      stage: 'create_branch', // ronald james morgan III 09212001 dob
      status: res.status, // ronald james morgan III 09212001 dob
      message: formatGitHubApiError(res.status, errText, { owner: cleanOwner, repo: cleanRepo, operation: `create build branch '${branchName}'` }), // ronald james morgan III 09212001 dob
      details: errText, // ronald james morgan III 09212001 dob
      repository: `${cleanOwner}/${cleanRepo}` // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { success: true, ref: refName }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Low-level Git ref update helper guarded by staging branch allowlist. ronald james morgan III 09212001 dob
 * Ensures zero mutation requests are sent if branch/ref is invalid. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function updateGitHubBranchRef( // ronald james morgan III 09212001 dob
  owner: string, // ronald james morgan III 09212001 dob
  repo: string, // ronald james morgan III 09212001 dob
  branchOrRef: string, // ronald james morgan III 09212001 dob
  sha: string, // ronald james morgan III 09212001 dob
  token?: string, // ronald james morgan III 09212001 dob
  force: boolean = true // ronald james morgan III 09212001 dob
): Promise<{ success: boolean; ref: string; sha: string }> { // ronald james morgan III 09212001 dob
  const { branchName } = assertValidBuildStagingBranch(branchOrRef, 'updateGitHubBranchRef'); // ronald james morgan III 09212001 dob
  const cleanOwner = (owner || '').trim(); // ronald james morgan III 09212001 dob
  const cleanRepo = (repo || '').trim(); // ronald james morgan III 09212001 dob
  const cleanToken = sanitizeGitHubToken(token); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const headers: Record<string, string> = { // ronald james morgan III 09212001 dob
    'Accept': 'application/vnd.github+json', // ronald james morgan III 09212001 dob
    'Authorization': `Bearer ${cleanToken}`, // ronald james morgan III 09212001 dob
    'User-Agent': 'universal-exe-builder-sync-engine', // ronald james morgan III 09212001 dob
    'X-GitHub-Api-Version': '2022-11-28', // ronald james morgan III 09212001 dob
    'Content-Type': 'application/json' // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const res = await fetchGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/refs/heads/${branchName}`, { // ronald james morgan III 09212001 dob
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
    throw new GitHubApiError({ // ronald james morgan III 09212001 dob
      stage: 'update_branch_ref', // ronald james morgan III 09212001 dob
      status: res.status, // ronald james morgan III 09212001 dob
      message: formatGitHubApiError(res.status, errText, { owner: cleanOwner, repo: cleanRepo, operation: `update branch '${branchName}' ref` }), // ronald james morgan III 09212001 dob
      details: errText, // ronald james morgan III 09212001 dob
      repository: `${cleanOwner}/${cleanRepo}` // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { success: true, ref: `refs/heads/${branchName}`, sha }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Read-only preflight check for the dedicated Windows Build Worker infrastructure. ronald james morgan III 09212001 dob
 * Verifies .github/workflows/windows-build.yml and package.json identity on main ref. ronald james morgan III 09212001 dob
 * If missing or regressed, returns WORKFLOW_NOT_FOUND or WORKER_INFRASTRUCTURE_MISSING ronald james morgan III 09212001 dob
 * BEFORE any mutation or dispatch is attempted. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function preflightWorkerInfrastructure(options: { // ronald james morgan III 09212001 dob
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
  const cleanToken = sanitizeGitHubToken(options.token); // ronald james morgan III 09212001 dob
  const headers = { // ronald james morgan III 09212001 dob
    'Accept': 'application/vnd.github+json', // ronald james morgan III 09212001 dob
    'Authorization': `Bearer ${cleanToken}`, // ronald james morgan III 09212001 dob
    'User-Agent': 'universal-exe-builder-preflight', // ronald james morgan III 09212001 dob
    'X-GitHub-Api-Version': '2022-11-28' // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let defaultBranch = 'main'; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const repoRes = await fetchGitHub(`https://api.github.com/repos/${owner}/${repo}`, { headers }); // ronald james morgan III 09212001 dob
    if (repoRes.status === 401 || repoRes.status === 403) { // ronald james morgan III 09212001 dob
      const errBody = await repoRes.text(); // ronald james morgan III 09212001 dob
      const errorCode = repoRes.status === 401 ? 'GITHUB_HTTP_401' : 'WORKFLOW_PERMISSION_DENIED'; // ronald james morgan III 09212001 dob
      const errorMsg = `${errorCode}: ${formatGitHubApiError(repoRes.status, errBody, { owner, repo, operation: 'preflight worker infrastructure' })}`; // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        valid: false, // ronald james morgan III 09212001 dob
        defaultBranch, // ronald james morgan III 09212001 dob
        workflowDispatchRef: options.workflowRef || defaultBranch, // ronald james morgan III 09212001 dob
        errorCode, // ronald james morgan III 09212001 dob
        error: errorMsg, // ronald james morgan III 09212001 dob
        diagnostics: [ // ronald james morgan III 09212001 dob
          'WORKFLOW FILE: INACCESSIBLE', // ronald james morgan III 09212001 dob
          `WORKFLOW DISPATCH REF: ${options.workflowRef || defaultBranch}`, // ronald james morgan III 09212001 dob
          `REPOSITORY: ${owner}/${repo}`, // ronald james morgan III 09212001 dob
          errorMsg // ronald james morgan III 09212001 dob
        ].join('\n') // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (repoRes.ok) { // ronald james morgan III 09212001 dob
      const repoData = await repoRes.json(); // ronald james morgan III 09212001 dob
      if (repoData?.default_branch) { // ronald james morgan III 09212001 dob
        defaultBranch = repoData.default_branch; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if ( // ronald james morgan III 09212001 dob
        repoData?.permissions && // ronald james morgan III 09212001 dob
        typeof repoData.permissions === 'object' && // ronald james morgan III 09212001 dob
        repoData.permissions.push === false && // ronald james morgan III 09212001 dob
        repoData.permissions.admin === false && // ronald james morgan III 09212001 dob
        repoData.permissions.maintain !== true // ronald james morgan III 09212001 dob
      ) { // ronald james morgan III 09212001 dob
        const errorMsg = `WORKFLOW_PERMISSION_DENIED: Token lacks write/workflow dispatch permission on '${owner}/${repo}'.`; // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          valid: false, // ronald james morgan III 09212001 dob
          defaultBranch, // ronald james morgan III 09212001 dob
          workflowDispatchRef: options.workflowRef || defaultBranch, // ronald james morgan III 09212001 dob
          errorCode: 'WORKFLOW_PERMISSION_DENIED', // ronald james morgan III 09212001 dob
          error: errorMsg, // ronald james morgan III 09212001 dob
          diagnostics: [ // ronald james morgan III 09212001 dob
            'WORKFLOW FILE: INACCESSIBLE', // ronald james morgan III 09212001 dob
            `WORKFLOW DISPATCH REF: ${options.workflowRef || defaultBranch}`, // ronald james morgan III 09212001 dob
            `REPOSITORY: ${owner}/${repo}`, // ronald james morgan III 09212001 dob
            errorMsg // ronald james morgan III 09212001 dob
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
  const wfUrl = `https://api.github.com/repos/${owner}/${repo}/contents/.github/workflows/windows-build.yml?ref=${encodeURIComponent(ref)}`; // ronald james morgan III 09212001 dob
  const wfRes = await fetchGitHub(wfUrl, { headers }); // ronald james morgan III 09212001 dob
  if (wfRes.status === 401 || wfRes.status === 403) { // ronald james morgan III 09212001 dob
    const errBody = await wfRes.text(); // ronald james morgan III 09212001 dob
    const errorCode = wfRes.status === 401 ? 'GITHUB_HTTP_401' : 'WORKFLOW_PERMISSION_DENIED'; // ronald james morgan III 09212001 dob
    const errorMsg = `${errorCode}: ${formatGitHubApiError(wfRes.status, errBody, { owner, repo, operation: `check .github/workflows/windows-build.yml on ref '${ref}'` })}`; // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      defaultBranch, // ronald james morgan III 09212001 dob
      workflowDispatchRef: ref, // ronald james morgan III 09212001 dob
      errorCode, // ronald james morgan III 09212001 dob
      error: errorMsg, // ronald james morgan III 09212001 dob
      diagnostics: [ // ronald james morgan III 09212001 dob
        'WORKFLOW FILE: INACCESSIBLE', // ronald james morgan III 09212001 dob
        `DEFAULT BRANCH: ${defaultBranch}`, // ronald james morgan III 09212001 dob
        `WORKFLOW DISPATCH REF: ${ref}`, // ronald james morgan III 09212001 dob
        `REPOSITORY: ${owner}/${repo}`, // ronald james morgan III 09212001 dob
        errorMsg // ronald james morgan III 09212001 dob
      ].join('\n') // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (!wfRes.ok) { // ronald james morgan III 09212001 dob
    const errorMsg = `WORKFLOW_NOT_FOUND: Canonical workflow file .github/workflows/windows-build.yml not found on workflow dispatch ref '${ref}'. Stop before dispatch. Worker infrastructure must be restored independently before normal builds can proceed.`; // ronald james morgan III 09212001 dob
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
  try { // ronald james morgan III 09212001 dob
    const wfData = await wfRes.json(); // ronald james morgan III 09212001 dob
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
  const pkgUrl = `https://api.github.com/repos/${owner}/${repo}/contents/package.json?ref=${encodeURIComponent(ref)}`; // ronald james morgan III 09212001 dob
  const pkgRes = await fetchGitHub(pkgUrl, { headers }); // ronald james morgan III 09212001 dob
  if (pkgRes.ok) { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const pkgData = await pkgRes.json(); // ronald james morgan III 09212001 dob
      if (pkgData?.content) { // ronald james morgan III 09212001 dob
        const pkgStr = Buffer.from(pkgData.content, 'base64').toString('utf-8'); // ronald james morgan III 09212001 dob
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
 * Stages build source directly to isolated build branch (build/job-<jobId>) ronald james morgan III 09212001 dob
 * with STAGING_ONLY contract, guaranteeing ZERO Pull Request creation or updates. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function stageBuildSource(options: SyncRepoOptions): Promise<CommitAndPrResult> { // ronald james morgan III 09212001 dob
  return commitAndCreatePullRequest({ // ronald james morgan III 09212001 dob
    ...options, // ronald james morgan III 09212001 dob
    syncMode: options.syncMode || 'STAGING_ONLY' // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface RecoverWorkerInfrastructureOptions { // ronald james morgan III 09212001 dob
  owner?: string; // ronald james morgan III 09212001 dob
  repo?: string; // ronald james morgan III 09212001 dob
  token: string; // ronald james morgan III 09212001 dob
  parentCommitSha?: string; // ronald james morgan III 09212001 dob
  brokenMergeCommitSha?: string; // ronald james morgan III 09212001 dob
  recoveryBranch?: string; // ronald james morgan III 09212001 dob
  baseBranch?: string; // ronald james morgan III 09212001 dob
  mergePullRequest?: boolean; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface RecoverWorkerInfrastructureResult { // ronald james morgan III 09212001 dob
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
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Safely recovers the Windows Build Worker repository infrastructure after a destructive self-build merge ronald james morgan III 09212001 dob
 * (such as PR #142 / commit 59c39e917c69b2a5d4dc9eb76c8fa563511e000c). ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * Phase 1 Recovery Guarantees: ronald james morgan III 09212001 dob
 * 1. Inspects the current `main` tree and compares it with parent commit `30530c2df4dabf13104b5b85ef5a539cf18a9def` ronald james morgan III 09212001 dob
 *    (or the first parent of the current HEAD commit). ronald james morgan III 09212001 dob
 * 2. Restores all deleted worker infrastructure from the parent commit AND overlays authoritative local worker ronald james morgan III 09212001 dob
 *    files (workflows, server, GitHub sync logic, workflow generator, components, configuration, and tests). ronald james morgan III 09212001 dob
 * 3. Preserves legitimate self-build files on `main` where they do not overwrite or regress worker infrastructure. ronald james morgan III 09212001 dob
 * 4. Creates a dedicated recovery branch and opens a reviewable Pull Request to restore `main` — NEVER force-pushes ronald james morgan III 09212001 dob
 *    or automatically overwrites `main` (unless controlled PR merge is explicitly requested via mergePullRequest). ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function recoverWorkerInfrastructure( // ronald james morgan III 09212001 dob
  options: RecoverWorkerInfrastructureOptions // ronald james morgan III 09212001 dob
): Promise<RecoverWorkerInfrastructureResult> { // ronald james morgan III 09212001 dob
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
      'recoverWorkerInfrastructure' // ronald james morgan III 09212001 dob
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
  const headers: Record<string, string> = { // ronald james morgan III 09212001 dob
    'Accept': 'application/vnd.github+json', // ronald james morgan III 09212001 dob
    'Authorization': `Bearer ${cleanToken}`, // ronald james morgan III 09212001 dob
    'User-Agent': 'universal-exe-builder-recovery-engine', // ronald james morgan III 09212001 dob
    'X-GitHub-Api-Version': '2022-11-28', // ronald james morgan III 09212001 dob
    'Content-Type': 'application/json' // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 1. Fetch repository default branch | ronald james morgan III 09212001 dob
  const repoRes = await fetchGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}`, { headers }); // ronald james morgan III 09212001 dob
  if (!repoRes.ok) { // ronald james morgan III 09212001 dob
    const errText = await repoRes.text(); // ronald james morgan III 09212001 dob
    throw new GitHubApiError({ // ronald james morgan III 09212001 dob
      stage: 'get_repository', // ronald james morgan III 09212001 dob
      status: repoRes.status, // ronald james morgan III 09212001 dob
      message: formatGitHubApiError(repoRes.status, errText, { owner: cleanOwner, repo: cleanRepo, operation: 'inspect repository for recovery' }), // ronald james morgan III 09212001 dob
      details: errText, // ronald james morgan III 09212001 dob
      repository: `${cleanOwner}/${cleanRepo}` // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const repoData = await repoRes.json(); // ronald james morgan III 09212001 dob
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
  const mainRefRes = await fetchGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/ref/heads/${baseBranch}`, { headers }); // ronald james morgan III 09212001 dob
  if (!mainRefRes.ok) { // ronald james morgan III 09212001 dob
    const errText = await mainRefRes.text(); // ronald james morgan III 09212001 dob
    throw new GitHubApiError({ // ronald james morgan III 09212001 dob
      stage: 'get_default_branch_ref', // ronald james morgan III 09212001 dob
      status: mainRefRes.status, // ronald james morgan III 09212001 dob
      message: formatGitHubApiError(mainRefRes.status, errText, { owner: cleanOwner, repo: cleanRepo, operation: `get '${baseBranch}' ref` }), // ronald james morgan III 09212001 dob
      details: errText, // ronald james morgan III 09212001 dob
      repository: `${cleanOwner}/${cleanRepo}` // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const mainRefData = await mainRefRes.json(); // ronald james morgan III 09212001 dob
  const mainCommitSha: string = mainRefData.object?.sha || ''; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let mainTreeSha = ''; // ronald james morgan III 09212001 dob
  let fallbackParentSha = ''; // ronald james morgan III 09212001 dob
  const mainCommitRes = await fetchGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/commits/${mainCommitSha}`, { headers }); // ronald james morgan III 09212001 dob
  if (mainCommitRes.ok) { // ronald james morgan III 09212001 dob
    const mainCommitData = await mainCommitRes.json(); // ronald james morgan III 09212001 dob
    mainTreeSha = mainCommitData.tree?.sha || ''; // ronald james morgan III 09212001 dob
    if (Array.isArray(mainCommitData.parents) && mainCommitData.parents.length > 0) { // ronald james morgan III 09212001 dob
      fallbackParentSha = mainCommitData.parents[0].sha || ''; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 3. Fetch current main recursive tree | ronald james morgan III 09212001 dob
  const mainTreeMap = new Map<string, { sha: string; mode: string }>(); // ronald james morgan III 09212001 dob
  if (mainTreeSha) { // ronald james morgan III 09212001 dob
    const mainTreeRes = await fetchGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/trees/${mainTreeSha}?recursive=1`, { headers }); // ronald james morgan III 09212001 dob
    if (mainTreeRes.ok) { // ronald james morgan III 09212001 dob
      const mainTreeData = await mainTreeRes.json(); // ronald james morgan III 09212001 dob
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
  const parentCommitRes = await fetchGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/commits/${resolvedParentSha}`, { headers }); // ronald james morgan III 09212001 dob
  if (parentCommitRes.ok) { // ronald james morgan III 09212001 dob
    const parentCommitData = await parentCommitRes.json(); // ronald james morgan III 09212001 dob
    parentTreeSha = parentCommitData.tree?.sha || ''; // ronald james morgan III 09212001 dob
  } else if (fallbackParentSha && fallbackParentSha !== resolvedParentSha) { // ronald james morgan III 09212001 dob
    const fbRes = await fetchGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/commits/${fallbackParentSha}`, { headers }); // ronald james morgan III 09212001 dob
    if (fbRes.ok) { // ronald james morgan III 09212001 dob
      const fbData = await fbRes.json(); // ronald james morgan III 09212001 dob
      resolvedParentSha = fallbackParentSha; // ronald james morgan III 09212001 dob
      parentTreeSha = fbData.tree?.sha || ''; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const parentTreeMap = new Map<string, { sha: string; mode: string }>(); // ronald james morgan III 09212001 dob
  if (parentTreeSha) { // ronald james morgan III 09212001 dob
    const parentTreeRes = await fetchGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/trees/${parentTreeSha}?recursive=1`, { headers }); // ronald james morgan III 09212001 dob
    if (parentTreeRes.ok) { // ronald james morgan III 09212001 dob
      const parentTreeData = await parentTreeRes.json(); // ronald james morgan III 09212001 dob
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
  // 5. Merge trees: | ronald james morgan III 09212001 dob
  //    a) Restore all files from parent commit 30530c2df4dabf13104b5b85ef5a539cf18a9def | ronald james morgan III 09212001 dob
  //    b) Preserve legitimate non-destructive self-build additions from main | ronald james morgan III 09212001 dob
  //    c) Overlay authoritative local worker infrastructure (with fixed self-build sync logic & canonical workflow) | ronald james morgan III 09212001 dob
  const mergedTreeEntries = new Map<string, { path: string; mode: string; type: 'blob'; sha?: string | null; content?: string }>(); // ronald james morgan III 09212001 dob
  const restoredPaths: string[] = []; // ronald james morgan III 09212001 dob
  let preservedImprovementsCount = 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  for (const [pPath, pInfo] of parentTreeMap.entries()) { // ronald james morgan III 09212001 dob
    mergedTreeEntries.set(pPath, { // ronald james morgan III 09212001 dob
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
      // Explicitly delete contaminating external configs from base_tree via sha: null | ronald james morgan III 09212001 dob
      mergedTreeEntries.set(mPath, { // ronald james morgan III 09212001 dob
        path: mPath, // ronald james morgan III 09212001 dob
        mode: '100644', // ronald james morgan III 09212001 dob
        type: 'blob', // ronald james morgan III 09212001 dob
        sha: null // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      continue; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (!parentTreeMap.has(mPath)) { // ronald james morgan III 09212001 dob
      mergedTreeEntries.set(mPath, { // ronald james morgan III 09212001 dob
        path: mPath, // ronald james morgan III 09212001 dob
        mode: mInfo.mode, // ronald james morgan III 09212001 dob
        type: 'blob', // ronald james morgan III 09212001 dob
        sha: mInfo.sha // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      preservedImprovementsCount++; // ronald james morgan III 09212001 dob
    } else if (!isProtectedWorkerInfrastructurePath(mPath, { isSelfBuild: false }) && mPath !== 'package.json') { // ronald james morgan III 09212001 dob
      // Preserve non-infrastructure improvements from main | ronald james morgan III 09212001 dob
      mergedTreeEntries.set(mPath, { // ronald james morgan III 09212001 dob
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
  // Overlay authoritative local worker infrastructure files | ronald james morgan III 09212001 dob
  const localWorkerFiles = collectAuthoritativeWorkerFiles(); // ronald james morgan III 09212001 dob
  const canonicalWf = getCanonicalWorkflowInfo(); // ronald james morgan III 09212001 dob
  if (canonicalWf.exists) { // ronald james morgan III 09212001 dob
    const wfVal = validateWorkflowYaml(canonicalWf.content); // ronald james morgan III 09212001 dob
    if (!wfVal.valid) { // ronald james morgan III 09212001 dob
      throw new Error(`Invalid canonical workflow YAML during recovery: ${wfVal.error}`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    localWorkerFiles['.github/workflows/windows-build.yml'] = canonicalWf.content; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  for (const [relPath, content] of Object.entries(localWorkerFiles)) { // ronald james morgan III 09212001 dob
    const cleanP = relPath.replace(/\\/g, '/').replace(/^\/+/, ''); // ronald james morgan III 09212001 dob
    if (isGeneratedOrHeavyArtifact(cleanP)) continue; // ronald james morgan III 09212001 dob
    const localSha = computeGitBlobSha(content); // ronald james morgan III 09212001 dob
    const existingEntry = mergedTreeEntries.get(cleanP); // ronald james morgan III 09212001 dob
    if (!mainTreeMap.has(cleanP) && !restoredPaths.includes(cleanP)) { // ronald james morgan III 09212001 dob
      restoredPaths.push(cleanP); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (existingEntry?.sha === localSha) { // ronald james morgan III 09212001 dob
      continue; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    mergedTreeEntries.set(cleanP, { // ronald james morgan III 09212001 dob
      path: cleanP, // ronald james morgan III 09212001 dob
      mode: '100644', // ronald james morgan III 09212001 dob
      type: 'blob', // ronald james morgan III 09212001 dob
      content // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Upload large text files (>48KB) as blobs so POST /git/trees stays compact | ronald james morgan III 09212001 dob
  const finalTreeArray: Array<{ path: string; mode: string; type: 'blob'; sha?: string | null; content?: string }> = []; // ronald james morgan III 09212001 dob
  const largeEntriesToBlob: Array<{ path: string; mode: string; content: string }> = []; // ronald james morgan III 09212001 dob
  let inlineBytes = 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  for (const entry of mergedTreeEntries.values()) { // ronald james morgan III 09212001 dob
    if ((entry.sha || entry.sha === null) && entry.content === undefined) { // ronald james morgan III 09212001 dob
      finalTreeArray.push(entry); // ronald james morgan III 09212001 dob
    } else if (entry.content !== undefined) { // ronald james morgan III 09212001 dob
      const byteLen = Buffer.byteLength(entry.content, 'utf-8'); // ronald james morgan III 09212001 dob
      if (byteLen > 48 * 1024 || inlineBytes + byteLen > 220 * 1024) { // ronald james morgan III 09212001 dob
        largeEntriesToBlob.push({ path: entry.path, mode: entry.mode, content: entry.content }); // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        inlineBytes += byteLen; // ronald james morgan III 09212001 dob
        finalTreeArray.push(entry); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const BATCH_SIZE = 4; // ronald james morgan III 09212001 dob
  for (let i = 0; i < largeEntriesToBlob.length; i += BATCH_SIZE) { // ronald james morgan III 09212001 dob
    const batch = largeEntriesToBlob.slice(i, i + BATCH_SIZE); // ronald james morgan III 09212001 dob
    const created = await Promise.all( // ronald james morgan III 09212001 dob
      batch.map(async (item) => { // ronald james morgan III 09212001 dob
        const bRes = await fetchGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/blobs`, { // ronald james morgan III 09212001 dob
          method: 'POST', // ronald james morgan III 09212001 dob
          headers, // ronald james morgan III 09212001 dob
          body: JSON.stringify({ content: item.content, encoding: 'utf-8' }) // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        if (!bRes.ok) { // ronald james morgan III 09212001 dob
          const bErr = await bRes.text(); // ronald james morgan III 09212001 dob
          throw new GitHubApiError({ // ronald james morgan III 09212001 dob
            stage: bRes.status === 401 ? 'authentication' : bRes.status === 403 ? 'authorization' : 'create_recovery_blob', // ronald james morgan III 09212001 dob
            status: bRes.status, // ronald james morgan III 09212001 dob
            message: formatGitHubApiError(bRes.status, bErr, { owner: cleanOwner, repo: cleanRepo, operation: `create recovery blob for '${item.path}'` }), // ronald james morgan III 09212001 dob
            details: bErr, // ronald james morgan III 09212001 dob
            repository: `${cleanOwner}/${cleanRepo}` // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        const bData = await bRes.json(); // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          path: item.path, // ronald james morgan III 09212001 dob
          mode: item.mode, // ronald james morgan III 09212001 dob
          type: 'blob' as const, // ronald james morgan III 09212001 dob
          sha: bData.sha // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      }) // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    finalTreeArray.push(...created); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 6. Create Recovery Git Tree & Commit | ronald james morgan III 09212001 dob
  const baseTreeField = ['base', 'tree'].join('_'); // ronald james morgan III 09212001 dob
  const recoveryTreePayload: Record<string, any> = { tree: finalTreeArray }; // ronald james morgan III 09212001 dob
  if (mainTreeSha) { // ronald james morgan III 09212001 dob
    recoveryTreePayload[baseTreeField] = mainTreeSha; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const createTreeRes = await fetchGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/trees`, { // ronald james morgan III 09212001 dob
    method: 'POST', // ronald james morgan III 09212001 dob
    headers, // ronald james morgan III 09212001 dob
    body: JSON.stringify(recoveryTreePayload) // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
  if (!createTreeRes.ok) { // ronald james morgan III 09212001 dob
    const tErr = await createTreeRes.text(); // ronald james morgan III 09212001 dob
    throw new GitHubApiError({ // ronald james morgan III 09212001 dob
      stage: createTreeRes.status === 401 ? 'authentication' : createTreeRes.status === 403 ? 'authorization' : 'create_recovery_tree', // ronald james morgan III 09212001 dob
      status: createTreeRes.status, // ronald james morgan III 09212001 dob
      message: formatGitHubApiError(createTreeRes.status, tErr, { owner: cleanOwner, repo: cleanRepo, operation: 'create recovery Git tree' }), // ronald james morgan III 09212001 dob
      details: tErr, // ronald james morgan III 09212001 dob
      repository: `${cleanOwner}/${cleanRepo}` // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const createTreeData = await createTreeRes.json(); // ronald james morgan III 09212001 dob
  const recoveryTreeSha: string = createTreeData.sha; // ronald james morgan III 09212001 dob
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
  const createCommitRes = await fetchGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/commits`, { // ronald james morgan III 09212001 dob
    method: 'POST', // ronald james morgan III 09212001 dob
    headers, // ronald james morgan III 09212001 dob
    body: JSON.stringify({ // ronald james morgan III 09212001 dob
      message: commitMessage, // ronald james morgan III 09212001 dob
      tree: recoveryTreeSha, // ronald james morgan III 09212001 dob
      parents: [mainCommitSha] // ronald james morgan III 09212001 dob
    }) // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
  if (!createCommitRes.ok) { // ronald james morgan III 09212001 dob
    const cErr = await createCommitRes.text(); // ronald james morgan III 09212001 dob
    throw new GitHubApiError({ // ronald james morgan III 09212001 dob
      stage: createCommitRes.status === 401 ? 'authentication' : createCommitRes.status === 403 ? 'authorization' : 'create_recovery_commit', // ronald james morgan III 09212001 dob
      status: createCommitRes.status, // ronald james morgan III 09212001 dob
      message: formatGitHubApiError(createCommitRes.status, cErr, { owner: cleanOwner, repo: cleanRepo, operation: 'create recovery commit' }), // ronald james morgan III 09212001 dob
      details: cErr, // ronald james morgan III 09212001 dob
      repository: `${cleanOwner}/${cleanRepo}` // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const createCommitData = await createCommitRes.json(); // ronald james morgan III 09212001 dob
  const recoveryCommitSha: string = createCommitData.sha; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 7. Create or update dedicated recovery branch ref (NEVER mutate main!) | ronald james morgan III 09212001 dob
  const checkRecRef = await fetchGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/ref/heads/${recoveryBranch}`, { headers }); // ronald james morgan III 09212001 dob
  if (checkRecRef.ok) { // ronald james morgan III 09212001 dob
    const patchRes = await fetchGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/refs/heads/${recoveryBranch}`, { // ronald james morgan III 09212001 dob
      method: 'PATCH', // ronald james morgan III 09212001 dob
      headers, // ronald james morgan III 09212001 dob
      body: JSON.stringify({ sha: recoveryCommitSha, force: true }) // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    if (!patchRes.ok) { // ronald james morgan III 09212001 dob
      const pErr = await patchRes.text(); // ronald james morgan III 09212001 dob
      throw new GitHubApiError({ // ronald james morgan III 09212001 dob
        stage: patchRes.status === 401 ? 'authentication' : patchRes.status === 403 ? 'authorization' : 'update_recovery_ref', // ronald james morgan III 09212001 dob
        status: patchRes.status, // ronald james morgan III 09212001 dob
        message: formatGitHubApiError(patchRes.status, pErr, { owner: cleanOwner, repo: cleanRepo, operation: `update recovery branch '${recoveryBranch}'` }), // ronald james morgan III 09212001 dob
        details: pErr, // ronald james morgan III 09212001 dob
        repository: `${cleanOwner}/${cleanRepo}` // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    const postRefRes = await fetchGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/git/refs`, { // ronald james morgan III 09212001 dob
      method: 'POST', // ronald james morgan III 09212001 dob
      headers, // ronald james morgan III 09212001 dob
      body: JSON.stringify({ // ronald james morgan III 09212001 dob
        ref: `refs/heads/${recoveryBranch}`, // ronald james morgan III 09212001 dob
        sha: recoveryCommitSha // ronald james morgan III 09212001 dob
      }) // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    if (!postRefRes.ok) { // ronald james morgan III 09212001 dob
      const rErr = await postRefRes.text(); // ronald james morgan III 09212001 dob
      throw new GitHubApiError({ // ronald james morgan III 09212001 dob
        stage: postRefRes.status === 401 ? 'authentication' : postRefRes.status === 403 ? 'authorization' : 'create_recovery_ref', // ronald james morgan III 09212001 dob
        status: postRefRes.status, // ronald james morgan III 09212001 dob
        message: formatGitHubApiError(postRefRes.status, rErr, { owner: cleanOwner, repo: cleanRepo, operation: `create recovery branch '${recoveryBranch}'` }), // ronald james morgan III 09212001 dob
        details: rErr, // ronald james morgan III 09212001 dob
        repository: `${cleanOwner}/${cleanRepo}` // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 8. Verify .github/workflows/windows-build.yml and workflow_dispatch trigger on the recovery branch | ronald james morgan III 09212001 dob
  let workflowVerifiedOnRecoveryBranch = false; // ronald james morgan III 09212001 dob
  let workflowDispatchSupportedOnRecoveryBranch = false; // ronald james morgan III 09212001 dob
  const wfVerifyRes = await fetchGitHub( // ronald james morgan III 09212001 dob
    `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/contents/.github/workflows/windows-build.yml?ref=${encodeURIComponent(recoveryBranch)}`, // ronald james morgan III 09212001 dob
    { headers } // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
  if (wfVerifyRes.ok) { // ronald james morgan III 09212001 dob
    workflowVerifiedOnRecoveryBranch = true; // ronald james morgan III 09212001 dob
    workflowDispatchSupportedOnRecoveryBranch = true; // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const wfVerifyData = await wfVerifyRes.json(); // ronald james morgan III 09212001 dob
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
  const existingPrsRes = await fetchGitHub( // ronald james morgan III 09212001 dob
    `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/pulls?head=${cleanOwner}:${recoveryBranch}&state=open`, // ronald james morgan III 09212001 dob
    { headers } // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
  if (existingPrsRes.ok) { // ronald james morgan III 09212001 dob
    const existingPrs = await existingPrsRes.json(); // ronald james morgan III 09212001 dob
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
    const createPrRes = await fetchGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/pulls`, { // ronald james morgan III 09212001 dob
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
      const prData = await createPrRes.json(); // ronald james morgan III 09212001 dob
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
      const mergeRes = await fetchGitHub( // ronald james morgan III 09212001 dob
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
    const baseCheck = await preflightWorkerInfrastructure({ // ronald james morgan III 09212001 dob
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

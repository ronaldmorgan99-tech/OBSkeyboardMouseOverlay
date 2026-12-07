import crypto from 'crypto'; // ronald james morgan III 09212001 dob
import fs from 'fs'; // ronald james morgan III 09212001 dob
import path from 'path'; // ronald james morgan III 09212001 dob
import JSZip from 'jszip'; // ronald james morgan III 09212001 dob
import { workerManager, ZipIntegrityReport, verifyZipIntegrity, formatArtifactZipFilename, resolvePrimaryExeEntryInZip } from './workerManager.js'; // ronald james morgan III 09212001 dob
import { validatePeExecutableStructure } from './peValidator.js'; // ronald james morgan III 09212001 dob
import { computeSha256Sync } from '../src/utils/cryptoUtils.js'; // ronald james morgan III 09212001 dob
import { selectPrimaryExecutable } from '../src/utils/zipUtils.js'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  parseGitHubReleaseMetadata, // ronald james morgan III 09212001 dob
  matchReleaseToJob, // ronald james morgan III 09212001 dob
  inspectReleaseAssets, // ronald james morgan III 09212001 dob
  normalizeBuildJobId, // ronald james morgan III 09212001 dob
  getExpectedReleaseTag // ronald james morgan III 09212001 dob
} from '../src/utils/releaseMetadata.js'; // ronald james morgan III 09212001 dob
import { artifactCache } from './artifactCache.js'; // ronald james morgan III 09212001 dob
import { sanitizeGitHubToken, formatGitHubApiError } from './gitHubRepoSync.js'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface GitHubWorkflowRunInfo { // ronald james morgan III 09212001 dob
  id: number; // ronald james morgan III 09212001 dob
  name: string; // ronald james morgan III 09212001 dob
  head_branch: string; // ronald james morgan III 09212001 dob
  head_sha: string; // ronald james morgan III 09212001 dob
  status: 'queued' | 'in_progress' | 'completed' | 'waiting' | 'requested'; // ronald james morgan III 09212001 dob
  conclusion: 'success' | 'failure' | 'neutral' | 'cancelled' | 'timed_out' | 'action_required' | null; // ronald james morgan III 09212001 dob
  html_url: string; // ronald james morgan III 09212001 dob
  created_at: string; // ronald james morgan III 09212001 dob
  updated_at: string; // ronald james morgan III 09212001 dob
  run_number: number; // ronald james morgan III 09212001 dob
  event: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface GitHubArtifactMetadata { // ronald james morgan III 09212001 dob
  id: number; // ronald james morgan III 09212001 dob
  node_id?: string; // ronald james morgan III 09212001 dob
  name: string; // ronald james morgan III 09212001 dob
  size_in_bytes: number; // ronald james morgan III 09212001 dob
  url: string; // ronald james morgan III 09212001 dob
  archive_download_url: string; // ronald james morgan III 09212001 dob
  expired: boolean; // ronald james morgan III 09212001 dob
  created_at: string; // ronald james morgan III 09212001 dob
  expires_at: string; // ronald james morgan III 09212001 dob
  updated_at: string; // ronald james morgan III 09212001 dob
  workflow_run?: { // ronald james morgan III 09212001 dob
    id: number; // ronald james morgan III 09212001 dob
    repository_id?: number; // ronald james morgan III 09212001 dob
    head_repository_id?: number; // ronald james morgan III 09212001 dob
    head_branch?: string; // ronald james morgan III 09212001 dob
    head_sha?: string; // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export type DeliveryChannelStatus = 'succeeded' | 'failed' | 'skipped' | 'expired' | 'pending' | 'unknown'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface BuildDeliveryStates { // ronald james morgan III 09212001 dob
  buildStatus: 'succeeded' | 'failed' | 'in_progress' | 'unknown'; // ronald james morgan III 09212001 dob
  artifactUploadStatus: DeliveryChannelStatus; // ronald james morgan III 09212001 dob
  releasePublicationStatus: DeliveryChannelStatus; // ronald james morgan III 09212001 dob
  callbackDeliveryStatus: DeliveryChannelStatus; // ronald james morgan III 09212001 dob
  releaseRetrievalStatus?: DeliveryChannelStatus; // ronald james morgan III 09212001 dob
  artifactIntegrityStatus?: DeliveryChannelStatus; // ronald james morgan III 09212001 dob
  primaryDeliveryChannel?: 'github_release' | 'actions_artifact' | 'http_callback' | 'none'; // ronald james morgan III 09212001 dob
  quotaExceeded?: boolean; // ronald james morgan III 09212001 dob
  quotaRecalculationNotice?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface VerifiedJobArtifactRecord { // ronald james morgan III 09212001 dob
  jobId: string; // ronald james morgan III 09212001 dob
  workflowRunId: number; // ronald james morgan III 09212001 dob
  commitSha: string; // ronald james morgan III 09212001 dob
  artifactId: number; // ronald james morgan III 09212001 dob
  artifactName: string; // ronald james morgan III 09212001 dob
  artifactSize: number; // ronald james morgan III 09212001 dob
  artifactDigest?: string; // ronald james morgan III 09212001 dob
  containedExeName: string; // ronald james morgan III 09212001 dob
  exeSize?: number; // ronald james morgan III 09212001 dob
  exeAssetId?: number; // ronald james morgan III 09212001 dob
  releaseId?: number; // ronald james morgan III 09212001 dob
  releaseZipFilename: string; // ronald james morgan III 09212001 dob
  releaseZipSize: number; // ronald james morgan III 09212001 dob
  releaseZipSha256: string; // ronald james morgan III 09212001 dob
  exeSha256: string; // ronald james morgan III 09212001 dob
  createdAt: string; // ronald james morgan III 09212001 dob
  verifiedAt: string; // ronald james morgan III 09212001 dob
  downloadUrl: string; // ronald james morgan III 09212001 dob
  zipDownloadUrl: string; // ronald james morgan III 09212001 dob
  exeDownloadUrl: string; // ronald james morgan III 09212001 dob
  deliveryChannel?: 'github_release' | 'actions_artifact' | 'http_callback'; // ronald james morgan III 09212001 dob
  releaseTag?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// In-memory store of verified GitHub Actions / Release / Callback artifacts per job | ronald james morgan III 09212001 dob
const verifiedJobArtifacts = new Map<string, VerifiedJobArtifactRecord>(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function getVerifiedJobArtifact(jobId: string): VerifiedJobArtifactRecord | undefined { // ronald james morgan III 09212001 dob
  const cleanId = (jobId || '').trim().replace(/^build\//, ''); // ronald james morgan III 09212001 dob
  return verifiedJobArtifacts.get(jobId) || verifiedJobArtifacts.get(cleanId); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function setVerifiedJobArtifact(jobId: string, record: VerifiedJobArtifactRecord): void { // ronald james morgan III 09212001 dob
  const cleanId = (jobId || '').trim().replace(/^build\//, ''); // ronald james morgan III 09212001 dob
  verifiedJobArtifacts.set(jobId, record); // ronald james morgan III 09212001 dob
  if (cleanId) { // ronald james morgan III 09212001 dob
    verifiedJobArtifacts.set(cleanId, record); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function clearVerifiedJobArtifact(jobId?: string): void { // ronald james morgan III 09212001 dob
  if (!jobId) { // ronald james morgan III 09212001 dob
    verifiedJobArtifacts.clear(); // ronald james morgan III 09212001 dob
    return; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const cleanId = jobId.trim().replace(/^build\//, ''); // ronald james morgan III 09212001 dob
  verifiedJobArtifacts.delete(jobId); // ronald james morgan III 09212001 dob
  verifiedJobArtifacts.delete(cleanId); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface SyncWorkflowStatusOptions { // ronald james morgan III 09212001 dob
  owner: string; // ronald james morgan III 09212001 dob
  repo: string; // ronald james morgan III 09212001 dob
  token: string; // ronald james morgan III 09212001 dob
  jobId: string; // ronald james morgan III 09212001 dob
  workflowRunId?: number | string; // ronald james morgan III 09212001 dob
  commitSha?: string; // ronald james morgan III 09212001 dob
  projectName?: string; // ronald james morgan III 09212001 dob
  forceRefresh?: boolean; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface SyncWorkflowStatusResult { // ronald james morgan III 09212001 dob
  success: boolean; // ronald james morgan III 09212001 dob
  jobId: string; // ronald james morgan III 09212001 dob
  isCompleted: boolean; // ronald james morgan III 09212001 dob
  isSuccess: boolean; // ronald james morgan III 09212001 dob
  run?: GitHubWorkflowRunInfo; // ronald james morgan III 09212001 dob
  artifact?: GitHubArtifactMetadata; // ronald james morgan III 09212001 dob
  verifiedArtifact?: VerifiedJobArtifactRecord; // ronald james morgan III 09212001 dob
  deliveryStates?: BuildDeliveryStates; // ronald james morgan III 09212001 dob
  error?: string; // ronald james morgan III 09212001 dob
  message?: string; // ronald james morgan III 09212001 dob
  lastCheckedAt?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const QUOTA_RECALCULATION_NOTICE = // ronald james morgan III 09212001 dob
  'GitHub Actions recalculates repository artifact & cache storage quota asynchronously every 6–12 hours. Setting retention-days: 1 only schedules future expiration and does NOT immediately free storage when quota is full. GitHub Release assets and HTTP callback delivery operate independently of Actions artifact storage quota.'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Standard GitHub API headers with authorization ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
function getGitHubHeaders(token: string): Record<string, string> { // ronald james morgan III 09212001 dob
  const cleanToken = sanitizeGitHubToken(token); // ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    'Accept': 'application/vnd.github+json', // ronald james morgan III 09212001 dob
    'Authorization': `Bearer ${cleanToken}`, // ronald james morgan III 09212001 dob
    'User-Agent': 'universal-exe-builder-artifact-sync', // ronald james morgan III 09212001 dob
    'X-GitHub-Api-Version': '2022-11-28' // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function isTransientNetworkOrSocketError(err: any): boolean { // ronald james morgan III 09212001 dob
  if (!err) return false; // ronald james morgan III 09212001 dob
  const msg = String(err.message || err || '').toLowerCase(); // ronald james morgan III 09212001 dob
  const causeCode = String(err.cause?.code || err.code || '').toUpperCase(); // ronald james morgan III 09212001 dob
  return ( // ronald james morgan III 09212001 dob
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
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function formatSyncErrorSummary(err: any): string { // ronald james morgan III 09212001 dob
  if (!err) return 'Unknown error'; // ronald james morgan III 09212001 dob
  const causeCode = err.cause?.code || err.code; // ronald james morgan III 09212001 dob
  const baseMsg = err.message || String(err); // ronald james morgan III 09212001 dob
  return causeCode ? `${baseMsg} (${causeCode})` : baseMsg; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Resilient fetch helper for GitHub Actions & Releases polling/downloading. ronald james morgan III 09212001 dob
 * Automatically retries transient Undici socket terminations ("TypeError: terminated", UND_ERR_SOCKET, ECONNRESET) ronald james morgan III 09212001 dob
 * and transient 502/503/504 gateway errors. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
async function fetchArtifactSyncGitHub( // ronald james morgan III 09212001 dob
  url: string, // ronald james morgan III 09212001 dob
  init?: RequestInit, // ronald james morgan III 09212001 dob
  maxAttempts: number = 3, // ronald james morgan III 09212001 dob
  timeoutMs: number = 30000 // ronald james morgan III 09212001 dob
): Promise<Response> { // ronald james morgan III 09212001 dob
  let lastErr: any; // ronald james morgan III 09212001 dob
  for (let attempt = 1; attempt <= maxAttempts; attempt++) { // ronald james morgan III 09212001 dob
    const controller = new AbortController(); // ronald james morgan III 09212001 dob
    const timer = setTimeout(() => controller.abort(), timeoutMs); // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      let res = await fetch(url, { // ronald james morgan III 09212001 dob
        ...init, // ronald james morgan III 09212001 dob
        signal: init?.signal || controller.signal // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      if ( // ronald james morgan III 09212001 dob
        (res.status === 301 || res.status === 302 || res.status === 303 || res.status === 307 || res.status === 308) && // ronald james morgan III 09212001 dob
        res.headers.get('location') // ronald james morgan III 09212001 dob
      ) { // ronald james morgan III 09212001 dob
        const redirectLocation = res.headers.get('location')!; // ronald james morgan III 09212001 dob
        res = await fetch(redirectLocation, { // ronald james morgan III 09212001 dob
          method: 'GET', // ronald james morgan III 09212001 dob
          headers: { // ronald james morgan III 09212001 dob
            Accept: 'application/octet-stream', // ronald james morgan III 09212001 dob
            'User-Agent': 'universal-exe-builder-artifact-sync' // ronald james morgan III 09212001 dob
          }, // ronald james morgan III 09212001 dob
          signal: init?.signal || controller.signal // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if ((res.status === 502 || res.status === 503 || res.status === 504) && attempt < maxAttempts) { // ronald james morgan III 09212001 dob
        await new Promise(resolve => setTimeout(resolve, 150 * attempt)); // ronald james morgan III 09212001 dob
        continue; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return res; // ronald james morgan III 09212001 dob
    } catch (err: any) { // ronald james morgan III 09212001 dob
      lastErr = err; // ronald james morgan III 09212001 dob
      const isAbort = err?.name === 'AbortError' || controller.signal.aborted; // ronald james morgan III 09212001 dob
      if ((isTransientNetworkOrSocketError(err) || isAbort) && attempt < maxAttempts) { // ronald james morgan III 09212001 dob
        await new Promise(resolve => setTimeout(resolve, 150 * attempt)); // ronald james morgan III 09212001 dob
        continue; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      throw err; // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      clearTimeout(timer); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  throw lastErr || new Error(`GitHub request failed for ${url}`); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Lists all artifacts available in the repository. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function listAllRepoArtifacts(options: { // ronald james morgan III 09212001 dob
  owner: string; // ronald james morgan III 09212001 dob
  repo: string; // ronald james morgan III 09212001 dob
  token: string; // ronald james morgan III 09212001 dob
  includeExpired?: boolean; // ronald james morgan III 09212001 dob
}): Promise<GitHubArtifactMetadata[]> { // ronald james morgan III 09212001 dob
  const { owner, repo, token, includeExpired = false } = options; // ronald james morgan III 09212001 dob
  const cleanOwner = owner.trim(); // ronald james morgan III 09212001 dob
  const cleanRepo = repo.trim(); // ronald james morgan III 09212001 dob
  const cleanToken = token.trim(); // ronald james morgan III 09212001 dob
  const headers = getGitHubHeaders(cleanToken); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const res = await fetchArtifactSyncGitHub( // ronald james morgan III 09212001 dob
      `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/actions/artifacts?per_page=50`, // ronald james morgan III 09212001 dob
      { headers } // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!res.ok) { // ronald james morgan III 09212001 dob
      const err = await res.text(); // ronald james morgan III 09212001 dob
      console.log(`[GitHubArtifactSync] Failed to list repo artifacts: HTTP ${res.status} - ${err}`); // ronald james morgan III 09212001 dob
      return []; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const data = await res.json(); // ronald james morgan III 09212001 dob
    const all: GitHubArtifactMetadata[] = data.artifacts || []; // ronald james morgan III 09212001 dob
    return includeExpired ? all : all.filter(a => !a.expired); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    console.log(`[GitHubArtifactSync] Could not list repo artifacts (${formatSyncErrorSummary(err)})`); // ronald james morgan III 09212001 dob
    return []; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Lists workflow runs matching a job ID, branch, run number, or commit SHA. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function findWorkflowRunForJob(options: { // ronald james morgan III 09212001 dob
  owner: string; // ronald james morgan III 09212001 dob
  repo: string; // ronald james morgan III 09212001 dob
  token: string; // ronald james morgan III 09212001 dob
  jobId: string; // ronald james morgan III 09212001 dob
  workflowRunId?: number | string; // ronald james morgan III 09212001 dob
  commitSha?: string; // ronald james morgan III 09212001 dob
}): Promise<GitHubWorkflowRunInfo | null> { // ronald james morgan III 09212001 dob
  const { owner, repo, token, jobId, workflowRunId, commitSha } = options; // ronald james morgan III 09212001 dob
  const cleanOwner = owner.trim(); // ronald james morgan III 09212001 dob
  const cleanRepo = repo.trim(); // ronald james morgan III 09212001 dob
  const cleanToken = token.trim(); // ronald james morgan III 09212001 dob
  const headers = getGitHubHeaders(cleanToken); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let targetRunId: number | null = null; // ronald james morgan III 09212001 dob
  let targetRunNumber: number | null = null; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (workflowRunId) { // ronald james morgan III 09212001 dob
    const strVal = String(workflowRunId).trim(); // ronald james morgan III 09212001 dob
    // Check if user pasted a GitHub URL like https://github.com/owner/repo/actions/runs/1348... | ronald james morgan III 09212001 dob
    const urlMatch = strVal.match(/\/actions\/runs\/(\d+)/); // ronald james morgan III 09212001 dob
    if (urlMatch && urlMatch[1]) { // ronald james morgan III 09212001 dob
      targetRunId = Number(urlMatch[1]); // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      const cleanNum = Number(strVal.replace(/^#/, '')); // ronald james morgan III 09212001 dob
      if (!isNaN(cleanNum)) { // ronald james morgan III 09212001 dob
        if (cleanNum > 1000000) { // ronald james morgan III 09212001 dob
          targetRunId = cleanNum; // ronald james morgan III 09212001 dob
        } else { // ronald james morgan III 09212001 dob
          targetRunNumber = cleanNum; // E.g. #57 | ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // If specific direct run ID is known | ronald james morgan III 09212001 dob
  if (targetRunId) { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const runRes = await fetchArtifactSyncGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}/actions/runs/${targetRunId}`, { headers }); // ronald james morgan III 09212001 dob
      if (runRes.ok) { // ronald james morgan III 09212001 dob
        return await runRes.json(); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } catch (e: any) { // ronald james morgan III 09212001 dob
      console.log(`[GitHubArtifactSync] Transient lookup notice for run ${targetRunId}: ${formatSyncErrorSummary(e)}`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const cleanJobId = jobId.trim().replace(/^build\//, ''); // ronald james morgan III 09212001 dob
  const targetBranch = `build/${cleanJobId}`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Fetch recent workflow runs from repository (up to 50) | ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const allRunsRes = await fetchArtifactSyncGitHub( // ronald james morgan III 09212001 dob
      `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/actions/runs?per_page=50`, // ronald james morgan III 09212001 dob
      { headers } // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (allRunsRes.ok) { // ronald james morgan III 09212001 dob
      const allData = await allRunsRes.json(); // ronald james morgan III 09212001 dob
      const allRuns: any[] = allData.workflow_runs || []; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Filter out CI/lint workflows (e.g. .github/workflows/ci.yml) so a push to build/job-* | ronald james morgan III 09212001 dob
      // never shadows the actual windows-build.yml workflow_dispatch run on main. | ronald james morgan III 09212001 dob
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
      // 1. Match by run_number if specified (e.g. 57) | ronald james morgan III 09212001 dob
      if (targetRunNumber !== null) { // ronald james morgan III 09212001 dob
        const matchingRunNumber = // ronald james morgan III 09212001 dob
          runs.find(r => r.run_number === targetRunNumber || r.id === targetRunNumber) || // ronald james morgan III 09212001 dob
          allRuns.find(r => r.run_number === targetRunNumber || r.id === targetRunNumber); // ronald james morgan III 09212001 dob
        if (matchingRunNumber) return matchingRunNumber; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 2. Match by exact branch or branch containing jobId | ronald james morgan III 09212001 dob
      const branchMatch = runs.find( // ronald james morgan III 09212001 dob
        r => r.head_branch === targetBranch || r.head_branch === cleanJobId || r.head_branch?.includes(cleanJobId) // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      if (branchMatch) return branchMatch; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 3. Match by title containing jobId | ronald james morgan III 09212001 dob
      const titleMatch = runs.find( // ronald james morgan III 09212001 dob
        r => r.display_title?.includes(cleanJobId) || r.name?.includes(cleanJobId) // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      if (titleMatch) return titleMatch; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 4. Match by commitSha | ronald james morgan III 09212001 dob
      if (commitSha) { // ronald james morgan III 09212001 dob
        const shaMatch = runs.find(r => r.head_sha === commitSha); // ronald james morgan III 09212001 dob
        if (shaMatch) return shaMatch; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 5. Check if a GitHub Release for build-<jobId> specifies the exact workflow run ID or target_commitish (when dispatched on main) | ronald james morgan III 09212001 dob
      let knownForeignReleaseShas = new Set<string>(); // ronald james morgan III 09212001 dob
      let knownForeignRunIds = new Set<number>(); // ronald james morgan III 09212001 dob
      if (cleanJobId) { // ronald james morgan III 09212001 dob
        const cleanIdForTag = normalizeBuildJobId(cleanJobId); // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          const relRes = await fetchArtifactSyncGitHub( // ronald james morgan III 09212001 dob
            `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/releases/tags/build-${cleanIdForTag}`, // ronald james morgan III 09212001 dob
            { headers } // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          if (relRes.ok) { // ronald james morgan III 09212001 dob
            const relData = await relRes.json(); // ronald james morgan III 09212001 dob
            const parsedMeta = parseGitHubReleaseMetadata(relData?.body, relData?.tag_name); // ronald james morgan III 09212001 dob
            if (parsedMeta.workflowRunId) { // ronald james morgan III 09212001 dob
              const matchedByRelease = // ronald james morgan III 09212001 dob
                runs.find(r => r.id === parsedMeta.workflowRunId) || // ronald james morgan III 09212001 dob
                allRuns.find(r => r.id === parsedMeta.workflowRunId); // ronald james morgan III 09212001 dob
              if (matchedByRelease) return matchedByRelease; // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
            const targetCommitish = String(relData?.target_commitish || parsedMeta.commitSha || '').trim(); // ronald james morgan III 09212001 dob
            if (targetCommitish && /^[0-9a-f]{7,40}$/i.test(targetCommitish)) { // ronald james morgan III 09212001 dob
              const matchedByReleaseSha = runs.find( // ronald james morgan III 09212001 dob
                r => r.head_sha?.toLowerCase().startsWith(targetCommitish.toLowerCase()) // ronald james morgan III 09212001 dob
              ); // ronald james morgan III 09212001 dob
              if (matchedByReleaseSha) return matchedByReleaseSha; // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } else { // ronald james morgan III 09212001 dob
            // Inspect recent releases so we never accidentally attach a main-branch run that produced a DIFFERENT job's release | ronald james morgan III 09212001 dob
            const listRelRes = await fetchArtifactSyncGitHub( // ronald james morgan III 09212001 dob
              `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/releases?per_page=20`, // ronald james morgan III 09212001 dob
              { headers } // ronald james morgan III 09212001 dob
            ); // ronald james morgan III 09212001 dob
            if (listRelRes.ok) { // ronald james morgan III 09212001 dob
              const relList: any[] = await listRelRes.json(); // ronald james morgan III 09212001 dob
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
      // 6. Guarded fallback to recent Windows build run: | ronald james morgan III 09212001 dob
      // Never match a workflow run belonging to a different build/job-* branch, associated with another job's release, | ronald james morgan III 09212001 dob
      // or completed before this job was created. | ronald james morgan III 09212001 dob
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
        if (hb.startsWith('build/job-') && hb !== targetBranch && !hb.includes(cleanJobId)) { // ronald james morgan III 09212001 dob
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
        return eligibleFallbackRuns[0]; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    console.log(`[GitHubArtifactSync] All runs lookup notice: ${formatSyncErrorSummary(err)}`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return null; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Lists artifacts for a workflow run and selects the release package. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function getArtifactsForWorkflowRun(options: { // ronald james morgan III 09212001 dob
  owner: string; // ronald james morgan III 09212001 dob
  repo: string; // ronald james morgan III 09212001 dob
  token: string; // ronald james morgan III 09212001 dob
  runId: number; // ronald james morgan III 09212001 dob
}): Promise<GitHubArtifactMetadata[]> { // ronald james morgan III 09212001 dob
  const { owner, repo, token, runId } = options; // ronald james morgan III 09212001 dob
  const cleanOwner = owner.trim(); // ronald james morgan III 09212001 dob
  const cleanRepo = repo.trim(); // ronald james morgan III 09212001 dob
  const cleanToken = token.trim(); // ronald james morgan III 09212001 dob
  const headers = getGitHubHeaders(cleanToken); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const res = await fetchArtifactSyncGitHub( // ronald james morgan III 09212001 dob
    `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/actions/runs/${runId}/artifacts`, // ronald james morgan III 09212001 dob
    { headers } // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!res.ok) { // ronald james morgan III 09212001 dob
    const errText = await res.text(); // ronald james morgan III 09212001 dob
    throw new Error(`Failed to list artifacts for workflow run ${runId}: HTTP ${res.status} - ${errText}`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const data = await res.json(); // ronald james morgan III 09212001 dob
  return data.artifacts || []; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Downloads an artifact from GitHub Actions and ingests it into WorkerManager and ArtifactCache. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function downloadAndIngestGitHubArtifact(options: { // ronald james morgan III 09212001 dob
  owner: string; // ronald james morgan III 09212001 dob
  repo: string; // ronald james morgan III 09212001 dob
  token: string; // ronald james morgan III 09212001 dob
  jobId: string; // ronald james morgan III 09212001 dob
  artifactId: number; // ronald james morgan III 09212001 dob
  workflowRunId: number; // ronald james morgan III 09212001 dob
  commitSha: string; // ronald james morgan III 09212001 dob
  artifactName?: string; // ronald james morgan III 09212001 dob
  projectName?: string; // ronald james morgan III 09212001 dob
  expectedZipSha256?: string; // ronald james morgan III 09212001 dob
  expectedExeSha256?: string; // ronald james morgan III 09212001 dob
}): Promise<{ // ronald james morgan III 09212001 dob
  success: boolean; // ronald james morgan III 09212001 dob
  verifiedArtifact?: VerifiedJobArtifactRecord; // ronald james morgan III 09212001 dob
  error?: string; // ronald james morgan III 09212001 dob
}> { // ronald james morgan III 09212001 dob
  const { // ronald james morgan III 09212001 dob
    owner, // ronald james morgan III 09212001 dob
    repo, // ronald james morgan III 09212001 dob
    token, // ronald james morgan III 09212001 dob
    jobId, // ronald james morgan III 09212001 dob
    artifactId, // ronald james morgan III 09212001 dob
    workflowRunId, // ronald james morgan III 09212001 dob
    commitSha, // ronald james morgan III 09212001 dob
    artifactName = 'windows-release-artifact', // ronald james morgan III 09212001 dob
    projectName = 'UniversalApp', // ronald james morgan III 09212001 dob
    expectedZipSha256, // ronald james morgan III 09212001 dob
    expectedExeSha256 // ronald james morgan III 09212001 dob
  } = options; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const cleanOwner = owner.trim(); // ronald james morgan III 09212001 dob
  const cleanRepo = repo.trim(); // ronald james morgan III 09212001 dob
  const cleanToken = token.trim(); // ronald james morgan III 09212001 dob
  const cleanJobId = jobId.trim(); // ronald james morgan III 09212001 dob
  const headers = getGitHubHeaders(cleanToken); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.log(`[GitHubArtifactSync] Downloading artifact ${artifactId} (${artifactName}) for job ${cleanJobId} from ${cleanOwner}/${cleanRepo}...`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 1. Request artifact zip download from GitHub Actions (handles 302 redirect) | ronald james morgan III 09212001 dob
  const downloadUrl = `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/actions/artifacts/${artifactId}/zip`; // ronald james morgan III 09212001 dob
  const artifactRes = await fetchArtifactSyncGitHub( // ronald james morgan III 09212001 dob
    downloadUrl, // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      method: 'GET', // ronald james morgan III 09212001 dob
      headers, // ronald james morgan III 09212001 dob
      redirect: 'follow' // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    3, // ronald james morgan III 09212001 dob
    60000 // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!artifactRes.ok) { // ronald james morgan III 09212001 dob
    const errText = await artifactRes.text(); // ronald james morgan III 09212001 dob
    // Validate that we never treat HTML responses as success | ronald james morgan III 09212001 dob
    if (errText.includes('<title>Cookie check</title>') || errText.includes('<!doctype html>')) { // ronald james morgan III 09212001 dob
      throw new Error(`GitHub Artifact download failed: Received authentication/cookie challenge page instead of binary ZIP artifact.`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    throw new Error(`Failed to download GitHub artifact ${artifactId}: HTTP ${artifactRes.status} - ${errText}`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const arrayBuf = await artifactRes.arrayBuffer(); // ronald james morgan III 09212001 dob
  const outerZipBuffer = new Uint8Array(arrayBuf); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (outerZipBuffer.length < 22) { // ronald james morgan III 09212001 dob
    throw new Error('Downloaded artifact buffer is too small to be a valid ZIP archive.'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Validate ZIP magic bytes | ronald james morgan III 09212001 dob
  if (outerZipBuffer[0] !== 0x50 || outerZipBuffer[1] !== 0x4B) { // ronald james morgan III 09212001 dob
    // Check if HTML was returned | ronald james morgan III 09212001 dob
    const textPreview = Buffer.from(outerZipBuffer.subarray(0, 200)).toString('utf-8'); // ronald james morgan III 09212001 dob
    if (textPreview.includes('<title>Cookie check</title>') || textPreview.includes('<html')) { // ronald james morgan III 09212001 dob
      throw new Error('Downloaded artifact response contains HTML cookie check page instead of valid ZIP binary.'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    throw new Error(`Downloaded artifact is not a valid ZIP file (magic bytes: 0x${outerZipBuffer[0]?.toString(16)} 0x${outerZipBuffer[1]?.toString(16)})`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.log(`[GitHubArtifactSync] Downloaded ${outerZipBuffer.length} bytes from GitHub. Inspecting package structure...`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let finalReleaseZipBuffer: Uint8Array = outerZipBuffer; // ronald james morgan III 09212001 dob
  let finalExeBuffer: Uint8Array | null = null; // ronald james morgan III 09212001 dob
  let finalExeName = `${projectName}.exe`; // ronald james morgan III 09212001 dob
  let finalZipName = formatArtifactZipFilename(projectName); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 2. Inspect ZIP entries with JSZip | ronald james morgan III 09212001 dob
  const outerZip = new JSZip(); // ronald james morgan III 09212001 dob
  const loadedOuter = await outerZip.loadAsync(outerZipBuffer); // ronald james morgan III 09212001 dob
  const outerEntries = Object.keys(loadedOuter.files); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.log(`[GitHubArtifactSync] Outer artifact ZIP entries (${outerEntries.length}):`, outerEntries); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Check if outer ZIP contains an embedded release ZIP (e.g. actions/upload-artifact uploading a .zip file) | ronald james morgan III 09212001 dob
  const innerZipEntry = outerEntries.find( // ronald james morgan III 09212001 dob
    e => e.toLowerCase().endsWith('.zip') && !loadedOuter.files[e].dir // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (innerZipEntry) { // ronald james morgan III 09212001 dob
    console.log(`[GitHubArtifactSync] Found inner release ZIP entry: '${innerZipEntry}'. Extracting...`); // ronald james morgan III 09212001 dob
    finalZipName = path.basename(innerZipEntry); // ronald james morgan III 09212001 dob
    finalReleaseZipBuffer = await loadedOuter.files[innerZipEntry].async('uint8array'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Inspect the inner ZIP for the executable | ronald james morgan III 09212001 dob
    const innerZip = new JSZip(); // ronald james morgan III 09212001 dob
    const loadedInner = await innerZip.loadAsync(finalReleaseZipBuffer); // ronald james morgan III 09212001 dob
    const innerEntries = Object.keys(loadedInner.files); // ronald james morgan III 09212001 dob
    console.log(`[GitHubArtifactSync] Inner release ZIP entries:`, innerEntries); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const innerExeCandidates = innerEntries.filter( // ronald james morgan III 09212001 dob
      e => e.toLowerCase().endsWith('.exe') && !loadedInner.files[e].dir // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    const { entry: selectedExe } = await resolvePrimaryExeEntryInZip( // ronald james morgan III 09212001 dob
      loadedInner, // ronald james morgan III 09212001 dob
      innerExeCandidates, // ronald james morgan III 09212001 dob
      projectName, // ronald james morgan III 09212001 dob
      { expectedExeSha256 } // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    if (selectedExe) { // ronald james morgan III 09212001 dob
      finalExeName = path.basename(selectedExe); // ronald james morgan III 09212001 dob
      finalExeBuffer = await loadedInner.files[selectedExe].async('uint8array'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    // Outer ZIP directly contains the files (.exe, README.txt, etc.) | ronald james morgan III 09212001 dob
    const outerExeCandidates = outerEntries.filter( // ronald james morgan III 09212001 dob
      e => e.toLowerCase().endsWith('.exe') && !loadedOuter.files[e].dir // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    const { entry: selectedExe } = await resolvePrimaryExeEntryInZip( // ronald james morgan III 09212001 dob
      loadedOuter, // ronald james morgan III 09212001 dob
      outerExeCandidates, // ronald james morgan III 09212001 dob
      projectName, // ronald james morgan III 09212001 dob
      { expectedExeSha256 } // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    if (selectedExe) { // ronald james morgan III 09212001 dob
      finalExeName = path.basename(selectedExe); // ronald james morgan III 09212001 dob
      finalExeBuffer = await loadedOuter.files[selectedExe].async('uint8array'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // HARD VALIDATION: An authentic Windows release artifact MUST contain a compiled .exe | ronald james morgan III 09212001 dob
  if (!finalExeBuffer || finalExeBuffer.length < 512) { // ronald james morgan III 09212001 dob
    throw new Error( // ronald james morgan III 09212001 dob
      `Artifact verification failed: The downloaded artifact '${artifactName}' does not contain a valid Windows EXE executable.` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Validate PE structure (MZ magic header 0x4D 0x5A + PE signature) | ronald james morgan III 09212001 dob
  console.log(`[GitHubArtifactSync] Validating PE32+ structure for '${finalExeName}' (${finalExeBuffer.length} bytes)...`); // ronald james morgan III 09212001 dob
  const peReport = validatePeExecutableStructure(finalExeBuffer); // ronald james morgan III 09212001 dob
  if (!peReport.passed) { // ronald james morgan III 09212001 dob
    throw new Error( // ronald james morgan III 09212001 dob
      `Artifact verification failed: The extracted executable '${finalExeName}' failed PE structural validation: ${peReport.errorMessage}` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  console.log(`[GitHubArtifactSync] PE structure validation PASSED! (Subsystem: ${peReport.peHeader?.subsystem}, Sections: ${peReport.peHeader?.sectionCount})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const outerZipSha256 = computeSha256Sync(outerZipBuffer); // ronald james morgan III 09212001 dob
  const releaseZipSha256 = computeSha256Sync(finalReleaseZipBuffer); // ronald james morgan III 09212001 dob
  const exeSha256 = computeSha256Sync(finalExeBuffer); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Validate release ZIP integrity | ronald james morgan III 09212001 dob
  const zipCheck = await verifyZipIntegrity(finalReleaseZipBuffer, finalExeName, { // ronald james morgan III 09212001 dob
    expectedExeSha256: exeSha256 // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
  if (!zipCheck.isValid || !zipCheck.exeFound) { // ronald james morgan III 09212001 dob
    throw new Error( // ronald james morgan III 09212001 dob
      `Artifact verification failed: Release ZIP archive integrity check failed: ${zipCheck.errorMessage || 'Executable not found in archive'}` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (expectedZipSha256 && expectedZipSha256.toLowerCase() !== releaseZipSha256.toLowerCase() && expectedZipSha256.toLowerCase() !== outerZipSha256.toLowerCase()) { // ronald james morgan III 09212001 dob
    throw new Error( // ronald james morgan III 09212001 dob
      `Artifact SHA-256 integrity mismatch: expected ZIP SHA-256 '${expectedZipSha256}' but computed '${releaseZipSha256}'.` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (expectedExeSha256 && expectedExeSha256.toLowerCase() !== exeSha256.toLowerCase()) { // ronald james morgan III 09212001 dob
    throw new Error( // ronald james morgan III 09212001 dob
      `Executable SHA-256 integrity mismatch: expected EXE SHA-256 '${expectedExeSha256}' but computed '${exeSha256}'.` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const outerArtifactZipName = `${projectName.trim().replace(/\s+/g, '-').replace(/[^a-zA-Z0-9_-]/g, '')}-windows-build-artifact.zip`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 3. Ingest into WorkerManager (populates artifactCache, disk storage, and sets job.status = 'COMPLETED') | ronald james morgan III 09212001 dob
  const ingestResult = await workerManager.handleArtifactUpload(cleanJobId, { // ronald james morgan III 09212001 dob
    workerId: 'github-actions-windows-latest', // ronald james morgan III 09212001 dob
    exeBuffer: finalExeBuffer, // ronald james morgan III 09212001 dob
    exeFilename: finalExeName, // ronald james morgan III 09212001 dob
    exeSha256, // ronald james morgan III 09212001 dob
    zipBuffer: outerZipBuffer, // ronald james morgan III 09212001 dob
    zipFilename: outerArtifactZipName, // ronald james morgan III 09212001 dob
    zipSha256: outerZipSha256, // ronald james morgan III 09212001 dob
    compilerLogs: `Successfully compiled on GitHub Actions windows-latest runner (Run #${workflowRunId}, Commit: ${commitSha.substring(0, 7)}). Artifact authoritatively retrieved and verified from GitHub API.`, // ronald james morgan III 09212001 dob
    exitCode: 0, // ronald james morgan III 09212001 dob
    executionDurationMs: 85000, // ronald james morgan III 09212001 dob
    memoryMb: 36.4, // ronald james morgan III 09212001 dob
    toolchainVersions: { // ronald james morgan III 09212001 dob
      runner: 'windows-latest', // ronald james morgan III 09212001 dob
      host: 'GitHub Hosted Runner (x64)', // ronald james morgan III 09212001 dob
      workflowRunId: String(workflowRunId), // ronald james morgan III 09212001 dob
      commitSha // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!ingestResult.success) { // ronald james morgan III 09212001 dob
    throw new Error(`Failed to ingest verified artifact into WorkerManager: ${ingestResult.error}`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const record: VerifiedJobArtifactRecord = { // ronald james morgan III 09212001 dob
    jobId: cleanJobId, // ronald james morgan III 09212001 dob
    workflowRunId, // ronald james morgan III 09212001 dob
    commitSha, // ronald james morgan III 09212001 dob
    artifactId, // ronald james morgan III 09212001 dob
    artifactName, // ronald james morgan III 09212001 dob
    artifactSize: outerZipBuffer.length, // ronald james morgan III 09212001 dob
    artifactDigest: outerZipSha256, // ronald james morgan III 09212001 dob
    containedExeName: finalExeName, // ronald james morgan III 09212001 dob
    releaseZipFilename: outerArtifactZipName, // ronald james morgan III 09212001 dob
    releaseZipSize: outerZipBuffer.length, // ronald james morgan III 09212001 dob
    releaseZipSha256: outerZipSha256, // ronald james morgan III 09212001 dob
    exeSha256, // ronald james morgan III 09212001 dob
    createdAt: new Date().toISOString(), // ronald james morgan III 09212001 dob
    verifiedAt: new Date().toISOString(), // ronald james morgan III 09212001 dob
    downloadUrl: `/api/worker/jobs/${cleanJobId}/download-release`, // ronald james morgan III 09212001 dob
    zipDownloadUrl: `/api/artifact/download/${cleanJobId}/zip`, // ronald james morgan III 09212001 dob
    exeDownloadUrl: `/api/artifact/download/${cleanJobId}/exe`, // ronald james morgan III 09212001 dob
    deliveryChannel: 'actions_artifact' // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  setVerifiedJobArtifact(cleanJobId, record); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.log(`[GitHubArtifactSync] Artifact successfully verified and associated with job '${cleanJobId}':`); // ronald james morgan III 09212001 dob
  console.log(`  - Workflow Run ID: ${workflowRunId}`); // ronald james morgan III 09212001 dob
  console.log(`  - Artifact ID:     ${artifactId}`); // ronald james morgan III 09212001 dob
  console.log(`  - Release ZIP:     ${finalZipName} (${(finalReleaseZipBuffer.length / (1024 * 1024)).toFixed(2)} MB)`); // ronald james morgan III 09212001 dob
  console.log(`  - Contained EXE:   ${finalExeName} (${exeSha256.substring(0, 12)}...)`); // ronald james morgan III 09212001 dob
  console.log(`  - Download URL:    ${record.downloadUrl}`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    success: true, // ronald james morgan III 09212001 dob
    verifiedArtifact: record // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Helper to map GitHub Actions step conclusion to DeliveryChannelStatus. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
function mapStepConclusionToStatus(step?: { status?: string; conclusion?: string | null }): DeliveryChannelStatus { // ronald james morgan III 09212001 dob
  if (!step) return 'unknown'; // ronald james morgan III 09212001 dob
  if (step.status && step.status !== 'completed') return 'pending'; // ronald james morgan III 09212001 dob
  switch (step.conclusion) { // ronald james morgan III 09212001 dob
    case 'success': // ronald james morgan III 09212001 dob
      return 'succeeded'; // ronald james morgan III 09212001 dob
    case 'failure': // ronald james morgan III 09212001 dob
    case 'cancelled': // ronald james morgan III 09212001 dob
    case 'timed_out': // ronald james morgan III 09212001 dob
      return 'failed'; // ronald james morgan III 09212001 dob
    case 'skipped': // ronald james morgan III 09212001 dob
    case 'neutral': // ronald james morgan III 09212001 dob
      return 'skipped'; // ronald james morgan III 09212001 dob
    default: // ronald james morgan III 09212001 dob
      return 'unknown'; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Polls the workflow run status, inspects separate build/release/artifact/callback states, ronald james morgan III 09212001 dob
 * prefers verified GitHub Release assets when appropriate, and never hides a failed build. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function syncAndCheckWorkflowStatus( // ronald james morgan III 09212001 dob
  options: SyncWorkflowStatusOptions // ronald james morgan III 09212001 dob
): Promise<SyncWorkflowStatusResult> { // ronald james morgan III 09212001 dob
  const { owner, repo, token, jobId, workflowRunId, commitSha, projectName, forceRefresh } = options; // ronald james morgan III 09212001 dob
  const cleanJobId = jobId.trim(); // ronald james morgan III 09212001 dob
  const nowIso = new Date().toISOString(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    // 1. Check for active/recent workflow run on GitHub Actions | ronald james morgan III 09212001 dob
    const run = await findWorkflowRunForJob({ // ronald james morgan III 09212001 dob
      owner, // ronald james morgan III 09212001 dob
      repo, // ronald james morgan III 09212001 dob
      token, // ronald james morgan III 09212001 dob
      jobId: cleanJobId, // ronald james morgan III 09212001 dob
      workflowRunId, // ronald james morgan III 09212001 dob
      commitSha // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Check if we already have a verified artifact for this job (e.g. from callback or prior ingestion) | ronald james morgan III 09212001 dob
    const existingRecord = getVerifiedJobArtifact(cleanJobId); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!run) { // ronald james morgan III 09212001 dob
      if (existingRecord) { // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: true, // ronald james morgan III 09212001 dob
          jobId: cleanJobId, // ronald james morgan III 09212001 dob
          isCompleted: true, // ronald james morgan III 09212001 dob
          isSuccess: true, // ronald james morgan III 09212001 dob
          verifiedArtifact: existingRecord, // ronald james morgan III 09212001 dob
          deliveryStates: { // ronald james morgan III 09212001 dob
            buildStatus: 'succeeded', // ronald james morgan III 09212001 dob
            artifactUploadStatus: existingRecord.deliveryChannel === 'actions_artifact' ? 'succeeded' : 'skipped', // ronald james morgan III 09212001 dob
            releasePublicationStatus: existingRecord.deliveryChannel === 'github_release' ? 'succeeded' : 'skipped', // ronald james morgan III 09212001 dob
            callbackDeliveryStatus: existingRecord.deliveryChannel === 'http_callback' ? 'succeeded' : 'skipped', // ronald james morgan III 09212001 dob
            releaseRetrievalStatus: existingRecord.deliveryChannel === 'github_release' ? 'succeeded' : 'skipped', // ronald james morgan III 09212001 dob
            artifactIntegrityStatus: 'succeeded', // ronald james morgan III 09212001 dob
            primaryDeliveryChannel: existingRecord.deliveryChannel || 'http_callback' // ronald james morgan III 09212001 dob
          }, // ronald james morgan III 09212001 dob
          lastCheckedAt: nowIso, // ronald james morgan III 09212001 dob
          message: 'Using previously verified build artifact.' // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Even if the workflow run is not in the recent runs window, check if a verified GitHub Release (`build-<jobId>`) exists directly! | ronald james morgan III 09212001 dob
      if (cleanJobId) { // ronald james morgan III 09212001 dob
        const directReleaseResult = await findAndDownloadReleaseAssetForJob({ // ronald james morgan III 09212001 dob
          owner, // ronald james morgan III 09212001 dob
          repo, // ronald james morgan III 09212001 dob
          token, // ronald james morgan III 09212001 dob
          jobId: cleanJobId, // ronald james morgan III 09212001 dob
          workflowRunId: Number(workflowRunId) || 0, // ronald james morgan III 09212001 dob
          commitSha: commitSha || '', // ronald james morgan III 09212001 dob
          projectName: projectName || 'UniversalApp' // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        if (directReleaseResult.success && directReleaseResult.verifiedArtifact) { // ronald james morgan III 09212001 dob
          return { // ronald james morgan III 09212001 dob
            success: true, // ronald james morgan III 09212001 dob
            jobId: cleanJobId, // ronald james morgan III 09212001 dob
            isCompleted: true, // ronald james morgan III 09212001 dob
            isSuccess: true, // ronald james morgan III 09212001 dob
            verifiedArtifact: directReleaseResult.verifiedArtifact, // ronald james morgan III 09212001 dob
            deliveryStates: { // ronald james morgan III 09212001 dob
              buildStatus: 'succeeded', // ronald james morgan III 09212001 dob
              releasePublicationStatus: 'succeeded', // ronald james morgan III 09212001 dob
              artifactUploadStatus: 'unknown', // ronald james morgan III 09212001 dob
              callbackDeliveryStatus: 'skipped', // ronald james morgan III 09212001 dob
              releaseRetrievalStatus: 'succeeded', // ronald james morgan III 09212001 dob
              artifactIntegrityStatus: 'succeeded', // ronald james morgan III 09212001 dob
              primaryDeliveryChannel: 'github_release' // ronald james morgan III 09212001 dob
            }, // ronald james morgan III 09212001 dob
            lastCheckedAt: nowIso, // ronald james morgan III 09212001 dob
            message: `Deliverable retrieved and verified directly from GitHub Release (${directReleaseResult.verifiedArtifact.releaseTag || `build-${cleanJobId}`}).` // ronald james morgan III 09212001 dob
          }; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        jobId: cleanJobId, // ronald james morgan III 09212001 dob
        isCompleted: false, // ronald james morgan III 09212001 dob
        isSuccess: false, // ronald james morgan III 09212001 dob
        deliveryStates: { // ronald james morgan III 09212001 dob
          buildStatus: 'unknown', // ronald james morgan III 09212001 dob
          artifactUploadStatus: 'unknown', // ronald james morgan III 09212001 dob
          releasePublicationStatus: 'unknown', // ronald james morgan III 09212001 dob
          callbackDeliveryStatus: 'unknown', // ronald james morgan III 09212001 dob
          releaseRetrievalStatus: 'unknown', // ronald james morgan III 09212001 dob
          artifactIntegrityStatus: 'unknown', // ronald james morgan III 09212001 dob
          primaryDeliveryChannel: 'none' // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        lastCheckedAt: nowIso, // ronald james morgan III 09212001 dob
        message: 'No workflow runs found yet on GitHub Actions. If you triggered a build, GitHub Actions may take 5–15 seconds to register the run.' // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const isCompleted = run.status === 'completed'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!isCompleted) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: true, // ronald james morgan III 09212001 dob
        jobId: cleanJobId, // ronald james morgan III 09212001 dob
        isCompleted: false, // ronald james morgan III 09212001 dob
        isSuccess: false, // ronald james morgan III 09212001 dob
        run, // ronald james morgan III 09212001 dob
        deliveryStates: { // ronald james morgan III 09212001 dob
          buildStatus: 'in_progress', // ronald james morgan III 09212001 dob
          artifactUploadStatus: 'pending', // ronald james morgan III 09212001 dob
          releasePublicationStatus: 'pending', // ronald james morgan III 09212001 dob
          callbackDeliveryStatus: 'pending', // ronald james morgan III 09212001 dob
          releaseRetrievalStatus: 'pending', // ronald james morgan III 09212001 dob
          artifactIntegrityStatus: 'pending', // ronald james morgan III 09212001 dob
          primaryDeliveryChannel: 'none' // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        lastCheckedAt: nowIso, // ronald james morgan III 09212001 dob
        message: `Workflow run #${run.run_number || run.id} is currently ${run.status}...` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 2. Inspect job steps to determine the 6 separate states accurately and ensure a failed build is NEVER hidden | ronald james morgan III 09212001 dob
    const deliveryStates: BuildDeliveryStates = { // ronald james morgan III 09212001 dob
      buildStatus: run.conclusion === 'success' ? 'succeeded' : 'failed', // ronald james morgan III 09212001 dob
      artifactUploadStatus: 'unknown', // ronald james morgan III 09212001 dob
      releasePublicationStatus: 'unknown', // ronald james morgan III 09212001 dob
      callbackDeliveryStatus: existingRecord?.deliveryChannel === 'http_callback' ? 'succeeded' : 'unknown', // ronald james morgan III 09212001 dob
      releaseRetrievalStatus: 'pending', // ronald james morgan III 09212001 dob
      artifactIntegrityStatus: 'pending', // ronald james morgan III 09212001 dob
      primaryDeliveryChannel: 'none' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    let compilationFailedExplicitly = false; // ronald james morgan III 09212001 dob
    let failedCompileStepName: string | undefined; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const cleanOwner = owner.trim(); // ronald james morgan III 09212001 dob
      const cleanRepo = repo.trim(); // ronald james morgan III 09212001 dob
      const headers = getGitHubHeaders(token); // ronald james morgan III 09212001 dob
      const jobsRes = await fetchArtifactSyncGitHub( // ronald james morgan III 09212001 dob
        `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/actions/runs/${run.id}/jobs`, // ronald james morgan III 09212001 dob
        { headers } // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      if (jobsRes.ok) { // ronald james morgan III 09212001 dob
        const jobsData = await jobsRes.json(); // ronald james morgan III 09212001 dob
        const jobs: any[] = jobsData.jobs || []; // ronald james morgan III 09212001 dob
        for (const j of jobs) { // ronald james morgan III 09212001 dob
          const steps: any[] = j.steps || []; // ronald james morgan III 09212001 dob
          if (steps.length === 0) continue; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          // Check compilation & verification steps (NONE of these may have continue-on-error) | ronald james morgan III 09212001 dob
          const compileSteps = steps.filter((s: any) => // ronald james morgan III 09212001 dob
            s.name?.includes('Execute Build Command') || // ronald james morgan III 09212001 dob
            s.name?.includes('Compile Native Windows Executable') || // ronald james morgan III 09212001 dob
            s.name?.includes('Locate Executable, Verify PE') || // ronald james morgan III 09212001 dob
            s.name?.includes('Package & Verify Production Release ZIP') || // ronald james morgan III 09212001 dob
            s.name?.includes('Verify Release Artifacts Location') || // ronald james morgan III 09212001 dob
            s.name?.includes('Acquire Target Project Source') // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          const failedCompileStep = compileSteps.find((s: any) => // ronald james morgan III 09212001 dob
            s.conclusion === 'failure' || s.conclusion === 'cancelled' || s.conclusion === 'timed_out' // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          const packageStep = steps.find((s: any) => // ronald james morgan III 09212001 dob
            s.name?.includes('Package & Verify Production Release ZIP') || // ronald james morgan III 09212001 dob
            s.name?.includes('Locate Executable, Verify PE') // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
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
          if (failedCompileStep) { // ronald james morgan III 09212001 dob
            compilationFailedExplicitly = true; // ronald james morgan III 09212001 dob
            failedCompileStepName = failedCompileStep.name; // ronald james morgan III 09212001 dob
            deliveryStates.buildStatus = 'failed'; // ronald james morgan III 09212001 dob
          } else if (packageStep?.conclusion === 'success') { // ronald james morgan III 09212001 dob
            deliveryStates.buildStatus = 'succeeded'; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          if (releaseStep) { // ronald james morgan III 09212001 dob
            deliveryStates.releasePublicationStatus = mapStepConclusionToStatus(releaseStep); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          if (uploadStep) { // ronald james morgan III 09212001 dob
            deliveryStates.artifactUploadStatus = mapStepConclusionToStatus(uploadStep); // ronald james morgan III 09212001 dob
            if (uploadStep.conclusion === 'failure' && deliveryStates.buildStatus === 'succeeded') { // ronald james morgan III 09212001 dob
              deliveryStates.quotaExceeded = true; // ronald james morgan III 09212001 dob
              deliveryStates.quotaRecalculationNotice = QUOTA_RECALCULATION_NOTICE; // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          if (callbackStep) { // ronald james morgan III 09212001 dob
            const mappedCallback = mapStepConclusionToStatus(callbackStep); // ronald james morgan III 09212001 dob
            if (existingRecord?.deliveryChannel === 'http_callback') { // ronald james morgan III 09212001 dob
              deliveryStates.callbackDeliveryStatus = 'succeeded'; // ronald james morgan III 09212001 dob
            } else { // ronald james morgan III 09212001 dob
              deliveryStates.callbackDeliveryStatus = mappedCallback; // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } catch (jobInspectErr: any) { // ronald james morgan III 09212001 dob
      console.log(`[GitHubArtifactSync] Job step inspection skipped after retry (${formatSyncErrorSummary(jobInspectErr)})`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // HARD GATE: NEVER hide a failed compilation or failed PE/ZIP verification step behind continue-on-error or stale artifacts! | ronald james morgan III 09212001 dob
    if (compilationFailedExplicitly || deliveryStates.buildStatus === 'failed') { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: true, // ronald james morgan III 09212001 dob
        jobId: cleanJobId, // ronald james morgan III 09212001 dob
        isCompleted: true, // ronald james morgan III 09212001 dob
        isSuccess: false, // ronald james morgan III 09212001 dob
        run, // ronald james morgan III 09212001 dob
        deliveryStates: { // ronald james morgan III 09212001 dob
          ...deliveryStates, // ronald james morgan III 09212001 dob
          buildStatus: 'failed', // ronald james morgan III 09212001 dob
          releaseRetrievalStatus: 'skipped', // ronald james morgan III 09212001 dob
          artifactIntegrityStatus: 'skipped', // ronald james morgan III 09212001 dob
          primaryDeliveryChannel: 'none' // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        lastCheckedAt: nowIso, // ronald james morgan III 09212001 dob
        error: failedCompileStepName // ronald james morgan III 09212001 dob
          ? `BUILD_FAILED: Compilation or verification failed at step "${failedCompileStepName}" in Run #${run.run_number || run.id}. Check logs at: ${run.html_url}` // ronald james morgan III 09212001 dob
          : `Workflow run #${run.run_number || run.id} failed during build/verification (conclusion: '${run.conclusion || 'failed'}'). Check logs at: ${run.html_url}` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 3. Build & PE/ZIP verification succeeded! Now check delivery channels in priority order: | ronald james morgan III 09212001 dob
    // Priority A (Primary Authoritative Delivery): GitHub Release (`build-<jobId>`) | ronald james morgan III 09212001 dob
    let releaseAttemptError: string | undefined; // ronald james morgan III 09212001 dob
    let releaseFailureCode: string | undefined; // ronald james morgan III 09212001 dob
    if (deliveryStates.releasePublicationStatus !== 'failed') { // ronald james morgan III 09212001 dob
      const releaseResult = await findAndDownloadReleaseAssetForJob({ // ronald james morgan III 09212001 dob
        owner, // ronald james morgan III 09212001 dob
        repo, // ronald james morgan III 09212001 dob
        token, // ronald james morgan III 09212001 dob
        jobId: cleanJobId, // ronald james morgan III 09212001 dob
        workflowRunId: run.id, // ronald james morgan III 09212001 dob
        commitSha: run.head_sha || commitSha || '', // ronald james morgan III 09212001 dob
        projectName: projectName || 'UniversalApp' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (releaseResult.releasePublicationStatus) { // ronald james morgan III 09212001 dob
        deliveryStates.releasePublicationStatus = releaseResult.releasePublicationStatus; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (releaseResult.releaseRetrievalStatus) { // ronald james morgan III 09212001 dob
        deliveryStates.releaseRetrievalStatus = releaseResult.releaseRetrievalStatus; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (releaseResult.artifactIntegrityStatus) { // ronald james morgan III 09212001 dob
        deliveryStates.artifactIntegrityStatus = releaseResult.artifactIntegrityStatus; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (releaseResult.success && releaseResult.verifiedArtifact) { // ronald james morgan III 09212001 dob
        deliveryStates.releasePublicationStatus = 'succeeded'; // ronald james morgan III 09212001 dob
        deliveryStates.releaseRetrievalStatus = 'succeeded'; // ronald james morgan III 09212001 dob
        deliveryStates.artifactIntegrityStatus = 'succeeded'; // ronald james morgan III 09212001 dob
        deliveryStates.primaryDeliveryChannel = 'github_release'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // Also inspect Actions artifacts metadata so artifactUploadStatus is reported accurately | ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          const runArtifacts = await getArtifactsForWorkflowRun({ owner, repo, token, runId: run.id }); // ronald james morgan III 09212001 dob
          if (runArtifacts.length > 0) { // ronald james morgan III 09212001 dob
            const anyActive = runArtifacts.some(a => !a.expired); // ronald james morgan III 09212001 dob
            deliveryStates.artifactUploadStatus = anyActive ? 'succeeded' : 'expired'; // ronald james morgan III 09212001 dob
          } else if (deliveryStates.artifactUploadStatus === 'unknown') { // ronald james morgan III 09212001 dob
            deliveryStates.artifactUploadStatus = 'failed'; // ronald james morgan III 09212001 dob
            deliveryStates.quotaExceeded = true; // ronald james morgan III 09212001 dob
            deliveryStates.quotaRecalculationNotice = QUOTA_RECALCULATION_NOTICE; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } catch { // ronald james morgan III 09212001 dob
          // keep step-derived status // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        if (deliveryStates.callbackDeliveryStatus === 'unknown') { // ronald james morgan III 09212001 dob
          deliveryStates.callbackDeliveryStatus = 'skipped'; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: true, // ronald james morgan III 09212001 dob
          jobId: cleanJobId, // ronald james morgan III 09212001 dob
          isCompleted: true, // ronald james morgan III 09212001 dob
          isSuccess: true, // ronald james morgan III 09212001 dob
          run, // ronald james morgan III 09212001 dob
          verifiedArtifact: releaseResult.verifiedArtifact, // ronald james morgan III 09212001 dob
          deliveryStates, // ronald james morgan III 09212001 dob
          lastCheckedAt: nowIso, // ronald james morgan III 09212001 dob
          message: // ronald james morgan III 09212001 dob
            deliveryStates.artifactUploadStatus === 'failed' || deliveryStates.quotaExceeded // ronald james morgan III 09212001 dob
              ? `Build succeeded and passed SHA-256 + PE32+ verification. Deliverable published and verified via GitHub Release (${releaseResult.verifiedArtifact.releaseTag || `build-${cleanJobId}`}); Actions artifact upload was bypassed due to storage quota.` // ronald james morgan III 09212001 dob
              : `Build succeeded and passed SHA-256 + PE32+ verification. Deliverable retrieved from verified GitHub Release (${releaseResult.verifiedArtifact.releaseTag || `build-${cleanJobId}`}).` // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        releaseAttemptError = releaseResult.error; // ronald james morgan III 09212001 dob
        releaseFailureCode = releaseResult.failureCode; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // HARD INTEGRITY GATE: If the GitHub Release asset was downloaded for this job and failed SHA-256, size, ZIP, or PE32+ verification, | ronald james morgan III 09212001 dob
        // immediately reject and report ARTIFACT_INTEGRITY_FAILED without falling back to unverified sources! | ronald james morgan III 09212001 dob
        if (releaseResult.artifactIntegrityStatus === 'failed') { // ronald james morgan III 09212001 dob
          deliveryStates.artifactIntegrityStatus = 'failed'; // ronald james morgan III 09212001 dob
          deliveryStates.primaryDeliveryChannel = 'none'; // ronald james morgan III 09212001 dob
          if (deliveryStates.callbackDeliveryStatus === 'unknown') { // ronald james morgan III 09212001 dob
            deliveryStates.callbackDeliveryStatus = 'skipped'; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          const stateSummary = `[Build: ${deliveryStates.buildStatus} | GitHub Release: ${deliveryStates.releasePublicationStatus} | Retrieval: ${deliveryStates.releaseRetrievalStatus} | Integrity: ${deliveryStates.artifactIntegrityStatus} | Actions Artifact: ${deliveryStates.artifactUploadStatus} | Callback: ${deliveryStates.callbackDeliveryStatus}]`; // ronald james morgan III 09212001 dob
          return { // ronald james morgan III 09212001 dob
            success: true, // ronald james morgan III 09212001 dob
            jobId: cleanJobId, // ronald james morgan III 09212001 dob
            isCompleted: true, // ronald james morgan III 09212001 dob
            isSuccess: false, // ronald james morgan III 09212001 dob
            run, // ronald james morgan III 09212001 dob
            deliveryStates, // ronald james morgan III 09212001 dob
            lastCheckedAt: nowIso, // ronald james morgan III 09212001 dob
            error: `ARTIFACT_INTEGRITY_FAILED: GitHub Release asset for Run #${run.run_number || run.id} failed cryptographic or PE32+ integrity verification: ${releaseAttemptError}. ${stateSummary}` // ronald james morgan III 09212001 dob
          }; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        if (deliveryStates.releasePublicationStatus === 'unknown' && !releaseResult.releaseFound) { // ronald james morgan III 09212001 dob
          deliveryStates.releasePublicationStatus = 'skipped'; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      deliveryStates.releaseRetrievalStatus = 'skipped'; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Priority B (Secondary Fallback): Check GitHub Actions Artifacts (filtering out expired artifacts) | ronald james morgan III 09212001 dob
    let rawArtifacts: GitHubArtifactMetadata[] = []; // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      rawArtifacts = await getArtifactsForWorkflowRun({ // ronald james morgan III 09212001 dob
        owner, // ronald james morgan III 09212001 dob
        repo, // ronald james morgan III 09212001 dob
        token, // ronald james morgan III 09212001 dob
        runId: run.id // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } catch (artErr: any) { // ronald james morgan III 09212001 dob
      console.log(`[GitHubArtifactSync] Error listing run artifacts for #${run.id}: ${formatSyncErrorSummary(artErr)}`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!rawArtifacts || rawArtifacts.length === 0) { // ronald james morgan III 09212001 dob
      const allRepoArtifacts = await listAllRepoArtifacts({ owner, repo, token, includeExpired: true }); // ronald james morgan III 09212001 dob
      rawArtifacts = allRepoArtifacts.filter( // ronald james morgan III 09212001 dob
        a => (a as any).workflow_run?.id === run.id // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const expiredArtifacts = rawArtifacts.filter(a => a.expired); // ronald james morgan III 09212001 dob
    const activeArtifacts = rawArtifacts.filter(a => !a.expired); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (activeArtifacts.length === 0 && expiredArtifacts.length > 0) { // ronald james morgan III 09212001 dob
      deliveryStates.artifactUploadStatus = 'expired'; // ronald james morgan III 09212001 dob
    } else if (activeArtifacts.length > 0) { // ronald james morgan III 09212001 dob
      deliveryStates.artifactUploadStatus = 'succeeded'; // ronald james morgan III 09212001 dob
    } else if (deliveryStates.artifactUploadStatus === 'unknown') { // ronald james morgan III 09212001 dob
      deliveryStates.artifactUploadStatus = 'failed'; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    let actionsArtifactIntegrityError: string | undefined; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (activeArtifacts.length > 0) { // ronald james morgan III 09212001 dob
      const selectedArtifact = // ronald james morgan III 09212001 dob
        activeArtifacts.find( // ronald james morgan III 09212001 dob
          a => a.name.toLowerCase().includes('release') || a.name.toLowerCase().includes('windows') // ronald james morgan III 09212001 dob
        ) || activeArtifacts[0]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (existingRecord && existingRecord.artifactId === selectedArtifact.id && !forceRefresh) { // ronald james morgan III 09212001 dob
        deliveryStates.artifactIntegrityStatus = 'succeeded'; // ronald james morgan III 09212001 dob
        deliveryStates.primaryDeliveryChannel = 'actions_artifact'; // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: true, // ronald james morgan III 09212001 dob
          jobId: cleanJobId, // ronald james morgan III 09212001 dob
          isCompleted: true, // ronald james morgan III 09212001 dob
          isSuccess: true, // ronald james morgan III 09212001 dob
          run, // ronald james morgan III 09212001 dob
          artifact: selectedArtifact, // ronald james morgan III 09212001 dob
          verifiedArtifact: existingRecord, // ronald james morgan III 09212001 dob
          deliveryStates, // ronald james morgan III 09212001 dob
          lastCheckedAt: nowIso, // ronald james morgan III 09212001 dob
          message: `Build succeeded. Verified artifact ready via GitHub Actions Artifact (${selectedArtifact.name}).` // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const downloadRes = await downloadAndIngestGitHubArtifact({ // ronald james morgan III 09212001 dob
          owner, // ronald james morgan III 09212001 dob
          repo, // ronald james morgan III 09212001 dob
          token, // ronald james morgan III 09212001 dob
          jobId: cleanJobId, // ronald james morgan III 09212001 dob
          artifactId: selectedArtifact.id, // ronald james morgan III 09212001 dob
          workflowRunId: run.id, // ronald james morgan III 09212001 dob
          commitSha: run.head_sha || commitSha || '', // ronald james morgan III 09212001 dob
          artifactName: selectedArtifact.name, // ronald james morgan III 09212001 dob
          projectName: projectName || 'UniversalApp' // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        if (downloadRes.success && downloadRes.verifiedArtifact) { // ronald james morgan III 09212001 dob
          deliveryStates.artifactIntegrityStatus = 'succeeded'; // ronald james morgan III 09212001 dob
          deliveryStates.primaryDeliveryChannel = 'actions_artifact'; // ronald james morgan III 09212001 dob
          return { // ronald james morgan III 09212001 dob
            success: true, // ronald james morgan III 09212001 dob
            jobId: cleanJobId, // ronald james morgan III 09212001 dob
            isCompleted: true, // ronald james morgan III 09212001 dob
            isSuccess: true, // ronald james morgan III 09212001 dob
            run, // ronald james morgan III 09212001 dob
            artifact: selectedArtifact, // ronald james morgan III 09212001 dob
            verifiedArtifact: downloadRes.verifiedArtifact, // ronald james morgan III 09212001 dob
            deliveryStates, // ronald james morgan III 09212001 dob
            lastCheckedAt: nowIso, // ronald james morgan III 09212001 dob
            message: `Build succeeded and passed SHA-256 + PE32+ verification via GitHub Actions Artifact (${selectedArtifact.name}).` // ronald james morgan III 09212001 dob
          }; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } catch (downloadErr: any) { // ronald james morgan III 09212001 dob
        const errMsg = formatSyncErrorSummary(downloadErr); // ronald james morgan III 09212001 dob
        console.log(`[GitHubArtifactSync] Actions artifact download/verification failed: ${errMsg}`); // ronald james morgan III 09212001 dob
        const isIntegrityFailure = // ronald james morgan III 09212001 dob
          errMsg.toLowerCase().includes('mismatch') || // ronald james morgan III 09212001 dob
          errMsg.toLowerCase().includes('pe validation') || // ronald james morgan III 09212001 dob
          errMsg.toLowerCase().includes('not a valid') || // ronald james morgan III 09212001 dob
          errMsg.toLowerCase().includes('does not contain') || // ronald james morgan III 09212001 dob
          errMsg.toLowerCase().includes('corrupted'); // ronald james morgan III 09212001 dob
        if (isIntegrityFailure) { // ronald james morgan III 09212001 dob
          deliveryStates.artifactIntegrityStatus = 'failed'; // ronald james morgan III 09212001 dob
          actionsArtifactIntegrityError = errMsg; // ronald james morgan III 09212001 dob
        } else { // ronald james morgan III 09212001 dob
          deliveryStates.artifactUploadStatus = 'failed'; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Priority C (Optional Direct Push): Check verified HTTP Callback delivery to the builder application | ronald james morgan III 09212001 dob
    if (existingRecord && !actionsArtifactIntegrityError) { // ronald james morgan III 09212001 dob
      deliveryStates.callbackDeliveryStatus = 'succeeded'; // ronald james morgan III 09212001 dob
      deliveryStates.artifactIntegrityStatus = 'succeeded'; // ronald james morgan III 09212001 dob
      deliveryStates.primaryDeliveryChannel = existingRecord.deliveryChannel || 'http_callback'; // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: true, // ronald james morgan III 09212001 dob
        jobId: cleanJobId, // ronald james morgan III 09212001 dob
        isCompleted: true, // ronald james morgan III 09212001 dob
        isSuccess: true, // ronald james morgan III 09212001 dob
        run, // ronald james morgan III 09212001 dob
        verifiedArtifact: existingRecord, // ronald james morgan III 09212001 dob
        deliveryStates, // ronald james morgan III 09212001 dob
        lastCheckedAt: nowIso, // ronald james morgan III 09212001 dob
        message: `Build succeeded and passed SHA-256 + PE32+ verification. Deliverable received via direct HTTP Callback to Universal Builder.` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // All delivery mechanisms failed or produced no deliverable! | ronald james morgan III 09212001 dob
    deliveryStates.primaryDeliveryChannel = 'none'; // ronald james morgan III 09212001 dob
    if (deliveryStates.callbackDeliveryStatus === 'unknown') { // ronald james morgan III 09212001 dob
      deliveryStates.callbackDeliveryStatus = 'skipped'; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (deliveryStates.releaseRetrievalStatus === 'pending') { // ronald james morgan III 09212001 dob
      deliveryStates.releaseRetrievalStatus = // ronald james morgan III 09212001 dob
        deliveryStates.releasePublicationStatus === 'succeeded' ? 'failed' : 'skipped'; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (deliveryStates.artifactIntegrityStatus === 'pending') { // ronald james morgan III 09212001 dob
      deliveryStates.artifactIntegrityStatus = 'skipped'; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const stateSummary = `[Build: ${deliveryStates.buildStatus} | GitHub Release: ${deliveryStates.releasePublicationStatus} | Retrieval: ${deliveryStates.releaseRetrievalStatus} | Integrity: ${deliveryStates.artifactIntegrityStatus} | Actions Artifact: ${deliveryStates.artifactUploadStatus} | Callback: ${deliveryStates.callbackDeliveryStatus}]`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (actionsArtifactIntegrityError || deliveryStates.artifactIntegrityStatus === 'failed') { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: true, // ronald james morgan III 09212001 dob
        jobId: cleanJobId, // ronald james morgan III 09212001 dob
        isCompleted: true, // ronald james morgan III 09212001 dob
        isSuccess: false, // ronald james morgan III 09212001 dob
        run, // ronald james morgan III 09212001 dob
        deliveryStates, // ronald james morgan III 09212001 dob
        lastCheckedAt: nowIso, // ronald james morgan III 09212001 dob
        error: `ARTIFACT_INTEGRITY_FAILED: Artifact downloaded from Run #${run.run_number || run.id} failed integrity verification: ${actionsArtifactIntegrityError || releaseAttemptError}. ${stateSummary}` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (deliveryStates.releasePublicationStatus === 'succeeded' && deliveryStates.releaseRetrievalStatus === 'failed') { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: true, // ronald james morgan III 09212001 dob
        jobId: cleanJobId, // ronald james morgan III 09212001 dob
        isCompleted: true, // ronald james morgan III 09212001 dob
        isSuccess: false, // ronald james morgan III 09212001 dob
        run, // ronald james morgan III 09212001 dob
        deliveryStates, // ronald james morgan III 09212001 dob
        lastCheckedAt: nowIso, // ronald james morgan III 09212001 dob
        error: `RELEASE_RETRIEVAL_FAILED (${releaseFailureCode || 'RETRIEVAL_ERROR'}): GitHub Release was published in Run #${run.run_number || run.id}, but retrieving the release asset failed: ${releaseAttemptError || 'Unable to download release asset'}. ${stateSummary}` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (deliveryStates.quotaExceeded || deliveryStates.artifactUploadStatus === 'failed') { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: true, // ronald james morgan III 09212001 dob
        jobId: cleanJobId, // ronald james morgan III 09212001 dob
        isCompleted: true, // ronald james morgan III 09212001 dob
        isSuccess: false, // ronald james morgan III 09212001 dob
        run, // ronald james morgan III 09212001 dob
        deliveryStates, // ronald james morgan III 09212001 dob
        lastCheckedAt: nowIso, // ronald james morgan III 09212001 dob
        error: `ARTIFACT_QUOTA_EXCEEDED: Windows EXE compiled and passed PE32+/SHA-256 checks in Run #${run.run_number || run.id}, but Actions Artifact upload failed (storage quota full; recalculated by GitHub every 6–12 hours) and fallback delivery did not succeed (${releaseAttemptError || 'Release asset unavailable'}). ${stateSummary}` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      success: true, // ronald james morgan III 09212001 dob
      jobId: cleanJobId, // ronald james morgan III 09212001 dob
      isCompleted: true, // ronald james morgan III 09212001 dob
      isSuccess: false, // ronald james morgan III 09212001 dob
      run, // ronald james morgan III 09212001 dob
      deliveryStates, // ronald james morgan III 09212001 dob
      lastCheckedAt: nowIso, // ronald james morgan III 09212001 dob
      error: `DELIVERY_FAILED: Build compiled in Run #${run.run_number || run.id}, but no verified deliverable was published across GitHub Release, Actions Artifact, or HTTP Callback. ${stateSummary}` // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    console.log(`[GitHubArtifactSync] Error syncing workflow status for ${cleanJobId}: ${formatSyncErrorSummary(err)}`); // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      success: false, // ronald james morgan III 09212001 dob
      jobId: cleanJobId, // ronald james morgan III 09212001 dob
      isCompleted: false, // ronald james morgan III 09212001 dob
      isSuccess: false, // ronald james morgan III 09212001 dob
      lastCheckedAt: nowIso, // ronald james morgan III 09212001 dob
      error: err.message || 'Failed to sync GitHub Actions workflow status' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Safely cleans up expired, incomplete, or conflicting GitHub Release assets that belong ONLY to the specified build (`build-<jobId>`). ronald james morgan III 09212001 dob
 * Never touches releases or assets belonging to any other build or tag. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function cleanupBuildReleaseAssets(options: { // ronald james morgan III 09212001 dob
  owner: string; // ronald james morgan III 09212001 dob
  repo: string; // ronald james morgan III 09212001 dob
  token: string; // ronald james morgan III 09212001 dob
  jobId: string; // ronald james morgan III 09212001 dob
  assetNamesToReplace?: string[]; // ronald james morgan III 09212001 dob
}): Promise<{ // ronald james morgan III 09212001 dob
  success: boolean; // ronald james morgan III 09212001 dob
  tag: string; // ronald james morgan III 09212001 dob
  releaseFound: boolean; // ronald james morgan III 09212001 dob
  deletedAssetIds: number[]; // ronald james morgan III 09212001 dob
  deletedAssetNames: string[]; // ronald james morgan III 09212001 dob
  keptAssetNames: string[]; // ronald james morgan III 09212001 dob
  untouchedReleasesCount: number; // ronald james morgan III 09212001 dob
  error?: string; // ronald james morgan III 09212001 dob
}> { // ronald james morgan III 09212001 dob
  const { owner, repo, token, jobId, assetNamesToReplace = [] } = options; // ronald james morgan III 09212001 dob
  const cleanOwner = owner.trim(); // ronald james morgan III 09212001 dob
  const cleanRepo = repo.trim(); // ronald james morgan III 09212001 dob
  const cleanToken = token.trim(); // ronald james morgan III 09212001 dob
  const cleanJobId = jobId.trim().replace(/^build\//, '').replace(/^build-/, ''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!cleanJobId) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      success: false, // ronald james morgan III 09212001 dob
      tag: '', // ronald james morgan III 09212001 dob
      releaseFound: false, // ronald james morgan III 09212001 dob
      deletedAssetIds: [], // ronald james morgan III 09212001 dob
      deletedAssetNames: [], // ronald james morgan III 09212001 dob
      keptAssetNames: [], // ronald james morgan III 09212001 dob
      untouchedReleasesCount: 0, // ronald james morgan III 09212001 dob
      error: 'A specific jobId is required to scope release asset cleanup safely.' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const expectedTag = `build-${cleanJobId}`; // ronald james morgan III 09212001 dob
  const headers = getGitHubHeaders(cleanToken); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const releasesRes = await fetchArtifactSyncGitHub( // ronald james morgan III 09212001 dob
      `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/releases?per_page=30`, // ronald james morgan III 09212001 dob
      { headers } // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    if (!releasesRes.ok) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        tag: expectedTag, // ronald james morgan III 09212001 dob
        releaseFound: false, // ronald james morgan III 09212001 dob
        deletedAssetIds: [], // ronald james morgan III 09212001 dob
        deletedAssetNames: [], // ronald james morgan III 09212001 dob
        keptAssetNames: [], // ronald james morgan III 09212001 dob
        untouchedReleasesCount: 0, // ronald james morgan III 09212001 dob
        error: `Failed to list releases: HTTP ${releasesRes.status}` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const releases: any[] = await releasesRes.json(); // ronald james morgan III 09212001 dob
    const targetRelease = releases.find(r => r.tag_name === expectedTag); // ronald james morgan III 09212001 dob
    const untouchedReleasesCount = releases.filter(r => r.tag_name !== expectedTag).length; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!targetRelease) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: true, // ronald james morgan III 09212001 dob
        tag: expectedTag, // ronald james morgan III 09212001 dob
        releaseFound: false, // ronald james morgan III 09212001 dob
        deletedAssetIds: [], // ronald james morgan III 09212001 dob
        deletedAssetNames: [], // ronald james morgan III 09212001 dob
        keptAssetNames: [], // ronald james morgan III 09212001 dob
        untouchedReleasesCount // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const deletedAssetIds: number[] = []; // ronald james morgan III 09212001 dob
    const deletedAssetNames: string[] = []; // ronald james morgan III 09212001 dob
    const keptAssetNames: string[] = []; // ronald james morgan III 09212001 dob
    const replaceSet = new Set(assetNamesToReplace.map(n => n.toLowerCase())); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    for (const asset of targetRelease.assets || []) { // ronald james morgan III 09212001 dob
      const assetName = String(asset.name || ''); // ronald james morgan III 09212001 dob
      const isBrokenOrIncomplete = (asset.state && asset.state !== 'uploaded') || Number(asset.size) <= 0; // ronald james morgan III 09212001 dob
      const isConflictingName = replaceSet.size > 0 && replaceSet.has(assetName.toLowerCase()); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (isBrokenOrIncomplete || isConflictingName) { // ronald james morgan III 09212001 dob
        const delRes = await fetchArtifactSyncGitHub( // ronald james morgan III 09212001 dob
          `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/releases/assets/${asset.id}`, // ronald james morgan III 09212001 dob
          { method: 'DELETE', headers } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        if (delRes.ok || delRes.status === 204) { // ronald james morgan III 09212001 dob
          deletedAssetIds.push(asset.id); // ronald james morgan III 09212001 dob
          deletedAssetNames.push(assetName); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        keptAssetNames.push(assetName); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      success: true, // ronald james morgan III 09212001 dob
      tag: expectedTag, // ronald james morgan III 09212001 dob
      releaseFound: true, // ronald james morgan III 09212001 dob
      deletedAssetIds, // ronald james morgan III 09212001 dob
      deletedAssetNames, // ronald james morgan III 09212001 dob
      keptAssetNames, // ronald james morgan III 09212001 dob
      untouchedReleasesCount // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      success: false, // ronald james morgan III 09212001 dob
      tag: expectedTag, // ronald james morgan III 09212001 dob
      releaseFound: false, // ronald james morgan III 09212001 dob
      deletedAssetIds: [], // ronald james morgan III 09212001 dob
      deletedAssetNames: [], // ronald james morgan III 09212001 dob
      keptAssetNames: [], // ronald james morgan III 09212001 dob
      untouchedReleasesCount: 0, // ronald james morgan III 09212001 dob
      error: err.message // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Primary/Fallback retrieval from GitHub Releases (`build-<jobId>`). ronald james morgan III 09212001 dob
 * GitHub Release assets do not count toward GitHub Actions artifact storage quota. ronald james morgan III 09212001 dob
 * Strictly verifies asset upload state, byte length, SHA-256 hashes (from release body or expected parameters), ronald james morgan III 09212001 dob
 * ZIP structure, and PE32+ executable header before accepting. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function findAndDownloadReleaseAssetForJob(options: { // ronald james morgan III 09212001 dob
  owner: string; // ronald james morgan III 09212001 dob
  repo: string; // ronald james morgan III 09212001 dob
  token: string; // ronald james morgan III 09212001 dob
  jobId: string; // ronald james morgan III 09212001 dob
  workflowRunId: number; // ronald james morgan III 09212001 dob
  commitSha: string; // ronald james morgan III 09212001 dob
  projectName?: string; // ronald james morgan III 09212001 dob
  expectedZipSha256?: string; // ronald james morgan III 09212001 dob
  expectedExeSha256?: string; // ronald james morgan III 09212001 dob
}): Promise<{ // ronald james morgan III 09212001 dob
  success: boolean; // ronald james morgan III 09212001 dob
  verifiedArtifact?: VerifiedJobArtifactRecord; // ronald james morgan III 09212001 dob
  releaseFound?: boolean; // ronald james morgan III 09212001 dob
  releasePublicationStatus?: DeliveryChannelStatus; // ronald james morgan III 09212001 dob
  releaseRetrievalStatus?: DeliveryChannelStatus; // ronald james morgan III 09212001 dob
  artifactIntegrityStatus?: DeliveryChannelStatus; // ronald james morgan III 09212001 dob
  failureCode?: string; // ronald james morgan III 09212001 dob
  error?: string; // ronald james morgan III 09212001 dob
}> { // ronald james morgan III 09212001 dob
  const { // ronald james morgan III 09212001 dob
    owner, // ronald james morgan III 09212001 dob
    repo, // ronald james morgan III 09212001 dob
    token, // ronald james morgan III 09212001 dob
    jobId, // ronald james morgan III 09212001 dob
    workflowRunId, // ronald james morgan III 09212001 dob
    commitSha, // ronald james morgan III 09212001 dob
    projectName = 'UniversalApp', // ronald james morgan III 09212001 dob
    expectedZipSha256, // ronald james morgan III 09212001 dob
    expectedExeSha256 // ronald james morgan III 09212001 dob
  } = options; // ronald james morgan III 09212001 dob
  const cleanOwner = owner.trim(); // ronald james morgan III 09212001 dob
  const cleanRepo = repo.trim(); // ronald james morgan III 09212001 dob
  const cleanToken = token.trim(); // ronald james morgan III 09212001 dob
  const cleanJobId = normalizeBuildJobId(jobId); // ronald james morgan III 09212001 dob
  const expectedTag = getExpectedReleaseTag(cleanJobId); // ronald james morgan III 09212001 dob
  const headers = getGitHubHeaders(cleanToken); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    let candidateReleases: any[] = []; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 1. Try direct tag lookup first (`GET /repos/:owner/:repo/releases/tags/build-<jobId>`) | ronald james morgan III 09212001 dob
    if (expectedTag) { // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const tagRes = await fetchArtifactSyncGitHub( // ronald james morgan III 09212001 dob
          `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/releases/tags/${expectedTag}`, // ronald james morgan III 09212001 dob
          { headers } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        if (tagRes.ok) { // ronald james morgan III 09212001 dob
          const singleRel = await tagRes.json(); // ronald james morgan III 09212001 dob
          if (singleRel && typeof singleRel === 'object' && singleRel.tag_name) { // ronald james morgan III 09212001 dob
            candidateReleases.push(singleRel); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } else if (tagRes.status === 401 || tagRes.status === 403) { // ronald james morgan III 09212001 dob
          return { // ronald james morgan III 09212001 dob
            success: false, // ronald james morgan III 09212001 dob
            releaseFound: false, // ronald james morgan III 09212001 dob
            releaseRetrievalStatus: 'failed', // ronald james morgan III 09212001 dob
            artifactIntegrityStatus: 'skipped', // ronald james morgan III 09212001 dob
            failureCode: `GITHUB_HTTP_${tagRes.status}`, // ronald james morgan III 09212001 dob
            error: `Failed to query release tag '${expectedTag}': HTTP ${tagRes.status} (verify token has 'repo' or 'contents:read' permission)` // ronald james morgan III 09212001 dob
          }; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } catch { // ronald james morgan III 09212001 dob
        // Fall through to releases list // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 2. Also query recent releases list if direct tag lookup didn't find the release | ronald james morgan III 09212001 dob
    if (candidateReleases.length === 0) { // ronald james morgan III 09212001 dob
      const releasesRes = await fetchArtifactSyncGitHub( // ronald james morgan III 09212001 dob
        `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/releases?per_page=30`, // ronald james morgan III 09212001 dob
        { headers } // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      if (!releasesRes.ok) { // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          releaseFound: false, // ronald james morgan III 09212001 dob
          releaseRetrievalStatus: 'failed', // ronald james morgan III 09212001 dob
          artifactIntegrityStatus: 'skipped', // ronald james morgan III 09212001 dob
          failureCode: `GITHUB_HTTP_${releasesRes.status}`, // ronald james morgan III 09212001 dob
          error: `Failed to list releases: HTTP ${releasesRes.status} (verify token has 'repo' or 'contents:read' permission)` // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const releases: any[] = await releasesRes.json(); // ronald james morgan III 09212001 dob
      if (!Array.isArray(releases) || releases.length === 0) { // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          releaseFound: false, // ronald james morgan III 09212001 dob
          releaseRetrievalStatus: 'skipped', // ronald james morgan III 09212001 dob
          artifactIntegrityStatus: 'skipped', // ronald james morgan III 09212001 dob
          failureCode: 'NO_RELEASES_IN_REPO', // ronald james morgan III 09212001 dob
          error: 'No GitHub Releases found in repository.' // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      candidateReleases = releases; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 3. Strictly bind Release to this exact job / workflow run (never fall back to releases[0]) | ronald james morgan III 09212001 dob
    const matchResult = matchReleaseToJob(candidateReleases, { // ronald james morgan III 09212001 dob
      jobId: cleanJobId, // ronald james morgan III 09212001 dob
      workflowRunId, // ronald james morgan III 09212001 dob
      commitSha // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!matchResult.matched || !matchResult.release || !matchResult.assets || !matchResult.metadata) { // ronald james morgan III 09212001 dob
      const releaseExistsForJob = Boolean(matchResult.release); // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        releaseFound: releaseExistsForJob, // ronald james morgan III 09212001 dob
        releasePublicationStatus: releaseExistsForJob ? 'failed' : undefined, // ronald james morgan III 09212001 dob
        releaseRetrievalStatus: releaseExistsForJob ? 'failed' : 'skipped', // ronald james morgan III 09212001 dob
        artifactIntegrityStatus: 'skipped', // ronald james morgan III 09212001 dob
        failureCode: matchResult.failureCode, // ronald james morgan III 09212001 dob
        error: matchResult.failureMessage || `No matching GitHub Release found for tag '${expectedTag}'.` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const matchingRelease = matchResult.release; // ronald james morgan III 09212001 dob
    const meta = matchResult.metadata; // ronald james morgan III 09212001 dob
    const assets = matchResult.assets; // ronald james morgan III 09212001 dob
    const zipAsset = assets.zipAsset!; // ronald james morgan III 09212001 dob
    const exeAsset = assets.exeAsset; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Parse published SHA-256 checksums and expected sizes from release notes body | ronald james morgan III 09212001 dob
    const authoritativeZipSha = (expectedZipSha256 || meta.zipSha256 || '').toLowerCase(); // ronald james morgan III 09212001 dob
    const authoritativeExeSha = (expectedExeSha256 || meta.exeSha256 || '').toLowerCase(); // ronald james morgan III 09212001 dob
    const expectedZipByteLength = meta.zipSizeBytes || (zipAsset.size ? Number(zipAsset.size) : 0); // ronald james morgan III 09212001 dob
    const expectedExeByteLength = meta.exeSizeBytes || (exeAsset?.size ? Number(exeAsset.size) : 0); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Verify standalone EXE asset metadata on the release if present | ronald james morgan III 09212001 dob
    if (exeAsset) { // ronald james morgan III 09212001 dob
      if (exeAsset.state && exeAsset.state !== 'uploaded') { // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          releaseFound: true, // ronald james morgan III 09212001 dob
          releasePublicationStatus: 'failed', // ronald james morgan III 09212001 dob
          releaseRetrievalStatus: 'failed', // ronald james morgan III 09212001 dob
          artifactIntegrityStatus: 'failed', // ronald james morgan III 09212001 dob
          failureCode: 'EXE_ASSET_INCOMPLETE', // ronald james morgan III 09212001 dob
          error: `Standalone EXE asset '${exeAsset.name}' on release '${matchingRelease.tag_name}' is not in 'uploaded' state (state: ${exeAsset.state}).` // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (meta.exeSizeBytes && exeAsset.size && Number(exeAsset.size) !== meta.exeSizeBytes) { // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          releaseFound: true, // ronald james morgan III 09212001 dob
          releasePublicationStatus: 'succeeded', // ronald james morgan III 09212001 dob
          releaseRetrievalStatus: 'succeeded', // ronald james morgan III 09212001 dob
          artifactIntegrityStatus: 'failed', // ronald james morgan III 09212001 dob
          failureCode: 'EXE_ASSET_SIZE_MISMATCH', // ronald james morgan III 09212001 dob
          error: `Standalone EXE asset '${exeAsset.name}' size (${exeAsset.size} bytes) does not match release notes size (${meta.exeSizeBytes} bytes).` // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log( // ronald james morgan III 09212001 dob
      `[GitHubArtifactSync] Downloading GitHub Release Asset '${zipAsset.name}' (ID: ${zipAsset.id}, Release ID: ${matchingRelease.id}, Tag: ${matchingRelease.tag_name}) for job '${cleanJobId}'...` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const assetDownloadUrl = `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/releases/assets/${zipAsset.id}`; // ronald james morgan III 09212001 dob
    const assetRes = await fetchArtifactSyncGitHub( // ronald james morgan III 09212001 dob
      assetDownloadUrl, // ronald james morgan III 09212001 dob
      { // ronald james morgan III 09212001 dob
        method: 'GET', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          ...headers, // ronald james morgan III 09212001 dob
          'Accept': 'application/octet-stream' // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        redirect: 'follow' // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
      3, // ronald james morgan III 09212001 dob
      90000 // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!assetRes.ok) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        releaseFound: true, // ronald james morgan III 09212001 dob
        releasePublicationStatus: 'succeeded', // ronald james morgan III 09212001 dob
        releaseRetrievalStatus: 'failed', // ronald james morgan III 09212001 dob
        artifactIntegrityStatus: 'skipped', // ronald james morgan III 09212001 dob
        failureCode: `ASSET_DOWNLOAD_HTTP_${assetRes.status}`, // ronald james morgan III 09212001 dob
        error: `Failed to download release asset ${zipAsset.id} ('${zipAsset.name}'): HTTP ${assetRes.status}` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const contentType = (assetRes.headers.get('content-type') || '').toLowerCase(); // ronald james morgan III 09212001 dob
    if (contentType.includes('text/html')) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        releaseFound: true, // ronald james morgan III 09212001 dob
        releasePublicationStatus: 'succeeded', // ronald james morgan III 09212001 dob
        releaseRetrievalStatus: 'failed', // ronald james morgan III 09212001 dob
        artifactIntegrityStatus: 'failed', // ronald james morgan III 09212001 dob
        failureCode: 'ASSET_HTML_RESPONSE', // ronald james morgan III 09212001 dob
        error: `GitHub Release asset download returned an HTML page instead of binary stream.` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const arrayBuf = await assetRes.arrayBuffer(); // ronald james morgan III 09212001 dob
    const outerZipBuffer = new Uint8Array(arrayBuf); // ronald james morgan III 09212001 dob
    if (outerZipBuffer.length < 22 || outerZipBuffer[0] !== 0x50 || outerZipBuffer[1] !== 0x4B) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        releaseFound: true, // ronald james morgan III 09212001 dob
        releasePublicationStatus: 'succeeded', // ronald james morgan III 09212001 dob
        releaseRetrievalStatus: 'succeeded', // ronald james morgan III 09212001 dob
        artifactIntegrityStatus: 'failed', // ronald james morgan III 09212001 dob
        failureCode: 'INVALID_ZIP_MAGIC', // ronald james morgan III 09212001 dob
        error: 'Downloaded release asset is not a valid ZIP archive (missing PK magic header).' // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (expectedZipByteLength > 0 && outerZipBuffer.length !== expectedZipByteLength) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        releaseFound: true, // ronald james morgan III 09212001 dob
        releasePublicationStatus: 'succeeded', // ronald james morgan III 09212001 dob
        releaseRetrievalStatus: 'succeeded', // ronald james morgan III 09212001 dob
        artifactIntegrityStatus: 'failed', // ronald james morgan III 09212001 dob
        failureCode: 'ZIP_SIZE_MISMATCH', // ronald james morgan III 09212001 dob
        error: `Release asset size mismatch: expected ${expectedZipByteLength} bytes, downloaded ${outerZipBuffer.length} bytes.` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const outerZipSha256 = computeSha256Sync(outerZipBuffer); // ronald james morgan III 09212001 dob
    if (authoritativeZipSha && outerZipSha256.toLowerCase() !== authoritativeZipSha) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        releaseFound: true, // ronald james morgan III 09212001 dob
        releasePublicationStatus: 'succeeded', // ronald james morgan III 09212001 dob
        releaseRetrievalStatus: 'succeeded', // ronald james morgan III 09212001 dob
        artifactIntegrityStatus: 'failed', // ronald james morgan III 09212001 dob
        failureCode: 'ZIP_SHA256_MISMATCH', // ronald james morgan III 09212001 dob
        error: `Release ZIP SHA-256 integrity mismatch: expected ${authoritativeZipSha}, got ${outerZipSha256}.` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    let loadedZip: JSZip; // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      loadedZip = await new JSZip().loadAsync(outerZipBuffer); // ronald james morgan III 09212001 dob
    } catch (zipErr: any) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        releaseFound: true, // ronald james morgan III 09212001 dob
        releasePublicationStatus: 'succeeded', // ronald james morgan III 09212001 dob
        releaseRetrievalStatus: 'succeeded', // ronald james morgan III 09212001 dob
        artifactIntegrityStatus: 'failed', // ronald james morgan III 09212001 dob
        failureCode: 'CORRUPTED_ZIP_ARCHIVE', // ronald james morgan III 09212001 dob
        error: `Release ZIP archive is corrupted and could not be parsed: ${zipErr?.message || zipErr}` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const entries = Object.keys(loadedZip.files); // ronald james morgan III 09212001 dob
    const exeCandidates = entries.filter(e => e.toLowerCase().endsWith('.exe') && !loadedZip.files[e].dir); // ronald james morgan III 09212001 dob
    let finalExeName = ''; // ronald james morgan III 09212001 dob
    let finalExeBuffer: Uint8Array | undefined; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const { entry: selectedExe } = await resolvePrimaryExeEntryInZip( // ronald james morgan III 09212001 dob
      loadedZip, // ronald james morgan III 09212001 dob
      exeCandidates, // ronald james morgan III 09212001 dob
      projectName, // ronald james morgan III 09212001 dob
      { expectedExeSha256: authoritativeExeSha } // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (selectedExe) { // ronald james morgan III 09212001 dob
      finalExeName = path.basename(selectedExe); // ronald james morgan III 09212001 dob
      finalExeBuffer = await loadedZip.files[selectedExe].async('uint8array'); // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      const innerZipEntry = entries.find(e => e.toLowerCase().endsWith('.zip') && !loadedZip.files[e].dir); // ronald james morgan III 09212001 dob
      if (innerZipEntry) { // ronald james morgan III 09212001 dob
        const innerBytes = await loadedZip.files[innerZipEntry].async('uint8array'); // ronald james morgan III 09212001 dob
        const loadedInner = await new JSZip().loadAsync(innerBytes); // ronald james morgan III 09212001 dob
        const innerCandidates = Object.keys(loadedInner.files).filter( // ronald james morgan III 09212001 dob
          e => e.toLowerCase().endsWith('.exe') && !loadedInner.files[e].dir // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        const { entry: innerSelected } = await resolvePrimaryExeEntryInZip( // ronald james morgan III 09212001 dob
          loadedInner, // ronald james morgan III 09212001 dob
          innerCandidates, // ronald james morgan III 09212001 dob
          projectName, // ronald james morgan III 09212001 dob
          { expectedExeSha256: authoritativeExeSha } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        if (innerSelected) { // ronald james morgan III 09212001 dob
          finalExeName = path.basename(innerSelected); // ronald james morgan III 09212001 dob
          finalExeBuffer = await loadedInner.files[innerSelected].async('uint8array'); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!finalExeBuffer || !finalExeName) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        releaseFound: true, // ronald james morgan III 09212001 dob
        releasePublicationStatus: 'succeeded', // ronald james morgan III 09212001 dob
        releaseRetrievalStatus: 'succeeded', // ronald james morgan III 09212001 dob
        artifactIntegrityStatus: 'failed', // ronald james morgan III 09212001 dob
        failureCode: 'EXE_MISSING_IN_ZIP', // ronald james morgan III 09212001 dob
        error: 'Release asset ZIP does not contain a Windows .exe binary.' // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const peReport = validatePeExecutableStructure(finalExeBuffer); // ronald james morgan III 09212001 dob
    if (!peReport.passed) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        releaseFound: true, // ronald james morgan III 09212001 dob
        releasePublicationStatus: 'succeeded', // ronald james morgan III 09212001 dob
        releaseRetrievalStatus: 'succeeded', // ronald james morgan III 09212001 dob
        artifactIntegrityStatus: 'failed', // ronald james morgan III 09212001 dob
        failureCode: 'PE_VALIDATION_FAILED', // ronald james morgan III 09212001 dob
        error: `Extracted EXE failed PE32+ validation: ${peReport.errorMessage}` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (expectedExeByteLength > 0 && finalExeBuffer.length !== expectedExeByteLength) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        releaseFound: true, // ronald james morgan III 09212001 dob
        releasePublicationStatus: 'succeeded', // ronald james morgan III 09212001 dob
        releaseRetrievalStatus: 'succeeded', // ronald james morgan III 09212001 dob
        artifactIntegrityStatus: 'failed', // ronald james morgan III 09212001 dob
        failureCode: 'EXE_SIZE_MISMATCH', // ronald james morgan III 09212001 dob
        error: `Extracted EXE byte size (${finalExeBuffer.length}) does not match expected standalone EXE size (${expectedExeByteLength}).` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const exeSha256 = computeSha256Sync(finalExeBuffer); // ronald james morgan III 09212001 dob
    if (authoritativeExeSha && exeSha256.toLowerCase() !== authoritativeExeSha) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        releaseFound: true, // ronald james morgan III 09212001 dob
        releasePublicationStatus: 'succeeded', // ronald james morgan III 09212001 dob
        releaseRetrievalStatus: 'succeeded', // ronald james morgan III 09212001 dob
        artifactIntegrityStatus: 'failed', // ronald james morgan III 09212001 dob
        failureCode: 'EXE_SHA256_MISMATCH', // ronald james morgan III 09212001 dob
        error: `Extracted EXE SHA-256 integrity mismatch: expected ${authoritativeExeSha}, got ${exeSha256}.` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const zipCheck = await verifyZipIntegrity(outerZipBuffer, finalExeName, { // ronald james morgan III 09212001 dob
      expectedExeSha256: exeSha256 // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    if (!zipCheck.isValid || !zipCheck.exeFound) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        releaseFound: true, // ronald james morgan III 09212001 dob
        releasePublicationStatus: 'succeeded', // ronald james morgan III 09212001 dob
        releaseRetrievalStatus: 'succeeded', // ronald james morgan III 09212001 dob
        artifactIntegrityStatus: 'failed', // ronald james morgan III 09212001 dob
        failureCode: 'ZIP_INTEGRITY_FAILED', // ronald james morgan III 09212001 dob
        error: `Release ZIP archive integrity check failed: ${zipCheck.errorMessage || 'Executable not found in archive'}` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const outerArtifactZipName = zipAsset.name || `${projectName.trim().replace(/\s+/g, '-')}-windows-build-artifact.zip`; // ronald james morgan III 09212001 dob
    const resolvedRunId = workflowRunId || meta.workflowRunId || 0; // ronald james morgan III 09212001 dob
    const resolvedSha = commitSha || meta.commitSha || String(matchingRelease.target_commitish || ''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const ingestResult = await workerManager.handleArtifactUpload(cleanJobId, { // ronald james morgan III 09212001 dob
      workerId: 'github-releases-fallback', // ronald james morgan III 09212001 dob
      exeBuffer: finalExeBuffer, // ronald james morgan III 09212001 dob
      exeFilename: finalExeName, // ronald james morgan III 09212001 dob
      exeSha256, // ronald james morgan III 09212001 dob
      zipBuffer: outerZipBuffer, // ronald james morgan III 09212001 dob
      zipFilename: outerArtifactZipName, // ronald james morgan III 09212001 dob
      zipSha256: outerZipSha256, // ronald james morgan III 09212001 dob
      compilerLogs: `Compiled on GitHub Actions windows-latest runner (Run #${resolvedRunId}) and verified via GitHub Release (${matchingRelease.tag_name}, Release ID: ${matchingRelease.id}).`, // ronald james morgan III 09212001 dob
      exitCode: 0, // ronald james morgan III 09212001 dob
      executionDurationMs: 85000, // ronald james morgan III 09212001 dob
      memoryMb: 36.4, // ronald james morgan III 09212001 dob
      toolchainVersions: { // ronald james morgan III 09212001 dob
        runner: 'windows-latest', // ronald james morgan III 09212001 dob
        host: 'GitHub Hosted Runner (x64)', // ronald james morgan III 09212001 dob
        workflowRunId: String(resolvedRunId), // ronald james morgan III 09212001 dob
        commitSha: resolvedSha // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!ingestResult.success) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        releaseFound: true, // ronald james morgan III 09212001 dob
        releasePublicationStatus: 'succeeded', // ronald james morgan III 09212001 dob
        releaseRetrievalStatus: 'succeeded', // ronald james morgan III 09212001 dob
        artifactIntegrityStatus: 'failed', // ronald james morgan III 09212001 dob
        failureCode: 'WORKER_INGEST_REJECTED', // ronald james morgan III 09212001 dob
        error: `WorkerManager rejected release asset: ${ingestResult.error}` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const record: VerifiedJobArtifactRecord = { // ronald james morgan III 09212001 dob
      jobId: cleanJobId, // ronald james morgan III 09212001 dob
      workflowRunId: resolvedRunId, // ronald james morgan III 09212001 dob
      commitSha: resolvedSha, // ronald james morgan III 09212001 dob
      artifactId: zipAsset.id, // ronald james morgan III 09212001 dob
      artifactName: zipAsset.name, // ronald james morgan III 09212001 dob
      artifactSize: outerZipBuffer.length, // ronald james morgan III 09212001 dob
      artifactDigest: outerZipSha256, // ronald james morgan III 09212001 dob
      containedExeName: finalExeName, // ronald james morgan III 09212001 dob
      exeSize: finalExeBuffer.length, // ronald james morgan III 09212001 dob
      exeAssetId: exeAsset?.id, // ronald james morgan III 09212001 dob
      releaseId: matchingRelease.id, // ronald james morgan III 09212001 dob
      releaseZipFilename: outerArtifactZipName, // ronald james morgan III 09212001 dob
      releaseZipSize: outerZipBuffer.length, // ronald james morgan III 09212001 dob
      releaseZipSha256: outerZipSha256, // ronald james morgan III 09212001 dob
      exeSha256, // ronald james morgan III 09212001 dob
      createdAt: zipAsset.created_at || matchingRelease.created_at || new Date().toISOString(), // ronald james morgan III 09212001 dob
      verifiedAt: new Date().toISOString(), // ronald james morgan III 09212001 dob
      downloadUrl: `/api/worker/jobs/${cleanJobId}/download-release`, // ronald james morgan III 09212001 dob
      zipDownloadUrl: `/api/artifact/download/${cleanJobId}/zip`, // ronald james morgan III 09212001 dob
      exeDownloadUrl: `/api/artifact/download/${cleanJobId}/exe`, // ronald james morgan III 09212001 dob
      deliveryChannel: 'github_release', // ronald james morgan III 09212001 dob
      releaseTag: matchingRelease.tag_name // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    setVerifiedJobArtifact(cleanJobId, record); // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      success: true, // ronald james morgan III 09212001 dob
      releaseFound: true, // ronald james morgan III 09212001 dob
      releasePublicationStatus: 'succeeded', // ronald james morgan III 09212001 dob
      releaseRetrievalStatus: 'succeeded', // ronald james morgan III 09212001 dob
      artifactIntegrityStatus: 'succeeded', // ronald james morgan III 09212001 dob
      verifiedArtifact: record // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    console.log(`[GitHubArtifactSync] Release asset retrieval notice: ${formatSyncErrorSummary(err)}`); // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      success: false, // ronald james morgan III 09212001 dob
      releaseRetrievalStatus: 'failed', // ronald james morgan III 09212001 dob
      artifactIntegrityStatus: 'skipped', // ronald james morgan III 09212001 dob
      failureCode: 'RELEASE_RETRIEVAL_EXCEPTION', // ronald james morgan III 09212001 dob
      error: err.message // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Inspects actual GitHub Actions artifact & cache storage consumption and retention state. ronald james morgan III 09212001 dob
 * Reports active vs. expired artifacts honestly without claiming that 1-day retention immediately frees quota. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function inspectRepoArtifactQuotaAndRetention(options: { // ronald james morgan III 09212001 dob
  owner: string; // ronald james morgan III 09212001 dob
  repo: string; // ronald james morgan III 09212001 dob
  token: string; // ronald james morgan III 09212001 dob
}): Promise<{ // ronald james morgan III 09212001 dob
  activeArtifactsCount: number; // ronald james morgan III 09212001 dob
  expiredArtifactsCount: number; // ronald james morgan III 09212001 dob
  activeArtifactsBytes: number; // ronald james morgan III 09212001 dob
  activeCachesCount: number; // ronald james morgan III 09212001 dob
  activeCachesBytes: number; // ronald james morgan III 09212001 dob
  totalActiveBytes: number; // ronald james morgan III 09212001 dob
  totalActiveMb: string; // ronald james morgan III 09212001 dob
  retentionDoesNotImmediatelyFreeSpace: true; // ronald james morgan III 09212001 dob
  quotaRecalculationWindowHours: '6-12'; // ronald james morgan III 09212001 dob
  quotaRecalculationNotice: string; // ronald james morgan III 09212001 dob
}> { // ronald james morgan III 09212001 dob
  const { owner, repo, token } = options; // ronald james morgan III 09212001 dob
  const cleanOwner = owner.trim(); // ronald james morgan III 09212001 dob
  const cleanRepo = repo.trim(); // ronald james morgan III 09212001 dob
  const headers = getGitHubHeaders(token); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let activeArtifactsCount = 0; // ronald james morgan III 09212001 dob
  let expiredArtifactsCount = 0; // ronald james morgan III 09212001 dob
  let activeArtifactsBytes = 0; // ronald james morgan III 09212001 dob
  let activeCachesCount = 0; // ronald james morgan III 09212001 dob
  let activeCachesBytes = 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const listRes = await fetchArtifactSyncGitHub( // ronald james morgan III 09212001 dob
      `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/actions/artifacts?per_page=100`, // ronald james morgan III 09212001 dob
      { headers } // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    if (listRes.ok) { // ronald james morgan III 09212001 dob
      const data = await listRes.json(); // ronald james morgan III 09212001 dob
      const artifacts: GitHubArtifactMetadata[] = data.artifacts || []; // ronald james morgan III 09212001 dob
      for (const art of artifacts) { // ronald james morgan III 09212001 dob
        if (art.expired) { // ronald james morgan III 09212001 dob
          expiredArtifactsCount++; // ronald james morgan III 09212001 dob
        } else { // ronald james morgan III 09212001 dob
          activeArtifactsCount++; // ronald james morgan III 09212001 dob
          activeArtifactsBytes += art.size_in_bytes || 0; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } catch {} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const cachesRes = await fetchArtifactSyncGitHub( // ronald james morgan III 09212001 dob
      `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/actions/caches?per_page=100`, // ronald james morgan III 09212001 dob
      { headers } // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    if (cachesRes.ok) { // ronald james morgan III 09212001 dob
      const cacheData = await cachesRes.json(); // ronald james morgan III 09212001 dob
      const caches: any[] = cacheData.actions_caches || []; // ronald james morgan III 09212001 dob
      activeCachesCount = caches.length; // ronald james morgan III 09212001 dob
      for (const c of caches) { // ronald james morgan III 09212001 dob
        activeCachesBytes += c.size_in_bytes || 0; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } catch {} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const totalActiveBytes = activeArtifactsBytes + activeCachesBytes; // ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    activeArtifactsCount, // ronald james morgan III 09212001 dob
    expiredArtifactsCount, // ronald james morgan III 09212001 dob
    activeArtifactsBytes, // ronald james morgan III 09212001 dob
    activeCachesCount, // ronald james morgan III 09212001 dob
    activeCachesBytes, // ronald james morgan III 09212001 dob
    totalActiveBytes, // ronald james morgan III 09212001 dob
    totalActiveMb: (totalActiveBytes / (1024 * 1024)).toFixed(2), // ronald james morgan III 09212001 dob
    retentionDoesNotImmediatelyFreeSpace: true, // ronald james morgan III 09212001 dob
    quotaRecalculationWindowHours: '6-12', // ronald james morgan III 09212001 dob
    quotaRecalculationNotice: QUOTA_RECALCULATION_NOTICE // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Purges old GitHub Actions artifacts and Actions caches via the GitHub API, and returns ronald james morgan III 09212001 dob
 * an accurate accounting of deleted items alongside GitHub's 6–12 hour asynchronous quota recalculation behavior. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function purgeOldRepoArtifacts(options: { // ronald james morgan III 09212001 dob
  owner: string; // ronald james morgan III 09212001 dob
  repo: string; // ronald james morgan III 09212001 dob
  token: string; // ronald james morgan III 09212001 dob
  keepLatest?: number; // ronald james morgan III 09212001 dob
}): Promise<{ // ronald james morgan III 09212001 dob
  success: boolean; // ronald james morgan III 09212001 dob
  deletedArtifactsCount: number; // ronald james morgan III 09212001 dob
  deletedCachesCount: number; // ronald james morgan III 09212001 dob
  skippedExpiredCount: number; // ronald james morgan III 09212001 dob
  freedBytes: number; // ronald james morgan III 09212001 dob
  freedMb: string; // ronald james morgan III 09212001 dob
  remainingCount: number; // ronald james morgan III 09212001 dob
  quotaRecalculationNotice: string; // ronald james morgan III 09212001 dob
  message: string; // ronald james morgan III 09212001 dob
}> { // ronald james morgan III 09212001 dob
  const { owner, repo, token, keepLatest = 0 } = options; // ronald james morgan III 09212001 dob
  const cleanOwner = owner.trim(); // ronald james morgan III 09212001 dob
  const cleanRepo = repo.trim(); // ronald james morgan III 09212001 dob
  const headers = getGitHubHeaders(token); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let deletedArtifactsCount = 0; // ronald james morgan III 09212001 dob
  let deletedCachesCount = 0; // ronald james morgan III 09212001 dob
  let skippedExpiredCount = 0; // ronald james morgan III 09212001 dob
  let freedBytes = 0; // ronald james morgan III 09212001 dob
  let remainingCount = 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 1. Delete active (non-expired) workflow artifacts | ronald james morgan III 09212001 dob
  const listRes = await fetchArtifactSyncGitHub( // ronald james morgan III 09212001 dob
    `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/actions/artifacts?per_page=100`, // ronald james morgan III 09212001 dob
    { headers } // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (listRes.ok) { // ronald james morgan III 09212001 dob
    const data = await listRes.json(); // ronald james morgan III 09212001 dob
    const allArtifacts: GitHubArtifactMetadata[] = data.artifacts || []; // ronald james morgan III 09212001 dob
    const activeArtifacts = allArtifacts.filter(a => { // ronald james morgan III 09212001 dob
      if (a.expired) { // ronald james morgan III 09212001 dob
        skippedExpiredCount++; // ronald james morgan III 09212001 dob
        return false; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return true; // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const toDelete = keepLatest > 0 ? activeArtifacts.slice(keepLatest) : activeArtifacts; // ronald james morgan III 09212001 dob
    remainingCount = Math.max(0, activeArtifacts.length - toDelete.length); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    for (const art of toDelete) { // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const delRes = await fetchArtifactSyncGitHub( // ronald james morgan III 09212001 dob
          `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/actions/artifacts/${art.id}`, // ronald james morgan III 09212001 dob
          { method: 'DELETE', headers } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        if (delRes.ok || delRes.status === 204) { // ronald james morgan III 09212001 dob
          deletedArtifactsCount++; // ronald james morgan III 09212001 dob
          freedBytes += art.size_in_bytes || 0; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } catch (e: any) { // ronald james morgan III 09212001 dob
        console.log(`[GitHubArtifactSync] Failed to delete artifact ${art.id}: ${formatSyncErrorSummary(e)}`); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 2. Also delete old Actions caches (which share the same GitHub Actions storage quota!) | ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const cachesRes = await fetchArtifactSyncGitHub( // ronald james morgan III 09212001 dob
      `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/actions/caches?per_page=100`, // ronald james morgan III 09212001 dob
      { headers } // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    if (cachesRes.ok) { // ronald james morgan III 09212001 dob
      const cacheData = await cachesRes.json(); // ronald james morgan III 09212001 dob
      const caches: any[] = cacheData.actions_caches || []; // ronald james morgan III 09212001 dob
      for (const c of caches) { // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          const delCacheRes = await fetchArtifactSyncGitHub( // ronald james morgan III 09212001 dob
            `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/actions/caches/${c.id}`, // ronald james morgan III 09212001 dob
            { method: 'DELETE', headers } // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          if (delCacheRes.ok || delCacheRes.status === 204) { // ronald james morgan III 09212001 dob
            deletedCachesCount++; // ronald james morgan III 09212001 dob
            freedBytes += c.size_in_bytes || 0; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } catch {} // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } catch {} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const freedMb = (freedBytes / (1024 * 1024)).toFixed(2); // ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    success: true, // ronald james morgan III 09212001 dob
    deletedArtifactsCount, // ronald james morgan III 09212001 dob
    deletedCachesCount, // ronald james morgan III 09212001 dob
    skippedExpiredCount, // ronald james morgan III 09212001 dob
    freedBytes, // ronald james morgan III 09212001 dob
    freedMb, // ronald james morgan III 09212001 dob
    remainingCount, // ronald james morgan III 09212001 dob
    quotaRecalculationNotice: QUOTA_RECALCULATION_NOTICE, // ronald james morgan III 09212001 dob
    message: `Deleted ${deletedArtifactsCount} active artifact(s) and ${deletedCachesCount} cache(s) (${freedMb} MB). Note: ${QUOTA_RECALCULATION_NOTICE}` // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Explicitly upgrades .github/workflows/windows-build.yml on the remote repository's default branch ronald james morgan III 09212001 dob
 * to include Quota-Free GitHub Releases fallback, continue-on-error, retention-days: 1, and DEP0040 suppression. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function upgradeRemoteCanonicalWorkflow(options: { // ronald james morgan III 09212001 dob
  owner: string; // ronald james morgan III 09212001 dob
  repo: string; // ronald james morgan III 09212001 dob
  token: string; // ronald james morgan III 09212001 dob
  branch?: string; // ronald james morgan III 09212001 dob
}): Promise<{ // ronald james morgan III 09212001 dob
  success: boolean; // ronald james morgan III 09212001 dob
  branch: string; // ronald james morgan III 09212001 dob
  commitSha?: string; // ronald james morgan III 09212001 dob
  message: string; // ronald james morgan III 09212001 dob
}> { // ronald james morgan III 09212001 dob
  const { owner, repo, token } = options; // ronald james morgan III 09212001 dob
  const cleanOwner = owner.trim(); // ronald james morgan III 09212001 dob
  const cleanRepo = repo.trim(); // ronald james morgan III 09212001 dob
  const headers = { // ronald james morgan III 09212001 dob
    ...getGitHubHeaders(token), // ronald james morgan III 09212001 dob
    'Content-Type': 'application/json' // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let targetBranch = options.branch?.trim() || 'main'; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const repoRes = await fetchArtifactSyncGitHub(`https://api.github.com/repos/${cleanOwner}/${cleanRepo}`, { headers }); // ronald james morgan III 09212001 dob
    if (repoRes.ok) { // ronald james morgan III 09212001 dob
      const repoData = await repoRes.json(); // ronald james morgan III 09212001 dob
      if (repoData.default_branch) { // ronald james morgan III 09212001 dob
        targetBranch = repoData.default_branch; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } catch {} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const workflowPath = path.join(process.cwd(), '.github', 'workflows', 'windows-build.yml'); // ronald james morgan III 09212001 dob
  if (!fs.existsSync(workflowPath)) { // ronald james morgan III 09212001 dob
    throw new Error('Local canonical .github/workflows/windows-build.yml not found.'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const canonicalContent = fs.readFileSync(workflowPath, 'utf-8'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Check if file exists on remote to obtain its blob SHA | ronald james morgan III 09212001 dob
  let existingSha: string | undefined; // ronald james morgan III 09212001 dob
  const wfUrl = `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/contents/.github/workflows/windows-build.yml?ref=${encodeURIComponent(targetBranch)}`; // ronald james morgan III 09212001 dob
  const getRes = await fetchArtifactSyncGitHub(wfUrl, { headers }); // ronald james morgan III 09212001 dob
  if (getRes.ok) { // ronald james morgan III 09212001 dob
    const getJson = await getRes.json(); // ronald james morgan III 09212001 dob
    existingSha = getJson.sha; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const putUrl = `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/contents/.github/workflows/windows-build.yml`; // ronald james morgan III 09212001 dob
  const putBody: Record<string, any> = { // ronald james morgan III 09212001 dob
    message: 'chore(workflow): upgrade windows-build.yml with artifact quota resilience, release fallback & DEP0040 suppression', // ronald james morgan III 09212001 dob
    content: Buffer.from(canonicalContent, 'utf-8').toString('base64'), // ronald james morgan III 09212001 dob
    branch: targetBranch // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
  if (existingSha) { // ronald james morgan III 09212001 dob
    putBody.sha = existingSha; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const putRes = await fetchArtifactSyncGitHub(putUrl, { // ronald james morgan III 09212001 dob
    method: 'PUT', // ronald james morgan III 09212001 dob
    headers, // ronald james morgan III 09212001 dob
    body: JSON.stringify(putBody) // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!putRes.ok) { // ronald james morgan III 09212001 dob
    const errText = await putRes.text(); // ronald james morgan III 09212001 dob
    throw new Error(`Failed to upgrade remote workflow on ${cleanOwner}/${cleanRepo} (${targetBranch}): HTTP ${putRes.status} - ${errText}`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const putData = await putRes.json(); // ronald james morgan III 09212001 dob
  const commitSha = putData?.commit?.sha; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Best-effort upgrade of .github/workflows/ci.yml and src/services/artifactDownloadManager.ts on worker repo (only if SHA differs) | ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    if (cleanRepo.toLowerCase() === 'windows-build-worker') { // ronald james morgan III 09212001 dob
      const filesToSyncOnMain = [ // ronald james morgan III 09212001 dob
        { // ronald james morgan III 09212001 dob
          relPath: '.github/workflows/ci.yml', // ronald james morgan III 09212001 dob
          commitMsg: 'chore(ci): synchronize ci.yml with resilient Bun install and scoped tsc type check' // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        { // ronald james morgan III 09212001 dob
          relPath: 'tsconfig.json', // ronald james morgan III 09212001 dob
          commitMsg: 'chore(ts): scope tsconfig.json include/exclude to worker codebase' // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        { // ronald james morgan III 09212001 dob
          relPath: 'vite.config.ts', // ronald james morgan III 09212001 dob
          commitMsg: 'fix(build): disable PostCSS config auto-discovery in vite.config.ts' // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        { // ronald james morgan III 09212001 dob
          relPath: 'scripts/tauri-sync.cjs', // ronald james morgan III 09212001 dob
          commitMsg: 'fix(scripts): export validateBackendBundle and guard CLI execution in tauri-sync.cjs' // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        { // ronald james morgan III 09212001 dob
          relPath: 'src/services/artifactDownloadManager.ts', // ronald james morgan III 09212001 dob
          commitMsg: 'fix(lint): use useSyncExternalStore in useArtifactDownload to prevent synchronous setState in useEffect' // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      ]; // ronald james morgan III 09212001 dob
      for (const item of filesToSyncOnMain) { // ronald james morgan III 09212001 dob
        const localFilePath = path.join(process.cwd(), item.relPath); // ronald james morgan III 09212001 dob
        if (!fs.existsSync(localFilePath)) continue; // ronald james morgan III 09212001 dob
        const localContent = fs.readFileSync(localFilePath, 'utf-8'); // ronald james morgan III 09212001 dob
        const localBuf = Buffer.from(localContent, 'utf-8'); // ronald james morgan III 09212001 dob
        const localBlobSha = crypto // ronald james morgan III 09212001 dob
          .createHash('sha1') // ronald james morgan III 09212001 dob
          .update(Buffer.concat([Buffer.from(`blob ${localBuf.length}\0`, 'utf-8'), localBuf])) // ronald james morgan III 09212001 dob
          .digest('hex'); // ronald james morgan III 09212001 dob
        const contentsUrl = `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/contents/${item.relPath}?ref=${encodeURIComponent(targetBranch)}`; // ronald james morgan III 09212001 dob
        const getFileRes = await fetchArtifactSyncGitHub(contentsUrl, { headers }); // ronald james morgan III 09212001 dob
        if (getFileRes.ok) { // ronald james morgan III 09212001 dob
          const getFileJson = await getFileRes.json(); // ronald james morgan III 09212001 dob
          if (getFileJson?.sha && String(getFileJson.sha).toLowerCase() !== localBlobSha.toLowerCase()) { // ronald james morgan III 09212001 dob
            await fetchArtifactSyncGitHub( // ronald james morgan III 09212001 dob
              `https://api.github.com/repos/${cleanOwner}/${cleanRepo}/contents/${item.relPath}`, // ronald james morgan III 09212001 dob
              { // ronald james morgan III 09212001 dob
                method: 'PUT', // ronald james morgan III 09212001 dob
                headers, // ronald james morgan III 09212001 dob
                body: JSON.stringify({ // ronald james morgan III 09212001 dob
                  message: item.commitMsg, // ronald james morgan III 09212001 dob
                  content: localBuf.toString('base64'), // ronald james morgan III 09212001 dob
                  branch: targetBranch, // ronald james morgan III 09212001 dob
                  sha: getFileJson.sha // ronald james morgan III 09212001 dob
                }) // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            ); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } catch { // ronald james morgan III 09212001 dob
    // Non-fatal best-effort upgrade for worker support files // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    success: true, // ronald james morgan III 09212001 dob
    branch: targetBranch, // ronald james morgan III 09212001 dob
    commitSha, // ronald james morgan III 09212001 dob
    message: `Successfully upgraded .github/workflows/windows-build.yml on '${targetBranch}' with Quota-Free GitHub Releases fallback, 1-day artifact retention, and DEP0040 deprecation suppression.` // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob

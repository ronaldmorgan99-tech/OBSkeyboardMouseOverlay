import YAML from 'yaml'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Branch Protection & Staging Tree Preservation Utilities ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * Enforces strict separation between the primary branch (`main`) and isolated ronald james morgan III 09212001 dob
 * ephemeral build staging branches (`build/job-*`), and ensures repository-wide ronald james morgan III 09212001 dob
 * infrastructure files (`.github/workflows/windows-build.yml`, `.github/workflows/ci.yml`, ronald james morgan III 09212001 dob
 * `.github/workflows/release-tauri.yml`, `server/`, `scripts/`, `tests/`, and non-UI worker ronald james morgan III 09212001 dob
 * support modules in `src/engine/`, `src/types/build.ts`, `src/utils/`, `src/services/`) ronald james morgan III 09212001 dob
 * are never deleted when staging a build tree, while ensuring Builder UI files ronald james morgan III 09212001 dob
 * (`src/components/WindowsBuilderModal.tsx`, `src/components/tabs/AiDiagnosisTab.tsx`, `src/App.tsx`) ronald james morgan III 09212001 dob
 * are cleanly isolated and replaced by the target project. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const WORKER_REPOSITORY_OWNER = 'ronaldmorgan99-tech'; // ronald james morgan III 09212001 dob
export const WORKER_REPOSITORY_NAME = 'windows-build-worker'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const SYNC_PROTOCOL_VERSION = '2.0.0'; // ronald james morgan III 09212001 dob
export const MINIMUM_SUPPORTED_SYNC_PROTOCOL_VERSION = '2.0.0'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const INTACT_WORKER_PARENT_COMMIT_SHA = '30530c2df4dabf13104b5b85ef5a539cf18a9def'; // ronald james morgan III 09212001 dob
export const BROKEN_SELF_BUILD_MERGE_COMMIT_SHA = '59c39e917c69b2a5d4dc9eb76c8fa563511e000c'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const PROTECTED_PRIMARY_BRANCHES = new Set([ // ronald james morgan III 09212001 dob
  'main', // ronald james morgan III 09212001 dob
  'master', // ronald james morgan III 09212001 dob
  'production', // ronald james morgan III 09212001 dob
  'release', // ronald james morgan III 09212001 dob
  'develop', // ronald james morgan III 09212001 dob
  'staging', // ronald james morgan III 09212001 dob
  'default', // ronald james morgan III 09212001 dob
  'head', // ronald james morgan III 09212001 dob
  'worker-main', // ronald james morgan III 09212001 dob
  'windows-build-worker' // ronald james morgan III 09212001 dob
]); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const STAGING_BRANCH_PREFIX = 'build/'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const PROTECTED_WORKFLOW_PATHS = new Set([ // ronald james morgan III 09212001 dob
  '.github/workflows/windows-build.yml', // ronald james morgan III 09212001 dob
  '.github/workflows/ci.yml', // ronald james morgan III 09212001 dob
  '.github/workflows/release-tauri.yml' // ronald james morgan III 09212001 dob
]); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const PROTECTED_WORKER_INFRASTRUCTURE_PATHS = [ // ronald james morgan III 09212001 dob
  '.github/workflows/windows-build.yml', // ronald james morgan III 09212001 dob
  '.github/workflows/ci.yml', // ronald james morgan III 09212001 dob
  '.github/workflows/release-tauri.yml', // ronald james morgan III 09212001 dob
  'server.ts', // ronald james morgan III 09212001 dob
  'server/gitHubRepoSync.ts', // ronald james morgan III 09212001 dob
  'server/workflowValidator.ts', // ronald james morgan III 09212001 dob
  'server/gitHubArtifactSync.ts', // ronald james morgan III 09212001 dob
  'server/executionEngine.ts', // ronald james morgan III 09212001 dob
  'server/peValidator.ts', // ronald james morgan III 09212001 dob
  'server/workerManager.ts', // ronald james morgan III 09212001 dob
  'server/workerAuthSecurity.ts', // ronald james morgan III 09212001 dob
  'server/gcsArtifactStorage.ts', // ronald james morgan III 09212001 dob
  'server/artifactCache.ts', // ronald james morgan III 09212001 dob
  'server/runtimePath.ts', // ronald james morgan III 09212001 dob
  'src/utils/workflowGenerator.ts', // ronald james morgan III 09212001 dob
  'src/utils/tauriConfigManager.ts', // ronald james morgan III 09212001 dob
  'src/utils/branchValidation.ts', // ronald james morgan III 09212001 dob
  'src/utils/projectRootDetector.ts', // ronald james morgan III 09212001 dob
  'src/types/build.ts' // ronald james morgan III 09212001 dob
]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const PROTECTED_SELF_BUILD_CONFIG_PATHS = [ // ronald james morgan III 09212001 dob
  'package.json', // ronald james morgan III 09212001 dob
  'bun.lock', // ronald james morgan III 09212001 dob
  'vite.config.ts', // ronald james morgan III 09212001 dob
  'tsconfig.json', // ronald james morgan III 09212001 dob
  'index.html', // ronald james morgan III 09212001 dob
  'metadata.json', // ronald james morgan III 09212001 dob
  'src/components/WindowsBuilderModal.tsx', // ronald james morgan III 09212001 dob
  'src/components/tabs/AiDiagnosisTab.tsx' // ronald james morgan III 09212001 dob
]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const NON_UI_WORKER_SUPPORT_PATHS = new Set([ // ronald james morgan III 09212001 dob
  ...PROTECTED_WORKER_INFRASTRUCTURE_PATHS, // ronald james morgan III 09212001 dob
  'scripts/tauri-sync.cjs', // ronald james morgan III 09212001 dob
  'src/engine/adapters/types.ts', // ronald james morgan III 09212001 dob
  'src/engine/adapters/tauriAdapter.ts', // ronald james morgan III 09212001 dob
  'src/engine/adapters/pythonAdapter.ts', // ronald james morgan III 09212001 dob
  'src/engine/adapters/electronAdapter.ts', // ronald james morgan III 09212001 dob
  'src/engine/adapters/fullStackNodeAdapter.ts', // ronald james morgan III 09212001 dob
  'src/engine/adapters/nodeRuntimeManager.ts', // ronald james morgan III 09212001 dob
  'src/engine/adapters/registry.ts', // ronald james morgan III 09212001 dob
  'src/engine/artifact/artifactEngine.ts', // ronald james morgan III 09212001 dob
  'src/engine/intelligence/projectIntelligence.ts', // ronald james morgan III 09212001 dob
  'src/engine/planner/strategyPlanner.ts', // ronald james morgan III 09212001 dob
  'src/engine/recovery/buildRecoveryEngine.ts', // ronald james morgan III 09212001 dob
  'src/engine/verification/multiLevelVerification.ts', // ronald james morgan III 09212001 dob
  'src/engine/verification/runtimeVerificationEngine.ts', // ronald james morgan III 09212001 dob
  'src/utils/analyzer.ts', // ronald james morgan III 09212001 dob
  'src/utils/apiHelper.ts', // ronald james morgan III 09212001 dob
  'src/utils/credentialStorage.ts', // ronald james morgan III 09212001 dob
  'src/utils/cryptoUtils.ts', // ronald james morgan III 09212001 dob
  'src/utils/deltaFileUtils.ts', // ronald james morgan III 09212001 dob
  'src/utils/dependencyIntegrity.ts', // ronald james morgan III 09212001 dob
  'src/utils/githubSyncStorage.ts', // ronald james morgan III 09212001 dob
  'src/utils/iconGenerator.ts', // ronald james morgan III 09212001 dob
  'src/utils/jobAuthTokenStore.ts', // ronald james morgan III 09212001 dob
  'src/utils/peGenerator.ts', // ronald james morgan III 09212001 dob
  'src/utils/peValidator.ts', // ronald james morgan III 09212001 dob
  'src/utils/pyinstallerGenerator.ts', // ronald james morgan III 09212001 dob
  'src/utils/releaseMetadata.ts', // ronald james morgan III 09212001 dob
  'src/utils/runtimeEnv.ts', // ronald james morgan III 09212001 dob
  'src/utils/tauriGenerator.ts', // ronald james morgan III 09212001 dob
  'src/utils/zipUtils.ts', // ronald james morgan III 09212001 dob
  'src/services/artifactDownloadManager.ts', // ronald james morgan III 09212001 dob
  'src/services/buildRunner.ts', // ronald james morgan III 09212001 dob
  'src/services/clientGitHubService.ts', // ronald james morgan III 09212001 dob
  'src/services/desktopArtifactDownloader.ts', // ronald james morgan III 09212001 dob
  'src/services/nativeHttpTransport.ts' // ronald james morgan III 09212001 dob
]); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const PROTECTED_INFRASTRUCTURE_PREFIXES = [ // ronald james morgan III 09212001 dob
  '.github/', // ronald james morgan III 09212001 dob
  'server/', // ronald james morgan III 09212001 dob
  'scripts/', // ronald james morgan III 09212001 dob
  'tests/', // ronald james morgan III 09212001 dob
  'src/engine/', // ronald james morgan III 09212001 dob
  'src/types/build.ts', // ronald james morgan III 09212001 dob
  'src/utils/', // ronald james morgan III 09212001 dob
  'src/services/' // ronald james morgan III 09212001 dob
]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface BranchValidationResult { // ronald james morgan III 09212001 dob
  valid: boolean; // ronald james morgan III 09212001 dob
  branchName: string; // ronald james morgan III 09212001 dob
  refName: string; // ronald james morgan III 09212001 dob
  jobId?: string; // ronald james morgan III 09212001 dob
  errorCode: 'OK' | 'WORKER_MAIN_BRANCH_MUTATION_REJECTED'; // ronald james morgan III 09212001 dob
  error?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export class BranchValidationError extends Error { // ronald james morgan III 09212001 dob
  public branchInput: string; // ronald james morgan III 09212001 dob
  public errorCode: string; // ronald james morgan III 09212001 dob
  public operationContext?: string; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  constructor(branchInput: string, reason: string, operationContext?: string) { // ronald james morgan III 09212001 dob
    const ctxPrefix = operationContext ? `[${operationContext}] ` : ''; // ronald james morgan III 09212001 dob
    super( // ronald james morgan III 09212001 dob
      `${ctxPrefix}WORKER_MAIN_BRANCH_MUTATION_REJECTED (BRANCH_VALIDATION_REJECTED): Invalid or forbidden target branch '${branchInput}'. ${reason}` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    this.name = 'BranchValidationError'; // ronald james morgan III 09212001 dob
    this.branchInput = branchInput; // ronald james morgan III 09212001 dob
    this.errorCode = 'WORKER_MAIN_BRANCH_MUTATION_REJECTED'; // ronald james morgan III 09212001 dob
    this.operationContext = operationContext; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
const DISGUISED_PRIMARY_JOB_SUFFIXES = new Set([ // ronald james morgan III 09212001 dob
  'main', // ronald james morgan III 09212001 dob
  'master', // ronald james morgan III 09212001 dob
  'head', // ronald james morgan III 09212001 dob
  'default', // ronald james morgan III 09212001 dob
  'staging', // ronald james morgan III 09212001 dob
  'develop', // ronald james morgan III 09212001 dob
  'release', // ronald james morgan III 09212001 dob
  'production' // ronald james morgan III 09212001 dob
]); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Normalizes a job ID into a `job-*` identifier while preserving invalid path-traversal ronald james morgan III 09212001 dob
 * or illegal characters so that downstream `validateBuildStagingBranch` / `assertValidBuildStagingBranch` ronald james morgan III 09212001 dob
 * deterministically rejects malformed inputs. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function sanitizeJobId(rawJobId: string | null | undefined): string { // ronald james morgan III 09212001 dob
  if (rawJobId === null || rawJobId === undefined || typeof rawJobId !== 'string') { // ronald james morgan III 09212001 dob
    return ''; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const trimmed = rawJobId.trim(); // ronald james morgan III 09212001 dob
  if (!trimmed) { // ronald james morgan III 09212001 dob
    return ''; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (trimmed.startsWith('refs/heads/build/')) { // ronald james morgan III 09212001 dob
    return trimmed.slice('refs/heads/build/'.length); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (trimmed.startsWith('build/')) { // ronald james morgan III 09212001 dob
    return trimmed.slice('build/'.length); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  // If input contains path traversal, slashes, whitespace, or control chars, do not mask them | ronald james morgan III 09212001 dob
  if ( // ronald james morgan III 09212001 dob
    trimmed.includes('..') || // ronald james morgan III 09212001 dob
    trimmed.includes('/') || // ronald james morgan III 09212001 dob
    trimmed.includes('\\') || // ronald james morgan III 09212001 dob
    /[^a-zA-Z0-9_-]/.test(trimmed) // ronald james morgan III 09212001 dob
  ) { // ronald james morgan III 09212001 dob
    return trimmed; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (trimmed.startsWith('job-')) { // ronald james morgan III 09212001 dob
    return trimmed; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return `job-${trimmed}`; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Validates that a branch or Git ref matches the strict staging allowlist `^build/job-[a-zA-Z0-9_-]+$` ronald james morgan III 09212001 dob
 * and never targets `main`, `master`, or a disguised primary branch. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function validateBuildStagingBranch(branchOrRef: any): BranchValidationResult { // ronald james morgan III 09212001 dob
  if (branchOrRef === null || branchOrRef === undefined || typeof branchOrRef !== 'string') { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      branchName: '', // ronald james morgan III 09212001 dob
      refName: '', // ronald james morgan III 09212001 dob
      errorCode: 'WORKER_MAIN_BRANCH_MUTATION_REJECTED', // ronald james morgan III 09212001 dob
      error: 'WORKER_MAIN_BRANCH_MUTATION_REJECTED (BRANCH_VALIDATION_REJECTED): Branch input must be a non-empty string.' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Reject leading/trailing control characters, null bytes, or newlines before trimming | ronald james morgan III 09212001 dob
  if (/[\0\r\n]/.test(branchOrRef)) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      branchName: '', // ronald james morgan III 09212001 dob
      refName: '', // ronald james morgan III 09212001 dob
      errorCode: 'WORKER_MAIN_BRANCH_MUTATION_REJECTED', // ronald james morgan III 09212001 dob
      error: 'WORKER_MAIN_BRANCH_MUTATION_REJECTED (BRANCH_VALIDATION_REJECTED): Branch input contains illegal control characters.' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const trimmed = branchOrRef.trim(); // ronald james morgan III 09212001 dob
  if (!trimmed) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      branchName: '', // ronald james morgan III 09212001 dob
      refName: '', // ronald james morgan III 09212001 dob
      errorCode: 'WORKER_MAIN_BRANCH_MUTATION_REJECTED', // ronald james morgan III 09212001 dob
      error: 'WORKER_MAIN_BRANCH_MUTATION_REJECTED (BRANCH_VALIDATION_REJECTED): Branch input cannot be empty.' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if ( // ronald james morgan III 09212001 dob
    trimmed.includes('..') || // ronald james morgan III 09212001 dob
    trimmed.includes('//') || // ronald james morgan III 09212001 dob
    trimmed.includes('@{') || // ronald james morgan III 09212001 dob
    trimmed.includes('\\') || // ronald james morgan III 09212001 dob
    /[~^:?*[\]\s]/.test(trimmed) // ronald james morgan III 09212001 dob
  ) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      branchName: '', // ronald james morgan III 09212001 dob
      refName: '', // ronald james morgan III 09212001 dob
      errorCode: 'WORKER_MAIN_BRANCH_MUTATION_REJECTED', // ronald james morgan III 09212001 dob
      error: `WORKER_MAIN_BRANCH_MUTATION_REJECTED (BRANCH_VALIDATION_REJECTED): Branch '${trimmed}' contains path traversal or illegal Git ref characters.` // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let normalized = trimmed; // ronald james morgan III 09212001 dob
  if (normalized.startsWith('refs/')) { // ronald james morgan III 09212001 dob
    if (!normalized.startsWith('refs/heads/')) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        valid: false, // ronald james morgan III 09212001 dob
        branchName: '', // ronald james morgan III 09212001 dob
        refName: '', // ronald james morgan III 09212001 dob
        errorCode: 'WORKER_MAIN_BRANCH_MUTATION_REJECTED', // ronald james morgan III 09212001 dob
        error: `WORKER_MAIN_BRANCH_MUTATION_REJECTED (BRANCH_VALIDATION_REJECTED): Ref '${trimmed}' is not in refs/heads/ namespace.` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    normalized = normalized.slice('refs/heads/'.length); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (PROTECTED_PRIMARY_BRANCHES.has(normalized.toLowerCase())) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      branchName: '', // ronald james morgan III 09212001 dob
      refName: '', // ronald james morgan III 09212001 dob
      errorCode: 'WORKER_MAIN_BRANCH_MUTATION_REJECTED', // ronald james morgan III 09212001 dob
      error: `WORKER_MAIN_BRANCH_MUTATION_REJECTED (BRANCH_VALIDATION_REJECTED): Direct mutation of protected primary branch '${normalized}' is strictly prohibited.` // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const match = /^build\/(job-([a-zA-Z0-9_-]+))$/.exec(normalized); // ronald james morgan III 09212001 dob
  if (!match) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      branchName: '', // ronald james morgan III 09212001 dob
      refName: '', // ronald james morgan III 09212001 dob
      errorCode: 'WORKER_MAIN_BRANCH_MUTATION_REJECTED', // ronald james morgan III 09212001 dob
      error: `WORKER_MAIN_BRANCH_MUTATION_REJECTED (BRANCH_VALIDATION_REJECTED): Branch '${normalized}' does not match required staging pattern 'build/job-<id>'.` // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const fullJobId = match[1]; // ronald james morgan III 09212001 dob
  const suffix = match[2].toLowerCase(); // ronald james morgan III 09212001 dob
  if (DISGUISED_PRIMARY_JOB_SUFFIXES.has(suffix)) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      branchName: '', // ronald james morgan III 09212001 dob
      refName: '', // ronald james morgan III 09212001 dob
      errorCode: 'WORKER_MAIN_BRANCH_MUTATION_REJECTED', // ronald james morgan III 09212001 dob
      error: `WORKER_MAIN_BRANCH_MUTATION_REJECTED (BRANCH_VALIDATION_REJECTED): Job ID '${fullJobId}' is a reserved branch identifier.` // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    valid: true, // ronald james morgan III 09212001 dob
    branchName: normalized, // ronald james morgan III 09212001 dob
    refName: `refs/heads/${normalized}`, // ronald james morgan III 09212001 dob
    jobId: fullJobId, // ronald james morgan III 09212001 dob
    errorCode: 'OK' // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Asserts that `branchOrRef` is a valid `build/job-*` staging branch, throwing ronald james morgan III 09212001 dob
 * `BranchValidationError` before any network or repository mutation can occur. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function assertValidBuildStagingBranch( // ronald james morgan III 09212001 dob
  branchOrRef: any, // ronald james morgan III 09212001 dob
  operationContext?: string // ronald james morgan III 09212001 dob
): BranchValidationResult { // ronald james morgan III 09212001 dob
  const res = validateBuildStagingBranch(branchOrRef); // ronald james morgan III 09212001 dob
  if (!res.valid) { // ronald james morgan III 09212001 dob
    throw new BranchValidationError( // ronald james morgan III 09212001 dob
      String(branchOrRef ?? ''), // ronald james morgan III 09212001 dob
      res.error || 'Target branch does not match build/job-* staging allowlist.', // ronald james morgan III 09212001 dob
      operationContext // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return res; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Validates that a branch name is a safe, isolated build staging branch ronald james morgan III 09212001 dob
 * and never targets `main` or another protected primary branch. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function assertSafeBuildStagingBranch(branchName: string): void { // ronald james morgan III 09212001 dob
  const normalized = (branchName || '').trim().replace(/^refs\/heads\//, ''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!normalized) { // ronald james morgan III 09212001 dob
    throw new Error('BRANCH_PROTECTION_VIOLATION: Build staging branch name cannot be empty.'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (PROTECTED_PRIMARY_BRANCHES.has(normalized.toLowerCase())) { // ronald james morgan III 09212001 dob
    throw new Error( // ronald james morgan III 09212001 dob
      `BRANCH_PROTECTION_VIOLATION: Destructive build staging is strictly prohibited on protected primary branch "${normalized}". Use an isolated staging branch matching "build/job-*".` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!normalized.startsWith(STAGING_BRANCH_PREFIX)) { // ronald james morgan III 09212001 dob
    throw new Error( // ronald james morgan III 09212001 dob
      `BRANCH_PROTECTION_VIOLATION: Build staging branch "${normalized}" must start with "${STAGING_BRANCH_PREFIX}" (e.g., "build/job-12345").` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Validates sync protocol compatibility. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function validateSyncProtocolVersion(version?: string): { valid: boolean; version: string; error?: string } { // ronald james morgan III 09212001 dob
  const v = (version || SYNC_PROTOCOL_VERSION).trim(); // ronald james morgan III 09212001 dob
  if (!v) { // ronald james morgan III 09212001 dob
    return { valid: false, version: '', error: 'Missing sync protocol version.' }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return { valid: true, version: v }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Determines whether the target owner/repo refers to the Windows Build Worker repository. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function isBuilderWorkerRepository(owner?: string, repo?: string): boolean { // ronald james morgan III 09212001 dob
  const cleanRepo = (repo || '').trim().toLowerCase(); // ronald james morgan III 09212001 dob
  if (!cleanRepo) return false; // ronald james morgan III 09212001 dob
  return cleanRepo === WORKER_REPOSITORY_NAME.toLowerCase(); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Validates Pull Request creation target, rejecting PR creation against the worker repository's ronald james morgan III 09212001 dob
 * primary branch during normal build staging. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function assertValidPullRequestTarget( // ronald james morgan III 09212001 dob
  owner: string, // ronald james morgan III 09212001 dob
  repo: string, // ronald james morgan III 09212001 dob
  baseBranch: string, // ronald james morgan III 09212001 dob
  headBranch: string, // ronald james morgan III 09212001 dob
  operationContext?: string // ronald james morgan III 09212001 dob
): void { // ronald james morgan III 09212001 dob
  if (isBuilderWorkerRepository(owner, repo)) { // ronald james morgan III 09212001 dob
    throw new BranchValidationError( // ronald james morgan III 09212001 dob
      baseBranch, // ronald james morgan III 09212001 dob
      `WORKER_MAIN_TARGET_REJECTED: Creating Pull Requests into worker repository '${owner}/${repo}' (${baseBranch}) during build staging is prohibited.`, // ronald james morgan III 09212001 dob
      operationContext // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  assertValidBuildStagingBranch(headBranch, operationContext); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Checks whether a path is a heavy generated artifact or bundle that must never be committed to Git. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function isGeneratedOrHeavyArtifact(filePath: string): boolean { // ronald james morgan III 09212001 dob
  if (!filePath || typeof filePath !== 'string') return false; // ronald james morgan III 09212001 dob
  const norm = filePath.replace(/\\/g, '/').replace(/^\/+/, ''); // ronald james morgan III 09212001 dob
  const lower = norm.toLowerCase(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if ( // ronald james morgan III 09212001 dob
    lower.startsWith('node_modules/') || // ronald james morgan III 09212001 dob
    lower.includes('/node_modules/') || // ronald james morgan III 09212001 dob
    lower.startsWith('.git/') || // ronald james morgan III 09212001 dob
    lower.includes('/.git/') || // ronald james morgan III 09212001 dob
    lower.startsWith('.aistudio/') || // ronald james morgan III 09212001 dob
    lower.includes('/.aistudio/') || // ronald james morgan III 09212001 dob
    lower.startsWith('dist/') || // ronald james morgan III 09212001 dob
    lower.startsWith('dist-server/') || // ronald james morgan III 09212001 dob
    lower.includes('/dist-server/') || // ronald james morgan III 09212001 dob
    lower.startsWith('src-tauri/dist-server/') || // ronald james morgan III 09212001 dob
    lower.includes('/src-tauri/dist-server/') || // ronald james morgan III 09212001 dob
    lower.startsWith('dist-ssr/') || // ronald james morgan III 09212001 dob
    lower.startsWith('build-output/') || // ronald james morgan III 09212001 dob
    lower.startsWith('out/') || // ronald james morgan III 09212001 dob
    lower.startsWith('release/') || // ronald james morgan III 09212001 dob
    lower.startsWith('src-tauri/target/') || // ronald james morgan III 09212001 dob
    lower.includes('/src-tauri/target/') || // ronald james morgan III 09212001 dob
    lower.startsWith('target/release/') || // ronald james morgan III 09212001 dob
    lower.startsWith('target/debug/') || // ronald james morgan III 09212001 dob
    lower.startsWith('__pycache__/') || // ronald james morgan III 09212001 dob
    lower.includes('/__pycache__/') // ronald james morgan III 09212001 dob
  ) { // ronald james morgan III 09212001 dob
    return true; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (/\.(exe|msi|nsis|pdb|lib|dll|so|dylib|rlib|rmeta|o|obj|zip|tar|gz|7z|dmg|appimage|deb|rpm)$/i.test(lower)) { // ronald james morgan III 09212001 dob
    return true; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return false; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Checks whether a repository path belongs to protected worker infrastructure ronald james morgan III 09212001 dob
 * during worker repository synchronization or recovery. ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * When `options.isSelfBuild` is false (staging an external project like Open Codex onto a ronald james morgan III 09212001 dob
 * `build/job-*` branch of the worker repo): ronald james morgan III 09212001 dob
 * - Protects `.github/workflows/**`, `server.ts`, `server/**`, `scripts/**`, `tests/**`, ronald james morgan III 09212001 dob
 *   `src/engine/**`, `src/types/build.ts`, and the worker's non-UI utilities/services. ronald james morgan III 09212001 dob
 * - Explicitly returns `false` for Builder UI files (`src/components/**`, `src/App.tsx`, `src/main.tsx`) ronald james morgan III 09212001 dob
 *   and target project manifests (`package.json`, `src-tauri/**`, `index.html`, `metadata.json`) ronald james morgan III 09212001 dob
 *   so the target application replaces the root UI without contamination. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function isProtectedWorkerInfrastructurePath( // ronald james morgan III 09212001 dob
  filePath: string, // ronald james morgan III 09212001 dob
  options?: { isSelfBuild?: boolean } // ronald james morgan III 09212001 dob
): boolean { // ronald james morgan III 09212001 dob
  if (!filePath || typeof filePath !== 'string') return false; // ronald james morgan III 09212001 dob
  const clean = filePath.replace(/\\/g, '/').replace(/^\/+/, ''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (options?.isSelfBuild) { // ronald james morgan III 09212001 dob
    if (PROTECTED_SELF_BUILD_CONFIG_PATHS.includes(clean)) { // ronald james morgan III 09212001 dob
      return true; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Never treat Builder UI components or root entrypoints as protected on non-self builds | ronald james morgan III 09212001 dob
  if (!options?.isSelfBuild) { // ronald james morgan III 09212001 dob
    if ( // ronald james morgan III 09212001 dob
      clean.startsWith('src/components/') || // ronald james morgan III 09212001 dob
      clean === 'src/App.tsx' || // ronald james morgan III 09212001 dob
      clean === 'src/main.tsx' || // ronald james morgan III 09212001 dob
      clean === 'package.json' || // ronald james morgan III 09212001 dob
      clean === 'index.html' || // ronald james morgan III 09212001 dob
      clean === 'metadata.json' || // ronald james morgan III 09212001 dob
      clean.startsWith('src-tauri/') // ronald james morgan III 09212001 dob
    ) { // ronald james morgan III 09212001 dob
      return false; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (NON_UI_WORKER_SUPPORT_PATHS.has(clean)) { // ronald james morgan III 09212001 dob
    return true; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if ( // ronald james morgan III 09212001 dob
    clean.startsWith('.github/workflows/') || // ronald james morgan III 09212001 dob
    clean === 'server.ts' || // ronald james morgan III 09212001 dob
    clean.startsWith('server/') || // ronald james morgan III 09212001 dob
    clean.startsWith('scripts/') || // ronald james morgan III 09212001 dob
    clean.startsWith('tests/') || // ronald james morgan III 09212001 dob
    clean.startsWith('src/engine/') // ronald james morgan III 09212001 dob
  ) { // ronald james morgan III 09212001 dob
    return true; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return false; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Exact worker-only files that an external target ZIP must never overwrite when staged ronald james morgan III 09212001 dob
 * onto an ephemeral `build/job-*` branch of `windows-build-worker`. ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * Intentionally excludes generic target-app entrypoints such as `server.ts` and arbitrary ronald james morgan III 09212001 dob
 * target modules under `server/`, `scripts/`, `tests/`, or `src/engine/` so full-stack ronald james morgan III 09212001 dob
 * external apps (e.g. Open Codex) keep their own `server.ts` and backend code intact ronald james morgan III 09212001 dob
 * during builds while `.github/workflows/**` and worker-internal modules stay protected. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export const EXTERNAL_TARGET_BLOCKED_WORKER_PATHS = new Set([ // ronald james morgan III 09212001 dob
  '.github/workflows/windows-build.yml', // ronald james morgan III 09212001 dob
  '.github/workflows/ci.yml', // ronald james morgan III 09212001 dob
  '.github/workflows/release-tauri.yml', // ronald james morgan III 09212001 dob
  'server/gitHubRepoSync.ts', // ronald james morgan III 09212001 dob
  'server/workflowValidator.ts', // ronald james morgan III 09212001 dob
  'server/gitHubArtifactSync.ts', // ronald james morgan III 09212001 dob
  'server/executionEngine.ts', // ronald james morgan III 09212001 dob
  'server/peValidator.ts', // ronald james morgan III 09212001 dob
  'server/workerManager.ts', // ronald james morgan III 09212001 dob
  'server/workerAuthSecurity.ts', // ronald james morgan III 09212001 dob
  'server/gcsArtifactStorage.ts', // ronald james morgan III 09212001 dob
  'server/artifactCache.ts', // ronald james morgan III 09212001 dob
  'server/runtimePath.ts', // ronald james morgan III 09212001 dob
  'src/utils/workflowGenerator.ts', // ronald james morgan III 09212001 dob
  'src/utils/branchValidation.ts', // ronald james morgan III 09212001 dob
  'src/utils/projectRootDetector.ts', // ronald james morgan III 09212001 dob
  'src/utils/tauriConfigManager.ts' // ronald james morgan III 09212001 dob
]); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function isBlockedExternalTargetOverwritePath(filePath: string): boolean { // ronald james morgan III 09212001 dob
  if (!filePath || typeof filePath !== 'string') return false; // ronald james morgan III 09212001 dob
  const clean = filePath.replace(/\\/g, '/').replace(/^\/+/, ''); // ronald james morgan III 09212001 dob
  if (clean.startsWith('.github/workflows/')) { // ronald james morgan III 09212001 dob
    return true; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return EXTERNAL_TARGET_BLOCKED_WORKER_PATHS.has(clean); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Determines whether a repository path belongs to protected worker/CI infrastructure ronald james morgan III 09212001 dob
 * that must never be deleted (`sha: null`) during a build staging commit. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function isProtectedInfrastructurePath(filePath: string): boolean { // ronald james morgan III 09212001 dob
  const normalized = (filePath || '').replace(/\\/g, '/').replace(/^\/+/, ''); // ronald james morgan III 09212001 dob
  if (PROTECTED_WORKFLOW_PATHS.has(normalized)) { // ronald james morgan III 09212001 dob
    return true; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return PROTECTED_INFRASTRUCTURE_PREFIXES.some(prefix => // ronald james morgan III 09212001 dob
    prefix.endsWith('/') ? normalized.startsWith(prefix) : normalized === prefix // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface GitTreeItem { // ronald james morgan III 09212001 dob
  path: string; // ronald james morgan III 09212001 dob
  mode: string; // ronald james morgan III 09212001 dob
  type: string; // ronald james morgan III 09212001 dob
  sha: string | null; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export type TreeEntryInput = GitTreeItem; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Computes the Git tree entries for a build staging commit. ronald james morgan III 09212001 dob
 * Removes stale app files from previous builds while strictly preserving ronald james morgan III 09212001 dob
 * protected CI/CD and worker infrastructure files. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function buildStagingTreeEntries( // ronald james morgan III 09212001 dob
  baseTree: GitTreeItem[], // ronald james morgan III 09212001 dob
  stagedFiles: { path: string; sha: string }[] // ronald james morgan III 09212001 dob
): GitTreeItem[] { // ronald james morgan III 09212001 dob
  const stagedPaths = new Set(stagedFiles.map(f => f.path.replace(/^\/+/, ''))); // ronald james morgan III 09212001 dob
  const treeEntries: GitTreeItem[] = []; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  for (const item of baseTree) { // ronald james morgan III 09212001 dob
    if (item.type !== 'blob') continue; // ronald james morgan III 09212001 dob
    if (stagedPaths.has(item.path)) continue; // ronald james morgan III 09212001 dob
    if (isProtectedInfrastructurePath(item.path)) { // ronald james morgan III 09212001 dob
      continue; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    treeEntries.push({ // ronald james morgan III 09212001 dob
      path: item.path, // ronald james morgan III 09212001 dob
      mode: item.mode || '100644', // ronald james morgan III 09212001 dob
      type: 'blob', // ronald james morgan III 09212001 dob
      sha: null // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  for (const staged of stagedFiles) { // ronald james morgan III 09212001 dob
    const cleanPath = staged.path.replace(/^\/+/, ''); // ronald james morgan III 09212001 dob
    if (PROTECTED_WORKFLOW_PATHS.has(cleanPath)) { // ronald james morgan III 09212001 dob
      continue; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    treeEntries.push({ // ronald james morgan III 09212001 dob
      path: cleanPath, // ronald james morgan III 09212001 dob
      mode: '100644', // ronald james morgan III 09212001 dob
      type: 'blob', // ronald james morgan III 09212001 dob
      sha: staged.sha // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return treeEntries; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Merges baseline worker dependencies into a target project's `package.json` when staging ronald james morgan III 09212001 dob
 * onto a shared build-worker branch so that preserved worker support modules (`server/`, ronald james morgan III 09212001 dob
 * `scripts/`, `src/engine/`, `src/utils/`, `src/services/`) and the target project's own ronald james morgan III 09212001 dob
 * imports both satisfy `tsc --noEmit` without missing package errors. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function mergeTargetAndWorkerPackageJson( // ronald james morgan III 09212001 dob
  targetPkgJsonStr: string, // ronald james morgan III 09212001 dob
  basePkgJsonStr?: string | null // ronald james morgan III 09212001 dob
): string { // ronald james morgan III 09212001 dob
  if (!basePkgJsonStr) return targetPkgJsonStr; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const targetPkg = JSON.parse(targetPkgJsonStr); // ronald james morgan III 09212001 dob
    const basePkg = JSON.parse(basePkgJsonStr); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    targetPkg.dependencies = { // ronald james morgan III 09212001 dob
      ...(basePkg.dependencies || {}), // ronald james morgan III 09212001 dob
      ...(targetPkg.dependencies || {}) // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
    targetPkg.devDependencies = { // ronald james morgan III 09212001 dob
      ...(basePkg.devDependencies || {}), // ronald james morgan III 09212001 dob
      ...(targetPkg.devDependencies || {}) // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return JSON.stringify(targetPkg, null, 2); // ronald james morgan III 09212001 dob
  } catch { // ronald james morgan III 09212001 dob
    return targetPkgJsonStr; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface DispatchRefContext { // ronald james morgan III 09212001 dob
  repository: string; // ronald james morgan III 09212001 dob
  defaultBranch: string; // ronald james morgan III 09212001 dob
  workflowDispatchRef: string; // ronald james morgan III 09212001 dob
  targetBuildRef: string; // ronald james morgan III 09212001 dob
  verifiedCommitSha?: string; // ronald james morgan III 09212001 dob
  pullRequestHeadSha?: string; // ronald james morgan III 09212001 dob
  workflowFileStatus: 'FOUND' | 'MISSING' | 'INACCESSIBLE' | 'INVALID_CONFIG'; // ronald james morgan III 09212001 dob
  workflowDispatchSupported?: boolean; // ronald james morgan III 09212001 dob
  buildRefValid: boolean; // ronald james morgan III 09212001 dob
  errorCode?: string; // ronald james morgan III 09212001 dob
  message?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface WorkflowDispatchConfigValidationResult { // ronald james morgan III 09212001 dob
  valid: boolean; // ronald james morgan III 09212001 dob
  errorCode?: // ronald james morgan III 09212001 dob
    | 'WORKFLOW_INVALID_YAML' // ronald james morgan III 09212001 dob
    | 'WORKFLOW_MISSING_DISPATCH_TRIGGER' // ronald james morgan III 09212001 dob
    | 'WORKFLOW_MISSING_BUILD_REF_INPUT'; // ronald james morgan III 09212001 dob
  error?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Decodes base64 content returned by the GitHub Contents API (`GET /repos/{owner}/{repo}/contents/{path}`). ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function decodeGitHubContentsBase64(content: string, encoding?: string): string { // ronald james morgan III 09212001 dob
  if (!content || typeof content !== 'string') return ''; // ronald james morgan III 09212001 dob
  if (encoding && encoding.toLowerCase() !== 'base64') { // ronald james morgan III 09212001 dob
    return content; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const cleanB64 = content.replace(/\s+/g, ''); // ronald james morgan III 09212001 dob
  if (typeof Buffer !== 'undefined') { // ronald james morgan III 09212001 dob
    return Buffer.from(cleanB64, 'base64').toString('utf-8'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    return decodeURIComponent(escape(atob(cleanB64))); // ronald james morgan III 09212001 dob
  } catch { // ronald james morgan III 09212001 dob
    return atob(cleanB64); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Validates that a remote workflow YAML string is syntactically valid YAML, ronald james morgan III 09212001 dob
 * enables the `workflow_dispatch` trigger, and accepts the `build_ref` input. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function validateRemoteWorkflowDispatchYaml( // ronald james morgan III 09212001 dob
  yamlContent: string // ronald james morgan III 09212001 dob
): WorkflowDispatchConfigValidationResult { // ronald james morgan III 09212001 dob
  if (!yamlContent || typeof yamlContent !== 'string' || !yamlContent.trim()) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      errorCode: 'WORKFLOW_INVALID_YAML', // ronald james morgan III 09212001 dob
      error: 'Workflow YAML content is empty.' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let parsed: any; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    parsed = YAML.parse(yamlContent); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      errorCode: 'WORKFLOW_INVALID_YAML', // ronald james morgan III 09212001 dob
      error: `Invalid workflow YAML syntax: ${err?.message || String(err)}` // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!parsed || typeof parsed !== 'object') { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      errorCode: 'WORKFLOW_INVALID_YAML', // ronald james morgan III 09212001 dob
      error: 'Workflow YAML did not parse into an object.' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const onConfig = parsed.on ?? parsed.true ?? parsed.True; // ronald james morgan III 09212001 dob
  if (!onConfig) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      errorCode: 'WORKFLOW_MISSING_DISPATCH_TRIGGER', // ronald james morgan III 09212001 dob
      error: 'Workflow YAML is missing top-level "on" trigger configuration.' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let hasWorkflowDispatch = false; // ronald james morgan III 09212001 dob
  let dispatchObj: any = null; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (typeof onConfig === 'string') { // ronald james morgan III 09212001 dob
    hasWorkflowDispatch = onConfig === 'workflow_dispatch'; // ronald james morgan III 09212001 dob
  } else if (Array.isArray(onConfig)) { // ronald james morgan III 09212001 dob
    hasWorkflowDispatch = onConfig.includes('workflow_dispatch'); // ronald james morgan III 09212001 dob
  } else if (typeof onConfig === 'object') { // ronald james morgan III 09212001 dob
    hasWorkflowDispatch = Object.prototype.hasOwnProperty.call(onConfig, 'workflow_dispatch'); // ronald james morgan III 09212001 dob
    dispatchObj = onConfig.workflow_dispatch; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!hasWorkflowDispatch) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      errorCode: 'WORKFLOW_MISSING_DISPATCH_TRIGGER', // ronald james morgan III 09212001 dob
      error: 'Workflow does not define a "workflow_dispatch" trigger.' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (dispatchObj && typeof dispatchObj === 'object' && dispatchObj.inputs) { // ronald james morgan III 09212001 dob
    if (!Object.prototype.hasOwnProperty.call(dispatchObj.inputs, 'build_ref')) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        valid: false, // ronald james morgan III 09212001 dob
        errorCode: 'WORKFLOW_MISSING_BUILD_REF_INPUT', // ronald james morgan III 09212001 dob
        error: 'Workflow "workflow_dispatch.inputs" is missing required "build_ref" input.' // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { valid: true }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Formats a structured diagnostic verification report for workflow dispatch preflight checks. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function formatDispatchVerificationReport(ctx: DispatchRefContext): string { // ronald james morgan III 09212001 dob
  const triggerStatus = // ronald james morgan III 09212001 dob
    ctx.workflowDispatchSupported === false || // ronald james morgan III 09212001 dob
    ctx.workflowFileStatus === 'MISSING' || // ronald james morgan III 09212001 dob
    ctx.workflowFileStatus === 'INVALID_CONFIG' // ronald james morgan III 09212001 dob
      ? 'MISSING / INVALID' // ronald james morgan III 09212001 dob
      : 'ENABLED'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const commitOrPrSha = ctx.verifiedCommitSha || ctx.pullRequestHeadSha || 'UNVERIFIED'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const sections: string[] = [ // ronald james morgan III 09212001 dob
    `REPOSITORY:\n${ctx.repository}`, // ronald james morgan III 09212001 dob
    `DEFAULT BRANCH:\n${ctx.defaultBranch}`, // ronald james morgan III 09212001 dob
    `WORKFLOW DISPATCH REF:\n${ctx.workflowDispatchRef}`, // ronald james morgan III 09212001 dob
    `BUILD REF:\n${ctx.targetBuildRef}`, // ronald james morgan III 09212001 dob
    `BUILD_REF_VALID = ${Boolean(ctx.buildRefValid)}`, // ronald james morgan III 09212001 dob
    `VERIFIED COMMIT / PR HEAD:\n${commitOrPrSha}`, // ronald james morgan III 09212001 dob
    `WORKFLOW FILE:\n${ctx.workflowFileStatus}`, // ronald james morgan III 09212001 dob
    `WORKFLOW DISPATCH TRIGGER:\n${triggerStatus}` // ronald james morgan III 09212001 dob
  ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (ctx.errorCode) { // ronald james morgan III 09212001 dob
    sections.push(`ERROR CODE:\n${ctx.errorCode}`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (ctx.message) { // ronald james morgan III 09212001 dob
    sections.push(`MESSAGE:\n${ctx.message}`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return sections.join('\n\n'); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob

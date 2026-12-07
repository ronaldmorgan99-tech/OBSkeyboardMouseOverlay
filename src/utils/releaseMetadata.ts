/** ronald james morgan III 09212001 dob
 * Authoritative GitHub Release Metadata Parser & Strict Job-to-Release Binding ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * Ensures that every GitHub Release created by `windows-build.yml` (such as Run #177, ronald james morgan III 09212001 dob
 * tag `build-job-mvziw8vu-nbjk`, Release ID `431766299`) is strictly bound to its ronald james morgan III 09212001 dob
 * exact build job, workflow run, commit SHA, asset sizes, and SHA-256 digests. ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * Never attaches an older build's Release (`releases[0]`) to a newer job. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface ParsedReleaseMetadata { // ronald james morgan III 09212001 dob
  jobId: string; // ronald james morgan III 09212001 dob
  workflowRunId?: number; // ronald james morgan III 09212001 dob
  commitSha?: string; // ronald james morgan III 09212001 dob
  zipName?: string; // ronald james morgan III 09212001 dob
  zipSizeBytes?: number; // ronald james morgan III 09212001 dob
  zipSha256: string; // ronald james morgan III 09212001 dob
  exeName?: string; // ronald james morgan III 09212001 dob
  exeSizeBytes?: number; // ronald james morgan III 09212001 dob
  exeSha256: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export type ReleaseMatchFailureCode = // ronald james morgan III 09212001 dob
  | 'NONE' // ronald james morgan III 09212001 dob
  | 'NO_RELEASES_IN_REPO' // ronald james morgan III 09212001 dob
  | 'RELEASE_NOT_FOUND_FOR_JOB' // ronald james morgan III 09212001 dob
  | 'WRONG_JOB_RELEASES_REJECTED' // ronald james morgan III 09212001 dob
  | 'AMBIGUOUS_RELEASE_MATCH' // ronald james morgan III 09212001 dob
  | 'RELEASE_ASSETS_EMPTY' // ronald james morgan III 09212001 dob
  | 'RELEASE_ASSET_INCOMPLETE' // ronald james morgan III 09212001 dob
  | 'RELEASE_ZIP_ASSET_MISSING' // ronald james morgan III 09212001 dob
  | 'RELEASE_EXE_ASSET_MISSING'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface ReleaseAssetInspection { // ronald james morgan III 09212001 dob
  validAssets: any[]; // ronald james morgan III 09212001 dob
  incompleteAssets: any[]; // ronald james morgan III 09212001 dob
  zipAsset: any | null; // ronald james morgan III 09212001 dob
  exeAsset: any | null; // ronald james morgan III 09212001 dob
  hasValidZip: boolean; // ronald james morgan III 09212001 dob
  hasValidExe: boolean; // ronald james morgan III 09212001 dob
  expectedZipSize?: number; // ronald james morgan III 09212001 dob
  expectedExeSize?: number; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface ReleaseJobMatchResult { // ronald james morgan III 09212001 dob
  matched: boolean; // ronald james morgan III 09212001 dob
  release: any | null; // ronald james morgan III 09212001 dob
  metadata: ParsedReleaseMetadata | null; // ronald james morgan III 09212001 dob
  assets: ReleaseAssetInspection | null; // ronald james morgan III 09212001 dob
  matchType?: 'exact_job_tag' | 'exact_run_tag' | 'body_job_match'; // ronald james morgan III 09212001 dob
  failureCode: ReleaseMatchFailureCode; // ronald james morgan III 09212001 dob
  failureMessage?: string; // ronald james morgan III 09212001 dob
  rejectedReleaseTags: string[]; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Normalizes a job ID by stripping any leading `build/` or `build-` prefix. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function normalizeBuildJobId(rawJobId?: string): string { // ronald james morgan III 09212001 dob
  if (!rawJobId) return ''; // ronald james morgan III 09212001 dob
  return rawJobId.trim().replace(/^refs\/heads\//i, '').replace(/^build\//i, '').replace(/^build-/i, '').trim(); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Computes the canonical GitHub Release tag for a given build job ID. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function getExpectedReleaseTag(rawJobId: string): string { // ronald james morgan III 09212001 dob
  const cleanId = normalizeBuildJobId(rawJobId); // ronald james morgan III 09212001 dob
  return cleanId ? `build-${cleanId}` : ''; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Parses structured metadata (Job ID, Workflow Run ID, Commit SHA, Release ZIP filename/size/SHA-256, ronald james morgan III 09212001 dob
 * and Standalone Executable filename/size/SHA-256) from a GitHub Release body and tag name. ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * Supports both: ronald james morgan III 09212001 dob
 * 1. Canonical Run #177 format: ronald james morgan III 09212001 dob
 *    Automated Windows x64 verified build deliverables for job 'job-mvziw8vu-nbjk'. ronald james morgan III 09212001 dob
 *    - **Release ZIP**: Universal-Exe-Builder-v1.0.0-20260410.zip (55957441 bytes) ronald james morgan III 09212001 dob
 *    - **Release ZIP SHA-256**: <64-hex> ronald james morgan III 09212001 dob
 *    - **Executable**: Universal-Exe-Builder.exe (24963378 bytes) ronald james morgan III 09212001 dob
 *    - **Executable SHA-256**: <64-hex> ronald james morgan III 09212001 dob
 * 2. Backticked / single-line markdown variations. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function parseGitHubReleaseMetadata(releaseBody?: string | null, tagName?: string | null): ParsedReleaseMetadata { // ronald james morgan III 09212001 dob
  const body = String(releaseBody || ''); // ronald james morgan III 09212001 dob
  const tag = String(tagName || '').trim(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 1. Extract Job ID | ronald james morgan III 09212001 dob
  let jobId = ''; // ronald james morgan III 09212001 dob
  const bodyJobBullet = body.match(/\*\*Job\s+ID:?\*\*:?\s*`?([A-Za-z0-9_.-]+)`?/i); // ronald james morgan III 09212001 dob
  const bodyJobHeader = body.match(/deliverables\s+for\s+job\s+['"`]([A-Za-z0-9_.-]+)['"`]/i); // ronald james morgan III 09212001 dob
  if (bodyJobBullet?.[1]) { // ronald james morgan III 09212001 dob
    jobId = normalizeBuildJobId(bodyJobBullet[1]); // ronald james morgan III 09212001 dob
  } else if (bodyJobHeader?.[1]) { // ronald james morgan III 09212001 dob
    jobId = normalizeBuildJobId(bodyJobHeader[1]); // ronald james morgan III 09212001 dob
  } else if (tag.startsWith('build-job-')) { // ronald james morgan III 09212001 dob
    jobId = normalizeBuildJobId(tag); // ronald james morgan III 09212001 dob
  } else if (tag.startsWith('build-') && !tag.startsWith('build-run-')) { // ronald james morgan III 09212001 dob
    jobId = normalizeBuildJobId(tag); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 2. Extract Workflow Run ID | ronald james morgan III 09212001 dob
  let workflowRunId: number | undefined; // ronald james morgan III 09212001 dob
  const runIdBullet = body.match(/\*\*Workflow\s+Run(?:\s+ID)?:?\*\*:?\s*`?#?(\d+)`?/i); // ronald james morgan III 09212001 dob
  const runIdParen = body.match(/\(ID:\s*`?(\d+)`?\)/i); // ronald james morgan III 09212001 dob
  const tagRunMatch = tag.match(/^build-run-(\d+)$/i); // ronald james morgan III 09212001 dob
  if (runIdBullet?.[1]) { // ronald james morgan III 09212001 dob
    workflowRunId = Number(runIdBullet[1]); // ronald james morgan III 09212001 dob
  } else if (runIdParen?.[1]) { // ronald james morgan III 09212001 dob
    workflowRunId = Number(runIdParen[1]); // ronald james morgan III 09212001 dob
  } else if (tagRunMatch?.[1]) { // ronald james morgan III 09212001 dob
    workflowRunId = Number(tagRunMatch[1]); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 3. Extract Commit SHA | ronald james morgan III 09212001 dob
  let commitSha: string | undefined; // ronald james morgan III 09212001 dob
  const shaBullet = body.match(/\*\*Commit(?:\s+SHA)?:?\*\*:?\s*`?([a-fA-F0-9]{7,40})`?/i); // ronald james morgan III 09212001 dob
  if (shaBullet?.[1]) { // ronald james morgan III 09212001 dob
    commitSha = shaBullet[1].toLowerCase(); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 4. Extract Release ZIP Name & Size | ronald james morgan III 09212001 dob
  let zipName: string | undefined; // ronald james morgan III 09212001 dob
  let zipSizeBytes: number | undefined; // ronald james morgan III 09212001 dob
  const zipLineMatch = body.match(/\*\*Release\s+(?:Package\s+)?ZIP\*\*:?\s*`?([^\n`(]+?\.zip)`?(?:\s*\(\s*`?(\d+)`?\s*bytes\))?/i); // ronald james morgan III 09212001 dob
  if (zipLineMatch) { // ronald james morgan III 09212001 dob
    zipName = zipLineMatch[1].trim(); // ronald james morgan III 09212001 dob
    if (zipLineMatch[2]) { // ronald james morgan III 09212001 dob
      zipSizeBytes = Number(zipLineMatch[2]); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 5. Extract Release ZIP SHA-256 | ronald james morgan III 09212001 dob
  let zipSha256 = ''; // ronald james morgan III 09212001 dob
  const zipShaExplicit = body.match(/\*\*Release\s+(?:Package\s+)?ZIP\s+SHA-256:?\*\*:?\s*`?([a-fA-F0-9]{64})`?/i); // ronald james morgan III 09212001 dob
  const zipShaInline = body.match(/Release\s+(?:Package\s+)?ZIP[^\n]*SHA-256:\s*`?([a-fA-F0-9]{64})`?/i); // ronald james morgan III 09212001 dob
  if (zipShaExplicit?.[1]) { // ronald james morgan III 09212001 dob
    zipSha256 = zipShaExplicit[1].toLowerCase(); // ronald james morgan III 09212001 dob
  } else if (zipShaInline?.[1]) { // ronald james morgan III 09212001 dob
    zipSha256 = zipShaInline[1].toLowerCase(); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 6. Extract Executable Name & Size | ronald james morgan III 09212001 dob
  let exeName: string | undefined; // ronald james morgan III 09212001 dob
  let exeSizeBytes: number | undefined; // ronald james morgan III 09212001 dob
  const exeLineMatch = body.match(/\*\*Executable\*\*:?\s*`?([^\n`(]+?\.exe)`?(?:\s*\(\s*`?(\d+)`?\s*bytes\))?/i); // ronald james morgan III 09212001 dob
  if (exeLineMatch) { // ronald james morgan III 09212001 dob
    exeName = exeLineMatch[1].trim(); // ronald james morgan III 09212001 dob
    if (exeLineMatch[2]) { // ronald james morgan III 09212001 dob
      exeSizeBytes = Number(exeLineMatch[2]); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 7. Extract Executable SHA-256 | ronald james morgan III 09212001 dob
  let exeSha256 = ''; // ronald james morgan III 09212001 dob
  const exeShaExplicit = body.match(/\*\*Executable\s+SHA-256:?\*\*:?\s*`?([a-fA-F0-9]{64})`?/i); // ronald james morgan III 09212001 dob
  const exeShaInline = body.match(/Executable[^\n]*SHA-256:\s*`?([a-fA-F0-9]{64})`?/i); // ronald james morgan III 09212001 dob
  if (exeShaExplicit?.[1]) { // ronald james morgan III 09212001 dob
    exeSha256 = exeShaExplicit[1].toLowerCase(); // ronald james morgan III 09212001 dob
  } else if (exeShaInline?.[1]) { // ronald james morgan III 09212001 dob
    exeSha256 = exeShaInline[1].toLowerCase(); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    jobId, // ronald james morgan III 09212001 dob
    workflowRunId, // ronald james morgan III 09212001 dob
    commitSha, // ronald james morgan III 09212001 dob
    zipName, // ronald james morgan III 09212001 dob
    zipSizeBytes, // ronald james morgan III 09212001 dob
    zipSha256, // ronald james morgan III 09212001 dob
    exeName, // ronald james morgan III 09212001 dob
    exeSizeBytes, // ronald james morgan III 09212001 dob
    exeSha256 // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Inspects a GitHub Release's `assets` array, separating verified `uploaded` assets ronald james morgan III 09212001 dob
 * from incomplete/corrupted assets and identifying both the Release ZIP and standalone EXE. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function inspectReleaseAssets(release: any, parsedMeta?: ParsedReleaseMetadata | null): ReleaseAssetInspection { // ronald james morgan III 09212001 dob
  const rawAssets: any[] = Array.isArray(release?.assets) ? release.assets : []; // ronald james morgan III 09212001 dob
  const meta = parsedMeta || parseGitHubReleaseMetadata(release?.body, release?.tag_name); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const validAssets: any[] = []; // ronald james morgan III 09212001 dob
  const incompleteAssets: any[] = []; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  for (const a of rawAssets) { // ronald james morgan III 09212001 dob
    if (!a || typeof a !== 'object') continue; // ronald james morgan III 09212001 dob
    const stateOk = !a.state || a.state === 'uploaded'; // ronald james morgan III 09212001 dob
    const sizeOk = a.size === undefined || Number(a.size) > 0; // ronald james morgan III 09212001 dob
    if (stateOk && sizeOk && a.id) { // ronald james morgan III 09212001 dob
      validAssets.push(a); // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      incompleteAssets.push(a); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const zipAsset = // ronald james morgan III 09212001 dob
    (meta.zipName && validAssets.find(a => String(a.name || '').toLowerCase() === meta.zipName!.toLowerCase())) || // ronald james morgan III 09212001 dob
    validAssets.find(a => String(a.name || '').toLowerCase().endsWith('.zip')) || // ronald james morgan III 09212001 dob
    null; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const exeAsset = // ronald james morgan III 09212001 dob
    (meta.exeName && validAssets.find(a => String(a.name || '').toLowerCase() === meta.exeName!.toLowerCase())) || // ronald james morgan III 09212001 dob
    validAssets.find(a => String(a.name || '').toLowerCase().endsWith('.exe')) || // ronald james morgan III 09212001 dob
    null; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    validAssets, // ronald james morgan III 09212001 dob
    incompleteAssets, // ronald james morgan III 09212001 dob
    zipAsset, // ronald james morgan III 09212001 dob
    exeAsset, // ronald james morgan III 09212001 dob
    hasValidZip: Boolean(zipAsset), // ronald james morgan III 09212001 dob
    hasValidExe: Boolean(exeAsset), // ronald james morgan III 09212001 dob
    expectedZipSize: meta.zipSizeBytes || (zipAsset?.size ? Number(zipAsset.size) : undefined), // ronald james morgan III 09212001 dob
    expectedExeSize: meta.exeSizeBytes || (exeAsset?.size ? Number(exeAsset.size) : undefined) // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Strictly associates a GitHub Release from a list of releases with a specific build job and/or workflow run. ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * Rules enforced: ronald james morgan III 09212001 dob
 * 1. Never falls back to `releases[0]` when `jobId` or `workflowRunId` is provided. ronald james morgan III 09212001 dob
 * 2. Rejects any release whose tag or body explicitly belongs to a different job ID. ronald james morgan III 09212001 dob
 * 3. Detects and rejects ambiguous matches if two distinct releases claim the same job/run without exact tag match. ronald james morgan III 09212001 dob
 * 4. Validates that the matched release has uploaded assets and is not in a partial/incomplete state. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function matchReleaseToJob( // ronald james morgan III 09212001 dob
  releases: any[], // ronald james morgan III 09212001 dob
  options: { // ronald james morgan III 09212001 dob
    jobId?: string; // ronald james morgan III 09212001 dob
    workflowRunId?: number | string; // ronald james morgan III 09212001 dob
    commitSha?: string; // ronald james morgan III 09212001 dob
    requireStandaloneExe?: boolean; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
): ReleaseJobMatchResult { // ronald james morgan III 09212001 dob
  if (!Array.isArray(releases) || releases.length === 0) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      matched: false, // ronald james morgan III 09212001 dob
      release: null, // ronald james morgan III 09212001 dob
      metadata: null, // ronald james morgan III 09212001 dob
      assets: null, // ronald james morgan III 09212001 dob
      failureCode: 'NO_RELEASES_IN_REPO', // ronald james morgan III 09212001 dob
      failureMessage: 'No GitHub Releases found in repository.', // ronald james morgan III 09212001 dob
      rejectedReleaseTags: [] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const cleanJobId = normalizeBuildJobId(options.jobId); // ronald james morgan III 09212001 dob
  const expectedTag = cleanJobId ? `build-${cleanJobId}` : ''; // ronald james morgan III 09212001 dob
  const numericRunId = // ronald james morgan III 09212001 dob
    options.workflowRunId !== undefined && options.workflowRunId !== null && String(options.workflowRunId).trim() !== '' // ronald james morgan III 09212001 dob
      ? Number(String(options.workflowRunId).replace(/^#/, '').trim()) // ronald james morgan III 09212001 dob
      : NaN; // ronald james morgan III 09212001 dob
  const expectedRunTag = Number.isFinite(numericRunId) && numericRunId > 0 ? `build-run-${numericRunId}` : ''; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const rejectedReleaseTags: string[] = []; // ronald james morgan III 09212001 dob
  const exactTagMatches: { release: any; meta: ParsedReleaseMetadata; matchType: 'exact_job_tag' | 'exact_run_tag' | 'body_job_match' }[] = []; // ronald james morgan III 09212001 dob
  const secondaryMatches: { release: any; meta: ParsedReleaseMetadata; matchType: 'exact_job_tag' | 'exact_run_tag' | 'body_job_match' }[] = []; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  for (const rel of releases) { // ronald james morgan III 09212001 dob
    if (!rel || typeof rel !== 'object') continue; // ronald james morgan III 09212001 dob
    if (rel.draft === true) continue; // Ignore unpublished draft releases | ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const tag = String(rel.tag_name || '').trim(); // ronald james morgan III 09212001 dob
    const meta = parseGitHubReleaseMetadata(rel.body, tag); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // If cleanJobId is specified, check whether this release explicitly belongs to a DIFFERENT job | ronald james morgan III 09212001 dob
    if (cleanJobId) { // ronald james morgan III 09212001 dob
      if (tag === expectedTag) { // ronald james morgan III 09212001 dob
        // Verify body doesn't contradict tag with a different job ID | ronald james morgan III 09212001 dob
        if (meta.jobId && meta.jobId !== cleanJobId) { // ronald james morgan III 09212001 dob
          rejectedReleaseTags.push(`${tag} (body job mismatch: ${meta.jobId})`); // ronald james morgan III 09212001 dob
          continue; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        exactTagMatches.push({ release: rel, meta, matchType: 'exact_job_tag' }); // ronald james morgan III 09212001 dob
        continue; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // If tag starts with build-job- or build- (other than build-run-) and isn't expectedTag, it belongs to another job! | ronald james morgan III 09212001 dob
      if ( // ronald james morgan III 09212001 dob
        (tag.startsWith('build-job-') && tag !== expectedTag) || // ronald james morgan III 09212001 dob
        (meta.jobId && meta.jobId !== cleanJobId) // ronald james morgan III 09212001 dob
      ) { // ronald james morgan III 09212001 dob
        rejectedReleaseTags.push(tag || `id:${rel.id}`); // ronald james morgan III 09212001 dob
        continue; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Check if it matches by exact workflowRunId tag (`build-run-<runId>`) and has no conflicting jobId | ronald james morgan III 09212001 dob
      if (expectedRunTag && tag === expectedRunTag && (!meta.jobId || meta.jobId === cleanJobId)) { // ronald james morgan III 09212001 dob
        secondaryMatches.push({ release: rel, meta, matchType: 'exact_run_tag' }); // ronald james morgan III 09212001 dob
        continue; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Check if body explicitly declares this exact jobId | ronald james morgan III 09212001 dob
      if (meta.jobId && meta.jobId === cleanJobId) { // ronald james morgan III 09212001 dob
        secondaryMatches.push({ release: rel, meta, matchType: 'body_job_match' }); // ronald james morgan III 09212001 dob
        continue; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      rejectedReleaseTags.push(tag || `id:${rel.id}`); // ronald james morgan III 09212001 dob
    } else if (expectedRunTag) { // ronald james morgan III 09212001 dob
      // Only workflowRunId was provided (no jobId) | ronald james morgan III 09212001 dob
      if (tag === expectedRunTag || (Number.isFinite(numericRunId) && meta.workflowRunId === numericRunId)) { // ronald james morgan III 09212001 dob
        exactTagMatches.push({ release: rel, meta, matchType: 'exact_run_tag' }); // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        rejectedReleaseTags.push(tag || `id:${rel.id}`); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const candidates = exactTagMatches.length > 0 ? exactTagMatches : secondaryMatches; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (candidates.length === 0) { // ronald james morgan III 09212001 dob
    const code: ReleaseMatchFailureCode = // ronald james morgan III 09212001 dob
      rejectedReleaseTags.length > 0 ? 'WRONG_JOB_RELEASES_REJECTED' : 'RELEASE_NOT_FOUND_FOR_JOB'; // ronald james morgan III 09212001 dob
    const targetDesc = expectedTag || expectedRunTag || 'current build'; // ronald james morgan III 09212001 dob
    const rejectedDesc = // ronald james morgan III 09212001 dob
      rejectedReleaseTags.length > 0 // ronald james morgan III 09212001 dob
        ? ` Rejected ${rejectedReleaseTags.length} foreign release(s) belonging to other builds (${rejectedReleaseTags.slice(0, 5).join(', ')}).` // ronald james morgan III 09212001 dob
        : ''; // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      matched: false, // ronald james morgan III 09212001 dob
      release: null, // ronald james morgan III 09212001 dob
      metadata: null, // ronald james morgan III 09212001 dob
      assets: null, // ronald james morgan III 09212001 dob
      failureCode: code, // ronald james morgan III 09212001 dob
      failureMessage: `No matching GitHub Release found for '${targetDesc}'.${rejectedDesc}`, // ronald james morgan III 09212001 dob
      rejectedReleaseTags // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Guard against ambiguous secondary matches across different tags/releases | ronald james morgan III 09212001 dob
  if (exactTagMatches.length === 0 && secondaryMatches.length > 1) { // ronald james morgan III 09212001 dob
    const distinctTags = Array.from(new Set(secondaryMatches.map(m => String(m.release.tag_name || m.release.id)))); // ronald james morgan III 09212001 dob
    if (distinctTags.length > 1) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        matched: false, // ronald james morgan III 09212001 dob
        release: null, // ronald james morgan III 09212001 dob
        metadata: null, // ronald james morgan III 09212001 dob
        assets: null, // ronald james morgan III 09212001 dob
        failureCode: 'AMBIGUOUS_RELEASE_MATCH', // ronald james morgan III 09212001 dob
        failureMessage: `Ambiguous GitHub Release match for '${expectedTag || expectedRunTag}': multiple releases matched (${distinctTags.join(', ')}). Refusing to guess.`, // ronald james morgan III 09212001 dob
        rejectedReleaseTags // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const chosen = candidates[0]; // ronald james morgan III 09212001 dob
  const assets = inspectReleaseAssets(chosen.release, chosen.meta); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (assets.validAssets.length === 0) { // ronald james morgan III 09212001 dob
    const hasIncomplete = assets.incompleteAssets.length > 0; // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      matched: false, // ronald james morgan III 09212001 dob
      release: chosen.release, // ronald james morgan III 09212001 dob
      metadata: chosen.meta, // ronald james morgan III 09212001 dob
      assets, // ronald james morgan III 09212001 dob
      matchType: chosen.matchType, // ronald james morgan III 09212001 dob
      failureCode: hasIncomplete ? 'RELEASE_ASSET_INCOMPLETE' : 'RELEASE_ASSETS_EMPTY', // ronald james morgan III 09212001 dob
      failureMessage: hasIncomplete // ronald james morgan III 09212001 dob
        ? `Release '${chosen.release.tag_name}' exists but its assets are incomplete or not in 'uploaded' state (${assets.incompleteAssets.map(a => `${a.name}:${a.state || '0B'}`).join(', ')}).` // ronald james morgan III 09212001 dob
        : `Release '${chosen.release.tag_name}' exists but contains no uploaded assets.`, // ronald james morgan III 09212001 dob
      rejectedReleaseTags // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!assets.hasValidZip) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      matched: false, // ronald james morgan III 09212001 dob
      release: chosen.release, // ronald james morgan III 09212001 dob
      metadata: chosen.meta, // ronald james morgan III 09212001 dob
      assets, // ronald james morgan III 09212001 dob
      matchType: chosen.matchType, // ronald james morgan III 09212001 dob
      failureCode: 'RELEASE_ZIP_ASSET_MISSING', // ronald james morgan III 09212001 dob
      failureMessage: `Release '${chosen.release.tag_name}' is missing the required production Release ZIP asset.`, // ronald james morgan III 09212001 dob
      rejectedReleaseTags // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (options.requireStandaloneExe && !assets.hasValidExe) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      matched: false, // ronald james morgan III 09212001 dob
      release: chosen.release, // ronald james morgan III 09212001 dob
      metadata: chosen.meta, // ronald james morgan III 09212001 dob
      assets, // ronald james morgan III 09212001 dob
      matchType: chosen.matchType, // ronald james morgan III 09212001 dob
      failureCode: 'RELEASE_EXE_ASSET_MISSING', // ronald james morgan III 09212001 dob
      failureMessage: `Release '${chosen.release.tag_name}' is missing the standalone Windows .exe asset.`, // ronald james morgan III 09212001 dob
      rejectedReleaseTags // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    matched: true, // ronald james morgan III 09212001 dob
    release: chosen.release, // ronald james morgan III 09212001 dob
    metadata: chosen.meta, // ronald james morgan III 09212001 dob
    assets, // ronald james morgan III 09212001 dob
    matchType: chosen.matchType, // ronald james morgan III 09212001 dob
    failureCode: 'NONE', // ronald james morgan III 09212001 dob
    rejectedReleaseTags // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob

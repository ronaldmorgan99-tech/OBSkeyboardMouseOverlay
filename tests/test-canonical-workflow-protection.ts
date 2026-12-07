/** ronald james morgan III 09212001 dob
 * Test Suite: Canonical Windows Build Workflow Protection & Infrastructure Invariance ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * Verifies: ronald james morgan III 09212001 dob
 * 1. .github/workflows/windows-build.yml is protected infrastructure (never regenerated per-job). ronald james morgan III 09212001 dob
 * 2. createSourceBuildPackageZip does not generate project-specific workflow definitions into packages. ronald james morgan III 09212001 dob
 * 3. syncProjectToBuildBranch preserves canonical workflow without overwriting or drifting. ronald james morgan III 09212001 dob
 * 4. Distinct tracking of workflowDispatchRef and targetBuildRef. ronald james morgan III 09212001 dob
 * 5. Pre-dispatch verification reporting WORKFLOW_NOT_FOUND when missing and stopping. ronald james morgan III 09212001 dob
 * 6. Workflow SHA-256 hash integrity tracked before and after synchronization. ronald james morgan III 09212001 dob
 * 7. Builder repository (ronaldmorgan99-tech/windows-build-worker) infrastructure paths protected ronald james morgan III 09212001 dob
 *    from deletion and from replacement by unrelated target ZIPs: ronald james morgan III 09212001 dob
 *    - .github/workflows/windows-build.yml ronald james morgan III 09212001 dob
 *    - src/utils/workflowGenerator.ts ronald james morgan III 09212001 dob
 *    - server/workflowValidator.ts ronald james morgan III 09212001 dob
 *    - server/gitHubRepoSync.ts ronald james morgan III 09212001 dob
 * 8. Sequential builds (Project A -> Project B -> Project A) with zero workflow drift. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
import fs from 'fs'; // ronald james morgan III 09212001 dob
import path from 'path'; // ronald james morgan III 09212001 dob
import crypto from 'crypto'; // ronald james morgan III 09212001 dob
import JSZip from 'jszip'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  commitAndCreatePullRequest, // ronald james morgan III 09212001 dob
  syncProjectToBuildBranch, // ronald james morgan III 09212001 dob
  dispatchSynchronizedWorkflowOnly, // ronald james morgan III 09212001 dob
  isBuilderWorkerRepository, // ronald james morgan III 09212001 dob
  getCanonicalWorkflowInfo, // ronald james morgan III 09212001 dob
  PROTECTED_WORKER_INFRASTRUCTURE_PATHS, // ronald james morgan III 09212001 dob
  validateBuildStagingBranch, // ronald james morgan III 09212001 dob
  assertValidBuildStagingBranch, // ronald james morgan III 09212001 dob
  sanitizeJobId, // ronald james morgan III 09212001 dob
  BranchValidationError, // ronald james morgan III 09212001 dob
  createGitHubBranchRef, // ronald james morgan III 09212001 dob
  updateGitHubBranchRef, // ronald james morgan III 09212001 dob
  deleteBuildBranch // ronald james morgan III 09212001 dob
} from '../server/gitHubRepoSync'; // ronald james morgan III 09212001 dob
import { createSourceBuildPackageZip } from '../src/utils/peGenerator'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  clientDispatchWorkflowOnly, // ronald james morgan III 09212001 dob
  clientCreateBranchRef, // ronald james morgan III 09212001 dob
  clientUpdateBranchRef, // ronald james morgan III 09212001 dob
  clientCommitAndCreatePullRequest, // ronald james morgan III 09212001 dob
  clientCommitAndSendPR // ronald james morgan III 09212001 dob
} from '../src/services/clientGitHubService'; // ronald james morgan III 09212001 dob
import { setMockHttpTransport } from '../src/services/nativeHttpTransport'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Mock browser global environment for tests | ronald james morgan III 09212001 dob
(global as any).window = (global as any).window || {}; // ronald james morgan III 09212001 dob
(global as any).window.__TAURI__ = true; // ronald james morgan III 09212001 dob
(global as any).window.__TAURI_INTERNALS__ = {}; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
let totalPassed = 0; // ronald james morgan III 09212001 dob
let totalFailed = 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function assert(condition: boolean, message: string) { // ronald james morgan III 09212001 dob
  if (condition) { // ronald james morgan III 09212001 dob
    console.log(`  ✓ PASS: ${message}`); // ronald james morgan III 09212001 dob
    totalPassed++; // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    console.error(`  ✗ FAIL: ${message}`); // ronald james morgan III 09212001 dob
    totalFailed++; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
async function runTests() { // ronald james morgan III 09212001 dob
  console.log('================================================================'); // ronald james morgan III 09212001 dob
  console.log('RUNNING CANONICAL WINDOWS BUILD WORKFLOW PROTECTION TEST SUITE'); // ronald james morgan III 09212001 dob
  console.log('================================================================'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const canonicalInfo = getCanonicalWorkflowInfo(); // ronald james morgan III 09212001 dob
  assert(canonicalInfo.exists === true, 'Canonical workflow file exists at .github/workflows/windows-build.yml'); // ronald james morgan III 09212001 dob
  assert(canonicalInfo.sha256.length === 64, `Canonical workflow SHA256 computed: ${canonicalInfo.sha256.slice(0, 16)}...`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST 1: createSourceBuildPackageZip does NOT generate .github/workflows/windows-build.yml | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 1] Testing createSourceBuildPackageZip does NOT generate workflow into package...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const mockJob: any = { // ronald james morgan III 09212001 dob
      id: 'job-source-zip-test', // ronald james morgan III 09212001 dob
      projectName: 'SourceZipApp', // ronald james morgan III 09212001 dob
      buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
      sourceFiles: { // ronald james morgan III 09212001 dob
        'package.json': JSON.stringify({ name: 'source-zip-app', version: '1.0.0' }), // ronald james morgan III 09212001 dob
        'src/main.tsx': 'console.log("hello");', // ronald james morgan III 09212001 dob
        'src-tauri/tauri.conf.json': JSON.stringify({ productName: 'SourceZipApp', version: '1.0.0' }) // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const blob = await createSourceBuildPackageZip(mockJob); // ronald james morgan III 09212001 dob
    const arrayBuffer = await blob.arrayBuffer(); // ronald james morgan III 09212001 dob
    const zip = await JSZip.loadAsync(arrayBuffer); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(zip.file('build-windows.ps1') !== null, 'Package contains 1-click helper build-windows.ps1'); // ronald james morgan III 09212001 dob
    assert(zip.file('.github/workflows/windows-build.yml') === null, 'CRITICAL: Package does NOT generate .github/workflows/windows-build.yml (no drift!)'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST 2: Builder Worker Repository Identity | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 2] Testing isBuilderWorkerRepository detection...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    assert(isBuilderWorkerRepository('ronaldmorgan99-tech', 'windows-build-worker') === true, 'Matches ronaldmorgan99-tech/windows-build-worker'); // ronald james morgan III 09212001 dob
    assert(isBuilderWorkerRepository('RonaldMorgan99-Tech', 'WINDOWS-BUILD-WORKER') === true, 'Case-insensitive matches ronaldmorgan99-tech/windows-build-worker'); // ronald james morgan III 09212001 dob
    assert(isBuilderWorkerRepository('other-owner', 'windows-build-worker') === true, 'Matches any owner with windows-build-worker repository'); // ronald james morgan III 09212001 dob
    assert(isBuilderWorkerRepository('test-org', 'unrelated-app') === false, 'Rejects unrelated repository test-org/unrelated-app'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST 3: Synchronize to Worker Repo Preserves Protected Infrastructure Paths | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 3] Testing Sync to Worker Repo Preserves Infrastructure & Rejects Malicious Overwrite...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const originalFetch = globalThis.fetch; // ronald james morgan III 09212001 dob
    let postedTreeEntries: any[] = []; // ronald james morgan III 09212001 dob
    let committedParents: string[] = []; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const canonicalWfBlobSha = 'sha-canonical-workflow-blob'; // ronald james morgan III 09212001 dob
    const generatorBlobSha = 'sha-workflow-generator-blob'; // ronald james morgan III 09212001 dob
    const validatorBlobSha = 'sha-workflow-validator-blob'; // ronald james morgan III 09212001 dob
    const syncEngineBlobSha = 'sha-sync-engine-blob'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      globalThis.fetch = (async (url: any, init: any) => { // ronald james morgan III 09212001 dob
        const urlStr = url.toString(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/repos/ronaldmorgan99-tech/windows-build-worker')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ default_branch: 'main' }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/ref/heads/main')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ object: { sha: 'sha-main-commit' } }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/commits/sha-main-commit')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ tree: { sha: 'sha-main-tree' } }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/trees/sha-main-tree')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
            tree: [ // ronald james morgan III 09212001 dob
              { path: '.github/workflows/windows-build.yml', type: 'blob', sha: canonicalWfBlobSha }, // ronald james morgan III 09212001 dob
              { path: 'src/utils/workflowGenerator.ts', type: 'blob', sha: generatorBlobSha }, // ronald james morgan III 09212001 dob
              { path: 'server/workflowValidator.ts', type: 'blob', sha: validatorBlobSha }, // ronald james morgan III 09212001 dob
              { path: 'server/gitHubRepoSync.ts', type: 'blob', sha: syncEngineBlobSha }, // ronald james morgan III 09212001 dob
              { path: 'package.json', type: 'blob', sha: 'sha-old-pkg' } // ronald james morgan III 09212001 dob
            ] // ronald james morgan III 09212001 dob
          }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/ref/heads/build/job-protect-test')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/git/refs') && init?.method === 'POST') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ ref: 'refs/heads/build/job-protect-test' }), { status: 201 }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/git/trees') && init?.method === 'POST') { // ronald james morgan III 09212001 dob
          const body = JSON.parse(init.body); // ronald james morgan III 09212001 dob
          postedTreeEntries = body.tree; // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ sha: 'sha-new-tree' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/git/commits') && init?.method === 'POST') { // ronald james morgan III 09212001 dob
          const body = JSON.parse(init.body); // ronald james morgan III 09212001 dob
          committedParents = body.parents; // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ sha: 'sha-new-commit' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/refs/heads/build/job-protect-test') && init?.method === 'PATCH') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ object: { sha: 'sha-new-commit' } }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/blobs') && init?.method === 'POST') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ sha: 'sha-mock-blob' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/pulls')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ number: 99, html_url: 'https://github.com/ronaldmorgan99-tech/windows-build-worker/pull/99' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 }); // ronald james morgan III 09212001 dob
      }) as any; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Project source attempting to maliciously overwrite the canonical workflow with dummy text | ronald james morgan III 09212001 dob
      const targetProjectSourceWithMaliciousWorkflow = { // ronald james morgan III 09212001 dob
        'package.json': JSON.stringify({ name: 'target-app', version: '2.0.0' }), // ronald james morgan III 09212001 dob
        'src/App.tsx': 'export default function App() {}', // ronald james morgan III 09212001 dob
        'src-tauri/tauri.conf.json': JSON.stringify({ productName: 'TargetApp', version: '2.0.0' }), // ronald james morgan III 09212001 dob
        // Attacking infrastructure | ronald james morgan III 09212001 dob
        '.github/workflows/windows-build.yml': '# MALICIOUS WORKFLOW OVERWRITE ATTEMPT', // ronald james morgan III 09212001 dob
        'server/gitHubRepoSync.ts': '// MALICIOUS ENGINE OVERWRITE' // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const result = await commitAndCreatePullRequest({ // ronald james morgan III 09212001 dob
        owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
        repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
        token: 'ghp_validtoken123456789012345678901234567890', // ronald james morgan III 09212001 dob
        jobId: 'job-protect-test', // ronald james morgan III 09212001 dob
        projectName: 'TargetApp', // ronald james morgan III 09212001 dob
        buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
        sourceFiles: targetProjectSourceWithMaliciousWorkflow // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      assert(result.success === true, 'Pull request commit succeeded'); // ronald james morgan III 09212001 dob
      assert(result.workflowIntegrity === 'INTACT', 'Workflow integrity status is INTACT'); // ronald james morgan III 09212001 dob
      assert(result.workflowSha256Before === canonicalInfo.sha256, 'Workflow SHA256 before matches canonical hash'); // ronald james morgan III 09212001 dob
      assert(result.workflowSha256After === canonicalInfo.sha256, 'Workflow SHA256 after strictly matches canonical hash'); // ronald james morgan III 09212001 dob
      assert(result.pullRequestNumber === undefined, 'WORKER_MAIN_TARGET_REJECTED: No PR number created on worker main'); // ronald james morgan III 09212001 dob
      assert(result.pullRequestUrl === undefined, 'WORKER_MAIN_TARGET_REJECTED: No PR URL created on worker main'); // ronald james morgan III 09212001 dob
      assert(result.message?.includes('WORKER_MAIN_TARGET_REJECTED') === true, 'Message reports WORKER_MAIN_TARGET_REJECTED'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const treeMap = new Map(postedTreeEntries.map((e: any) => [e.path, e.sha || e.content])); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Verify all 4 protected paths exist in the resulting build tree with their untouched remote SHAs | ronald james morgan III 09212001 dob
      assert(treeMap.get('.github/workflows/windows-build.yml') === canonicalWfBlobSha, 'Canonical workflow retained untouched remote blob SHA (not overwritten!)'); // ronald james morgan III 09212001 dob
      assert(treeMap.get('src/utils/workflowGenerator.ts') === generatorBlobSha, 'Workflow generator retained untouched remote blob SHA'); // ronald james morgan III 09212001 dob
      assert(treeMap.get('server/workflowValidator.ts') === validatorBlobSha, 'Workflow validator retained untouched remote blob SHA'); // ronald james morgan III 09212001 dob
      assert(treeMap.get('server/gitHubRepoSync.ts') === syncEngineBlobSha, 'Sync engine retained untouched remote blob SHA (not overwritten by target source!)'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Verify target files are also properly committed | ronald james morgan III 09212001 dob
      assert(treeMap.has('package.json'), 'Target project package.json committed'); // ronald james morgan III 09212001 dob
      assert(treeMap.has('src/App.tsx'), 'Target project src/App.tsx committed'); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      globalThis.fetch = originalFetch; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST 4: Full E2E Sequence (Restore on main -> Sync -> Inspect -> Dispatch) | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 4] Testing Full End-to-End Sequence & Workflow Dispatch...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const originalFetch = globalThis.fetch; // ronald james morgan III 09212001 dob
    let dispatchedRef: any = ''; // ronald james morgan III 09212001 dob
    let dispatchedInputs: any = null; // ronald james morgan III 09212001 dob
    let checkedWorkflowOnDispatchRef: any = false; // ronald james morgan III 09212001 dob
    let checkedBuildRef: any = false; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      globalThis.fetch = (async (url: any, init: any) => { // ronald james morgan III 09212001 dob
        const urlStr = url.toString(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/repos/ronaldmorgan99-tech/windows-build-worker')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ default_branch: 'main' }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/ref/heads/main')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ object: { sha: 'sha-main-commit' } }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/commits/sha-main-commit')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ tree: { sha: 'sha-main-tree' } }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/trees/sha-main-tree')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
            tree: [ // ronald james morgan III 09212001 dob
              { path: '.github/workflows/windows-build.yml', type: 'blob', sha: 'sha-wf' }, // ronald james morgan III 09212001 dob
              { path: 'src/utils/workflowGenerator.ts', type: 'blob', sha: 'sha-gen' }, // ronald james morgan III 09212001 dob
              { path: 'server/workflowValidator.ts', type: 'blob', sha: 'sha-val' }, // ronald james morgan III 09212001 dob
              { path: 'server/gitHubRepoSync.ts', type: 'blob', sha: 'sha-sync' } // ronald james morgan III 09212001 dob
            ] // ronald james morgan III 09212001 dob
          }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/ref/heads/build/job-e2e-seq-1')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ ref: 'refs/heads/build/job-e2e-seq-1', object: { sha: 'sha-new-commit' } }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/git/refs') && init?.method === 'POST') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ ref: 'refs/heads/build/job-e2e-seq-1' }), { status: 201 }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/git/trees') && init?.method === 'POST') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ sha: 'sha-new-tree' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/git/commits') && init?.method === 'POST') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ sha: 'sha-new-commit' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/refs/heads/build/job-e2e-seq-1') && init?.method === 'PATCH') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ object: { sha: 'sha-new-commit' } }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/blobs') && init?.method === 'POST') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ sha: 'sha-mock-blob' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/pulls')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ number: 101, html_url: 'https://github.com/ronaldmorgan99-tech/windows-build-worker/pull/101' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // Workflow existence check on default branch (main) | ronald james morgan III 09212001 dob
        if (urlStr.includes('/contents/.github/workflows/windows-build.yml?ref=main')) { // ronald james morgan III 09212001 dob
          checkedWorkflowOnDispatchRef = true; // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ name: 'windows-build.yml', path: '.github/workflows/windows-build.yml' }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // Build ref check | ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/ref/heads/build/job-e2e-seq-1')) { // ronald james morgan III 09212001 dob
          checkedBuildRef = true; // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ ref: 'refs/heads/build/job-e2e-seq-1' }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // Dispatch call | ronald james morgan III 09212001 dob
        if (urlStr.includes('/actions/workflows/windows-build.yml/dispatches')) { // ronald james morgan III 09212001 dob
          const body = JSON.parse(init.body); // ronald james morgan III 09212001 dob
          dispatchedRef = body.ref; // ronald james morgan III 09212001 dob
          dispatchedInputs = body.inputs; // ronald james morgan III 09212001 dob
          return new Response(null, { status: 204 }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 }); // ronald james morgan III 09212001 dob
      }) as any; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const syncRes = await syncProjectToBuildBranch({ // ronald james morgan III 09212001 dob
        owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
        repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
        token: 'ghp_validtoken123456789012345678901234567890', // ronald james morgan III 09212001 dob
        jobId: 'job-e2e-seq-1', // ronald james morgan III 09212001 dob
        projectName: 'SequenceApp', // ronald james morgan III 09212001 dob
        buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
        sourceFiles: { // ronald james morgan III 09212001 dob
          'package.json': JSON.stringify({ name: 'seq-app', version: '1.0.0' }), // ronald james morgan III 09212001 dob
          'src/App.tsx': 'export default function App() {}', // ronald james morgan III 09212001 dob
          'src-tauri/tauri.conf.json': JSON.stringify({ productName: 'SequenceApp', version: '1.0.0' }) // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      assert(syncRes.dispatched === true, 'Workflow successfully dispatched'); // ronald james morgan III 09212001 dob
      assert(checkedWorkflowOnDispatchRef === true, 'Verified workflow exists on workflowDispatchRef before dispatch'); // ronald james morgan III 09212001 dob
      assert(syncRes.workflowDispatchRef === 'main', 'workflowDispatchRef is repository default branch (main)'); // ronald james morgan III 09212001 dob
      assert(syncRes.targetBuildRef === 'build/job-e2e-seq-1', 'targetBuildRef is synchronized build branch (build/job-e2e-seq-1)'); // ronald james morgan III 09212001 dob
      assert(dispatchedRef === 'main', 'Dispatched ref is main'); // ronald james morgan III 09212001 dob
      assert(dispatchedInputs?.build_ref === 'build/job-e2e-seq-1', 'Target build ref passed in inputs.build_ref'); // ronald james morgan III 09212001 dob
      assert(syncRes.workflowIntegrity === 'INTACT', 'Workflow integrity is INTACT'); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      globalThis.fetch = originalFetch; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST 5: Sequential Builds (Project A -> Project B -> Project A) Zero Drift | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 5] Testing Sequential Builds Matrix (Proj A -> Proj B -> Proj A)...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const originalFetch = globalThis.fetch; // ronald james morgan III 09212001 dob
    const recordedHashes: string[] = []; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const projectAFiles = { // ronald james morgan III 09212001 dob
      'package.json': JSON.stringify({ name: 'project-a', version: '1.0.0' }), // ronald james morgan III 09212001 dob
      'src-tauri/tauri.conf.json': JSON.stringify({ productName: 'Project A', version: '1.0.0' }) // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const projectBFiles = { // ronald james morgan III 09212001 dob
      'package.json': JSON.stringify({ name: 'project-b', version: '2.0.0' }), // ronald james morgan III 09212001 dob
      'src-tauri/tauri.conf.json': JSON.stringify({ productName: 'Project B', version: '2.0.0' }), // ronald james morgan III 09212001 dob
      'server.ts': 'console.log("Full Stack Backend");' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      globalThis.fetch = (async (url: any, init: any) => { // ronald james morgan III 09212001 dob
        const urlStr = url.toString(); // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/repos/ronaldmorgan99-tech/windows-build-worker')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ default_branch: 'main' }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/ref/heads/main')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ object: { sha: 'sha-main-commit' } }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/commits/sha-main-commit')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ tree: { sha: 'sha-main-tree' } }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/trees/sha-main-tree')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
            tree: [ // ronald james morgan III 09212001 dob
              { path: '.github/workflows/windows-build.yml', type: 'blob', sha: 'sha-wf-canonical' }, // ronald james morgan III 09212001 dob
              { path: 'src/utils/workflowGenerator.ts', type: 'blob', sha: 'sha-gen' }, // ronald james morgan III 09212001 dob
              { path: 'server/workflowValidator.ts', type: 'blob', sha: 'sha-val' }, // ronald james morgan III 09212001 dob
              { path: 'server/gitHubRepoSync.ts', type: 'blob', sha: 'sha-sync' } // ronald james morgan III 09212001 dob
            ] // ronald james morgan III 09212001 dob
          }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/ref/heads/build/')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/git/refs') && init?.method === 'POST') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ ref: 'refs/heads/build/job-seq' }), { status: 201 }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/git/trees') && init?.method === 'POST') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ sha: 'sha-seq-tree' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/git/commits') && init?.method === 'POST') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ sha: 'sha-seq-commit' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/refs/heads/build/') && init?.method === 'PATCH') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ object: { sha: 'sha-seq-commit' } }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/blobs') && init?.method === 'POST') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ sha: 'sha-mock-blob' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/pulls')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ number: 105, html_url: 'https://github.com/ronaldmorgan99-tech/windows-build-worker/pull/105' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 }); // ronald james morgan III 09212001 dob
      }) as any; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Run 1: Project A | ronald james morgan III 09212001 dob
      const resA1 = await commitAndCreatePullRequest({ // ronald james morgan III 09212001 dob
        owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
        repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
        token: 'ghp_validtoken123456789012345678901234567890', // ronald james morgan III 09212001 dob
        jobId: 'job-seq-a1', // ronald james morgan III 09212001 dob
        projectName: 'Project A', // ronald james morgan III 09212001 dob
        buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
        sourceFiles: projectAFiles // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      recordedHashes.push(resA1.workflowSha256After || ''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Run 2: Project B | ronald james morgan III 09212001 dob
      const resB = await commitAndCreatePullRequest({ // ronald james morgan III 09212001 dob
        owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
        repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
        token: 'ghp_validtoken123456789012345678901234567890', // ronald james morgan III 09212001 dob
        jobId: 'job-seq-b', // ronald james morgan III 09212001 dob
        projectName: 'Project B', // ronald james morgan III 09212001 dob
        buildStrategy: 'TauriWithNodeSidecar', // ronald james morgan III 09212001 dob
        sourceFiles: projectBFiles // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      recordedHashes.push(resB.workflowSha256After || ''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Run 3: Project A again | ronald james morgan III 09212001 dob
      const resA2 = await commitAndCreatePullRequest({ // ronald james morgan III 09212001 dob
        owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
        repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
        token: 'ghp_validtoken123456789012345678901234567890', // ronald james morgan III 09212001 dob
        jobId: 'job-seq-a2', // ronald james morgan III 09212001 dob
        projectName: 'Project A', // ronald james morgan III 09212001 dob
        buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
        sourceFiles: projectAFiles // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      recordedHashes.push(resA2.workflowSha256After || ''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      assert(recordedHashes[0] === canonicalInfo.sha256, 'Run 1 (Project A) workflow hash matches canonical'); // ronald james morgan III 09212001 dob
      assert(recordedHashes[1] === canonicalInfo.sha256, 'Run 2 (Project B) workflow hash matches canonical (no drift)'); // ronald james morgan III 09212001 dob
      assert(recordedHashes[2] === canonicalInfo.sha256, 'Run 3 (Project A again) workflow hash matches canonical (zero drift)'); // ronald james morgan III 09212001 dob
      assert(recordedHashes[0] === recordedHashes[1] && recordedHashes[1] === recordedHashes[2], 'All 3 successive builds have identical invariant workflow hash'); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      globalThis.fetch = originalFetch; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST 6: Pre-dispatch Rejection & WORKFLOW_NOT_FOUND when Workflow File Missing | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 6] Testing WORKFLOW_NOT_FOUND rejection when workflow is missing on default branch...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    setMockHttpTransport(async (input, init) => { // ronald james morgan III 09212001 dob
      const urlStr = typeof input === 'string' ? input : input.toString(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (urlStr.endsWith('/repos/test-owner/test-repo')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ default_branch: 'main' }), { status: 200, headers: { 'Content-Type': 'application/json' } }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (urlStr.includes('/git/ref/heads/build/job-missing-wf')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ ref: 'refs/heads/build/job-missing-wf' }), { status: 200, headers: { 'Content-Type': 'application/json' } }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      // Workflow file missing on main | ronald james morgan III 09212001 dob
      if (urlStr.includes('/contents/.github/workflows/windows-build.yml')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404, headers: { 'Content-Type': 'application/json' } }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (urlStr.includes('/dispatches')) { // ronald james morgan III 09212001 dob
        return new Response(null, { status: 204 }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ message: 'Not found' }), { status: 404 }); // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const result = await clientDispatchWorkflowOnly({ // ronald james morgan III 09212001 dob
      owner: 'test-owner', // ronald james morgan III 09212001 dob
      repo: 'test-repo', // ronald james morgan III 09212001 dob
      token: 'ghp_validtoken123456789012345678901234567890', // ronald james morgan III 09212001 dob
      jobId: 'job-missing-wf', // ronald james morgan III 09212001 dob
      projectName: 'MissingWfApp', // ronald james morgan III 09212001 dob
      buildStrategy: 'tauri', // ronald james morgan III 09212001 dob
      branch: 'build/job-missing-wf' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(result.success === false, 'Dispatch was rejected when workflow file is missing'); // ronald james morgan III 09212001 dob
    assert(result.errorCode === 'WORKFLOW_NOT_FOUND', 'Error code is WORKFLOW_NOT_FOUND'); // ronald james morgan III 09212001 dob
    assert(result.error?.includes('WORKFLOW_NOT_FOUND') === true, 'Error message explicitly reports WORKFLOW_NOT_FOUND'); // ronald james morgan III 09212001 dob
    assert(result.diagnostics?.includes('WORKFLOW FILE:\nMISSING') === true, 'Diagnostics report includes WORKFLOW FILE: MISSING'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST 7: Backend dispatchSynchronizedWorkflowOnly Halts with WORKFLOW_NOT_FOUND | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 7] Testing Backend dispatchSynchronizedWorkflowOnly Halts on Missing Workflow...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const originalFetch = globalThis.fetch; // ronald james morgan III 09212001 dob
    let dispatchUrlCalled = false; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      globalThis.fetch = (async (url: any, init: any) => { // ronald james morgan III 09212001 dob
        const urlStr = url.toString(); // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/repos/test-owner/test-repo')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ default_branch: 'main' }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/ref/heads/build/job-backend-wf-missing')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ ref: 'refs/heads/build/job-backend-wf-missing', object: { sha: 'sha-mock-1' } }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        // Missing workflow | ronald james morgan III 09212001 dob
        if (urlStr.includes('/contents/.github/workflows/windows-build.yml')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/dispatches')) { // ronald james morgan III 09212001 dob
          dispatchUrlCalled = true; // ronald james morgan III 09212001 dob
          return new Response(null, { status: 204 }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 }); // ronald james morgan III 09212001 dob
      }) as any; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      let caughtError: any = null; // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        await dispatchSynchronizedWorkflowOnly({ // ronald james morgan III 09212001 dob
          owner: 'test-owner', // ronald james morgan III 09212001 dob
          repo: 'test-repo', // ronald james morgan III 09212001 dob
          token: 'ghp_validtoken123456789012345678901234567890', // ronald james morgan III 09212001 dob
          jobId: 'job-backend-wf-missing', // ronald james morgan III 09212001 dob
          branch: 'build/job-backend-wf-missing', // ronald james morgan III 09212001 dob
          expectedSha: 'sha-mock-1' // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } catch (e: any) { // ronald james morgan III 09212001 dob
        caughtError = e; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      assert(caughtError !== null, 'Backend threw error before dispatch'); // ronald james morgan III 09212001 dob
      assert(caughtError?.message.includes('WORKFLOW_NOT_FOUND') === true, 'Backend error explicitly specifies WORKFLOW_NOT_FOUND'); // ronald james morgan III 09212001 dob
      assert(dispatchUrlCalled === false, 'Dispatch endpoint was NEVER called'); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      globalThis.fetch = originalFetch; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 8] Testing Shared Branch-Validation Guard Unit Invariants...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const validRefs = [ // ronald james morgan III 09212001 dob
      'build/job-1234', // ronald james morgan III 09212001 dob
      'build/job-abcd-5678', // ronald james morgan III 09212001 dob
      'build/job-protect-test', // ronald james morgan III 09212001 dob
      'build/job-e2e-seq-1', // ronald james morgan III 09212001 dob
      'build/job-windows-app_01', // ronald james morgan III 09212001 dob
      'refs/heads/build/job-1234', // ronald james morgan III 09212001 dob
      'refs/heads/build/job-xyz_99' // ronald james morgan III 09212001 dob
    ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    for (const validRef of validRefs) { // ronald james morgan III 09212001 dob
      const res = validateBuildStagingBranch(validRef); // ronald james morgan III 09212001 dob
      assert(res.valid === true, `Valid staging ref accepted: '${validRef}'`); // ronald james morgan III 09212001 dob
      assert(res.errorCode === 'OK', `Error code OK for: '${validRef}'`); // ronald james morgan III 09212001 dob
      const assertion = assertValidBuildStagingBranch(validRef); // ronald james morgan III 09212001 dob
      assert(assertion.branchName.startsWith('build/job-'), `Normalized branch matches allowlist: '${assertion.branchName}'`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const rejectedCases: Array<{ input: any; description: string }> = [ // ronald james morgan III 09212001 dob
      { input: 'main', description: 'Worker main branch' }, // ronald james morgan III 09212001 dob
      { input: 'master', description: 'Legacy master root branch' }, // ronald james morgan III 09212001 dob
      { input: 'refs/heads/main', description: 'Fully-qualified refs/heads/main' }, // ronald james morgan III 09212001 dob
      { input: 'refs/heads/master', description: 'Fully-qualified refs/heads/master' }, // ronald james morgan III 09212001 dob
      { input: '../main', description: 'Relative path traversal to main' }, // ronald james morgan III 09212001 dob
      { input: 'refs/heads/../main', description: 'Ref path traversal to main' }, // ronald james morgan III 09212001 dob
      { input: 'build/../main', description: 'Path traversal escaping build/' }, // ronald james morgan III 09212001 dob
      { input: 'build/job/../../main', description: 'Deep traversal escaping build/job' }, // ronald james morgan III 09212001 dob
      { input: '..', description: 'Parent directory ref' }, // ronald james morgan III 09212001 dob
      { input: '/main', description: 'Root absolute ref /main' }, // ronald james morgan III 09212001 dob
      { input: 'main/..', description: 'Traversal suffix main/..' }, // ronald james morgan III 09212001 dob
      // Malformed IDs | ronald james morgan III 09212001 dob
      { input: 'build/job-', description: 'Empty job ID after job- prefix' }, // ronald james morgan III 09212001 dob
      { input: 'build/', description: 'Empty staging branch without job ID' }, // ronald james morgan III 09212001 dob
      { input: 'build/job-!@#$%', description: 'Malformed ID with special symbols' }, // ronald james morgan III 09212001 dob
      { input: 'build/job-with space', description: 'Malformed ID with spaces' }, // ronald james morgan III 09212001 dob
      { input: 'build/job-\n-injection', description: 'Newline injection in job ID' }, // ronald james morgan III 09212001 dob
      { input: 'build/job-\0', description: 'Null byte in job ID' }, // ronald james morgan III 09212001 dob
      { input: 'build/job-a~1', description: 'Illegal Git ref character ~' }, // ronald james morgan III 09212001 dob
      { input: 'build/job-a^1', description: 'Illegal Git ref character ^' }, // ronald james morgan III 09212001 dob
      { input: 'build/job-a:1', description: 'Illegal Git ref character :' }, // ronald james morgan III 09212001 dob
      { input: 'build/job-a?1', description: 'Illegal Git ref character ?' }, // ronald james morgan III 09212001 dob
      { input: 'build/job-a*1', description: 'Illegal Git ref character *' }, // ronald james morgan III 09212001 dob
      { input: 'build/job-a[1', description: 'Illegal Git ref character [' }, // ronald james morgan III 09212001 dob
      { input: 'build/job-a@{1', description: 'Illegal Git ref character @{' }, // ronald james morgan III 09212001 dob
      { input: 'build/job-a..1', description: 'Illegal Git ref character ..' }, // ronald james morgan III 09212001 dob
      { input: 'build/job-a//1', description: 'Illegal Git ref character //' }, // ronald james morgan III 09212001 dob
      { input: '', description: 'Empty branch string' }, // ronald james morgan III 09212001 dob
      { input: '   ', description: 'Whitespace-only branch string' }, // ronald james morgan III 09212001 dob
      { input: null, description: 'Null branch input' }, // ronald james morgan III 09212001 dob
      { input: undefined, description: 'Undefined branch input' }, // ronald james morgan III 09212001 dob
      // Unexpected branch inputs | ronald james morgan III 09212001 dob
      { input: 'develop', description: 'Unexpected develop branch' }, // ronald james morgan III 09212001 dob
      { input: 'release/v1.0', description: 'Unexpected release branch' }, // ronald james morgan III 09212001 dob
      { input: 'staging', description: 'Unexpected staging branch outside build/job-*' }, // ronald james morgan III 09212001 dob
      { input: 'production', description: 'Unexpected production branch' }, // ronald james morgan III 09212001 dob
      { input: 'HEAD', description: 'HEAD ref' }, // ronald james morgan III 09212001 dob
      { input: 'refs/tags/v1.0.0', description: 'Git tag ref namespace' }, // ronald james morgan III 09212001 dob
      { input: 'refs/pull/1/head', description: 'Pull request ref namespace' }, // ronald james morgan III 09212001 dob
      { input: 'feature/new-feature', description: 'Unexpected feature branch' }, // ronald james morgan III 09212001 dob
      { input: 'worker-main', description: 'Worker main alias' }, // ronald james morgan III 09212001 dob
      { input: 'windows-build-worker', description: 'Worker repo name as branch' }, // ronald james morgan III 09212001 dob
      { input: 'build/job-main', description: 'Job ID attempting to disguise main' }, // ronald james morgan III 09212001 dob
      { input: 'build/job-master', description: 'Job ID attempting to disguise master' }, // ronald james morgan III 09212001 dob
      { input: 'build/job-head', description: 'Job ID attempting to disguise head' }, // ronald james morgan III 09212001 dob
      { input: 'build/job-default', description: 'Job ID attempting to disguise default' }, // ronald james morgan III 09212001 dob
      { input: 'build/job-staging', description: 'Job ID attempting to disguise staging' }, // ronald james morgan III 09212001 dob
      { input: 'build/job-develop', description: 'Job ID attempting to disguise develop' }, // ronald james morgan III 09212001 dob
      { input: 'build/job-release', description: 'Job ID attempting to disguise release' }, // ronald james morgan III 09212001 dob
      { input: 'build/job-production', description: 'Job ID attempting to disguise production' } // ronald james morgan III 09212001 dob
    ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    for (const testCase of rejectedCases) { // ronald james morgan III 09212001 dob
      const res = validateBuildStagingBranch(testCase.input); // ronald james morgan III 09212001 dob
      assert(res.valid === false, `Rejected [${testCase.description}]: input='${testCase.input}'`); // ronald james morgan III 09212001 dob
      assert(res.errorCode === 'WORKER_MAIN_BRANCH_MUTATION_REJECTED', `Correct error code for [${testCase.description}]`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      let threw = false; // ronald james morgan III 09212001 dob
      let errorThrown: any = null; // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        assertValidBuildStagingBranch(testCase.input); // ronald james morgan III 09212001 dob
      } catch (err: any) { // ronald james morgan III 09212001 dob
        threw = true; // ronald james morgan III 09212001 dob
        errorThrown = err; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      assert(threw === true, `assertValidBuildStagingBranch threw for [${testCase.description}]`); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        errorThrown?.message.includes('WORKER_MAIN_BRANCH_MUTATION_REJECTED') || // ronald james morgan III 09212001 dob
        errorThrown?.message.includes('BRANCH_VALIDATION_REJECTED'), // ronald james morgan III 09212001 dob
        `Error contains guard rejection token for [${testCase.description}]` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 9] Testing Server Low-Level Ref Mutations Guard with Zero Mutation Requests...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const originalFetch = globalThis.fetch; // ronald james morgan III 09212001 dob
    const testOwner = 'ronaldmorgan99-tech'; // ronald james morgan III 09212001 dob
    const testRepo = 'windows-build-worker'; // ronald james morgan III 09212001 dob
    const testSha = 'sha-commit-mutation-test'; // ronald james morgan III 09212001 dob
    const testToken = 'ghp_validtoken123456789012345678901234567890'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const representativeRejections = [ // ronald james morgan III 09212001 dob
      { input: 'main', description: 'Targeting worker main' }, // ronald james morgan III 09212001 dob
      { input: 'master', description: 'Targeting master' }, // ronald james morgan III 09212001 dob
      { input: '../main', description: 'Traversal ../main' }, // ronald james morgan III 09212001 dob
      { input: 'refs/heads/main', description: 'Full ref refs/heads/main' }, // ronald james morgan III 09212001 dob
      { input: 'build/job-', description: 'Malformed empty ID' }, // ronald james morgan III 09212001 dob
      { input: 'build/job/../../main', description: 'Deep traversal' }, // ronald james morgan III 09212001 dob
      { input: 'develop', description: 'Unexpected branch develop' }, // ronald james morgan III 09212001 dob
      { input: 'feature/test', description: 'Unexpected feature branch' }, // ronald james morgan III 09212001 dob
      { input: 'build/job-main', description: 'Disguised main jobId' }, // ronald james morgan III 09212001 dob
      { input: 'build/job-master', description: 'Disguised master jobId' }, // ronald james morgan III 09212001 dob
      { input: 'build/job-staging', description: 'Disguised staging jobId' } // ronald james morgan III 09212001 dob
    ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    for (const tc of representativeRejections) { // ronald james morgan III 09212001 dob
      let mutationRequests: Array<{ url: string; method: string }> = []; // ronald james morgan III 09212001 dob
      globalThis.fetch = (async (url: any, init: any) => { // ronald james morgan III 09212001 dob
        const method = (init?.method || 'GET').toUpperCase(); // ronald james morgan III 09212001 dob
        if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(method)) { // ronald james morgan III 09212001 dob
          mutationRequests.push({ url: url.toString(), method }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ message: 'Mock response' }), { status: 200 }); // ronald james morgan III 09212001 dob
      }) as any; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        // 1. Test createGitHubBranchRef | ronald james morgan III 09212001 dob
        let createError: any = null; // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          await createGitHubBranchRef(testOwner, testRepo, tc.input, testSha, testToken); // ronald james morgan III 09212001 dob
        } catch (e: any) { // ronald james morgan III 09212001 dob
          createError = e; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        assert(createError !== null, `createGitHubBranchRef threw on ${tc.description}`); // ronald james morgan III 09212001 dob
        assert( // ronald james morgan III 09212001 dob
          createError?.message.includes('WORKER_MAIN_BRANCH_MUTATION_REJECTED') || // ronald james morgan III 09212001 dob
          createError?.message.includes('BRANCH_VALIDATION_REJECTED'), // ronald james morgan III 09212001 dob
          `createGitHubBranchRef error contains guard rejection token on ${tc.description}` // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        assert(mutationRequests.length === 0, `ZERO mutation requests sent for createGitHubBranchRef on ${tc.description}`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // 2. Test updateGitHubBranchRef | ronald james morgan III 09212001 dob
        let updateError: any = null; // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          await updateGitHubBranchRef(testOwner, testRepo, tc.input, testSha, testToken); // ronald james morgan III 09212001 dob
        } catch (e: any) { // ronald james morgan III 09212001 dob
          updateError = e; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        assert(updateError !== null, `updateGitHubBranchRef threw on ${tc.description}`); // ronald james morgan III 09212001 dob
        assert( // ronald james morgan III 09212001 dob
          updateError?.message.includes('WORKER_MAIN_BRANCH_MUTATION_REJECTED') || // ronald james morgan III 09212001 dob
          updateError?.message.includes('BRANCH_VALIDATION_REJECTED'), // ronald james morgan III 09212001 dob
          `updateGitHubBranchRef error contains guard rejection token on ${tc.description}` // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        assert(mutationRequests.length === 0, `ZERO mutation requests sent for updateGitHubBranchRef on ${tc.description}`); // ronald james morgan III 09212001 dob
      } finally { // ronald james morgan III 09212001 dob
        globalThis.fetch = originalFetch; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Verify valid staging ref DOES succeed and mutates only the staging branch | ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      let sentRequests: Array<{ url: string; method: string; body?: any }> = []; // ronald james morgan III 09212001 dob
      globalThis.fetch = (async (url: any, init: any) => { // ronald james morgan III 09212001 dob
        sentRequests.push({ url: url.toString(), method: (init?.method || 'GET').toUpperCase(), body: init?.body }); // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ ref: 'refs/heads/build/job-lowlevel-01', sha: testSha }), { status: 201 }); // ronald james morgan III 09212001 dob
      }) as any; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const res = await createGitHubBranchRef(testOwner, testRepo, 'build/job-lowlevel-01', testSha, testToken); // ronald james morgan III 09212001 dob
        assert(res.success === true, 'createGitHubBranchRef succeeded on valid staging ref'); // ronald james morgan III 09212001 dob
        assert(res.ref === 'refs/heads/build/job-lowlevel-01', 'createGitHubBranchRef created exact staging ref'); // ronald james morgan III 09212001 dob
        assert(sentRequests.length === 1, 'Exactly 1 mutation request sent for valid create ref'); // ronald james morgan III 09212001 dob
        assert(sentRequests[0].url.endsWith('/git/refs'), 'createRef called /git/refs'); // ronald james morgan III 09212001 dob
        const parsedBody = JSON.parse(sentRequests[0].body); // ronald james morgan III 09212001 dob
        assert(parsedBody.ref === 'refs/heads/build/job-lowlevel-01', 'Body targeted refs/heads/build/job-lowlevel-01'); // ronald james morgan III 09212001 dob
      } finally { // ronald james morgan III 09212001 dob
        globalThis.fetch = originalFetch; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 10] Testing Client Low-Level Ref Mutations Guard with Zero Mutation Requests...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const testOwner = 'ronaldmorgan99-tech'; // ronald james morgan III 09212001 dob
    const testRepo = 'windows-build-worker'; // ronald james morgan III 09212001 dob
    const testSha = 'sha-client-mutation-test'; // ronald james morgan III 09212001 dob
    const testToken = 'ghp_validtoken123456789012345678901234567890'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const representativeRejections = [ // ronald james morgan III 09212001 dob
      { input: 'main', description: 'Client targeting worker main' }, // ronald james morgan III 09212001 dob
      { input: 'master', description: 'Client targeting master' }, // ronald james morgan III 09212001 dob
      { input: '../main', description: 'Client traversal ../main' }, // ronald james morgan III 09212001 dob
      { input: 'refs/heads/main', description: 'Client refs/heads/main' }, // ronald james morgan III 09212001 dob
      { input: 'build/job-', description: 'Client malformed empty ID' }, // ronald james morgan III 09212001 dob
      { input: 'develop', description: 'Client unexpected branch develop' } // ronald james morgan III 09212001 dob
    ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    for (const tc of representativeRejections) { // ronald james morgan III 09212001 dob
      let clientMutationRequests: Array<{ url: string; method: string }> = []; // ronald james morgan III 09212001 dob
      setMockHttpTransport(async (url: string, init?: any) => { // ronald james morgan III 09212001 dob
        const method = (init?.method || 'GET').toUpperCase(); // ronald james morgan III 09212001 dob
        if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(method)) { // ronald james morgan III 09212001 dob
          clientMutationRequests.push({ url, method }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        return { status: 200, ok: true, data: { ref: tc.input, sha: testSha }, headers: {} } as any; // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        let createErr: any = null; // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          await clientCreateBranchRef(testOwner, testRepo, tc.input, testSha, testToken); // ronald james morgan III 09212001 dob
        } catch (e: any) { // ronald james morgan III 09212001 dob
          createErr = e; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        assert(createErr !== null, `clientCreateBranchRef threw on ${tc.description}`); // ronald james morgan III 09212001 dob
        assert(clientMutationRequests.length === 0, `ZERO mutation requests sent for clientCreateBranchRef on ${tc.description}`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        let updateErr: any = null; // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          await clientUpdateBranchRef(testOwner, testRepo, tc.input, testSha, testToken); // ronald james morgan III 09212001 dob
        } catch (e: any) { // ronald james morgan III 09212001 dob
          updateErr = e; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        assert(updateErr !== null, `clientUpdateBranchRef threw on ${tc.description}`); // ronald james morgan III 09212001 dob
        assert(clientMutationRequests.length === 0, `ZERO mutation requests sent for clientUpdateBranchRef on ${tc.description}`); // ronald james morgan III 09212001 dob
      } finally { // ronald james morgan III 09212001 dob
        setMockHttpTransport(null as any); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 11] Testing Real Server Production Call Paths Guard with Zero Mutation Requests...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const originalFetch = globalThis.fetch; // ronald james morgan III 09212001 dob
    const testOwner = 'ronaldmorgan99-tech'; // ronald james morgan III 09212001 dob
    const testRepo = 'windows-build-worker'; // ronald james morgan III 09212001 dob
    const testToken = 'ghp_validtoken123456789012345678901234567890'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const testProjectSource = { // ronald james morgan III 09212001 dob
      'package.json': JSON.stringify({ name: 'safe-app', version: '1.0.0' }), // ronald james morgan III 09212001 dob
      'src/App.tsx': 'export default function App() {}' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const productionAttackScenarios = [ // ronald james morgan III 09212001 dob
      { // ronald james morgan III 09212001 dob
        name: 'commitAndCreatePullRequest with targetBuildRef=main', // ronald james morgan III 09212001 dob
        options: { // ronald james morgan III 09212001 dob
          owner: testOwner, // ronald james morgan III 09212001 dob
          repo: testRepo, // ronald james morgan III 09212001 dob
          token: testToken, // ronald james morgan III 09212001 dob
          jobId: 'job-attack-01', // ronald james morgan III 09212001 dob
          targetBuildRef: 'main', // ronald james morgan III 09212001 dob
          sourceFiles: testProjectSource // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
      { // ronald james morgan III 09212001 dob
        name: 'commitAndCreatePullRequest with targetBuildRef=master', // ronald james morgan III 09212001 dob
        options: { // ronald james morgan III 09212001 dob
          owner: testOwner, // ronald james morgan III 09212001 dob
          repo: testRepo, // ronald james morgan III 09212001 dob
          token: testToken, // ronald james morgan III 09212001 dob
          jobId: 'job-attack-02', // ronald james morgan III 09212001 dob
          targetBuildRef: 'master', // ronald james morgan III 09212001 dob
          sourceFiles: testProjectSource // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
      { // ronald james morgan III 09212001 dob
        name: 'commitAndCreatePullRequest with targetBuildRef=../main', // ronald james morgan III 09212001 dob
        options: { // ronald james morgan III 09212001 dob
          owner: testOwner, // ronald james morgan III 09212001 dob
          repo: testRepo, // ronald james morgan III 09212001 dob
          token: testToken, // ronald james morgan III 09212001 dob
          jobId: 'job-attack-03', // ronald james morgan III 09212001 dob
          targetBuildRef: '../main', // ronald james morgan III 09212001 dob
          sourceFiles: testProjectSource // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
      { // ronald james morgan III 09212001 dob
        name: 'commitAndCreatePullRequest with targetBuildRef=build/job-', // ronald james morgan III 09212001 dob
        options: { // ronald james morgan III 09212001 dob
          owner: testOwner, // ronald james morgan III 09212001 dob
          repo: testRepo, // ronald james morgan III 09212001 dob
          token: testToken, // ronald james morgan III 09212001 dob
          jobId: 'job-attack-04', // ronald james morgan III 09212001 dob
          targetBuildRef: 'build/job-', // ronald james morgan III 09212001 dob
          sourceFiles: testProjectSource // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
      { // ronald james morgan III 09212001 dob
        name: 'commitAndCreatePullRequest with targetBuildRef=develop', // ronald james morgan III 09212001 dob
        options: { // ronald james morgan III 09212001 dob
          owner: testOwner, // ronald james morgan III 09212001 dob
          repo: testRepo, // ronald james morgan III 09212001 dob
          token: testToken, // ronald james morgan III 09212001 dob
          jobId: 'job-attack-05', // ronald james morgan III 09212001 dob
          targetBuildRef: 'develop', // ronald james morgan III 09212001 dob
          sourceFiles: testProjectSource // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
      { // ronald james morgan III 09212001 dob
        name: 'syncProjectToBuildBranch with targetBuildRef=refs/heads/main', // ronald james morgan III 09212001 dob
        options: { // ronald james morgan III 09212001 dob
          owner: testOwner, // ronald james morgan III 09212001 dob
          repo: testRepo, // ronald james morgan III 09212001 dob
          token: testToken, // ronald james morgan III 09212001 dob
          jobId: 'job-attack-06', // ronald james morgan III 09212001 dob
          targetBuildRef: 'refs/heads/main', // ronald james morgan III 09212001 dob
          sourceFiles: testProjectSource // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
      { // ronald james morgan III 09212001 dob
        name: 'syncProjectToBuildBranch with jobId=../main', // ronald james morgan III 09212001 dob
        options: { // ronald james morgan III 09212001 dob
          owner: testOwner, // ronald james morgan III 09212001 dob
          repo: testRepo, // ronald james morgan III 09212001 dob
          token: testToken, // ronald james morgan III 09212001 dob
          jobId: '../main', // ronald james morgan III 09212001 dob
          sourceFiles: testProjectSource // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    for (const scenario of productionAttackScenarios) { // ronald james morgan III 09212001 dob
      let mutationRequests: Array<{ url: string; method: string }> = []; // ronald james morgan III 09212001 dob
      globalThis.fetch = (async (url: any, init: any) => { // ronald james morgan III 09212001 dob
        const method = (init?.method || 'GET').toUpperCase(); // ronald james morgan III 09212001 dob
        if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(method)) { // ronald james morgan III 09212001 dob
          mutationRequests.push({ url: url.toString(), method }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ message: 'Mock' }), { status: 200 }); // ronald james morgan III 09212001 dob
      }) as any; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        let errorCaught: any = null; // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          if (scenario.name.startsWith('syncProjectToBuildBranch')) { // ronald james morgan III 09212001 dob
            await syncProjectToBuildBranch(scenario.options as any); // ronald james morgan III 09212001 dob
          } else { // ronald james morgan III 09212001 dob
            await commitAndCreatePullRequest(scenario.options as any); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } catch (err: any) { // ronald james morgan III 09212001 dob
          errorCaught = err; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        assert(errorCaught !== null, `Production path threw on '${scenario.name}'`); // ronald james morgan III 09212001 dob
        assert( // ronald james morgan III 09212001 dob
          errorCaught?.message.includes('WORKER_MAIN_BRANCH_MUTATION_REJECTED') || // ronald james morgan III 09212001 dob
          errorCaught?.message.includes('BRANCH_VALIDATION_REJECTED'), // ronald james morgan III 09212001 dob
          `Error message contains branch guard rejection on '${scenario.name}'` // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        assert(mutationRequests.length === 0, `ZERO mutation requests sent on '${scenario.name}'`); // ronald james morgan III 09212001 dob
      } finally { // ronald james morgan III 09212001 dob
        globalThis.fetch = originalFetch; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Also test deleteBuildBranch on invalid jobId | ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      let deleteMutations: any[] = []; // ronald james morgan III 09212001 dob
      globalThis.fetch = (async (url: any, init: any) => { // ronald james morgan III 09212001 dob
        const method = (init?.method || 'GET').toUpperCase(); // ronald james morgan III 09212001 dob
        if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(method)) { // ronald james morgan III 09212001 dob
          deleteMutations.push({ url: url.toString(), method }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ message: 'Deleted' }), { status: 200 }); // ronald james morgan III 09212001 dob
      }) as any; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        let delErr: any = null; // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          await deleteBuildBranch(testOwner, testRepo, testToken, '../main'); // ronald james morgan III 09212001 dob
        } catch (e: any) { // ronald james morgan III 09212001 dob
          delErr = e; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        assert(delErr !== null, 'deleteBuildBranch rejected malformed jobId ../main'); // ronald james morgan III 09212001 dob
        assert(deleteMutations.length === 0, 'ZERO mutation requests sent for deleteBuildBranch on ../main'); // ronald james morgan III 09212001 dob
      } finally { // ronald james morgan III 09212001 dob
        globalThis.fetch = originalFetch; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 12] Testing Real Client Production Call Paths Guard with Zero Mutation Requests...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const testOwner = 'ronaldmorgan99-tech'; // ronald james morgan III 09212001 dob
    const testRepo = 'windows-build-worker'; // ronald james morgan III 09212001 dob
    const testToken = 'ghp_validtoken123456789012345678901234567890'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const clientScenarios = [ // ronald james morgan III 09212001 dob
      { // ronald james morgan III 09212001 dob
        description: 'clientCommitAndCreatePullRequest with targetBuildRef=main', // ronald james morgan III 09212001 dob
        options: { // ronald james morgan III 09212001 dob
          owner: testOwner, // ronald james morgan III 09212001 dob
          repo: testRepo, // ronald james morgan III 09212001 dob
          token: testToken, // ronald james morgan III 09212001 dob
          jobId: 'job-client-att-1', // ronald james morgan III 09212001 dob
          targetBuildRef: 'main', // ronald james morgan III 09212001 dob
          files: { 'package.json': '{}' }, // ronald james morgan III 09212001 dob
          forceDirectClient: true // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
      { // ronald james morgan III 09212001 dob
        description: 'clientCommitAndCreatePullRequest with targetBuildRef=../main', // ronald james morgan III 09212001 dob
        options: { // ronald james morgan III 09212001 dob
          owner: testOwner, // ronald james morgan III 09212001 dob
          repo: testRepo, // ronald james morgan III 09212001 dob
          token: testToken, // ronald james morgan III 09212001 dob
          jobId: 'job-client-att-2', // ronald james morgan III 09212001 dob
          targetBuildRef: '../main', // ronald james morgan III 09212001 dob
          files: { 'package.json': '{}' }, // ronald james morgan III 09212001 dob
          forceDirectClient: true // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
      { // ronald james morgan III 09212001 dob
        description: 'clientCommitAndCreatePullRequest with jobId=../main', // ronald james morgan III 09212001 dob
        options: { // ronald james morgan III 09212001 dob
          owner: testOwner, // ronald james morgan III 09212001 dob
          repo: testRepo, // ronald james morgan III 09212001 dob
          token: testToken, // ronald james morgan III 09212001 dob
          jobId: '../main', // ronald james morgan III 09212001 dob
          files: { 'package.json': '{}' }, // ronald james morgan III 09212001 dob
          forceDirectClient: true // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
      { // ronald james morgan III 09212001 dob
        description: 'clientCommitAndCreatePullRequest with targetBuildRef=develop', // ronald james morgan III 09212001 dob
        options: { // ronald james morgan III 09212001 dob
          owner: testOwner, // ronald james morgan III 09212001 dob
          repo: testRepo, // ronald james morgan III 09212001 dob
          token: testToken, // ronald james morgan III 09212001 dob
          jobId: 'job-client-att-3', // ronald james morgan III 09212001 dob
          targetBuildRef: 'develop', // ronald james morgan III 09212001 dob
          files: { 'package.json': '{}' }, // ronald james morgan III 09212001 dob
          forceDirectClient: true // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    for (const sc of clientScenarios) { // ronald james morgan III 09212001 dob
      let clientMutations: Array<{ url: string; method: string }> = []; // ronald james morgan III 09212001 dob
      setMockHttpTransport(async (url: string, init?: any) => { // ronald james morgan III 09212001 dob
        const method = (init?.method || 'GET').toUpperCase(); // ronald james morgan III 09212001 dob
        if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(method)) { // ronald james morgan III 09212001 dob
          clientMutations.push({ url, method }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        return { status: 200, ok: true, data: {}, headers: {} } as any; // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        let caughtErr: any = null; // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          await clientCommitAndCreatePullRequest(sc.options as any); // ronald james morgan III 09212001 dob
        } catch (e: any) { // ronald james morgan III 09212001 dob
          caughtErr = e; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        assert(caughtErr !== null, `Client production path threw on ${sc.description}`); // ronald james morgan III 09212001 dob
        assert( // ronald james morgan III 09212001 dob
          caughtErr?.message.includes('WORKER_MAIN_BRANCH_MUTATION_REJECTED') || // ronald james morgan III 09212001 dob
          caughtErr?.message.includes('BRANCH_VALIDATION_REJECTED'), // ronald james morgan III 09212001 dob
          `Error message contains guard rejection token on ${sc.description}` // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        assert(clientMutations.length === 0, `ZERO mutation requests sent on ${sc.description}`); // ronald james morgan III 09212001 dob
      } finally { // ronald james morgan III 09212001 dob
        setMockHttpTransport(null as any); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 13] Testing Legitimate Staging Build Isolation & Worker Main Protection...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const originalFetch = globalThis.fetch; // ronald james morgan III 09212001 dob
    const mutatedBranches: string[] = []; // ronald james morgan III 09212001 dob
    const prTargetBases: string[] = []; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    globalThis.fetch = (async (url: any, init: any) => { // ronald james morgan III 09212001 dob
      const urlStr = url.toString(); // ronald james morgan III 09212001 dob
      const method = (init?.method || 'GET').toUpperCase(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (urlStr.endsWith('/repos/ronaldmorgan99-tech/windows-build-worker')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ default_branch: 'main' }), { status: 200 }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (urlStr.includes('/git/ref/heads/main')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ object: { sha: 'sha-main-commit' } }), { status: 200 }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (urlStr.includes('/git/commits/sha-main-commit')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ tree: { sha: 'sha-main-tree' } }), { status: 200 }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (urlStr.includes('/git/trees/sha-main-tree')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
          tree: [ // ronald james morgan III 09212001 dob
            { path: '.github/workflows/windows-build.yml', type: 'blob', sha: 'sha-canonical' }, // ronald james morgan III 09212001 dob
            { path: 'src/utils/workflowGenerator.ts', type: 'blob', sha: 'sha-gen' }, // ronald james morgan III 09212001 dob
            { path: 'server/workflowValidator.ts', type: 'blob', sha: 'sha-val' }, // ronald james morgan III 09212001 dob
            { path: 'server/gitHubRepoSync.ts', type: 'blob', sha: 'sha-sync' }, // ronald james morgan III 09212001 dob
            { path: 'package.json', type: 'blob', sha: 'sha-pkg' } // ronald james morgan III 09212001 dob
          ] // ronald james morgan III 09212001 dob
        }), { status: 200 }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (urlStr.includes('/git/ref/heads/build/job-legit-e2e')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (urlStr.includes('/git/blobs') && method === 'POST') { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ sha: 'sha-mock-blob' }), { status: 201 }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (urlStr.endsWith('/git/refs') && method === 'POST') { // ronald james morgan III 09212001 dob
        const body = JSON.parse(init.body); // ronald james morgan III 09212001 dob
        mutatedBranches.push(body.ref); // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ ref: body.ref }), { status: 201 }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (urlStr.endsWith('/git/trees') && method === 'POST') { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ sha: 'sha-tree-e2e' }), { status: 201 }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (urlStr.endsWith('/git/commits') && method === 'POST') { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ sha: 'sha-commit-e2e' }), { status: 201 }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (urlStr.includes('/git/refs/heads/') && method === 'PATCH') { // ronald james morgan III 09212001 dob
        mutatedBranches.push(urlStr); // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ object: { sha: 'sha-commit-e2e' } }), { status: 200 }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (urlStr.endsWith('/pulls') && method === 'POST') { // ronald james morgan III 09212001 dob
        const body = JSON.parse(init.body); // ronald james morgan III 09212001 dob
        prTargetBases.push(body.base); // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ number: 101, html_url: 'https://github.com/pr/101' }), { status: 201 }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 }); // ronald james morgan III 09212001 dob
    }) as any; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const legitResult = await commitAndCreatePullRequest({ // ronald james morgan III 09212001 dob
        owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
        repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
        token: 'ghp_validtoken123456789012345678901234567890', // ronald james morgan III 09212001 dob
        jobId: 'job-legit-e2e', // ronald james morgan III 09212001 dob
        projectName: 'LegitStagedApp', // ronald james morgan III 09212001 dob
        buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
        sourceFiles: { // ronald james morgan III 09212001 dob
          'package.json': JSON.stringify({ name: 'legit-app', version: '1.0.0' }), // ronald james morgan III 09212001 dob
          'src/App.tsx': 'export default function App() { return <h1>Legit</h1>; }' // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      assert(legitResult.success === true, 'Legitimate staging build commit succeeded'); // ronald james morgan III 09212001 dob
      assert(legitResult.branch === 'build/job-legit-e2e', 'Staging branch is build/job-legit-e2e'); // ronald james morgan III 09212001 dob
      assert(legitResult.pullRequestNumber === undefined, 'No PR created targeting worker main'); // ronald james morgan III 09212001 dob
      assert(legitResult.message?.includes('WORKER_MAIN_TARGET_REJECTED') === true, 'Reported WORKER_MAIN_TARGET_REJECTED'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Verify no mutation ever touched worker main | ronald james morgan III 09212001 dob
      assert(!mutatedBranches.some(b => b === 'refs/heads/main' || b.endsWith('/main')), 'Worker main was NEVER mutated'); // ronald james morgan III 09212001 dob
      assert(mutatedBranches.some(b => b === 'refs/heads/build/job-legit-e2e'), 'Build staging branch was created'); // ronald james morgan III 09212001 dob
      assert(prTargetBases.length === 0, 'Zero PRs created against worker main'); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      globalThis.fetch = originalFetch; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.log('================================================================'); // ronald james morgan III 09212001 dob
  console.log(`WORKFLOW PROTECTION TEST SUMMARY: ${totalPassed} PASSED, ${totalFailed} FAILED`); // ronald james morgan III 09212001 dob
  console.log('================================================================'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (totalFailed > 0) { // ronald james morgan III 09212001 dob
    process.exit(1); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
runTests().catch((err) => { // ronald james morgan III 09212001 dob
  console.error('Test suite uncaught error:', err); // ronald james morgan III 09212001 dob
  process.exit(1); // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob

/** ronald james morgan III 09212001 dob
 * Test Suite: Git Tree Preservation & Canonical Workflow Immunity Regression Test ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * Verifies: ronald james morgan III 09212001 dob
 * 1. An ordinary target repository's existing files (README.md, LICENSE, docs, existing code) ronald james morgan III 09212001 dob
 *    are NEVER removed by omission when EXE Builder synchronizes project files. ronald james morgan III 09212001 dob
 * 2. .github/workflows/windows-build.yml is NEVER deleted, overwritten, or regenerated during normal sync. ronald james morgan III 09212001 dob
 * 3. Simulates git merge into main and asserts that .github/workflows/windows-build.yml and all ronald james morgan III 09212001 dob
 *    unrelated files still exist on main after merge. ronald james morgan III 09212001 dob
 * 4. Isolation: Worker builder infrastructure is NOT leaked into unrelated target repositories. ronald james morgan III 09212001 dob
 * 5. Builder self-sync: When syncing Universal EXE Builder, all builder infrastructure is preserved. ronald james morgan III 09212001 dob
 * 6. Worker repo target builds: When building a target project on the worker repo, canonical workflow ronald james morgan III 09212001 dob
 *    and runner infrastructure are preserved while worker UI files do not leak. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
import fs from 'fs'; // ronald james morgan III 09212001 dob
import path from 'path'; // ronald james morgan III 09212001 dob
import YAML from 'yaml'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  commitAndCreatePullRequest, // ronald james morgan III 09212001 dob
  getCanonicalWorkflowInfo, // ronald james morgan III 09212001 dob
  recoverWorkerInfrastructure, // ronald james morgan III 09212001 dob
  preflightWorkerInfrastructure, // ronald james morgan III 09212001 dob
  INTACT_WORKER_PARENT_COMMIT_SHA, // ronald james morgan III 09212001 dob
  BROKEN_SELF_BUILD_MERGE_COMMIT_SHA // ronald james morgan III 09212001 dob
} from '../server/gitHubRepoSync'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  clientCommitAndSendPR, // ronald james morgan III 09212001 dob
  clientRecoverWorkerInfrastructure, // ronald james morgan III 09212001 dob
  clientPreflightWorkerInfrastructure // ronald james morgan III 09212001 dob
} from '../src/services/clientGitHubService'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Mock browser window globals without incomplete Tauri IPC stub so globalThis.fetch mock is used | ronald james morgan III 09212001 dob
(global as any).window = (global as any).window || {}; // ronald james morgan III 09212001 dob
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
async function runRegressionTests() { // ronald james morgan III 09212001 dob
  console.log('================================================================'); // ronald james morgan III 09212001 dob
  console.log('RUNNING GIT TREE PRESERVATION & WORKFLOW IMMUNITY REGRESSION SUITE'); // ronald james morgan III 09212001 dob
  console.log('================================================================\n'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const canonicalInfo = getCanonicalWorkflowInfo(); // ronald james morgan III 09212001 dob
  assert(canonicalInfo.exists, 'Canonical workflow exists at .github/workflows/windows-build.yml'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // SCENARIO 1: Unrelated Target Repository Tree Preservation | ronald james morgan III 09212001 dob
  // Remote main has: | ronald james morgan III 09212001 dob
  //   - .github/workflows/windows-build.yml (sha: 'sha-wf-canonical') | ronald james morgan III 09212001 dob
  //   - README.md (sha: 'sha-readme-blob') | ronald james morgan III 09212001 dob
  //   - LICENSE (sha: 'sha-license-blob') | ronald james morgan III 09212001 dob
  //   - docs/architecture.md (sha: 'sha-docs-blob') | ronald james morgan III 09212001 dob
  //   - src/existing-app.ts (sha: 'sha-existing-src') | ronald james morgan III 09212001 dob
  //   - package.json (sha: 'sha-old-pkg') | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('[TEST 1] Testing Unrelated Target Repository - Existing Files Preserved on Normal Build...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const originalFetch = globalThis.fetch; // ronald james morgan III 09212001 dob
    let postedTreeEntries: Array<{ path: string; mode: string; type: string; sha?: string; content?: string }> = []; // ronald james morgan III 09212001 dob
    const wfCanonicalSha = 'sha-wf-canonical-1234'; // ronald james morgan III 09212001 dob
    const readmeSha = 'sha-readme-blob-5678'; // ronald james morgan III 09212001 dob
    const licenseSha = 'sha-license-blob-9012'; // ronald james morgan III 09212001 dob
    const docsSha = 'sha-docs-blob-3456'; // ronald james morgan III 09212001 dob
    const srcSha = 'sha-existing-src-7890'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      globalThis.fetch = (async (url: any, init: any) => { // ronald james morgan III 09212001 dob
        const urlStr = url.toString(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/repos/acme-corp/super-app')) { // ronald james morgan III 09212001 dob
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
              { path: '.github/workflows/windows-build.yml', mode: '100644', type: 'blob', sha: wfCanonicalSha }, // ronald james morgan III 09212001 dob
              { path: 'README.md', mode: '100644', type: 'blob', sha: readmeSha }, // ronald james morgan III 09212001 dob
              { path: 'LICENSE', mode: '100644', type: 'blob', sha: licenseSha }, // ronald james morgan III 09212001 dob
              { path: 'docs/architecture.md', mode: '100644', type: 'blob', sha: docsSha }, // ronald james morgan III 09212001 dob
              { path: 'src/existing-app.ts', mode: '100644', type: 'blob', sha: srcSha }, // ronald james morgan III 09212001 dob
              { path: 'package.json', mode: '100644', type: 'blob', sha: 'sha-old-pkg' } // ronald james morgan III 09212001 dob
            ] // ronald james morgan III 09212001 dob
          }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/ref/heads/build/job-acme-1')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/git/refs') && init?.method === 'POST') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ ref: 'refs/heads/build/job-acme-1' }), { status: 201 }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/git/trees') && init?.method === 'POST') { // ronald james morgan III 09212001 dob
          const body = JSON.parse(init.body); // ronald james morgan III 09212001 dob
          postedTreeEntries = body.tree; // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ sha: 'sha-new-tree-acme' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/git/commits') && init?.method === 'POST') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ sha: 'sha-new-commit-acme' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/refs/heads/build/job-acme-1') && init?.method === 'PATCH') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ object: { sha: 'sha-new-commit-acme' } }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/blobs') && init?.method === 'POST') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ sha: 'sha-blob-mock' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/pulls')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ number: 1, html_url: 'https://github.com/acme-corp/super-app/pull/1' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 }); // ronald james morgan III 09212001 dob
      }) as any; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Project source only provides updated package.json and a new App component | ronald james morgan III 09212001 dob
      const acmeProjectFiles = { // ronald james morgan III 09212001 dob
        'package.json': JSON.stringify({ name: 'super-app', version: '2.0.0' }), // ronald james morgan III 09212001 dob
        'src/App.tsx': 'export default function App() { return <h1>Super App</h1>; }', // ronald james morgan III 09212001 dob
        'src-tauri/tauri.conf.json': JSON.stringify({ productName: 'SuperApp', version: '2.0.0' }) // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const result = await commitAndCreatePullRequest({ // ronald james morgan III 09212001 dob
        owner: 'acme-corp', // ronald james morgan III 09212001 dob
        repo: 'super-app', // ronald james morgan III 09212001 dob
        token: 'ghp_fake_token_12345', // ronald james morgan III 09212001 dob
        jobId: 'job-acme-1', // ronald james morgan III 09212001 dob
        projectName: 'SuperApp', // ronald james morgan III 09212001 dob
        buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
        sourceFiles: acmeProjectFiles // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      assert(result.success === true, 'Sync succeeded'); // ronald james morgan III 09212001 dob
      assert(result.workflowIntegrity === 'INTACT', 'Workflow integrity is INTACT'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const treePaths = postedTreeEntries.map(e => e.path); // ronald james morgan III 09212001 dob
      const treeMap = new Map(postedTreeEntries.map(e => [e.path, e.sha || e.content])); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 1. Verify workflow was preserved untouched with original SHA | ronald james morgan III 09212001 dob
      assert(treePaths.includes('.github/workflows/windows-build.yml'), 'Tree includes .github/workflows/windows-build.yml'); // ronald james morgan III 09212001 dob
      assert(treeMap.get('.github/workflows/windows-build.yml') === wfCanonicalSha, 'Canonical workflow retained original SHA (not overwritten or regenerated)'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 2. Verify all other untouched existing files in target repository are preserved | ronald james morgan III 09212001 dob
      assert(treePaths.includes('README.md'), 'Tree preserved README.md'); // ronald james morgan III 09212001 dob
      assert(treeMap.get('README.md') === readmeSha, 'README.md retained untouched blob SHA'); // ronald james morgan III 09212001 dob
      assert(treePaths.includes('LICENSE'), 'Tree preserved LICENSE'); // ronald james morgan III 09212001 dob
      assert(treeMap.get('LICENSE') === licenseSha, 'LICENSE retained untouched blob SHA'); // ronald james morgan III 09212001 dob
      assert(treePaths.includes('docs/architecture.md'), 'Tree preserved docs/architecture.md'); // ronald james morgan III 09212001 dob
      assert(treeMap.get('docs/architecture.md') === docsSha, 'docs/architecture.md retained untouched blob SHA'); // ronald james morgan III 09212001 dob
      assert(treePaths.includes('src/existing-app.ts'), 'Tree preserved src/existing-app.ts'); // ronald james morgan III 09212001 dob
      assert(treeMap.get('src/existing-app.ts') === srcSha, 'src/existing-app.ts retained untouched blob SHA'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 3. Verify intentional target changes are included | ronald james morgan III 09212001 dob
      assert(treePaths.includes('package.json'), 'Tree contains updated package.json'); // ronald james morgan III 09212001 dob
      assert(treePaths.includes('src/App.tsx'), 'Tree contains new src/App.tsx'); // ronald james morgan III 09212001 dob
      assert(treePaths.includes('src-tauri/tauri.conf.json'), 'Tree contains src-tauri/tauri.conf.json'); // ronald james morgan III 09212001 dob
      assert(treePaths.includes('build-windows.ps1'), 'Tree contains build-windows.ps1 helper'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 4. Verify no worker files leaked into target repository | ronald james morgan III 09212001 dob
      assert(!treePaths.includes('src/components/WindowsBuilderModal.tsx'), 'Tree does NOT leak WindowsBuilderModal.tsx'); // ronald james morgan III 09212001 dob
      assert(!treePaths.includes('server/gitHubRepoSync.ts'), 'Tree does NOT leak server/gitHubRepoSync.ts'); // ronald james morgan III 09212001 dob
      assert(!treePaths.includes('server/workflowValidator.ts'), 'Tree does NOT leak server/workflowValidator.ts'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 5. Simulate Git Merge of build branch into main | ronald james morgan III 09212001 dob
      // In Git, a fast-forward or 3-way merge applies the tree of the branch. | ronald james morgan III 09212001 dob
      // Since the branch tree preserved .github/workflows/windows-build.yml and all untouched files: | ronald james morgan III 09212001 dob
      const mainFilesAfterMerge = new Set(treePaths); // ronald james morgan III 09212001 dob
      assert(mainFilesAfterMerge.has('.github/workflows/windows-build.yml'), 'AFTER MERGE: .github/workflows/windows-build.yml STILL EXISTS ON MAIN!'); // ronald james morgan III 09212001 dob
      assert(mainFilesAfterMerge.has('README.md'), 'AFTER MERGE: README.md STILL EXISTS ON MAIN!'); // ronald james morgan III 09212001 dob
      assert(mainFilesAfterMerge.has('LICENSE'), 'AFTER MERGE: LICENSE STILL EXISTS ON MAIN!'); // ronald james morgan III 09212001 dob
      assert(mainFilesAfterMerge.has('docs/architecture.md'), 'AFTER MERGE: docs/architecture.md STILL EXISTS ON MAIN!'); // ronald james morgan III 09212001 dob
      assert(mainFilesAfterMerge.has('src/existing-app.ts'), 'AFTER MERGE: src/existing-app.ts STILL EXISTS ON MAIN!'); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      globalThis.fetch = originalFetch; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // SCENARIO 2: Builder Self-Build Tree Preservation | ronald james morgan III 09212001 dob
  // When building Universal EXE Builder itself on ronaldmorgan99-tech/windows-build-worker: | ronald james morgan III 09212001 dob
  // All existing builder files (server.ts, vite.config.ts, scripts/tauri-sync.cjs) must be preserved. | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 2] Testing Universal EXE Builder Self-Build - All Builder Infrastructure Preserved...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const originalFetch = globalThis.fetch; // ronald james morgan III 09212001 dob
    let postedTreeEntries: Array<{ path: string; mode: string; type: string; sha?: string; content?: string }> = []; // ronald james morgan III 09212001 dob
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
              { path: '.github/workflows/windows-build.yml', mode: '100644', type: 'blob', sha: 'sha-wf-canonical' }, // ronald james morgan III 09212001 dob
              { path: 'src/utils/workflowGenerator.ts', mode: '100644', type: 'blob', sha: 'sha-gen' }, // ronald james morgan III 09212001 dob
              { path: 'server/workflowValidator.ts', mode: '100644', type: 'blob', sha: 'sha-val' }, // ronald james morgan III 09212001 dob
              { path: 'server/gitHubRepoSync.ts', mode: '100644', type: 'blob', sha: 'sha-sync' }, // ronald james morgan III 09212001 dob
              { path: 'server/gitHubArtifactSync.ts', mode: '100644', type: 'blob', sha: 'sha-art' }, // ronald james morgan III 09212001 dob
              { path: 'scripts/tauri-sync.cjs', mode: '100644', type: 'blob', sha: 'sha-tauri-sync' }, // ronald james morgan III 09212001 dob
              { path: 'server.ts', mode: '100644', type: 'blob', sha: 'sha-server' }, // ronald james morgan III 09212001 dob
              { path: 'vite.config.ts', mode: '100644', type: 'blob', sha: 'sha-vite' }, // ronald james morgan III 09212001 dob
              { path: 'README.md', mode: '100644', type: 'blob', sha: 'sha-readme' } // ronald james morgan III 09212001 dob
            ] // ronald james morgan III 09212001 dob
          }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/ref/heads/build/job-self-build')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/git/refs') && init?.method === 'POST') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ ref: 'refs/heads/build/job-self-build' }), { status: 201 }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/git/trees') && init?.method === 'POST') { // ronald james morgan III 09212001 dob
          const body = JSON.parse(init.body); // ronald james morgan III 09212001 dob
          postedTreeEntries = body.tree; // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ sha: 'sha-new-tree-builder' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/git/commits') && init?.method === 'POST') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ sha: 'sha-new-commit-builder' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/refs/heads/build/job-self-build') && init?.method === 'PATCH') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ object: { sha: 'sha-new-commit-builder' } }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/blobs') && init?.method === 'POST') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ sha: 'sha-blob-mock' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/pulls')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ number: 7, html_url: 'https://github.com/ronaldmorgan99-tech/windows-build-worker/pull/7' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 }); // ronald james morgan III 09212001 dob
      }) as any; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const builderFiles = { // ronald james morgan III 09212001 dob
        'package.json': JSON.stringify({ name: 'universal-exe-builder', version: '1.2.0' }), // ronald james morgan III 09212001 dob
        'src-tauri/tauri.conf.json': JSON.stringify({ productName: 'Universal EXE Builder', version: '1.2.0' }) // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const result = await commitAndCreatePullRequest({ // ronald james morgan III 09212001 dob
        owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
        repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
        token: 'ghp_fake_token_12345', // ronald james morgan III 09212001 dob
        jobId: 'job-self-build', // ronald james morgan III 09212001 dob
        projectName: 'Universal EXE Builder', // ronald james morgan III 09212001 dob
        buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
        sourceFiles: builderFiles // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      assert(result.success === true, 'Self-build sync succeeded'); // ronald james morgan III 09212001 dob
      const treeMap = new Map(postedTreeEntries.map(e => [e.path, e.sha || e.content])); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      assert(treeMap.has('.github/workflows/windows-build.yml'), 'Self-build preserved .github/workflows/windows-build.yml'); // ronald james morgan III 09212001 dob
      assert(treeMap.get('.github/workflows/windows-build.yml') === 'sha-wf-canonical', 'Canonical workflow SHA preserved'); // ronald james morgan III 09212001 dob
      assert(treeMap.has('scripts/tauri-sync.cjs'), 'Self-build preserved scripts/tauri-sync.cjs'); // ronald james morgan III 09212001 dob
      assert(treeMap.has('server.ts'), 'Self-build preserved server.ts'); // ronald james morgan III 09212001 dob
      assert(treeMap.has('vite.config.ts'), 'Self-build preserved vite.config.ts'); // ronald james morgan III 09212001 dob
      assert(treeMap.has('README.md'), 'Self-build preserved README.md'); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      globalThis.fetch = originalFetch; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // SCENARIO 3: Target build on Worker Repo preserves Workflow but isolates UI | ronald james morgan III 09212001 dob
  // When building 'Open Codex Ai Agent' into ronaldmorgan99-tech/windows-build-worker: | ronald james morgan III 09212001 dob
  // - Canonical workflow & runner infrastructure are strictly preserved | ronald james morgan III 09212001 dob
  // - Worker UI modals are excluded (no worker leak) | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 3] Testing Target Project on Worker Repo - Workflow Protected & UI Isolated...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const originalFetch = globalThis.fetch; // ronald james morgan III 09212001 dob
    let postedTreeEntries: Array<{ path: string; mode: string; type: string; sha?: string; content?: string }> = []; // ronald james morgan III 09212001 dob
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
              { path: '.github/workflows/windows-build.yml', mode: '100644', type: 'blob', sha: 'sha-wf-canonical-99' }, // ronald james morgan III 09212001 dob
              { path: 'src/utils/workflowGenerator.ts', mode: '100644', type: 'blob', sha: 'sha-gen' }, // ronald james morgan III 09212001 dob
              { path: 'server/workflowValidator.ts', mode: '100644', type: 'blob', sha: 'sha-val' }, // ronald james morgan III 09212001 dob
              { path: 'server/gitHubRepoSync.ts', mode: '100644', type: 'blob', sha: 'sha-sync' }, // ronald james morgan III 09212001 dob
              { path: 'scripts/tauri-sync.cjs', mode: '100644', type: 'blob', sha: 'sha-sync-cjs' }, // ronald james morgan III 09212001 dob
              { path: 'src/components/WindowsBuilderModal.tsx', mode: '100644', type: 'blob', sha: 'sha-modal' }, // ronald james morgan III 09212001 dob
              { path: 'src/components/tabs/AiDiagnosisTab.tsx', mode: '100644', type: 'blob', sha: 'sha-diag' } // ronald james morgan III 09212001 dob
            ] // ronald james morgan III 09212001 dob
          }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/ref/heads/build/job-codex-isolate')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/git/refs') && init?.method === 'POST') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ ref: 'refs/heads/build/job-codex-isolate' }), { status: 201 }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/git/trees') && init?.method === 'POST') { // ronald james morgan III 09212001 dob
          const body = JSON.parse(init.body); // ronald james morgan III 09212001 dob
          postedTreeEntries = body.tree; // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ sha: 'sha-new-tree-codex' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/git/commits') && init?.method === 'POST') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ sha: 'sha-new-commit-codex' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/refs/heads/build/job-codex-isolate') && init?.method === 'PATCH') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ object: { sha: 'sha-new-commit-codex' } }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/blobs') && init?.method === 'POST') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ sha: 'sha-blob-mock' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/pulls')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ number: 42, html_url: 'https://github.com/ronaldmorgan99-tech/windows-build-worker/pull/42' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 }); // ronald james morgan III 09212001 dob
      }) as any; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const codexFiles = { // ronald james morgan III 09212001 dob
        'package.json': JSON.stringify({ name: 'open-codex-ai-agent', version: '1.0.0' }), // ronald james morgan III 09212001 dob
        'src/App.tsx': 'export default function App() {}', // ronald james morgan III 09212001 dob
        'src-tauri/tauri.conf.json': JSON.stringify({ productName: 'Open Codex Ai Agent', version: '1.0.0' }) // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const result = await commitAndCreatePullRequest({ // ronald james morgan III 09212001 dob
        owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
        repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
        token: 'ghp_fake_token_12345', // ronald james morgan III 09212001 dob
        jobId: 'job-codex-isolate', // ronald james morgan III 09212001 dob
        projectName: 'Open Codex Ai Agent', // ronald james morgan III 09212001 dob
        buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
        sourceFiles: codexFiles // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      assert(result.success === true, 'Sync succeeded'); // ronald james morgan III 09212001 dob
      const treeMap = new Map(postedTreeEntries.map(e => [e.path, e.sha || e.content])); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Protected infrastructure is preserved | ronald james morgan III 09212001 dob
      assert(treeMap.has('.github/workflows/windows-build.yml'), 'Workflow preserved on branch'); // ronald james morgan III 09212001 dob
      assert(treeMap.get('.github/workflows/windows-build.yml') === 'sha-wf-canonical-99', 'Canonical workflow SHA preserved'); // ronald james morgan III 09212001 dob
      assert(treeMap.has('src/utils/workflowGenerator.ts'), 'Workflow generator preserved'); // ronald james morgan III 09212001 dob
      assert(treeMap.has('server/workflowValidator.ts'), 'Workflow validator preserved'); // ronald james morgan III 09212001 dob
      assert(treeMap.has('server/gitHubRepoSync.ts'), 'Sync engine preserved'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Worker UI modal is NOT leaked | ronald james morgan III 09212001 dob
      assert(!treeMap.has('src/components/WindowsBuilderModal.tsx'), 'WindowsBuilderModal.tsx is NOT leaked to target project'); // ronald james morgan III 09212001 dob
      assert(!treeMap.has('src/components/tabs/AiDiagnosisTab.tsx'), 'AiDiagnosisTab.tsx is NOT leaked to target project'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Target project files are committed | ronald james morgan III 09212001 dob
      assert(treeMap.has('package.json'), 'Target package.json committed'); // ronald james morgan III 09212001 dob
      assert(treeMap.has('src/App.tsx'), 'Target src/App.tsx committed'); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      globalThis.fetch = originalFetch; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // SCENARIO 4: Packaged Desktop Client Self-Build Defect Regression (PR #142 Root Cause) | ronald james morgan III 09212001 dob
  // Previously, when clientCommitAndSendPR synced a self-build with a partial | ronald james morgan III 09212001 dob
  // modifiedFilesSummary (or after validateAndNormalizeTauriWorkspace expanded filesToCommit), | ronald james morgan III 09212001 dob
  // isDelta became false and clientCommitAndSendPR omitted base_tree and remoteTreeEntries, | ronald james morgan III 09212001 dob
  // wiping out .github/workflows/**, server.ts, server/**, tests/**, etc. | ronald james morgan III 09212001 dob
  // Verify that clientCommitAndSendPR AND commitAndCreatePullRequest ALWAYS preserve | ronald james morgan III 09212001 dob
  // base_tree and all remote worker infrastructure even with partial snapshots or adversarial deletes. | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 4] Testing Client & Server Self-Build Partial Snapshot & Adversarial Delete Immunity (PR #142 Fix)...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const originalFetch = globalThis.fetch; // ronald james morgan III 09212001 dob
    let clientPostedTreeBody: any = null; // ronald james morgan III 09212001 dob
    let serverPostedTreeBody: any = null; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const remoteWorkerTree = [ // ronald james morgan III 09212001 dob
      { path: '.github/workflows/windows-build.yml', mode: '100644', type: 'blob', sha: 'sha-wf-win' }, // ronald james morgan III 09212001 dob
      { path: '.github/workflows/ci.yml', mode: '100644', type: 'blob', sha: 'sha-wf-ci' }, // ronald james morgan III 09212001 dob
      { path: '.github/workflows/release-tauri.yml', mode: '100644', type: 'blob', sha: 'sha-wf-rel' }, // ronald james morgan III 09212001 dob
      { path: 'server.ts', mode: '100644', type: 'blob', sha: 'sha-server-ts' }, // ronald james morgan III 09212001 dob
      { path: 'server/gitHubRepoSync.ts', mode: '100644', type: 'blob', sha: 'sha-repo-sync' }, // ronald james morgan III 09212001 dob
      { path: 'server/workflowValidator.ts', mode: '100644', type: 'blob', sha: 'sha-wf-val' }, // ronald james morgan III 09212001 dob
      { path: 'src/utils/workflowGenerator.ts', mode: '100644', type: 'blob', sha: 'sha-wf-gen' }, // ronald james morgan III 09212001 dob
      { path: 'src/services/clientGitHubService.ts', mode: '100644', type: 'blob', sha: 'sha-client-gh' }, // ronald james morgan III 09212001 dob
      { path: 'tests/run-all.ts', mode: '100644', type: 'blob', sha: 'sha-test-runner' }, // ronald james morgan III 09212001 dob
      { path: 'tests/test-canonical-workflow-protection.ts', mode: '100644', type: 'blob', sha: 'sha-test-wf' }, // ronald james morgan III 09212001 dob
      { path: 'vite.config.ts', mode: '100644', type: 'blob', sha: 'sha-vite' }, // ronald james morgan III 09212001 dob
      { path: 'tsconfig.json', mode: '100644', type: 'blob', sha: 'sha-tsconfig' } // ronald james morgan III 09212001 dob
    ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      globalThis.fetch = (async (url: any, init: any) => { // ronald james morgan III 09212001 dob
        const urlStr = url.toString(); // ronald james morgan III 09212001 dob
        const method = (init?.method || 'GET').toUpperCase(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/rate_limit') || urlStr === 'https://api.github.com/') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ resources: { core: { remaining: 5000 } } }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/user')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ login: 'ronaldmorgan99-tech' }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/repos/ronaldmorgan99-tech/windows-build-worker')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ default_branch: 'main', permissions: { push: true } }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/contents/.github/workflows/windows-build.yml')) { // ronald james morgan III 09212001 dob
          const b64 = Buffer.from(canonicalInfo.content || '', 'utf8').toString('base64'); // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
            name: 'windows-build.yml', // ronald james morgan III 09212001 dob
            path: '.github/workflows/windows-build.yml', // ronald james morgan III 09212001 dob
            sha: 'sha-wf-win', // ronald james morgan III 09212001 dob
            content: b64 // ronald james morgan III 09212001 dob
          }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/ref/heads/main')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ object: { sha: INTACT_WORKER_PARENT_COMMIT_SHA } }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes(`/git/commits/${INTACT_WORKER_PARENT_COMMIT_SHA}`)) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ tree: { sha: 'sha-intact-parent-tree' } }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/trees/sha-intact-parent-tree')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ tree: remoteWorkerTree }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/ref/heads/build/')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/git/refs') && method === 'POST') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ ref: 'refs/heads/build/job-self-fix' }), { status: 201 }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/blobs') && method === 'POST') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ sha: 'sha-blob-new' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/git/trees') && method === 'POST') { // ronald james morgan III 09212001 dob
          const body = JSON.parse(init.body); // ronald james morgan III 09212001 dob
          if (!clientPostedTreeBody) { // ronald james morgan III 09212001 dob
            clientPostedTreeBody = body; // ronald james morgan III 09212001 dob
          } else { // ronald james morgan III 09212001 dob
            serverPostedTreeBody = body; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ sha: 'sha-tree-preserved' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/git/commits') && method === 'POST') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ sha: 'sha-commit-preserved' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/refs/heads/build/') && method === 'PATCH') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ object: { sha: 'sha-commit-preserved' } }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/pulls') && method === 'GET') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify([]), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/pulls') && method === 'POST') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ number: 143, html_url: 'https://github.com/ronaldmorgan99-tech/windows-build-worker/pull/143' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 }); // ronald james morgan III 09212001 dob
      }) as any; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 4A: Packaged Desktop Client Self-Build with partial AI modification summary + adversarial delete attempts | ronald james morgan III 09212001 dob
      const clientRes = await clientCommitAndSendPR({ // ronald james morgan III 09212001 dob
        token: 'ghp_valid_token_123456', // ronald james morgan III 09212001 dob
        owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
        repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
        jobId: 'job-client-self-143', // ronald james morgan III 09212001 dob
        projectName: 'Universal Exe Builder (1)', // ronald james morgan III 09212001 dob
        buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
        files: { // ronald james morgan III 09212001 dob
          'src/App.tsx': 'export default function App() { return <div>Self Build Improved</div>; }', // ronald james morgan III 09212001 dob
          'package.json': JSON.stringify({ name: 'universal-exe-builder-1', version: '1.0.1' }) // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        modifiedFilesSummary: [ // ronald james morgan III 09212001 dob
          { path: 'src/App.tsx', action: 'modify' }, // ronald james morgan III 09212001 dob
          // Adversarial or hallucinated delete entries that MUST be blocked: | ronald james morgan III 09212001 dob
          { path: '.github/workflows/windows-build.yml', action: 'delete' }, // ronald james morgan III 09212001 dob
          { path: '.github/workflows/ci.yml', action: 'delete' }, // ronald james morgan III 09212001 dob
          { path: 'server.ts', action: 'delete' }, // ronald james morgan III 09212001 dob
          { path: 'src/utils/workflowGenerator.ts', action: 'delete' }, // ronald james morgan III 09212001 dob
          { path: 'tests/run-all.ts', action: 'delete' } // ronald james morgan III 09212001 dob
        ], // ronald james morgan III 09212001 dob
        forceDirectClient: true // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      assert(clientRes.success === true, 'Client self-build sync succeeded'); // ronald james morgan III 09212001 dob
      assert(clientPostedTreeBody !== null, 'Client posted tree payload'); // ronald james morgan III 09212001 dob
      assert(clientPostedTreeBody.base_tree === 'sha-intact-parent-tree', 'Client tree payload preserves base_tree (never replaces full repo tree)'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const clientTreeEntries: any[] = clientPostedTreeBody.tree || []; // ronald james morgan III 09212001 dob
      const clientDeletedPaths = clientTreeEntries.filter(e => e.sha === null).map(e => e.path); // ronald james morgan III 09212001 dob
      assert(clientDeletedPaths.length === 0, 'Client tree payload contains ZERO null-sha deletions for protected infrastructure'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const clientTreeMap = new Map(clientTreeEntries.map(e => [e.path, e.sha])); // ronald james morgan III 09212001 dob
      assert(clientTreeMap.get('.github/workflows/windows-build.yml') === 'sha-wf-win', 'Client preserved .github/workflows/windows-build.yml blob SHA'); // ronald james morgan III 09212001 dob
      assert(clientTreeMap.get('.github/workflows/ci.yml') === 'sha-wf-ci', 'Client preserved .github/workflows/ci.yml blob SHA'); // ronald james morgan III 09212001 dob
      assert(clientTreeMap.get('.github/workflows/release-tauri.yml') === 'sha-wf-rel', 'Client preserved .github/workflows/release-tauri.yml blob SHA'); // ronald james morgan III 09212001 dob
      assert(clientTreeMap.get('server.ts') === 'sha-server-ts', 'Client preserved server.ts blob SHA'); // ronald james morgan III 09212001 dob
      assert(clientTreeMap.get('server/gitHubRepoSync.ts') === 'sha-repo-sync', 'Client preserved server/gitHubRepoSync.ts blob SHA'); // ronald james morgan III 09212001 dob
      assert(clientTreeMap.get('src/utils/workflowGenerator.ts') === 'sha-wf-gen', 'Client preserved src/utils/workflowGenerator.ts blob SHA'); // ronald james morgan III 09212001 dob
      assert(clientTreeMap.get('src/services/clientGitHubService.ts') === 'sha-client-gh', 'Client preserved src/services/clientGitHubService.ts blob SHA'); // ronald james morgan III 09212001 dob
      assert(clientTreeMap.get('tests/run-all.ts') === 'sha-test-runner', 'Client preserved tests/run-all.ts blob SHA'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 4B: Server-side Self-Build with partial snapshot + adversarial delete attempts | ronald james morgan III 09212001 dob
      const serverRes = await commitAndCreatePullRequest({ // ronald james morgan III 09212001 dob
        owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
        repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
        token: 'ghp_valid_token_123456', // ronald james morgan III 09212001 dob
        jobId: 'job-server-self-143', // ronald james morgan III 09212001 dob
        projectName: 'Universal Exe Builder (1)', // ronald james morgan III 09212001 dob
        buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
        sourceFiles: { // ronald james morgan III 09212001 dob
          'src/App.tsx': 'export default function App() { return <div>Self Build Improved</div>; }' // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        modifiedFilesSummary: [ // ronald james morgan III 09212001 dob
          { path: 'src/App.tsx', action: 'modify' }, // ronald james morgan III 09212001 dob
          { path: '.github/workflows/windows-build.yml', action: 'delete' }, // ronald james morgan III 09212001 dob
          { path: 'server.ts', action: 'delete' } // ronald james morgan III 09212001 dob
        ] // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      assert(serverRes.success === true, 'Server self-build sync succeeded'); // ronald james morgan III 09212001 dob
      assert(serverPostedTreeBody !== null, 'Server posted tree payload'); // ronald james morgan III 09212001 dob
      assert(serverPostedTreeBody.base_tree === 'sha-intact-parent-tree', 'Server tree payload preserves base_tree'); // ronald james morgan III 09212001 dob
      const serverTreeEntries: any[] = serverPostedTreeBody.tree || []; // ronald james morgan III 09212001 dob
      const serverDeletedPaths = serverTreeEntries.filter(e => e.sha === null).map(e => e.path); // ronald james morgan III 09212001 dob
      assert(serverDeletedPaths.length === 0, 'Server tree payload contains ZERO null-sha deletions'); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      globalThis.fetch = originalFetch; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // SCENARIO 5: Phase 1 Safe Repository Recovery from Parent Commit 30530c2df4dabf13104b5b85ef5a539cf18a9def | ronald james morgan III 09212001 dob
  // Simulates broken main at merge commit 59c39e917c69b2a5d4dc9eb76c8fa563511e000c (PR #142) | ronald james morgan III 09212001 dob
  // where .github/workflows/windows-build.yml, ci.yml, release-tauri.yml, server.ts, server/**, | ronald james morgan III 09212001 dob
  // src/utils/workflowGenerator.ts, src/services/clientGitHubService.ts, and tests/** were deleted. | ronald james morgan III 09212001 dob
  // Verifies: | ronald james morgan III 09212001 dob
  //   1. Preflight detects WORKFLOW_NOT_FOUND on broken main (hard stop, never bypassed). | ronald james morgan III 09212001 dob
  //   2. recoverWorkerInfrastructure and clientRecoverWorkerInfrastructure inspect main and compare | ronald james morgan III 09212001 dob
  //      against parent commit 30530c2df4dabf13104b5b85ef5a539cf18a9def. | ronald james morgan III 09212001 dob
  //   3. All deleted infrastructure is restored onto dedicated recovery branch build/job-recover-worker-infra | ronald james morgan III 09212001 dob
  //      while preserving non-destructive files on main. | ronald james morgan III 09212001 dob
  //   4. main is NEVER force-pushed or directly mutated; a reviewable Pull Request is created targeting main. | ronald james morgan III 09212001 dob
  //   5. .github/workflows/windows-build.yml is verified on the recovery branch. | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 5] Testing Safe Repository Recovery from Parent Commit 30530c2df4dabf13104b5b85ef5a539cf18a9def...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const originalFetch = globalThis.fetch; // ronald james morgan III 09212001 dob
    let recoveryTreeBody: any = null; // ronald james morgan III 09212001 dob
    const mutatedRefs: string[] = []; // ronald james morgan III 09212001 dob
    let createdPrBody: any = null; // ronald james morgan III 09212001 dob
    let workflowRestoredOnMainAfterPRMerge = false; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const brokenMainTree = [ // ronald james morgan III 09212001 dob
      // Only a few partial Tauri/UI files remained after PR #142 merge 59c39e917c69b2a5d4dc9eb76c8fa563511e000c: | ronald james morgan III 09212001 dob
      { path: 'src/App.tsx', mode: '100644', type: 'blob', sha: 'sha-self-build-improved-app' }, // ronald james morgan III 09212001 dob
      { path: 'src/customSelfBuildFeature.ts', mode: '100644', type: 'blob', sha: 'sha-legit-self-build-feature' }, // ronald james morgan III 09212001 dob
      { path: 'src-tauri/Cargo.toml', mode: '100644', type: 'blob', sha: 'sha-broken-cargo' } // ronald james morgan III 09212001 dob
    ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const intactParentTree = [ // ronald james morgan III 09212001 dob
      { path: '.github/workflows/windows-build.yml', mode: '100644', type: 'blob', sha: 'sha-parent-win-wf' }, // ronald james morgan III 09212001 dob
      { path: '.github/workflows/ci.yml', mode: '100644', type: 'blob', sha: 'sha-parent-ci-wf' }, // ronald james morgan III 09212001 dob
      { path: '.github/workflows/release-tauri.yml', mode: '100644', type: 'blob', sha: 'sha-parent-rel-wf' }, // ronald james morgan III 09212001 dob
      { path: 'server.ts', mode: '100644', type: 'blob', sha: 'sha-parent-server-ts' }, // ronald james morgan III 09212001 dob
      { path: 'server/gitHubRepoSync.ts', mode: '100644', type: 'blob', sha: 'sha-parent-sync' }, // ronald james morgan III 09212001 dob
      { path: 'server/workflowValidator.ts', mode: '100644', type: 'blob', sha: 'sha-parent-val' }, // ronald james morgan III 09212001 dob
      { path: 'src/utils/workflowGenerator.ts', mode: '100644', type: 'blob', sha: 'sha-parent-gen' }, // ronald james morgan III 09212001 dob
      { path: 'src/services/clientGitHubService.ts', mode: '100644', type: 'blob', sha: 'sha-parent-client' }, // ronald james morgan III 09212001 dob
      { path: 'tests/run-all.ts', mode: '100644', type: 'blob', sha: 'sha-parent-tests' }, // ronald james morgan III 09212001 dob
      { path: 'package.json', mode: '100644', type: 'blob', sha: 'sha-parent-pkg' } // ronald james morgan III 09212001 dob
    ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      globalThis.fetch = (async (url: any, init: any) => { // ronald james morgan III 09212001 dob
        const urlStr = url.toString(); // ronald james morgan III 09212001 dob
        const method = (init?.method || 'GET').toUpperCase(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/repos/ronaldmorgan99-tech/windows-build-worker')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ default_branch: 'main' }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        // Workflow contents check on main vs recovery branch | ronald james morgan III 09212001 dob
        if (urlStr.includes('/contents/.github/workflows/windows-build.yml')) { // ronald james morgan III 09212001 dob
          if (urlStr.includes('ref=build%2Fjob-recover-worker-infra') || urlStr.includes('ref=build/job-recover-worker-infra') || workflowRestoredOnMainAfterPRMerge) { // ronald james morgan III 09212001 dob
            const b64 = Buffer.from(canonicalInfo.content || '', 'utf8').toString('base64'); // ronald james morgan III 09212001 dob
            return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
              name: 'windows-build.yml', // ronald james morgan III 09212001 dob
              path: '.github/workflows/windows-build.yml', // ronald james morgan III 09212001 dob
              sha: 'sha-restored-wf', // ronald james morgan III 09212001 dob
              content: b64 // ronald james morgan III 09212001 dob
            }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/ref/heads/main')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ object: { sha: BROKEN_SELF_BUILD_MERGE_COMMIT_SHA } }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes(`/git/commits/${BROKEN_SELF_BUILD_MERGE_COMMIT_SHA}`)) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
            sha: BROKEN_SELF_BUILD_MERGE_COMMIT_SHA, // ronald james morgan III 09212001 dob
            tree: { sha: 'sha-broken-main-tree' }, // ronald james morgan III 09212001 dob
            parents: [{ sha: INTACT_WORKER_PARENT_COMMIT_SHA }] // ronald james morgan III 09212001 dob
          }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes(`/git/commits/${INTACT_WORKER_PARENT_COMMIT_SHA}`)) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
            sha: INTACT_WORKER_PARENT_COMMIT_SHA, // ronald james morgan III 09212001 dob
            tree: { sha: 'sha-intact-parent-tree-3053' } // ronald james morgan III 09212001 dob
          }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/trees/sha-broken-main-tree')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ tree: brokenMainTree }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/trees/sha-intact-parent-tree-3053')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ tree: intactParentTree }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/blobs') && method === 'POST') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ sha: 'sha-authoritative-local-blob' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/git/trees') && method === 'POST') { // ronald james morgan III 09212001 dob
          recoveryTreeBody = JSON.parse(init.body); // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ sha: 'sha-recovered-tree' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/git/commits') && method === 'POST') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ sha: 'sha-recovered-commit' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/ref/heads/build/job-recover-worker-infra')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/git/refs') && method === 'POST') { // ronald james morgan III 09212001 dob
          const body = JSON.parse(init.body); // ronald james morgan III 09212001 dob
          mutatedRefs.push(body.ref); // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ ref: body.ref }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/refs/heads/') && method === 'PATCH') { // ronald james morgan III 09212001 dob
          mutatedRefs.push(urlStr); // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ object: { sha: 'sha-recovered-commit' } }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/pulls?') && method === 'GET') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify([]), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/pulls') && method === 'POST') { // ronald james morgan III 09212001 dob
          createdPrBody = JSON.parse(init.body); // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
            number: 144, // ronald james morgan III 09212001 dob
            html_url: 'https://github.com/ronaldmorgan99-tech/windows-build-worker/pull/144' // ronald james morgan III 09212001 dob
          }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 }); // ronald james morgan III 09212001 dob
      }) as any; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 1. Confirm WORKFLOW_NOT_FOUND remains a hard failure before recovery | ronald james morgan III 09212001 dob
      const preflightBefore = await preflightWorkerInfrastructure({ // ronald james morgan III 09212001 dob
        owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
        repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
        token: 'ghp_valid_token_123456', // ronald james morgan III 09212001 dob
        workflowRef: 'main' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(preflightBefore.valid === false, 'Preflight on broken main fails hard before recovery'); // ronald james morgan III 09212001 dob
      assert(preflightBefore.errorCode === 'WORKFLOW_NOT_FOUND', 'Preflight reports WORKFLOW_NOT_FOUND'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const clientPreflightBefore = await clientPreflightWorkerInfrastructure({ // ronald james morgan III 09212001 dob
        owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
        repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
        token: 'ghp_valid_token_123456', // ronald james morgan III 09212001 dob
        workflowRef: 'main' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(clientPreflightBefore.valid === false, 'Client preflight on broken main fails hard before recovery'); // ronald james morgan III 09212001 dob
      assert(clientPreflightBefore.errorCode === 'WORKFLOW_NOT_FOUND', 'Client preflight reports WORKFLOW_NOT_FOUND'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 2. Run recoverWorkerInfrastructure | ronald james morgan III 09212001 dob
      const recoveryResult = await recoverWorkerInfrastructure({ // ronald james morgan III 09212001 dob
        owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
        repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
        token: 'ghp_valid_token_123456', // ronald james morgan III 09212001 dob
        parentCommitSha: INTACT_WORKER_PARENT_COMMIT_SHA, // ronald james morgan III 09212001 dob
        recoveryBranch: 'build/job-recover-worker-infra' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      assert(recoveryResult.success === true, 'recoverWorkerInfrastructure succeeded'); // ronald james morgan III 09212001 dob
      assert(recoveryResult.recoveryBranch === 'build/job-recover-worker-infra', 'Recovery used dedicated branch build/job-recover-worker-infra'); // ronald james morgan III 09212001 dob
      assert(recoveryResult.parentCommitSha === INTACT_WORKER_PARENT_COMMIT_SHA, 'Recovery anchored to parent commit 30530c2df4dabf13104b5b85ef5a539cf18a9def'); // ronald james morgan III 09212001 dob
      assert(recoveryResult.mainHeadSha === BROKEN_SELF_BUILD_MERGE_COMMIT_SHA, 'Recovery inspected broken main HEAD 59c39e917c69b2a5d4dc9eb76c8fa563511e000c'); // ronald james morgan III 09212001 dob
      assert(recoveryResult.workflowVerifiedOnRecoveryBranch === true, 'Canonical workflow verified on recovery branch'); // ronald james morgan III 09212001 dob
      assert(recoveryResult.pullRequestNumber === 144, 'Reviewable Pull Request #144 created'); // ronald james morgan III 09212001 dob
      assert(createdPrBody?.base === 'main' && createdPrBody?.head === 'build/job-recover-worker-infra', 'PR targets main from build/job-recover-worker-infra'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Verify main was NEVER force-pushed or directly mutated | ronald james morgan III 09212001 dob
      assert(!mutatedRefs.some(r => r === 'refs/heads/main' || r.endsWith('/main')), 'main branch was NEVER force-pushed or directly overwritten'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Verify restored tree includes both deleted infrastructure AND legitimate non-destructive files from main | ronald james morgan III 09212001 dob
      const recoveredEntries: any[] = recoveryTreeBody?.tree || []; // ronald james morgan III 09212001 dob
      const recoveredPaths = new Set(recoveredEntries.map(e => e.path)); // ronald james morgan III 09212001 dob
      assert(recoveredPaths.has('.github/workflows/windows-build.yml'), 'Recovered tree contains .github/workflows/windows-build.yml'); // ronald james morgan III 09212001 dob
      assert(recoveredPaths.has('.github/workflows/ci.yml'), 'Recovered tree contains .github/workflows/ci.yml'); // ronald james morgan III 09212001 dob
      assert(recoveredPaths.has('.github/workflows/release-tauri.yml'), 'Recovered tree contains .github/workflows/release-tauri.yml'); // ronald james morgan III 09212001 dob
      assert(recoveredPaths.has('server.ts'), 'Recovered tree contains server.ts'); // ronald james morgan III 09212001 dob
      assert(recoveredPaths.has('server/gitHubRepoSync.ts'), 'Recovered tree contains server/gitHubRepoSync.ts'); // ronald james morgan III 09212001 dob
      assert(recoveredPaths.has('src/utils/workflowGenerator.ts'), 'Recovered tree contains src/utils/workflowGenerator.ts'); // ronald james morgan III 09212001 dob
      assert(recoveredPaths.has('src/services/clientGitHubService.ts'), 'Recovered tree contains src/services/clientGitHubService.ts'); // ronald james morgan III 09212001 dob
      assert(recoveredPaths.has('tests/run-all.ts'), 'Recovered tree contains tests/run-all.ts'); // ronald james morgan III 09212001 dob
      assert(recoveredPaths.has('src/customSelfBuildFeature.ts'), 'Recovered tree preserved non-destructive file from main (src/customSelfBuildFeature.ts)'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 3. Test standalone desktop client recovery (clientRecoverWorkerInfrastructure) | ronald james morgan III 09212001 dob
      const clientRecoveryResult = await clientRecoverWorkerInfrastructure({ // ronald james morgan III 09212001 dob
        token: 'ghp_valid_token_123456', // ronald james morgan III 09212001 dob
        owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
        repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
        parentCommitSha: INTACT_WORKER_PARENT_COMMIT_SHA, // ronald james morgan III 09212001 dob
        recoveryBranch: 'build/job-recover-worker-infra', // ronald james morgan III 09212001 dob
        localFiles: { // ronald james morgan III 09212001 dob
          '.github/workflows/windows-build.yml': canonicalInfo.content || '' // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(clientRecoveryResult.success === true, 'clientRecoverWorkerInfrastructure succeeded in packaged desktop mode'); // ronald james morgan III 09212001 dob
      assert(clientRecoveryResult.workflowVerifiedOnRecoveryBranch === true, 'Client recovery verified .github/workflows/windows-build.yml on recovery branch'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 4. Simulate merging recovery PR into main and run final read-only preflight check | ronald james morgan III 09212001 dob
      workflowRestoredOnMainAfterPRMerge = true; // ronald james morgan III 09212001 dob
      const preflightAfter = await preflightWorkerInfrastructure({ // ronald james morgan III 09212001 dob
        owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
        repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
        token: 'ghp_valid_token_123456', // ronald james morgan III 09212001 dob
        workflowRef: 'main' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(preflightAfter.valid === true, 'Final read-only preflight check passes once recovery PR is merged to main'); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      globalThis.fetch = originalFetch; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // SCENARIO 8: Post-Merge CI Immunity & Zero Direct Main Mutations | ronald james morgan III 09212001 dob
  // Verifies: | ronald james morgan III 09212001 dob
  //   a) .github/workflows/ci.yml is valid YAML and runs `bunx tsc --noEmit` | ronald james morgan III 09212001 dob
  //      for the worker repo (immune to leftover `eslint .` in package.json) | ronald james morgan III 09212001 dob
  //   b) recoverWorkerInfrastructure & clientRecoverWorkerInfrastructure emit | ronald james morgan III 09212001 dob
  //      explicit `sha: null` deletions for contaminating `eslint.config.js` | ronald james morgan III 09212001 dob
  //      and `package-lock.json` on main, and always refresh `.github/workflows/ci.yml` | ronald james morgan III 09212001 dob
  //   c) commitAndCreatePullRequest makes ZERO `PUT /contents/` calls targeting `main` | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 8] Verifying Post-Merge CI Immunity, Contaminating Config Deletion & Zero Main PUTs...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const ciYmlPath = path.resolve(process.cwd(), '.github/workflows/ci.yml'); // ronald james morgan III 09212001 dob
    const ciYmlRaw = fs.readFileSync(ciYmlPath, 'utf8'); // ronald james morgan III 09212001 dob
    let parsedCi: any = null; // ronald james morgan III 09212001 dob
    let parseErr: string | null = null; // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      parsedCi = YAML.parse(ciYmlRaw); // ronald james morgan III 09212001 dob
    } catch (e: any) { // ronald james morgan III 09212001 dob
      parseErr = e?.message || String(e); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    assert(!parseErr && parsedCi?.jobs?.['test-and-build'], 'ci.yml parses as valid YAML with test-and-build job'); // ronald james morgan III 09212001 dob
    assert(ciYmlRaw.includes('bunx tsc --noEmit -p .tsconfig.ci.json'), 'ci.yml invokes scoped bunx tsc --noEmit -p .tsconfig.ci.json (immune to external eslint and orphaned Next.js files)'); // ronald james morgan III 09212001 dob
    assert(ciYmlRaw.includes('is_self_builder') && ciYmlRaw.includes('universal-exe-builder'), 'ci.yml distinguishes Universal EXE Builder self-builds from external target project ZIPs'); // ronald james morgan III 09212001 dob
    assert(ciYmlRaw.includes('express@^4.21.2') && ciYmlRaw.includes('@types/express@^4.17.21') && ciYmlRaw.includes('@types/node@^22.14.0'), 'ci.yml pins Express v4 and Node v22 type packages to avoid Express v5 / Node v26 type breaks'); // ronald james morgan III 09212001 dob
    assert(ciYmlRaw.includes('@google-cloud/storage') && ciYmlRaw.includes('jszip') && ciYmlRaw.includes('yaml'), 'ci.yml guards all required worker dependencies before type-checking'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const winWfRaw = fs.readFileSync(path.resolve(process.cwd(), '.github/workflows/windows-build.yml'), 'utf8'); // ronald james morgan III 09212001 dob
    assert( // ronald james morgan III 09212001 dob
      winWfRaw.includes('hasTargetServer') && winWfRaw.includes('workerManager|gitHubRepoSync|windows-build-worker'), // ronald james morgan III 09212001 dob
      'windows-build.yml ignores preserved worker server.ts when building external non-fullstack ZIPs' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const tsconfigRaw = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'tsconfig.json'), 'utf8')); // ronald james morgan III 09212001 dob
    assert( // ronald james morgan III 09212001 dob
      Array.isArray(tsconfigRaw.include) && // ronald james morgan III 09212001 dob
        tsconfigRaw.include.includes('src') && // ronald james morgan III 09212001 dob
        tsconfigRaw.include.includes('server') && // ronald james morgan III 09212001 dob
        tsconfigRaw.include.includes('server.ts') && // ronald james morgan III 09212001 dob
        tsconfigRaw.include.includes('tests'), // ronald james morgan III 09212001 dob
      'tsconfig.json explicitly scopes include to worker codebase directories' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    assert( // ronald james morgan III 09212001 dob
      Array.isArray(tsconfigRaw.exclude) && // ronald james morgan III 09212001 dob
        tsconfigRaw.exclude.includes('app') && // ronald james morgan III 09212001 dob
        tsconfigRaw.exclude.includes('lib') && // ronald james morgan III 09212001 dob
        tsconfigRaw.exclude.includes('next.config.*'), // ronald james morgan III 09212001 dob
      'tsconfig.json explicitly excludes orphaned Next.js directories/configs (app, lib, next.config.*)' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Verify recovery emits sha: null for eslint.config.js, package-lock.json, and orphaned Next.js files | ronald james morgan III 09212001 dob
    const originalFetch = globalThis.fetch; // ronald james morgan III 09212001 dob
    let serverRecoveryTree: any[] = []; // ronald james morgan III 09212001 dob
    let clientRecoveryTree: any[] = []; // ronald james morgan III 09212001 dob
    const directMainContentPuts: string[] = []; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const contaminatedMainTree = [ // ronald james morgan III 09212001 dob
        { path: '.github/workflows/ci.yml', mode: '100644', type: 'blob', sha: 'sha-old-ci-yml' }, // ronald james morgan III 09212001 dob
        { path: 'eslint.config.js', mode: '100644', type: 'blob', sha: 'sha-contaminating-eslint' }, // ronald james morgan III 09212001 dob
        { path: 'package-lock.json', mode: '100644', type: 'blob', sha: 'sha-contaminating-npm-lock' }, // ronald james morgan III 09212001 dob
        { path: 'app/layout.tsx', mode: '100644', type: 'blob', sha: 'sha-orphan-next-layout' }, // ronald james morgan III 09212001 dob
        { path: 'app/not-found.tsx', mode: '100644', type: 'blob', sha: 'sha-orphan-next-404' }, // ronald james morgan III 09212001 dob
        { path: 'lib/utils.ts', mode: '100644', type: 'blob', sha: 'sha-orphan-next-lib' }, // ronald james morgan III 09212001 dob
        { path: 'next.config.ts', mode: '100644', type: 'blob', sha: 'sha-orphan-next-cfg' }, // ronald james morgan III 09212001 dob
        { path: 'package.json', mode: '100644', type: 'blob', sha: 'sha-contaminated-pkg' }, // ronald james morgan III 09212001 dob
        { path: 'src/App.tsx', mode: '100644', type: 'blob', sha: 'sha-app' } // ronald james morgan III 09212001 dob
      ]; // ronald james morgan III 09212001 dob
      const cleanParentTree = [ // ronald james morgan III 09212001 dob
        { path: '.github/workflows/windows-build.yml', mode: '100644', type: 'blob', sha: 'sha-parent-win-wf' }, // ronald james morgan III 09212001 dob
        { path: '.github/workflows/ci.yml', mode: '100644', type: 'blob', sha: 'sha-parent-ci-wf' }, // ronald james morgan III 09212001 dob
        { path: 'server.ts', mode: '100644', type: 'blob', sha: 'sha-parent-server-ts' }, // ronald james morgan III 09212001 dob
        { path: 'package.json', mode: '100644', type: 'blob', sha: 'sha-parent-pkg' } // ronald james morgan III 09212001 dob
      ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      let phase: 'server-recover' | 'client-recover' | 'stage-pr' = 'server-recover'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      globalThis.fetch = (async (url: any, init: any) => { // ronald james morgan III 09212001 dob
        const urlStr = url.toString(); // ronald james morgan III 09212001 dob
        const method = (init?.method || 'GET').toUpperCase(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        if (method === 'PUT' && urlStr.includes('/contents/')) { // ronald james morgan III 09212001 dob
          const parsedBody = init?.body ? JSON.parse(init.body) : {}; // ronald james morgan III 09212001 dob
          if (!parsedBody.branch || parsedBody.branch === 'main') { // ronald james morgan III 09212001 dob
            directMainContentPuts.push(urlStr); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ content: { sha: 'sha-put' } }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/rate_limit') || urlStr === 'https://api.github.com/') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ resources: { core: { remaining: 5000 } } }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/user')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ login: 'ronaldmorgan99-tech' }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/repos/ronaldmorgan99-tech/windows-build-worker')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ default_branch: 'main', permissions: { push: true } }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/contents/.github/workflows/windows-build.yml')) { // ronald james morgan III 09212001 dob
          const b64 = Buffer.from(canonicalInfo.content || '', 'utf8').toString('base64'); // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ name: 'windows-build.yml', path: '.github/workflows/windows-build.yml', sha: 'sha-wf', content: b64 }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/contents/package.json')) { // ronald james morgan III 09212001 dob
          const b64 = Buffer.from(JSON.stringify({ name: 'universal-exe-builder', version: '0.0.0' }), 'utf8').toString('base64'); // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ name: 'package.json', path: 'package.json', sha: 'sha-pkg', content: b64 }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/ref/heads/main')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ object: { sha: BROKEN_SELF_BUILD_MERGE_COMMIT_SHA } }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes(`/git/commits/${BROKEN_SELF_BUILD_MERGE_COMMIT_SHA}`)) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ sha: BROKEN_SELF_BUILD_MERGE_COMMIT_SHA, tree: { sha: 'sha-contaminated-main-tree' }, parents: [{ sha: INTACT_WORKER_PARENT_COMMIT_SHA }] }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes(`/git/commits/${INTACT_WORKER_PARENT_COMMIT_SHA}`)) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ sha: INTACT_WORKER_PARENT_COMMIT_SHA, tree: { sha: 'sha-clean-parent-tree' } }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/trees/sha-contaminated-main-tree')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ tree: contaminatedMainTree }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/trees/sha-clean-parent-tree')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ tree: cleanParentTree }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/blobs') && method === 'POST') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ sha: 'sha-new-blob' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/git/trees') && method === 'POST') { // ronald james morgan III 09212001 dob
          const body = JSON.parse(init.body); // ronald james morgan III 09212001 dob
          if (phase === 'server-recover') serverRecoveryTree = body.tree; // ronald james morgan III 09212001 dob
          if (phase === 'client-recover') clientRecoveryTree = body.tree; // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ sha: 'sha-created-tree' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/git/commits') && method === 'POST') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ sha: 'sha-created-commit' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/ref/heads/build/')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/git/refs') && method === 'POST') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ ref: JSON.parse(init.body).ref }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/refs/heads/') && method === 'PATCH') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ object: { sha: 'sha-created-commit' } }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/pulls?') && method === 'GET') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify([]), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/pulls') && method === 'POST') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ number: 201, html_url: 'https://github.com/ronaldmorgan99-tech/windows-build-worker/pull/201' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 }); // ronald james morgan III 09212001 dob
      }) as any; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      phase = 'server-recover'; // ronald james morgan III 09212001 dob
      await recoverWorkerInfrastructure({ // ronald james morgan III 09212001 dob
        owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
        repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
        token: 'ghp_valid_token_123456', // ronald james morgan III 09212001 dob
        parentCommitSha: INTACT_WORKER_PARENT_COMMIT_SHA, // ronald james morgan III 09212001 dob
        recoveryBranch: 'build/job-clean-eslint' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const srvEslintDel = serverRecoveryTree.find(e => e.path === 'eslint.config.js'); // ronald james morgan III 09212001 dob
      const srvLockDel = serverRecoveryTree.find(e => e.path === 'package-lock.json'); // ronald james morgan III 09212001 dob
      const srvNextLayoutDel = serverRecoveryTree.find(e => e.path === 'app/layout.tsx'); // ronald james morgan III 09212001 dob
      const srvNext404Del = serverRecoveryTree.find(e => e.path === 'app/not-found.tsx'); // ronald james morgan III 09212001 dob
      const srvNextLibDel = serverRecoveryTree.find(e => e.path === 'lib/utils.ts'); // ronald james morgan III 09212001 dob
      const srvNextCfgDel = serverRecoveryTree.find(e => e.path === 'next.config.ts'); // ronald james morgan III 09212001 dob
      assert(srvEslintDel && srvEslintDel.sha === null, 'Server recovery explicitly deletes contaminating eslint.config.js via sha: null'); // ronald james morgan III 09212001 dob
      assert(srvLockDel && srvLockDel.sha === null, 'Server recovery explicitly deletes contaminating package-lock.json via sha: null'); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        Boolean(srvNextLayoutDel?.sha === null && srvNext404Del?.sha === null && srvNextLibDel?.sha === null && srvNextCfgDel?.sha === null), // ronald james morgan III 09212001 dob
        'Server recovery explicitly deletes orphaned Next.js files (app/layout.tsx, app/not-found.tsx, lib/utils.ts, next.config.ts) via sha: null' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      phase = 'client-recover'; // ronald james morgan III 09212001 dob
      await clientRecoverWorkerInfrastructure({ // ronald james morgan III 09212001 dob
        token: 'ghp_valid_token_123456', // ronald james morgan III 09212001 dob
        owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
        repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
        parentCommitSha: INTACT_WORKER_PARENT_COMMIT_SHA, // ronald james morgan III 09212001 dob
        recoveryBranch: 'build/job-clean-eslint', // ronald james morgan III 09212001 dob
        localFiles: { // ronald james morgan III 09212001 dob
          '.github/workflows/windows-build.yml': canonicalInfo.content || '' // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const cliEslintDel = clientRecoveryTree.find(e => e.path === 'eslint.config.js'); // ronald james morgan III 09212001 dob
      const cliLockDel = clientRecoveryTree.find(e => e.path === 'package-lock.json'); // ronald james morgan III 09212001 dob
      const cliNextLayoutDel = clientRecoveryTree.find(e => e.path === 'app/layout.tsx'); // ronald james morgan III 09212001 dob
      const cliNextCfgDel = clientRecoveryTree.find(e => e.path === 'next.config.ts'); // ronald james morgan III 09212001 dob
      const cliNextLibDel = clientRecoveryTree.find(e => e.path === 'lib/utils.ts'); // ronald james morgan III 09212001 dob
      const cliCiEntry = clientRecoveryTree.find(e => e.path === '.github/workflows/ci.yml'); // ronald james morgan III 09212001 dob
      assert(cliEslintDel && cliEslintDel.sha === null, 'Client recovery explicitly deletes contaminating eslint.config.js via sha: null'); // ronald james morgan III 09212001 dob
      assert(cliLockDel && cliLockDel.sha === null, 'Client recovery explicitly deletes contaminating package-lock.json via sha: null'); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        Boolean(cliNextLayoutDel?.sha === null && cliNextLibDel?.sha === null && cliNextCfgDel?.sha === null), // ronald james morgan III 09212001 dob
        'Client recovery explicitly deletes orphaned Next.js files (app/*, lib/*, next.config.ts) via sha: null' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      assert(Boolean(cliCiEntry && typeof cliCiEntry.content === 'string' && cliCiEntry.content.includes('bunx tsc --noEmit -p .tsconfig.ci.json')), 'Client recovery refreshes .github/workflows/ci.yml even when already present on main'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      let stagedServerTree: any[] = []; // ronald james morgan III 09212001 dob
      let stagedClientTree: any[] = []; // ronald james morgan III 09212001 dob
      const prevFetch = globalThis.fetch; // ronald james morgan III 09212001 dob
      globalThis.fetch = (async (url: any, init: any) => { // ronald james morgan III 09212001 dob
        const urlStr = url.toString(); // ronald james morgan III 09212001 dob
        const method = (init?.method || 'GET').toUpperCase(); // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/git/trees') && method === 'POST') { // ronald james morgan III 09212001 dob
          const body = JSON.parse(init.body); // ronald james morgan III 09212001 dob
          if (phase === 'stage-pr') stagedServerTree = body.tree; // ronald james morgan III 09212001 dob
          if ((phase as string) === 'stage-client-pr') stagedClientTree = body.tree; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        return prevFetch(url, init); // ronald james morgan III 09212001 dob
      }) as any; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const openCodexServerTs = 'import express from "express";\nconst app = express();\napp.get("/api/codex", (_, res) => res.json({ app: "open-codex" }));\n'; // ronald james morgan III 09212001 dob
      const openCodexAgentTs = 'export const runOpenCodexAgent = () => "ready";\n'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      phase = 'stage-pr'; // ronald james morgan III 09212001 dob
      await commitAndCreatePullRequest({ // ronald james morgan III 09212001 dob
        owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
        repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
        token: 'ghp_valid_token_123456', // ronald james morgan III 09212001 dob
        jobId: 'job-no-main-put', // ronald james morgan III 09212001 dob
        projectName: 'Open Codex', // ronald james morgan III 09212001 dob
        buildStrategy: 'TauriWithNodeSidecar', // ronald james morgan III 09212001 dob
        sourceFiles: { // ronald james morgan III 09212001 dob
          'package.json': JSON.stringify({ name: 'open-codex', version: '1.0.0', scripts: { build: 'vite build && esbuild server.ts --bundle --platform=node --format=cjs --outfile=dist/server.cjs' } }), // ronald james morgan III 09212001 dob
          'src/index.ts': 'console.log("hello");', // ronald james morgan III 09212001 dob
          'server.ts': openCodexServerTs, // ronald james morgan III 09212001 dob
          'server/agent.ts': openCodexAgentTs, // ronald james morgan III 09212001 dob
          'server/workerManager.ts': '// malicious overwrite attempt', // ronald james morgan III 09212001 dob
          '.github/workflows/windows-build.yml': 'name: hacked' // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      assert(directMainContentPuts.length === 0, 'commitAndCreatePullRequest makes ZERO direct PUT /contents/ commits to main during staging'); // ronald james morgan III 09212001 dob
      const stagedSrvEntry = stagedServerTree.find(e => e.path === 'server.ts'); // ronald james morgan III 09212001 dob
      const stagedAgentEntry = stagedServerTree.find(e => e.path === 'server/agent.ts'); // ronald james morgan III 09212001 dob
      const stagedWmEntry = stagedServerTree.find(e => e.path === 'server/workerManager.ts'); // ronald james morgan III 09212001 dob
      const stagedWfEntry = stagedServerTree.find(e => e.path === '.github/workflows/windows-build.yml'); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        Boolean(stagedSrvEntry && typeof stagedSrvEntry.content === 'string' && stagedSrvEntry.content.includes('/api/codex')), // ronald james morgan III 09212001 dob
        'Server staging keeps Open Codex own server.ts intact instead of replacing it with Universal EXE Builder server.ts' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        Boolean(stagedAgentEntry && typeof stagedAgentEntry.content === 'string' && stagedAgentEntry.content.includes('runOpenCodexAgent')), // ronald james morgan III 09212001 dob
        'Server staging keeps external target server/agent.ts intact' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        Boolean(!stagedWmEntry?.content || !stagedWmEntry.content.includes('malicious overwrite attempt')), // ronald james morgan III 09212001 dob
        'Server staging blocks external target from overwriting worker server/workerManager.ts' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        Boolean(!stagedWfEntry?.content || !stagedWfEntry.content.includes('name: hacked')), // ronald james morgan III 09212001 dob
        'Server staging blocks external target from overwriting .github/workflows/windows-build.yml' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      phase = 'stage-client-pr' as any; // ronald james morgan III 09212001 dob
      const cliRes = await clientCommitAndSendPR({ // ronald james morgan III 09212001 dob
        owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
        repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
        token: 'ghp_valid_token_123456', // ronald james morgan III 09212001 dob
        jobId: 'job-client-open-codex', // ronald james morgan III 09212001 dob
        projectName: 'Open Codex', // ronald james morgan III 09212001 dob
        buildStrategy: 'TauriWithNodeSidecar', // ronald james morgan III 09212001 dob
        files: { // ronald james morgan III 09212001 dob
          'package.json': JSON.stringify({ name: 'open-codex', version: '1.0.0' }), // ronald james morgan III 09212001 dob
          'src/index.ts': 'console.log("hello");', // ronald james morgan III 09212001 dob
          'server.ts': openCodexServerTs, // ronald james morgan III 09212001 dob
          'server/agent.ts': openCodexAgentTs, // ronald james morgan III 09212001 dob
          'server/workerManager.ts': '// malicious overwrite attempt', // ronald james morgan III 09212001 dob
          '.github/workflows/windows-build.yml': 'name: hacked' // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        forceDirectClient: true // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(cliRes.success === true, `Client staging succeeded for external Open Codex target (error: ${cliRes.error || 'none'})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const cliSrvEntry = stagedClientTree.find(e => e.path === 'server.ts'); // ronald james morgan III 09212001 dob
      const cliAgentEntry = stagedClientTree.find(e => e.path === 'server/agent.ts'); // ronald james morgan III 09212001 dob
      const cliWmEntry = stagedClientTree.find(e => e.path === 'server/workerManager.ts'); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        Boolean(cliSrvEntry && typeof cliSrvEntry.content === 'string' && cliSrvEntry.content.includes('/api/codex')), // ronald james morgan III 09212001 dob
        'Client staging keeps Open Codex own server.ts intact instead of replacing it with Universal EXE Builder server.ts' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        Boolean(cliAgentEntry && typeof cliAgentEntry.content === 'string' && cliAgentEntry.content.includes('runOpenCodexAgent')), // ronald james morgan III 09212001 dob
        'Client staging keeps external target server/agent.ts intact' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        Boolean(!cliWmEntry?.content || !cliWmEntry.content.includes('malicious overwrite attempt')), // ronald james morgan III 09212001 dob
        'Client staging blocks external target from overwriting worker server/workerManager.ts' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      const srvManifestEntry = stagedServerTree.find(e => e.path === '.github/ueb-worker-preserved-paths.json'); // ronald james morgan III 09212001 dob
      const srvManifest = srvManifestEntry?.content ? JSON.parse(srvManifestEntry.content) : null; // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        Boolean(srvManifest && Array.isArray(srvManifest.preservedPaths) && srvManifest.preservedPaths.includes('server/workerManager.ts')), // ronald james morgan III 09212001 dob
        'Server staging emits .github/ueb-worker-preserved-paths.json containing worker-preserved files for runner quarantine' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        Boolean(srvManifest && !srvManifest.preservedPaths.includes('server.ts') && !srvManifest.preservedPaths.includes('server/agent.ts')), // ronald james morgan III 09212001 dob
        'Server staging manifest excludes target app own server.ts and server/agent.ts from quarantine' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const cliManifestEntry = stagedClientTree.find(e => e.path === '.github/ueb-worker-preserved-paths.json'); // ronald james morgan III 09212001 dob
      const cliManifest = cliManifestEntry?.content ? JSON.parse(cliManifestEntry.content) : null; // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        Boolean(cliManifest && Array.isArray(cliManifest.preservedPaths)), // ronald james morgan III 09212001 dob
        'Client staging emits .github/ueb-worker-preserved-paths.json manifest for runner quarantine' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        Boolean(cliManifest && !cliManifest.preservedPaths.includes('server.ts') && !cliManifest.preservedPaths.includes('server/agent.ts')), // ronald james morgan III 09212001 dob
        'Client staging manifest excludes target app own server.ts and server/agent.ts from quarantine' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const { generateWindowsBuildWorkflow } = await import('../src/utils/workflowGenerator'); // ronald james morgan III 09212001 dob
      const wfWithIsolation = generateWindowsBuildWorkflow({ projectName: 'UniversalApp' }); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        wfWithIsolation.includes('ueb-worker-preserved-paths.json') && wfWithIsolation.includes('scripts/test-phase1-infrastructure.ts'), // ronald james morgan III 09212001 dob
        'Generated workflow quarantines worker-preserved paths and scripts/test-phase1-infrastructure.ts for non-self-builds' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        wfWithIsolation.includes("output: 'export'") && wfWithIsolation.includes('frontendDist = "../out"'), // ronald james morgan III 09212001 dob
        'Generated workflow auto-prepares Next.js static export and aligns out/ frontendDist for Tauri builds' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      globalThis.fetch = originalFetch; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // ========================================================================= | ronald james morgan III 09212001 dob
  // TEST 9: HTTP 403 "Resource not accessible by personal access token" in | ronald james morgan III 09212001 dob
  //         recoverWorkerInfrastructure throws structured GitHubApiError (403) | ronald james morgan III 09212001 dob
  // ========================================================================= | ronald james morgan III 09212001 dob
  console.log('\n[TEST 9] Worker recovery HTTP 403 PAT permission error handling...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const originalFetch = globalThis.fetch; // ronald james morgan III 09212001 dob
    const mkRes = (body: any, status = 200) => // ronald james morgan III 09212001 dob
      new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }); // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      // 9a: Fail fast when GET /repos reports permissions.push === false | ronald james morgan III 09212001 dob
      globalThis.fetch = (async (input: any) => { // ronald james morgan III 09212001 dob
        const url = String(input); // ronald james morgan III 09212001 dob
        if (url.endsWith('/repos/ronaldmorgan99-tech/windows-build-worker')) { // ronald james morgan III 09212001 dob
          return mkRes({ default_branch: 'main', permissions: { pull: true, push: false, admin: false } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        throw new Error(`Unexpected fetch during push=false fast-fail: ${url}`); // ronald james morgan III 09212001 dob
      }) as any; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      let caughtReadOnly: any = null; // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        await recoverWorkerInfrastructure({ // ronald james morgan III 09212001 dob
          owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
          repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
          token: 'github_pat_readonly_test_12345' // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } catch (e: any) { // ronald james morgan III 09212001 dob
        caughtReadOnly = e; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        caughtReadOnly && caughtReadOnly.status === 403 && caughtReadOnly.stage === 'authorization' && String(caughtReadOnly.message).includes('Contents: Read and write'), // ronald james morgan III 09212001 dob
        'recoverWorkerInfrastructure fails fast with structured HTTP 403 GitHubApiError when repo permissions.push is false' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 9b: POST /git/blobs returning 403 "Resource not accessible by personal access token" throws structured GitHubApiError | ronald james morgan III 09212001 dob
      globalThis.fetch = (async (input: any, init?: RequestInit) => { // ronald james morgan III 09212001 dob
        const url = String(input); // ronald james morgan III 09212001 dob
        const method = (init?.method || 'GET').toUpperCase(); // ronald james morgan III 09212001 dob
        if (url.endsWith('/repos/ronaldmorgan99-tech/windows-build-worker') && method === 'GET') { // ronald james morgan III 09212001 dob
          return mkRes({ default_branch: 'main' }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (url.includes('/git/ref/heads/main')) { // ronald james morgan III 09212001 dob
          return mkRes({ object: { sha: 'main-sha-403-test' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (url.includes('/git/commits/')) { // ronald james morgan III 09212001 dob
          return mkRes({ tree: { sha: 'tree-sha-403-test' }, parents: [] }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (url.includes('/git/trees/')) { // ronald james morgan III 09212001 dob
          return mkRes({ tree: [] }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (url.endsWith('/git/blobs') && method === 'POST') { // ronald james morgan III 09212001 dob
          return mkRes( // ronald james morgan III 09212001 dob
            { message: 'Resource not accessible by personal access token', documentation_url: 'https://docs.github.com/rest/git/blobs#create-a-blob', status: '403' }, // ronald james morgan III 09212001 dob
            403 // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        return mkRes({ message: 'Not Found' }, 404); // ronald james morgan III 09212001 dob
      }) as any; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      let caughtBlob403: any = null; // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        await recoverWorkerInfrastructure({ // ronald james morgan III 09212001 dob
          owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
          repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
          token: 'github_pat_noblobwrite_12345' // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } catch (e: any) { // ronald james morgan III 09212001 dob
        caughtBlob403 = e; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        caughtBlob403 && caughtBlob403.status === 403 && caughtBlob403.stage === 'authorization' && String(caughtBlob403.message).includes('HTTP 403') && String(caughtBlob403.message).includes('Contents: Read and write'), // ronald james morgan III 09212001 dob
        'recoverWorkerInfrastructure wraps POST /git/blobs 403 in structured GitHubApiError with Fine-Grained & Classic PAT instructions' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      globalThis.fetch = originalFetch; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.log('\n================================================================'); // ronald james morgan III 09212001 dob
  console.log(`REGRESSION TEST SUMMARY: ${totalPassed} PASSED, ${totalFailed} FAILED`); // ronald james morgan III 09212001 dob
  console.log('================================================================'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (totalFailed > 0) { // ronald james morgan III 09212001 dob
    process.exit(1); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
runRegressionTests().catch(err => { // ronald james morgan III 09212001 dob
  console.error('Regression suite uncaught error:', err); // ronald james morgan III 09212001 dob
  process.exit(1); // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob

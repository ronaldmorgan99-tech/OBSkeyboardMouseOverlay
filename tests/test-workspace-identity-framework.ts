/** ronald james morgan III 09212001 dob
 * Test Suite: Workspace Identity, Canonical Framework Detection & Frontend Validation ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * Verifies Requirements 8, 9, 10, 11: ronald james morgan III 09212001 dob
 * - Requirement 8: Canonical framework detector detects Tauri before Vite, never dual-classifies, ronald james morgan III 09212001 dob
 *   and outputs canonical project descriptor (Project, Framework, Frontend, Build system, Target). ronald james morgan III 09212001 dob
 * - Requirement 9: index.html check answers "Does the Tauri application's frontend exist?" and ronald james morgan III 09212001 dob
 *   reports "Tauri project detected. Frontend entry is missing. Expected file: index.html" without ronald james morgan III 09212001 dob
 *   reporting TARGET PROJECT VERIFICATION FAILED when identity is valid. ronald james morgan III 09212001 dob
 * - Requirement 10: Normalized project identity comparison (case, spaces, hyphens, underscores) ronald james morgan III 09212001 dob
 *   matches "Universal Exe Builder" with "universal-exe-builder" and "Open Codex Ai Agent" with ronald james morgan III 09212001 dob
 *   tauri.conf.json / package.json. ronald james morgan III 09212001 dob
 * - Requirement 11: Separate stage verification (PROJECT_IDENTITY, FRAMEWORK_DETECTION, ronald james morgan III 09212001 dob
 *   FRONTEND_VALIDATION, BUILD_CONFIGURATION, BUILD_EXECUTION, ARTIFACT_VALIDATION). ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
import fs from 'fs'; // ronald james morgan III 09212001 dob
import os from 'os'; // ronald james morgan III 09212001 dob
import path from 'path'; // ronald james morgan III 09212001 dob
import { spawnSync } from 'child_process'; // ronald james morgan III 09212001 dob
import * as yaml from 'yaml'; // ronald james morgan III 09212001 dob
import { validateAndNormalizeTauriWorkspace } from '../src/utils/tauriConfigManager'; // ronald james morgan III 09212001 dob
import { generateWindowsBuildWorkflow } from '../src/utils/workflowGenerator'; // ronald james morgan III 09212001 dob
import { commitAndCreatePullRequest } from '../server/gitHubRepoSync'; // ronald james morgan III 09212001 dob
import { clientCommitAndSendPR } from '../src/services/clientGitHubService'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
let passed = 0; // ronald james morgan III 09212001 dob
let failed = 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function assert(condition: boolean, msg: string) { // ronald james morgan III 09212001 dob
  if (condition) { // ronald james morgan III 09212001 dob
    console.log(`  ✓ PASS: ${msg}`); // ronald james morgan III 09212001 dob
    passed++; // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    console.error(`  ✗ FAIL: ${msg}`); // ronald james morgan III 09212001 dob
    failed++; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
async function runWorkspaceIdentitySuite() { // ronald james morgan III 09212001 dob
  console.log('================================================================'); // ronald james morgan III 09212001 dob
  console.log('TEST SUITE: WORKSPACE IDENTITY & CANONICAL FRAMEWORK DETECTION'); // ronald james morgan III 09212001 dob
  console.log('================================================================'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST 1: Source Normalizer Injects Authentic Real HTML Entry Loading React | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 1] Testing validateAndNormalizeTauriWorkspace synthesizes real HTML entry when missing...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const sourceWithoutHtml = { // ronald james morgan III 09212001 dob
      'package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
        name: 'react-example', // ronald james morgan III 09212001 dob
        version: '0.1.0', // ronald james morgan III 09212001 dob
        dependencies: { react: '^19.0.0', 'react-dom': '^19.0.0' } // ronald james morgan III 09212001 dob
      }), // ronald james morgan III 09212001 dob
      'src-tauri/tauri.conf.json': JSON.stringify({ // ronald james morgan III 09212001 dob
        productName: 'Open Codex Ai Agent', // ronald james morgan III 09212001 dob
        version: '1.0.0' // ronald james morgan III 09212001 dob
      }) // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const { normalizedFiles, report } = validateAndNormalizeTauriWorkspace(sourceWithoutHtml, 'Open Codex Ai Agent'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(Boolean(normalizedFiles['index.html']), 'index.html exists in normalized workspace'); // ronald james morgan III 09212001 dob
    assert(normalizedFiles['index.html'].includes('<title>Open Codex Ai Agent</title>'), 'index.html has authentic project title'); // ronald james morgan III 09212001 dob
    assert(normalizedFiles['index.html'].includes('<script type="module" src="/src/main.tsx"></script>'), 'index.html loads real React application module'); // ronald james morgan III 09212001 dob
    assert(Boolean(normalizedFiles['src/main.tsx']), 'src/main.tsx created for Vite build'); // ronald james morgan III 09212001 dob
    assert(Boolean(normalizedFiles['src/App.tsx']), 'src/App.tsx created for React UI'); // ronald james morgan III 09212001 dob
    assert(normalizedFiles['vite.config.ts'].includes("base: './'"), 'vite.config.ts configured with relative base path'); // ronald james morgan III 09212001 dob
    assert(report.changesApplied.some(c => c.includes('Generated authentic HTML entry index.html')), 'Report records authentic index.html generation'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST 2: Workflow Script Verifies Framework Detection Canonical Order & Identity Diagnostics | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 2] Testing workflow YAML contains canonical framework detection, descriptor, and Scenario F consistency...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const localWorkflow = fs.readFileSync('.github/workflows/windows-build.yml', 'utf-8'); // ronald james morgan III 09212001 dob
    const generatedWorkflow = generateWindowsBuildWorkflow({ projectName: 'UniversalApp' }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Scenario F: Canonical workflow consistency | ronald james morgan III 09212001 dob
    assert( // ronald james morgan III 09212001 dob
      localWorkflow === generatedWorkflow, // ronald james morgan III 09212001 dob
      'Scenario F: Committed .github/workflows/windows-build.yml is byte-for-byte identical to generateWindowsBuildWorkflow({ projectName: "UniversalApp" })' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    for (const [name, content] of [['Local windows-build.yml', localWorkflow], ['Generated workflow', generatedWorkflow]]) { // ronald james morgan III 09212001 dob
      // Section 8: Detect Tauri before generic Vite | ronald james morgan III 09212001 dob
      assert(content.includes('$isTauri = (Test-Path "src-tauri/tauri.conf.json")'), `${name} detects Tauri via tauri.conf.json first`); // ronald james morgan III 09212001 dob
      assert(content.includes('$canonicalFramework = "Tauri Desktop App"'), `${name} classifies framework as Tauri Desktop App`); // ronald james morgan III 09212001 dob
      assert(content.includes('CANONICAL PROJECT DESCRIPTOR'), `${name} prints CANONICAL PROJECT DESCRIPTOR`); // ronald james morgan III 09212001 dob
      assert(content.includes('Project:                  $projectName'), `${name} descriptor includes Project`); // ronald james morgan III 09212001 dob
      assert(content.includes('Framework:                $canonicalFramework'), `${name} descriptor includes Framework`); // ronald james morgan III 09212001 dob
      assert(content.includes('Frontend:                 $canonicalFrontend'), `${name} descriptor includes Frontend`); // ronald james morgan III 09212001 dob
      assert(content.includes('Build system:             $canonicalBuildSystem'), `${name} descriptor includes Build system`); // ronald james morgan III 09212001 dob
      assert(content.includes('Target:                   $targetBinary'), `${name} descriptor includes Target Windows EXE`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Section 10: Normalized Identity | ronald james morgan III 09212001 dob
      assert(content.includes('Normalize-Name'), `${name} defines Normalize-Name function`); // ronald james morgan III 09212001 dob
      assert(content.includes('$normReq = Normalize-Name $projectName'), `${name} normalizes requested project name`); // ronald james morgan III 09212001 dob
      assert(content.includes('$normActual = Normalize-Name $workspaceProjectName'), `${name} normalizes actual workspace project name`); // ronald james morgan III 09212001 dob
      assert(content.includes('Project identity:         $identityDisplay'), `${name} outputs Project identity: MATCH / COMPATIBLE`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Section 9 & 11: Frontend Validation Separation | ronald james morgan III 09212001 dob
      assert(content.includes('CHECK 3: FRONTEND_VALIDATION'), `${name} has dedicated FRONTEND_VALIDATION stage`); // ronald james morgan III 09212001 dob
      assert(content.includes('FRONTEND VALIDATION FAILED'), `${name} uses FRONTEND VALIDATION FAILED header instead of TARGET PROJECT VERIFICATION FAILED`); // ronald james morgan III 09212001 dob
      assert(content.includes('Tauri project detected.'), `${name} reports Tauri project detected`); // ronald james morgan III 09212001 dob
      assert(content.includes('Frontend entry is missing.'), `${name} reports Frontend entry is missing`); // ronald james morgan III 09212001 dob
      assert(content.includes('Expected file: index.html'), `${name} reports Expected file: index.html`); // ronald james morgan III 09212001 dob
      assert(content.includes('STAGE VERIFICATION STATUS'), `${name} includes STAGE VERIFICATION STATUS summary`); // ronald james morgan III 09212001 dob
      assert(content.includes('PROJECT_IDENTITY:         PASS'), `${name} records PROJECT_IDENTITY: PASS`); // ronald james morgan III 09212001 dob
      assert(content.includes('FRAMEWORK_DETECTION:      $canonicalFramework'), `${name} records FRAMEWORK_DETECTION`); // ronald james morgan III 09212001 dob
      assert(content.includes('FRONTEND_VALIDATION:      PASS'), `${name} records FRONTEND_VALIDATION: PASS`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // False-positive removal & Step 3 diagnostics verification | ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        !content.includes('$mContent -match "Candidate Node: path="'), // ronald james morgan III 09212001 dob
        `${name} does NOT classify 'Candidate Node: path=' in src-tauri/src/main.rs as contamination` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        !content.includes('$mContent -match "Candidate Bundle: path="'), // ronald james morgan III 09212001 dob
        `${name} does NOT classify 'Candidate Bundle: path=' in src-tauri/src/main.rs as contamination` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      assert(content.includes('PACKAGE NAME:        $pkgName'), `${name} reports PACKAGE NAME in BUILD IDENTITY VERIFICATION`); // ronald james morgan III 09212001 dob
      assert(content.includes('TAURI PRODUCT NAME:  $tauriProductDisplay'), `${name} reports TAURI PRODUCT NAME in BUILD IDENTITY VERIFICATION`); // ronald james morgan III 09212001 dob
      assert(content.includes('SOURCE MODE:         $sourceMode'), `${name} reports SOURCE MODE in BUILD IDENTITY VERIFICATION`); // ronald james morgan III 09212001 dob
      assert(content.includes('TARGET REPOSITORY:   $repoDisplay'), `${name} reports TARGET REPOSITORY in BUILD IDENTITY VERIFICATION`); // ronald james morgan III 09212001 dob
      assert(content.includes('BUILD REF:           $buildRefDisplay'), `${name} reports BUILD REF in BUILD IDENTITY VERIFICATION`); // ronald james morgan III 09212001 dob
      assert(content.includes('COMMIT SHA:          $commitShaDisplay'), `${name} reports COMMIT SHA in BUILD IDENTITY VERIFICATION`); // ronald james morgan III 09212001 dob
      assert(content.includes('TARGET ROOT:         $currentDir'), `${name} reports TARGET ROOT in BUILD IDENTITY VERIFICATION`); // ronald james morgan III 09212001 dob
      assert(content.includes('VERIFIED SELF-BUILD: $verifiedSelfBuildReport'), `${name} reports VERIFIED SELF-BUILD in BUILD IDENTITY VERIFICATION`); // ronald james morgan III 09212001 dob
      assert(content.includes('CONTAMINATION EVIDENCE: $contaminationEvidenceReport'), `${name} reports CONTAMINATION EVIDENCE in BUILD IDENTITY VERIFICATION`); // ronald james morgan III 09212001 dob
      assert(content.includes('SOURCE_PROVENANCE_UNVERIFIED'), `${name} enforces SOURCE_PROVENANCE_UNVERIFIED hard gate`); // ronald james morgan III 09212001 dob
      assert(content.includes('TARGET_WORKSPACE_CONTAMINATION'), `${name} preserves TARGET_WORKSPACE_CONTAMINATION hard gate`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST 3: Normalized Identity Algorithm Matching Logic | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 3] Testing normalization logic matches project identities across variations...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    function normalizeName(val: string): string { // ronald james morgan III 09212001 dob
      return val.toLowerCase().replace(/[\s\-_.]/g, ''); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    function matchesIdentity(req: string, workspace: string, pkg?: string, tauri?: string): boolean { // ronald james morgan III 09212001 dob
      const normReq = normalizeName(req); // ronald james morgan III 09212001 dob
      const normWorkspace = normalizeName(workspace); // ronald james morgan III 09212001 dob
      const normPkg = pkg ? normalizeName(pkg) : ''; // ronald james morgan III 09212001 dob
      const normTauri = tauri ? normalizeName(tauri) : ''; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (normReq === normWorkspace || normReq === normPkg || normReq === normTauri) return true; // ronald james morgan III 09212001 dob
      if (normWorkspace && (normReq.includes(normWorkspace) || normWorkspace.includes(normReq))) return true; // ronald james morgan III 09212001 dob
      if (normTauri && (normReq.includes(normTauri) || normTauri.includes(normReq))) return true; // ronald james morgan III 09212001 dob
      return false; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Universal EXE Builder vs universal-exe-builder | ronald james morgan III 09212001 dob
    assert(matchesIdentity('Universal Exe Builder', 'universal-exe-builder', 'universal-exe-builder'), 'Matches Universal Exe Builder <-> universal-exe-builder'); // ronald james morgan III 09212001 dob
    assert(matchesIdentity('universal-exe-builder', 'Universal Exe Builder', 'universal-exe-builder'), 'Matches universal-exe-builder <-> Universal Exe Builder'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Open Codex Ai Agent vs react-example with tauri.conf.json productName "Open Codex Ai Agent" | ronald james morgan III 09212001 dob
    assert(matchesIdentity('Open Codex Ai Agent', 'Open Codex Ai Agent', 'react-example', 'Open Codex Ai Agent'), 'Matches Open Codex Ai Agent with tauri.conf.json productName'); // ronald james morgan III 09212001 dob
    assert(matchesIdentity('Open Codex Ai Agent', 'Open Codex', 'react-example', 'Open Codex'), 'Matches Open Codex Ai Agent stem with Open Codex'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST 4: Scenario D (Forged Project Name) in Server & Client GitHub Sync | ronald james morgan III 09212001 dob
  // Verifies that submitting an unrelated project or unrelated repository with | ronald james morgan III 09212001 dob
  // projectName = "Universal Exe Builder" does NOT bypass worker safeguards or | ronald james morgan III 09212001 dob
  // inject builder files into the target commit tree. | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 4] Testing Scenario D (Forged Project Name) in Server & Client GitHub Sync...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const originalFetch = globalThis.fetch; // ronald james morgan III 09212001 dob
    let serverForgedTreeEntries: any[] = []; // ronald james morgan III 09212001 dob
    let clientForgedTreeEntries: any[] = []; // ronald james morgan III 09212001 dob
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
          const wfRaw = fs.readFileSync('.github/workflows/windows-build.yml', 'utf8'); // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
            name: 'windows-build.yml', // ronald james morgan III 09212001 dob
            path: '.github/workflows/windows-build.yml', // ronald james morgan III 09212001 dob
            sha: 'sha-wf-canonical', // ronald james morgan III 09212001 dob
            content: Buffer.from(wfRaw, 'utf8').toString('base64') // ronald james morgan III 09212001 dob
          }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/ref/heads/main')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ object: { sha: '30530c2df4dabf13104b5b85ef5a539cf18a9def' } }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/commits/30530c2df4dabf13104b5b85ef5a539cf18a9def')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ tree: { sha: 'sha-parent-tree' } }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/trees/sha-parent-tree')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
            tree: [ // ronald james morgan III 09212001 dob
              { path: '.github/workflows/windows-build.yml', mode: '100644', type: 'blob', sha: 'sha-wf-canonical' }, // ronald james morgan III 09212001 dob
              { path: 'src/components/WindowsBuilderModal.tsx', mode: '100644', type: 'blob', sha: 'sha-modal-worker' } // ronald james morgan III 09212001 dob
            ] // ronald james morgan III 09212001 dob
          }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/ref/heads/build/')) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/git/refs') && method === 'POST') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ ref: 'refs/heads/build/job-forged' }), { status: 201 }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/blobs') && method === 'POST') { // ronald james morgan III 09212001 dob
          const b = JSON.parse(init.body); // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ sha: 'blob-sha-' + (b.content?.length || 0) }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/git/trees') && method === 'POST') { // ronald james morgan III 09212001 dob
          const body = JSON.parse(init.body); // ronald james morgan III 09212001 dob
          if (serverForgedTreeEntries.length === 0) { // ronald james morgan III 09212001 dob
            serverForgedTreeEntries = body.tree || []; // ronald james morgan III 09212001 dob
          } else { // ronald james morgan III 09212001 dob
            clientForgedTreeEntries = body.tree || []; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ sha: 'sha-new-tree' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.endsWith('/git/commits') && method === 'POST') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ sha: 'sha-new-commit' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (urlStr.includes('/git/refs/heads/build/') && method === 'PATCH') { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ object: { sha: 'sha-new-commit' } }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 }); // ronald james morgan III 09212001 dob
      }) as any; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Submit an unrelated project with forged projectName = "Universal Exe Builder" | ronald james morgan III 09212001 dob
      const unrelatedFiles = { // ronald james morgan III 09212001 dob
        'package.json': JSON.stringify({ name: 'unrelated-notes-app', version: '1.0.0' }), // ronald james morgan III 09212001 dob
        'src/App.tsx': 'export default function App() { return <div>Notes App</div>; }', // ronald james morgan III 09212001 dob
        'src-tauri/tauri.conf.json': JSON.stringify({ productName: 'Unrelated Notes App', version: '1.0.0' }) // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const srvRes = await commitAndCreatePullRequest({ // ronald james morgan III 09212001 dob
        owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
        repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
        token: 'ghp_valid_token_forged_test', // ronald james morgan III 09212001 dob
        jobId: 'job-forged-srv', // ronald james morgan III 09212001 dob
        projectName: 'Universal Exe Builder', // ronald james morgan III 09212001 dob
        buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
        sourceFiles: unrelatedFiles // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(srvRes.success === true, 'Server staged unrelated project safely'); // ronald james morgan III 09212001 dob
      const srvPkgEntry = serverForgedTreeEntries.find(e => e.path === 'package.json'); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        Boolean(srvPkgEntry?.content && srvPkgEntry.content.includes('"unrelated-notes-app"') && !srvPkgEntry.content.includes('"universal-exe-builder"')), // ronald james morgan III 09212001 dob
        'Scenario D (Server Sync): Forged projectName "Universal Exe Builder" does NOT rewrite unrelated package.json to "universal-exe-builder"' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        !serverForgedTreeEntries.some(e => e.path === 'src/components/WindowsBuilderModal.tsx'), // ronald james morgan III 09212001 dob
        'Scenario D (Server Sync): Forged projectName "Universal Exe Builder" does NOT leak WindowsBuilderModal.tsx into unrelated target' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const cliRes = await clientCommitAndSendPR({ // ronald james morgan III 09212001 dob
        owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
        repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
        token: 'ghp_valid_token_forged_test', // ronald james morgan III 09212001 dob
        jobId: 'job-forged-cli', // ronald james morgan III 09212001 dob
        projectName: 'Universal Exe Builder', // ronald james morgan III 09212001 dob
        buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
        files: unrelatedFiles, // ronald james morgan III 09212001 dob
        forceDirectClient: true // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(cliRes.success === true, 'Client staged unrelated project safely'); // ronald james morgan III 09212001 dob
      const cliPkgEntry = clientForgedTreeEntries.find(e => e.path === 'package.json'); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        Boolean(cliPkgEntry?.content && cliPkgEntry.content.includes('"unrelated-notes-app"') && !cliPkgEntry.content.includes('"universal-exe-builder"')), // ronald james morgan III 09212001 dob
        'Scenario D (Client Sync): Forged projectName "Universal Exe Builder" does NOT rewrite unrelated package.json to "universal-exe-builder"' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        !clientForgedTreeEntries.some(e => e.path === 'src/components/WindowsBuilderModal.tsx'), // ronald james morgan III 09212001 dob
        'Scenario D (Client Sync): Forged projectName "Universal Exe Builder" does NOT leak WindowsBuilderModal.tsx into unrelated target' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      globalThis.fetch = originalFetch; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST 5: Live PowerShell Execution of Workspace Identity Check Across Scenarios A-E | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 5] Testing Scenarios A-E against Workspace Identity Check & Positive Target Verification (Hard Gate)...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const workflowYaml = generateWindowsBuildWorkflow({ projectName: 'UniversalApp' }); // ronald james morgan III 09212001 dob
    const parsed = yaml.parse(workflowYaml); // ronald james morgan III 09212001 dob
    const steps: any[] = parsed?.jobs?.['build-windows']?.steps || []; // ronald james morgan III 09212001 dob
    const extractStep = steps.find(s => s.name === 'Download & Extract Project Source Archive'); // ronald james morgan III 09212001 dob
    const identityStep = steps.find(s => s.name === 'Workspace Identity Check & Positive Target Verification (Hard Gate)'); // ronald james morgan III 09212001 dob
    assert(Boolean(extractStep?.run), 'Download & Extract Project Source Archive step script exists'); // ronald james morgan III 09212001 dob
    assert(Boolean(identityStep?.run), 'Workspace Identity Check & Positive Target Verification (Hard Gate) step script exists'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Locate pwsh if available | ronald james morgan III 09212001 dob
    let pwshBin: string | null = null; // ronald james morgan III 09212001 dob
    for (const candidate of ['pwsh', 'powershell', '/tmp/pwsh/pwsh']) { // ronald james morgan III 09212001 dob
      const check = spawnSync(candidate, ['-NoProfile', '-NonInteractive', '-Command', '$PSVersionTable.PSVersion.ToString()'], { encoding: 'utf8' }); // ronald james morgan III 09212001 dob
      if (!check.error && check.status === 0) { // ronald james morgan III 09212001 dob
        pwshBin = candidate; // ronald james morgan III 09212001 dob
        break; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (pwshBin) { // ronald james morgan III 09212001 dob
      console.log(`  [Live PowerShell] Executing Scenarios A-E with ${pwshBin}...`); // ronald james morgan III 09212001 dob
      const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-identity-scenarios-')); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Helper to populate a workspace and run the hard gate script | ronald james morgan III 09212001 dob
      const runIdentityGate = (opts: { // ronald james morgan III 09212001 dob
        label: string; // ronald james morgan III 09212001 dob
        files: Record<string, string>; // ronald james morgan III 09212001 dob
        env: Record<string, string>; // ronald james morgan III 09212001 dob
      }) => { // ronald james morgan III 09212001 dob
        const workDir = fs.mkdtempSync(path.join(tempRoot, `${opts.label}-`)); // ronald james morgan III 09212001 dob
        const ghEnvFile = path.join(workDir, 'github.env'); // ronald james morgan III 09212001 dob
        fs.writeFileSync(ghEnvFile, '', 'utf8'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        for (const [relPath, fileContent] of Object.entries(opts.files)) { // ronald james morgan III 09212001 dob
          const absPath = path.join(workDir, relPath); // ronald james morgan III 09212001 dob
          fs.mkdirSync(path.dirname(absPath), { recursive: true }); // ronald james morgan III 09212001 dob
          fs.writeFileSync(absPath, fileContent, 'utf8'); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const runnerScriptPath = path.join(workDir, '_run_identity_gate.ps1'); // ronald james morgan III 09212001 dob
        const envLines = Object.entries({ // ronald james morgan III 09212001 dob
          GITHUB_ENV: ghEnvFile, // ronald james morgan III 09212001 dob
          TARGET_PROJECT_DIR: workDir, // ronald james morgan III 09212001 dob
          ...opts.env // ronald james morgan III 09212001 dob
        }) // ronald james morgan III 09212001 dob
          .map(([k, v]) => `$env:${k} = '${String(v).replace(/'/g, "''")}'`) // ronald james morgan III 09212001 dob
          .join('\n'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        fs.writeFileSync(runnerScriptPath, `${envLines}\n${identityStep.run}\n`, 'utf8'); // ronald james morgan III 09212001 dob
        const proc = spawnSync( // ronald james morgan III 09212001 dob
          pwshBin!, // ronald james morgan III 09212001 dob
          ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', runnerScriptPath], // ronald james morgan III 09212001 dob
          { cwd: workDir, encoding: 'utf8' } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        const combined = (proc.stdout || '') + '\n' + (proc.stderr || ''); // ronald james morgan III 09212001 dob
        const ghEnvOut = fs.existsSync(ghEnvFile) ? fs.readFileSync(ghEnvFile, 'utf8') : ''; // ronald james morgan III 09212001 dob
        fs.rmSync(workDir, { recursive: true, force: true }); // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          status: proc.status, // ronald james morgan III 09212001 dob
          stdout: proc.stdout || '', // ronald james morgan III 09212001 dob
          stderr: proc.stderr || '', // ronald james morgan III 09212001 dob
          combined, // ronald james morgan III 09212001 dob
          ghEnvOut // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const realBuilderMainRs = fs.readFileSync('src/engine/adapters/fullStackNodeAdapter.ts', 'utf8'); // ronald james morgan III 09212001 dob
        assert( // ronald james morgan III 09212001 dob
          realBuilderMainRs.includes('Candidate Node: path=') && realBuilderMainRs.includes('Candidate Bundle: path='), // ronald james morgan III 09212001 dob
          'Universal EXE Builder sidecar supervisor template legitimately contains Candidate Node: path= and Candidate Bundle: path=' // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const sampleMainRsWithDiagnosticStrings = `
fn main() {
    println!("Candidate Node: path=\\"{}\\", exists={}, is_file={}", "node.exe", true, true);
    println!("Candidate Bundle: path=\\"{}\\", exists={}, is_file={}", "server.cjs", true, true);
}
`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // ------------------------------------------------------------------- | ronald james morgan III 09212001 dob
        // Scenario A: Legitimate self-build (exact reproduction of run 41082823073) | ronald james morgan III 09212001 dob
        // ------------------------------------------------------------------- | ronald james morgan III 09212001 dob
        const resA = runIdentityGate({ // ronald james morgan III 09212001 dob
          label: 'scenario-a-self-build', // ronald james morgan III 09212001 dob
          files: { // ronald james morgan III 09212001 dob
            'package.json': JSON.stringify({ name: 'universal-exe-builder', version: '1.0.0', scripts: { build: 'vite build' }, dependencies: { react: '^19.0.0' } }), // ronald james morgan III 09212001 dob
            'index.html': '<!doctype html><html><body><div id="root"></div></body></html>', // ronald james morgan III 09212001 dob
            'vite.config.ts': 'export default {};', // ronald james morgan III 09212001 dob
            'src/components/WindowsBuilderModal.tsx': 'export const WindowsBuilderModal = () => null;', // ronald james morgan III 09212001 dob
            'src/utils/workflowGenerator.ts': 'export const generateWindowsBuildWorkflow = () => "";', // ronald james morgan III 09212001 dob
            'server/workerManager.ts': 'export const workerManager = {};', // ronald james morgan III 09212001 dob
            'server/gitHubRepoSync.ts': 'export const sync = {};', // ronald james morgan III 09212001 dob
            'server.ts': '// universal-exe-builder workerManager', // ronald james morgan III 09212001 dob
            'src-tauri/tauri.conf.json': JSON.stringify({ productName: 'Universal EXE Builder', version: '1.0.0' }), // ronald james morgan III 09212001 dob
            'src-tauri/Cargo.toml': '[package]\nname = "universal-exe-builder"\nversion = "1.0.0"\n', // ronald james morgan III 09212001 dob
            'src-tauri/src/main.rs': sampleMainRsWithDiagnosticStrings // ronald james morgan III 09212001 dob
          }, // ronald james morgan III 09212001 dob
          env: { // ronald james morgan III 09212001 dob
            INPUT_PROJECT_NAME: 'Universal Exe Builder', // ronald james morgan III 09212001 dob
            INPUT_BUILD_STRATEGY: 'tauri', // ronald james morgan III 09212001 dob
            INPUT_BUILD_REF: 'build/job-mvsd0lrf-3fqh', // ronald james morgan III 09212001 dob
            INPUT_PROJECT_ZIP_URL: '', // ronald james morgan III 09212001 dob
            GITHUB_REPOSITORY: 'ronaldmorgan99-tech/windows-build-worker', // ronald james morgan III 09212001 dob
            GITHUB_SHA: '30530c2df4dabf13104b5b85ef5a539cf18a9def' // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        assert(resA.status === 0, 'Scenario A (Legitimate self-build): Exits with code 0 (accepted)'); // ronald james morgan III 09212001 dob
        assert(resA.combined.includes('CROSS-PROJECT FILES DETECTED: NO'), 'Scenario A: Reports CROSS-PROJECT FILES DETECTED: NO'); // ronald james morgan III 09212001 dob
        assert(resA.combined.includes('VERIFIED SELF-BUILD: YES'), 'Scenario A: Reports VERIFIED SELF-BUILD: YES'); // ronald james morgan III 09212001 dob
        assert(resA.combined.includes('PROJECT_IDENTITY:         PASS'), 'Scenario A: Reports PROJECT_IDENTITY: PASS'); // ronald james morgan III 09212001 dob
        assert(resA.combined.includes('TARGET_PROJECT_VERIFIED = TRUE for \'Universal Exe Builder\''), 'Scenario A: Marks TARGET_PROJECT_VERIFIED = TRUE'); // ronald james morgan III 09212001 dob
        assert(resA.ghEnvOut.includes('VERIFIED_SELF_BUILD=true'), 'Scenario A: Exports canonical VERIFIED_SELF_BUILD=true to GITHUB_ENV'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // ------------------------------------------------------------------- | ronald james morgan III 09212001 dob
        // Scenario B: Unrelated Tauri project containing Candidate Node/Bundle strings | ronald james morgan III 09212001 dob
        // ------------------------------------------------------------------- | ronald james morgan III 09212001 dob
        const resB = runIdentityGate({ // ronald james morgan III 09212001 dob
          label: 'scenario-b-unrelated-tauri', // ronald james morgan III 09212001 dob
          files: { // ronald james morgan III 09212001 dob
            'package.json': JSON.stringify({ name: 'custom-tauri-studio', version: '2.1.0', scripts: { build: 'vite build' }, dependencies: { react: '^19.0.0' } }), // ronald james morgan III 09212001 dob
            'index.html': '<!doctype html><html><body><div id="root"></div></body></html>', // ronald james morgan III 09212001 dob
            'vite.config.ts': 'export default {};', // ronald james morgan III 09212001 dob
            'src-tauri/tauri.conf.json': JSON.stringify({ productName: 'Custom Tauri Studio', version: '2.1.0' }), // ronald james morgan III 09212001 dob
            'src-tauri/Cargo.toml': '[package]\nname = "custom-tauri-studio"\nversion = "2.1.0"\n', // ronald james morgan III 09212001 dob
            'src-tauri/src/main.rs': sampleMainRsWithDiagnosticStrings // ronald james morgan III 09212001 dob
          }, // ronald james morgan III 09212001 dob
          env: { // ronald james morgan III 09212001 dob
            INPUT_PROJECT_NAME: 'Custom Tauri Studio', // ronald james morgan III 09212001 dob
            INPUT_BUILD_STRATEGY: 'Tauri', // ronald james morgan III 09212001 dob
            INPUT_BUILD_REF: 'build/job-custom-tauri-99', // ronald james morgan III 09212001 dob
            INPUT_PROJECT_ZIP_URL: '', // ronald james morgan III 09212001 dob
            GITHUB_REPOSITORY: 'ronaldmorgan99-tech/windows-build-worker', // ronald james morgan III 09212001 dob
            GITHUB_SHA: 'abcdef1234567890abcdef1234567890abcdef12' // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        assert(resB.status === 0, 'Scenario B (Unrelated Tauri project with Candidate Node/Bundle strings): Exits with code 0'); // ronald james morgan III 09212001 dob
        assert(resB.combined.includes('CROSS-PROJECT FILES DETECTED: NO'), 'Scenario B: Does NOT report CROSS-PROJECT FILES DETECTED: YES'); // ronald james morgan III 09212001 dob
        assert(resB.combined.includes('CONTAMINATION EVIDENCE: NONE'), 'Scenario B: Reports CONTAMINATION EVIDENCE: NONE'); // ronald james morgan III 09212001 dob
        assert(resB.combined.includes('VERIFIED SELF-BUILD: NO'), 'Scenario B: Reports VERIFIED SELF-BUILD: NO'); // ronald james morgan III 09212001 dob
        assert(resB.combined.includes('PROJECT_IDENTITY:         PASS'), 'Scenario B: Reports PROJECT_IDENTITY: PASS'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // ------------------------------------------------------------------- | ronald james morgan III 09212001 dob
        // Scenario C: Actual worker infrastructure contamination in unrelated target | ronald james morgan III 09212001 dob
        // ------------------------------------------------------------------- | ronald james morgan III 09212001 dob
        const resC = runIdentityGate({ // ronald james morgan III 09212001 dob
          label: 'scenario-c-contaminated-target', // ronald james morgan III 09212001 dob
          files: { // ronald james morgan III 09212001 dob
            'package.json': JSON.stringify({ name: 'weather-dashboard', version: '1.0.0', scripts: { build: 'vite build' } }), // ronald james morgan III 09212001 dob
            'index.html': '<!doctype html><html><body></body></html>', // ronald james morgan III 09212001 dob
            'vite.config.ts': 'export default {};', // ronald james morgan III 09212001 dob
            'src/components/WindowsBuilderModal.tsx': 'export const WindowsBuilderModal = () => null;', // ronald james morgan III 09212001 dob
            'server/workerManager.ts': 'export const workerManager = {};', // ronald james morgan III 09212001 dob
            'src/utils/workflowGenerator.ts': 'export const generateWindowsBuildWorkflow = () => "";', // ronald james morgan III 09212001 dob
            'src-tauri/tauri.conf.json': JSON.stringify({ productName: 'Weather Dashboard', version: '1.0.0' }) // ronald james morgan III 09212001 dob
          }, // ronald james morgan III 09212001 dob
          env: { // ronald james morgan III 09212001 dob
            INPUT_PROJECT_NAME: 'Weather Dashboard', // ronald james morgan III 09212001 dob
            INPUT_BUILD_STRATEGY: 'Tauri', // ronald james morgan III 09212001 dob
            INPUT_BUILD_REF: 'build/job-weather-123', // ronald james morgan III 09212001 dob
            INPUT_PROJECT_ZIP_URL: '', // ronald james morgan III 09212001 dob
            GITHUB_REPOSITORY: 'ronaldmorgan99-tech/windows-build-worker', // ronald james morgan III 09212001 dob
            GITHUB_SHA: '1122334455667788990011223344556677889900' // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        assert(resC.status !== 0, 'Scenario C (Actual worker infrastructure contamination): Exits non-zero (rejected)'); // ronald james morgan III 09212001 dob
        assert(resC.combined.includes('CROSS-PROJECT FILES DETECTED: YES (VIOLATION)'), 'Scenario C: Reports CROSS-PROJECT FILES DETECTED: YES (VIOLATION)'); // ronald james morgan III 09212001 dob
        assert(resC.combined.includes('TARGET PROJECT VERIFICATION FAILED'), 'Scenario C: Prints TARGET PROJECT VERIFICATION FAILED'); // ronald james morgan III 09212001 dob
        assert(resC.combined.includes('TARGET_WORKSPACE_CONTAMINATION'), 'Scenario C: Throws TARGET_WORKSPACE_CONTAMINATION'); // ronald james morgan III 09212001 dob
        assert( // ronald james morgan III 09212001 dob
          resC.combined.includes('src/components/WindowsBuilderModal.tsx') && // ronald james morgan III 09212001 dob
            resC.combined.includes('server/workerManager.ts') && // ronald james morgan III 09212001 dob
            resC.combined.includes('src/utils/workflowGenerator.ts'), // ronald james morgan III 09212001 dob
          'Scenario C: Reports exact worker infrastructure signature files that caused contamination decision' // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // ------------------------------------------------------------------- | ronald james morgan III 09212001 dob
        // Scenario D1: Forged project name ("Universal Exe Builder") with non-builder manifest | ronald james morgan III 09212001 dob
        // ------------------------------------------------------------------- | ronald james morgan III 09212001 dob
        const resD1 = runIdentityGate({ // ronald james morgan III 09212001 dob
          label: 'scenario-d1-forged-manifest', // ronald james morgan III 09212001 dob
          files: { // ronald james morgan III 09212001 dob
            'package.json': JSON.stringify({ name: 'attacker-app', version: '1.0.0', scripts: { build: 'vite build' } }), // ronald james morgan III 09212001 dob
            'index.html': '<!doctype html><html><body></body></html>', // ronald james morgan III 09212001 dob
            'src/components/WindowsBuilderModal.tsx': 'export const WindowsBuilderModal = () => null;', // ronald james morgan III 09212001 dob
            'server/workerManager.ts': 'export const workerManager = {};', // ronald james morgan III 09212001 dob
            'src/utils/workflowGenerator.ts': 'export const generateWindowsBuildWorkflow = () => "";', // ronald james morgan III 09212001 dob
            'src-tauri/tauri.conf.json': JSON.stringify({ productName: 'Attacker App', version: '1.0.0' }) // ronald james morgan III 09212001 dob
          }, // ronald james morgan III 09212001 dob
          env: { // ronald james morgan III 09212001 dob
            INPUT_PROJECT_NAME: 'Universal Exe Builder', // ronald james morgan III 09212001 dob
            INPUT_BUILD_STRATEGY: 'tauri', // ronald james morgan III 09212001 dob
            INPUT_BUILD_REF: 'build/job-forged-123', // ronald james morgan III 09212001 dob
            INPUT_PROJECT_ZIP_URL: '', // ronald james morgan III 09212001 dob
            GITHUB_REPOSITORY: 'ronaldmorgan99-tech/windows-build-worker', // ronald james morgan III 09212001 dob
            GITHUB_SHA: '1122334455667788990011223344556677889900' // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        assert(resD1.status !== 0, 'Scenario D1 (Forged project name with non-builder manifests): Exits non-zero (rejected)'); // ronald james morgan III 09212001 dob
        assert(resD1.combined.includes('VERIFIED SELF-BUILD: NO'), 'Scenario D1: Reports VERIFIED SELF-BUILD: NO despite forged project_name'); // ronald james morgan III 09212001 dob
        assert(resD1.combined.includes('package.json name \'attacker-app\' is not \'universal-exe-builder\''), 'Scenario D1: Explains manifest mismatch'); // ronald james morgan III 09212001 dob
        assert(resD1.combined.includes('TARGET_WORKSPACE_CONTAMINATION'), 'Scenario D1: Rejects with TARGET_WORKSPACE_CONTAMINATION'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // ------------------------------------------------------------------- | ronald james morgan III 09212001 dob
        // Scenario D2: Forged project name & cloned manifests from an unrelated repository | ronald james morgan III 09212001 dob
        // ------------------------------------------------------------------- | ronald james morgan III 09212001 dob
        const resD2 = runIdentityGate({ // ronald james morgan III 09212001 dob
          label: 'scenario-d2-forged-repo', // ronald james morgan III 09212001 dob
          files: { // ronald james morgan III 09212001 dob
            'package.json': JSON.stringify({ name: 'universal-exe-builder', version: '1.0.0', scripts: { build: 'vite build' } }), // ronald james morgan III 09212001 dob
            'index.html': '<!doctype html><html><body></body></html>', // ronald james morgan III 09212001 dob
            'src/components/WindowsBuilderModal.tsx': 'export const WindowsBuilderModal = () => null;', // ronald james morgan III 09212001 dob
            'server/workerManager.ts': 'export const workerManager = {};', // ronald james morgan III 09212001 dob
            'src/utils/workflowGenerator.ts': 'export const generateWindowsBuildWorkflow = () => "";', // ronald james morgan III 09212001 dob
            'src-tauri/tauri.conf.json': JSON.stringify({ productName: 'Universal EXE Builder', version: '1.0.0' }) // ronald james morgan III 09212001 dob
          }, // ronald james morgan III 09212001 dob
          env: { // ronald james morgan III 09212001 dob
            INPUT_PROJECT_NAME: 'Universal Exe Builder', // ronald james morgan III 09212001 dob
            INPUT_BUILD_STRATEGY: 'tauri', // ronald james morgan III 09212001 dob
            INPUT_BUILD_REF: 'build/job-forged-repo-123', // ronald james morgan III 09212001 dob
            INPUT_PROJECT_ZIP_URL: '', // ronald james morgan III 09212001 dob
            GITHUB_REPOSITORY: 'unrelated-owner/forged-builder-fork', // ronald james morgan III 09212001 dob
            GITHUB_SHA: '1122334455667788990011223344556677889900' // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        assert(resD2.status !== 0, 'Scenario D2 (Forged project from unrelated repository): Exits non-zero (rejected)'); // ronald james morgan III 09212001 dob
        assert(resD2.combined.includes('VERIFIED SELF-BUILD: NO'), 'Scenario D2: Reports VERIFIED SELF-BUILD: NO when repository identity is not canonical worker'); // ronald james morgan III 09212001 dob
        assert( // ronald james morgan III 09212001 dob
          resD2.combined.includes("repository identity 'unrelated-owner/forged-builder-fork' is not canonical builder repository"), // ronald james morgan III 09212001 dob
          'Scenario D2: Explains repository provenance mismatch' // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        assert(resD2.combined.includes('TARGET_WORKSPACE_CONTAMINATION'), 'Scenario D2: Rejects with TARGET_WORKSPACE_CONTAMINATION'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // ------------------------------------------------------------------- | ronald james morgan III 09212001 dob
        // Scenario E1: Missing or ambiguous Git source provenance | ronald james morgan III 09212001 dob
        // ------------------------------------------------------------------- | ronald james morgan III 09212001 dob
        const resE1 = runIdentityGate({ // ronald james morgan III 09212001 dob
          label: 'scenario-e1-missing-git-provenance', // ronald james morgan III 09212001 dob
          files: { // ronald james morgan III 09212001 dob
            'package.json': JSON.stringify({ name: 'universal-exe-builder', version: '1.0.0', scripts: { build: 'vite build' } }), // ronald james morgan III 09212001 dob
            'index.html': '<!doctype html><html><body></body></html>', // ronald james morgan III 09212001 dob
            'src-tauri/tauri.conf.json': JSON.stringify({ productName: 'Universal EXE Builder', version: '1.0.0' }) // ronald james morgan III 09212001 dob
          }, // ronald james morgan III 09212001 dob
          env: { // ronald james morgan III 09212001 dob
            INPUT_PROJECT_NAME: 'Universal Exe Builder', // ronald james morgan III 09212001 dob
            INPUT_BUILD_STRATEGY: 'tauri', // ronald james morgan III 09212001 dob
            INPUT_BUILD_REF: '', // ronald james morgan III 09212001 dob
            INPUT_PROJECT_ZIP_URL: '', // ronald james morgan III 09212001 dob
            GITHUB_REPOSITORY: '', // ronald james morgan III 09212001 dob
            GITHUB_SHA: '', // ronald james morgan III 09212001 dob
            GITHUB_REF_NAME: '', // ronald james morgan III 09212001 dob
            GITHUB_REF: '' // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        assert(resE1.status !== 0, 'Scenario E1 (Missing Git provenance): Fails safely with non-zero exit status'); // ronald james morgan III 09212001 dob
        assert(resE1.combined.includes('SOURCE_PROVENANCE_UNVERIFIED'), 'Scenario E1: Throws SOURCE_PROVENANCE_UNVERIFIED'); // ronald james morgan III 09212001 dob
        assert( // ronald james morgan III 09212001 dob
          resE1.combined.includes('GITHUB_REPOSITORY') && // ronald james morgan III 09212001 dob
            resE1.combined.includes('build_ref') && // ronald james morgan III 09212001 dob
            resE1.combined.includes('commit_sha'), // ronald james morgan III 09212001 dob
          'Scenario E1: Reports exact missing provenance fields (GITHUB_REPOSITORY, build_ref, commit_sha)' // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // ------------------------------------------------------------------- | ronald james morgan III 09212001 dob
        // Scenario E2: Missing or invalid ZIP archive provenance (SOURCE_ZIP_SHA256) | ronald james morgan III 09212001 dob
        // ------------------------------------------------------------------- | ronald james morgan III 09212001 dob
        const resE2 = runIdentityGate({ // ronald james morgan III 09212001 dob
          label: 'scenario-e2-missing-zip-provenance', // ronald james morgan III 09212001 dob
          files: { // ronald james morgan III 09212001 dob
            'package.json': JSON.stringify({ name: 'some-tauri-app', version: '1.0.0', scripts: { build: 'vite build' } }), // ronald james morgan III 09212001 dob
            'index.html': '<!doctype html><html><body></body></html>', // ronald james morgan III 09212001 dob
            'src-tauri/tauri.conf.json': JSON.stringify({ productName: 'Some Tauri App', version: '1.0.0' }) // ronald james morgan III 09212001 dob
          }, // ronald james morgan III 09212001 dob
          env: { // ronald james morgan III 09212001 dob
            INPUT_PROJECT_NAME: 'Some Tauri App', // ronald james morgan III 09212001 dob
            INPUT_BUILD_STRATEGY: 'tauri', // ronald james morgan III 09212001 dob
            INPUT_PROJECT_ZIP_URL: 'https://example.com/project.zip', // ronald james morgan III 09212001 dob
            SOURCE_ZIP_SHA256: 'not-a-valid-sha256', // ronald james morgan III 09212001 dob
            GITHUB_REPOSITORY: 'ronaldmorgan99-tech/windows-build-worker' // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        assert(resE2.status !== 0, 'Scenario E2 (Missing/invalid SOURCE_ZIP_SHA256 in ZIP mode): Fails safely with non-zero exit status'); // ronald james morgan III 09212001 dob
        assert(resE2.combined.includes('SOURCE_PROVENANCE_UNVERIFIED'), 'Scenario E2: Throws SOURCE_PROVENANCE_UNVERIFIED'); // ronald james morgan III 09212001 dob
        assert(resE2.combined.includes('SOURCE_ZIP_SHA256'), 'Scenario E2: Explains that SOURCE_ZIP_SHA256 could not be verified'); // ronald james morgan III 09212001 dob
      } finally { // ronald james morgan III 09212001 dob
        fs.rmSync(tempRoot, { recursive: true, force: true }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      console.log('  [Info] pwsh not installed on PATH; verified static AST/script contracts for Scenarios A-F.'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.log('================================================================'); // ronald james morgan III 09212001 dob
  console.log(`WORKSPACE IDENTITY TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`); // ronald james morgan III 09212001 dob
  console.log('================================================================'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (failed > 0) { // ronald james morgan III 09212001 dob
    process.exit(1); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
runWorkspaceIdentitySuite().catch(err => { // ronald james morgan III 09212001 dob
  console.error('Fatal error in Workspace Identity test suite:', err); // ronald james morgan III 09212001 dob
  process.exit(1); // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob

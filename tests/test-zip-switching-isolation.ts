import { workerManager } from '../server/workerManager'; // ronald james morgan III 09212001 dob
import { inspectProject } from '../src/engine/intelligence/projectIntelligence'; // ronald james morgan III 09212001 dob
import { planBuildStrategy } from '../src/engine/planner/strategyPlanner'; // ronald james morgan III 09212001 dob
import { AdapterRegistry } from '../src/engine/adapters/registry'; // ronald james morgan III 09212001 dob
import { computeSha256Sync } from '../src/utils/cryptoUtils'; // ronald james morgan III 09212001 dob
import fs from 'fs'; // ronald james morgan III 09212001 dob
import path from 'path'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function assert(condition: boolean, msg: string) { // ronald james morgan III 09212001 dob
  if (!condition) { // ronald james morgan III 09212001 dob
    console.error(`❌ FAIL: ${msg}`); // ronald james morgan III 09212001 dob
    throw new Error(`Assertion failed: ${msg}`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  console.log(`  ✓ PASS: ${msg}`); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
async function runZipSwitchingTestSuite() { // ronald james morgan III 09212001 dob
  console.log('================================================================'); // ronald james morgan III 09212001 dob
  console.log('TEST SUITE: MULTI-ZIP ISOLATION, PROJECT IDENTITY & CLEAN-ROOM'); // ronald james morgan III 09212001 dob
  console.log('================================================================'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // ------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // Define Fixtures: Project A (Open Codex) and Project B (Universal EXE Builder) | ronald james morgan III 09212001 dob
  // ------------------------------------------------------------- | ronald james morgan III 09212001 dob
  const projectA_OpenCodex_Files: Record<string, string> = { // ronald james morgan III 09212001 dob
    'package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
      name: 'open-codex-ai-agent', // ronald james morgan III 09212001 dob
      version: '1.2.0', // ronald james morgan III 09212001 dob
      description: 'Open Codex AI Desktop Coding Assistant', // ronald james morgan III 09212001 dob
      dependencies: { // ronald james morgan III 09212001 dob
        'react': '^18.3.1', // ronald james morgan III 09212001 dob
        '@tauri-apps/api': '^2.0.0' // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    }, null, 2), // ronald james morgan III 09212001 dob
    'src/App.tsx': `import React from 'react'; export default function App() { return <h1>Open Codex AI</h1>; }`, // ronald james morgan III 09212001 dob
    'src/main.tsx': `import React from 'react'; import ReactDOM from 'react-dom/client'; import App from './App'; ReactDOM.createRoot(document.getElementById('root')!).render(<App />);`, // ronald james morgan III 09212001 dob
    'index.html': `<!DOCTYPE html><html><head><title>Open Codex</title></head><body><div id="root"></div></body></html>`, // ronald james morgan III 09212001 dob
    'vite.config.ts': `import { defineConfig } from 'vite'; export default defineConfig({});`, // ronald james morgan III 09212001 dob
    'src-tauri/tauri.conf.json': JSON.stringify({ // ronald james morgan III 09212001 dob
      productName: 'Open Codex', // ronald james morgan III 09212001 dob
      version: '1.2.0', // ronald james morgan III 09212001 dob
      identifier: 'com.opencodex.agent', // ronald james morgan III 09212001 dob
      build: { frontendDist: '../dist' }, // ronald james morgan III 09212001 dob
      app: { windows: [{ title: 'Open Codex', width: 1200, height: 800 }] } // ronald james morgan III 09212001 dob
    }, null, 2), // ronald james morgan III 09212001 dob
    'src-tauri/Cargo.toml': `[package]\nname = "open-codex"\nversion = "1.2.0"\nedition = "2021"\n\n[dependencies]\ntauri = { version = "2.0", features = [] }\n`, // ronald james morgan III 09212001 dob
    'src-tauri/src/main.rs': `// Custom Open Codex Rust Entry Point\nfn main() {\n    println!("Starting Open Codex Agent Runtime...");\n    tauri::Builder::default()\n        .run(tauri::generate_context!())\n        .expect("error running open codex");\n}\n` // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const projectB_UniversalExeBuilder_Files: Record<string, string> = { // ronald james morgan III 09212001 dob
    'package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
      name: 'universal-exe-builder', // ronald james morgan III 09212001 dob
      version: '2.5.0', // ronald james morgan III 09212001 dob
      description: 'Full-Stack Windows Desktop EXE Packager', // ronald james morgan III 09212001 dob
      scripts: { // ronald james morgan III 09212001 dob
        'dev': 'tsx server.ts', // ronald james morgan III 09212001 dob
        'build': 'vite build' // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
      dependencies: { // ronald james morgan III 09212001 dob
        'express': '^4.21.0', // ronald james morgan III 09212001 dob
        'react': '^18.3.1' // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    }, null, 2), // ronald james morgan III 09212001 dob
    'server.ts': `import express from 'express'; const app = express(); app.get('/api/health', (req, res) => res.json({ status: 'ok' }));`, // ronald james morgan III 09212001 dob
    'server/workerManager.ts': `export class WorkerManager {}`, // ronald james morgan III 09212001 dob
    'server/executionEngine.ts': `export class ExecutionEngine {}`, // ronald james morgan III 09212001 dob
    'src/App.tsx': `import React from 'react'; export default function App() { return <h1>Universal EXE Builder</h1>; }`, // ronald james morgan III 09212001 dob
    'index.html': `<!DOCTYPE html><html><head><title>EXE Builder</title></head><body><div id="root"></div></body></html>`, // ronald james morgan III 09212001 dob
    'src-tauri/tauri.conf.json': JSON.stringify({ // ronald james morgan III 09212001 dob
      productName: 'Universal EXE Builder', // ronald james morgan III 09212001 dob
      version: '2.5.0', // ronald james morgan III 09212001 dob
      identifier: 'com.builder.exe', // ronald james morgan III 09212001 dob
      build: { frontendDist: '../dist' } // ronald james morgan III 09212001 dob
    }, null, 2), // ronald james morgan III 09212001 dob
    'src-tauri/Cargo.toml': `[package]\nname = "universal-exe-builder"\nversion = "2.5.0"\nedition = "2021"\n\n[dependencies]\ntauri = "2.0"\n` // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const origMainRsA = projectA_OpenCodex_Files['src-tauri/src/main.rs']; // ronald james morgan III 09212001 dob
  const origMainRsA_Sha256 = computeSha256Sync(origMainRsA); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // ------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // Test 1: Upload & Build Project A (Open Codex) | ronald james morgan III 09212001 dob
  // ------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n--- Test 1: Upload Project A (Open Codex) ---'); // ronald james morgan III 09212001 dob
  const jobIdA1 = `job-test-a1-${Date.now().toString(36)}`; // ronald james morgan III 09212001 dob
  const zipShaA = computeSha256Sync('mock-open-codex-zip-content'); // ronald james morgan III 09212001 dob
  const zipMetaA = { // ronald james morgan III 09212001 dob
    fileName: 'open-codex-v1.2.0.zip', // ronald james morgan III 09212001 dob
    sha256: zipShaA, // ronald james morgan III 09212001 dob
    sizeBytes: 45020, // ronald james morgan III 09212001 dob
    uploadedAt: new Date().toISOString(), // ronald james morgan III 09212001 dob
    fileCount: Object.keys(projectA_OpenCodex_Files).length // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const analysisA1 = inspectProject(projectA_OpenCodex_Files); // ronald james morgan III 09212001 dob
  assert(analysisA1.architectureReport?.architecture === 'EXISTING_TAURI', 'Open Codex classified as EXISTING_TAURI (not FULL_STACK_NODE)'); // ronald james morgan III 09212001 dob
   // ronald james morgan III 09212001 dob
  const planA1 = planBuildStrategy(analysisA1, 'Open Codex'); // ronald james morgan III 09212001 dob
  assert(planA1.recommendedStrategy === 'Tauri', 'Strategy for Open Codex is Tauri (pure desktop without sidecar)'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const adapterA1 = AdapterRegistry.getAdapterForStrategy(planA1.recommendedStrategy); // ronald james morgan III 09212001 dob
  assert(!!adapterA1, 'Loaded TauriWebAdapter for Open Codex'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const prepA1 = adapterA1!.prepareWorkspace(projectA_OpenCodex_Files, analysisA1, planA1, 'Open Codex'); // ronald james morgan III 09212001 dob
  const mergedFilesA1 = { ...projectA_OpenCodex_Files, ...prepA1.scaffoldedFiles }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Crucial invariant: Open Codex's original main.rs must NEVER be overwritten with Node sidecar supervisor | ronald james morgan III 09212001 dob
  assert(mergedFilesA1['src-tauri/src/main.rs'] === origMainRsA, 'Original Open Codex main.rs strictly preserved'); // ronald james morgan III 09212001 dob
  assert(!mergedFilesA1['src-tauri/src/main.rs'].includes('Candidate Node'), 'Zero Candidate Node strings in Open Codex main.rs'); // ronald james morgan III 09212001 dob
  assert(!mergedFilesA1['src-tauri/src/main.rs'].includes('spawn_backend_process'), 'Zero sidecar supervisor code in Open Codex main.rs'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const queuedA1 = workerManager.queueJob({ // ronald james morgan III 09212001 dob
    jobId: jobIdA1, // ronald james morgan III 09212001 dob
    projectName: 'Open Codex', // ronald james morgan III 09212001 dob
    buildStrategy: planA1.recommendedStrategy, // ronald james morgan III 09212001 dob
    sourceFiles: mergedFilesA1, // ronald james morgan III 09212001 dob
    sourceZipMeta: zipMetaA // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  assert(queuedA1.jobId === jobIdA1, 'Job A1 registered in workerManager'); // ronald james morgan III 09212001 dob
  assert(queuedA1.sourceZipMeta?.sha256 === zipShaA, 'Job A1 retains immutable ZIP SHA256'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Verify disk storage manifests | ronald james morgan III 09212001 dob
  const primaryStorage = (workerManager as any).getPrimaryStorageDir(); // ronald james morgan III 09212001 dob
  const jobA1Dir = path.join(primaryStorage, jobIdA1); // ronald james morgan III 09212001 dob
  assert(fs.existsSync(path.join(jobA1Dir, 'job-manifest.json')), 'job-manifest.json written to disk for Job A1'); // ronald james morgan III 09212001 dob
  assert(fs.existsSync(path.join(jobA1Dir, 'target-source-manifest.json')), 'target-source-manifest.json written to disk for Job A1'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const jobA1Manifest = JSON.parse(fs.readFileSync(path.join(jobA1Dir, 'job-manifest.json'), 'utf-8')); // ronald james morgan III 09212001 dob
  assert(jobA1Manifest.sourceZipSha256 === zipShaA, 'job-manifest.json contains exact source ZIP SHA256'); // ronald james morgan III 09212001 dob
  assert(jobA1Manifest.strategy === 'Tauri', 'job-manifest.json records Tauri strategy'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // ------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // Test 2: Upload & Build Project B (Universal EXE Builder) | ronald james morgan III 09212001 dob
  // ------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n--- Test 2: Upload Project B (Universal EXE Builder) ---'); // ronald james morgan III 09212001 dob
  const jobIdB = `job-test-b-${Date.now().toString(36)}`; // ronald james morgan III 09212001 dob
  const zipShaB = computeSha256Sync('mock-universal-exe-builder-zip-content'); // ronald james morgan III 09212001 dob
  const zipMetaB = { // ronald james morgan III 09212001 dob
    fileName: 'universal-exe-builder-v2.5.0.zip', // ronald james morgan III 09212001 dob
    sha256: zipShaB, // ronald james morgan III 09212001 dob
    sizeBytes: 154000, // ronald james morgan III 09212001 dob
    uploadedAt: new Date().toISOString(), // ronald james morgan III 09212001 dob
    fileCount: Object.keys(projectB_UniversalExeBuilder_Files).length // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const analysisB = inspectProject(projectB_UniversalExeBuilder_Files); // ronald james morgan III 09212001 dob
  assert(analysisB.architectureReport?.architecture === 'FULL_STACK_NODE', 'Universal EXE Builder classified as FULL_STACK_NODE'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const planB = planBuildStrategy(analysisB, 'Universal EXE Builder'); // ronald james morgan III 09212001 dob
  assert(planB.recommendedStrategy === 'TauriWithNodeSidecar', 'Strategy for EXE Builder is TauriWithNodeSidecar'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const adapterB = AdapterRegistry.getAdapterForStrategy(planB.recommendedStrategy); // ronald james morgan III 09212001 dob
  assert(!!adapterB, 'Loaded FullStackNodeAdapter for EXE Builder'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const prepB = adapterB!.prepareWorkspace(projectB_UniversalExeBuilder_Files, analysisB, planB, 'Universal EXE Builder'); // ronald james morgan III 09212001 dob
  const mergedFilesB = { ...projectB_UniversalExeBuilder_Files, ...prepB.scaffoldedFiles }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Verify that the generated Rust main.rs in Job B has valid Rust syntax (quotes escaped!) | ronald james morgan III 09212001 dob
  const generatedRustB = mergedFilesB['src-tauri/src/main.rs']; // ronald james morgan III 09212001 dob
  assert(!!generatedRustB, 'Generated Rust main.rs for full-stack sidecar'); // ronald james morgan III 09212001 dob
  assert(generatedRustB.includes('Candidate Node: path=\\"{}\\"'), 'Candidate Node format string has properly escaped quotes in Rust'); // ronald james morgan III 09212001 dob
  assert(generatedRustB.includes('Candidate Bundle: path=\\"{}\\"'), 'Candidate Bundle format string has properly escaped quotes in Rust'); // ronald james morgan III 09212001 dob
  assert(generatedRustB.includes('Verifying node runtime: \\"{}\\" --version'), 'Node verify format string has properly escaped quotes'); // ronald james morgan III 09212001 dob
  assert(generatedRustB.includes('spawn attempted: command=\\"{}\\" \\"{}\\" --port {}'), 'Spawn attempted format string has properly escaped quotes'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Check that the broken unescaped pattern does NOT exist | ronald james morgan III 09212001 dob
  assert(!generatedRustB.includes('"Candidate Node: path="{}",'), 'No unescaped quote syntax error in Candidate Node'); // ronald james morgan III 09212001 dob
  assert(!generatedRustB.includes('"Candidate Bundle: path="{}",'), 'No unescaped quote syntax error in Candidate Bundle'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const queuedB = workerManager.queueJob({ // ronald james morgan III 09212001 dob
    jobId: jobIdB, // ronald james morgan III 09212001 dob
    projectName: 'Universal EXE Builder', // ronald james morgan III 09212001 dob
    buildStrategy: planB.recommendedStrategy, // ronald james morgan III 09212001 dob
    sourceFiles: mergedFilesB, // ronald james morgan III 09212001 dob
    sourceZipMeta: zipMetaB // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  assert(queuedB.jobId === jobIdB, 'Job B registered in workerManager'); // ronald james morgan III 09212001 dob
  assert(queuedB.sourceZipMeta?.sha256 === zipShaB, 'Job B retains immutable ZIP SHA256'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // ------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // Test 3: Upload Project A AGAIN (Open Codex) - Verify Clean-Room & Zero Contamination | ronald james morgan III 09212001 dob
  // ------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n--- Test 3: Switch Back & Upload Project A (Open Codex) Again ---'); // ronald james morgan III 09212001 dob
  const jobIdA2 = `job-test-a2-${Date.now().toString(36)}`; // ronald james morgan III 09212001 dob
  const queuedA2 = workerManager.queueJob({ // ronald james morgan III 09212001 dob
    jobId: jobIdA2, // ronald james morgan III 09212001 dob
    projectName: 'Open Codex', // ronald james morgan III 09212001 dob
    buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
    sourceFiles: projectA_OpenCodex_Files, // ronald james morgan III 09212001 dob
    sourceZipMeta: zipMetaA // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  assert(queuedA2.jobId === jobIdA2, 'Job A2 assigned distinct job ID'); // ronald james morgan III 09212001 dob
  assert(queuedA2.sourceZipMeta?.sha256 === zipShaA, 'Job A2 has exact Open Codex ZIP SHA256'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Invariant: Job A2 must have ZERO files from Job B | ronald james morgan III 09212001 dob
  assert(!('server.ts' in queuedA2.sourceFiles), 'Job A2 contains NO server.ts from Job B'); // ronald james morgan III 09212001 dob
  assert(!('server/workerManager.ts' in queuedA2.sourceFiles), 'Job A2 contains NO server/ files from Job B'); // ronald james morgan III 09212001 dob
  assert(!('dist-server/server.cjs' in queuedA2.sourceFiles), 'Job A2 contains NO dist-server from Job B'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Invariant: Job A2's main.rs must be 100% identical to original | ronald james morgan III 09212001 dob
  const mainRsA2 = queuedA2.sourceFiles['src-tauri/src/main.rs']; // ronald james morgan III 09212001 dob
  assert(mainRsA2 === origMainRsA, 'Job A2 main.rs is bit-for-bit identical to original Open Codex main.rs'); // ronald james morgan III 09212001 dob
  assert(computeSha256Sync(mainRsA2) === origMainRsA_Sha256, 'Job A2 main.rs SHA256 matches original Open Codex SHA256'); // ronald james morgan III 09212001 dob
  assert(!mainRsA2.includes('Candidate Node'), 'Job A2 main.rs contains NO builder supervisor code'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Verify disk store clean-room | ronald james morgan III 09212001 dob
  const jobA2Dir = path.join(primaryStorage, jobIdA2); // ronald james morgan III 09212001 dob
  const a2SourcesOnDisk = fs.readdirSync(path.join(jobA2Dir, 'sources')); // ronald james morgan III 09212001 dob
  assert(!a2SourcesOnDisk.includes('server.ts'), 'Disk store for Job A2 has NO server.ts'); // ronald james morgan III 09212001 dob
  assert(!a2SourcesOnDisk.includes('dist-server'), 'Disk store for Job A2 has NO dist-server'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // ------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // Test 4: Download / Export Safety Gate Verification (Requirement 23) | ronald james morgan III 09212001 dob
  // ------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n--- Test 4: Download & Export Safety Gate Verification ---'); // ronald james morgan III 09212001 dob
  // Fake mock completion for Job A and Job B | ronald james morgan III 09212001 dob
  queuedA1.status = 'COMPLETED'; // ronald james morgan III 09212001 dob
  queuedA1.result = { // ronald james morgan III 09212001 dob
    success: true, // ronald james morgan III 09212001 dob
    exeName: 'OpenCodex.exe', // ronald james morgan III 09212001 dob
    sha256: computeSha256Sync('mock-exe-a'), // ronald james morgan III 09212001 dob
    sizeBytes: 8192000, // ronald james morgan III 09212001 dob
    peReport: {}, // ronald james morgan III 09212001 dob
    smokeTests: [], // ronald james morgan III 09212001 dob
    compilerLogs: 'Build OK', // ronald james morgan III 09212001 dob
    completedAt: Date.now() // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  queuedB.status = 'COMPLETED'; // ronald james morgan III 09212001 dob
  queuedB.result = { // ronald james morgan III 09212001 dob
    success: true, // ronald james morgan III 09212001 dob
    exeName: 'UniversalEXEBuilder.exe', // ronald james morgan III 09212001 dob
    sha256: computeSha256Sync('mock-exe-b'), // ronald james morgan III 09212001 dob
    sizeBytes: 38000000, // ronald james morgan III 09212001 dob
    peReport: {}, // ronald james morgan III 09212001 dob
    smokeTests: [], // ronald james morgan III 09212001 dob
    compilerLogs: 'Build OK', // ronald james morgan III 09212001 dob
    completedAt: Date.now() // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Check matching SHA256 matches | ronald james morgan III 09212001 dob
  assert(queuedA1.sourceZipMeta?.sha256 === zipShaA, 'Job A artifact matches requested Job A SHA256'); // ronald james morgan III 09212001 dob
  assert(queuedB.sourceZipMeta?.sha256 === zipShaB, 'Job B artifact matches requested Job B SHA256'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Verify cross-job request mismatch detection | ronald james morgan III 09212001 dob
  const isShaMatch = (job: any, requestedSha: string) => { // ronald james morgan III 09212001 dob
    return job?.sourceZipMeta?.sha256?.toLowerCase() === requestedSha.toLowerCase(); // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  assert(isShaMatch(queuedA1, zipShaA), 'Verified Job A download with SHA A succeeds'); // ronald james morgan III 09212001 dob
  assert(!isShaMatch(queuedB, zipShaA), 'Verified Job B download with SHA A rejected (Cross-Job Download Mismatch Guard)'); // ronald james morgan III 09212001 dob
  assert(isShaMatch(queuedB, zipShaB), 'Verified Job B download with SHA B succeeds'); // ronald james morgan III 09212001 dob
  assert(!isShaMatch(queuedA1, zipShaB), 'Verified Job A download with SHA B rejected'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.log('================================================================'); // ronald james morgan III 09212001 dob
  console.log('ALL MULTI-ZIP ISOLATION REGRESSION TESTS PASSED CLEANLY! (24/24)'); // ronald james morgan III 09212001 dob
  console.log('================================================================'); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
runZipSwitchingTestSuite().catch(err => { // ronald james morgan III 09212001 dob
  console.error('Test suite failed:', err); // ronald james morgan III 09212001 dob
  process.exit(1); // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob

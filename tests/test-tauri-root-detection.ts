import fs from 'fs'; // ronald james morgan III 09212001 dob
import path from 'path'; // ronald james morgan III 09212001 dob
import os from 'os'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  detectProjectRoot, // ronald james morgan III 09212001 dob
  promoteIfSrcTauri, // ronald james morgan III 09212001 dob
  formatProjectRootDiagnostics // ronald james morgan III 09212001 dob
} from '../src/utils/projectRootDetector.js'; // ronald james morgan III 09212001 dob
import { generateWindowsBuildWorkflow } from '../src/utils/workflowGenerator.js'; // ronald james morgan III 09212001 dob
import { validateLocalWorkflowFile } from '../server/workflowValidator.js'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
console.log('================================================================'); // ronald james morgan III 09212001 dob
console.log('TEST SUITE: TAURI PROJECT ROOT DETECTION & PARENT CORRECTION'); // ronald james morgan III 09212001 dob
console.log('================================================================\n'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
let passedTests = 0; // ronald james morgan III 09212001 dob
let totalTests = 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function assert(condition: boolean, testName: string, failureDetails?: any) { // ronald james morgan III 09212001 dob
  totalTests++; // ronald james morgan III 09212001 dob
  if (condition) { // ronald james morgan III 09212001 dob
    console.log(`[PASS] ${testName}`); // ronald james morgan III 09212001 dob
    passedTests++; // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    console.error(`[FAIL] ${testName}`); // ronald james morgan III 09212001 dob
    if (failureDetails) { // ronald james morgan III 09212001 dob
      console.error('       Details:', failureDetails); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
const testTmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tauri-root-test-')); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function cleanupTempDir() { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    fs.rmSync(testTmpDir, { recursive: true, force: true }); // ronald james morgan III 09212001 dob
  } catch {} // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
try { // ronald james morgan III 09212001 dob
  // ------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // Case A — Standard Tauri project | ronald james morgan III 09212001 dob
  // ------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // project-root/ | ronald james morgan III 09212001 dob
  // ├── package.json | ronald james morgan III 09212001 dob
  // ├── index.html | ronald james morgan III 09212001 dob
  // ├── vite.config.ts | ronald james morgan III 09212001 dob
  // ├── src/ | ronald james morgan III 09212001 dob
  // └── src-tauri/ | ronald james morgan III 09212001 dob
  //     ├── Cargo.toml | ronald james morgan III 09212001 dob
  //     ├── tauri.conf.json | ronald james morgan III 09212001 dob
  //     └── src/main.rs | ronald james morgan III 09212001 dob
  // Expected root: project-root/ | ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    console.log('[TEST GROUP: Case A — Standard Tauri Project]'); // ronald james morgan III 09212001 dob
    const caseADir = path.join(testTmpDir, 'case-a-standard'); // ronald james morgan III 09212001 dob
    fs.mkdirSync(path.join(caseADir, 'src'), { recursive: true }); // ronald james morgan III 09212001 dob
    fs.mkdirSync(path.join(caseADir, 'src-tauri', 'src'), { recursive: true }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    fs.writeFileSync( // ronald james morgan III 09212001 dob
      path.join(caseADir, 'package.json'), // ronald james morgan III 09212001 dob
      JSON.stringify({ name: 'my-tauri-app', version: '1.0.0' }, null, 2) // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    fs.writeFileSync(path.join(caseADir, 'index.html'), '<!DOCTYPE html><html><body></body></html>'); // ronald james morgan III 09212001 dob
    fs.writeFileSync(path.join(caseADir, 'vite.config.ts'), 'export default {};'); // ronald james morgan III 09212001 dob
    fs.writeFileSync(path.join(caseADir, 'src', 'App.tsx'), 'export const App = () => null;'); // ronald james morgan III 09212001 dob
    fs.writeFileSync( // ronald james morgan III 09212001 dob
      path.join(caseADir, 'src-tauri', 'Cargo.toml'), // ronald james morgan III 09212001 dob
      '[package]\nname = "my_tauri_app"\nversion = "0.1.0"\n' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    fs.writeFileSync( // ronald james morgan III 09212001 dob
      path.join(caseADir, 'src-tauri', 'tauri.conf.json'), // ronald james morgan III 09212001 dob
      JSON.stringify({ productName: 'My Tauri App', version: '1.0.0' }, null, 2) // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    fs.writeFileSync( // ronald james morgan III 09212001 dob
      path.join(caseADir, 'src-tauri', 'src', 'main.rs'), // ronald james morgan III 09212001 dob
      'fn main() { println!("Hello Tauri!"); }' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const res = detectProjectRoot(caseADir, { projectName: 'My Tauri App' }); // ronald james morgan III 09212001 dob
    assert(res.success === true, 'Case A: Detection succeeds'); // ronald james morgan III 09212001 dob
    assert(res.targetProjectDir === caseADir, `Case A: Expected root is project-root/ (got: ${res.targetProjectDir})`); // ronald james morgan III 09212001 dob
    assert(res.packageJsonExists === true, 'Case A: package.json found at root'); // ronald james morgan III 09212001 dob
    assert(res.tauriConfigFound === true, 'Case A: Tauri configuration found beneath root'); // ronald james morgan III 09212001 dob
    assert(res.isTauri === true, 'Case A: Detected as Tauri project'); // ronald james morgan III 09212001 dob
    assert(res.detectedFramework === 'Tauri Desktop App', 'Case A: Framework classified as Tauri Desktop App'); // ronald james morgan III 09212001 dob
    assert(res.diagnostics?.rootValidation === 'PASS', 'Case A: Root validation is PASS'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // ------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // Case B — Detector initially selects src-tauri | ronald james morgan III 09212001 dob
  // ------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // Given the same structure, the detector must promote the selection to project-root/ | ronald james morgan III 09212001 dob
  // after checking its parent. | ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    console.log('\n[TEST GROUP: Case B — Detector initially selects src-tauri]'); // ronald james morgan III 09212001 dob
    const caseBDir = path.join(testTmpDir, 'case-b-promote'); // ronald james morgan III 09212001 dob
    fs.mkdirSync(path.join(caseBDir, 'src'), { recursive: true }); // ronald james morgan III 09212001 dob
    fs.mkdirSync(path.join(caseBDir, 'src-tauri', 'src'), { recursive: true }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    fs.writeFileSync( // ronald james morgan III 09212001 dob
      path.join(caseBDir, 'package.json'), // ronald james morgan III 09212001 dob
      JSON.stringify({ name: 'promoted-tauri-app', version: '1.0.0' }, null, 2) // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    fs.writeFileSync(path.join(caseBDir, 'index.html'), '<!DOCTYPE html><html></html>'); // ronald james morgan III 09212001 dob
    fs.writeFileSync(path.join(caseBDir, 'vite.config.ts'), 'export default {};'); // ronald james morgan III 09212001 dob
    fs.writeFileSync( // ronald james morgan III 09212001 dob
      path.join(caseBDir, 'src-tauri', 'Cargo.toml'), // ronald james morgan III 09212001 dob
      '[package]\nname = "promoted_app"\nversion = "0.1.0"\n' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    fs.writeFileSync( // ronald james morgan III 09212001 dob
      path.join(caseBDir, 'src-tauri', 'tauri.conf.json'), // ronald james morgan III 09212001 dob
      JSON.stringify({ productName: 'Promoted App', version: '1.0.0' }, null, 2) // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    fs.writeFileSync( // ronald james morgan III 09212001 dob
      path.join(caseBDir, 'src-tauri', 'src', 'main.rs'), // ronald james morgan III 09212001 dob
      'fn main() {}' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Call detectProjectRoot with the nested src-tauri directory directly | ronald james morgan III 09212001 dob
    const srcTauriPath = path.join(caseBDir, 'src-tauri'); // ronald james morgan III 09212001 dob
    const res = detectProjectRoot(srcTauriPath, { projectName: 'Promoted App' }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(res.success === true, 'Case B: Detection succeeds when passed src-tauri directly'); // ronald james morgan III 09212001 dob
    assert(res.targetProjectDir === caseBDir, `Case B: Promoted selection from src-tauri to parent project-root/ (got: ${res.targetProjectDir})`); // ronald james morgan III 09212001 dob
    assert(res.packageJsonExists === true, 'Case B: package.json verified in parent root'); // ronald james morgan III 09212001 dob
    assert(res.tauriConfigFound === true, 'Case B: Tauri config found in src-tauri beneath parent'); // ronald james morgan III 09212001 dob
    assert(res.diagnostics?.rootValidation === 'PASS', 'Case B: Root validation is PASS'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Test promoteIfSrcTauri unit helper directly | ronald james morgan III 09212001 dob
    const promo = promoteIfSrcTauri(srcTauriPath); // ronald james morgan III 09212001 dob
    assert(promo.promoted === true, 'Case B: promoteIfSrcTauri returns promoted = true'); // ronald james morgan III 09212001 dob
    assert(promo.resolvedPath === caseBDir, 'Case B: promoteIfSrcTauri resolvedPath points to parent directory'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // ------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // Case C — Genuine nested application | ronald james morgan III 09212001 dob
  // ------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // If a repository contains an independently valid nested application, preserve | ronald james morgan III 09212001 dob
  // the ability to select that application when the requested identity indicates it. | ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    console.log('\n[TEST GROUP: Case C — Genuine nested application in monorepo]'); // ronald james morgan III 09212001 dob
    const caseCDir = path.join(testTmpDir, 'case-c-monorepo'); // ronald james morgan III 09212001 dob
    const appADir = path.join(caseCDir, 'apps', 'web-portal'); // ronald james morgan III 09212001 dob
    const appBDir = path.join(caseCDir, 'apps', 'desktop-agent'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    fs.mkdirSync(path.join(appADir, 'src'), { recursive: true }); // ronald james morgan III 09212001 dob
    fs.mkdirSync(path.join(appBDir, 'src'), { recursive: true }); // ronald james morgan III 09212001 dob
    fs.mkdirSync(path.join(appBDir, 'src-tauri', 'src'), { recursive: true }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Root package.json | ronald james morgan III 09212001 dob
    fs.writeFileSync( // ronald james morgan III 09212001 dob
      path.join(caseCDir, 'package.json'), // ronald james morgan III 09212001 dob
      JSON.stringify({ name: 'monorepo-root', workspaces: ['apps/*'] }, null, 2) // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // App A: Web only | ronald james morgan III 09212001 dob
    fs.writeFileSync( // ronald james morgan III 09212001 dob
      path.join(appADir, 'package.json'), // ronald james morgan III 09212001 dob
      JSON.stringify({ name: 'web-portal', version: '1.0.0' }, null, 2) // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    fs.writeFileSync(path.join(appADir, 'vite.config.ts'), 'export default {};'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // App B: Desktop Tauri App | ronald james morgan III 09212001 dob
    fs.writeFileSync( // ronald james morgan III 09212001 dob
      path.join(appBDir, 'package.json'), // ronald james morgan III 09212001 dob
      JSON.stringify({ name: 'desktop-agent', version: '2.0.0' }, null, 2) // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    fs.writeFileSync(path.join(appBDir, 'index.html'), '<!DOCTYPE html><html></html>'); // ronald james morgan III 09212001 dob
    fs.writeFileSync(path.join(appBDir, 'vite.config.ts'), 'export default {};'); // ronald james morgan III 09212001 dob
    fs.writeFileSync( // ronald james morgan III 09212001 dob
      path.join(appBDir, 'src-tauri', 'Cargo.toml'), // ronald james morgan III 09212001 dob
      '[package]\nname = "desktop_agent"\nversion = "2.0.0"\n' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    fs.writeFileSync( // ronald james morgan III 09212001 dob
      path.join(appBDir, 'src-tauri', 'tauri.conf.json'), // ronald james morgan III 09212001 dob
      JSON.stringify({ productName: 'Desktop Agent', version: '2.0.0' }, null, 2) // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Requesting Desktop Agent must select apps/desktop-agent, NOT the monorepo root! | ronald james morgan III 09212001 dob
    const resB = detectProjectRoot(caseCDir, { projectName: 'Desktop Agent' }); // ronald james morgan III 09212001 dob
    assert(resB.success === true, 'Case C: Successfully locates nested Desktop Agent'); // ronald james morgan III 09212001 dob
    assert(resB.targetProjectDir === appBDir, `Case C: Preserves nested application boundary apps/desktop-agent (got: ${resB.targetProjectDir})`); // ronald james morgan III 09212001 dob
    assert(resB.isTauri === true, 'Case C: Correctly classifies nested application as Tauri'); // ronald james morgan III 09212001 dob
    assert(resB.tauriConfigFound === true, 'Case C: Finds Tauri configuration in nested project'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Explicit path targeting | ronald james morgan III 09212001 dob
    const resExplicit = detectProjectRoot(caseCDir, { // ronald james morgan III 09212001 dob
      projectName: 'Unknown', // ronald james morgan III 09212001 dob
      targetProjectPath: 'apps/desktop-agent' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert(resExplicit.success === true, 'Case C: Explicit targetProjectPath resolves to nested app'); // ronald james morgan III 09212001 dob
    assert(resExplicit.targetProjectDir === appBDir, 'Case C: Selected project matches explicit path'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // ------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // Case D — Invalid project | ronald james morgan III 09212001 dob
  // ------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // If no valid root exists, fail clearly. Do not select src-tauri merely because | ronald james morgan III 09212001 dob
  // it contains Cargo.toml. | ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    console.log('\n[TEST GROUP: Case D — Invalid project without package.json]'); // ronald james morgan III 09212001 dob
    const caseDDir = path.join(testTmpDir, 'case-d-invalid'); // ronald james morgan III 09212001 dob
    const isolatedSrcTauri = path.join(caseDDir, 'src-tauri'); // ronald james morgan III 09212001 dob
    fs.mkdirSync(path.join(isolatedSrcTauri, 'src'), { recursive: true }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ONLY Cargo.toml inside src-tauri, NO package.json anywhere! | ronald james morgan III 09212001 dob
    fs.writeFileSync( // ronald james morgan III 09212001 dob
      path.join(isolatedSrcTauri, 'Cargo.toml'), // ronald james morgan III 09212001 dob
      '[package]\nname = "orphan_cargo"\nversion = "0.1.0"\n' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    fs.writeFileSync( // ronald james morgan III 09212001 dob
      path.join(isolatedSrcTauri, 'src', 'main.rs'), // ronald james morgan III 09212001 dob
      'fn main() {}' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const res = detectProjectRoot(caseDDir, { projectName: 'Orphan App' }); // ronald james morgan III 09212001 dob
    assert(res.success === false, 'Case D: Detection fails clearly when no valid project root exists'); // ronald james morgan III 09212001 dob
    assert(res.error === 'TARGET_PROJECT_NOT_FOUND', `Case D: Error code is TARGET_PROJECT_NOT_FOUND (got: ${res.error})`); // ronald james morgan III 09212001 dob
    assert(res.targetProjectDir === undefined || res.targetProjectDir === '', 'Case D: Did NOT select invalid src-tauri as target root'); // ronald james morgan III 09212001 dob
    assert(res.diagnostics?.rootValidation === 'FAIL', 'Case D: Root validation reports FAIL'); // ronald james morgan III 09212001 dob
    assert( // ronald james morgan III 09212001 dob
      res.rejectedCandidates !== undefined && res.rejectedCandidates.length > 0, // ronald james morgan III 09212001 dob
      'Case D: Lists rejected candidate in diagnostic report' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Also testing passing the orphan src-tauri directly | ronald james morgan III 09212001 dob
    const resDirect = detectProjectRoot(isolatedSrcTauri, { projectName: 'Orphan App' }); // ronald james morgan III 09212001 dob
    assert(resDirect.success === false, 'Case D: Reject orphan src-tauri passed directly'); // ronald james morgan III 09212001 dob
    assert(resDirect.error === 'TARGET_PROJECT_NOT_FOUND', 'Case D: Direct src-tauri returns TARGET_PROJECT_NOT_FOUND'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // ------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // Diagnostics Formatting Test | ronald james morgan III 09212001 dob
  // ------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    console.log('\n[TEST GROUP: Diagnostics Format & Reporting]'); // ronald james morgan III 09212001 dob
    const caseADir = path.join(testTmpDir, 'case-a-standard'); // ronald james morgan III 09212001 dob
    const res = detectProjectRoot(caseADir, { projectName: 'My Tauri App' }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(Boolean(res.diagnostics), 'Diagnostics object is present'); // ronald james morgan III 09212001 dob
    if (res.diagnostics) { // ronald james morgan III 09212001 dob
      const formatted = formatProjectRootDiagnostics(res.diagnostics); // ronald james morgan III 09212001 dob
      assert(formatted.includes('Requested project identity: My Tauri App'), 'Report includes Requested project identity'); // ronald james morgan III 09212001 dob
      assert(formatted.includes('Detected framework:         Tauri Desktop App'), 'Report includes Detected framework'); // ronald james morgan III 09212001 dob
      assert(formatted.includes('Build strategy:             tauri'), 'Report includes Build strategy'); // ronald james morgan III 09212001 dob
      assert(formatted.includes(`Selected project root:      ${caseADir}`), 'Report includes Selected project root'); // ronald james morgan III 09212001 dob
      assert(formatted.includes('package.json found:         true'), 'Report includes package.json found'); // ronald james morgan III 09212001 dob
      assert(formatted.includes('Tauri configuration found:  true'), 'Report includes Tauri configuration found'); // ronald james morgan III 09212001 dob
      assert(formatted.includes('Root validation:            PASS'), 'Report includes Root validation: PASS'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // ------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // Python & Ordinary Vite Projects Compatibility | ronald james morgan III 09212001 dob
  // ------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    console.log('\n[TEST GROUP: PyInstaller and Ordinary Vite Compatibility]'); // ronald james morgan III 09212001 dob
    // 1. PyInstaller Project | ronald james morgan III 09212001 dob
    const pyDir = path.join(testTmpDir, 'py-project'); // ronald james morgan III 09212001 dob
    fs.mkdirSync(pyDir, { recursive: true }); // ronald james morgan III 09212001 dob
    fs.writeFileSync(path.join(pyDir, 'main.py'), 'print("Hello Python")'); // ronald james morgan III 09212001 dob
    fs.writeFileSync(path.join(pyDir, 'requirements.txt'), 'requests==2.31.0'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const pyRes = detectProjectRoot(pyDir, { projectName: 'Py App', buildStrategy: 'pyinstaller' }); // ronald james morgan III 09212001 dob
    assert(pyRes.success === true, 'PyInstaller project detected successfully'); // ronald james morgan III 09212001 dob
    assert(pyRes.targetProjectDir === pyDir, 'PyInstaller project root matches'); // ronald james morgan III 09212001 dob
    assert(pyRes.isPython === true, 'Identified as Python project'); // ronald james morgan III 09212001 dob
    assert(pyRes.detectedFramework === 'Python Application', 'Framework is Python Application'); // ronald james morgan III 09212001 dob
    assert(pyRes.diagnostics?.rootValidation === 'PASS', 'Python root validation PASS'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 2. Ordinary Vite Project (No Tauri) | ronald james morgan III 09212001 dob
    const viteDir = path.join(testTmpDir, 'vite-project'); // ronald james morgan III 09212001 dob
    fs.mkdirSync(path.join(viteDir, 'src'), { recursive: true }); // ronald james morgan III 09212001 dob
    fs.writeFileSync( // ronald james morgan III 09212001 dob
      path.join(viteDir, 'package.json'), // ronald james morgan III 09212001 dob
      JSON.stringify({ name: 'pure-vite-app', scripts: { build: 'vite build' } }, null, 2) // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    fs.writeFileSync(path.join(viteDir, 'vite.config.ts'), 'export default {};'); // ronald james morgan III 09212001 dob
    fs.writeFileSync(path.join(viteDir, 'index.html'), '<!DOCTYPE html><html></html>'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const viteRes = detectProjectRoot(viteDir, { projectName: 'pure-vite-app' }); // ronald james morgan III 09212001 dob
    assert(viteRes.success === true, 'Vite project detected successfully'); // ronald james morgan III 09212001 dob
    assert(viteRes.targetProjectDir === viteDir, 'Vite project root matches'); // ronald james morgan III 09212001 dob
    assert(viteRes.isTauri === false, 'Not classified as Tauri'); // ronald james morgan III 09212001 dob
    assert(viteRes.detectedFramework === 'Vite Web Application', 'Framework is Vite Web Application'); // ronald james morgan III 09212001 dob
    assert(viteRes.diagnostics?.rootValidation === 'PASS', 'Vite root validation PASS'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // ------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // Workflow YAML Verification for Tauri Root Detection & Diagnostics | ronald james morgan III 09212001 dob
  // ------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    console.log('\n[TEST GROUP: Workflow YAML Script Verification]'); // ronald james morgan III 09212001 dob
    const localWf = validateLocalWorkflowFile(); // ronald james morgan III 09212001 dob
    const generated = generateWindowsBuildWorkflow({ projectName: 'My-App' }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    for (const [sourceName, content] of [ // ronald james morgan III 09212001 dob
      ['Local windows-build.yml', localWf.content], // ronald james morgan III 09212001 dob
      ['Generated workflow', generated] // ronald james morgan III 09212001 dob
    ]) { // ronald james morgan III 09212001 dob
      // Direct check for SearchBase itself as src-tauri | ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        content.includes('$baseLeaf = Split-Path -Leaf $SearchBase') || // ronald james morgan III 09212001 dob
          content.includes('Split-Path -Leaf $SearchBase'), // ronald james morgan III 09212001 dob
        `${sourceName} checks if SearchBase itself is src-tauri` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        content.includes('Promoting to parent application root: $parentDir') || // ronald james morgan III 09212001 dob
          content.includes('Promoting target project root from \'src-tauri\' to parent application root'), // ronald james morgan III 09212001 dob
        `${sourceName} promotes src-tauri to parent root` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        content.includes('if ($dirLeaf -eq "src-tauri")') || // ronald james morgan III 09212001 dob
          content.includes('$dirLeaf -eq "src-tauri"'), // ronald james morgan III 09212001 dob
        `${sourceName} prevents src-tauri from qualifying as independent root candidate` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        content.includes('Requested project identity: $reqProjectName'), // ronald james morgan III 09212001 dob
        `${sourceName} logs Requested project identity diagnostic` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        content.includes('Detected framework:         $detectedFw'), // ronald james morgan III 09212001 dob
        `${sourceName} logs Detected framework diagnostic` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        content.includes('Selected project root:      $targetProjectDir'), // ronald james morgan III 09212001 dob
        `${sourceName} logs Selected project root diagnostic` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        content.includes('package.json found:         $packageJsonExists'), // ronald james morgan III 09212001 dob
        `${sourceName} logs package.json found diagnostic` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        content.includes('Tauri configuration found:  $tauriConfigFound'), // ronald james morgan III 09212001 dob
        `${sourceName} logs Tauri configuration found diagnostic` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        content.includes('Root validation:            $rootValidation'), // ronald james morgan III 09212001 dob
        `${sourceName} logs Root validation diagnostic` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        content.includes('Rejected candidate:         $targetProjectDir'), // ronald james morgan III 09212001 dob
        `${sourceName} logs rejected candidate on validation failure` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
} finally { // ronald james morgan III 09212001 dob
  cleanupTempDir(); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
console.log(`\n================================================================`); // ronald james morgan III 09212001 dob
console.log(`TAURI ROOT DETECTION TEST SUMMARY: ${passedTests}/${totalTests} tests passed.`); // ronald james morgan III 09212001 dob
console.log('================================================================\n'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
if (passedTests !== totalTests) { // ronald james morgan III 09212001 dob
  process.exit(1); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob

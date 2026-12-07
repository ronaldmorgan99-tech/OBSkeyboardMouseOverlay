import { execSync } from 'child_process'; // ronald james morgan III 09212001 dob
import path from 'path'; // ronald james morgan III 09212001 dob
import fs from 'fs'; // ronald james morgan III 09212001 dob
import { generateWindowsBuildWorkflow } from '../src/utils/workflowGenerator'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
const TEST_FILES = [ // ronald james morgan III 09212001 dob
  'test-artifact-quota-and-release-fallback.ts', // ronald james morgan III 09212001 dob
  'test-canonical-workflow-protection.ts', // ronald james morgan III 09212001 dob
  'test-completion-pipeline.ts', // ronald james morgan III 09212001 dob
  'test-double-zip-download.ts', // ronald james morgan III 09212001 dob
  'test-native-integrity.ts', // ronald james morgan III 09212001 dob
  'test-native-verifier-fixes.ts', // ronald james morgan III 09212001 dob
  'test-packaged-tauri-github-http.ts', // ronald james morgan III 09212001 dob
  'test-powershell-parser-regression.ts', // ronald james morgan III 09212001 dob
  'test-rollup-native.ts', // ronald james morgan III 09212001 dob
  'test-sign-url.ts', // ronald james morgan III 09212001 dob
  'test-source-zip.ts', // ronald james morgan III 09212001 dob
  'test-tauri-consistency.ts', // ronald james morgan III 09212001 dob
  'test-tauri-fs-save-permissions.ts', // ronald james morgan III 09212001 dob
  'test-tauri-github-native-http.ts', // ronald james morgan III 09212001 dob
  'test-tauri-root-detection.ts', // ronald james morgan III 09212001 dob
  'test-tree-preservation-regression.ts', // ronald james morgan III 09212001 dob
  'test-workflow-dispatch-ref.ts', // ronald james morgan III 09212001 dob
  'test-workflow-yaml.ts', // ronald james morgan III 09212001 dob
  'test-workspace-identity-framework.ts', // ronald james morgan III 09212001 dob
  'test-zip-switching-isolation.ts', // ronald james morgan III 09212001 dob
  'test-open-codex-and-universal-compat.ts' // ronald james morgan III 09212001 dob
]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
interface TestResult { // ronald james morgan III 09212001 dob
  file: string; // ronald james morgan III 09212001 dob
  passed: boolean; // ronald james morgan III 09212001 dob
  durationMs: number; // ronald james morgan III 09212001 dob
  error?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
async function runTestSuite() { // ronald james morgan III 09212001 dob
  // Ensure canonical .github/workflows/windows-build.yml exists on disk prior to test execution | ronald james morgan III 09212001 dob
  const canonicalWorkflowPath = path.join(process.cwd(), '.github', 'workflows', 'windows-build.yml'); // ronald james morgan III 09212001 dob
  if (!fs.existsSync(canonicalWorkflowPath)) { // ronald james morgan III 09212001 dob
    fs.mkdirSync(path.dirname(canonicalWorkflowPath), { recursive: true }); // ronald james morgan III 09212001 dob
    fs.writeFileSync(canonicalWorkflowPath, generateWindowsBuildWorkflow(), 'utf-8'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.log('================================================================'); // ronald james morgan III 09212001 dob
  console.log('       UNIVERSAL EXE BUILDER - UNIFIED TEST SUITE RUNNER       '); // ronald james morgan III 09212001 dob
  console.log('================================================================'); // ronald james morgan III 09212001 dob
  console.log(`Discovered ${TEST_FILES.length} automated test suites in tests/ directory.\n`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const results: TestResult[] = []; // ronald james morgan III 09212001 dob
  let totalPassed = 0; // ronald james morgan III 09212001 dob
  let totalFailed = 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  for (const file of TEST_FILES) { // ronald james morgan III 09212001 dob
    const fullPath = path.join(process.cwd(), 'tests', file); // ronald james morgan III 09212001 dob
    if (!fs.existsSync(fullPath)) { // ronald james morgan III 09212001 dob
      console.warn(`[SKIP] File not found: ${file}`); // ronald james morgan III 09212001 dob
      continue; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const start = Date.now(); // ronald james morgan III 09212001 dob
    process.stdout.write(`• Running ${file.padEnd(40)} ... `); // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      execSync(`npx tsx "${fullPath}"`, { // ronald james morgan III 09212001 dob
        cwd: process.cwd(), // ronald james morgan III 09212001 dob
        stdio: ['ignore', 'pipe', 'pipe'], // ronald james morgan III 09212001 dob
        maxBuffer: 50 * 1024 * 1024, // ronald james morgan III 09212001 dob
        env: { ...process.env, NODE_ENV: 'test', NODE_OPTIONS: '--no-deprecation' } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      const durationMs = Date.now() - start; // ronald james morgan III 09212001 dob
      console.log(`[PASS] (${(durationMs / 1000).toFixed(2)}s)`); // ronald james morgan III 09212001 dob
      results.push({ file, passed: true, durationMs }); // ronald james morgan III 09212001 dob
      totalPassed++; // ronald james morgan III 09212001 dob
    } catch (err: any) { // ronald james morgan III 09212001 dob
      const durationMs = Date.now() - start; // ronald james morgan III 09212001 dob
      console.log(`[FAIL] (${(durationMs / 1000).toFixed(2)}s)`); // ronald james morgan III 09212001 dob
      const stdoutStr = err.stdout?.toString() || ''; // ronald james morgan III 09212001 dob
      const stderrStr = err.stderr?.toString() || ''; // ronald james morgan III 09212001 dob
      const output = `${stdoutStr}\n${stderrStr}\n${err.message || ''}`; // ronald james morgan III 09212001 dob
      results.push({ file, passed: false, durationMs, error: output }); // ronald james morgan III 09212001 dob
      totalFailed++; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.log('\n================================================================'); // ronald james morgan III 09212001 dob
  console.log('                         TEST SUMMARY                           '); // ronald james morgan III 09212001 dob
  console.log('================================================================'); // ronald james morgan III 09212001 dob
  console.log(`Total Suites Run : ${results.length}`); // ronald james morgan III 09212001 dob
  console.log(`Passed Suites    : ${totalPassed}`); // ronald james morgan III 09212001 dob
  console.log(`Failed Suites    : ${totalFailed}`); // ronald james morgan III 09212001 dob
  console.log('================================================================'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (totalFailed > 0) { // ronald james morgan III 09212001 dob
    console.error('\nFAILURES DETAILS:'); // ronald james morgan III 09212001 dob
    for (const r of results) { // ronald james morgan III 09212001 dob
      if (!r.passed) { // ronald james morgan III 09212001 dob
        console.error(`\n--- Failure in ${r.file} ---`); // ronald james morgan III 09212001 dob
        console.error(r.error?.slice(-2000) || 'Unknown error'); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    process.exit(1); // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    console.log('\nAll test suites passed successfully! Ready for GitHub CI/CD.\n'); // ronald james morgan III 09212001 dob
    process.exit(0); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
runTestSuite().catch(err => { // ronald james morgan III 09212001 dob
  console.error('Test runner fatal error:', err); // ronald james morgan III 09212001 dob
  process.exit(1); // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob

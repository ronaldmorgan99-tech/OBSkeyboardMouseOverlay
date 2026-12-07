import YAML from 'yaml'; // ronald james morgan III 09212001 dob
import fs from 'fs'; // ronald james morgan III 09212001 dob
import path from 'path'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  checkRollupNativeDependency, // ronald james morgan III 09212001 dob
  detectPackageManager, // ronald james morgan III 09212001 dob
  getExpectedRollupNativePackage, // ronald james morgan III 09212001 dob
  simulateRollupRecovery // ronald james morgan III 09212001 dob
} from '../src/utils/dependencyIntegrity.js'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  generateWindowsBuildWorkflow, // ronald james morgan III 09212001 dob
  validateWorkflowYaml, // ronald james morgan III 09212001 dob
  validatePowerShellScript // ronald james morgan III 09212001 dob
} from '../src/utils/workflowGenerator.js'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
console.log('================================================================'); // ronald james morgan III 09212001 dob
console.log('TEST SUITE: ROLLUP WINDOWS NATIVE DEPENDENCY & INTEGRITY GATES'); // ronald james morgan III 09212001 dob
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
const generated = generateWindowsBuildWorkflow({ projectName: 'CleanApp' }); // ronald james morgan III 09212001 dob
const validation = validateWorkflowYaml(generated); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 1. Generated PowerShell parses successfully | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    validation.valid === true, // ronald james morgan III 09212001 dob
    'Regression 1: Generated PowerShell parses successfully with zero errors', // ronald james morgan III 09212001 dob
    validation.error // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 2. No invalid "$if (" constructs are generated | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  const hasInvalidIf = /\$if\s*\(/i.test(generated) || /\$\(\s*\$?if\b/i.test(generated); // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    !hasInvalidIf, // ronald james morgan III 09212001 dob
    'Regression 2: No invalid "$if (" or "$($if" constructs are generated' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 3. Native Rollup package present → PASS | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  const workspace = { // ronald james morgan III 09212001 dob
    'package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
      name: 'react-example', // ronald james morgan III 09212001 dob
      version: '0.0.0', // ronald james morgan III 09212001 dob
      dependencies: { react: '^19.0.0' }, // ronald james morgan III 09212001 dob
      devDependencies: { vite: '^6.2.3' } // ronald james morgan III 09212001 dob
    }), // ronald james morgan III 09212001 dob
    'node_modules/vite/package.json': JSON.stringify({ name: 'vite', version: '6.2.3' }), // ronald james morgan III 09212001 dob
    'node_modules/rollup/package.json': JSON.stringify({ name: 'rollup', version: '4.34.8' }), // ronald james morgan III 09212001 dob
    'node_modules/@rollup/rollup-win32-x64-msvc/package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
      name: '@rollup/rollup-win32-x64-msvc', // ronald james morgan III 09212001 dob
      version: '4.34.8' // ronald james morgan III 09212001 dob
    }) // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const res = checkRollupNativeDependency(workspace, { platform: 'win32', arch: 'x64' }); // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    res.status === 'PASS' && res.isValid === true, // ronald james morgan III 09212001 dob
    'Regression 3: Native Rollup package present → PASS' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 4. Native Rollup package missing → bounded recovery | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  const missingWorkspace = { // ronald james morgan III 09212001 dob
    'package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
      name: 'react-example', // ronald james morgan III 09212001 dob
      version: '0.0.0', // ronald james morgan III 09212001 dob
      devDependencies: { vite: '^6.2.3' } // ronald james morgan III 09212001 dob
    }), // ronald james morgan III 09212001 dob
    'package-lock.json': JSON.stringify({ name: 'react-example', lockfileVersion: 3 }), // ronald james morgan III 09212001 dob
    'node_modules/vite/package.json': JSON.stringify({ name: 'vite', version: '6.2.3' }), // ronald james morgan III 09212001 dob
    'node_modules/rollup/package.json': JSON.stringify({ name: 'rollup', version: '4.34.8' }) // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const recovery = simulateRollupRecovery(missingWorkspace, { targetPlatform: 'win32', targetArch: 'x64' }); // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    recovery.attemptCount === 1, // ronald james morgan III 09212001 dob
    'Regression 4: Native Rollup package missing triggers bounded recovery (bounded to 1 attempt)' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 5. Recovery success → PASS | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  const missingWorkspace = { // ronald james morgan III 09212001 dob
    'package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
      name: 'react-example', // ronald james morgan III 09212001 dob
      devDependencies: { vite: '^6.2.3' } // ronald james morgan III 09212001 dob
    }), // ronald james morgan III 09212001 dob
    'package-lock.json': JSON.stringify({ name: 'react-example', lockfileVersion: 3 }) // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const recovery = simulateRollupRecovery(missingWorkspace); // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    recovery.success === true && recovery.report.includes('PASS'), // ronald james morgan III 09212001 dob
    'Regression 5: Recovery success → PASS' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 6. Recovery failure → FAIL | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  // Test failure detection when native package cannot be resolved | ronald james morgan III 09212001 dob
  const unresolvableWorkspace = { // ronald james morgan III 09212001 dob
    'package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
      name: 'react-example', // ronald james morgan III 09212001 dob
      devDependencies: { vite: '^6.2.3' } // ronald james morgan III 09212001 dob
    }), // ronald james morgan III 09212001 dob
    'node_modules/vite/package.json': JSON.stringify({ name: 'vite', version: '6.2.3' }) // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const check = checkRollupNativeDependency(unresolvableWorkspace, { platform: 'win32', arch: 'x64' }); // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    check.status === 'FAIL' && check.isValid === false && check.output.includes('NATIVE DEPENDENCY INTEGRITY FAILED'), // ronald james morgan III 09212001 dob
    'Regression 6: Recovery failure / missing package → FAIL' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 7. Failed dependency check blocks Vite | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    generated.includes("if: success() && env.TARGET_PROJECT_VERIFIED == 'true' && env.ALL_REQUIRED_NATIVE_DEPENDENCIES_VERIFIED == 'true'") && // ronald james morgan III 09212001 dob
    generated.includes('Refusing to run frontend build because ALL_REQUIRED_NATIVE_DEPENDENCIES_VERIFIED is not true'), // ronald james morgan III 09212001 dob
    'Regression 7: Failed dependency check blocks Vite build execution' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 8. Successful dependency check allows Vite | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    generated.includes("echo \"ALL_REQUIRED_NATIVE_DEPENDENCIES_VERIFIED=true\" >> $env:GITHUB_ENV") && // ronald james morgan III 09212001 dob
    generated.includes("echo \"ROLLUP_NATIVE_DEPENDENCY_VERIFIED=true\" >> $env:GITHUB_ENV") && // ronald james morgan III 09212001 dob
    generated.includes('Running frontend web build: npm run build'), // ronald james morgan III 09212001 dob
    'Regression 8: Successful dependency check unlocks Vite build execution' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 9. Recovery refreshes versions after reinstall | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    generated.includes('node_modules reinstall with optional dependencies') && // ronald james morgan III 09212001 dob
    generated.includes('targeted platform-specific native package install'), // ronald james morgan III 09212001 dob
    'Regression 9: Bounded recovery cleans node_modules, reinstalls with optional dependencies, and resolves targeted versions' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 10. package-lock.json is preserved | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  const workspaceWithLock = { // ronald james morgan III 09212001 dob
    'package.json': JSON.stringify({ name: 'react-example', devDependencies: { vite: '^6.2.3' } }), // ronald james morgan III 09212001 dob
    'package-lock.json': JSON.stringify({ name: 'react-example', lockfileVersion: 3, packages: {} }) // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const recovery = simulateRollupRecovery(workspaceWithLock); // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    recovery.preservedLockfile === true && Boolean(recovery.recoveredWorkspace['package-lock.json']), // ronald james morgan III 09212001 dob
    'Regression 10: package-lock.json is strictly preserved during recovery' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 11. Source files are preserved | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  const workspaceWithSource = { // ronald james morgan III 09212001 dob
    'package.json': JSON.stringify({ name: 'react-example', devDependencies: { vite: '^6.2.3' } }), // ronald james morgan III 09212001 dob
    'src/main.tsx': 'import React from "react";', // ronald james morgan III 09212001 dob
    'src/App.tsx': 'export default function App() {}', // ronald james morgan III 09212001 dob
    'public/favicon.ico': 'icon-bytes' // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const recovery = simulateRollupRecovery(workspaceWithSource); // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    recovery.preservedSources === true && // ronald james morgan III 09212001 dob
    Boolean(recovery.recoveredWorkspace['src/main.tsx']) && // ronald james morgan III 09212001 dob
    Boolean(recovery.recoveredWorkspace['src/App.tsx']) && // ronald james morgan III 09212001 dob
    Boolean(recovery.recoveredWorkspace['public/favicon.ico']), // ronald james morgan III 09212001 dob
    'Regression 11: Source files (src/, public/, etc.) are strictly preserved during recovery' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 12. Windows x64 Rollup native package is correctly detected | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  const winPkg = getExpectedRollupNativePackage('win32', 'x64'); // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    winPkg === '@rollup/rollup-win32-x64-msvc', // ronald james morgan III 09212001 dob
    'Regression 12: Windows x64 Rollup native package correctly detected as @rollup/rollup-win32-x64-msvc' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 13. Packaged Tauri build uses the corrected workflow generator | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    generated.includes('Pre-build Tauri Compatibility & Schema Validator') && // ronald james morgan III 09212001 dob
    generated.includes('Execute Native Windows Compilation & Bundling') && // ronald james morgan III 09212001 dob
    generated.includes('npx @tauri-apps/cli build'), // ronald james morgan III 09212001 dob
    'Regression 13: Packaged Tauri build uses the corrected workflow generator' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 14. Generated workflow can be executed by GitHub Actions | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  const localWorkflow = fs.readFileSync('.github/workflows/windows-build.yml', 'utf8'); // ronald james morgan III 09212001 dob
  const localVal = validateWorkflowYaml(localWorkflow); // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    localVal.valid === true, // ronald james morgan III 09212001 dob
    'Regression 14: Generated workflow passes all static parsing and can be executed by GitHub Actions' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 15. Static PowerShell Parser Validator rejects invalid syntax | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  const invalidScript = `$native = $($if ($isNative) { 'ok' } else { 'no' })`; // ronald james morgan III 09212001 dob
  const invalidRes = validatePowerShellScript(invalidScript, 'test-step'); // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    invalidRes.valid === false && invalidRes.error?.includes('PowerShell syntax error'), // ronald james morgan III 09212001 dob
    'Test 15: Static PowerShell validator correctly rejects invalid inline $if syntax' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
console.log('\n================================================================'); // ronald james morgan III 09212001 dob
console.log(`TEST RESULTS: ${passedTests} / ${totalTests} TESTS PASSED`); // ronald james morgan III 09212001 dob
console.log('================================================================'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
if (passedTests !== totalTests) { // ronald james morgan III 09212001 dob
  process.exit(1); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob

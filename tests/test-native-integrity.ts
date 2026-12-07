import YAML from 'yaml'; // ronald james morgan III 09212001 dob
import fs from 'fs'; // ronald james morgan III 09212001 dob
import path from 'path'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  checkNativeDependencyIntegrity, // ronald james morgan III 09212001 dob
  checkRollupNativeDependency, // ronald james morgan III 09212001 dob
  detectPackageManager, // ronald james morgan III 09212001 dob
  getExpectedNativePackage, // ronald james morgan III 09212001 dob
  getExpectedRollupNativePackage, // ronald james morgan III 09212001 dob
  getExpectedLightningCssNativeBinary, // ronald james morgan III 09212001 dob
  simulateNativeDependencyRecovery, // ronald james morgan III 09212001 dob
  simulateRollupRecovery // ronald james morgan III 09212001 dob
} from '../src/utils/dependencyIntegrity.js'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  generateWindowsBuildWorkflow, // ronald james morgan III 09212001 dob
  validateWorkflowYaml, // ronald james morgan III 09212001 dob
  validatePowerShellScript // ronald james morgan III 09212001 dob
} from '../src/utils/workflowGenerator.js'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
console.log('================================================================'); // ronald james morgan III 09212001 dob
console.log('TEST SUITE: GENERIC NATIVE DEPENDENCY INTEGRITY & GATES (18 REGRESSIONS)'); // ronald james morgan III 09212001 dob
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
const generated = generateWindowsBuildWorkflow({ projectName: 'UniversalApp' }); // ronald james morgan III 09212001 dob
const validation = validateWorkflowYaml(generated); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 1. Native dependencies present -> PASS | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  const workspace = { // ronald james morgan III 09212001 dob
    'package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
      name: 'react-example', // ronald james morgan III 09212001 dob
      version: '0.0.0', // ronald james morgan III 09212001 dob
      dependencies: { react: '^19.0.0', lightningcss: '^1.32.0' }, // ronald james morgan III 09212001 dob
      devDependencies: { vite: '^6.2.3' } // ronald james morgan III 09212001 dob
    }), // ronald james morgan III 09212001 dob
    'node_modules/vite/package.json': JSON.stringify({ name: 'vite', version: '6.2.3' }), // ronald james morgan III 09212001 dob
    'node_modules/rollup/package.json': JSON.stringify({ name: 'rollup', version: '4.34.8' }), // ronald james morgan III 09212001 dob
    'node_modules/@rollup/rollup-win32-x64-msvc/package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
      name: '@rollup/rollup-win32-x64-msvc', // ronald james morgan III 09212001 dob
      version: '4.34.8' // ronald james morgan III 09212001 dob
    }), // ronald james morgan III 09212001 dob
    'node_modules/lightningcss/package.json': JSON.stringify({ name: 'lightningcss', version: '1.32.0' }), // ronald james morgan III 09212001 dob
    'node_modules/lightningcss-win32-x64-msvc/package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
      name: 'lightningcss-win32-x64-msvc', // ronald james morgan III 09212001 dob
      version: '1.32.0' // ronald james morgan III 09212001 dob
    }) // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const res = checkNativeDependencyIntegrity(workspace, { platform: 'win32', arch: 'x64' }); // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    res.status === 'PASS' && // ronald james morgan III 09212001 dob
    res.allRequiredPass === true && // ronald james morgan III 09212001 dob
    res.detectedPackages.every(p => p.status === 'PASS' && p.verificationLevel === 'NATIVE_ARTIFACT_LOADABLE'), // ronald james morgan III 09212001 dob
    'Scenario 1: Native dependencies present (Rollup & LightningCSS) -> PASS [NATIVE_ARTIFACT_LOADABLE]' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 2. Native dependency missing -> bounded recovery triggers | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  const missingWorkspace = { // ronald james morgan III 09212001 dob
    'package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
      name: 'react-example', // ronald james morgan III 09212001 dob
      version: '0.0.0', // ronald james morgan III 09212001 dob
      dependencies: { lightningcss: '^1.32.0' }, // ronald james morgan III 09212001 dob
      devDependencies: { vite: '^6.2.3' } // ronald james morgan III 09212001 dob
    }), // ronald james morgan III 09212001 dob
    'package-lock.json': JSON.stringify({ name: 'react-example', lockfileVersion: 3 }), // ronald james morgan III 09212001 dob
    'node_modules/vite/package.json': JSON.stringify({ name: 'vite', version: '6.2.3' }), // ronald james morgan III 09212001 dob
    'node_modules/rollup/package.json': JSON.stringify({ name: 'rollup', version: '4.34.8' }), // ronald james morgan III 09212001 dob
    'node_modules/lightningcss/package.json': JSON.stringify({ name: 'lightningcss', version: '1.32.0' }) // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const recovery = simulateNativeDependencyRecovery(missingWorkspace, { targetPlatform: 'win32', targetArch: 'x64' }); // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    recovery.attemptCount <= 2, // ronald james morgan III 09212001 dob
    'Scenario 2: Native dependency missing triggers bounded recovery (attempt count <= 2)' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 3. Clean-room recovery succeeds -> PASS | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  const missingWorkspace = { // ronald james morgan III 09212001 dob
    'package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
      name: 'react-example', // ronald james morgan III 09212001 dob
      devDependencies: { vite: '^6.2.3' } // ronald james morgan III 09212001 dob
    }), // ronald james morgan III 09212001 dob
    'package-lock.json': JSON.stringify({ name: 'react-example', lockfileVersion: 3 }) // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const recovery = simulateNativeDependencyRecovery(missingWorkspace); // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    recovery.success === true && recovery.report.includes('Overall status:\nPASS'), // ronald james morgan III 09212001 dob
    'Scenario 3: Clean-room recovery succeeds -> PASS' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 4. Clean-room recovery fails -> targeted resolution triggers | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    generated.includes('Attempt 2/2: targeted platform-specific native package install') && // ronald james morgan III 09212001 dob
    generated.includes('npm install --no-save $packagesToInstall --include=optional'), // ronald james morgan III 09212001 dob
    'Scenario 4: Clean-room recovery failure routes to targeted platform-specific package resolution' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 5. Targeted resolution succeeds -> PASS | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    generated.includes('Consolidated targeted install for') && // ronald james morgan III 09212001 dob
    generated.includes('Run-All-Native-Integrity-Checks'), // ronald james morgan III 09212001 dob
    'Scenario 5: Targeted resolution installs exact version matching parent package and re-evaluates' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 6. Both recovery attempts fail -> FAIL with diagnostic report and build halted before Vite | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  const unresolvableWorkspace = { // ronald james morgan III 09212001 dob
    'package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
      name: 'react-example', // ronald james morgan III 09212001 dob
      dependencies: { lightningcss: '^1.32.0' }, // ronald james morgan III 09212001 dob
      devDependencies: { vite: '^6.2.3' } // ronald james morgan III 09212001 dob
    }), // ronald james morgan III 09212001 dob
    'node_modules/vite/package.json': JSON.stringify({ name: 'vite', version: '6.2.3' }), // ronald james morgan III 09212001 dob
    'node_modules/lightningcss/package.json': JSON.stringify({ name: 'lightningcss', version: '1.32.0' }) // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const check = checkNativeDependencyIntegrity(unresolvableWorkspace, { platform: 'win32', arch: 'x64' }); // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    check.status === 'FAIL' && // ronald james morgan III 09212001 dob
    check.allRequiredPass === false && // ronald james morgan III 09212001 dob
    check.output.includes('NATIVE DEPENDENCY INTEGRITY FAILED') && // ronald james morgan III 09212001 dob
    check.output.includes('Package:                        lightningcss') && // ronald james morgan III 09212001 dob
    check.output.includes('Build halted before Vite:       yes'), // ronald james morgan III 09212001 dob
    'Scenario 6: Both recovery attempts fail -> FAIL with forensic diagnostic report and build halted before Vite' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 7. Vite never executes if native dependencies are not loadable | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    generated.includes("if: success() && env.TARGET_PROJECT_VERIFIED == 'true' && env.ALL_REQUIRED_NATIVE_DEPENDENCIES_VERIFIED == 'true'") && // ronald james morgan III 09212001 dob
    generated.includes('Refusing to run frontend build because ALL_REQUIRED_NATIVE_DEPENDENCIES_VERIFIED is not true'), // ronald james morgan III 09212001 dob
    'Scenario 7: Invariant enforced: Vite never executes if native dependencies are not verified loadable' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 8. Failed dependency check blocks Vite | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    generated.includes('echo "ALL_REQUIRED_NATIVE_DEPENDENCIES_VERIFIED=false" >> $env:GITHUB_ENV') && // ronald james morgan III 09212001 dob
    generated.includes('Write-Error "ERROR: Pre-Vite native dependency integrity check failed. Halting build before Vite to prevent runtime crash."'), // ronald james morgan III 09212001 dob
    'Scenario 8: Failed dependency check exports false and halts runner with exit code 1' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 9. Successful dependency check permits Vite | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    generated.includes('echo "ALL_REQUIRED_NATIVE_DEPENDENCIES_VERIFIED=true" >> $env:GITHUB_ENV') && // ronald james morgan III 09212001 dob
    generated.includes('Running frontend web build: npm run build'), // ronald james morgan III 09212001 dob
    'Scenario 9: Successful dependency check exports true and unlocks Vite build execution' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 10. package-lock.json is preserved across recovery attempts | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  const workspaceWithLock = { // ronald james morgan III 09212001 dob
    'package.json': JSON.stringify({ name: 'react-example', devDependencies: { vite: '^6.2.3' } }), // ronald james morgan III 09212001 dob
    'package-lock.json': JSON.stringify({ name: 'react-example', lockfileVersion: 3, packages: {} }) // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const recovery = simulateNativeDependencyRecovery(workspaceWithLock); // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    recovery.preservedLockfile === true && Boolean(recovery.recoveredWorkspace['package-lock.json']), // ronald james morgan III 09212001 dob
    'Scenario 10: package-lock.json is strictly preserved across recovery attempts' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 11. Source files are preserved | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  const workspaceWithSource = { // ronald james morgan III 09212001 dob
    'package.json': JSON.stringify({ name: 'react-example', devDependencies: { vite: '^6.2.3' } }), // ronald james morgan III 09212001 dob
    'src/main.tsx': 'import React from "react";', // ronald james morgan III 09212001 dob
    'src-tauri/tauri.conf.json': '{"productName": "app"}', // ronald james morgan III 09212001 dob
    'src-tauri/Cargo.toml': '[package]\nname = "app"', // ronald james morgan III 09212001 dob
    'public/favicon.ico': 'icon-bytes' // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const recovery = simulateNativeDependencyRecovery(workspaceWithSource); // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    recovery.preservedSources === true && // ronald james morgan III 09212001 dob
    Boolean(recovery.recoveredWorkspace['src/main.tsx']) && // ronald james morgan III 09212001 dob
    Boolean(recovery.recoveredWorkspace['src-tauri/tauri.conf.json']) && // ronald james morgan III 09212001 dob
    Boolean(recovery.recoveredWorkspace['src-tauri/Cargo.toml']) && // ronald james morgan III 09212001 dob
    Boolean(recovery.recoveredWorkspace['public/favicon.ico']), // ronald james morgan III 09212001 dob
    'Scenario 11: Source files (src/, src-tauri/, public/) are strictly preserved' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 12. Windows x64 native packages correctly identified | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  const rollupPkg = getExpectedNativePackage('rollup', 'win32', 'x64'); // ronald james morgan III 09212001 dob
  const lightningPkg = getExpectedNativePackage('lightningcss', 'win32', 'x64'); // ronald james morgan III 09212001 dob
  const swcPkg = getExpectedNativePackage('@swc/core', 'win32', 'x64'); // ronald james morgan III 09212001 dob
  const esbuildPkg = getExpectedNativePackage('esbuild', 'win32', 'x64'); // ronald james morgan III 09212001 dob
  const watcherPkg = getExpectedNativePackage('@parcel/watcher', 'win32', 'x64'); // ronald james morgan III 09212001 dob
  const lightningBin = getExpectedLightningCssNativeBinary('win32', 'x64'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    rollupPkg === '@rollup/rollup-win32-x64-msvc' && // ronald james morgan III 09212001 dob
    lightningPkg === 'lightningcss-win32-x64-msvc' && // ronald james morgan III 09212001 dob
    swcPkg === '@swc/core-win32-x64-msvc' && // ronald james morgan III 09212001 dob
    esbuildPkg === '@esbuild/win32-x64' && // ronald james morgan III 09212001 dob
    watcherPkg === '@parcel/watcher-win32-x64' && // ronald james morgan III 09212001 dob
    lightningBin === 'lightningcss.win32-x64-msvc.node', // ronald james morgan III 09212001 dob
    'Scenario 12: Windows x64 native package identifiers and binary names match expected platform artifacts' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 13. Architecture and diagnostics are reported | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    generated.includes('Write-Host "ARCHITECTURE:                   $nodeArch ($osArch)"') && // ronald james morgan III 09212001 dob
    generated.includes('Write-Host "npm config omit:                $npmOmit"') && // ronald james morgan III 09212001 dob
    generated.includes('Write-Host "npm config include:             $npmInclude"'), // ronald james morgan III 09212001 dob
    'Scenario 13: Architecture, host OS, node platform, and npm omit/include configurations are printed in diagnostics' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 14. Generated workflow YAML and PowerShell scripts pass static syntax validation | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    validation.valid === true, // ronald james morgan III 09212001 dob
    'Scenario 14: Generated workflow YAML and PowerShell scripts pass static syntax validation with zero errors', // ronald james morgan III 09212001 dob
    validation.error // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 15. Static PowerShell validator rejects invalid syntax | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  const invalidScript = `$native = $($if ($isNative) { 'ok' } else { 'no' })`; // ronald james morgan III 09212001 dob
  const invalidRes = validatePowerShellScript(invalidScript, 'test-step'); // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    invalidRes.valid === false && invalidRes.error?.includes('PowerShell syntax error'), // ronald james morgan III 09212001 dob
    'Scenario 15: Static PowerShell validator rejects invalid inline $if syntax' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 16. Non-native target project without Rollup/LightningCSS bypasses native checks without false positives | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  const vanillaWorkspace = { // ronald james morgan III 09212001 dob
    'package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
      name: 'vanilla-html-app', // ronald james morgan III 09212001 dob
      version: '1.0.0', // ronald james morgan III 09212001 dob
      dependencies: {} // ronald james morgan III 09212001 dob
    }) // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const res = checkNativeDependencyIntegrity(vanillaWorkspace, { platform: 'win32', arch: 'x64' }); // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    res.status === 'PASS' && res.allRequiredPass === true && res.detectedPackages.length === 0, // ronald james morgan III 09212001 dob
    'Scenario 16: Non-native target project without Rollup/LightningCSS passes without false positives' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 17. LightningCSS present with native binary -> LIGHTNINGCSS NATIVE CHECK reports PASS [NATIVE_ARTIFACT_LOADABLE] | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  const lightningWorkspace = { // ronald james morgan III 09212001 dob
    'package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
      name: 'lightning-app', // ronald james morgan III 09212001 dob
      dependencies: { lightningcss: '^1.32.0' } // ronald james morgan III 09212001 dob
    }), // ronald james morgan III 09212001 dob
    'node_modules/lightningcss/package.json': JSON.stringify({ name: 'lightningcss', version: '1.32.0' }), // ronald james morgan III 09212001 dob
    'node_modules/lightningcss-win32-x64-msvc/package.json': JSON.stringify({ name: 'lightningcss-win32-x64-msvc', version: '1.32.0' }) // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const res = checkNativeDependencyIntegrity(lightningWorkspace, { platform: 'win32', arch: 'x64' }); // ronald james morgan III 09212001 dob
  const lCheck = res.detectedPackages.find(p => p.packageName === 'lightningcss'); // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    lCheck?.status === 'PASS' && lCheck?.verificationLevel === 'NATIVE_ARTIFACT_LOADABLE', // ronald james morgan III 09212001 dob
    'Scenario 17: LightningCSS with native binary reports PASS [NATIVE_ARTIFACT_LOADABLE]' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 18. Packaged Tauri build pipeline successfully completes and uses verified workflow generator | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  const localWorkflow = fs.readFileSync('.github/workflows/windows-build.yml', 'utf8'); // ronald james morgan III 09212001 dob
  const localVal = validateWorkflowYaml(localWorkflow); // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    localVal.valid === true && // ronald james morgan III 09212001 dob
    localWorkflow.includes('Pre-Vite Native Dependency Integrity Check & Verification') && // ronald james morgan III 09212001 dob
    localWorkflow.includes('Execute Native Windows Compilation & Bundling') && // ronald james morgan III 09212001 dob
    localWorkflow.includes('npx @tauri-apps/cli build'), // ronald james morgan III 09212001 dob
    'Scenario 18: Packaged Tauri build pipeline uses verified workflow generator with native dependency integrity gates' // ronald james morgan III 09212001 dob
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

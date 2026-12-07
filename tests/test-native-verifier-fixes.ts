import { generateWindowsBuildWorkflow } from '../src/utils/workflowGenerator'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  checkNativeDependencyIntegrity, // ronald james morgan III 09212001 dob
  simulateNativeDependencyRecovery, // ronald james morgan III 09212001 dob
  getExpectedNativePackage // ronald james morgan III 09212001 dob
} from '../src/utils/dependencyIntegrity'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function assert(condition: boolean, msg: string) { // ronald james morgan III 09212001 dob
  if (!condition) { // ronald james morgan III 09212001 dob
    console.error(`❌ FAIL: ${msg}`); // ronald james morgan III 09212001 dob
    process.exit(1); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  console.log(`✅ PASS: ${msg}`); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
console.log('================================================================'); // ronald james morgan III 09212001 dob
console.log('TEST SUITE: NATIVE INTEGRITY VERIFIER AUDIT & REGRESSION TESTS'); // ronald james morgan III 09212001 dob
console.log('================================================================'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 1. No malformed empty results | ronald james morgan III 09212001 dob
const workflow = generateWindowsBuildWorkflow({ // ronald james morgan III 09212001 dob
  projectName: 'React Example', // ronald james morgan III 09212001 dob
  jobId: 'job-audit-test' // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
assert(!workflow.includes('- :  [] ()'), 'Workflow YAML contains zero empty malformed result placeholders'); // ronald james morgan III 09212001 dob
assert(!workflow.includes('$chk.PackageName + ": " + $chk.Status + " [" + $chk.VerificationLevel + "] (" + $chk.ExpectedNativePkg + ")"'), 'Workflow uses formatted output with non-empty package validation'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 2. Rollup Windows native package discovery | ronald james morgan III 09212001 dob
const rollupPkg = getExpectedNativePackage('rollup', 'win32', 'x64'); // ronald james morgan III 09212001 dob
assert(rollupPkg === '@rollup/rollup-win32-x64-msvc', 'Rollup Windows x64 package is @rollup/rollup-win32-x64-msvc'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 3. LightningCSS Windows native package discovery | ronald james morgan III 09212001 dob
const lightningPkg = getExpectedNativePackage('lightningcss', 'win32', 'x64'); // ronald james morgan III 09212001 dob
assert(lightningPkg === 'lightningcss-win32-x64-msvc', 'LightningCSS Windows x64 package is lightningcss-win32-x64-msvc'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 4. esbuild Windows native package discovery | ronald james morgan III 09212001 dob
const esbuildPkg = getExpectedNativePackage('esbuild', 'win32', 'x64'); // ronald james morgan III 09212001 dob
assert(esbuildPkg === '@esbuild/win32-x64', 'esbuild Windows x64 package is @esbuild/win32-x64'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 5. Tailwind Oxide Windows native package discovery | ronald james morgan III 09212001 dob
const oxidePkg = getExpectedNativePackage('@tailwindcss/oxide', 'win32', 'x64'); // ronald james morgan III 09212001 dob
assert(oxidePkg === '@tailwindcss/oxide-win32-x64-msvc', 'Tailwind Oxide Windows x64 package is @tailwindcss/oxide-win32-x64-msvc'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 6. Test checkNativeDependencyIntegrity with React example project | ronald james morgan III 09212001 dob
const reactExampleWorkspace: Record<string, string> = { // ronald james morgan III 09212001 dob
  'package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
    name: 'react-example', // ronald james morgan III 09212001 dob
    version: '0.0.0', // ronald james morgan III 09212001 dob
    dependencies: { // ronald james morgan III 09212001 dob
      react: '^18.2.0', // ronald james morgan III 09212001 dob
      'react-dom': '^18.2.0', // ronald james morgan III 09212001 dob
      lightningcss: '^1.32.0' // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    devDependencies: { // ronald james morgan III 09212001 dob
      vite: '^5.0.0', // ronald james morgan III 09212001 dob
      '@vitejs/plugin-react': '^4.2.0', // ronald james morgan III 09212001 dob
      esbuild: '^0.25.0', // ronald james morgan III 09212001 dob
      '@tailwindcss/oxide': '^4.3.0' // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }), // ronald james morgan III 09212001 dob
  'package-lock.json': '{"name": "react-example", "lockfileVersion": 3}', // ronald james morgan III 09212001 dob
  'node_modules/vite/package.json': '{"name": "vite", "version": "5.0.0"}', // ronald james morgan III 09212001 dob
  'node_modules/rollup/package.json': '{"name": "rollup", "version": "4.62.4"}', // ronald james morgan III 09212001 dob
  'node_modules/@rollup/rollup-win32-x64-msvc/package.json': '{"name": "@rollup/rollup-win32-x64-msvc", "version": "4.62.4"}', // ronald james morgan III 09212001 dob
  'node_modules/@rollup/rollup-win32-x64-msvc/rollup.win32-x64-msvc.node': 'mock-binary', // ronald james morgan III 09212001 dob
  'node_modules/lightningcss/package.json': '{"name": "lightningcss", "version": "1.32.0"}', // ronald james morgan III 09212001 dob
  'node_modules/lightningcss-win32-x64-msvc/package.json': '{"name": "lightningcss-win32-x64-msvc", "version": "1.32.0"}', // ronald james morgan III 09212001 dob
  'node_modules/lightningcss-win32-x64-msvc/lightningcss.win32-x64-msvc.node': 'mock-binary', // ronald james morgan III 09212001 dob
  'node_modules/esbuild/package.json': '{"name": "esbuild", "version": "0.25.12"}', // ronald james morgan III 09212001 dob
  'node_modules/@esbuild/win32-x64/package.json': '{"name": "@esbuild/win32-x64", "version": "0.25.12"}', // ronald james morgan III 09212001 dob
  'node_modules/@esbuild/win32-x64/esbuild.exe': 'mock-exe', // ronald james morgan III 09212001 dob
  'node_modules/@tailwindcss/oxide/package.json': '{"name": "@tailwindcss/oxide", "version": "4.3.3"}', // ronald james morgan III 09212001 dob
  'node_modules/@tailwindcss/oxide-win32-x64-msvc/package.json': '{"name": "@tailwindcss/oxide-win32-x64-msvc", "version": "4.3.3"}', // ronald james morgan III 09212001 dob
  'node_modules/@tailwindcss/oxide-win32-x64-msvc/oxide.win32-x64-msvc.node': 'mock-binary' // ronald james morgan III 09212001 dob
}; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
const result = checkNativeDependencyIntegrity(reactExampleWorkspace, { // ronald james morgan III 09212001 dob
  platform: 'win32', // ronald james morgan III 09212001 dob
  arch: 'x64' // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
assert(result.status === 'PASS', 'Integrity check passes when all platform packages and binaries exist'); // ronald james morgan III 09212001 dob
assert(result.detectedPackages.length === 4, 'Exactly 4 native packages detected (rollup, lightningcss, esbuild, @tailwindcss/oxide)'); // ronald james morgan III 09212001 dob
assert(!result.detectedPackages.some(p => !p.packageName || !p.expectedNativePackage), 'No detected package has empty name or expected package'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 7. Test missing lightningcss binary triggers failure without malformed results | ronald james morgan III 09212001 dob
const brokenWorkspace = { ...reactExampleWorkspace }; // ronald james morgan III 09212001 dob
delete brokenWorkspace['node_modules/lightningcss-win32-x64-msvc/package.json']; // ronald james morgan III 09212001 dob
delete brokenWorkspace['node_modules/lightningcss-win32-x64-msvc/lightningcss.win32-x64-msvc.node']; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
const brokenResult = checkNativeDependencyIntegrity(brokenWorkspace, { // ronald james morgan III 09212001 dob
  platform: 'win32', // ronald james morgan III 09212001 dob
  arch: 'x64' // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
assert(brokenResult.status === 'FAIL', 'Missing lightningcss platform package correctly fails status'); // ronald james morgan III 09212001 dob
assert(brokenResult.detectedPackages.find(p => p.packageName === 'lightningcss')?.status === 'FAIL', 'lightningcss is flagged as FAIL'); // ronald james morgan III 09212001 dob
assert(brokenResult.detectedPackages.find(p => p.packageName === 'rollup')?.status === 'PASS', 'rollup remains PASS'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 8. Test simulation recovery preserves lockfile and resolves lightningcss | ronald james morgan III 09212001 dob
const recovery = simulateNativeDependencyRecovery(brokenWorkspace, { // ronald james morgan III 09212001 dob
  targetPlatform: 'win32', // ronald james morgan III 09212001 dob
  targetArch: 'x64' // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
assert(recovery.success === true, 'Recovery succeeds'); // ronald james morgan III 09212001 dob
assert(recovery.preservedLockfile === true, 'package-lock.json was strictly preserved'); // ronald james morgan III 09212001 dob
assert(recovery.recoveredWorkspace['node_modules/lightningcss-win32-x64-msvc/package.json'] !== undefined, 'lightningcss platform package restored during recovery'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
console.log('================================================================'); // ronald james morgan III 09212001 dob
console.log('ALL REGRESSION TESTS PASSED (8/8)'); // ronald james morgan III 09212001 dob
console.log('================================================================'); // ronald james morgan III 09212001 dob

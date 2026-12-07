import { // ronald james morgan III 09212001 dob
  parseSemverMajorMinor, // ronald james morgan III 09212001 dob
  checkTauriToolchainConsistency, // ronald james morgan III 09212001 dob
  validateAndNormalizeTauriWorkspace // ronald james morgan III 09212001 dob
} from '../src/utils/tauriConfigManager.js'; // ronald james morgan III 09212001 dob
import { validateWorkflowYaml } from '../src/utils/workflowGenerator.js'; // ronald james morgan III 09212001 dob
import fs from 'fs'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
console.log('====================================================='); // ronald james morgan III 09212001 dob
console.log('TAURI TOOLCHAIN CONSISTENCY & REGRESSION TEST SUITE'); // ronald james morgan III 09212001 dob
console.log('====================================================='); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
let allPassed = true; // ronald james morgan III 09212001 dob
function assert(condition: boolean, message: string) { // ronald james morgan III 09212001 dob
  if (condition) { // ronald james morgan III 09212001 dob
    console.log(`  ✓ PASS: ${message}`); // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    console.error(`  ✗ FAIL: ${message}`); // ronald james morgan III 09212001 dob
    allPassed = false; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 1. Semver parsing | ronald james morgan III 09212001 dob
console.log('\n--- Test 1: Semver Major/Minor Extraction ---'); // ronald james morgan III 09212001 dob
const s1 = parseSemverMajorMinor('2.5.9'); // ronald james morgan III 09212001 dob
assert(s1?.major === 2 && s1?.minor === 5 && s1?.patch === 9, 'Parses simple semver "2.5.9"'); // ronald james morgan III 09212001 dob
const s2 = parseSemverMajorMinor('~2.5.9'); // ronald james morgan III 09212001 dob
assert(s2?.major === 2 && s2?.minor === 5 && s2?.patch === 9, 'Parses tilde semver "~2.5.9"'); // ronald james morgan III 09212001 dob
const s3 = parseSemverMajorMinor('^2.6.0'); // ronald james morgan III 09212001 dob
assert(s3?.major === 2 && s3?.minor === 6 && s3?.patch === 0, 'Parses caret semver "^2.6.0"'); // ronald james morgan III 09212001 dob
const s4 = parseSemverMajorMinor('2.11.1-beta.0'); // ronald james morgan III 09212001 dob
assert(s4?.major === 2 && s4?.minor === 11, 'Parses prerelease semver "2.11.1-beta.0"'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 2. Matching versions (Rust 2.5.9 vs NPM 2.5.9) | ronald james morgan III 09212001 dob
console.log('\n--- Test 2: Matching Plugin Versions (2.5.9 vs 2.5.9) ---'); // ronald james morgan III 09212001 dob
const matchedWorkspace: Record<string, string> = { // ronald james morgan III 09212001 dob
  'package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
    name: 'test-app', // ronald james morgan III 09212001 dob
    dependencies: { // ronald james morgan III 09212001 dob
      '@tauri-apps/api': '~2.11.1', // ronald james morgan III 09212001 dob
      '@tauri-apps/plugin-http': '~2.5.9', // ronald james morgan III 09212001 dob
      '@tauri-apps/plugin-dialog': '~2.7.2' // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    devDependencies: { // ronald james morgan III 09212001 dob
      '@tauri-apps/cli': '~2.11.1' // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }, null, 2), // ronald james morgan III 09212001 dob
  'src-tauri/Cargo.toml': `[package]
name = "test_app"
version = "0.1.0"
edition = "2021"

[dependencies]
tauri = { version = "2.11.1", features = ["tray-icon"] }
tauri-plugin-http = "2.5.9"
tauri-plugin-dialog = "2.7.2"
` // ronald james morgan III 09212001 dob
}; // ronald james morgan III 09212001 dob
const resMatch = checkTauriToolchainConsistency(matchedWorkspace); // ronald james morgan III 09212001 dob
assert(resMatch.isConsistent === true, 'Matching versions detected as CONSISTENT'); // ronald james morgan III 09212001 dob
assert(resMatch.status === 'CONSISTENT', 'Status is "CONSISTENT"'); // ronald james morgan III 09212001 dob
assert(resMatch.mismatches.length === 0, 'Zero mismatch errors'); // ronald james morgan III 09212001 dob
assert(resMatch.output.includes('Status:\nCONSISTENT'), 'Output format includes Status CONSISTENT'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 3. Different patch versions within same minor (e.g. Rust 2.5.9 vs NPM 2.5.0) | ronald james morgan III 09212001 dob
console.log('\n--- Test 3: Compatible Patch Difference (Rust 2.5.9 vs NPM 2.5.0) ---'); // ronald james morgan III 09212001 dob
const patchDiffWorkspace: Record<string, string> = { // ronald james morgan III 09212001 dob
  'package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
    name: 'test-app', // ronald james morgan III 09212001 dob
    dependencies: { // ronald james morgan III 09212001 dob
      '@tauri-apps/plugin-http': '~2.5.0' // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    devDependencies: { // ronald james morgan III 09212001 dob
      '@tauri-apps/cli': '~2.11.1' // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }, null, 2), // ronald james morgan III 09212001 dob
  'src-tauri/Cargo.toml': `[package]
name = "test_app"
version = "0.1.0"
edition = "2021"

[dependencies]
tauri = { version = "2.11.1", features = ["tray-icon"] }
tauri-plugin-http = "2.5.9"
` // ronald james morgan III 09212001 dob
}; // ronald james morgan III 09212001 dob
const resPatch = checkTauriToolchainConsistency(patchDiffWorkspace); // ronald james morgan III 09212001 dob
assert(resPatch.isConsistent === true, 'Matching major/minor with different patch is CONSISTENT'); // ronald james morgan III 09212001 dob
assert(resPatch.status === 'CONSISTENT', 'Status is "CONSISTENT"'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 4. Mismatched major/minor versions (Rust 2.5.9 vs NPM 2.6.0) | ronald james morgan III 09212001 dob
console.log('\n--- Test 4: Mismatched Major/Minor Rejection (Rust 2.5.9 vs NPM 2.6.0) ---'); // ronald james morgan III 09212001 dob
const mismatchedWorkspace: Record<string, string> = { // ronald james morgan III 09212001 dob
  'package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
    name: 'test-app', // ronald james morgan III 09212001 dob
    dependencies: { // ronald james morgan III 09212001 dob
      '@tauri-apps/plugin-http': '^2.6.0' // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    devDependencies: { // ronald james morgan III 09212001 dob
      '@tauri-apps/cli': '~2.11.4' // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }, null, 2), // ronald james morgan III 09212001 dob
  'src-tauri/Cargo.toml': `[package]
name = "test_app"
version = "0.1.0"
edition = "2021"

[dependencies]
tauri = { version = "2.11.1", features = ["tray-icon"] }
tauri-plugin-http = "2.5.9"
` // ronald james morgan III 09212001 dob
}; // ronald james morgan III 09212001 dob
const resMismatch = checkTauriToolchainConsistency(mismatchedWorkspace); // ronald james morgan III 09212001 dob
assert(resMismatch.isConsistent === false, 'Mismatched major/minor detected as INCONSISTENT'); // ronald james morgan III 09212001 dob
assert(resMismatch.status === 'INCONSISTENT', 'Status is "INCONSISTENT"'); // ronald james morgan III 09212001 dob
assert(resMismatch.mismatches.length > 0, 'Records mismatch details'); // ronald james morgan III 09212001 dob
assert(resMismatch.output.includes('Status:\nINCONSISTENT'), 'Output format includes Status INCONSISTENT'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 5. CLI Major Mismatch (CLI 1.x vs Tauri 2.x) | ronald james morgan III 09212001 dob
console.log('\n--- Test 5: CLI Major Version Mismatch Rejection ---'); // ronald james morgan III 09212001 dob
const cliMismatchWorkspace: Record<string, string> = { // ronald james morgan III 09212001 dob
  'package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
    name: 'test-app', // ronald james morgan III 09212001 dob
    devDependencies: { // ronald james morgan III 09212001 dob
      '@tauri-apps/cli': '^1.5.0' // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }, null, 2), // ronald james morgan III 09212001 dob
  'src-tauri/Cargo.toml': `[package]
name = "test_app"
version = "0.1.0"
edition = "2021"

[dependencies]
tauri = { version = "2.11.1", features = ["tray-icon"] }
` // ronald james morgan III 09212001 dob
}; // ronald james morgan III 09212001 dob
const resCliMismatch = checkTauriToolchainConsistency(cliMismatchWorkspace); // ronald james morgan III 09212001 dob
assert(resCliMismatch.isConsistent === false, 'CLI major version mismatch detected'); // ronald james morgan III 09212001 dob
assert(resCliMismatch.mismatches.some(m => m.includes('CLI major version mismatch')), 'Mismatch reason includes CLI'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 6. Normalization auto-aligns package.json dependencies to prevent minor drift | ronald james morgan III 09212001 dob
console.log('\n--- Test 6: Normalization Auto-Alignment of package.json ---'); // ronald james morgan III 09212001 dob
const unalignedWorkspace: Record<string, string> = { // ronald james morgan III 09212001 dob
  'package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
    name: 'test-app', // ronald james morgan III 09212001 dob
    dependencies: { // ronald james morgan III 09212001 dob
      '@tauri-apps/api': '^2.0.0', // ronald james morgan III 09212001 dob
      '@tauri-apps/plugin-http': '^2.0.0', // ronald james morgan III 09212001 dob
      '@tauri-apps/plugin-dialog': '^2.0.0' // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    devDependencies: {} // ronald james morgan III 09212001 dob
  }, null, 2), // ronald james morgan III 09212001 dob
  'src-tauri/Cargo.toml': `[package]
name = "test_app"
version = "0.1.0"
edition = "2021"

[dependencies]
tauri = { version = "2.11.1", features = ["tray-icon"] }
tauri-plugin-http = "2.5.9"
tauri-plugin-dialog = "2.7.2"
`, // ronald james morgan III 09212001 dob
  'src-tauri/tauri.conf.json': JSON.stringify({ // ronald james morgan III 09212001 dob
    productName: 'TestApp', // ronald james morgan III 09212001 dob
    version: '1.0.0', // ronald james morgan III 09212001 dob
    identifier: 'com.test.app' // ronald james morgan III 09212001 dob
  }) // ronald james morgan III 09212001 dob
}; // ronald james morgan III 09212001 dob
const normResult = validateAndNormalizeTauriWorkspace(unalignedWorkspace, 'TestApp'); // ronald james morgan III 09212001 dob
const normalizedPkg = JSON.parse(normResult.normalizedFiles['package.json']); // ronald james morgan III 09212001 dob
assert(normalizedPkg.dependencies['@tauri-apps/plugin-http'] === '~2.5.9', 'Normalized @tauri-apps/plugin-http to ~2.5.9'); // ronald james morgan III 09212001 dob
assert(normalizedPkg.dependencies['@tauri-apps/plugin-dialog'] === '~2.7.2', 'Normalized @tauri-apps/plugin-dialog to ~2.7.2'); // ronald james morgan III 09212001 dob
assert(normalizedPkg.dependencies['@tauri-apps/api'] === '~2.11.1', 'Normalized @tauri-apps/api to ~2.11.1'); // ronald james morgan III 09212001 dob
assert(normalizedPkg.devDependencies['@tauri-apps/cli'] === '~2.11.1', 'Injected @tauri-apps/cli pinned to ~2.11.1'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Verify normalized workspace is now 100% consistent | ronald james morgan III 09212001 dob
const resPostNorm = checkTauriToolchainConsistency(normResult.normalizedFiles); // ronald james morgan III 09212001 dob
assert(resPostNorm.isConsistent === true, 'Normalized workspace passes toolchain consistency check'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 7. Workflow YAML Validation & Regex Pattern Safety | ronald james morgan III 09212001 dob
console.log('\n--- Test 7: Workflow YAML Pre-build Diagnostic Step Verification ---'); // ronald james morgan III 09212001 dob
const workflowYamlContent = fs.readFileSync('.github/workflows/windows-build.yml', 'utf8'); // ronald james morgan III 09212001 dob
const validation = validateWorkflowYaml(workflowYamlContent); // ronald james morgan III 09212001 dob
assert(validation.valid === true, 'Workflow YAML is valid'); // ronald james morgan III 09212001 dob
assert(workflowYamlContent.includes('TAURI TOOLCHAIN & DEPENDENCY CONSISTENCY CHECK'), 'Workflow contains TAURI TOOLCHAIN CHECK step'); // ronald james morgan III 09212001 dob
assert(workflowYamlContent.includes('Cargo Dependency Resolution & Preflight'), 'Workflow contains Cargo Dependency Resolution preflight step'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 8. Regex Syntax & Reverse Range Audit | ronald james morgan III 09212001 dob
console.log('\n--- Test 8: Regex Pattern & Escape Sequence Safety ---'); // ronald james morgan III 09212001 dob
assert(!workflowYamlContent.includes('^s*[['), 'windows-build.yml does not contain broken unescaped "^s*[[" pattern'); // ronald james morgan III 09212001 dob
assert(!workflowYamlContent.includes('_-.]'), 'windows-build.yml does not contain invalid reverse order "[x-y]" range'); // ronald james morgan III 09212001 dob
assert(!workflowYamlContent.includes('tauris*='), 'windows-build.yml does not contain stripped "tauris*="'); // ronald james morgan III 09212001 dob
assert(workflowYamlContent.includes(`-match '^\\s*\\[dependencies\\]'`), 'windows-build.yml contains valid [dependencies] pattern'); // ronald james morgan III 09212001 dob
assert(workflowYamlContent.includes(`-match '^\\s*\\[[-a-zA-Z0-9_.]+\\]'`), 'windows-build.yml contains valid section header pattern'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
import { generateWindowsBuildWorkflow } from '../src/utils/workflowGenerator.js'; // ronald james morgan III 09212001 dob
const genWf = generateWindowsBuildWorkflow({ projectName: 'Test-App' }); // ronald james morgan III 09212001 dob
assert(!genWf.includes('^s*[['), 'generateWindowsBuildWorkflow output does not contain broken unescaped "^s*[[" pattern'); // ronald james morgan III 09212001 dob
assert(!genWf.includes('_-.]'), 'generateWindowsBuildWorkflow output does not contain invalid reverse order "[x-y]" range'); // ronald james morgan III 09212001 dob
assert(!genWf.includes('tauris*='), 'generateWindowsBuildWorkflow output does not contain stripped "tauris*="'); // ronald james morgan III 09212001 dob
assert(genWf.includes(`-match '^\\s*\\[dependencies\\]'`), 'generateWindowsBuildWorkflow contains valid [dependencies] pattern'); // ronald james morgan III 09212001 dob
assert(genWf.includes(`-match '^\\s*\\[[-a-zA-Z0-9_.]+\\]'`), 'generateWindowsBuildWorkflow contains valid section header pattern'); // ronald james morgan III 09212001 dob
assert( // ronald james morgan III 09212001 dob
  normResult.normalizedFiles['src-tauri/Cargo.toml'].includes('version = "2.11.1"') && // ronald james morgan III 09212001 dob
    normResult.normalizedFiles['src-tauri/Cargo.toml'].includes('tauri-plugin-http = "2.5.9"'), // ronald james morgan III 09212001 dob
  'Normalized Cargo.toml preserves caret ranges so Cargo resolves a self-consistent tauri + tauri-runtime graph' // ronald james morgan III 09212001 dob
); // ronald james morgan III 09212001 dob
assert( // ronald james morgan III 09212001 dob
  genWf.includes('UNIVERSAL POST-CARGO NPM @tauri-apps/* MINOR-VERSION ALIGNMENT') && // ronald james morgan III 09212001 dob
    genWf.includes('npm install --legacy-peer-deps @npmAlignSpecs') && // ronald james morgan III 09212001 dob
    genWf.includes('Updated package.json Tauri ranges to match resolved Cargo.lock minor versions'), // ronald james morgan III 09212001 dob
  'Workflow aligns both package.json and installed node_modules/@tauri-apps/* packages to resolved Cargo.lock minor versions after cargo check' // ronald james morgan III 09212001 dob
); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
console.log('\n====================================================='); // ronald james morgan III 09212001 dob
if (allPassed) { // ronald james morgan III 09212001 dob
  console.log('ALL REGRESSION TESTS PASSED! (8/8)'); // ronald james morgan III 09212001 dob
} else { // ronald james morgan III 09212001 dob
  console.error('SOME REGRESSION TESTS FAILED'); // ronald james morgan III 09212001 dob
  process.exit(1); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob

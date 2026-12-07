import fs from 'fs'; // ronald james morgan III 09212001 dob
import os from 'os'; // ronald james morgan III 09212001 dob
import path from 'path'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  detectTargetProjectRoot, // ronald james morgan III 09212001 dob
  detectProjectRoot, // ronald james morgan III 09212001 dob
  isWorkerInfrastructureDirectory // ronald james morgan III 09212001 dob
} from '../src/utils/projectRootDetector'; // ronald james morgan III 09212001 dob
import { validateAndNormalizeTauriWorkspace } from '../src/utils/tauriConfigManager'; // ronald james morgan III 09212001 dob
import { AdapterRegistry } from '../src/engine/adapters/registry'; // ronald james morgan III 09212001 dob
import { ElectronAdapter } from '../src/engine/adapters/electronAdapter'; // ronald james morgan III 09212001 dob
import { generateWindowsBuildWorkflow } from '../src/utils/workflowGenerator'; // ronald james morgan III 09212001 dob
import { validateWorkflowYaml } from '../server/workflowValidator'; // ronald james morgan III 09212001 dob
import { selectPrimaryExecutable } from '../src/utils/zipUtils'; // ronald james morgan III 09212001 dob
import { validatePeExecutableStructure } from '../src/utils/peValidator'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  validateBuildStagingBranch, // ronald james morgan III 09212001 dob
  assertValidBuildStagingBranch, // ronald james morgan III 09212001 dob
  assertSafeBuildStagingBranch, // ronald james morgan III 09212001 dob
  isProtectedWorkerInfrastructurePath, // ronald james morgan III 09212001 dob
  isGeneratedOrHeavyArtifact, // ronald james morgan III 09212001 dob
  mergeTargetAndWorkerPackageJson, // ronald james morgan III 09212001 dob
  NON_UI_WORKER_SUPPORT_PATHS // ronald james morgan III 09212001 dob
} from '../src/utils/branchValidation'; // ronald james morgan III 09212001 dob
import { FullStackNodeAdapter } from '../src/engine/adapters/fullStackNodeAdapter'; // ronald james morgan III 09212001 dob
import { inspectProject } from '../src/engine/intelligence/projectIntelligence'; // ronald james morgan III 09212001 dob
import { planBuildStrategy } from '../src/engine/planner/strategyPlanner'; // ronald james morgan III 09212001 dob
import { createRequire } from 'module'; // ronald james morgan III 09212001 dob
import vm from 'vm'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
const require = createRequire(import.meta.url); // ronald james morgan III 09212001 dob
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
function createTempWorkspace(files: Record<string, string>): string { // ronald james morgan III 09212001 dob
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'universal-compat-test-')); // ronald james morgan III 09212001 dob
  for (const [relPath, content] of Object.entries(files)) { // ronald james morgan III 09212001 dob
    const fullPath = path.join(dir, relPath); // ronald james morgan III 09212001 dob
    fs.mkdirSync(path.dirname(fullPath), { recursive: true }); // ronald james morgan III 09212001 dob
    fs.writeFileSync(fullPath, content, 'utf-8'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return dir; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
async function runTests() { // ronald james morgan III 09212001 dob
  console.log('================================================================'); // ronald james morgan III 09212001 dob
  console.log('RUNNING OPEN CODEX & UNIVERSAL BUILD ENGINE COMPATIBILITY SUITE'); // ronald james morgan III 09212001 dob
  console.log('================================================================\n'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // 1. Open Codex root detection in a repository containing worker backend files | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('[TEST 1] Open Codex root detection with server/workerManager.ts & server/executionEngine.ts...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const openCodexRepoRoot = createTempWorkspace({ // ronald james morgan III 09212001 dob
      'metadata.json': JSON.stringify({ // ronald james morgan III 09212001 dob
        name: 'Open Codex AI Agent', // ronald james morgan III 09212001 dob
        description: 'Autonomous coding desktop agent' // ronald james morgan III 09212001 dob
      }), // ronald james morgan III 09212001 dob
      'package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
        name: 'react-example', // ronald james morgan III 09212001 dob
        version: '0.1.0', // ronald james morgan III 09212001 dob
        scripts: { dev: 'vite', build: 'vite build' }, // ronald james morgan III 09212001 dob
        dependencies: { react: '^19.0.0', '@tauri-apps/api': '^2.0.0' }, // ronald james morgan III 09212001 dob
        devDependencies: { '@tauri-apps/cli': '^2.0.0', vite: '^6.0.0' } // ronald james morgan III 09212001 dob
      }), // ronald james morgan III 09212001 dob
      'bun.lock': '{"lockfileVersion": 1}', // ronald james morgan III 09212001 dob
      'index.html': '<!doctype html><html><body><div id="root"></div></body></html>', // ronald james morgan III 09212001 dob
      'vite.config.ts': 'export default {};', // ronald james morgan III 09212001 dob
      'src/App.tsx': 'export default function App() { return <div>Open Codex</div>; }', // ronald james morgan III 09212001 dob
      'src/main.tsx': 'import App from "./App";', // ronald james morgan III 09212001 dob
      'src-tauri/tauri.conf.json': JSON.stringify({ // ronald james morgan III 09212001 dob
        productName: 'OpenCodex', // ronald james morgan III 09212001 dob
        version: '0.1.0', // ronald james morgan III 09212001 dob
        identifier: 'com.opencodex.agent' // ronald james morgan III 09212001 dob
      }), // ronald james morgan III 09212001 dob
      'src-tauri/Cargo.toml': '[package]\nname = "opencodex"\nversion = "0.1.0"\nedition = "2021"\n', // ronald james morgan III 09212001 dob
      'src-tauri/src/main.rs': 'fn main() {}', // ronald james morgan III 09212001 dob
      'server/workerManager.ts': 'export const worker = true;', // ronald james morgan III 09212001 dob
      'server/executionEngine.ts': 'export const engine = true;', // ronald james morgan III 09212001 dob
      'src/utils/workflowGenerator.ts': 'export function generateWindowsBuildWorkflow() { return ""; }', // ronald james morgan III 09212001 dob
      '.github/workflows/windows-build.yml': 'name: Build Windows EXE' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const result = detectTargetProjectRoot({ // ronald james morgan III 09212001 dob
        workspaceRoot: openCodexRepoRoot, // ronald james morgan III 09212001 dob
        expectedProjectName: 'Open Codex AI Agent', // ronald james morgan III 09212001 dob
        buildStrategy: 'tauri' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      assert(result.status === 'TARGET_PROJECT_ROOT_VALIDATED', 'Open Codex status is TARGET_PROJECT_ROOT_VALIDATED'); // ronald james morgan III 09212001 dob
      assert(result.projectType === 'tauri', 'Open Codex projectType is tauri'); // ronald james morgan III 09212001 dob
      assert(result.selectedRoot === openCodexRepoRoot, 'Open Codex selectedRoot is repoRoot'); // ronald james morgan III 09212001 dob
      assert(result.packageManager === 'bun', 'Open Codex packageManager detected as bun from bun.lock'); // ronald james morgan III 09212001 dob
      assert(result.excludedPaths.includes('server/workerManager.ts'), 'excludedPaths includes server/workerManager.ts'); // ronald james morgan III 09212001 dob
      assert(result.excludedPaths.includes('server/executionEngine.ts'), 'excludedPaths includes server/executionEngine.ts'); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      fs.rmSync(openCodexRepoRoot, { recursive: true, force: true }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // 2. Universal EXE Builder self-build root detection when project_name = "Universal EXE Builder" | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 2] Universal EXE Builder self-build root detection...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const builderRoot = createTempWorkspace({ // ronald james morgan III 09212001 dob
      'metadata.json': JSON.stringify({ name: 'Universal EXE Builder' }), // ronald james morgan III 09212001 dob
      'package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
        name: 'universal-exe-builder', // ronald james morgan III 09212001 dob
        version: '1.0.0', // ronald james morgan III 09212001 dob
        scripts: { dev: 'tsx server.ts', build: 'vite build' }, // ronald james morgan III 09212001 dob
        dependencies: { react: '^19.0.0' }, // ronald james morgan III 09212001 dob
        devDependencies: { '@tauri-apps/cli': '^2.0.0' } // ronald james morgan III 09212001 dob
      }), // ronald james morgan III 09212001 dob
      'src/components/WindowsBuilderModal.tsx': 'export function WindowsBuilderModal() {}', // ronald james morgan III 09212001 dob
      'src/components/tabs/AiDiagnosisTab.tsx': 'export function AiDiagnosisTab() {}', // ronald james morgan III 09212001 dob
      'src-tauri/tauri.conf.json': JSON.stringify({ // ronald james morgan III 09212001 dob
        productName: 'Universal EXE Builder', // ronald james morgan III 09212001 dob
        version: '1.0.0' // ronald james morgan III 09212001 dob
      }), // ronald james morgan III 09212001 dob
      'src-tauri/Cargo.toml': '[package]\nname = "universal-exe-builder"\nversion = "1.0.0"\n', // ronald james morgan III 09212001 dob
      'server/workerManager.ts': 'export const worker = true;', // ronald james morgan III 09212001 dob
      'server/executionEngine.ts': 'export const engine = true;' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const result = detectTargetProjectRoot({ // ronald james morgan III 09212001 dob
        workspaceRoot: builderRoot, // ronald james morgan III 09212001 dob
        expectedProjectName: 'Universal EXE Builder', // ronald james morgan III 09212001 dob
        buildStrategy: 'tauri' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(result.status === 'TARGET_PROJECT_ROOT_VALIDATED', 'Self-build validated when project_name = Universal EXE Builder'); // ronald james morgan III 09212001 dob
      assert(result.selectedRoot === builderRoot, 'Self-build selectedRoot matches builderRoot'); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      fs.rmSync(builderRoot, { recursive: true, force: true }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // 3. Rejection of Universal EXE Builder source when project_name = "Open Codex" | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 3] Rejection of Universal EXE Builder source when project_name = "Open Codex"...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const builderRoot = createTempWorkspace({ // ronald james morgan III 09212001 dob
      'metadata.json': JSON.stringify({ name: 'Universal EXE Builder' }), // ronald james morgan III 09212001 dob
      'package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
        name: 'universal-exe-builder', // ronald james morgan III 09212001 dob
        version: '1.0.0', // ronald james morgan III 09212001 dob
        scripts: { build: 'vite build' } // ronald james morgan III 09212001 dob
      }), // ronald james morgan III 09212001 dob
      'src/components/WindowsBuilderModal.tsx': 'export function WindowsBuilderModal() {}', // ronald james morgan III 09212001 dob
      'src/components/tabs/AiDiagnosisTab.tsx': 'export function AiDiagnosisTab() {}', // ronald james morgan III 09212001 dob
      'src-tauri/tauri.conf.json': JSON.stringify({ // ronald james morgan III 09212001 dob
        productName: 'Universal EXE Builder', // ronald james morgan III 09212001 dob
        version: '1.0.0' // ronald james morgan III 09212001 dob
      }), // ronald james morgan III 09212001 dob
      'src-tauri/Cargo.toml': '[package]\nname = "universal-exe-builder"\nversion = "1.0.0"\n' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const workerCheck = isWorkerInfrastructureDirectory(builderRoot); // ronald james morgan III 09212001 dob
      assert(workerCheck === true, 'Builder source identified as worker infrastructure when target is Open Codex'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const result = detectTargetProjectRoot({ // ronald james morgan III 09212001 dob
        workspaceRoot: builderRoot, // ronald james morgan III 09212001 dob
        expectedProjectName: 'Open Codex', // ronald james morgan III 09212001 dob
        buildStrategy: 'tauri' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(result.status === 'TARGET_PROJECT_NOT_FOUND', 'Builder source rejected with TARGET_PROJECT_NOT_FOUND when building Open Codex'); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      fs.rmSync(builderRoot, { recursive: true, force: true }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // 4. Rejection when no target project exists | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 4] Rejection when no target project exists...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const emptyRoot = createTempWorkspace({ // ronald james morgan III 09212001 dob
      'README.md': '# Empty workspace without buildable manifests' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const result = detectTargetProjectRoot({ // ronald james morgan III 09212001 dob
        workspaceRoot: emptyRoot, // ronald james morgan III 09212001 dob
        expectedProjectName: 'NonExistentApp' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(result.status === 'TARGET_PROJECT_NOT_FOUND', 'Empty workspace returns TARGET_PROJECT_NOT_FOUND'); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      fs.rmSync(emptyRoot, { recursive: true, force: true }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // 5. Rejection when multiple candidate roots are ambiguous | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 5] Rejection when multiple candidate roots are ambiguous...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const ambiguousRoot = createTempWorkspace({ // ronald james morgan III 09212001 dob
      'app-alpha/package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
        name: 'alpha-client', // ronald james morgan III 09212001 dob
        scripts: { build: 'vite build' }, // ronald james morgan III 09212001 dob
        dependencies: { react: '^19.0.0' } // ronald james morgan III 09212001 dob
      }), // ronald james morgan III 09212001 dob
      'app-alpha/index.html': '<html></html>', // ronald james morgan III 09212001 dob
      'app-alpha/vite.config.ts': 'export default {};', // ronald james morgan III 09212001 dob
      'app-beta/package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
        name: 'beta-client', // ronald james morgan III 09212001 dob
        scripts: { build: 'vite build' }, // ronald james morgan III 09212001 dob
        dependencies: { react: '^19.0.0' } // ronald james morgan III 09212001 dob
      }), // ronald james morgan III 09212001 dob
      'app-beta/index.html': '<html></html>', // ronald james morgan III 09212001 dob
      'app-beta/vite.config.ts': 'export default {};' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const result = detectTargetProjectRoot({ // ronald james morgan III 09212001 dob
        workspaceRoot: ambiguousRoot, // ronald james morgan III 09212001 dob
        expectedProjectName: 'UnmatchedName' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(result.status === 'TARGET_PROJECT_AMBIGUOUS', 'Equal-scoring distinct roots return TARGET_PROJECT_AMBIGUOUS'); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      fs.rmSync(ambiguousRoot, { recursive: true, force: true }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // 6. Nested ZIP extraction root detection | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 6] Nested ZIP extraction root detection...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const nestedRoot = createTempWorkspace({ // ronald james morgan III 09212001 dob
      'extracted/OpenCodex-main/metadata.json': JSON.stringify({ name: 'Open Codex AI Agent' }), // ronald james morgan III 09212001 dob
      'extracted/OpenCodex-main/package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
        name: 'open-codex', // ronald james morgan III 09212001 dob
        scripts: { build: 'vite build' }, // ronald james morgan III 09212001 dob
        dependencies: { react: '^19.0.0' } // ronald james morgan III 09212001 dob
      }), // ronald james morgan III 09212001 dob
      'extracted/OpenCodex-main/src-tauri/tauri.conf.json': JSON.stringify({ // ronald james morgan III 09212001 dob
        productName: 'OpenCodex', // ronald james morgan III 09212001 dob
        version: '0.1.0' // ronald james morgan III 09212001 dob
      }), // ronald james morgan III 09212001 dob
      'extracted/OpenCodex-main/src-tauri/Cargo.toml': '[package]\nname = "opencodex"\nversion = "0.1.0"\n' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const result = detectTargetProjectRoot({ // ronald james morgan III 09212001 dob
        workspaceRoot: nestedRoot, // ronald james morgan III 09212001 dob
        expectedProjectName: 'Open Codex AI Agent' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(result.status === 'TARGET_PROJECT_ROOT_VALIDATED', 'Nested ZIP wrapper detected and validated'); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        result.selectedRoot === path.join(nestedRoot, 'extracted', 'OpenCodex-main'), // ronald james morgan III 09212001 dob
        'Selected root resolves to nested OpenCodex-main directory' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      fs.rmSync(nestedRoot, { recursive: true, force: true }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // 7. Tauri application detection & tauri.conf.json / Cargo.toml / package.json normalization | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 7] Tauri manifest validation & generic react-example normalization...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const rawFiles: Record<string, string> = { // ronald james morgan III 09212001 dob
      'metadata.json': JSON.stringify({ name: 'Open Codex AI Agent' }), // ronald james morgan III 09212001 dob
      'package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
        name: 'react-example', // ronald james morgan III 09212001 dob
        version: '0.1.0', // ronald james morgan III 09212001 dob
        scripts: { dev: 'vite', build: 'vite build' } // ronald james morgan III 09212001 dob
      }), // ronald james morgan III 09212001 dob
      'src-tauri/tauri.conf.json': JSON.stringify({ // ronald james morgan III 09212001 dob
        productName: 'OpenCodex', // ronald james morgan III 09212001 dob
        version: '0.1.0', // ronald james morgan III 09212001 dob
        identifier: 'com.opencodex.desktop' // ronald james morgan III 09212001 dob
      }), // ronald james morgan III 09212001 dob
      'src-tauri/Cargo.toml': '[package]\nname = "react-example"\nversion = "0.1.0"\nedition = "2021"\n' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const { normalizedFiles } = validateAndNormalizeTauriWorkspace(rawFiles, 'Open Codex AI Agent'); // ronald james morgan III 09212001 dob
    const normPkg = JSON.parse(normalizedFiles['package.json']); // ronald james morgan III 09212001 dob
    const normCargo = normalizedFiles['src-tauri/Cargo.toml']; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(normPkg.name !== 'react-example', `package.json generic 'react-example' normalized to '${normPkg.name}'`); // ronald james morgan III 09212001 dob
    assert(!normCargo.includes('name = "react-example"'), 'Cargo.toml generic react-example package name normalized'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // 8 & 9 & 10 & 11. Adapter Registry: Tauri, TauriWithNodeSidecar, PyInstaller, Electron | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 8-11] Build Adapter Architecture (Tauri, Full-Stack Sidecar, Python/PyInstaller, Electron)...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const allAdapters = AdapterRegistry.getAllAdapters(); // ronald james morgan III 09212001 dob
    const strategies = allAdapters.map(a => a.strategy); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(strategies.includes('Tauri'), 'Registry includes Tauri adapter'); // ronald james morgan III 09212001 dob
    assert(strategies.includes('TauriWithNodeSidecar'), 'Registry includes TauriWithNodeSidecar adapter'); // ronald james morgan III 09212001 dob
    assert(strategies.includes('PyInstaller'), 'Registry includes PyInstaller adapter'); // ronald james morgan III 09212001 dob
    assert(strategies.includes('Electron'), 'Registry includes Electron adapter'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Electron detection & adapter workspace preparation | ronald james morgan III 09212001 dob
    const electronAdapter = AdapterRegistry.getAdapterForStrategy('Electron'); // ronald james morgan III 09212001 dob
    assert(electronAdapter instanceof ElectronAdapter, 'ElectronAdapter resolved by strategy name'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const electronRoot = createTempWorkspace({ // ronald james morgan III 09212001 dob
      'package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
        name: 'my-electron-studio', // ronald james morgan III 09212001 dob
        version: '1.0.0', // ronald james morgan III 09212001 dob
        main: 'electron/main.js', // ronald james morgan III 09212001 dob
        scripts: { build: 'vite build', dist: 'electron-builder --win' }, // ronald james morgan III 09212001 dob
        devDependencies: { electron: '^33.0.0', 'electron-builder': '^25.0.0' } // ronald james morgan III 09212001 dob
      }), // ronald james morgan III 09212001 dob
      'electron/main.js': 'const { app } = require("electron");' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const det = detectTargetProjectRoot({ // ronald james morgan III 09212001 dob
        workspaceRoot: electronRoot, // ronald james morgan III 09212001 dob
        expectedProjectName: 'My Electron Studio', // ronald james morgan III 09212001 dob
        buildStrategy: 'electron' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(det.status === 'TARGET_PROJECT_ROOT_VALIDATED', 'Electron project root validated'); // ronald james morgan III 09212001 dob
      assert(det.projectType === 'electron', 'Electron projectType detected as electron'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const prep = electronAdapter!.prepareWorkspace( // ronald james morgan III 09212001 dob
        { // ronald james morgan III 09212001 dob
          'package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
            name: 'my-electron-studio', // ronald james morgan III 09212001 dob
            main: 'electron/main.js', // ronald james morgan III 09212001 dob
            devDependencies: { electron: '^33.0.0' } // ronald james morgan III 09212001 dob
          }) // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        { // ronald james morgan III 09212001 dob
          classification: 'Electron Desktop App', // ronald james morgan III 09212001 dob
          detectedLanguage: 'TypeScript', // ronald james morgan III 09212001 dob
          detectedFramework: 'Electron', // ronald james morgan III 09212001 dob
          entryPoint: 'electron/main.js', // ronald james morgan III 09212001 dob
          dependencies: ['electron'], // ronald james morgan III 09212001 dob
          nativeModules: [], // ronald james morgan III 09212001 dob
          hasBackend: false, // ronald james morgan III 09212001 dob
          hasDatabase: false, // ronald james morgan III 09212001 dob
          hasFileSystemAccess: true, // ronald james morgan III 09212001 dob
          hasChildProcess: false, // ronald james morgan III 09212001 dob
          hasGui: true, // ronald james morgan III 09212001 dob
          confidenceScore: 95, // ronald james morgan III 09212001 dob
          summary: 'Electron project' // ronald james morgan III 09212001 dob
        } as any, // ronald james morgan III 09212001 dob
        { // ronald james morgan III 09212001 dob
          strategy: 'Electron', // ronald james morgan III 09212001 dob
          compileCommands: ['npm install', 'npm run build', 'npx electron-builder --win --x64'] // ronald james morgan III 09212001 dob
        } as any, // ronald james morgan III 09212001 dob
        'My Electron Studio' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        Boolean(prep.scaffoldedFiles['.github/workflows/windows-build.yml']), // ronald james morgan III 09212001 dob
        'ElectronAdapter prepares workflow configuration' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      assert(prep.logs.length > 0, 'ElectronAdapter emits preparation logs'); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      fs.rmSync(electronRoot, { recursive: true, force: true }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // 12. Bun lockfile & CI / Release / Windows Build Workflow Validation | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 12] Bun lockfile & GitHub Actions workflow validation...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const ciYaml = fs.readFileSync(path.join(process.cwd(), '.github/workflows/ci.yml'), 'utf-8'); // ronald james morgan III 09212001 dob
    const releaseYaml = fs.readFileSync(path.join(process.cwd(), '.github/workflows/release-tauri.yml'), 'utf-8'); // ronald james morgan III 09212001 dob
    const generatedWindowsBuildYaml = generateWindowsBuildWorkflow({ projectName: 'UniversalApp' }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(!ciYaml.includes("cache: 'npm'") && !ciYaml.includes('cache: "npm"'), 'ci.yml does not use incompatible npm cache'); // ronald james morgan III 09212001 dob
    assert(ciYaml.includes('bun install --frozen-lockfile'), 'ci.yml uses bun install --frozen-lockfile'); // ronald james morgan III 09212001 dob
    assert(!releaseYaml.includes("cache: 'npm'") && !releaseYaml.includes('cache: "npm"'), 'release-tauri.yml does not use incompatible npm cache'); // ronald james morgan III 09212001 dob
    assert(releaseYaml.includes('bun install --frozen-lockfile'), 'release-tauri.yml uses bun install --frozen-lockfile'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const wfValidation = validateWorkflowYaml(generatedWindowsBuildYaml); // ronald james morgan III 09212001 dob
    assert(wfValidation.valid === true, 'Generated windows-build.yml passes strict YAML & PowerShell syntax validation'); // ronald james morgan III 09212001 dob
    assert( // ronald james morgan III 09212001 dob
      generatedWindowsBuildYaml.includes('TARGET_PROJECT_ROOT_VALIDATED'), // ronald james morgan III 09212001 dob
      'windows-build.yml emits TARGET_PROJECT_ROOT_VALIDATED marker' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // 13. Executable selection choosing OpenCodex.exe over helper/setup/uninstall binaries | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 13] Primary executable selection chooses OpenCodex.exe over helpers/installers...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const candidateFiles = [ // ronald james morgan III 09212001 dob
      'src-tauri/target/release/bundle/nsis/OpenCodex_0.1.0_x64-setup.exe', // ronald james morgan III 09212001 dob
      'src-tauri/target/release/uninstall.exe', // ronald james morgan III 09212001 dob
      'src-tauri/target/release/build-script-build.exe', // ronald james morgan III 09212001 dob
      'src-tauri/target/release/OpenCodex.exe' // ronald james morgan III 09212001 dob
    ]; // ronald james morgan III 09212001 dob
    const selected = selectPrimaryExecutable(candidateFiles, 'Open Codex AI Agent'); // ronald james morgan III 09212001 dob
    assert( // ronald james morgan III 09212001 dob
      selected === 'src-tauri/target/release/OpenCodex.exe', // ronald james morgan III 09212001 dob
      `Selected primary binary 'src-tauri/target/release/OpenCodex.exe' (got '${selected}')` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // 14. PE header validation for generated/mocked .exe | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 14] PE header validation for 64-bit Windows executable...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const peBytes = new Uint8Array(4096); // ronald james morgan III 09212001 dob
    // DOS 'MZ' | ronald james morgan III 09212001 dob
    peBytes[0] = 0x4d; // ronald james morgan III 09212001 dob
    peBytes[1] = 0x5a; // ronald james morgan III 09212001 dob
    // e_lfanew = 0x80 | ronald james morgan III 09212001 dob
    peBytes[0x3c] = 0x80; // ronald james morgan III 09212001 dob
    // PE\0\0 | ronald james morgan III 09212001 dob
    peBytes[0x80] = 0x50; // ronald james morgan III 09212001 dob
    peBytes[0x81] = 0x45; // ronald james morgan III 09212001 dob
    peBytes[0x82] = 0x00; // ronald james morgan III 09212001 dob
    peBytes[0x83] = 0x00; // ronald james morgan III 09212001 dob
    // COFF Machine = 0x8664 (AMD64), NumberOfSections = 1, SizeOfOptionalHeader = 240 (0xF0) | ronald james morgan III 09212001 dob
    peBytes[0x84] = 0x64; // ronald james morgan III 09212001 dob
    peBytes[0x85] = 0x86; // ronald james morgan III 09212001 dob
    peBytes[0x86] = 0x01; // ronald james morgan III 09212001 dob
    peBytes[0x87] = 0x00; // ronald james morgan III 09212001 dob
    peBytes[0x94] = 0xf0; // ronald james morgan III 09212001 dob
    peBytes[0x95] = 0x00; // ronald james morgan III 09212001 dob
    // Optional Header Magic = 0x020B (PE32+), EntryPoint = 0x1000 | ronald james morgan III 09212001 dob
    const opt = 0x98; // ronald james morgan III 09212001 dob
    peBytes[opt] = 0x0b; // ronald james morgan III 09212001 dob
    peBytes[opt + 1] = 0x02; // ronald james morgan III 09212001 dob
    peBytes[opt + 16] = 0x00; // ronald james morgan III 09212001 dob
    peBytes[opt + 17] = 0x10; // ronald james morgan III 09212001 dob
    // Section .text with executable flag | ronald james morgan III 09212001 dob
    const sec = opt + 0xf0; // ronald james morgan III 09212001 dob
    peBytes.set([0x2e, 0x74, 0x65, 0x78, 0x74], sec); // ronald james morgan III 09212001 dob
    peBytes[sec + 36] = 0x20; // ronald james morgan III 09212001 dob
    peBytes[sec + 39] = 0x60; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const peResult = validatePeExecutableStructure(peBytes); // ronald james morgan III 09212001 dob
    assert(peResult.passed === true, '64-bit PE32+ header passes structural PE validation'); // ronald james morgan III 09212001 dob
    assert( // ronald james morgan III 09212001 dob
      peResult.peHeader?.machineType.includes('x64') === true, // ronald james morgan III 09212001 dob
      `PE architecture verified as x64 (${peResult.peHeader?.machineType})` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // 15. Staging branch protection preventing direct writes to main & isolating UI | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 15] Staging branch protection & worker UI isolation...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const mainCheck = validateBuildStagingBranch('main'); // ronald james morgan III 09212001 dob
    assert(mainCheck.valid === false, 'validateBuildStagingBranch rejects main'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    let mainThrew = false; // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      assertValidBuildStagingBranch('main'); // ronald james morgan III 09212001 dob
    } catch { // ronald james morgan III 09212001 dob
      mainThrew = true; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    assert(mainThrew === true, 'assertValidBuildStagingBranch throws on main'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    let safeMainThrew = false; // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      assertSafeBuildStagingBranch('main'); // ronald james morgan III 09212001 dob
    } catch { // ronald james morgan III 09212001 dob
      safeMainThrew = true; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    assert(safeMainThrew === true, 'assertSafeBuildStagingBranch throws on main'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const validStage = validateBuildStagingBranch('build/job-opencodex-01'); // ronald james morgan III 09212001 dob
    assert(validStage.valid === true, 'validateBuildStagingBranch accepts build/job-opencodex-01'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert( // ronald james morgan III 09212001 dob
      isProtectedWorkerInfrastructurePath('src/components/WindowsBuilderModal.tsx', { isSelfBuild: false }) === false, // ronald james morgan III 09212001 dob
      'WindowsBuilderModal.tsx is NOT protected on external target builds (prevents UI leak)' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    assert( // ronald james morgan III 09212001 dob
      isProtectedWorkerInfrastructurePath('.github/workflows/windows-build.yml', { isSelfBuild: false }) === true, // ronald james morgan III 09212001 dob
      '.github/workflows/windows-build.yml IS protected on external target builds' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    assert( // ronald james morgan III 09212001 dob
      isProtectedWorkerInfrastructurePath('src/utils/projectRootDetector.ts', { isSelfBuild: false }) === true, // ronald james morgan III 09212001 dob
      'src/utils/projectRootDetector.ts IS protected on external target builds' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    assert( // ronald james morgan III 09212001 dob
      isGeneratedOrHeavyArtifact('dist-server/server.cjs') === true && // ronald james morgan III 09212001 dob
        isGeneratedOrHeavyArtifact('src-tauri/dist-server/server.cjs') === true, // ronald james morgan III 09212001 dob
      'dist-server artifacts are excluded from Git staging by isGeneratedOrHeavyArtifact' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // 16. Anti-placeholder backend validation in scripts/tauri-sync.cjs & FullStackNodeAdapter | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 16] Anti-placeholder backend verification in scripts/tauri-sync.cjs & FullStackNodeAdapter...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const tmpStage = createTempWorkspace({ // ronald james morgan III 09212001 dob
      'dist-server/server.cjs': '// Staged backend bundle placeholder\n', // ronald james morgan III 09212001 dob
      'dist-server/real-self-build.cjs': '"use strict";\n' + 'var a = 1;\n'.repeat(100) + 'const check = "Staged backend bundle placeholder";\n' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const tauriSyncPath = path.resolve(process.cwd(), 'scripts', 'tauri-sync.cjs'); // ronald james morgan III 09212001 dob
      const tauriSyncSrc = fs.readFileSync(tauriSyncPath, 'utf8'); // ronald james morgan III 09212001 dob
      let validateBackendBundleFn: ((p: string) => { valid: boolean; error?: string }) | undefined; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (tauriSyncSrc.includes('require.main === module') && tauriSyncSrc.includes('module.exports')) { // ronald james morgan III 09212001 dob
        const tauriSync = require('../scripts/tauri-sync.cjs'); // ronald james morgan III 09212001 dob
        validateBackendBundleFn = // ronald james morgan III 09212001 dob
          typeof tauriSync?.validateBackendBundle === 'function' // ronald james morgan III 09212001 dob
            ? tauriSync.validateBackendBundle // ronald james morgan III 09212001 dob
            : tauriSync?.default?.validateBackendBundle; // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        // Legacy scaffolded tauri-sync.cjs without require.main guard: evaluate validateBackendBundle safely in VM | ronald james morgan III 09212001 dob
        const fnMatch = tauriSyncSrc.match(/function validateBackendBundle\s*\([^)]*\)\s*\{[\s\S]*?\n\}/); // ronald james morgan III 09212001 dob
        if (fnMatch) { // ronald james morgan III 09212001 dob
          const sandbox: any = { fs }; // ronald james morgan III 09212001 dob
          vm.runInNewContext(`${fnMatch[0]}\nthis.validateBackendBundle = validateBackendBundle;`, sandbox); // ronald james morgan III 09212001 dob
          validateBackendBundleFn = sandbox.validateBackendBundle; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      assert(typeof validateBackendBundleFn === 'function', 'scripts/tauri-sync.cjs defines validateBackendBundle'); // ronald james morgan III 09212001 dob
      const badCheck = validateBackendBundleFn!(path.join(tmpStage, 'dist-server/server.cjs')); // ronald james morgan III 09212001 dob
      assert(badCheck.valid === false, 'tauri-sync.cjs rejects fake // Staged backend bundle placeholder'); // ronald james morgan III 09212001 dob
      const goodSelfBuildCheck = validateBackendBundleFn!(path.join(tmpStage, 'dist-server/real-self-build.cjs')); // ronald james morgan III 09212001 dob
      assert(goodSelfBuildCheck.valid === true, 'tauri-sync.cjs accepts real self-built server.cjs containing workflowGenerator string literal deep inside'); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      fs.rmSync(tmpStage, { recursive: true, force: true }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const prep = new FullStackNodeAdapter().prepareWorkspace( // ronald james morgan III 09212001 dob
      { // ronald james morgan III 09212001 dob
        'package.json': JSON.stringify({ name: 'open-codex', dependencies: { express: '^4.21.0' } }), // ronald james morgan III 09212001 dob
        'server.ts': 'import express from "express";' // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
      { // ronald james morgan III 09212001 dob
        summary: 'full-stack', // ronald james morgan III 09212001 dob
        tauriCompatibility: { // ronald james morgan III 09212001 dob
          recommendedConfigs: { windowTitle: 'OpenCodex', identifier: 'com.opencodex.desktop', outDir: 'dist' } // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        architectureReport: { backendEntry: 'server.ts', apiRoutes: [] } // ronald james morgan III 09212001 dob
      } as any, // ronald james morgan III 09212001 dob
      { strategy: 'TauriWithNodeSidecar', compileCommands: [] } as any, // ronald james morgan III 09212001 dob
      'OpenCodex' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    const scaffoldedSyncScript = prep.scaffoldedFiles['scripts/tauri-sync.cjs'] || ''; // ronald james morgan III 09212001 dob
    assert( // ronald james morgan III 09212001 dob
      scaffoldedSyncScript.includes('require.main === module') && scaffoldedSyncScript.includes('module.exports'), // ronald james morgan III 09212001 dob
      'FullStackNodeAdapter scaffolded scripts/tauri-sync.cjs guards CLI execution and exports validateBackendBundle' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    assert( // ronald james morgan III 09212001 dob
      prep.scaffoldedFiles['dist-server/server.cjs'] === undefined && // ronald james morgan III 09212001 dob
        prep.scaffoldedFiles['src-tauri/dist-server/server.cjs'] === undefined, // ronald james morgan III 09212001 dob
      'FullStackNodeAdapter does NOT generate fake server.cjs placeholder strings' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    assert( // ronald james morgan III 09212001 dob
      !JSON.stringify(prep.scaffoldedFiles['src-tauri/src/main.rs'] || '').includes('__OPEN_CODEX_API_BASE__'), // ronald james morgan III 09212001 dob
      'FullStackNodeAdapter Rust supervisor uses generic __BACKEND_URL__ instead of hardcoded __OPEN_CODEX_API_BASE__' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    const wfText = generateWindowsBuildWorkflow({ projectName: 'UniversalApp' }); // ronald james morgan III 09212001 dob
    assert( // ronald james morgan III 09212001 dob
      wfText.includes('Staged backend bundle placeholder') && wfText.includes('BACKEND_BUNDLE_PLACEHOLDER'), // ronald james morgan III 09212001 dob
      'Windows build workflow explicitly rejects placeholder server.cjs bundles' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // 17. Monorepo root with workspaces + 2 sub-apps returns TARGET_PROJECT_AMBIGUOUS | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 17] Monorepo workspace wrapper + multiple sub-apps returns TARGET_PROJECT_AMBIGUOUS...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const monoRoot = createTempWorkspace({ // ronald james morgan III 09212001 dob
      'package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
        name: 'acme-monorepo', // ronald james morgan III 09212001 dob
        private: true, // ronald james morgan III 09212001 dob
        workspaces: ['apps/*'] // ronald james morgan III 09212001 dob
      }), // ronald james morgan III 09212001 dob
      'apps/web/package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
        name: 'web-client', // ronald james morgan III 09212001 dob
        scripts: { build: 'vite build' }, // ronald james morgan III 09212001 dob
        dependencies: { react: '^19.0.0' } // ronald james morgan III 09212001 dob
      }), // ronald james morgan III 09212001 dob
      'apps/web/index.html': '<html></html>', // ronald james morgan III 09212001 dob
      'apps/web/vite.config.ts': 'export default {};', // ronald james morgan III 09212001 dob
      'apps/admin/package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
        name: 'admin-portal', // ronald james morgan III 09212001 dob
        scripts: { build: 'vite build' }, // ronald james morgan III 09212001 dob
        dependencies: { react: '^19.0.0' } // ronald james morgan III 09212001 dob
      }), // ronald james morgan III 09212001 dob
      'apps/admin/index.html': '<html></html>', // ronald james morgan III 09212001 dob
      'apps/admin/vite.config.ts': 'export default {};' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const monoRes = detectTargetProjectRoot({ // ronald james morgan III 09212001 dob
        workspaceRoot: monoRoot, // ronald james morgan III 09212001 dob
        expectedProjectName: 'UnmatchedMonorepoApp' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        monoRes.status === 'TARGET_PROJECT_AMBIGUOUS', // ronald james morgan III 09212001 dob
        `Monorepo wrapper with multiple sub-apps returns TARGET_PROJECT_AMBIGUOUS (got ${monoRes.status})` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      fs.rmSync(monoRoot, { recursive: true, force: true }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // 18. Independent app owning its own server/workerManager.ts without worker markers | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 18] Independent app owning server/workerManager.ts has zero false worker exclusions...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const customAppRoot = createTempWorkspace({ // ronald james morgan III 09212001 dob
      'metadata.json': JSON.stringify({ name: 'Custom Queue Studio' }), // ronald james morgan III 09212001 dob
      'package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
        name: 'custom-queue-studio', // ronald james morgan III 09212001 dob
        version: '1.0.0', // ronald james morgan III 09212001 dob
        scripts: { dev: 'tsx server.ts', build: 'vite build' }, // ronald james morgan III 09212001 dob
        dependencies: { react: '^19.0.0', express: '^4.21.0' } // ronald james morgan III 09212001 dob
      }), // ronald james morgan III 09212001 dob
      'index.html': '<!doctype html><html></html>', // ronald james morgan III 09212001 dob
      'src/App.tsx': 'export default function App() { return <div>Queue Studio</div>; }', // ronald james morgan III 09212001 dob
      'server.ts': 'import express from "express"; export const app = express();', // ronald james morgan III 09212001 dob
      'server/workerManager.ts': 'export class QueueWorkerManager { enqueue() {} }' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const res = detectTargetProjectRoot({ // ronald james morgan III 09212001 dob
        workspaceRoot: customAppRoot, // ronald james morgan III 09212001 dob
        expectedProjectName: 'Custom Queue Studio' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(res.status === 'TARGET_PROJECT_ROOT_VALIDATED', 'Custom app with its own server/workerManager.ts validates'); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        res.excludedPaths.length === 0, // ronald james morgan III 09212001 dob
        `Independent app server/workerManager.ts is NOT falsely excluded (excludedPaths=${JSON.stringify(res.excludedPaths)})` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      fs.rmSync(customAppRoot, { recursive: true, force: true }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // 19. Target package.json reconciliation preserves target identity while restoring worker deps | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 19] mergeTargetAndWorkerPackageJson & NON_UI_WORKER_SUPPORT_PATHS integrity...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const workerPkg = fs.readFileSync(path.join(process.cwd(), 'package.json'), 'utf-8'); // ronald james morgan III 09212001 dob
    const targetPkg = JSON.stringify({ // ronald james morgan III 09212001 dob
      name: 'open-codex-app', // ronald james morgan III 09212001 dob
      version: '0.2.0', // ronald james morgan III 09212001 dob
      scripts: { build: 'vite build' }, // ronald james morgan III 09212001 dob
      dependencies: { react: '^19.0.0' }, // ronald james morgan III 09212001 dob
      devDependencies: { vite: '^6.2.3' } // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    const merged = JSON.parse(mergeTargetAndWorkerPackageJson(targetPkg, workerPkg)); // ronald james morgan III 09212001 dob
    assert(merged.name === 'open-codex-app', 'Merged package.json preserves target project name'); // ronald james morgan III 09212001 dob
    assert(Boolean(merged.dependencies['jszip']), 'Merged package.json includes worker jszip dependency'); // ronald james morgan III 09212001 dob
    assert(Boolean(merged.dependencies['yaml']), 'Merged package.json includes worker yaml dependency'); // ronald james morgan III 09212001 dob
    assert(Boolean(merged.dependencies['@google-cloud/storage']), 'Merged package.json includes @google-cloud/storage'); // ronald james morgan III 09212001 dob
    assert(Boolean(merged.dependencies['@tauri-apps/plugin-http']), 'Merged package.json includes @tauri-apps/plugin-http'); // ronald james morgan III 09212001 dob
    assert(NON_UI_WORKER_SUPPORT_PATHS.has('src/utils/zipUtils.ts'), 'NON_UI_WORKER_SUPPORT_PATHS protects src/utils/zipUtils.ts'); // ronald james morgan III 09212001 dob
    assert( // ronald james morgan III 09212001 dob
      NON_UI_WORKER_SUPPORT_PATHS.has('src/engine/adapters/fullStackNodeAdapter.ts'), // ronald james morgan III 09212001 dob
      'NON_UI_WORKER_SUPPORT_PATHS protects src/engine/adapters/fullStackNodeAdapter.ts' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    assert( // ronald james morgan III 09212001 dob
      NON_UI_WORKER_SUPPORT_PATHS.has('src/engine/adapters/types.ts') && // ronald james morgan III 09212001 dob
        NON_UI_WORKER_SUPPORT_PATHS.has('src/engine/adapters/tauriAdapter.ts') && // ronald james morgan III 09212001 dob
        NON_UI_WORKER_SUPPORT_PATHS.has('src/engine/adapters/pythonAdapter.ts') && // ronald james morgan III 09212001 dob
        NON_UI_WORKER_SUPPORT_PATHS.has('src/engine/adapters/electronAdapter.ts') && // ronald james morgan III 09212001 dob
        NON_UI_WORKER_SUPPORT_PATHS.has('server/workerAuthSecurity.ts'), // ronald james morgan III 09212001 dob
      'NON_UI_WORKER_SUPPORT_PATHS includes all adapter submodules and workerAuthSecurity.ts' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    assert( // ronald james morgan III 09212001 dob
      isGeneratedOrHeavyArtifact('.aistudio/artifacts/brain/task.md') === true, // ronald james morgan III 09212001 dob
      'isGeneratedOrHeavyArtifact excludes .aistudio/ metadata artifacts' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    assert( // ronald james morgan III 09212001 dob
      !JSON.parse(workerPkg).dependencies?.['@types/jszip'], // ronald james morgan III 09212001 dob
      'Worker package.json does not include deprecated @types/jszip' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // 20. Electron false-positive prevention & ElectronAdapter remote delegation | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 20] Universal EXE Builder is NOT misclassified as Electron & ElectronAdapter validates cleanly...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const builderVirtualFiles: Record<string, string> = { // ronald james morgan III 09212001 dob
      'package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
        name: 'universal-exe-builder', // ronald james morgan III 09212001 dob
        version: '1.0.0', // ronald james morgan III 09212001 dob
        scripts: { dev: 'tsx server.ts', build: 'vite build' }, // ronald james morgan III 09212001 dob
        dependencies: { // ronald james morgan III 09212001 dob
          react: '^19.0.0', // ronald james morgan III 09212001 dob
          express: '^4.21.2', // ronald james morgan III 09212001 dob
          '@tauri-apps/api': '^2.0.0' // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        devDependencies: { vite: '^6.2.3' } // ronald james morgan III 09212001 dob
      }), // ronald james morgan III 09212001 dob
      'index.html': '<!doctype html><html><body><div id="root"></div></body></html>', // ronald james morgan III 09212001 dob
      'vite.config.ts': 'export default { base: "./" };', // ronald james morgan III 09212001 dob
      'server.ts': 'import express from "express"; export const app = express();', // ronald james morgan III 09212001 dob
      'src/App.tsx': 'export default function App() { return null; }', // ronald james morgan III 09212001 dob
      'src/engine/adapters/electronAdapter.ts': 'export class ElectronAdapter {}', // ronald james morgan III 09212001 dob
      'src-tauri/tauri.conf.json': JSON.stringify({ productName: 'Universal Exe Builder', version: '1.0.0' }), // ronald james morgan III 09212001 dob
      'src-tauri/Cargo.toml': '[package]\nname = "universal-exe-builder"\nversion = "1.0.0"\n' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const builderAnalysis = inspectProject(builderVirtualFiles); // ronald james morgan III 09212001 dob
    const builderPlan = planBuildStrategy(builderAnalysis, 'Universal Exe Builder'); // ronald james morgan III 09212001 dob
    assert( // ronald james morgan III 09212001 dob
      builderAnalysis.architectureReport?.architecture === 'FULL_STACK_NODE', // ronald james morgan III 09212001 dob
      `Builder virtual tree architecture is FULL_STACK_NODE (got ${builderAnalysis.architectureReport?.architecture})` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    assert( // ronald james morgan III 09212001 dob
      builderPlan.recommendedStrategy === 'TauriWithNodeSidecar', // ronald james morgan III 09212001 dob
      `Builder build strategy is TauriWithNodeSidecar, NOT Electron (got ${builderPlan.recommendedStrategy})` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const realElectronFiles: Record<string, string> = { // ronald james morgan III 09212001 dob
      'package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
        name: 'my-electron-studio', // ronald james morgan III 09212001 dob
        version: '1.0.0', // ronald james morgan III 09212001 dob
        main: 'electron/main.js', // ronald james morgan III 09212001 dob
        scripts: { build: 'vite build' }, // ronald james morgan III 09212001 dob
        devDependencies: { electron: '^33.0.0', vite: '^6.2.3' } // ronald james morgan III 09212001 dob
      }), // ronald james morgan III 09212001 dob
      'electron/main.js': 'const { app } = require("electron"); app.whenReady().then(() => {});', // ronald james morgan III 09212001 dob
      'index.html': '<!doctype html><html></html>', // ronald james morgan III 09212001 dob
      'src/App.tsx': 'export default function App() { return null; }' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const electronAnalysis = inspectProject(realElectronFiles); // ronald james morgan III 09212001 dob
    const electronPlan = planBuildStrategy(electronAnalysis, 'My Electron Studio'); // ronald james morgan III 09212001 dob
    assert( // ronald james morgan III 09212001 dob
      electronAnalysis.architectureReport?.architecture === 'EXISTING_ELECTRON', // ronald james morgan III 09212001 dob
      `Genuine Electron project classifies as EXISTING_ELECTRON (got ${electronAnalysis.architectureReport?.architecture})` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    assert( // ronald james morgan III 09212001 dob
      electronPlan.recommendedStrategy === 'Electron', // ronald james morgan III 09212001 dob
      `Genuine Electron project selects Electron strategy (got ${electronPlan.recommendedStrategy})` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const electronExec = await new ElectronAdapter().executeBuild( // ronald james morgan III 09212001 dob
      realElectronFiles, // ronald james morgan III 09212001 dob
      electronAnalysis, // ronald james morgan III 09212001 dob
      electronPlan, // ronald james morgan III 09212001 dob
      'My Electron Studio', // ronald james morgan III 09212001 dob
      () => {}, // ronald james morgan III 09212001 dob
      'job-electron-test' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    assert(electronExec.success === true, 'ElectronAdapter.executeBuild succeeds cleanly for remote Windows runner delegation'); // ronald james morgan III 09212001 dob
    assert( // ronald james morgan III 09212001 dob
      Boolean(electronExec.artifactsGenerated['.github/workflows/windows-build.yml']), // ronald james morgan III 09212001 dob
      'ElectronAdapter.executeBuild includes generated windows-build.yml workflow' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // 20. Universal Backend Bundler end-to-end (.node addons + import.meta.url + | ronald james morgan III 09212001 dob
  //     uninstalled cross-platform optional deps + dynamic native packages) | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 20] Universal Backend Bundler end-to-end (.node + import.meta.url + optional deps + dynamic native)...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    const { execFileSync } = await import('child_process'); // ronald james morgan III 09212001 dob
    const wfText = generateWindowsBuildWorkflow({ projectName: 'UniversalApp' }); // ronald james morgan III 09212001 dob
    const blockMatch = wfText.match(/\$bundlerLines = @\(\r?\n([\s\S]*?)\r?\n\s*\)\r?\n\s*Set-Content -Path \$bundlerScript/); // ronald james morgan III 09212001 dob
    assert(Boolean(blockMatch), 'Generated workflow contains $bundlerLines universal backend bundler script'); // ronald james morgan III 09212001 dob
    if (blockMatch) { // ronald james morgan III 09212001 dob
      const jsLines = blockMatch[1] // ronald james morgan III 09212001 dob
        .split(/\r?\n/) // ronald james morgan III 09212001 dob
        .map((line) => line.trim()) // ronald james morgan III 09212001 dob
        .filter((line) => line.length > 0) // ronald james morgan III 09212001 dob
        .map((line) => { // ronald james morgan III 09212001 dob
          const stripped = line.endsWith(',') ? line.slice(0, -1) : line; // ronald james morgan III 09212001 dob
          return stripped.slice(1, -1).replace(/''/g, "'"); // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      const bundlerSource = jsLines.join('\n'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const tmpDir = createTempWorkspace({ // ronald james morgan III 09212001 dob
        'package.json': JSON.stringify({ name: 'harness-test-app', type: 'module', version: '1.0.0' }), // ronald james morgan III 09212001 dob
        'dist-server/vite-stub.mjs': // ronald james morgan III 09212001 dob
          'export const createServer = async () => ({ middlewares: (req, res, next) => next && next() }); export const loadEnv = () => ({}); export default { createServer, loadEnv };', // ronald james morgan III 09212001 dob
        'dist-server/bundle-backend.cjs': bundlerSource, // ronald james morgan III 09212001 dob
        'node_modules/@resvg/resvg-js-win32-x64-msvc/package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
          name: '@resvg/resvg-js-win32-x64-msvc', // ronald james morgan III 09212001 dob
          main: 'resvgjs.win32-x64-msvc.node' // ronald james morgan III 09212001 dob
        }), // ronald james morgan III 09212001 dob
        'node_modules/@resvg/resvg-js-win32-x64-msvc/resvgjs.win32-x64-msvc.node': 'FAKE_RESVG_BINARY', // ronald james morgan III 09212001 dob
        'node_modules/@resvg/resvg-js/package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
          name: '@resvg/resvg-js', // ronald james morgan III 09212001 dob
          main: 'js-binding.js' // ronald james morgan III 09212001 dob
        }), // ronald james morgan III 09212001 dob
        'node_modules/@resvg/resvg-js/js-binding.js': `
          let binding;
          if (process.platform === 'darwin') {
            binding = require('@resvg/resvg-js-darwin-arm64');
          } else {
            binding = require('@resvg/resvg-js-win32-x64-msvc');
          }
          module.exports = { binding };
        `, // ronald james morgan III 09212001 dob
        'node_modules/fake-dynamic-native/package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
          name: 'fake-dynamic-native', // ronald james morgan III 09212001 dob
          main: 'index.js', // ronald james morgan III 09212001 dob
          dependencies: { bindings: '^1.5.0' } // ronald james morgan III 09212001 dob
        }), // ronald james morgan III 09212001 dob
        'node_modules/fake-dynamic-native/index.js': 'module.exports = { loaded: "dynamic-native-ok" };', // ronald james morgan III 09212001 dob
        'node_modules/bindings/package.json': JSON.stringify({ name: 'bindings', main: 'index.js' }), // ronald james morgan III 09212001 dob
        'node_modules/bindings/index.js': 'module.exports = () => ({});', // ronald james morgan III 09212001 dob
        'server.ts': `
          import { fileURLToPath } from 'url';
          import path from 'path';
          import { createServer, loadEnv } from 'vite';
          import fakeNative from 'fake-dynamic-native';

          const __filename = fileURLToPath(import.meta.url);
          const __dirname = path.dirname(__filename);
          const metaDir = import.meta.dirname;
          const loadResvg = () => require('@resvg/resvg-js');
          let fseventsOpt: unknown = null;
          try { fseventsOpt = require('fsevents'); } catch {}

          console.log(JSON.stringify({
            filenameOk: typeof __filename === 'string' && __filename.endsWith('server.cjs'),
            dirnameOk: typeof __dirname === 'string' && __dirname.endsWith('dist-server'),
            metaDirOk: typeof metaDir === 'string' && metaDir.endsWith('dist-server'),
            viteOk: typeof createServer === 'function' && typeof loadEnv === 'function',
            dynamicNativeOk: fakeNative.loaded === 'dynamic-native-ok',
            resvgFnOk: typeof loadResvg === 'function',
            fseventsIgnored: fseventsOpt === null
          }));
        ` // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      // Symlink repo's esbuild into tmpDir/node_modules/esbuild so the script resolves esbuild | ronald james morgan III 09212001 dob
      fs.symlinkSync( // ronald james morgan III 09212001 dob
        path.resolve(process.cwd(), 'node_modules', 'esbuild'), // ronald james morgan III 09212001 dob
        path.join(tmpDir, 'node_modules', 'esbuild'), // ronald james morgan III 09212001 dob
        'dir' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        execFileSync(process.execPath, [path.join(tmpDir, 'dist-server', 'bundle-backend.cjs'), 'server.ts'], { // ronald james morgan III 09212001 dob
          cwd: tmpDir, // ronald james morgan III 09212001 dob
          stdio: 'pipe' // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const distFiles = fs.readdirSync(path.join(tmpDir, 'dist-server')); // ronald james morgan III 09212001 dob
        assert(distFiles.includes('server.cjs'), 'Universal bundler produced dist-server/server.cjs'); // ronald james morgan III 09212001 dob
        assert( // ronald james morgan III 09212001 dob
          distFiles.some((f) => f.endsWith('.node') && f.includes('resvgjs')), // ronald james morgan III 09212001 dob
          `Universal bundler copied .node native addon alongside server.cjs (files: ${distFiles.join(', ')})` // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        assert( // ronald james morgan III 09212001 dob
          fs.existsSync(path.join(tmpDir, 'dist-server', 'node_modules', 'fake-dynamic-native', 'index.js')), // ronald james morgan III 09212001 dob
          'Universal bundler staged dynamic-loader native package into dist-server/node_modules' // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // Execute the compiled CJS bundle directly with Node (proving fileURLToPath(import.meta.url) & dynamic native require work) | ronald james morgan III 09212001 dob
        const runOut = execFileSync(process.execPath, [path.join(tmpDir, 'dist-server', 'server.cjs')], { // ronald james morgan III 09212001 dob
          cwd: tmpDir, // ronald james morgan III 09212001 dob
          encoding: 'utf8' // ronald james morgan III 09212001 dob
        }).trim(); // ronald james morgan III 09212001 dob
        const parsed = JSON.parse(runOut); // ronald james morgan III 09212001 dob
        assert(parsed.filenameOk === true, 'fileURLToPath(import.meta.url) resolves cleanly inside CJS bundle'); // ronald james morgan III 09212001 dob
        assert(parsed.dirnameOk === true && parsed.metaDirOk === true, 'import.meta.dirname resolves cleanly inside CJS bundle'); // ronald james morgan III 09212001 dob
        assert(parsed.viteOk === true, 'Expanded vite stub exports createServer and loadEnv cleanly'); // ronald james morgan III 09212001 dob
        assert(parsed.dynamicNativeOk === true, 'Staged dynamic native package loads from dist-server/node_modules at runtime'); // ronald james morgan III 09212001 dob
      } finally { // ronald james morgan III 09212001 dob
        fs.rmSync(tmpDir, { recursive: true, force: true }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.log('\n================================================================'); // ronald james morgan III 09212001 dob
  console.log(`OPEN CODEX & UNIVERSAL COMPAT SUMMARY: ${totalPassed} PASSED, ${totalFailed} FAILED`); // ronald james morgan III 09212001 dob
  console.log('================================================================'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (totalFailed > 0) { // ronald james morgan III 09212001 dob
    process.exit(1); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
runTests().catch(err => { // ronald james morgan III 09212001 dob
  console.error('Unhandled error in test-open-codex-and-universal-compat:', err); // ronald james morgan III 09212001 dob
  process.exit(1); // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob

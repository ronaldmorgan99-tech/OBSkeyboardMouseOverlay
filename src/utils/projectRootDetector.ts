import fs from 'fs'; // ronald james morgan III 09212001 dob
import path from 'path'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export type ProjectRootStatus = // ronald james morgan III 09212001 dob
  | 'TARGET_PROJECT_ROOT_VALIDATED' // ronald james morgan III 09212001 dob
  | 'TARGET_PROJECT_NOT_FOUND' // ronald james morgan III 09212001 dob
  | 'TARGET_PROJECT_AMBIGUOUS'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface ApplicationIdentityInfo { // ronald james morgan III 09212001 dob
  name: string; // ronald james morgan III 09212001 dob
  source: 'tauri.conf.json' | 'Cargo.toml' | 'metadata.json' | 'package.json' | 'python' | 'directory'; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface ProjectRootDiagnostics { // ronald james morgan III 09212001 dob
  requestedIdentity: string; // ronald james morgan III 09212001 dob
  detectedFramework: string; // ronald james morgan III 09212001 dob
  buildStrategy: string; // ronald james morgan III 09212001 dob
  selectedRoot: string; // ronald james morgan III 09212001 dob
  packageJsonFound: boolean; // ronald james morgan III 09212001 dob
  tauriConfigFound: boolean; // ronald james morgan III 09212001 dob
  rootValidation: 'PASS' | 'FAIL'; // ronald james morgan III 09212001 dob
  rejectedCandidates?: string[]; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface ProjectRootDetectionResult { // ronald james morgan III 09212001 dob
  status: ProjectRootStatus; // ronald james morgan III 09212001 dob
  success: boolean; // ronald james morgan III 09212001 dob
  rootPath: string; // ronald james morgan III 09212001 dob
  selectedRoot: string; // ronald james morgan III 09212001 dob
  targetProjectDir: string; // ronald james morgan III 09212001 dob
  relativePath: string; // ronald james morgan III 09212001 dob
  framework: 'tauri' | 'electron' | 'react-vite' | 'node' | 'python' | 'unknown'; // ronald james morgan III 09212001 dob
  projectType: 'tauri' | 'electron' | 'react-vite' | 'node' | 'python' | 'unknown'; // ronald james morgan III 09212001 dob
  detectedFramework: string; // ronald james morgan III 09212001 dob
  packageManager: 'npm' | 'pnpm' | 'yarn' | 'bun' | 'pip' | 'cargo' | 'unknown'; // ronald james morgan III 09212001 dob
  lockfile: string | null; // ronald james morgan III 09212001 dob
  manifestPath: string | null; // ronald james morgan III 09212001 dob
  tauriConfPath: string | null; // ronald james morgan III 09212001 dob
  cargoTomlPath: string | null; // ronald james morgan III 09212001 dob
  packageJsonExists: boolean; // ronald james morgan III 09212001 dob
  tauriConfigFound: boolean; // ronald james morgan III 09212001 dob
  isTauri: boolean; // ronald james morgan III 09212001 dob
  isPython: boolean; // ronald james morgan III 09212001 dob
  score: number; // ronald james morgan III 09212001 dob
  reasons: string[]; // ronald james morgan III 09212001 dob
  excludedPaths: string[]; // ronald james morgan III 09212001 dob
  rejectedCandidates?: string[]; // ronald james morgan III 09212001 dob
  diagnostics: ProjectRootDiagnostics; // ronald james morgan III 09212001 dob
  isValid: boolean; // ronald james morgan III 09212001 dob
  error?: string; // ronald james morgan III 09212001 dob
  applicationIdentity?: ApplicationIdentityInfo; // ronald james morgan III 09212001 dob
  ambiguousCandidates?: string[]; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface ProjectRootDetectionOptions { // ronald james morgan III 09212001 dob
  projectName?: string; // ronald james morgan III 09212001 dob
  expectedProjectName?: string; // ronald james morgan III 09212001 dob
  targetProjectPath?: string; // ronald james morgan III 09212001 dob
  buildStrategy?: string; // ronald james morgan III 09212001 dob
  allowSelfBuild?: boolean; // ronald james morgan III 09212001 dob
  maxDepth?: number; // ronald james morgan III 09212001 dob
  files?: string[] | Record<string, string>; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
const IGNORED_DIRS = new Set([ // ronald james morgan III 09212001 dob
  '.git', // ronald james morgan III 09212001 dob
  'node_modules', // ronald james morgan III 09212001 dob
  'dist', // ronald james morgan III 09212001 dob
  'build', // ronald james morgan III 09212001 dob
  'out', // ronald james morgan III 09212001 dob
  'target', // ronald james morgan III 09212001 dob
  '.next', // ronald james morgan III 09212001 dob
  '.nuxt', // ronald james morgan III 09212001 dob
  '.svelte-kit', // ronald james morgan III 09212001 dob
  'coverage', // ronald james morgan III 09212001 dob
  '.turbo', // ronald james morgan III 09212001 dob
  '.vercel', // ronald james morgan III 09212001 dob
  '.cache', // ronald james morgan III 09212001 dob
  '__pycache__', // ronald james morgan III 09212001 dob
  'venv', // ronald james morgan III 09212001 dob
  '.venv', // ronald james morgan III 09212001 dob
  'artifacts', // ronald james morgan III 09212001 dob
  'release', // ronald james morgan III 09212001 dob
  'server', // ronald james morgan III 09212001 dob
  'scripts', // ronald james morgan III 09212001 dob
  'tests', // ronald james morgan III 09212001 dob
  '.github' // ronald james morgan III 09212001 dob
]); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
const BUILDER_UI_SIGNATURES = [ // ronald james morgan III 09212001 dob
  'src/components/WindowsBuilderModal.tsx', // ronald james morgan III 09212001 dob
  'src/components/tabs/AiDiagnosisTab.tsx' // ronald james morgan III 09212001 dob
]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
const WORKER_BACKEND_SIGNATURES = [ // ronald james morgan III 09212001 dob
  'server/workerManager.ts', // ronald james morgan III 09212001 dob
  'server/executionEngine.ts', // ronald james morgan III 09212001 dob
  'server/gitHubRepoSync.ts', // ronald james morgan III 09212001 dob
  'src/utils/workflowGenerator.ts' // ronald james morgan III 09212001 dob
]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Promotes a `src-tauri` directory selection to its parent application root if the parent ronald james morgan III 09212001 dob
 * directory contains `package.json`. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function promoteIfSrcTauri(candidateDir: string): { // ronald james morgan III 09212001 dob
  promoted: boolean; // ronald james morgan III 09212001 dob
  resolvedPath: string; // ronald james morgan III 09212001 dob
  originalPath: string; // ronald james morgan III 09212001 dob
} { // ronald james morgan III 09212001 dob
  const absCandidate = path.resolve(candidateDir); // ronald james morgan III 09212001 dob
  if (path.basename(absCandidate) === 'src-tauri') { // ronald james morgan III 09212001 dob
    const parentDir = path.dirname(absCandidate); // ronald james morgan III 09212001 dob
    const parentPkg = path.join(parentDir, 'package.json'); // ronald james morgan III 09212001 dob
    if (fs.existsSync(parentPkg) && fs.statSync(parentPkg).isFile()) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        promoted: true, // ronald james morgan III 09212001 dob
        resolvedPath: parentDir, // ronald james morgan III 09212001 dob
        originalPath: absCandidate // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    promoted: false, // ronald james morgan III 09212001 dob
    resolvedPath: absCandidate, // ronald james morgan III 09212001 dob
    originalPath: absCandidate // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Formats structured root-detection diagnostics for build logs and test reports. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function formatProjectRootDiagnostics(diag: ProjectRootDiagnostics): string { // ronald james morgan III 09212001 dob
  const lines = [ // ronald james morgan III 09212001 dob
    `Requested project identity: ${diag.requestedIdentity}`, // ronald james morgan III 09212001 dob
    `Detected framework:         ${diag.detectedFramework}`, // ronald james morgan III 09212001 dob
    `Build strategy:             ${diag.buildStrategy}`, // ronald james morgan III 09212001 dob
    `Selected project root:      ${diag.selectedRoot}`, // ronald james morgan III 09212001 dob
    `package.json found:         ${diag.packageJsonFound}`, // ronald james morgan III 09212001 dob
    `Tauri configuration found:  ${diag.tauriConfigFound}`, // ronald james morgan III 09212001 dob
    `Root validation:            ${diag.rootValidation}` // ronald james morgan III 09212001 dob
  ]; // ronald james morgan III 09212001 dob
  if (diag.rejectedCandidates && diag.rejectedCandidates.length > 0) { // ronald james morgan III 09212001 dob
    for (const rej of diag.rejectedCandidates) { // ronald james morgan III 09212001 dob
      lines.push(`Rejected candidate:         ${rej}`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return lines.join('\n'); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function mapFrameworkDisplayLabel( // ronald james morgan III 09212001 dob
  framework: ProjectRootDetectionResult['framework'] // ronald james morgan III 09212001 dob
): string { // ronald james morgan III 09212001 dob
  switch (framework) { // ronald james morgan III 09212001 dob
    case 'tauri': // ronald james morgan III 09212001 dob
      return 'Tauri Desktop App'; // ronald james morgan III 09212001 dob
    case 'electron': // ronald james morgan III 09212001 dob
      return 'Electron Desktop App'; // ronald james morgan III 09212001 dob
    case 'python': // ronald james morgan III 09212001 dob
      return 'Python Application'; // ronald james morgan III 09212001 dob
    case 'react-vite': // ronald james morgan III 09212001 dob
      return 'Vite Web Application'; // ronald james morgan III 09212001 dob
    case 'node': // ronald james morgan III 09212001 dob
      return 'Node.js Application'; // ronald james morgan III 09212001 dob
    default: // ronald james morgan III 09212001 dob
      return 'Unknown'; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function isBuilderIdentityName(name?: string | null): boolean { // ronald james morgan III 09212001 dob
  if (!name) return false; // ronald james morgan III 09212001 dob
  const norm = name.toLowerCase().replace(/[^a-z0-9]/g, ''); // ronald james morgan III 09212001 dob
  return ( // ronald james morgan III 09212001 dob
    norm === 'universalexebuilder' || // ronald james morgan III 09212001 dob
    norm === 'windowsbuildworker' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function isGenericTemplateName(name?: string | null): boolean { // ronald james morgan III 09212001 dob
  if (!name) return true; // ronald james morgan III 09212001 dob
  const norm = name.toLowerCase().replace(/[^a-z0-9]/g, ''); // ronald james morgan III 09212001 dob
  return ( // ronald james morgan III 09212001 dob
    norm === 'reactexample' || // ronald james morgan III 09212001 dob
    norm === 'myapp' || // ronald james morgan III 09212001 dob
    norm === 'viteproject' || // ronald james morgan III 09212001 dob
    norm === 'app' || // ronald james morgan III 09212001 dob
    norm === 'desktopapp' || // ronald james morgan III 09212001 dob
    norm === 'universalapp' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
interface DirectoryInspectionContext { // ronald james morgan III 09212001 dob
  hasFile: (relPath: string) => boolean; // ronald james morgan III 09212001 dob
  readText: (relPath: string) => string | null; // ronald james morgan III 09212001 dob
  readJson: (relPath: string) => any | null; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function createFilesystemContext(dirPath: string): DirectoryInspectionContext { // ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    hasFile(relPath: string): boolean { // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const full = path.join(dirPath, relPath); // ronald james morgan III 09212001 dob
        return fs.existsSync(full) && fs.statSync(full).isFile(); // ronald james morgan III 09212001 dob
      } catch { // ronald james morgan III 09212001 dob
        return false; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    readText(relPath: string): string | null { // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const full = path.join(dirPath, relPath); // ronald james morgan III 09212001 dob
        if (!fs.existsSync(full) || !fs.statSync(full).isFile()) return null; // ronald james morgan III 09212001 dob
        return fs.readFileSync(full, 'utf-8'); // ronald james morgan III 09212001 dob
      } catch { // ronald james morgan III 09212001 dob
        return null; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    readJson(relPath: string): any | null { // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const raw = this.readText(relPath); // ronald james morgan III 09212001 dob
        if (!raw) return null; // ronald james morgan III 09212001 dob
        return JSON.parse(raw); // ronald james morgan III 09212001 dob
      } catch { // ronald james morgan III 09212001 dob
        return null; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function extractCargoPackageName(cargoTomlText: string | null): string | null { // ronald james morgan III 09212001 dob
  if (!cargoTomlText) return null; // ronald james morgan III 09212001 dob
  const pkgMatch = cargoTomlText.match(/\[package\][^\[]*?name\s*=\s*["']([^"']+)["']/s); // ronald james morgan III 09212001 dob
  if (pkgMatch && pkgMatch[1]) return pkgMatch[1].trim(); // ronald james morgan III 09212001 dob
  const fallbackMatch = cargoTomlText.match(/^\s*name\s*=\s*["']([^"']+)["']/m); // ronald james morgan III 09212001 dob
  return fallbackMatch && fallbackMatch[1] ? fallbackMatch[1].trim() : null; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function inspectManifestIdentity(ctx: DirectoryInspectionContext): { // ronald james morgan III 09212001 dob
  hasValidManifest: boolean; // ronald james morgan III 09212001 dob
  hasBuilderUi: boolean; // ronald james morgan III 09212001 dob
  isExplicitBuilderIdentity: boolean; // ronald james morgan III 09212001 dob
  hasNonBuilderTargetIdentity: boolean; // ronald james morgan III 09212001 dob
  applicationIdentity?: ApplicationIdentityInfo; // ronald james morgan III 09212001 dob
  pkgName: string; // ronald james morgan III 09212001 dob
  tauriProductName: string; // ronald james morgan III 09212001 dob
  cargoPackageName: string; // ronald james morgan III 09212001 dob
  metadataName: string; // ronald james morgan III 09212001 dob
} { // ronald james morgan III 09212001 dob
  const hasBuilderUi = BUILDER_UI_SIGNATURES.some(sig => ctx.hasFile(sig)); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const pkgJson = ctx.readJson('package.json'); // ronald james morgan III 09212001 dob
  const pkgName = typeof pkgJson?.name === 'string' ? pkgJson.name.trim() : ''; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const tauriConf = ctx.readJson('src-tauri/tauri.conf.json') || ctx.readJson('tauri.conf.json'); // ronald james morgan III 09212001 dob
  const tauriProductName = // ronald james morgan III 09212001 dob
    (typeof tauriConf?.productName === 'string' && tauriConf.productName.trim()) || // ronald james morgan III 09212001 dob
    (typeof tauriConf?.package?.productName === 'string' && tauriConf.package.productName.trim()) || // ronald james morgan III 09212001 dob
    ''; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const cargoTomlText = ctx.readText('src-tauri/Cargo.toml') || ctx.readText('Cargo.toml'); // ronald james morgan III 09212001 dob
  const cargoPackageName = extractCargoPackageName(cargoTomlText) || ''; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const metadataJson = ctx.readJson('metadata.json'); // ronald james morgan III 09212001 dob
  const metadataName = typeof metadataJson?.name === 'string' ? metadataJson.name.trim() : ''; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const hasPackageJson = ctx.hasFile('package.json'); // ronald james morgan III 09212001 dob
  const hasTauriConf = ctx.hasFile('src-tauri/tauri.conf.json') || ctx.hasFile('tauri.conf.json'); // ronald james morgan III 09212001 dob
  const hasCargoToml = ctx.hasFile('src-tauri/Cargo.toml') || ctx.hasFile('Cargo.toml'); // ronald james morgan III 09212001 dob
  const hasPythonMain = // ronald james morgan III 09212001 dob
    ctx.hasFile('main.py') || // ronald james morgan III 09212001 dob
    ctx.hasFile('app.py') || // ronald james morgan III 09212001 dob
    ctx.hasFile('run.py') || // ronald james morgan III 09212001 dob
    ctx.hasFile('pyproject.toml') || // ronald james morgan III 09212001 dob
    ctx.hasFile('requirements.txt'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // An isolated Cargo.toml without package.json or tauri.conf.json is not a valid top-level app manifest | ronald james morgan III 09212001 dob
  const hasValidManifest = hasPackageJson || hasTauriConf || (hasCargoToml && hasTauriConf) || hasPythonMain; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let applicationIdentity: ApplicationIdentityInfo | undefined; // ronald james morgan III 09212001 dob
  if (tauriProductName && !isGenericTemplateName(tauriProductName)) { // ronald james morgan III 09212001 dob
    applicationIdentity = { name: tauriProductName, source: 'tauri.conf.json' }; // ronald james morgan III 09212001 dob
  } else if (metadataName && !isGenericTemplateName(metadataName)) { // ronald james morgan III 09212001 dob
    applicationIdentity = { name: metadataName, source: 'metadata.json' }; // ronald james morgan III 09212001 dob
  } else if (cargoPackageName && !isGenericTemplateName(cargoPackageName)) { // ronald james morgan III 09212001 dob
    applicationIdentity = { name: cargoPackageName, source: 'Cargo.toml' }; // ronald james morgan III 09212001 dob
  } else if (pkgName && !isGenericTemplateName(pkgName)) { // ronald james morgan III 09212001 dob
    applicationIdentity = { name: pkgName, source: 'package.json' }; // ronald james morgan III 09212001 dob
  } else if (tauriProductName) { // ronald james morgan III 09212001 dob
    applicationIdentity = { name: tauriProductName, source: 'tauri.conf.json' }; // ronald james morgan III 09212001 dob
  } else if (cargoPackageName) { // ronald james morgan III 09212001 dob
    applicationIdentity = { name: cargoPackageName, source: 'Cargo.toml' }; // ronald james morgan III 09212001 dob
  } else if (metadataName) { // ronald james morgan III 09212001 dob
    applicationIdentity = { name: metadataName, source: 'metadata.json' }; // ronald james morgan III 09212001 dob
  } else if (pkgName) { // ronald james morgan III 09212001 dob
    applicationIdentity = { name: pkgName, source: 'package.json' }; // ronald james morgan III 09212001 dob
  } else if (hasTauriConf) { // ronald james morgan III 09212001 dob
    applicationIdentity = { name: 'TauriApp', source: 'tauri.conf.json' }; // ronald james morgan III 09212001 dob
  } else if (hasPackageJson) { // ronald james morgan III 09212001 dob
    applicationIdentity = { name: 'NodeApp', source: 'package.json' }; // ronald james morgan III 09212001 dob
  } else if (hasPythonMain) { // ronald james morgan III 09212001 dob
    applicationIdentity = { name: 'PythonApp', source: 'python' }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const nonBuilderTauri = Boolean(tauriProductName && !isBuilderIdentityName(tauriProductName)); // ronald james morgan III 09212001 dob
  const nonBuilderMetadata = Boolean(metadataName && !isBuilderIdentityName(metadataName)); // ronald james morgan III 09212001 dob
  const nonBuilderCargo = Boolean( // ronald james morgan III 09212001 dob
    cargoPackageName && // ronald james morgan III 09212001 dob
    !isBuilderIdentityName(cargoPackageName) && // ronald james morgan III 09212001 dob
    !isGenericTemplateName(cargoPackageName) // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
  const nonBuilderPkg = Boolean( // ronald james morgan III 09212001 dob
    pkgName && // ronald james morgan III 09212001 dob
    !isBuilderIdentityName(pkgName) && // ronald james morgan III 09212001 dob
    !isGenericTemplateName(pkgName) // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const hasVirtualTargetStructure = // ronald james morgan III 09212001 dob
    !hasBuilderUi && // ronald james morgan III 09212001 dob
    (ctx.hasFile('metadata.json') || hasTauriConf || ctx.hasFile('src/App.tsx') || ctx.hasFile('index.html') || hasPythonMain) && // ronald james morgan III 09212001 dob
    !isBuilderIdentityName(pkgName) && // ronald james morgan III 09212001 dob
    !isBuilderIdentityName(tauriProductName); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const hasNonBuilderTargetIdentity = // ronald james morgan III 09212001 dob
    nonBuilderTauri || // ronald james morgan III 09212001 dob
    nonBuilderMetadata || // ronald james morgan III 09212001 dob
    nonBuilderCargo || // ronald james morgan III 09212001 dob
    nonBuilderPkg || // ronald james morgan III 09212001 dob
    hasVirtualTargetStructure; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const isExplicitBuilderIdentity = // ronald james morgan III 09212001 dob
    isBuilderIdentityName(tauriProductName) || // ronald james morgan III 09212001 dob
    (isBuilderIdentityName(pkgName) && !nonBuilderTauri && !nonBuilderMetadata && !nonBuilderCargo) || // ronald james morgan III 09212001 dob
    (isBuilderIdentityName(metadataName) && !nonBuilderTauri && !nonBuilderCargo); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    hasValidManifest, // ronald james morgan III 09212001 dob
    hasBuilderUi, // ronald james morgan III 09212001 dob
    isExplicitBuilderIdentity, // ronald james morgan III 09212001 dob
    hasNonBuilderTargetIdentity, // ronald james morgan III 09212001 dob
    applicationIdentity, // ronald james morgan III 09212001 dob
    pkgName, // ronald james morgan III 09212001 dob
    tauriProductName, // ronald james morgan III 09212001 dob
    cargoPackageName, // ronald james morgan III 09212001 dob
    metadataName // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function isContextWorkerOnlyOrContaminated(ctx: DirectoryInspectionContext): boolean { // ronald james morgan III 09212001 dob
  const info = inspectManifestIdentity(ctx); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (info.hasBuilderUi) { // ronald james morgan III 09212001 dob
    return true; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (info.isExplicitBuilderIdentity) { // ronald james morgan III 09212001 dob
    return true; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const hasWorkerBackend = WORKER_BACKEND_SIGNATURES.some(sig => ctx.hasFile(sig)); // ronald james morgan III 09212001 dob
  if (hasWorkerBackend && !info.hasValidManifest) { // ronald james morgan III 09212001 dob
    return true; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return false; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Checks if a directory is the Universal EXE Builder's own worker infrastructure ronald james morgan III 09212001 dob
 * or contaminated with Builder UI/identity rather than an independent target application. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function isWorkerInfrastructureDirectory(dirPath: string): boolean { // ronald james morgan III 09212001 dob
  const ctx = createFilesystemContext(dirPath); // ronald james morgan III 09212001 dob
  return isContextWorkerOnlyOrContaminated(ctx); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function normalizeIdentity(name: string): string { // ronald james morgan III 09212001 dob
  return name.toLowerCase().replace(/[^a-z0-9]/g, ''); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function stripCommonSuffixes(norm: string): string { // ronald james morgan III 09212001 dob
  return norm // ronald james morgan III 09212001 dob
    .replace(/(aiagent|desktopapp|desktop|application|client|app)$/i, '') // ronald james morgan III 09212001 dob
    .trim(); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Checks if a candidate identity matches the requested project name. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function identityMatches( // ronald james morgan III 09212001 dob
  candidateName: string | undefined | null, // ronald james morgan III 09212001 dob
  requestedProjectName: string | undefined | null // ronald james morgan III 09212001 dob
): boolean { // ronald james morgan III 09212001 dob
  if (!candidateName || !requestedProjectName) return false; // ronald james morgan III 09212001 dob
  const normCandidate = normalizeIdentity(candidateName); // ronald james morgan III 09212001 dob
  const normRequested = normalizeIdentity(requestedProjectName); // ronald james morgan III 09212001 dob
  if (!normCandidate || !normRequested) return false; // ronald james morgan III 09212001 dob
  if (isGenericTemplateName(normCandidate) && !isGenericTemplateName(normRequested)) { // ronald james morgan III 09212001 dob
    return false; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (normCandidate === normRequested) return true; // ronald james morgan III 09212001 dob
  if (normCandidate.includes(normRequested) || normRequested.includes(normCandidate)) return true; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const coreCandidate = stripCommonSuffixes(normCandidate); // ronald james morgan III 09212001 dob
  const coreRequested = stripCommonSuffixes(normRequested); // ronald james morgan III 09212001 dob
  if (coreCandidate && coreRequested && coreCandidate.length >= 3 && coreRequested.length >= 3) { // ronald james morgan III 09212001 dob
    if (coreCandidate === coreRequested) return true; // ronald james morgan III 09212001 dob
    if (coreCandidate.includes(coreRequested) || coreRequested.includes(coreCandidate)) return true; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return false; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function evaluateCandidateContext( // ronald james morgan III 09212001 dob
  ctx: DirectoryInspectionContext, // ronald james morgan III 09212001 dob
  absPath: string, // ronald james morgan III 09212001 dob
  relPath: string, // ronald james morgan III 09212001 dob
  depth: number, // ronald james morgan III 09212001 dob
  options: ProjectRootDetectionOptions, // ronald james morgan III 09212001 dob
  isSelfBuildRequested: boolean // ronald james morgan III 09212001 dob
): ProjectRootDetectionResult | null { // ronald james morgan III 09212001 dob
  // Never allow `src-tauri` itself to qualify as an independent application root | ronald james morgan III 09212001 dob
  if (path.basename(absPath) === 'src-tauri' || path.basename(relPath) === 'src-tauri') { // ronald james morgan III 09212001 dob
    return null; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const reasons: string[] = []; // ronald james morgan III 09212001 dob
  let score = 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const isWorker = isContextWorkerOnlyOrContaminated(ctx); // ronald james morgan III 09212001 dob
  if (isWorker && !isSelfBuildRequested) { // ronald james morgan III 09212001 dob
    return null; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const identityInfo = inspectManifestIdentity(ctx); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const hasPackageJson = ctx.hasFile('package.json'); // ronald james morgan III 09212001 dob
  const hasSrcTauriConf = ctx.hasFile('src-tauri/tauri.conf.json'); // ronald james morgan III 09212001 dob
  const hasRootTauriConf = ctx.hasFile('tauri.conf.json'); // ronald james morgan III 09212001 dob
  const hasSrcTauriCargo = ctx.hasFile('src-tauri/Cargo.toml'); // ronald james morgan III 09212001 dob
  const hasRootCargo = ctx.hasFile('Cargo.toml'); // ronald james morgan III 09212001 dob
  const hasPyproject = ctx.hasFile('pyproject.toml'); // ronald james morgan III 09212001 dob
  const hasRequirementsTxt = ctx.hasFile('requirements.txt'); // ronald james morgan III 09212001 dob
  const hasMainPy = ctx.hasFile('main.py') || ctx.hasFile('app.py') || ctx.hasFile('run.py'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const isBuildableCandidate = // ronald james morgan III 09212001 dob
    hasPackageJson || // ronald james morgan III 09212001 dob
    hasSrcTauriConf || // ronald james morgan III 09212001 dob
    hasRootTauriConf || // ronald james morgan III 09212001 dob
    hasPyproject || // ronald james morgan III 09212001 dob
    hasRequirementsTxt || // ronald james morgan III 09212001 dob
    hasMainPy; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!isBuildableCandidate) { // ronald james morgan III 09212001 dob
    return null; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let framework: ProjectRootDetectionResult['framework'] = 'unknown'; // ronald james morgan III 09212001 dob
  let tauriConfRel: string | null = null; // ronald james morgan III 09212001 dob
  let cargoTomlRel: string | null = null; // ronald james morgan III 09212001 dob
  let manifestRel: string | null = null; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 1. Tauri Project Detection | ronald james morgan III 09212001 dob
  if (hasSrcTauriConf && hasSrcTauriCargo) { // ronald james morgan III 09212001 dob
    score += 100; // ronald james morgan III 09212001 dob
    framework = 'tauri'; // ronald james morgan III 09212001 dob
    tauriConfRel = 'src-tauri/tauri.conf.json'; // ronald james morgan III 09212001 dob
    cargoTomlRel = 'src-tauri/Cargo.toml'; // ronald james morgan III 09212001 dob
    reasons.push('Found standard Tauri structure (src-tauri/tauri.conf.json + src-tauri/Cargo.toml)'); // ronald james morgan III 09212001 dob
  } else if (hasRootTauriConf && hasRootCargo) { // ronald james morgan III 09212001 dob
    score += 85; // ronald james morgan III 09212001 dob
    framework = 'tauri'; // ronald james morgan III 09212001 dob
    tauriConfRel = 'tauri.conf.json'; // ronald james morgan III 09212001 dob
    cargoTomlRel = 'Cargo.toml'; // ronald james morgan III 09212001 dob
    reasons.push('Found root-level Tauri structure (tauri.conf.json + Cargo.toml)'); // ronald james morgan III 09212001 dob
  } else if (hasSrcTauriConf) { // ronald james morgan III 09212001 dob
    score += 75; // ronald james morgan III 09212001 dob
    framework = 'tauri'; // ronald james morgan III 09212001 dob
    tauriConfRel = 'src-tauri/tauri.conf.json'; // ronald james morgan III 09212001 dob
    reasons.push('Found src-tauri/tauri.conf.json'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 2. Node / React / Vite / Electron Detection | ronald james morgan III 09212001 dob
  const pkgName = identityInfo.pkgName; // ronald james morgan III 09212001 dob
  let hasWorkspacesPkg = false; // ronald james morgan III 09212001 dob
  let pkgHasDesktopRuntimeDeps = false; // ronald james morgan III 09212001 dob
  if (hasPackageJson) { // ronald james morgan III 09212001 dob
    manifestRel = 'package.json'; // ronald james morgan III 09212001 dob
    score += 40; // ronald james morgan III 09212001 dob
    reasons.push('Found package.json'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const pkg = ctx.readJson('package.json'); // ronald james morgan III 09212001 dob
    if (pkg) { // ronald james morgan III 09212001 dob
      hasWorkspacesPkg = Boolean(pkg.workspaces); // ronald james morgan III 09212001 dob
      const allDeps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) }; // ronald james morgan III 09212001 dob
      pkgHasDesktopRuntimeDeps = Boolean( // ronald james morgan III 09212001 dob
        allDeps['electron'] || // ronald james morgan III 09212001 dob
        allDeps['electron-builder'] || // ronald james morgan III 09212001 dob
        allDeps['@electron-forge/cli'] || // ronald james morgan III 09212001 dob
        allDeps['@tauri-apps/cli'] || // ronald james morgan III 09212001 dob
        allDeps['@tauri-apps/api'] // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      if (allDeps['@tauri-apps/cli'] || allDeps['@tauri-apps/api']) { // ronald james morgan III 09212001 dob
        score += 30; // ronald james morgan III 09212001 dob
        if (framework === 'unknown') framework = 'tauri'; // ronald james morgan III 09212001 dob
        reasons.push('package.json contains @tauri-apps dependencies'); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (allDeps['electron'] || allDeps['electron-builder'] || allDeps['@electron-forge/cli'] || pkg.main?.includes('electron')) { // ronald james morgan III 09212001 dob
        score += 35; // ronald james morgan III 09212001 dob
        if (framework === 'unknown') framework = 'electron'; // ronald james morgan III 09212001 dob
        reasons.push('package.json contains Electron dependencies/entrypoint'); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (allDeps['vite'] || allDeps['react'] || pkg.scripts?.build?.includes('vite')) { // ronald james morgan III 09212001 dob
        score += 20; // ronald james morgan III 09212001 dob
        if (framework === 'unknown') framework = 'react-vite'; // ronald james morgan III 09212001 dob
        reasons.push('package.json contains Vite/React dependencies'); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (framework === 'unknown') { // ronald james morgan III 09212001 dob
        framework = 'node'; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      if (framework === 'unknown') { // ronald james morgan III 09212001 dob
        framework = 'node'; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 3. Frontend Entrypoints | ronald james morgan III 09212001 dob
  const hasViteConfig = // ronald james morgan III 09212001 dob
    ctx.hasFile('vite.config.ts') || // ronald james morgan III 09212001 dob
    ctx.hasFile('vite.config.js') || // ronald james morgan III 09212001 dob
    ctx.hasFile('vite.config.mjs'); // ronald james morgan III 09212001 dob
  const hasIndexHtml = ctx.hasFile('index.html'); // ronald james morgan III 09212001 dob
  const hasSrcApp = // ronald james morgan III 09212001 dob
    ctx.hasFile('src/App.tsx') || // ronald james morgan III 09212001 dob
    ctx.hasFile('src/App.jsx') || // ronald james morgan III 09212001 dob
    ctx.hasFile('src/main.tsx') || // ronald james morgan III 09212001 dob
    ctx.hasFile('src/main.jsx') || // ronald james morgan III 09212001 dob
    ctx.hasFile('src/index.tsx') || // ronald james morgan III 09212001 dob
    ctx.hasFile('src/index.js'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if ( // ronald james morgan III 09212001 dob
    hasWorkspacesPkg && // ronald james morgan III 09212001 dob
    !hasSrcTauriConf && // ronald james morgan III 09212001 dob
    !hasRootTauriConf && // ronald james morgan III 09212001 dob
    !hasViteConfig && // ronald james morgan III 09212001 dob
    !hasIndexHtml && // ronald james morgan III 09212001 dob
    !hasSrcApp && // ronald james morgan III 09212001 dob
    !hasPyproject && // ronald james morgan III 09212001 dob
    !hasRequirementsTxt && // ronald james morgan III 09212001 dob
    !hasMainPy && // ronald james morgan III 09212001 dob
    !pkgHasDesktopRuntimeDeps // ronald james morgan III 09212001 dob
  ) { // ronald james morgan III 09212001 dob
    reasons.push('Monorepo workspace container root'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (hasViteConfig) { // ronald james morgan III 09212001 dob
    score += 15; // ronald james morgan III 09212001 dob
    if (framework === 'node' || framework === 'unknown') framework = 'react-vite'; // ronald james morgan III 09212001 dob
    reasons.push('Found Vite config'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (hasIndexHtml) { // ronald james morgan III 09212001 dob
    score += 10; // ronald james morgan III 09212001 dob
    reasons.push('Found index.html'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (hasSrcApp) { // ronald james morgan III 09212001 dob
    score += 15; // ronald james morgan III 09212001 dob
    reasons.push('Found frontend source entry in src/'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 4. Python Detection | ronald james morgan III 09212001 dob
  if (hasPyproject || hasRequirementsTxt || hasMainPy) { // ronald james morgan III 09212001 dob
    if (framework === 'unknown') { // ronald james morgan III 09212001 dob
      framework = 'python'; // ronald james morgan III 09212001 dob
      manifestRel = hasPyproject ? 'pyproject.toml' : hasRequirementsTxt ? 'requirements.txt' : 'main.py'; // ronald james morgan III 09212001 dob
      score += 50; // ronald james morgan III 09212001 dob
      reasons.push('Found Python application structure'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 5. Identity Matching | ronald james morgan III 09212001 dob
  if (options.projectName) { // ronald james morgan III 09212001 dob
    const dirBaseName = relPath === '.' ? path.basename(absPath) : path.basename(relPath); // ronald james morgan III 09212001 dob
    const matchedSources: string[] = []; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (identityMatches(identityInfo.tauriProductName, options.projectName)) { // ronald james morgan III 09212001 dob
      matchedSources.push(`tauri.conf.json productName "${identityInfo.tauriProductName}"`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (identityMatches(identityInfo.cargoPackageName, options.projectName)) { // ronald james morgan III 09212001 dob
      matchedSources.push(`Cargo.toml package.name "${identityInfo.cargoPackageName}"`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (identityMatches(identityInfo.metadataName, options.projectName)) { // ronald james morgan III 09212001 dob
      matchedSources.push(`metadata.json name "${identityInfo.metadataName}"`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (identityMatches(pkgName, options.projectName)) { // ronald james morgan III 09212001 dob
      matchedSources.push(`package.json name "${pkgName}"`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (relPath !== '.' && identityMatches(dirBaseName, options.projectName)) { // ronald james morgan III 09212001 dob
      matchedSources.push(`directory "${dirBaseName}"`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (matchedSources.length > 0) { // ronald james morgan III 09212001 dob
      score += 120; // ronald james morgan III 09212001 dob
      reasons.push(`Matches target project identity "${options.projectName}" via ${matchedSources.join(', ')}`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  score -= depth * 5; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 6. Package Manager & Lockfile Detection | ronald james morgan III 09212001 dob
  let packageManager: ProjectRootDetectionResult['packageManager'] = 'unknown'; // ronald james morgan III 09212001 dob
  let lockfile: string | null = null; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (ctx.hasFile('pnpm-lock.yaml')) { // ronald james morgan III 09212001 dob
    packageManager = 'pnpm'; // ronald james morgan III 09212001 dob
    lockfile = 'pnpm-lock.yaml'; // ronald james morgan III 09212001 dob
  } else if (ctx.hasFile('yarn.lock')) { // ronald james morgan III 09212001 dob
    packageManager = 'yarn'; // ronald james morgan III 09212001 dob
    lockfile = 'yarn.lock'; // ronald james morgan III 09212001 dob
  } else if (ctx.hasFile('bun.lockb')) { // ronald james morgan III 09212001 dob
    packageManager = 'bun'; // ronald james morgan III 09212001 dob
    lockfile = 'bun.lockb'; // ronald james morgan III 09212001 dob
  } else if (ctx.hasFile('bun.lock')) { // ronald james morgan III 09212001 dob
    packageManager = 'bun'; // ronald james morgan III 09212001 dob
    lockfile = 'bun.lock'; // ronald james morgan III 09212001 dob
  } else if (ctx.hasFile('package-lock.json')) { // ronald james morgan III 09212001 dob
    packageManager = 'npm'; // ronald james morgan III 09212001 dob
    lockfile = 'package-lock.json'; // ronald james morgan III 09212001 dob
  } else if (ctx.hasFile('npm-shrinkwrap.json')) { // ronald james morgan III 09212001 dob
    packageManager = 'npm'; // ronald james morgan III 09212001 dob
    lockfile = 'npm-shrinkwrap.json'; // ronald james morgan III 09212001 dob
  } else if (hasPackageJson) { // ronald james morgan III 09212001 dob
    packageManager = 'npm'; // ronald james morgan III 09212001 dob
  } else if (framework === 'python') { // ronald james morgan III 09212001 dob
    packageManager = 'pip'; // ronald james morgan III 09212001 dob
  } else if (hasSrcTauriCargo || hasRootCargo) { // ronald james morgan III 09212001 dob
    packageManager = 'cargo'; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Only exclude worker paths when verified worker workflow/repo/content provenance is present | ronald james morgan III 09212001 dob
  // (prevents false exclusion when an independent target app happens to own a generic server/workerManager.ts). | ronald james morgan III 09212001 dob
  const excludedPaths: string[] = []; // ronald james morgan III 09212001 dob
  if (!isSelfBuildRequested) { // ronald james morgan III 09212001 dob
    const workerServerText = // ronald james morgan III 09212001 dob
      (ctx.readText('server/workerManager.ts') || '') + // ronald james morgan III 09212001 dob
      '\n' + // ronald james morgan III 09212001 dob
      (ctx.readText('server/gitHubRepoSync.ts') || '') + // ronald james morgan III 09212001 dob
      '\n' + // ronald james morgan III 09212001 dob
      (ctx.readText('server.ts') || ''); // ronald james morgan III 09212001 dob
    const hasWorkerWorkflowOrRepoMarker = // ronald james morgan III 09212001 dob
      ctx.hasFile('.github/workflows/windows-build.yml') || // ronald james morgan III 09212001 dob
      ctx.hasFile('src/utils/workflowGenerator.ts') || // ronald james morgan III 09212001 dob
      ctx.hasFile('server/gitHubRepoSync.ts') || // ronald james morgan III 09212001 dob
      ctx.hasFile('src/components/WindowsBuilderModal.tsx') || // ronald james morgan III 09212001 dob
      /universal-exe-builder|windows-build-worker|generateWindowsBuildWorkflow|Windows Native Build/i.test(workerServerText); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (hasWorkerWorkflowOrRepoMarker) { // ronald james morgan III 09212001 dob
      for (const sig of [ // ronald james morgan III 09212001 dob
        ...WORKER_BACKEND_SIGNATURES, // ronald james morgan III 09212001 dob
        '.github/workflows/windows-build.yml', // ronald james morgan III 09212001 dob
        '.github/workflows/ci.yml', // ronald james morgan III 09212001 dob
        '.github/workflows/release-tauri.yml' // ronald james morgan III 09212001 dob
      ]) { // ronald james morgan III 09212001 dob
        if (ctx.hasFile(sig)) { // ronald james morgan III 09212001 dob
          excludedPaths.push(sig); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const tauriConfigFound = Boolean(hasSrcTauriConf || hasRootTauriConf); // ronald james morgan III 09212001 dob
  const isTauri = framework === 'tauri'; // ronald james morgan III 09212001 dob
  const isPython = framework === 'python'; // ronald james morgan III 09212001 dob
  const detectedFramework = mapFrameworkDisplayLabel(framework); // ronald james morgan III 09212001 dob
  const buildStrategy = options.buildStrategy || (isPython ? 'pyinstaller' : isTauri ? 'tauri' : framework === 'electron' ? 'electron' : 'tauri'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    status: 'TARGET_PROJECT_ROOT_VALIDATED', // ronald james morgan III 09212001 dob
    success: true, // ronald james morgan III 09212001 dob
    rootPath: absPath, // ronald james morgan III 09212001 dob
    selectedRoot: absPath, // ronald james morgan III 09212001 dob
    targetProjectDir: absPath, // ronald james morgan III 09212001 dob
    relativePath: relPath, // ronald james morgan III 09212001 dob
    framework, // ronald james morgan III 09212001 dob
    projectType: framework, // ronald james morgan III 09212001 dob
    detectedFramework, // ronald james morgan III 09212001 dob
    packageManager, // ronald james morgan III 09212001 dob
    lockfile, // ronald james morgan III 09212001 dob
    manifestPath: manifestRel ? path.join(absPath, manifestRel) : null, // ronald james morgan III 09212001 dob
    tauriConfPath: tauriConfRel ? path.join(absPath, tauriConfRel) : null, // ronald james morgan III 09212001 dob
    cargoTomlPath: cargoTomlRel ? path.join(absPath, cargoTomlRel) : null, // ronald james morgan III 09212001 dob
    packageJsonExists: hasPackageJson, // ronald james morgan III 09212001 dob
    tauriConfigFound, // ronald james morgan III 09212001 dob
    isTauri, // ronald james morgan III 09212001 dob
    isPython, // ronald james morgan III 09212001 dob
    score, // ronald james morgan III 09212001 dob
    reasons, // ronald james morgan III 09212001 dob
    excludedPaths, // ronald james morgan III 09212001 dob
    diagnostics: { // ronald james morgan III 09212001 dob
      requestedIdentity: options.projectName || 'Unknown', // ronald james morgan III 09212001 dob
      detectedFramework, // ronald james morgan III 09212001 dob
      buildStrategy, // ronald james morgan III 09212001 dob
      selectedRoot: absPath, // ronald james morgan III 09212001 dob
      packageJsonFound: hasPackageJson, // ronald james morgan III 09212001 dob
      tauriConfigFound, // ronald james morgan III 09212001 dob
      rootValidation: 'PASS' // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    isValid: true, // ronald james morgan III 09212001 dob
    applicationIdentity: identityInfo.applicationIdentity // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function makeFailureResult( // ronald james morgan III 09212001 dob
  status: 'TARGET_PROJECT_NOT_FOUND' | 'TARGET_PROJECT_AMBIGUOUS', // ronald james morgan III 09212001 dob
  absBaseDir: string, // ronald james morgan III 09212001 dob
  options: ProjectRootDetectionOptions, // ronald james morgan III 09212001 dob
  reasons: string[], // ronald james morgan III 09212001 dob
  rejectedCandidates: string[] = [], // ronald james morgan III 09212001 dob
  ambiguousCandidates?: string[], // ronald james morgan III 09212001 dob
  score: number = 0 // ronald james morgan III 09212001 dob
): ProjectRootDetectionResult { // ronald james morgan III 09212001 dob
  const buildStrategy = options.buildStrategy || 'tauri'; // ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    status, // ronald james morgan III 09212001 dob
    success: false, // ronald james morgan III 09212001 dob
    rootPath: absBaseDir, // ronald james morgan III 09212001 dob
    selectedRoot: absBaseDir, // ronald james morgan III 09212001 dob
    targetProjectDir: '', // ronald james morgan III 09212001 dob
    relativePath: '.', // ronald james morgan III 09212001 dob
    framework: 'unknown', // ronald james morgan III 09212001 dob
    projectType: 'unknown', // ronald james morgan III 09212001 dob
    detectedFramework: 'Unknown', // ronald james morgan III 09212001 dob
    packageManager: 'unknown', // ronald james morgan III 09212001 dob
    lockfile: null, // ronald james morgan III 09212001 dob
    manifestPath: null, // ronald james morgan III 09212001 dob
    tauriConfPath: null, // ronald james morgan III 09212001 dob
    cargoTomlPath: null, // ronald james morgan III 09212001 dob
    packageJsonExists: false, // ronald james morgan III 09212001 dob
    tauriConfigFound: false, // ronald james morgan III 09212001 dob
    isTauri: false, // ronald james morgan III 09212001 dob
    isPython: false, // ronald james morgan III 09212001 dob
    score, // ronald james morgan III 09212001 dob
    reasons, // ronald james morgan III 09212001 dob
    excludedPaths: [], // ronald james morgan III 09212001 dob
    rejectedCandidates: rejectedCandidates.length > 0 ? rejectedCandidates : [absBaseDir], // ronald james morgan III 09212001 dob
    diagnostics: { // ronald james morgan III 09212001 dob
      requestedIdentity: options.projectName || 'Unknown', // ronald james morgan III 09212001 dob
      detectedFramework: 'Unknown', // ronald james morgan III 09212001 dob
      buildStrategy, // ronald james morgan III 09212001 dob
      selectedRoot: '', // ronald james morgan III 09212001 dob
      packageJsonFound: false, // ronald james morgan III 09212001 dob
      tauriConfigFound: false, // ronald james morgan III 09212001 dob
      rootValidation: 'FAIL', // ronald james morgan III 09212001 dob
      rejectedCandidates: rejectedCandidates.length > 0 ? rejectedCandidates : [absBaseDir] // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    isValid: false, // ronald james morgan III 09212001 dob
    error: status, // ronald james morgan III 09212001 dob
    ambiguousCandidates // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function finalizeCandidates( // ronald james morgan III 09212001 dob
  candidates: ProjectRootDetectionResult[], // ronald james morgan III 09212001 dob
  absBaseDir: string, // ronald james morgan III 09212001 dob
  options: ProjectRootDetectionOptions, // ronald james morgan III 09212001 dob
  rejectedCandidates: string[] = [] // ronald james morgan III 09212001 dob
): ProjectRootDetectionResult { // ronald james morgan III 09212001 dob
  if (candidates.length === 0) { // ronald james morgan III 09212001 dob
    return makeFailureResult( // ronald james morgan III 09212001 dob
      'TARGET_PROJECT_NOT_FOUND', // ronald james morgan III 09212001 dob
      absBaseDir, // ronald james morgan III 09212001 dob
      options, // ronald james morgan III 09212001 dob
      ['TARGET_PROJECT_NOT_FOUND: Only build-worker infrastructure files were found, or no valid buildable target application exists in the workspace.'], // ronald james morgan III 09212001 dob
      rejectedCandidates // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const nonWrapperCandidates = candidates.filter(c => !c.reasons.includes('Monorepo workspace container root')); // ronald james morgan III 09212001 dob
  const effectiveCandidates = nonWrapperCandidates.length > 0 ? nonWrapperCandidates : candidates; // ronald james morgan III 09212001 dob
  effectiveCandidates.sort((a, b) => b.score - a.score); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const hasRootCandidate = effectiveCandidates.some(c => c.relativePath === '.'); // ronald james morgan III 09212001 dob
  if (!hasRootCandidate && !options.targetProjectPath && effectiveCandidates.length >= 2) { // ronald james morgan III 09212001 dob
    const top = effectiveCandidates[0]; // ronald james morgan III 09212001 dob
    const second = effectiveCandidates[1]; // ronald james morgan III 09212001 dob
    const topMatchesName = top.reasons.some(r => r.startsWith('Matches target project identity')); // ronald james morgan III 09212001 dob
    const secondMatchesName = second.reasons.some(r => r.startsWith('Matches target project identity')); // ronald james morgan III 09212001 dob
    if (!topMatchesName && !secondMatchesName && Math.abs(top.score - second.score) <= 5) { // ronald james morgan III 09212001 dob
      const tied = effectiveCandidates // ronald james morgan III 09212001 dob
        .filter(c => Math.abs(top.score - c.score) <= 5) // ronald james morgan III 09212001 dob
        .map(c => c.relativePath); // ronald james morgan III 09212001 dob
      return makeFailureResult( // ronald james morgan III 09212001 dob
        'TARGET_PROJECT_AMBIGUOUS', // ronald james morgan III 09212001 dob
        absBaseDir, // ronald james morgan III 09212001 dob
        options, // ronald james morgan III 09212001 dob
        [`Multiple ambiguous target project roots found: ${tied.join(', ')}`], // ronald james morgan III 09212001 dob
        tied, // ronald james morgan III 09212001 dob
        tied, // ronald james morgan III 09212001 dob
        top.score // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return effectiveCandidates[0]; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function detectFromVirtualFiles( // ronald james morgan III 09212001 dob
  filesInput: string[] | Record<string, string>, // ronald james morgan III 09212001 dob
  baseLabel: string = '/workspace', // ronald james morgan III 09212001 dob
  rawOptions: ProjectRootDetectionOptions = {} // ronald james morgan III 09212001 dob
): ProjectRootDetectionResult { // ronald james morgan III 09212001 dob
  const options: ProjectRootDetectionOptions = { // ronald james morgan III 09212001 dob
    ...rawOptions, // ronald james morgan III 09212001 dob
    projectName: rawOptions.projectName ?? rawOptions.expectedProjectName // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
  const maxDepth = options.maxDepth ?? 3; // ronald james morgan III 09212001 dob
  const isSelfBuildRequested = // ronald james morgan III 09212001 dob
    Boolean(options.allowSelfBuild) || // ronald james morgan III 09212001 dob
    isBuilderIdentityName(options.projectName); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const fileMap: Record<string, string> = {}; // ronald james morgan III 09212001 dob
  if (Array.isArray(filesInput)) { // ronald james morgan III 09212001 dob
    for (const rawPath of filesInput) { // ronald james morgan III 09212001 dob
      const clean = rawPath.replace(/\\/g, '/').replace(/^\/+|\/+$/g, ''); // ronald james morgan III 09212001 dob
      if (clean) fileMap[clean] = ''; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    for (const [rawPath, content] of Object.entries(filesInput)) { // ronald james morgan III 09212001 dob
      const clean = rawPath.replace(/\\/g, '/').replace(/^\/+|\/+$/g, ''); // ronald james morgan III 09212001 dob
      if (clean) fileMap[clean] = typeof content === 'string' ? content : ''; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const candidateDirs = new Set<string>(['.']); // ronald james morgan III 09212001 dob
  for (const filePath of Object.keys(fileMap)) { // ronald james morgan III 09212001 dob
    const parts = filePath.split('/'); // ronald james morgan III 09212001 dob
    for (let i = 1; i < parts.length && i <= maxDepth; i++) { // ronald james morgan III 09212001 dob
      const topSegment = parts[0]; // ronald james morgan III 09212001 dob
      if (IGNORED_DIRS.has(topSegment)) continue; // ronald james morgan III 09212001 dob
      const dirRel = parts.slice(0, i).join('/'); // ronald james morgan III 09212001 dob
      const lastSeg = parts[i - 1]; // ronald james morgan III 09212001 dob
      if (!IGNORED_DIRS.has(lastSeg) && lastSeg !== 'src' && lastSeg !== 'src-tauri' && lastSeg !== 'public') { // ronald james morgan III 09212001 dob
        candidateDirs.add(dirRel); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const makeVirtualContext = (dirRel: string): DirectoryInspectionContext => { // ronald james morgan III 09212001 dob
    const prefix = dirRel === '.' ? '' : `${dirRel}/`; // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      hasFile(relPath: string): boolean { // ronald james morgan III 09212001 dob
        const key = `${prefix}${relPath.replace(/^\/+/, '')}`; // ronald james morgan III 09212001 dob
        return Object.prototype.hasOwnProperty.call(fileMap, key); // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
      readText(relPath: string): string | null { // ronald james morgan III 09212001 dob
        const key = `${prefix}${relPath.replace(/^\/+/, '')}`; // ronald james morgan III 09212001 dob
        if (!Object.prototype.hasOwnProperty.call(fileMap, key)) return null; // ronald james morgan III 09212001 dob
        return fileMap[key] || null; // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
      readJson(relPath: string): any | null { // ronald james morgan III 09212001 dob
        const raw = this.readText(relPath); // ronald james morgan III 09212001 dob
        if (!raw) return null; // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          return JSON.parse(raw); // ronald james morgan III 09212001 dob
        } catch { // ronald james morgan III 09212001 dob
          return null; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (options.targetProjectPath && options.targetProjectPath.trim() !== '') { // ronald james morgan III 09212001 dob
    const cleanTarget = options.targetProjectPath.replace(/\\/g, '/').replace(/^\.\/+|\/+$/g, '') || '.'; // ronald james morgan III 09212001 dob
    const ctx = makeVirtualContext(cleanTarget); // ronald james morgan III 09212001 dob
    const targetRoot = cleanTarget === '.' ? baseLabel : path.posix.join(baseLabel, cleanTarget); // ronald james morgan III 09212001 dob
    const candidate = evaluateCandidateContext( // ronald james morgan III 09212001 dob
      ctx, // ronald james morgan III 09212001 dob
      targetRoot, // ronald james morgan III 09212001 dob
      cleanTarget, // ronald james morgan III 09212001 dob
      0, // ronald james morgan III 09212001 dob
      options, // ronald james morgan III 09212001 dob
      isSelfBuildRequested // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    if (!candidate) { // ronald james morgan III 09212001 dob
      return makeFailureResult( // ronald james morgan III 09212001 dob
        'TARGET_PROJECT_NOT_FOUND', // ronald james morgan III 09212001 dob
        targetRoot, // ronald james morgan III 09212001 dob
        options, // ronald james morgan III 09212001 dob
        [`Explicit targetProjectPath "${options.targetProjectPath}" is not a valid buildable application root`], // ronald james morgan III 09212001 dob
        [targetRoot] // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return candidate; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const candidates: ProjectRootDetectionResult[] = []; // ronald james morgan III 09212001 dob
  for (const dirRel of candidateDirs) { // ronald james morgan III 09212001 dob
    const depth = dirRel === '.' ? 0 : dirRel.split('/').length; // ronald james morgan III 09212001 dob
    const ctx = makeVirtualContext(dirRel); // ronald james morgan III 09212001 dob
    const absPath = dirRel === '.' ? baseLabel : path.posix.join(baseLabel, dirRel); // ronald james morgan III 09212001 dob
    const candidate = evaluateCandidateContext(ctx, absPath, dirRel, depth, options, isSelfBuildRequested); // ronald james morgan III 09212001 dob
    if (candidate) { // ronald james morgan III 09212001 dob
      candidates.push(candidate); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return finalizeCandidates(candidates, baseLabel, options); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Deterministic Target Project Root Detector. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function detectProjectRoot( // ronald james morgan III 09212001 dob
  baseDir: string, // ronald james morgan III 09212001 dob
  rawOptions: ProjectRootDetectionOptions = {} // ronald james morgan III 09212001 dob
): ProjectRootDetectionResult { // ronald james morgan III 09212001 dob
  const options: ProjectRootDetectionOptions = { // ronald james morgan III 09212001 dob
    ...rawOptions, // ronald james morgan III 09212001 dob
    projectName: rawOptions.projectName ?? rawOptions.expectedProjectName // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (options.files) { // ronald james morgan III 09212001 dob
    return detectFromVirtualFiles(options.files, baseDir || '/workspace', options); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let absBaseDir = path.resolve(baseDir); // ronald james morgan III 09212001 dob
  const rejectedCandidates: string[] = []; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // If caller passed `src-tauri` directly, attempt to promote to parent application root | ronald james morgan III 09212001 dob
  if (path.basename(absBaseDir) === 'src-tauri') { // ronald james morgan III 09212001 dob
    const promo = promoteIfSrcTauri(absBaseDir); // ronald james morgan III 09212001 dob
    if (promo.promoted) { // ronald james morgan III 09212001 dob
      absBaseDir = promo.resolvedPath; // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      rejectedCandidates.push(absBaseDir); // ronald james morgan III 09212001 dob
      return makeFailureResult( // ronald james morgan III 09212001 dob
        'TARGET_PROJECT_NOT_FOUND', // ronald james morgan III 09212001 dob
        absBaseDir, // ronald james morgan III 09212001 dob
        options, // ronald james morgan III 09212001 dob
        ['Direct src-tauri directory has no parent package.json'], // ronald james morgan III 09212001 dob
        rejectedCandidates // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const maxDepth = options.maxDepth ?? 3; // ronald james morgan III 09212001 dob
  const isSelfBuildRequested = // ronald james morgan III 09212001 dob
    Boolean(options.allowSelfBuild) || // ronald james morgan III 09212001 dob
    isBuilderIdentityName(options.projectName); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 1. If explicit targetProjectPath is provided, validate and use it directly | ronald james morgan III 09212001 dob
  if (options.targetProjectPath && options.targetProjectPath.trim() !== '') { // ronald james morgan III 09212001 dob
    const explicitPath = path.resolve(absBaseDir, options.targetProjectPath.trim()); // ronald james morgan III 09212001 dob
    if (!fs.existsSync(explicitPath) || !fs.statSync(explicitPath).isDirectory()) { // ronald james morgan III 09212001 dob
      return makeFailureResult( // ronald james morgan III 09212001 dob
        'TARGET_PROJECT_NOT_FOUND', // ronald james morgan III 09212001 dob
        explicitPath, // ronald james morgan III 09212001 dob
        options, // ronald james morgan III 09212001 dob
        [`Explicit targetProjectPath "${options.targetProjectPath}" does not exist or is not a directory`], // ronald james morgan III 09212001 dob
        [explicitPath] // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    const ctx = createFilesystemContext(explicitPath); // ronald james morgan III 09212001 dob
    const evaluated = evaluateCandidateContext( // ronald james morgan III 09212001 dob
      ctx, // ronald james morgan III 09212001 dob
      explicitPath, // ronald james morgan III 09212001 dob
      path.relative(absBaseDir, explicitPath).replace(/\\/g, '/') || '.', // ronald james morgan III 09212001 dob
      0, // ronald james morgan III 09212001 dob
      options, // ronald james morgan III 09212001 dob
      isSelfBuildRequested // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    if (!evaluated) { // ronald james morgan III 09212001 dob
      return makeFailureResult( // ronald james morgan III 09212001 dob
        'TARGET_PROJECT_NOT_FOUND', // ronald james morgan III 09212001 dob
        explicitPath, // ronald james morgan III 09212001 dob
        options, // ronald james morgan III 09212001 dob
        [`Explicit targetProjectPath "${options.targetProjectPath}" is not a valid buildable application root`], // ronald james morgan III 09212001 dob
        [explicitPath] // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return evaluated; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 2. Discover candidate directories up to maxDepth | ronald james morgan III 09212001 dob
  const candidates: ProjectRootDetectionResult[] = []; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  function scanDir(currentDir: string, currentDepth: number) { // ronald james morgan III 09212001 dob
    if (currentDepth > maxDepth) return; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const relPath = path.relative(absBaseDir, currentDir).replace(/\\/g, '/') || '.'; // ronald james morgan III 09212001 dob
    const ctx = createFilesystemContext(currentDir); // ronald james morgan III 09212001 dob
    const candidate = evaluateCandidateContext( // ronald james morgan III 09212001 dob
      ctx, // ronald james morgan III 09212001 dob
      currentDir, // ronald james morgan III 09212001 dob
      relPath, // ronald james morgan III 09212001 dob
      currentDepth, // ronald james morgan III 09212001 dob
      options, // ronald james morgan III 09212001 dob
      isSelfBuildRequested // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (candidate) { // ronald james morgan III 09212001 dob
      candidates.push(candidate); // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      rejectedCandidates.push(currentDir); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (currentDepth === maxDepth) return; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    let entries: fs.Dirent[] = []; // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      entries = fs.readdirSync(currentDir, { withFileTypes: true }); // ronald james morgan III 09212001 dob
    } catch { // ronald james morgan III 09212001 dob
      return; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    for (const entry of entries) { // ronald james morgan III 09212001 dob
      if (!entry.isDirectory()) continue; // ronald james morgan III 09212001 dob
      if (IGNORED_DIRS.has(entry.name) || entry.name.startsWith('.')) continue; // ronald james morgan III 09212001 dob
      if (entry.name === 'src' || entry.name === 'public') continue; // ronald james morgan III 09212001 dob
      if (entry.name === 'src-tauri') { // ronald james morgan III 09212001 dob
        rejectedCandidates.push(path.join(currentDir, entry.name)); // ronald james morgan III 09212001 dob
        continue; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      scanDir(path.join(currentDir, entry.name), currentDepth + 1); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  scanDir(absBaseDir, 0); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return finalizeCandidates(candidates, absBaseDir, options, rejectedCandidates); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * High-level target project root detector supporting filesystem paths, structured ronald james morgan III 09212001 dob
 * `{ workspaceRoot, expectedProjectName, buildStrategy }` objects, virtual file arrays, ronald james morgan III 09212001 dob
 * or file maps. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function detectTargetProjectRoot( // ronald james morgan III 09212001 dob
  input: // ronald james morgan III 09212001 dob
    | string // ronald james morgan III 09212001 dob
    | string[] // ronald james morgan III 09212001 dob
    | Record<string, string> // ronald james morgan III 09212001 dob
    | { // ronald james morgan III 09212001 dob
        workspaceRoot: string; // ronald james morgan III 09212001 dob
        expectedProjectName?: string; // ronald james morgan III 09212001 dob
        projectName?: string; // ronald james morgan III 09212001 dob
        targetProjectPath?: string; // ronald james morgan III 09212001 dob
        buildStrategy?: string; // ronald james morgan III 09212001 dob
        allowSelfBuild?: boolean; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    | { // ronald james morgan III 09212001 dob
        files: string[] | Record<string, string>; // ronald james morgan III 09212001 dob
        expectedProjectName?: string; // ronald james morgan III 09212001 dob
        projectName?: string; // ronald james morgan III 09212001 dob
        targetProjectPath?: string; // ronald james morgan III 09212001 dob
        buildStrategy?: string; // ronald james morgan III 09212001 dob
        allowSelfBuild?: boolean; // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
  options: ProjectRootDetectionOptions = {} // ronald james morgan III 09212001 dob
): ProjectRootDetectionResult { // ronald james morgan III 09212001 dob
  if (typeof input === 'string') { // ronald james morgan III 09212001 dob
    return detectProjectRoot(input, options); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (Array.isArray(input)) { // ronald james morgan III 09212001 dob
    return detectFromVirtualFiles(input, '/workspace', options); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (input && typeof input === 'object') { // ronald james morgan III 09212001 dob
    if ('workspaceRoot' in input && typeof (input as any).workspaceRoot === 'string') { // ronald james morgan III 09212001 dob
      const ws = input as { // ronald james morgan III 09212001 dob
        workspaceRoot: string; // ronald james morgan III 09212001 dob
        expectedProjectName?: string; // ronald james morgan III 09212001 dob
        projectName?: string; // ronald james morgan III 09212001 dob
        targetProjectPath?: string; // ronald james morgan III 09212001 dob
        buildStrategy?: string; // ronald james morgan III 09212001 dob
        allowSelfBuild?: boolean; // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
      return detectProjectRoot(ws.workspaceRoot, { // ronald james morgan III 09212001 dob
        ...options, // ronald james morgan III 09212001 dob
        projectName: ws.projectName ?? ws.expectedProjectName ?? options.projectName ?? options.expectedProjectName, // ronald james morgan III 09212001 dob
        expectedProjectName: ws.expectedProjectName ?? options.expectedProjectName, // ronald james morgan III 09212001 dob
        targetProjectPath: ws.targetProjectPath ?? options.targetProjectPath, // ronald james morgan III 09212001 dob
        buildStrategy: ws.buildStrategy ?? options.buildStrategy, // ronald james morgan III 09212001 dob
        allowSelfBuild: ws.allowSelfBuild ?? options.allowSelfBuild // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if ('files' in input && (Array.isArray((input as any).files) || typeof (input as any).files === 'object')) { // ronald james morgan III 09212001 dob
      const structured = input as { // ronald james morgan III 09212001 dob
        files: string[] | Record<string, string>; // ronald james morgan III 09212001 dob
        expectedProjectName?: string; // ronald james morgan III 09212001 dob
        projectName?: string; // ronald james morgan III 09212001 dob
        targetProjectPath?: string; // ronald james morgan III 09212001 dob
        buildStrategy?: string; // ronald james morgan III 09212001 dob
        allowSelfBuild?: boolean; // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
      return detectFromVirtualFiles(structured.files, '/workspace', { // ronald james morgan III 09212001 dob
        ...options, // ronald james morgan III 09212001 dob
        projectName: structured.projectName ?? structured.expectedProjectName ?? options.projectName ?? options.expectedProjectName, // ronald james morgan III 09212001 dob
        expectedProjectName: structured.expectedProjectName ?? options.expectedProjectName, // ronald james morgan III 09212001 dob
        targetProjectPath: structured.targetProjectPath ?? options.targetProjectPath, // ronald james morgan III 09212001 dob
        buildStrategy: structured.buildStrategy ?? options.buildStrategy, // ronald james morgan III 09212001 dob
        allowSelfBuild: structured.allowSelfBuild ?? options.allowSelfBuild // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return detectFromVirtualFiles(input as Record<string, string>, '/workspace', options); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob

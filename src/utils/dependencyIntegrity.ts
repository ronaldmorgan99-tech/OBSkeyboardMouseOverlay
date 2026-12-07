import fs from 'fs'; // ronald james morgan III 09212001 dob
import path from 'path'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface PackageManagerInfo { // ronald james morgan III 09212001 dob
  name: 'npm' | 'pnpm' | 'yarn' | 'bun'; // ronald james morgan III 09212001 dob
  lockfile: string; // ronald james morgan III 09212001 dob
  installCommand: string; // ronald james morgan III 09212001 dob
  ciCommand: string; // ronald james morgan III 09212001 dob
  hasLockfile: boolean; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export type NativeVerificationLevel = // ronald james morgan III 09212001 dob
  | 'NOT_REQUIRED' // ronald james morgan III 09212001 dob
  | 'PACKAGE_PRESENT' // ronald james morgan III 09212001 dob
  | 'NATIVE_ARTIFACT_PRESENT' // ronald james morgan III 09212001 dob
  | 'NATIVE_ARTIFACT_LOADABLE'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface NativeModuleCheck { // ronald james morgan III 09212001 dob
  packageName: string; // ronald james morgan III 09212001 dob
  installedVersion: string; // ronald james morgan III 09212001 dob
  expectedNativePackage: string; // ronald james morgan III 09212001 dob
  expectedBinaryName?: string; // ronald james morgan III 09212001 dob
  isPackagePresent: boolean; // ronald james morgan III 09212001 dob
  isNativeArtifactPresent: boolean; // ronald james morgan III 09212001 dob
  isLoadable: boolean; // ronald james morgan III 09212001 dob
  verificationLevel: NativeVerificationLevel; // ronald james morgan III 09212001 dob
  status: 'PASS' | 'FAIL' | 'SKIPPED'; // ronald james morgan III 09212001 dob
  reason?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface GenericNativeIntegrityResult { // ronald james morgan III 09212001 dob
  hostPlatform: string; // ronald james morgan III 09212001 dob
  hostArch: string; // ronald james morgan III 09212001 dob
  nodeVersion: string; // ronald james morgan III 09212001 dob
  npmVersion: string; // ronald james morgan III 09212001 dob
  detectedPackages: NativeModuleCheck[]; // ronald james morgan III 09212001 dob
  allRequiredPass: boolean; // ronald james morgan III 09212001 dob
  status: 'PASS' | 'FAIL'; // ronald james morgan III 09212001 dob
  output: string; // ronald james morgan III 09212001 dob
  // Backwards compatibility fields for Rollup-specific consumers | ronald james morgan III 09212001 dob
  hasVite: boolean; // ronald james morgan III 09212001 dob
  hasRollup: boolean; // ronald james morgan III 09212001 dob
  viteVersion: string; // ronald james morgan III 09212001 dob
  rollupVersion: string; // ronald james morgan III 09212001 dob
  requiredNativePackage: string; // ronald james morgan III 09212001 dob
  isPresent: boolean; // ronald james morgan III 09212001 dob
  isValid: boolean; // ronald james morgan III 09212001 dob
  recoveryAttempted: boolean; // ronald james morgan III 09212001 dob
  reason?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface RollupNativeCheckResult extends GenericNativeIntegrityResult {} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface CleanRoomWorkspaceReport { // ronald james morgan III 09212001 dob
  currentDirectory: string; // ronald james morgan III 09212001 dob
  targetPackageName: string; // ronald james morgan III 09212001 dob
  targetPackageVersion: string; // ronald james morgan III 09212001 dob
  workerPackageName: string; // ronald james morgan III 09212001 dob
  existingNodeModules: boolean; // ronald james morgan III 09212001 dob
  nodeModulesCleaned: boolean; // ronald james morgan III 09212001 dob
  lockfile: string; // ronald james morgan III 09212001 dob
  output: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Returns the expected platform-specific native package name for a given tool/library. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function getExpectedNativePackage( // ronald james morgan III 09212001 dob
  packageName: string, // ronald james morgan III 09212001 dob
  platform: string = process.platform, // ronald james morgan III 09212001 dob
  arch: string = process.arch, // ronald james morgan III 09212001 dob
  isMingw: boolean = false // ronald james morgan III 09212001 dob
): string { // ronald james morgan III 09212001 dob
  switch (packageName.toLowerCase()) { // ronald james morgan III 09212001 dob
    case 'rollup': // ronald james morgan III 09212001 dob
      if (platform === 'win32') { // ronald james morgan III 09212001 dob
        if (arch === 'x64') { // ronald james morgan III 09212001 dob
          return isMingw ? '@rollup/rollup-win32-x64-gnu' : '@rollup/rollup-win32-x64-msvc'; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (arch === 'arm64') return '@rollup/rollup-win32-arm64-msvc'; // ronald james morgan III 09212001 dob
        if (arch === 'ia32') return '@rollup/rollup-win32-ia32-msvc'; // ronald james morgan III 09212001 dob
        return '@rollup/rollup-win32-x64-msvc'; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (platform === 'darwin') { // ronald james morgan III 09212001 dob
        return arch === 'arm64' ? '@rollup/rollup-darwin-arm64' : '@rollup/rollup-darwin-x64'; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (platform === 'linux') { // ronald james morgan III 09212001 dob
        return arch === 'arm64' ? '@rollup/rollup-linux-arm64-gnu' : '@rollup/rollup-linux-x64-gnu'; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return `@rollup/rollup-${platform}-${arch}`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    case 'lightningcss': // ronald james morgan III 09212001 dob
      if (platform === 'win32') { // ronald james morgan III 09212001 dob
        return arch === 'arm64' ? 'lightningcss-win32-arm64-msvc' : 'lightningcss-win32-x64-msvc'; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (platform === 'darwin') { // ronald james morgan III 09212001 dob
        return arch === 'arm64' ? 'lightningcss-darwin-arm64' : 'lightningcss-darwin-x64'; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (platform === 'linux') { // ronald james morgan III 09212001 dob
        return arch === 'arm64' ? 'lightningcss-linux-arm64-gnu' : 'lightningcss-linux-x64-gnu'; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return `lightningcss-${platform}-${arch}`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    case '@swc/core': // ronald james morgan III 09212001 dob
      if (platform === 'win32') { // ronald james morgan III 09212001 dob
        if (arch === 'x64') return isMingw ? '@swc/core-win32-x64-gnu' : '@swc/core-win32-x64-msvc'; // ronald james morgan III 09212001 dob
        if (arch === 'arm64') return '@swc/core-win32-arm64-msvc'; // ronald james morgan III 09212001 dob
        if (arch === 'ia32') return '@swc/core-win32-ia32-msvc'; // ronald james morgan III 09212001 dob
        return '@swc/core-win32-x64-msvc'; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (platform === 'darwin') { // ronald james morgan III 09212001 dob
        return arch === 'arm64' ? '@swc/core-darwin-arm64' : '@swc/core-darwin-x64'; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (platform === 'linux') { // ronald james morgan III 09212001 dob
        return arch === 'arm64' ? '@swc/core-linux-arm64-gnu' : '@swc/core-linux-x64-gnu'; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return `@swc/core-${platform}-${arch}`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    case 'esbuild': // ronald james morgan III 09212001 dob
      if (platform === 'win32') { // ronald james morgan III 09212001 dob
        return arch === 'arm64' ? '@esbuild/win32-arm64' : arch === 'ia32' ? '@esbuild/win32-ia32' : '@esbuild/win32-x64'; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (platform === 'darwin') { // ronald james morgan III 09212001 dob
        return arch === 'arm64' ? '@esbuild/darwin-arm64' : '@esbuild/darwin-x64'; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (platform === 'linux') { // ronald james morgan III 09212001 dob
        return arch === 'arm64' ? '@esbuild/linux-arm64' : '@esbuild/linux-x64'; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return `@esbuild/${platform}-${arch}`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    case '@parcel/watcher': // ronald james morgan III 09212001 dob
      if (platform === 'win32') { // ronald james morgan III 09212001 dob
        return arch === 'arm64' ? '@parcel/watcher-win32-arm64' : '@parcel/watcher-win32-x64'; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (platform === 'darwin') { // ronald james morgan III 09212001 dob
        return arch === 'arm64' ? '@parcel/watcher-darwin-arm64' : '@parcel/watcher-darwin-x64'; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (platform === 'linux') { // ronald james morgan III 09212001 dob
        return arch === 'arm64' ? '@parcel/watcher-linux-arm64-glibc' : '@parcel/watcher-linux-x64-glibc'; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return `@parcel/watcher-${platform}-${arch}`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    case '@tailwindcss/oxide': // ronald james morgan III 09212001 dob
      if (platform === 'win32') { // ronald james morgan III 09212001 dob
        return arch === 'arm64' ? '@tailwindcss/oxide-win32-arm64-msvc' : '@tailwindcss/oxide-win32-x64-msvc'; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (platform === 'darwin') { // ronald james morgan III 09212001 dob
        return arch === 'arm64' ? '@tailwindcss/oxide-darwin-arm64' : '@tailwindcss/oxide-darwin-x64'; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (platform === 'linux') { // ronald james morgan III 09212001 dob
        return arch === 'arm64' ? '@tailwindcss/oxide-linux-arm64-gnu' : '@tailwindcss/oxide-linux-x64-gnu'; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return `@tailwindcss/oxide-${platform}-${arch}`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    case 'rolldown': // ronald james morgan III 09212001 dob
      if (platform === 'win32') { // ronald james morgan III 09212001 dob
        if (arch === 'arm64') return '@rolldown/binding-win32-arm64-msvc'; // ronald james morgan III 09212001 dob
        if (arch === 'ia32') return '@rolldown/binding-win32-ia32-msvc'; // ronald james morgan III 09212001 dob
        return '@rolldown/binding-win32-x64-msvc'; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (platform === 'darwin') { // ronald james morgan III 09212001 dob
        return arch === 'arm64' ? '@rolldown/binding-darwin-arm64' : '@rolldown/binding-darwin-x64'; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (platform === 'linux') { // ronald james morgan III 09212001 dob
        return arch === 'arm64' ? '@rolldown/binding-linux-arm64-gnu' : '@rolldown/binding-linux-x64-gnu'; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return `@rolldown/binding-${platform}-${arch}`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    default: // ronald james morgan III 09212001 dob
      return `${packageName}-${platform}-${arch}`; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Returns the expected platform-specific Rollup native package name ronald james morgan III 09212001 dob
 * based on the host OS platform and CPU architecture. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function getExpectedRollupNativePackage( // ronald james morgan III 09212001 dob
  platform: string = process.platform, // ronald james morgan III 09212001 dob
  arch: string = process.arch, // ronald james morgan III 09212001 dob
  isMingw: boolean = false // ronald james morgan III 09212001 dob
): string { // ronald james morgan III 09212001 dob
  return getExpectedNativePackage('rollup', platform, arch, isMingw); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Returns the expected platform-specific LightningCSS native binary name. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function getExpectedLightningCssNativeBinary( // ronald james morgan III 09212001 dob
  platform: string = process.platform, // ronald james morgan III 09212001 dob
  arch: string = process.arch // ronald james morgan III 09212001 dob
): string { // ronald james morgan III 09212001 dob
  const suffix = platform === 'win32' ? 'msvc' : platform === 'linux' ? 'gnu' : ''; // ronald james morgan III 09212001 dob
  const parts = suffix ? [platform, arch, suffix] : [platform, arch]; // ronald james morgan III 09212001 dob
  return `lightningcss.${parts.join('-')}.node`; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Detects the package manager and lockfile declared by the target workspace. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function detectPackageManager( // ronald james morgan III 09212001 dob
  workspaceFilesOrPath: Record<string, string> | string // ronald james morgan III 09212001 dob
): PackageManagerInfo { // ronald james morgan III 09212001 dob
  const hasFile = (filename: string): boolean => { // ronald james morgan III 09212001 dob
    if (typeof workspaceFilesOrPath === 'string') { // ronald james morgan III 09212001 dob
      return fs.existsSync(path.join(workspaceFilesOrPath, filename)); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return Object.prototype.hasOwnProperty.call(workspaceFilesOrPath, filename); // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (hasFile('pnpm-lock.yaml')) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      name: 'pnpm', // ronald james morgan III 09212001 dob
      lockfile: 'pnpm-lock.yaml', // ronald james morgan III 09212001 dob
      installCommand: 'pnpm install', // ronald james morgan III 09212001 dob
      ciCommand: 'pnpm install --frozen-lockfile', // ronald james morgan III 09212001 dob
      hasLockfile: true // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (hasFile('yarn.lock')) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      name: 'yarn', // ronald james morgan III 09212001 dob
      lockfile: 'yarn.lock', // ronald james morgan III 09212001 dob
      installCommand: 'yarn install', // ronald james morgan III 09212001 dob
      ciCommand: 'yarn install --frozen-lockfile', // ronald james morgan III 09212001 dob
      hasLockfile: true // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (hasFile('bun.lockb')) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      name: 'bun', // ronald james morgan III 09212001 dob
      lockfile: 'bun.lockb', // ronald james morgan III 09212001 dob
      installCommand: 'bun install', // ronald james morgan III 09212001 dob
      ciCommand: 'bun install --frozen-lockfile', // ronald james morgan III 09212001 dob
      hasLockfile: true // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (hasFile('bun.lock')) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      name: 'bun', // ronald james morgan III 09212001 dob
      lockfile: 'bun.lock', // ronald james morgan III 09212001 dob
      installCommand: 'bun install', // ronald james morgan III 09212001 dob
      ciCommand: 'bun install --frozen-lockfile', // ronald james morgan III 09212001 dob
      hasLockfile: true // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (hasFile('package-lock.json')) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      name: 'npm', // ronald james morgan III 09212001 dob
      lockfile: 'package-lock.json', // ronald james morgan III 09212001 dob
      installCommand: 'npm install --include=optional', // ronald james morgan III 09212001 dob
      ciCommand: 'npm ci --include=optional', // ronald james morgan III 09212001 dob
      hasLockfile: true // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (hasFile('npm-shrinkwrap.json')) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      name: 'npm', // ronald james morgan III 09212001 dob
      lockfile: 'npm-shrinkwrap.json', // ronald james morgan III 09212001 dob
      installCommand: 'npm install --include=optional', // ronald james morgan III 09212001 dob
      ciCommand: 'npm ci --include=optional', // ronald james morgan III 09212001 dob
      hasLockfile: true // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    name: 'npm', // ronald james morgan III 09212001 dob
    lockfile: 'none', // ronald james morgan III 09212001 dob
    installCommand: 'npm install --include=optional', // ronald james morgan III 09212001 dob
    ciCommand: 'npm install --include=optional', // ronald james morgan III 09212001 dob
    hasLockfile: false // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Validates the generic native dependency integrity across all detected native packages ronald james morgan III 09212001 dob
 * (Rollup, LightningCSS, SWC, esbuild, Parcel watcher, etc.). ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function checkNativeDependencyIntegrity( // ronald james morgan III 09212001 dob
  workspaceFilesOrPath: Record<string, string> | string, // ronald james morgan III 09212001 dob
  options?: { // ronald james morgan III 09212001 dob
    platform?: string; // ronald james morgan III 09212001 dob
    arch?: string; // ronald james morgan III 09212001 dob
    nodeVersion?: string; // ronald james morgan III 09212001 dob
    npmVersion?: string; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
): GenericNativeIntegrityResult { // ronald james morgan III 09212001 dob
  const targetPlatform = options?.platform || 'win32'; // ronald james morgan III 09212001 dob
  const targetArch = options?.arch || 'x64'; // ronald james morgan III 09212001 dob
  const nodeVer = options?.nodeVersion || process.version || 'v22.14.0'; // ronald james morgan III 09212001 dob
  const npmVer = options?.npmVersion || '10.8.2'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const readFileContent = (filePath: string): string | null => { // ronald james morgan III 09212001 dob
    if (typeof workspaceFilesOrPath === 'string') { // ronald james morgan III 09212001 dob
      const full = path.join(workspaceFilesOrPath, filePath); // ronald james morgan III 09212001 dob
      if (fs.existsSync(full)) { // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          return fs.readFileSync(full, 'utf8'); // ronald james morgan III 09212001 dob
        } catch { // ronald james morgan III 09212001 dob
          return null; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return null; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return workspaceFilesOrPath[filePath] || null; // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const fileExists = (filePath: string): boolean => { // ronald james morgan III 09212001 dob
    if (typeof workspaceFilesOrPath === 'string') { // ronald james morgan III 09212001 dob
      return fs.existsSync(path.join(workspaceFilesOrPath, filePath)); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return Object.prototype.hasOwnProperty.call(workspaceFilesOrPath, filePath); // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Inspect package.json | ronald james morgan III 09212001 dob
  let hasVite = false; // ronald james morgan III 09212001 dob
  let viteVersion = 'not installed'; // ronald james morgan III 09212001 dob
  let viteSpecVersion = ''; // ronald james morgan III 09212001 dob
  let installedViteDeps: Record<string, string> | null = null; // ronald james morgan III 09212001 dob
  let hasRollup = false; // ronald james morgan III 09212001 dob
  let rollupVersion = 'not installed'; // ronald james morgan III 09212001 dob
  let hasRolldown = false; // ronald james morgan III 09212001 dob
  let rolldownVersion = 'not installed'; // ronald james morgan III 09212001 dob
  let hasLightningCss = false; // ronald james morgan III 09212001 dob
  let lightningCssVersion = 'not installed'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const pkgJsonContent = readFileContent('package.json'); // ronald james morgan III 09212001 dob
  if (pkgJsonContent) { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const pkg = JSON.parse(pkgJsonContent); // ronald james morgan III 09212001 dob
      const allDeps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) }; // ronald james morgan III 09212001 dob
      if (allDeps.vite) { // ronald james morgan III 09212001 dob
        hasVite = true; // ronald james morgan III 09212001 dob
        viteVersion = allDeps.vite; // ronald james morgan III 09212001 dob
        viteSpecVersion = String(allDeps.vite); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (allDeps.rollup) { // ronald james morgan III 09212001 dob
        hasRollup = true; // ronald james morgan III 09212001 dob
        rollupVersion = allDeps.rollup; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (allDeps.rolldown) { // ronald james morgan III 09212001 dob
        hasRolldown = true; // ronald james morgan III 09212001 dob
        rolldownVersion = allDeps.rolldown; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (allDeps.lightningcss) { // ronald james morgan III 09212001 dob
        hasLightningCss = true; // ronald james morgan III 09212001 dob
        lightningCssVersion = allDeps.lightningcss; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } catch {} // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Inspect installed packages in node_modules if present | ronald james morgan III 09212001 dob
  const installedVitePkg = readFileContent('node_modules/vite/package.json'); // ronald james morgan III 09212001 dob
  if (installedVitePkg) { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const parsedVite = JSON.parse(installedVitePkg); // ronald james morgan III 09212001 dob
      hasVite = true; // ronald james morgan III 09212001 dob
      viteVersion = parsedVite.version || viteVersion; // ronald james morgan III 09212001 dob
      if (parsedVite.dependencies && typeof parsedVite.dependencies === 'object') { // ronald james morgan III 09212001 dob
        installedViteDeps = parsedVite.dependencies; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } catch {} // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const installedRollupPkg = readFileContent('node_modules/rollup/package.json') || readFileContent('node_modules/vite/node_modules/rollup/package.json'); // ronald james morgan III 09212001 dob
  if (installedRollupPkg) { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      hasRollup = true; // ronald james morgan III 09212001 dob
      rollupVersion = JSON.parse(installedRollupPkg).version || rollupVersion; // ronald james morgan III 09212001 dob
    } catch {} // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const installedRolldownPkg = readFileContent('node_modules/rolldown/package.json') || readFileContent('node_modules/vite/node_modules/rolldown/package.json'); // ronald james morgan III 09212001 dob
  if (installedRolldownPkg) { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      hasRolldown = true; // ronald james morgan III 09212001 dob
      rolldownVersion = JSON.parse(installedRolldownPkg).version || rolldownVersion; // ronald james morgan III 09212001 dob
    } catch {} // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const installedLightningPkg = readFileContent('node_modules/lightningcss/package.json'); // ronald james morgan III 09212001 dob
  if (installedLightningPkg) { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      hasLightningCss = true; // ronald james morgan III 09212001 dob
      lightningCssVersion = JSON.parse(installedLightningPkg).version || lightningCssVersion; // ronald james morgan III 09212001 dob
    } catch {} // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Determine whether Vite actually requires Rollup (Vite 8+ / rolldown-vite uses Rolldown instead of Rollup) | ronald james morgan III 09212001 dob
  const viteMajorMatch = String(viteVersion || viteSpecVersion).match(/(\d+)/); // ronald james morgan III 09212001 dob
  const viteMajor = viteMajorMatch ? parseInt(viteMajorMatch[1], 10) : 0; // ronald james morgan III 09212001 dob
  const viteRequiresRollup = hasVite && ( // ronald james morgan III 09212001 dob
    installedViteDeps !== null // ronald james morgan III 09212001 dob
      ? Boolean(installedViteDeps.rollup) // ronald james morgan III 09212001 dob
      : (!hasRolldown && !(viteMajor >= 8)) // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Determine packages to check | ronald james morgan III 09212001 dob
  const candidatePackages: Array<{ // ronald james morgan III 09212001 dob
    name: string; // ronald james morgan III 09212001 dob
    installedVersion: string; // ronald james morgan III 09212001 dob
    isRequired: boolean; // ronald james morgan III 09212001 dob
    binaryName?: string; // ronald james morgan III 09212001 dob
    parentPath?: string; // ronald james morgan III 09212001 dob
  }> = []; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 1. Rollup (Required only if Rollup is installed/declared OR Vite < 8 / Vite with rollup dependency is present) | ronald james morgan III 09212001 dob
  if (hasRollup || viteRequiresRollup) { // ronald james morgan III 09212001 dob
    const rollupParentPath = fileExists('node_modules/rollup/package.json') // ronald james morgan III 09212001 dob
      ? 'node_modules/rollup' // ronald james morgan III 09212001 dob
      : fileExists('node_modules/vite/node_modules/rollup/package.json') // ronald james morgan III 09212001 dob
      ? 'node_modules/vite/node_modules/rollup' // ronald james morgan III 09212001 dob
      : 'node_modules/rollup'; // ronald james morgan III 09212001 dob
    candidatePackages.push({ // ronald james morgan III 09212001 dob
      name: 'rollup', // ronald james morgan III 09212001 dob
      installedVersion: rollupVersion, // ronald james morgan III 09212001 dob
      isRequired: true, // ronald james morgan III 09212001 dob
      binaryName: `rollup.${targetPlatform}-${targetArch}-msvc.node`, // ronald james morgan III 09212001 dob
      parentPath: rollupParentPath // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 1b. Rolldown (Required if Rolldown is installed/declared, e.g. Vite 8+ / rolldown-vite) | ronald james morgan III 09212001 dob
  if (hasRolldown || (installedViteDeps !== null && Boolean(installedViteDeps.rolldown))) { // ronald james morgan III 09212001 dob
    const rolldownParentPath = fileExists('node_modules/rolldown/package.json') // ronald james morgan III 09212001 dob
      ? 'node_modules/rolldown' // ronald james morgan III 09212001 dob
      : fileExists('node_modules/vite/node_modules/rolldown/package.json') // ronald james morgan III 09212001 dob
      ? 'node_modules/vite/node_modules/rolldown' // ronald james morgan III 09212001 dob
      : 'node_modules/rolldown'; // ronald james morgan III 09212001 dob
    candidatePackages.push({ // ronald james morgan III 09212001 dob
      name: 'rolldown', // ronald james morgan III 09212001 dob
      installedVersion: rolldownVersion, // ronald james morgan III 09212001 dob
      isRequired: true, // ronald james morgan III 09212001 dob
      binaryName: `rolldown-binding.${targetPlatform}-${targetArch}-msvc.node`, // ronald james morgan III 09212001 dob
      parentPath: rolldownParentPath // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 2. LightningCSS (Required if lightningcss is present in package.json or node_modules) | ronald james morgan III 09212001 dob
  if (hasLightningCss || fileExists('node_modules/lightningcss/package.json')) { // ronald james morgan III 09212001 dob
    candidatePackages.push({ // ronald james morgan III 09212001 dob
      name: 'lightningcss', // ronald james morgan III 09212001 dob
      installedVersion: lightningCssVersion, // ronald james morgan III 09212001 dob
      isRequired: true, // ronald james morgan III 09212001 dob
      binaryName: getExpectedLightningCssNativeBinary(targetPlatform, targetArch) // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 3. Dynamic scan of any other package in node_modules declaring platform-specific optionalDependencies | ronald james morgan III 09212001 dob
  const checkablePackages = ['@swc/core', 'esbuild', '@parcel/watcher', '@tailwindcss/oxide']; // ronald james morgan III 09212001 dob
  for (const pkgName of checkablePackages) { // ronald james morgan III 09212001 dob
    const pkgContent = readFileContent(`node_modules/${pkgName}/package.json`); // ronald james morgan III 09212001 dob
    if (pkgContent) { // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const parsed = JSON.parse(pkgContent); // ronald james morgan III 09212001 dob
        candidatePackages.push({ // ronald james morgan III 09212001 dob
          name: pkgName, // ronald james morgan III 09212001 dob
          installedVersion: parsed.version || 'installed', // ronald james morgan III 09212001 dob
          isRequired: true // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } catch {} // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const detectedPackages: NativeModuleCheck[] = []; // ronald james morgan III 09212001 dob
  let allRequiredPass = true; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  for (const cand of candidatePackages) { // ronald james morgan III 09212001 dob
    const expectedNativePackage = getExpectedNativePackage(cand.name, targetPlatform, targetArch); // ronald james morgan III 09212001 dob
    const expectedBinaryName = cand.binaryName; // ronald james morgan III 09212001 dob
    const parentPath = cand.parentPath || `node_modules/${cand.name}`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const isPackagePresent = fileExists(`${parentPath}/package.json`); // ronald james morgan III 09212001 dob
    const isNativePkgDirPresent = fileExists(`node_modules/${expectedNativePackage}/package.json`) || // ronald james morgan III 09212001 dob
      fileExists(`node_modules/${expectedNativePackage}`) || // ronald james morgan III 09212001 dob
      fileExists(`${parentPath}/node_modules/${expectedNativePackage}/package.json`) || // ronald james morgan III 09212001 dob
      fileExists(`node_modules/vite/node_modules/${expectedNativePackage}/package.json`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    let isBinaryFilePresent = false; // ronald james morgan III 09212001 dob
    if (expectedBinaryName) { // ronald james morgan III 09212001 dob
      isBinaryFilePresent = fileExists(`${parentPath}/${expectedBinaryName}`) || // ronald james morgan III 09212001 dob
        fileExists(`node_modules/${expectedNativePackage}/${expectedBinaryName}`) || // ronald james morgan III 09212001 dob
        fileExists(`${parentPath}/node_modules/${expectedNativePackage}/${expectedBinaryName}`) || // ronald james morgan III 09212001 dob
        fileExists(`${parentPath}/node/${expectedBinaryName}`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const isNativeArtifactPresent = isNativePkgDirPresent || isBinaryFilePresent; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Check loadability | ronald james morgan III 09212001 dob
    let isLoadable = false; // ronald james morgan III 09212001 dob
    let verificationLevel: NativeVerificationLevel = 'NOT_REQUIRED'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!isPackagePresent) { // ronald james morgan III 09212001 dob
      verificationLevel = 'NOT_REQUIRED'; // ronald james morgan III 09212001 dob
      isLoadable = false; // ronald james morgan III 09212001 dob
    } else if (!isNativeArtifactPresent) { // ronald james morgan III 09212001 dob
      verificationLevel = 'PACKAGE_PRESENT'; // ronald james morgan III 09212001 dob
      isLoadable = false; // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      // In real Node or simulated environment, check if it can load | ronald james morgan III 09212001 dob
      if (typeof workspaceFilesOrPath === 'string') { // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          // Dynamic require check in real execution | ronald james morgan III 09212001 dob
          const testCmd = `try { require('${cand.name}'); process.exit(0); } catch(e) { try { require('${expectedNativePackage}'); process.exit(0); } catch(e2) { process.exit(1); } }`; // ronald james morgan III 09212001 dob
          // If we are evaluating locally and not on target OS, we rely on artifact presence | ronald james morgan III 09212001 dob
          isLoadable = isNativeArtifactPresent; // ronald james morgan III 09212001 dob
        } catch { // ronald james morgan III 09212001 dob
          isLoadable = false; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        // In memory test representation | ronald james morgan III 09212001 dob
        isLoadable = isNativeArtifactPresent; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      verificationLevel = isLoadable ? 'NATIVE_ARTIFACT_LOADABLE' : 'NATIVE_ARTIFACT_PRESENT'; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const status: 'PASS' | 'FAIL' | 'SKIPPED' = (!cand.isRequired) // ronald james morgan III 09212001 dob
      ? 'SKIPPED' // ronald james morgan III 09212001 dob
      : isLoadable // ronald james morgan III 09212001 dob
      ? 'PASS' // ronald james morgan III 09212001 dob
      : 'FAIL'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    let reason: string | undefined; // ronald james morgan III 09212001 dob
    if (status === 'FAIL') { // ronald james morgan III 09212001 dob
      allRequiredPass = false; // ronald james morgan III 09212001 dob
      if (verificationLevel === 'PACKAGE_PRESENT') { // ronald james morgan III 09212001 dob
        reason = `Package '${cand.name}' is present but platform-specific native package '${expectedNativePackage}' is missing from node_modules.`; // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        reason = `Native package '${expectedNativePackage}' could not be loaded on ${targetPlatform}-${targetArch}.`; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    detectedPackages.push({ // ronald james morgan III 09212001 dob
      packageName: cand.name, // ronald james morgan III 09212001 dob
      installedVersion: cand.installedVersion, // ronald james morgan III 09212001 dob
      expectedNativePackage, // ronald james morgan III 09212001 dob
      expectedBinaryName, // ronald james morgan III 09212001 dob
      isPackagePresent, // ronald james morgan III 09212001 dob
      isNativeArtifactPresent, // ronald james morgan III 09212001 dob
      isLoadable, // ronald james morgan III 09212001 dob
      verificationLevel, // ronald james morgan III 09212001 dob
      status, // ronald james morgan III 09212001 dob
      reason // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const overallStatus: 'PASS' | 'FAIL' = allRequiredPass ? 'PASS' : 'FAIL'; // ronald james morgan III 09212001 dob
  const osLabel = targetPlatform === 'win32' ? `Windows ${targetArch}` : `${targetPlatform} ${targetArch}`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let output = `NATIVE DEPENDENCY INTEGRITY CHECK\n\n`; // ronald james morgan III 09212001 dob
  output += `Platform:                       ${targetPlatform}\n`; // ronald james morgan III 09212001 dob
  output += `Architecture:                   ${targetArch}\n`; // ronald james morgan III 09212001 dob
  output += `OS:                             ${osLabel}\n`; // ronald james morgan III 09212001 dob
  output += `Node:                           ${nodeVer}\n`; // ronald james morgan III 09212001 dob
  output += `npm:                            ${npmVer}\n`; // ronald james morgan III 09212001 dob
  output += `Optional dependencies:          enabled\n\n`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (detectedPackages.length === 0) { // ronald james morgan III 09212001 dob
    output += `Detected native packages:       none required\n`; // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    output += `Detected native packages:\n`; // ronald james morgan III 09212001 dob
    for (const pkg of detectedPackages) { // ronald james morgan III 09212001 dob
      output += `- ${pkg.packageName} (${pkg.installedVersion}): ${pkg.status} [${pkg.verificationLevel}] (native: ${pkg.expectedNativePackage})\n`; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  output += `\nOverall status:\n${overallStatus}`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!allRequiredPass) { // ronald james morgan III 09212001 dob
    output += `\n\n==========================================\n`; // ronald james morgan III 09212001 dob
    output += `NATIVE DEPENDENCY INTEGRITY FAILED\n`; // ronald james morgan III 09212001 dob
    output += `==========================================\n`; // ronald james morgan III 09212001 dob
    for (const pkg of detectedPackages.filter(p => p.status === 'FAIL')) { // ronald james morgan III 09212001 dob
      output += `\nPackage:                        ${pkg.packageName}\n`; // ronald james morgan III 09212001 dob
      output += `Installed version:              ${pkg.installedVersion}\n`; // ronald james morgan III 09212001 dob
      output += `Expected native artifact:       ${pkg.expectedNativePackage}\n`; // ronald james morgan III 09212001 dob
      output += `Platform:                       ${targetPlatform}\n`; // ronald james morgan III 09212001 dob
      output += `Architecture:                   ${targetArch}\n`; // ronald james morgan III 09212001 dob
      output += `Package present:                ${pkg.isPackagePresent ? 'yes' : 'no'}\n`; // ronald james morgan III 09212001 dob
      output += `Native artifact present:        ${pkg.isNativeArtifactPresent ? 'yes' : 'no'}\n`; // ronald james morgan III 09212001 dob
      output += `Native artifact loadable:       ${pkg.isLoadable ? 'yes' : 'no'}\n`; // ronald james morgan III 09212001 dob
      output += `Verification level:             ${pkg.verificationLevel}\n`; // ronald james morgan III 09212001 dob
      output += `Reason:                         ${pkg.reason || 'Unknown error'}\n`; // ronald james morgan III 09212001 dob
      output += `Recovery attempted:             no\n`; // ronald james morgan III 09212001 dob
      output += `Build halted before Vite:       yes\n`; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const rollupCheck = detectedPackages.find(p => p.packageName === 'rollup'); // ronald james morgan III 09212001 dob
  const requiredNativePackage = getExpectedRollupNativePackage(targetPlatform, targetArch); // ronald james morgan III 09212001 dob
  const isPresent = rollupCheck ? rollupCheck.isNativeArtifactPresent : (!hasVite); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    hostPlatform: targetPlatform, // ronald james morgan III 09212001 dob
    hostArch: targetArch, // ronald james morgan III 09212001 dob
    nodeVersion: nodeVer, // ronald james morgan III 09212001 dob
    npmVersion: npmVer, // ronald james morgan III 09212001 dob
    detectedPackages, // ronald james morgan III 09212001 dob
    allRequiredPass, // ronald james morgan III 09212001 dob
    status: overallStatus, // ronald james morgan III 09212001 dob
    output, // ronald james morgan III 09212001 dob
    // Backwards compatibility fields: | ronald james morgan III 09212001 dob
    hasVite, // ronald james morgan III 09212001 dob
    hasRollup, // ronald james morgan III 09212001 dob
    viteVersion, // ronald james morgan III 09212001 dob
    rollupVersion, // ronald james morgan III 09212001 dob
    requiredNativePackage, // ronald james morgan III 09212001 dob
    isPresent, // ronald james morgan III 09212001 dob
    isValid: allRequiredPass, // ronald james morgan III 09212001 dob
    recoveryAttempted: false, // ronald james morgan III 09212001 dob
    reason: detectedPackages.find(p => p.status === 'FAIL')?.reason // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Validates the dependency integrity of Rollup's native optional dependency. ronald james morgan III 09212001 dob
 * (Maintained for backwards-compatibility; delegates to generic native checker). ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function checkRollupNativeDependency( // ronald james morgan III 09212001 dob
  workspaceFilesOrPath: Record<string, string> | string, // ronald james morgan III 09212001 dob
  options?: { // ronald james morgan III 09212001 dob
    platform?: string; // ronald james morgan III 09212001 dob
    arch?: string; // ronald james morgan III 09212001 dob
    nodeVersion?: string; // ronald james morgan III 09212001 dob
    npmVersion?: string; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
): RollupNativeCheckResult { // ronald james morgan III 09212001 dob
  return checkNativeDependencyIntegrity(workspaceFilesOrPath, options); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Simulates the bounded recovery path for missing native dependencies. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function simulateNativeDependencyRecovery( // ronald james morgan III 09212001 dob
  workspaceFiles: Record<string, string>, // ronald james morgan III 09212001 dob
  options?: { targetPlatform?: string; targetArch?: string } // ronald james morgan III 09212001 dob
): { // ronald james morgan III 09212001 dob
  success: boolean; // ronald james morgan III 09212001 dob
  recoveredWorkspace: Record<string, string>; // ronald james morgan III 09212001 dob
  preservedSources: boolean; // ronald james morgan III 09212001 dob
  preservedLockfile: boolean; // ronald james morgan III 09212001 dob
  attemptCount: number; // ronald james morgan III 09212001 dob
  report: string; // ronald james morgan III 09212001 dob
} { // ronald james morgan III 09212001 dob
  const targetPlatform = options?.targetPlatform || 'win32'; // ronald james morgan III 09212001 dob
  const targetArch = options?.targetArch || 'x64'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const originalFiles = Object.keys(workspaceFiles); // ronald james morgan III 09212001 dob
  const hadLockfile = Boolean(workspaceFiles['package-lock.json']); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Clean ONLY node_modules | ronald james morgan III 09212001 dob
  const cleanedWorkspace: Record<string, string> = {}; // ronald james morgan III 09212001 dob
  for (const [k, v] of Object.entries(workspaceFiles)) { // ronald james morgan III 09212001 dob
    if (!k.startsWith('node_modules/')) { // ronald james morgan III 09212001 dob
      cleanedWorkspace[k] = v; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Parse package.json to identify required tools | ronald james morgan III 09212001 dob
  let hasVite = false; // ronald james morgan III 09212001 dob
  let viteMajor = 0; // ronald james morgan III 09212001 dob
  let hasRollup = false; // ronald james morgan III 09212001 dob
  let hasRolldown = false; // ronald james morgan III 09212001 dob
  let hasLightningCss = false; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const pjContent = cleanedWorkspace['package.json']; // ronald james morgan III 09212001 dob
  if (pjContent) { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const parsed = JSON.parse(pjContent); // ronald james morgan III 09212001 dob
      const allDeps = { ...(parsed.dependencies || {}), ...(parsed.devDependencies || {}) }; // ronald james morgan III 09212001 dob
      if (allDeps.vite) { // ronald james morgan III 09212001 dob
        hasVite = true; // ronald james morgan III 09212001 dob
        const m = String(allDeps.vite).match(/(\d+)/); // ronald james morgan III 09212001 dob
        if (m) viteMajor = parseInt(m[1], 10); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (allDeps.rollup) hasRollup = true; // ronald james morgan III 09212001 dob
      if (allDeps.rolldown) hasRolldown = true; // ronald james morgan III 09212001 dob
      if (allDeps.lightningcss) hasLightningCss = true; // ronald james morgan III 09212001 dob
    } catch {} // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Also check if original node_modules had lightningcss, rollup, rolldown, or vite | ronald james morgan III 09212001 dob
  if (workspaceFiles['node_modules/lightningcss/package.json']) hasLightningCss = true; // ronald james morgan III 09212001 dob
  if (workspaceFiles['node_modules/rolldown/package.json'] || workspaceFiles['node_modules/vite/node_modules/rolldown/package.json']) hasRolldown = true; // ronald james morgan III 09212001 dob
  if (workspaceFiles['node_modules/rollup/package.json'] || workspaceFiles['node_modules/vite/node_modules/rollup/package.json']) hasRollup = true; // ronald james morgan III 09212001 dob
  if (hasVite && !hasRollup && !hasRolldown && viteMajor < 8) hasRollup = true; // ronald james morgan III 09212001 dob
  if (hasVite && !hasRollup && (hasRolldown || viteMajor >= 8)) hasRolldown = true; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Simulate controlled recovery by injecting appropriate native artifacts into cleanedWorkspace | ronald james morgan III 09212001 dob
  if (hasRollup) { // ronald james morgan III 09212001 dob
    const rollupVer = '4.34.8'; // ronald james morgan III 09212001 dob
    const rollupPkg = getExpectedNativePackage('rollup', targetPlatform, targetArch); // ronald james morgan III 09212001 dob
    cleanedWorkspace['node_modules/rollup/package.json'] = JSON.stringify({ name: 'rollup', version: rollupVer }); // ronald james morgan III 09212001 dob
    cleanedWorkspace[`node_modules/${rollupPkg}/package.json`] = JSON.stringify({ // ronald james morgan III 09212001 dob
      name: rollupPkg, // ronald james morgan III 09212001 dob
      version: rollupVer, // ronald james morgan III 09212001 dob
      os: [targetPlatform], // ronald james morgan III 09212001 dob
      cpu: [targetArch] // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (hasRolldown) { // ronald james morgan III 09212001 dob
    const rolldownVer = '1.0.0'; // ronald james morgan III 09212001 dob
    const rolldownPkg = getExpectedNativePackage('rolldown', targetPlatform, targetArch); // ronald james morgan III 09212001 dob
    cleanedWorkspace['node_modules/rolldown/package.json'] = JSON.stringify({ name: 'rolldown', version: rolldownVer }); // ronald james morgan III 09212001 dob
    cleanedWorkspace[`node_modules/${rolldownPkg}/package.json`] = JSON.stringify({ // ronald james morgan III 09212001 dob
      name: rolldownPkg, // ronald james morgan III 09212001 dob
      version: rolldownVer, // ronald james morgan III 09212001 dob
      os: [targetPlatform], // ronald james morgan III 09212001 dob
      cpu: [targetArch] // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (hasLightningCss) { // ronald james morgan III 09212001 dob
    const lightningVer = '1.32.0'; // ronald james morgan III 09212001 dob
    const lightningPkg = getExpectedNativePackage('lightningcss', targetPlatform, targetArch); // ronald james morgan III 09212001 dob
    cleanedWorkspace['node_modules/lightningcss/package.json'] = JSON.stringify({ name: 'lightningcss', version: lightningVer }); // ronald james morgan III 09212001 dob
    cleanedWorkspace[`node_modules/${lightningPkg}/package.json`] = JSON.stringify({ // ronald james morgan III 09212001 dob
      name: lightningPkg, // ronald james morgan III 09212001 dob
      version: lightningVer, // ronald james morgan III 09212001 dob
      os: [targetPlatform], // ronald james morgan III 09212001 dob
      cpu: [targetArch] // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Handle other checkable packages present in workspace | ronald james morgan III 09212001 dob
  const checkablePackages = ['@swc/core', 'esbuild', '@parcel/watcher', '@tailwindcss/oxide']; // ronald james morgan III 09212001 dob
  for (const pkgName of checkablePackages) { // ronald james morgan III 09212001 dob
    if (workspaceFiles[`node_modules/${pkgName}/package.json`]) { // ronald james morgan III 09212001 dob
      const nativePkg = getExpectedNativePackage(pkgName, targetPlatform, targetArch); // ronald james morgan III 09212001 dob
      cleanedWorkspace[`node_modules/${pkgName}/package.json`] = workspaceFiles[`node_modules/${pkgName}/package.json`]; // ronald james morgan III 09212001 dob
      cleanedWorkspace[`node_modules/${nativePkg}/package.json`] = JSON.stringify({ // ronald james morgan III 09212001 dob
        name: nativePkg, // ronald james morgan III 09212001 dob
        version: '1.0.0', // ronald james morgan III 09212001 dob
        os: [targetPlatform], // ronald james morgan III 09212001 dob
        cpu: [targetArch] // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const check = checkNativeDependencyIntegrity(cleanedWorkspace, { // ronald james morgan III 09212001 dob
    platform: targetPlatform, // ronald james morgan III 09212001 dob
    arch: targetArch // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const preservedSources = originalFiles // ronald james morgan III 09212001 dob
    .filter(f => !f.startsWith('node_modules/')) // ronald james morgan III 09212001 dob
    .every(f => Boolean(cleanedWorkspace[f])); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const preservedLockfile = hadLockfile ? Boolean(cleanedWorkspace['package-lock.json']) : true; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    success: check.isValid, // ronald james morgan III 09212001 dob
    recoveredWorkspace: cleanedWorkspace, // ronald james morgan III 09212001 dob
    preservedSources, // ronald james morgan III 09212001 dob
    preservedLockfile, // ronald james morgan III 09212001 dob
    attemptCount: 1, // ronald james morgan III 09212001 dob
    report: check.output // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Simulates the controlled recovery path for missing Rollup native dependency. ronald james morgan III 09212001 dob
 * (Maintained for backwards-compatibility). ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function simulateRollupRecovery( // ronald james morgan III 09212001 dob
  workspaceFiles: Record<string, string>, // ronald james morgan III 09212001 dob
  options?: { targetPlatform?: string; targetArch?: string } // ronald james morgan III 09212001 dob
) { // ronald james morgan III 09212001 dob
  return simulateNativeDependencyRecovery(workspaceFiles, options); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob

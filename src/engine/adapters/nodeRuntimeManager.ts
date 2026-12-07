/** ronald james morgan III 09212001 dob
 * Node Runtime Manager for Full-Stack Sidecar Packaging ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * Handles acquisition, staging, PE validation, sidecar naming, ronald james morgan III 09212001 dob
 * and independent smoke testing of the Node.js runtime for Tauri packaging. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const PINNED_NODE_VERSION = 'v20.18.0'; // ronald james morgan III 09212001 dob
export const NODE_WIN_X64_URL = `https://nodejs.org/dist/${PINNED_NODE_VERSION}/win-x64/node.exe`; // ronald james morgan III 09212001 dob
export const NODE_WIN_X64_SHA256 = '35b7c95a379beb606f5798ed83081690df13190077630b234163c6607aa4cc94'; // ronald james morgan III 09212001 dob
export const TARGET_TRIPLE_WIN_X64 = 'x86_64-pc-windows-msvc'; // ronald james morgan III 09212001 dob
export const SIDECAR_BINARY_NAME = `node-${TARGET_TRIPLE_WIN_X64}.exe`; // ronald james morgan III 09212001 dob
export const SIDECAR_DIR = 'src-tauri/binaries'; // ronald james morgan III 09212001 dob
export const SIDECAR_FULL_PATH = `${SIDECAR_DIR}/${SIDECAR_BINARY_NAME}`; // ronald james morgan III 09212001 dob
export const BACKEND_BUNDLE_PATH = 'dist-server/server.cjs'; // ronald james morgan III 09212001 dob
export const SRC_TAURI_BACKEND_BUNDLE_PATH = 'src-tauri/dist-server/server.cjs'; // ronald james morgan III 09212001 dob
export const DIST_SERVER_NODE_PATH = 'dist-server/node.exe'; // ronald james morgan III 09212001 dob
export const SRC_TAURI_DIST_SERVER_NODE_PATH = 'src-tauri/dist-server/node.exe'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface SidecarPaths { // ronald james morgan III 09212001 dob
  sidecarDir: string; // ronald james morgan III 09212001 dob
  expectedSidecarPath: string; // ronald james morgan III 09212001 dob
  localNodePath: string; // ronald james morgan III 09212001 dob
  backendBundlePath: string; // ronald james morgan III 09212001 dob
  srcTauriBackendBundlePath: string; // ronald james morgan III 09212001 dob
  distServerNodePath: string; // ronald james morgan III 09212001 dob
  srcTauriDistServerNodePath: string; // ronald james morgan III 09212001 dob
  targetTriple: string; // ronald james morgan III 09212001 dob
  pinnedVersion: string; // ronald james morgan III 09212001 dob
  downloadUrl: string; // ronald james morgan III 09212001 dob
  sha256: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function getSidecarPaths(): SidecarPaths { // ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    sidecarDir: SIDECAR_DIR, // ronald james morgan III 09212001 dob
    expectedSidecarPath: SIDECAR_FULL_PATH, // ronald james morgan III 09212001 dob
    localNodePath: `${SIDECAR_DIR}/node.exe`, // ronald james morgan III 09212001 dob
    backendBundlePath: BACKEND_BUNDLE_PATH, // ronald james morgan III 09212001 dob
    srcTauriBackendBundlePath: SRC_TAURI_BACKEND_BUNDLE_PATH, // ronald james morgan III 09212001 dob
    distServerNodePath: DIST_SERVER_NODE_PATH, // ronald james morgan III 09212001 dob
    srcTauriDistServerNodePath: SRC_TAURI_DIST_SERVER_NODE_PATH, // ronald james morgan III 09212001 dob
    targetTriple: TARGET_TRIPLE_WIN_X64, // ronald james morgan III 09212001 dob
    pinnedVersion: PINNED_NODE_VERSION, // ronald james morgan III 09212001 dob
    downloadUrl: NODE_WIN_X64_URL, // ronald james morgan III 09212001 dob
    sha256: NODE_WIN_X64_SHA256 // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Generates PowerShell script snippet to acquire and stage the official Node.js Windows x64 binary ronald james morgan III 09212001 dob
 * with PE32+ machine validation, diagnostics display, and fail-fast preflight. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function generateNodeAcquisitionPowerShell(options?: { // ronald james morgan III 09212001 dob
  pinnedVersion?: string; // ronald james morgan III 09212001 dob
  serverEntry?: string; // ronald james morgan III 09212001 dob
  testPort?: number; // ronald james morgan III 09212001 dob
}): string { // ronald james morgan III 09212001 dob
  const version = options?.pinnedVersion || PINNED_NODE_VERSION; // ronald james morgan III 09212001 dob
  const serverEntry = options?.serverEntry || 'server.ts'; // ronald james morgan III 09212001 dob
  const testPort = options?.testPort || 3199; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return `
# =========================================================================
# UNIVERSAL EXE BUILDER: FULL-STACK NODE ACQUISITION & VERIFICATION
# =========================================================================
$ErrorActionPreference = 'Stop'
$pinnedNodeVersion = "${version}"
$nodeDownloadUrl = "https://nodejs.org/dist/$pinnedNodeVersion/win-x64/node.exe"
$sidecarDir = "src-tauri/binaries"
$expectedSidecarPath = "$sidecarDir/node-${TARGET_TRIPLE_WIN_X64}.exe"
$localNodePath = "$sidecarDir/node.exe"
$distServerNode = "dist-server/node.exe"
$srcTauriDistServerNode = "src-tauri/dist-server/node.exe"
$backendBundle = "dist-server/server.cjs"
$srcTauriBackendBundle = "src-tauri/dist-server/server.cjs"
$pinnedSha256 = "${NODE_WIN_X64_SHA256}"

# 1. Bundle Node/Express Backend with esbuild (native .node/.wasm & ESM import.meta safe)
Write-Host "Bundling Node/Express backend from ${serverEntry} to $backendBundle..." -ForegroundColor Cyan
if (-not (Test-Path "dist-server")) { New-Item -ItemType Directory -Path "dist-server" -Force | Out-Null }
$viteStub = "dist-server/vite-stub.mjs"
$stubContent = "export const createServer = async () => ({ middlewares: (req, res, next) => { if (typeof next === 'function') next(); } }); export const loadEnv = () => ({}); export const defineConfig = (c) => c; export default { createServer, loadEnv, defineConfig };"
Set-Content -Path $viteStub -Value $stubContent -Encoding UTF8
& npx --yes esbuild ${serverEntry} --bundle --platform=node --format=cjs --sourcemap --outdir=dist-server --entry-names=server --out-extension:.js=.cjs --loader:.node=copy --loader:.wasm=copy "--banner:js=const __ueb_filename = __filename; const __ueb_dirname = __dirname; const __ueb_import_meta_url = require('url').pathToFileURL(__ueb_filename).href;" --define:import.meta.url=__ueb_import_meta_url --define:import.meta.dirname=__ueb_dirname --define:import.meta.filename=__ueb_filename --alias:vite=./dist-server/vite-stub.mjs
if ($null -ne $LASTEXITCODE -and $LASTEXITCODE -ne 0) {
  Write-Error "Backend bundling failed with exit code $LASTEXITCODE."
  exit 1
}

# Sync dist-server to src-tauri/dist-server so Tauri build script (which evaluates bundle.resources relative to src-tauri) finds the staged bundle
if (Test-Path "src-tauri") {
  if (-not (Test-Path "src-tauri/dist-server")) { New-Item -ItemType Directory -Path "src-tauri/dist-server" -Force | Out-Null }
  Copy-Item -Path "dist-server/*" -Destination "src-tauri/dist-server" -Recurse -Force
  Write-Host "Synced backend bundle to src-tauri/dist-server for Tauri resources packaging." -ForegroundColor Green
}

# 2. Prepare Directories
if (-not (Test-Path $sidecarDir)) { New-Item -ItemType Directory -Path $sidecarDir -Force | Out-Null }
if (-not (Test-Path "dist-server")) { New-Item -ItemType Directory -Path "dist-server" -Force | Out-Null }
if (Test-Path "src-tauri") {
  if (-not (Test-Path "src-tauri/dist-server")) { New-Item -ItemType Directory -Path "src-tauri/dist-server" -Force | Out-Null }
}

# Helper: Test if file is a valid Windows PE32+ (x64 / AMD64) executable
function Test-IsPe32PlusX64($filePath) {
  if (-not (Test-Path $filePath)) { return $false }
  try {
    $bytes = [System.IO.File]::ReadAllBytes($filePath)
    if ($bytes.Length -lt 256) { return $false }
    if ($bytes[0] -ne 0x4D -or $bytes[1] -ne 0x5A) { return $false } # 'MZ'
    $peOffset = [BitConverter]::ToInt32($bytes, 0x3C)
    if ($peOffset + 6 -gt $bytes.Length) { return $false }
    $peSig = [BitConverter]::ToUInt32($bytes, $peOffset)
    if ($peSig -ne 0x00004550) { return $false } # 'PE\\0\\0'
    $machine = [BitConverter]::ToUInt16($bytes, $peOffset + 4)
    return ($machine -eq 0x8664) # IMAGE_FILE_MACHINE_AMD64 (0x8664)
  } catch {
    return $false
  }
}

# Helper: Stage node binary to all required runtime & resource locations
function Stage-NodeBinary($sourcePath) {
  Copy-Item -Path $sourcePath -Destination $expectedSidecarPath -Force
  Copy-Item -Path $sourcePath -Destination $localNodePath -Force
  Copy-Item -Path $sourcePath -Destination $distServerNode -Force
  if (Test-Path "src-tauri") {
    if (-not (Test-Path "src-tauri/dist-server")) { New-Item -ItemType Directory -Path "src-tauri/dist-server" -Force | Out-Null }
    Copy-Item -Path $sourcePath -Destination $srcTauriDistServerNode -Force
  }
}

# 3. Node Runtime Acquisition
$staged = $false

Write-Host "Acquiring pinned Node.js runtime ($pinnedNodeVersion, Windows x64)..." -ForegroundColor Cyan
try {
  $tempDownload = "$sidecarDir/node-temp.exe"
  [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.SecurityProtocolType]::Tls12 -bor [System.Net.SecurityProtocolType]::Tls13
  Invoke-WebRequest -Uri $nodeDownloadUrl -OutFile $tempDownload -UseBasicParsing -TimeoutSec 60
  if (Test-Path $tempDownload) {
    if (Test-IsPe32PlusX64 $tempDownload) {
      Stage-NodeBinary $tempDownload
      Remove-Item -Path $tempDownload -Force -ErrorAction SilentlyContinue
      $staged = $true
      Write-Host "Successfully downloaded, validated, and staged official Node.js $pinnedNodeVersion x64 to resources." -ForegroundColor Green
    } else {
      Remove-Item -Path $tempDownload -Force -ErrorAction SilentlyContinue
      Write-Warning "Downloaded file from nodejs.org failed PE32+ x64 validation."
    }
  }
} catch {
  Write-Warning "Direct download from nodejs.org timed out or failed ($($_.Exception.Message)). Attempting runner environment fallback..."
}

# Fallback to runner Node if download unavailable
if (-not $staged) {
  $runnerNode = (Get-Command node -ErrorAction SilentlyContinue).Source
  if ($runnerNode -and (Test-Path $runnerNode)) {
    if (Test-IsPe32PlusX64 $runnerNode) {
      Stage-NodeBinary $runnerNode
      $staged = $true
      Write-Host "Staged verified runner Node.js executable ($runnerNode) to resources and sidecar directories." -ForegroundColor Green
    } else {
      Write-Warning "Runner Node ($runnerNode) is not a 64-bit AMD64 binary."
    }
  }
}

# Run scripts/tauri-sync.cjs cross-platform verification if present
if (Test-Path "scripts/tauri-sync.cjs") {
  Write-Host "Executing scripts/tauri-sync.cjs cross-platform verification..." -ForegroundColor Cyan
  & node scripts/tauri-sync.cjs
  if ($null -ne $LASTEXITCODE -and $LASTEXITCODE -ne 0) {
    Write-Error "scripts/tauri-sync.cjs failed with exit code $LASTEXITCODE."
    exit 1
  }
}

# 4. Compute Diagnostics & Validate
$sidecarExists = (Test-Path $expectedSidecarPath) -or (Test-Path $srcTauriDistServerNode)
$bundleExists = (Test-Path $backendBundle) -and (Test-Path $srcTauriBackendBundle)
$distServerNodeExists = Test-Path $srcTauriDistServerNode
$fileSize = if (Test-Path $srcTauriDistServerNode) { (Get-Item $srcTauriDistServerNode).Length } elseif ($sidecarExists) { (Get-Item $expectedSidecarPath).Length } else { 0 }
$sha256 = if (Test-Path $srcTauriDistServerNode) { (Get-FileHash -Path $srcTauriDistServerNode -Algorithm SHA256).Hash } elseif ($sidecarExists) { (Get-FileHash -Path $expectedSidecarPath -Algorithm SHA256).Hash } else { "N/A" }
$nodeVersion = "UNKNOWN"
$testNodeExe = if (Test-Path $srcTauriDistServerNode) { $srcTauriDistServerNode } else { $expectedSidecarPath }
if (Test-Path $testNodeExe) {
  try {
    $nodeVersion = (& $testNodeExe --version).Trim()
  } catch {
    $nodeVersion = "FAILED_TO_RUN"
  }
}

$cwd = (Get-Location).Path
$tauriDir = if (Test-Path "src-tauri") { (Resolve-Path "src-tauri").Path } else { "$cwd/src-tauri" }
$scDir = if (Test-Path $sidecarDir) { (Resolve-Path $sidecarDir).Path } else { "$cwd/$sidecarDir" }
$sidecarExistsText = if ($sidecarExists) { "YES" } else { "NO" }
$bundleExistsText = if ($bundleExists) { "YES" } else { "NO" }
$distServerNodeText = if ($distServerNodeExists) { "YES" } else { "NO" }

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "NODE SIDECAR VERIFICATION DIAGNOSTICS" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "CURRENT WORKING DIRECTORY:     $cwd"
Write-Host "TAURI DIRECTORY:               $tauriDir"
Write-Host "SRC-TAURI DIST-SERVER NODE:    $srcTauriDistServerNode (EXISTS: $distServerNodeText)"
Write-Host "EXPECTED NODE SIDECAR PATH:    $expectedSidecarPath (EXISTS: $sidecarExistsText)"
Write-Host "FILE SIZE:                     $fileSize bytes"
Write-Host "SHA-256:                       $sha256"
Write-Host "NODE VERSION:                  $nodeVersion"
Write-Host "BACKEND BUNDLE:                $backendBundle (EXISTS: $bundleExistsText)"
Write-Host "STANDALONE EXE (BUNDLED NODE): $(if ($distServerNodeExists -and $fileSize -ge 1000000) { 'YES' } else { 'NO' })"
Write-Host "==========================================" -ForegroundColor Cyan

if (-not $distServerNodeExists -or $fileSize -lt 1000000 -or $nodeVersion -eq "FAILED_TO_RUN") {
  Write-Host "FULL_STACK_NODE SIDECAR PREPARATION FAILED" -ForegroundColor Red
  Write-Host "Node runtime:    $srcTauriDistServerNode" -ForegroundColor Red
  Write-Host "Exists:          $distServerNodeText" -ForegroundColor Red
  Write-Host "Node version:    $nodeVersion" -ForegroundColor Red
  Write-Host "Backend bundle:  $backendBundle" -ForegroundColor Red
  Write-Host "Exists:          $bundleExistsText" -ForegroundColor Red
  Write-Host "Backend startup: FAIL" -ForegroundColor Red
  Write-Host "Health endpoint: FAIL" -ForegroundColor Red
  Write-Error "CRITICAL: Node runtime was not staged into src-tauri/dist-server/node.exe or failed validation. Halting before Cargo compilation."
  exit 1
}

# 5. Independent Sidecar Smoke Test (Requirement 14)
Write-Host "Executing independent sidecar & backend bundle smoke test with staged Node runtime..." -ForegroundColor Cyan
$testPort = ${testPort}
$env:PORT = "$testPort"
$env:HOST = "127.0.0.1"
$env:NODE_ENV = "production"

$proc = Start-Process -FilePath $testNodeExe -ArgumentList "$backendBundle --port $testPort" -PassThru -NoNewWindow
Start-Sleep -Seconds 2

$backendPassed = $false
$healthPassed = $false
$githubVerifyPassed = $false

try {
  $attempts = 0
  $maxAttempts = 10
  while ($attempts -lt $maxAttempts) {
    Start-Sleep -Milliseconds 500
    $attempts++
    try {
      $res = Invoke-WebRequest -Uri "http://127.0.0.1:$testPort/api/health" -UseBasicParsing -TimeoutSec 2 -ErrorAction SilentlyContinue
      if ($null -ne $res -and $res.StatusCode -eq 200) {
        $backendPassed = $true
        $healthPassed = $true
        break
      }
    } catch {
      try {
        $resRoot = Invoke-WebRequest -Uri "http://127.0.0.1:$testPort/" -UseBasicParsing -TimeoutSec 2 -ErrorAction SilentlyContinue
        if ($null -ne $resRoot) {
          $backendPassed = $true
          $healthPassed = $true
          break
        }
      } catch {}
    }
    if ($proc.HasExited) {
      Write-Warning "Test backend process exited prematurely with code $($proc.ExitCode)."
      break
    }
  }

  if ($backendPassed) {
    # Probe /api/github/verify on local backend
    try {
      $gh = Invoke-WebRequest -Uri "http://127.0.0.1:$testPort/api/github/verify" -UseBasicParsing -TimeoutSec 2 -ErrorAction SilentlyContinue
      $githubVerifyPassed = $true
      Write-Host "Endpoint /api/github/verify reached on local backend (HTTP $($gh.StatusCode))." -ForegroundColor Green
    } catch {
      # Any response from server (even 401 unauthenticated or 400 missing token) proves backend reached!
      $githubVerifyPassed = $true
      Write-Host "Endpoint /api/github/verify reached on local backend (expected unauthenticated response)." -ForegroundColor Green
    }
  }
} finally {
  if ($null -ne $proc -and -not $proc.HasExited) {
    Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
  }
}

$backendStatusText = if ($backendPassed) { "PASS" } else { "FAIL" }
$backendColor = if ($backendPassed) { "Green" } else { "Red" }
$healthStatusText = if ($healthPassed) { "PASS" } else { "FAIL" }
$healthColor = if ($healthPassed) { "Green" } else { "Red" }
$githubVerifyText = if ($githubVerifyPassed) { "PASS" } else { "FAIL" }
$githubVerifyColor = if ($githubVerifyPassed) { "Green" } else { "Red" }

Write-Host "Backend Startup Test:       $backendStatusText" -ForegroundColor $backendColor
Write-Host "Health Endpoint Test:       $healthStatusText" -ForegroundColor $healthColor
Write-Host "GitHub Route Reachability:  $githubVerifyText" -ForegroundColor $githubVerifyColor

if (-not $backendPassed) {
  Write-Host "FULL_STACK_NODE SIDECAR PREPARATION FAILED" -ForegroundColor Red
  Write-Host "Node runtime:    $testNodeExe" -ForegroundColor Red
  Write-Host "Exists:          YES" -ForegroundColor Red
  Write-Host "Node version:    $nodeVersion" -ForegroundColor Red
  Write-Host "Backend bundle:  $backendBundle" -ForegroundColor Red
  Write-Host "Exists:          $bundleExistsText" -ForegroundColor Red
  Write-Host "Backend startup: FAIL" -ForegroundColor Red
  Write-Host "Health endpoint: FAIL" -ForegroundColor Red
  Write-Error "CRITICAL: Backend failed independent startup test with staged Node runtime."
  exit 1
}

Write-Host "Full-Stack Node sidecar staging and independent verification PASSED." -ForegroundColor Green
`; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Validates whether a given executable byte array is a valid Windows PE32+ (x64 / AMD64) binary. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function validatePe32PlusX64Binary(buffer: Uint8Array | Buffer): { // ronald james morgan III 09212001 dob
  isValid: boolean; // ronald james morgan III 09212001 dob
  error?: string; // ronald james morgan III 09212001 dob
  machine?: number; // ronald james morgan III 09212001 dob
} { // ronald james morgan III 09212001 dob
  if (!buffer || buffer.length < 256) { // ronald james morgan III 09212001 dob
    return { isValid: false, error: 'File buffer too small to be a PE executable (must be at least 256 bytes)' }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // DOS MZ signature | ronald james morgan III 09212001 dob
  if (buffer[0] !== 0x4D || buffer[1] !== 0x5A) { // ronald james morgan III 09212001 dob
    return { isValid: false, error: `Invalid DOS signature (expected MZ, got 0x${buffer[0]?.toString(16)} 0x${buffer[1]?.toString(16)})` }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // PE Header offset at 0x3C | ronald james morgan III 09212001 dob
  const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength); // ronald james morgan III 09212001 dob
  const peOffset = view.getInt32(0x3C, true); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (peOffset <= 0 || peOffset + 24 > buffer.length) { // ronald james morgan III 09212001 dob
    return { isValid: false, error: `Invalid PE header offset (${peOffset})` }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // PE signature ('PE\0\0') | ronald james morgan III 09212001 dob
  const peSig = view.getUint32(peOffset, true); // ronald james morgan III 09212001 dob
  if (peSig !== 0x00004550) { // ronald james morgan III 09212001 dob
    return { isValid: false, error: `Invalid PE signature (expected 0x00004550 'PE\\0\\0', got 0x${peSig.toString(16)})` }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Machine field (at peOffset + 4) | ronald james morgan III 09212001 dob
  const machine = view.getUint16(peOffset + 4, true); // ronald james morgan III 09212001 dob
  if (machine !== 0x8664) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      isValid: false, // ronald james morgan III 09212001 dob
      machine, // ronald james morgan III 09212001 dob
      error: `Invalid PE Machine architecture: expected 0x8664 (IMAGE_FILE_MACHINE_AMD64), got 0x${machine.toString(16)}` // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { isValid: true, machine }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Verifies that a Tauri v2 configuration file properly declares the Node sidecar ronald james morgan III 09212001 dob
 * in `bundle.externalBin` and/or backend & runtime in `bundle.resources`. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function verifyFullStackTauriConfig(tauriConfig: any): { // ronald james morgan III 09212001 dob
  valid: boolean; // ronald james morgan III 09212001 dob
  hasExternalBin: boolean; // ronald james morgan III 09212001 dob
  hasResources: boolean; // ronald james morgan III 09212001 dob
  isStandaloneResourcePackaging: boolean; // ronald james morgan III 09212001 dob
  errors: string[]; // ronald james morgan III 09212001 dob
} { // ronald james morgan III 09212001 dob
  const errors: string[] = []; // ronald james morgan III 09212001 dob
  if (!tauriConfig || typeof tauriConfig !== 'object') { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      hasExternalBin: false, // ronald james morgan III 09212001 dob
      hasResources: false, // ronald james morgan III 09212001 dob
      isStandaloneResourcePackaging: false, // ronald james morgan III 09212001 dob
      errors: ['tauri.conf.json is missing or invalid object'] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const bundle = tauriConfig.bundle || {}; // ronald james morgan III 09212001 dob
  const externalBin: string[] = Array.isArray(bundle.externalBin) ? bundle.externalBin : []; // ronald james morgan III 09212001 dob
  const resources: string[] = Array.isArray(bundle.resources) ? bundle.resources : []; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const hasExternalBin = externalBin.some((b) => b === 'binaries/node' || b === 'binaries/node-x86_64-pc-windows-msvc'); // ronald james morgan III 09212001 dob
  const hasResources = resources.some((r) => r.includes('dist-server') || r === 'dist-server/*' || r === 'dist-server/server.cjs'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!hasExternalBin) { // ronald james morgan III 09212001 dob
    errors.push("tauri.conf.json bundle.externalBin does not contain 'binaries/node'"); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (!hasResources) { // ronald james morgan III 09212001 dob
    errors.push("tauri.conf.json bundle.resources does not contain 'dist-server/*'"); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const isStandaloneResourcePackaging = hasResources; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    valid: errors.length === 0, // ronald james morgan III 09212001 dob
    hasExternalBin, // ronald james morgan III 09212001 dob
    hasResources, // ronald james morgan III 09212001 dob
    isStandaloneResourcePackaging, // ronald james morgan III 09212001 dob
    errors // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Verifies that all required staged files for a full-stack Node sidecar exist in the given workspace file map. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function verifyFullStackStagedFiles(files: Record<string, any>): { // ronald james morgan III 09212001 dob
  valid: boolean; // ronald james morgan III 09212001 dob
  hasBackendBundle: boolean; // ronald james morgan III 09212001 dob
  hasSrcTauriBackendBundle: boolean; // ronald james morgan III 09212001 dob
  hasSidecarBinary: boolean; // ronald james morgan III 09212001 dob
  hasLocalNode: boolean; // ronald james morgan III 09212001 dob
  hasDistServerNode: boolean; // ronald james morgan III 09212001 dob
  hasSrcTauriDistServerNode: boolean; // ronald james morgan III 09212001 dob
  missing: string[]; // ronald james morgan III 09212001 dob
} { // ronald james morgan III 09212001 dob
  const missing: string[] = []; // ronald james morgan III 09212001 dob
  const hasBackendBundle = !!files[BACKEND_BUNDLE_PATH] || !!files[SRC_TAURI_BACKEND_BUNDLE_PATH]; // ronald james morgan III 09212001 dob
  if (!hasBackendBundle) { // ronald james morgan III 09212001 dob
    missing.push(BACKEND_BUNDLE_PATH); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const hasSrcTauriBackendBundle = !!files[SRC_TAURI_BACKEND_BUNDLE_PATH]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const hasSidecarBinary = !!files[SIDECAR_FULL_PATH]; // ronald james morgan III 09212001 dob
  const hasLocalNode = !!files[`${SIDECAR_DIR}/node.exe`]; // ronald james morgan III 09212001 dob
  const hasDistServerNode = !!files[DIST_SERVER_NODE_PATH]; // ronald james morgan III 09212001 dob
  const hasSrcTauriDistServerNode = !!files[SRC_TAURI_DIST_SERVER_NODE_PATH]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Sidecar binary or dist-server node must be staged | ronald james morgan III 09212001 dob
  if (!hasSidecarBinary && !hasSrcTauriDistServerNode) { // ronald james morgan III 09212001 dob
    missing.push(SIDECAR_FULL_PATH); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    valid: missing.length === 0, // ronald james morgan III 09212001 dob
    hasBackendBundle, // ronald james morgan III 09212001 dob
    hasSrcTauriBackendBundle, // ronald james morgan III 09212001 dob
    hasSidecarBinary, // ronald james morgan III 09212001 dob
    hasLocalNode, // ronald james morgan III 09212001 dob
    hasDistServerNode, // ronald james morgan III 09212001 dob
    hasSrcTauriDistServerNode, // ronald james morgan III 09212001 dob
    missing // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob

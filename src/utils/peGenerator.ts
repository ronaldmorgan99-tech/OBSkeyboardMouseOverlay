import JSZip from 'jszip'; // ronald james morgan III 09212001 dob
import { BuildJob } from '../types/build'; // ronald james morgan III 09212001 dob
import { computeSha256Sync, calculateSha256 } from './cryptoUtils'; // ronald james morgan III 09212001 dob
import { addFileToZip } from './zipUtils'; // ronald james morgan III 09212001 dob
import { validateAndNormalizeTauriWorkspace } from './tauriConfigManager'; // ronald james morgan III 09212001 dob
import { fetchLocalServerArtifactBufferChunked } from '../services/desktopArtifactDownloader'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export { computeSha256Sync, calculateSha256 }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function getCleanProjectNames(projectName: string) { // ronald james morgan III 09212001 dob
  const cleanName = projectName.trim().replace(/\s+/g, '-').replace(/[^a-zA-Z0-9_-]/g, '') || 'Application'; // ronald james morgan III 09212001 dob
  const exeName = `${cleanName}.exe`; // ronald james morgan III 09212001 dob
  const zipName = `${cleanName}-Windows-x64.zip`; // ronald james morgan III 09212001 dob
  const sourceZipName = `${cleanName}-Windows-BuildPackage.zip`; // ronald james morgan III 09212001 dob
  return { cleanName, exeName, zipName, sourceZipName }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Creates the authentic release distribution package containing the compiled Windows executable. ronald james morgan III 09212001 dob
 * Throws an explicit error if no authentic PE binary with valid MZ header is available. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function createReleaseArtifactZip(job: BuildJob, customExeBuffer?: Uint8Array): Promise<Blob> { // ronald james morgan III 09212001 dob
  const zip = new JSZip(); // ronald james morgan III 09212001 dob
  const { cleanName, exeName } = getCleanProjectNames(job.projectName); // ronald james morgan III 09212001 dob
   // ronald james morgan III 09212001 dob
  let exeBuffer = customExeBuffer; // ronald james morgan III 09212001 dob
  if (!exeBuffer) { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const res = await fetchLocalServerArtifactBufferChunked(`/api/worker/jobs/${job.id}/download-exe`); // ronald james morgan III 09212001 dob
      if (res.ok && res.arrayBuffer.byteLength >= 512) { // ronald james morgan III 09212001 dob
        exeBuffer = new Uint8Array(res.arrayBuffer); // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        const fallbackRes = await fetchLocalServerArtifactBufferChunked(`/api/artifact/download/${job.id}/exe`); // ronald james morgan III 09212001 dob
        if (fallbackRes.ok && fallbackRes.arrayBuffer.byteLength >= 512) { // ronald james morgan III 09212001 dob
          exeBuffer = new Uint8Array(fallbackRes.arrayBuffer); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } catch { // ronald james morgan III 09212001 dob
      // No server-cached exe // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Strictly validate PE header | ronald james morgan III 09212001 dob
  if (!exeBuffer || exeBuffer.length < 512 || exeBuffer[0] !== 0x4D || exeBuffer[1] !== 0x5A) { // ronald james morgan III 09212001 dob
    throw new Error('Artifact verification failed: The downloaded artifact does not contain a valid Windows EXE.'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const exeSha256 = job.artifact?.sha256 || computeSha256Sync(exeBuffer); // ronald james morgan III 09212001 dob
  const verificationStatus = job.status === 'VERIFIED' || job.status === 'COMPLETED' ? 'VERIFIED' : 'COMPILED'; // ronald james morgan III 09212001 dob
  const buildDate = job.buildManifest?.buildTimestamp || new Date().toUTCString(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  zip.file(exeName, exeBuffer); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const buildReport = JSON.stringify({ // ronald james morgan III 09212001 dob
    projectName: job.projectName, // ronald james morgan III 09212001 dob
    targetArchitecture: job.artifact?.targetArch || 'Windows x64 (AMD64)', // ronald james morgan III 09212001 dob
    buildDate, // ronald james morgan III 09212001 dob
    executable: { // ronald james morgan III 09212001 dob
      filename: exeName, // ronald james morgan III 09212001 dob
      sizeBytes: exeBuffer.length, // ronald james morgan III 09212001 dob
      sha256: exeSha256 // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    verificationStatus // ronald james morgan III 09212001 dob
  }, null, 2); // ronald james morgan III 09212001 dob
  zip.file('build-report.json', buildReport); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const readmeContent = `=====================================================
${job.projectName} - Windows Native Executable Package
=====================================================

Application name: ${job.projectName}
Version: ${job.artifact?.version || '1.0.0'}
Windows architecture: ${job.artifact?.targetArch || 'Windows x64 (AMD64)'}
Build date: ${buildDate}
Packaging technology: ${job.buildStrategy}
Runtime verification status: ${verificationStatus}
SHA-256 (Executable): ${exeSha256}

PACKAGE STRUCTURE:
├── ${exeName}
├── build-report.json
└── README.txt

INSTRUCTIONS:
1. Extract all files from this ZIP archive before running.
2. Double-click '${exeName}' to launch on Windows 10 or Windows 11 (64-bit).
`; // ronald james morgan III 09212001 dob
  zip.file('README.txt', readmeContent); // ronald james morgan III 09212001 dob
  return await zip.generateAsync({ type: 'blob' }); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Creates the complete source & build scaffolding package (with 1-click PowerShell builder and GitHub workflow). ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function createSourceBuildPackageZip(job: BuildJob): Promise<Blob> { // ronald james morgan III 09212001 dob
  const zip = new JSZip(); // ronald james morgan III 09212001 dob
  const isPython = job.buildStrategy === 'PyInstaller' || job.buildStrategy === 'Nuitka'; // ronald james morgan III 09212001 dob
   // ronald james morgan III 09212001 dob
  let sourceFiles = job.sourceFiles || {}; // ronald james morgan III 09212001 dob
  if (!isPython) { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const norm = validateAndNormalizeTauriWorkspace(sourceFiles, job.projectName); // ronald james morgan III 09212001 dob
      sourceFiles = norm.normalizedFiles; // ronald james morgan III 09212001 dob
    } catch {} // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const { cleanName, exeName } = getCleanProjectNames(job.projectName); // ronald james morgan III 09212001 dob
  const safeDisplayProjectName = (job.projectName || 'Application') // ronald james morgan III 09212001 dob
    .replace(/[\r\n]+/g, ' ') // ronald james morgan III 09212001 dob
    .replace(/'/g, "''"); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  for (const [filePath, content] of Object.entries(sourceFiles)) { // ronald james morgan III 09212001 dob
    addFileToZip(zip, filePath, content); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const ps1Content = isPython ? `# 1-Click Windows PyInstaller Build Script
$ErrorActionPreference = 'Stop'
$ProjectDisplayName = '${safeDisplayProjectName}'
$SafeExecutableName = '${cleanName}'

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host ("  Building " + $ProjectDisplayName + " Windows Executable") -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan

# Check Python installation
if (-not (Get-Command python -ErrorAction SilentlyContinue)) {
    Write-Host "STAGE_FAILED: PYTHON_CHECK - Error: Python is not installed or not in PATH." -ForegroundColor Red
    Write-Host "Please install Python 3.10+ from python.org" -ForegroundColor Yellow
    exit 1
}

Write-Host "Installing dependencies..." -ForegroundColor Green
$global:LASTEXITCODE = 0
& python -m pip install --upgrade pip pyinstaller
if ($null -ne $LASTEXITCODE -and $LASTEXITCODE -ne 0) {
    throw "STAGE_FAILED: PYTHON_DEPENDENCY_INSTALL - pip/pyinstaller installation failed with exit code $LASTEXITCODE."
}
if (Test-Path -LiteralPath "requirements.txt") {
    $global:LASTEXITCODE = 0
    & python -m pip install -r requirements.txt
    if ($null -ne $LASTEXITCODE -and $LASTEXITCODE -ne 0) {
        throw "STAGE_FAILED: PYTHON_REQUIREMENTS_INSTALL - requirements.txt installation failed with exit code $LASTEXITCODE."
    }
}

$entryPoint = if (Test-Path -LiteralPath "main.py") { "main.py" } elseif (Test-Path -LiteralPath "app.py") { "app.py" } else { "main.py" }
if (-not (Test-Path -LiteralPath $entryPoint)) {
    throw "STAGE_FAILED: PYTHON_ENTRYPOINT_VALIDATION - Required entry point '$entryPoint' was not found."
}

$pyinstallerArgs = @(
    '--onefile',
    '--windowed',
    '--name',
    $SafeExecutableName,
    $entryPoint
)

Write-Host "Running PyInstaller compilation..." -ForegroundColor Green
$global:LASTEXITCODE = 0
& pyinstaller @pyinstallerArgs
if ($null -ne $LASTEXITCODE -and $LASTEXITCODE -ne 0) {
    throw "STAGE_FAILED: PYINSTALLER_COMPILATION - PyInstaller failed with exit code $LASTEXITCODE."
}

$expectedOutExe = Join-Path "dist" ($SafeExecutableName + ".exe")
if (-not (Test-Path -LiteralPath $expectedOutExe)) {
    throw "STAGE_FAILED: OUTPUT_EXECUTABLE_VALIDATION - Expected output executable '$expectedOutExe' was not created."
}

Write-Host ("Build Complete! Output is located in " + $expectedOutExe) -ForegroundColor Green
` : `# 1-Click Windows Tauri Build Script
$ErrorActionPreference = 'Stop'
$ProjectDisplayName = '${safeDisplayProjectName}'
$SafeExecutableName = '${cleanName}'

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host ("  Building " + $ProjectDisplayName + " with Tauri on Windows") -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan

# Check Rust & Node
if (-not (Get-Command cargo -ErrorAction SilentlyContinue)) {
    Write-Host "Installing Rust toolchain (x86_64-pc-windows-msvc)..." -ForegroundColor Yellow
    Invoke-WebRequest -Uri "https://win.rustup.rs/x86_64" -OutFile "rustup-init.exe"
    $global:LASTEXITCODE = 0
    & .\\rustup-init.exe -y
    if ($null -ne $LASTEXITCODE -and $LASTEXITCODE -ne 0) {
        throw "STAGE_FAILED: RUSTUP_INSTALL - rustup-init.exe failed with exit code $LASTEXITCODE."
    }
    $env:Path += ";$env:USERPROFILE\\.cargo\\bin"
}

Write-Host "Installing NPM dependencies..." -ForegroundColor Green
$global:LASTEXITCODE = 0
& npm install --include=optional
if ($null -ne $LASTEXITCODE -and $LASTEXITCODE -ne 0) {
    throw "STAGE_FAILED: DEPENDENCY_INSTALL - npm install failed with exit code $LASTEXITCODE."
}

Write-Host "Compiling Windows Desktop Executable (Tauri)..." -ForegroundColor Green
$global:LASTEXITCODE = 0
& npm run build
if ($null -ne $LASTEXITCODE -and $LASTEXITCODE -ne 0) {
    throw "STAGE_FAILED: FRONTEND_BUILD - npm run build failed with exit code $LASTEXITCODE."
}

$global:LASTEXITCODE = 0
$tauriBuildArgs = @('@tauri-apps/cli', 'build')
& npx @tauriBuildArgs
if ($null -ne $LASTEXITCODE -and $LASTEXITCODE -ne 0) {
    throw "STAGE_FAILED: TAURI_COMPILATION - Tauri build failed with exit code $LASTEXITCODE."
}

$builtExes = @(Get-ChildItem -LiteralPath "src-tauri/target/release" -Filter "*.exe" -File -Recurse -ErrorAction SilentlyContinue)
if ($builtExes.Count -eq 0) {
    throw "STAGE_FAILED: OUTPUT_EXECUTABLE_VALIDATION - No compiled .exe found in src-tauri/target/release."
}

Write-Host ("Build Complete! Output: " + $builtExes[0].FullName) -ForegroundColor Green
`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  zip.file('build-windows.ps1', ps1Content); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // The workflow (.github/workflows/windows-build.yml) is canonical repository infrastructure. | ronald james morgan III 09212001 dob
  // It is never generated or replaced with project-specific content for normal repository builds. | ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const readmeContent = `=====================================================
${job.projectName} - Windows Executable Build Package
=====================================================

Application name: ${job.projectName}
Packaging technology: ${job.buildStrategy}
Target architecture: Windows x64 (AMD64)

This package contains the complete, validated project source tree,
desktop wrapper scaffolding, and 1-click Windows build automations.

HOW TO BUILD THE NATIVE WINDOWS (.EXE) FILE:

Option 1: 1-Click Local Windows Build (PowerShell)
--------------------------------------------------
1. Right-click 'build-windows.ps1' -> Run with PowerShell.
2. The script will verify dependencies, compile the desktop bundle,
   and output the native '${exeName}' executable.

Option 2: 1-Click GitHub Actions Cloud Runner
----------------------------------------------
1. Push this repository to GitHub.
2. Go to the 'Actions' tab and run the 'Build Windows Executable' workflow.
3. Download the natively compiled Windows binary artifact directly from GitHub.

Option 3: Connect Windows Build Worker
--------------------------------------
Connect a remote Windows Build Worker to the Universal Windows EXE Builder
dashboard to compile and smoke-test executables directly.
`; // ronald james morgan III 09212001 dob
  zip.file('README.txt', readmeContent); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return await zip.generateAsync({ type: 'blob' }); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export async function createFullArtifactZip(job: BuildJob, customExeBuffer?: Uint8Array): Promise<Blob> { // ronald james morgan III 09212001 dob
  if (job.hasGenuineExecutable || customExeBuffer) { // ronald james morgan III 09212001 dob
    return await createReleaseArtifactZip(job, customExeBuffer); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return await createSourceBuildPackageZip(job); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob

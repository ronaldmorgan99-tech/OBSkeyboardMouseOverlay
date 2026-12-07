import fs from 'fs'; // ronald james morgan III 09212001 dob
import path from 'path'; // ronald james morgan III 09212001 dob
import JSZip from 'jszip'; // ronald james morgan III 09212001 dob
import crypto from 'crypto'; // ronald james morgan III 09212001 dob
import { generateTauriScaffolding } from '../src/utils/tauriGenerator.js'; // ronald james morgan III 09212001 dob
import { validateAndNormalizeTauriWorkspace } from '../src/utils/tauriConfigManager.js'; // ronald james morgan III 09212001 dob
import { extractAndVerifyReleaseArchive, formatDownloadDiagnosticReport } from '../src/services/desktopArtifactDownloader.js'; // ronald james morgan III 09212001 dob
import { artifactDownloadManager } from '../src/services/artifactDownloadManager.js'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
let passed = 0; // ronald james morgan III 09212001 dob
let failed = 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function assert(condition: boolean, msg: string) { // ronald james morgan III 09212001 dob
  if (condition) { // ronald james morgan III 09212001 dob
    console.log(`  ✓ ${msg}`); // ronald james morgan III 09212001 dob
    passed++; // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    console.error(`  ✗ FAIL: ${msg}`); // ronald james morgan III 09212001 dob
    failed++; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Creates a valid mock Windows PE executable buffer (>= 512 bytes with MZ header). ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
function createMockPeBinary(size = 4096): Uint8Array { // ronald james morgan III 09212001 dob
  const buf = new Uint8Array(size); // ronald james morgan III 09212001 dob
  // MZ Header | ronald james morgan III 09212001 dob
  buf[0] = 0x4d; // 'M' | ronald james morgan III 09212001 dob
  buf[1] = 0x5a; // 'Z' | ronald james morgan III 09212001 dob
  // e_lfanew | ronald james morgan III 09212001 dob
  buf[0x3c] = 0x80; // ronald james morgan III 09212001 dob
  // PE signature at 0x80 | ronald james morgan III 09212001 dob
  buf[0x80] = 0x50; // 'P' | ronald james morgan III 09212001 dob
  buf[0x81] = 0x45; // 'E' | ronald james morgan III 09212001 dob
  buf[0x82] = 0x00; // ronald james morgan III 09212001 dob
  buf[0x83] = 0x00; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // COFF Machine Header at 0x84 (AMD64 0x8664) | ronald james morgan III 09212001 dob
  buf[0x84] = 0x64; // ronald james morgan III 09212001 dob
  buf[0x85] = 0x86; // ronald james morgan III 09212001 dob
  buf[0x86] = 0x01; // Number of sections: 1 | ronald james morgan III 09212001 dob
  buf[0x87] = 0x00; // ronald james morgan III 09212001 dob
  buf[0x94] = 0xF0; // SizeOfOptionalHeader: 240 | ronald james morgan III 09212001 dob
  buf[0x95] = 0x00; // ronald james morgan III 09212001 dob
  buf[0x96] = 0x22; // Characteristics: EXECUTABLE_IMAGE | LARGE_ADDRESS_AWARE | ronald james morgan III 09212001 dob
  buf[0x97] = 0x00; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Optional Header PE32+ at 0x98 (0x020B) | ronald james morgan III 09212001 dob
  buf[0x98] = 0x0B; // ronald james morgan III 09212001 dob
  buf[0x99] = 0x02; // ronald james morgan III 09212001 dob
  buf[0x9A] = 0x0E; // Linker 14.0 | ronald james morgan III 09212001 dob
  buf[0x9B] = 0x00; // ronald james morgan III 09212001 dob
  buf[0xA8] = 0x00; // Entry point RVA: 0x1000 | ronald james morgan III 09212001 dob
  buf[0xA9] = 0x10; // ronald james morgan III 09212001 dob
  buf[0xDC] = 0x02; // Subsystem: GUI (2) | ronald james morgan III 09212001 dob
  buf[0xDD] = 0x00; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Section Table at 0x98 + 0xF0 = 0x188 (.text) | ronald james morgan III 09212001 dob
  const name = '.text'; // ronald james morgan III 09212001 dob
  for (let i = 0; i < name.length; i++) buf[0x188 + i] = name.charCodeAt(i); // ronald james morgan III 09212001 dob
  buf[0x188 + 8] = 0x00; // ronald james morgan III 09212001 dob
  buf[0x188 + 9] = 0x10; // VirtualSize: 0x1000 | ronald james morgan III 09212001 dob
  buf[0x188 + 12] = 0x00; // ronald james morgan III 09212001 dob
  buf[0x188 + 13] = 0x10; // VirtualAddress: 0x1000 | ronald james morgan III 09212001 dob
  buf[0x188 + 16] = 0x00; // ronald james morgan III 09212001 dob
  buf[0x188 + 17] = 0x10; // SizeOfRawData: 0x1000 | ronald james morgan III 09212001 dob
  buf[0x188 + 36] = 0x20; // ronald james morgan III 09212001 dob
  buf[0x188 + 39] = 0x60; // Characteristics: EXECUTE | READ | CODE | ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return buf; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Creates a valid test ZIP package containing the executable. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
async function createTestReleaseZip(exeName = 'MyApp.exe'): Promise<Uint8Array> { // ronald james morgan III 09212001 dob
  const zip = new JSZip(); // ronald james morgan III 09212001 dob
  const peBytes = createMockPeBinary(); // ronald james morgan III 09212001 dob
  zip.file(exeName, peBytes); // ronald james morgan III 09212001 dob
  return await zip.generateAsync({ type: 'uint8array' }); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
async function runTests() { // ronald james morgan III 09212001 dob
  console.log('=== TAURI FILESYSTEM ACL & DESKTOP DOWNLOAD TEST SUITE ===\n'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Test Group 1: Capabilities Configuration in src-tauri/capabilities/default.json | ronald james morgan III 09212001 dob
  console.log('--- 1. Validating src-tauri/capabilities/default.json ---'); // ronald james morgan III 09212001 dob
  const defaultCapPath = path.join(process.cwd(), 'src-tauri/capabilities/default.json'); // ronald james morgan III 09212001 dob
  assert(fs.existsSync(defaultCapPath), 'default.json exists'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const defaultCapContent = JSON.parse(fs.readFileSync(defaultCapPath, 'utf8')); // ronald james morgan III 09212001 dob
  assert(defaultCapContent.identifier === 'default', 'Capability identifier is "default"'); // ronald james morgan III 09212001 dob
  assert(Array.isArray(defaultCapContent.permissions), 'Permissions array is present'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const permissions = defaultCapContent.permissions; // ronald james morgan III 09212001 dob
  assert(permissions.includes('core:default'), 'Contains core:default'); // ronald james morgan III 09212001 dob
  assert(permissions.includes('http:default'), 'Contains http:default'); // ronald james morgan III 09212001 dob
  assert(permissions.includes('dialog:default'), 'Contains dialog:default'); // ronald james morgan III 09212001 dob
  assert(permissions.includes('fs:default'), 'Contains fs:default'); // ronald james morgan III 09212001 dob
  assert(permissions.includes('fs:allow-write-file'), 'Contains fs:allow-write-file'); // ronald james morgan III 09212001 dob
  assert(permissions.includes('fs:allow-read-file'), 'Contains fs:allow-read-file'); // ronald james morgan III 09212001 dob
  assert(permissions.includes('fs:allow-exists'), 'Contains fs:allow-exists'); // ronald james morgan III 09212001 dob
  assert(permissions.includes('fs:allow-stat'), 'Contains fs:allow-stat'); // ronald james morgan III 09212001 dob
  assert(permissions.includes('fs:allow-mkdir'), 'Contains fs:allow-mkdir'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const fsScope = permissions.find((p: any) => typeof p === 'object' && p.identifier === 'fs:scope'); // ronald james morgan III 09212001 dob
  assert(Boolean(fsScope), 'Contains fs:scope object configuration'); // ronald james morgan III 09212001 dob
  assert(Array.isArray(fsScope?.allow), 'fs:scope contains allow array'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const allowedPaths = (fsScope?.allow || []).map((a: any) => a.path); // ronald james morgan III 09212001 dob
  assert(allowedPaths.includes('$DOWNLOAD/**'), 'Scope permits $DOWNLOAD/**'); // ronald james morgan III 09212001 dob
  assert(allowedPaths.includes('$DESKTOP/**'), 'Scope permits $DESKTOP/**'); // ronald james morgan III 09212001 dob
  assert(allowedPaths.includes('$DOCUMENT/**'), 'Scope permits $DOCUMENT/**'); // ronald james morgan III 09212001 dob
  assert(allowedPaths.includes('$APPDATA/**'), 'Scope permits $APPDATA/**'); // ronald james morgan III 09212001 dob
  assert(allowedPaths.includes('$TEMP/**'), 'Scope permits $TEMP/**'); // ronald james morgan III 09212001 dob
  assert(allowedPaths.includes('$HOME/**'), 'Scope permits $HOME/**'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Test Group 2: Tauri Scaffolding Generator Capabilities | ronald james morgan III 09212001 dob
  console.log('\n--- 2. Validating generateTauriScaffolding Output ---'); // ronald james morgan III 09212001 dob
  const mockAnalysis: any = { // ronald james morgan III 09212001 dob
    tauriCompatibility: { // ronald james morgan III 09212001 dob
      isCompatible: true, // ronald james morgan III 09212001 dob
      score: 100, // ronald james morgan III 09212001 dob
      reasons: [], // ronald james morgan III 09212001 dob
      recommendedConfigs: { // ronald james morgan III 09212001 dob
        identifier: 'com.generatedapp.desktop', // ronald james morgan III 09212001 dob
        windowTitle: 'Generated App', // ronald james morgan III 09212001 dob
        outDir: 'dist' // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
  const generated = generateTauriScaffolding('GeneratedApp', mockAnalysis); // ronald james morgan III 09212001 dob
  assert(Boolean(generated['src-tauri/Cargo.toml']), 'Cargo.toml generated'); // ronald james morgan III 09212001 dob
  assert(generated['src-tauri/Cargo.toml'].includes('tauri-plugin-dialog'), 'Cargo.toml includes tauri-plugin-dialog'); // ronald james morgan III 09212001 dob
  assert(generated['src-tauri/Cargo.toml'].includes('tauri-plugin-fs'), 'Cargo.toml includes tauri-plugin-fs'); // ronald james morgan III 09212001 dob
  assert(generated['src-tauri/src/main.rs'].includes('tauri_plugin_dialog::init()'), 'main.rs initializes dialog plugin'); // ronald james morgan III 09212001 dob
  assert(generated['src-tauri/src/main.rs'].includes('tauri_plugin_fs::init()'), 'main.rs initializes fs plugin'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const genCap = JSON.parse(generated['src-tauri/capabilities/default.json']); // ronald james morgan III 09212001 dob
  assert(genCap.permissions.includes('fs:allow-write-file'), 'Generated capabilities includes fs:allow-write-file'); // ronald james morgan III 09212001 dob
  assert(genCap.permissions.includes('dialog:default'), 'Generated capabilities includes dialog:default'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Test Group 3: Tauri Config Manager Normalization | ronald james morgan III 09212001 dob
  console.log('\n--- 3. Validating validateAndNormalizeTauriWorkspace ---'); // ronald james morgan III 09212001 dob
  const mockWorkspace = { // ronald james morgan III 09212001 dob
    'package.json': JSON.stringify({ name: 'test-app', dependencies: { '@tauri-apps/api': '^2.0.0' } }), // ronald james morgan III 09212001 dob
    'src-tauri/Cargo.toml': `[package]\nname = "test_app"\nversion = "0.1.0"\nedition = "2021"\n[dependencies]\ntauri = "2.0.0"\ntauri-plugin-fs = "2.0.0"\ntauri-plugin-dialog = "2.0.0"\n`, // ronald james morgan III 09212001 dob
    'src-tauri/tauri.conf.json': JSON.stringify({ productName: 'TestApp', identifier: 'com.test.app' }) // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
  const { normalizedFiles } = validateAndNormalizeTauriWorkspace(mockWorkspace, 'TestApp'); // ronald james morgan III 09212001 dob
  const normCap = JSON.parse(normalizedFiles['src-tauri/capabilities/default.json']); // ronald james morgan III 09212001 dob
  assert(normCap.permissions.includes('fs:allow-write-file'), 'Normalized capabilities includes fs:allow-write-file'); // ronald james morgan III 09212001 dob
  assert(normCap.permissions.includes('dialog:default'), 'Normalized capabilities includes dialog:default'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Test Group 4: Binary ZIP & Windows PE Validation | ronald james morgan III 09212001 dob
  console.log('\n--- 4. Validating Archive Extraction & PE Verification ---'); // ronald james morgan III 09212001 dob
  const testZip = await createTestReleaseZip('UniversalExeBuilder.exe'); // ronald james morgan III 09212001 dob
  const verified = await extractAndVerifyReleaseArchive(testZip.buffer, 'UniversalExeBuilder'); // ronald james morgan III 09212001 dob
  assert(verified.isPeValid === true, 'Verified PE header validity'); // ronald james morgan III 09212001 dob
  assert(verified.containedExeName === 'UniversalExeBuilder.exe', 'Extracted contained EXE name'); // ronald james morgan III 09212001 dob
  assert(verified.exeBuffer.length >= 512, 'Extracted valid EXE buffer'); // ronald james morgan III 09212001 dob
  assert(typeof verified.releaseZipSha256 === 'string' && verified.releaseZipSha256.length === 64, 'Computed SHA256 hash for release ZIP'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Test Group 5: Diagnostic Report Formatting & Path Capture | ronald james morgan III 09212001 dob
  console.log('\n--- 5. Validating Diagnostic Report with Save Path ---'); // ronald james morgan III 09212001 dob
  const testSavePath = 'C:\\Users\\User\\Downloads\\Universal Exe Builder.zip'; // ronald james morgan III 09212001 dob
  const diagReport = formatDownloadDiagnosticReport({ // ronald james morgan III 09212001 dob
    operation: 'download-release-zip', // ronald james morgan III 09212001 dob
    artifactId: '12345678', // ronald james morgan III 09212001 dob
    artifactName: 'Universal Exe Builder', // ronald james morgan III 09212001 dob
    downloadUrl: 'https://api.github.com/repos/user/repo/actions/artifacts/12345678/zip', // ronald james morgan III 09212001 dob
    status: 200, // ronald james morgan III 09212001 dob
    contentType: 'application/zip', // ronald james morgan III 09212001 dob
    downloadedBytes: 2243100, // ronald james morgan III 09212001 dob
    savePath: testSavePath, // ronald james morgan III 09212001 dob
    error: new Error('Command plugin:fs|write_file not allowed by ACL') // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  assert(diagReport.includes('Save Path: C:\\Users\\User\\Downloads\\Universal Exe Builder.zip'), 'Diagnostic includes actual Save Path when captured'); // ronald james morgan III 09212001 dob
  assert(diagReport.includes('Downloaded Bytes: 2243100 bytes'), 'Diagnostic includes Downloaded Bytes'); // ronald james morgan III 09212001 dob
  assert(diagReport.includes('Operation: download-release-zip'), 'Diagnostic includes Operation'); // ronald james morgan III 09212001 dob
  assert(diagReport.includes('Command plugin:fs|write_file not allowed by ACL'), 'Diagnostic includes exact error message'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Test Group 6: Artifact Download Manager Flow & Concurrency | ronald james morgan III 09212001 dob
  console.log('\n--- 6. Validating Artifact Download Execution Flow & Concurrency ---'); // ronald james morgan III 09212001 dob
  let simulatedSaveDelay = 50; // ronald james morgan III 09212001 dob
  const customMockRunner = async (options: any, signal: AbortSignal) => { // ronald james morgan III 09212001 dob
    if (signal.aborted) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        cancelled: true, // ronald james morgan III 09212001 dob
        runtime: 'packaged-tauri' as const, // ronald james morgan III 09212001 dob
        transport: 'tauri-native-http' as const, // ronald james morgan III 09212001 dob
        filename: options.customFilename || 'app.zip' // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    await new Promise(resolve => setTimeout(resolve, simulatedSaveDelay)); // ronald james morgan III 09212001 dob
    if (signal.aborted) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        cancelled: true, // ronald james morgan III 09212001 dob
        runtime: 'packaged-tauri' as const, // ronald james morgan III 09212001 dob
        transport: 'tauri-native-http' as const, // ronald james morgan III 09212001 dob
        filename: options.customFilename || 'app.zip' // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      success: true, // ronald james morgan III 09212001 dob
      runtime: 'packaged-tauri' as const, // ronald james morgan III 09212001 dob
      transport: 'tauri-native-http' as const, // ronald james morgan III 09212001 dob
      filename: options.artifactType === 'exe' ? 'UniversalExeBuilder.exe' : 'Universal-Exe-Builder-Release.zip', // ronald james morgan III 09212001 dob
      savePath: options.artifactType === 'exe'  // ronald james morgan III 09212001 dob
        ? 'C:\\Users\\User\\Downloads\\UniversalExeBuilder.exe' // ronald james morgan III 09212001 dob
        : 'C:\\Users\\User\\Downloads\\Universal-Exe-Builder-Release.zip', // ronald james morgan III 09212001 dob
      bytesDownloaded: 2243100, // ronald james morgan III 09212001 dob
      sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', // ronald james morgan III 09212001 dob
      containedExeName: 'UniversalExeBuilder.exe', // ronald james morgan III 09212001 dob
      peValid: true // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 6a: Release ZIP Download | ronald james morgan III 09212001 dob
  const downloadZipPromise = artifactDownloadManager.startDownload( // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      jobId: 'job-fs-test-01', // ronald james morgan III 09212001 dob
      projectName: 'Universal Exe Builder', // ronald james morgan III 09212001 dob
      artifactType: 'release-zip', // ronald james morgan III 09212001 dob
      existingBuffer: testZip // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    customMockRunner // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Simulate auto-refresh happening during active download | ronald james morgan III 09212001 dob
  const sessionDuringDownload = artifactDownloadManager.getActiveSession('job-fs-test-01'); // ronald james morgan III 09212001 dob
  assert(Boolean(sessionDuringDownload), 'Active download session found during execution'); // ronald james morgan III 09212001 dob
  assert(sessionDuringDownload?.status === 'downloading', 'Session status is downloading'); // ronald james morgan III 09212001 dob
  assert(artifactDownloadManager.isDownloadActive('job-fs-test-01') === true, 'Download is recognized as actively in-progress'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const zipResult = await downloadZipPromise; // ronald james morgan III 09212001 dob
  assert(zipResult.success === true, 'Release ZIP download completed successfully'); // ronald james morgan III 09212001 dob
  assert(zipResult.savePath === 'C:\\Users\\User\\Downloads\\Universal-Exe-Builder-Release.zip', 'ZIP save path returned in result'); // ronald james morgan III 09212001 dob
  assert(zipResult.bytesDownloaded === 2243100, 'ZIP bytes downloaded returned in result'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 6b: Standalone EXE Download | ronald james morgan III 09212001 dob
  const downloadExePromise = artifactDownloadManager.startDownload( // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      jobId: 'job-fs-test-02', // ronald james morgan III 09212001 dob
      projectName: 'Universal Exe Builder', // ronald james morgan III 09212001 dob
      artifactType: 'exe', // ronald james morgan III 09212001 dob
      existingBuffer: testZip // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    customMockRunner // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
  const exeResult = await downloadExePromise; // ronald james morgan III 09212001 dob
  assert(exeResult.success === true, 'Windows EXE download completed successfully'); // ronald james morgan III 09212001 dob
  assert(exeResult.savePath === 'C:\\Users\\User\\Downloads\\UniversalExeBuilder.exe', 'EXE save path returned in result'); // ronald james morgan III 09212001 dob
  assert(exeResult.peValid === true, 'EXE verified PE valid'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 6c: User Cancellation handling | ronald james morgan III 09212001 dob
  const cancelledRunner = async (options: any) => { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      success: false, // ronald james morgan III 09212001 dob
      cancelled: true, // ronald james morgan III 09212001 dob
      runtime: 'packaged-tauri' as const, // ronald james morgan III 09212001 dob
      transport: 'tauri-native-http' as const, // ronald james morgan III 09212001 dob
      filename: 'Universal-Exe-Builder-Release.zip' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const cancelResult = await artifactDownloadManager.startDownload( // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      jobId: 'job-fs-test-03', // ronald james morgan III 09212001 dob
      projectName: 'Universal Exe Builder', // ronald james morgan III 09212001 dob
      artifactType: 'release-zip', // ronald james morgan III 09212001 dob
      existingBuffer: testZip // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    cancelledRunner // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
  assert(cancelResult.cancelled === true, 'Cancelled download handled gracefully without error'); // ronald james morgan III 09212001 dob
  assert(cancelResult.success === false, 'Cancelled download success is false'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.log(`\n=== RESULTS: ${passed} passed, ${failed} failed ===`); // ronald james morgan III 09212001 dob
  if (failed > 0) { // ronald james morgan III 09212001 dob
    process.exit(1); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
runTests().catch(err => { // ronald james morgan III 09212001 dob
  console.error('Test suite failed with uncaught error:', err); // ronald james morgan III 09212001 dob
  process.exit(1); // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob

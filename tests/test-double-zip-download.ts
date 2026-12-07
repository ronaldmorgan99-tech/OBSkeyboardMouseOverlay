/** ronald james morgan III 09212001 dob
 * Regression and Verification Test Suite for Double-ZIP Download Format ronald james morgan III 09212001 dob
 *  ronald james morgan III 09212001 dob
 * Verifies the contract: ronald james morgan III 09212001 dob
 * OUTER ZIP (GitHub Actions artifact container) ronald james morgan III 09212001 dob
 * └── INNER RELEASE ZIP ronald james morgan III 09212001 dob
 *     ├── Executable (.exe) ronald james morgan III 09212001 dob
 *     ├── resources/ ronald james morgan III 09212001 dob
 *     └── other release files ronald james morgan III 09212001 dob
 *  ronald james morgan III 09212001 dob
 * Guarantees: ronald james morgan III 09212001 dob
 * 1. Double-ZIP structure is preserved without flattening or unwrapping. ronald james morgan III 09212001 dob
 * 2. Returned bytes are the exact outer ZIP archive. ronald james morgan III 09212001 dob
 * 3. Contained EXE PE validation succeeds. ronald james morgan III 09212001 dob
 * 4. Distinct SHA-256 hashes are reported for outer ZIP, inner ZIP, and EXE. ronald james morgan III 09212001 dob
 * 5. Failure classifications: ronald james morgan III 09212001 dob
 *    - ARTIFACT_DOWNLOAD_FAILED ronald james morgan III 09212001 dob
 *    - OUTER_ZIP_INVALID ronald james morgan III 09212001 dob
 *    - INNER_RELEASE_ZIP_NOT_FOUND ronald james morgan III 09212001 dob
 *    - INNER_RELEASE_ZIP_INVALID ronald james morgan III 09212001 dob
 *    - EXE_NOT_FOUND_IN_RELEASE ronald james morgan III 09212001 dob
 *    - INVALID_WINDOWS_EXE ronald james morgan III 09212001 dob
 * 6. Separate download modes for 'release-zip', 'exe', and 'source-zip'. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
import JSZip from 'jszip'; // ronald james morgan III 09212001 dob
import crypto from 'crypto'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  extractAndVerifyReleaseArchive, // ronald james morgan III 09212001 dob
  formatDownloadDiagnosticReport, // ronald james morgan III 09212001 dob
  downloadBuildArtifact, // ronald james morgan III 09212001 dob
  isLocalServerArtifactUrl, // ronald james morgan III 09212001 dob
  ArtifactVerificationError, // ronald james morgan III 09212001 dob
  DownloadArtifactOptions // ronald james morgan III 09212001 dob
} from '../src/services/desktopArtifactDownloader.js'; // ronald james morgan III 09212001 dob
import { artifactDownloadManager } from '../src/services/artifactDownloadManager.js'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
let passed = 0; // ronald james morgan III 09212001 dob
let failed = 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function assert(condition: boolean, msg: string) { // ronald james morgan III 09212001 dob
  if (condition) { // ronald james morgan III 09212001 dob
    console.log(`  ✓ PASS: ${msg}`); // ronald james morgan III 09212001 dob
    passed++; // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    console.error(`  ✗ FAIL: ${msg}`); // ronald james morgan III 09212001 dob
    failed++; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function computeSha256(buf: Uint8Array | ArrayBuffer): string { // ronald james morgan III 09212001 dob
  const uint8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf); // ronald james morgan III 09212001 dob
  return crypto.createHash('sha256').update(uint8).digest('hex'); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Creates an authentic mock Windows PE32+ (x64) executable binary. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
function createMockPeBinary(size = 4096): Uint8Array { // ronald james morgan III 09212001 dob
  const buf = new Uint8Array(size); // ronald james morgan III 09212001 dob
  // DOS MZ Header | ronald james morgan III 09212001 dob
  buf[0] = 0x4D; // 'M' | ronald james morgan III 09212001 dob
  buf[1] = 0x5A; // 'Z' | ronald james morgan III 09212001 dob
  // e_lfanew pointer at 0x3C | ronald james morgan III 09212001 dob
  buf[0x3c] = 0x80; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // NT PE Signature at 0x80 | ronald james morgan III 09212001 dob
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
  // Optional Header PE32+ (0x020B) at 0x98 | ronald james morgan III 09212001 dob
  buf[0x98] = 0x0B; // ronald james morgan III 09212001 dob
  buf[0x99] = 0x02; // ronald james morgan III 09212001 dob
  buf[0x9A] = 0x0E; // Linker version 14.0 | ronald james morgan III 09212001 dob
  buf[0x9B] = 0x00; // ronald james morgan III 09212001 dob
  buf[0xA8] = 0x00; // Entry point RVA: 0x1000 | ronald james morgan III 09212001 dob
  buf[0xA9] = 0x10; // ronald james morgan III 09212001 dob
  buf[0xDC] = 0x02; // Subsystem: Windows GUI (2) | ronald james morgan III 09212001 dob
  buf[0xDD] = 0x00; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Section Header (.text) at 0x98 + 0xF0 = 0x188 | ronald james morgan III 09212001 dob
  const sectionName = '.text'; // ronald james morgan III 09212001 dob
  for (let i = 0; i < sectionName.length; i++) { // ronald james morgan III 09212001 dob
    buf[0x188 + i] = sectionName.charCodeAt(i); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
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
async function runTestSuite() { // ronald james morgan III 09212001 dob
  console.log('================================================================'); // ronald james morgan III 09212001 dob
  console.log('RUNNING DOUBLE-ZIP ARTIFACT DOWNLOAD REGRESSION TEST SUITE'); // ronald james morgan III 09212001 dob
  console.log('================================================================\n'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST 1: Double-ZIP Fixture Contract & Archive Integrity | ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('[TEST 1] Testing Double-ZIP Archive Contract & Verification...'); // ronald james morgan III 09212001 dob
  const peBytes = createMockPeBinary(); // ronald james morgan III 09212001 dob
  const rawExeSha = computeSha256(peBytes); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Inner release ZIP | ronald james morgan III 09212001 dob
  const innerZip = new JSZip(); // ronald james morgan III 09212001 dob
  innerZip.file('TestApplication.exe', peBytes); // ronald james morgan III 09212001 dob
  innerZip.file('README.txt', 'TestApplication Windows Native Release\nDouble-click TestApplication.exe to launch.'); // ronald james morgan III 09212001 dob
  innerZip.file('build-report.json', JSON.stringify({ project: 'TestApplication', arch: 'x64' }, null, 2)); // ronald james morgan III 09212001 dob
  innerZip.file('resources/config.json', JSON.stringify({ mode: 'production' }, null, 2)); // ronald james morgan III 09212001 dob
  const innerZipBuffer = await innerZip.generateAsync({ type: 'arraybuffer' }); // ronald james morgan III 09212001 dob
  const rawInnerSha = computeSha256(innerZipBuffer); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Outer artifact ZIP (as produced by GitHub Actions upload-artifact) | ronald james morgan III 09212001 dob
  const outerZip = new JSZip(); // ronald james morgan III 09212001 dob
  outerZip.file('TestApplication-Windows-BuildPackage.zip', innerZipBuffer); // ronald james morgan III 09212001 dob
  const outerZipBuffer = await outerZip.generateAsync({ type: 'arraybuffer' }); // ronald james morgan III 09212001 dob
  const rawOuterSha = computeSha256(outerZipBuffer); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Verify outer archive | ronald james morgan III 09212001 dob
  const verified = await extractAndVerifyReleaseArchive(outerZipBuffer, 'TestApplication'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  assert(verified.outerZipBuffer.byteLength === outerZipBuffer.byteLength, 'outer ZIP valid (byte size matches original)'); // ronald james morgan III 09212001 dob
  assert(verified.isDoubleZip === true, 'isDoubleZip flag is true'); // ronald james morgan III 09212001 dob
  assert(verified.innerZipName === 'TestApplication-Windows-BuildPackage.zip', 'inner release ZIP found'); // ronald james morgan III 09212001 dob
  assert(verified.containedExeName === 'TestApplication.exe', 'EXE found inside inner ZIP'); // ronald james morgan III 09212001 dob
  assert(verified.isPeValid === true, 'EXE PE validation PASS'); // ronald james morgan III 09212001 dob
  assert(verified.peReport?.passed === true, 'PE report confirms authentic Windows binary'); // ronald james morgan III 09212001 dob
  assert(verified.peReport?.peHeader?.subsystem.includes('WINDOWS_GUI'), 'PE subsystem correctly identified as Windows GUI'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Check returned bytes are outer ZIP and NOT flattened | ronald james morgan III 09212001 dob
  assert(verified.outerZipBuffer === outerZipBuffer, 'returned bytes are EXACT outer ZIP'); // ronald james morgan III 09212001 dob
  assert(verified.releaseZipBuffer === outerZipBuffer, 'releaseZipBuffer alias references outer ZIP'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Inspect returned buffer to confirm it still contains the inner ZIP and has NOT been flattened | ronald james morgan III 09212001 dob
  const reloaded = await new JSZip().loadAsync(verified.outerZipBuffer); // ronald james morgan III 09212001 dob
  const reloadedKeys = Object.keys(reloaded.files); // ronald james morgan III 09212001 dob
  assert(reloadedKeys.includes('TestApplication-Windows-BuildPackage.zip'), 'returned archive still contains inner ZIP'); // ronald james morgan III 09212001 dob
  assert(!reloadedKeys.includes('TestApplication.exe'), 'returned outer ZIP has NOT been flattened'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST 2: SHA-256 Digest Preservation Across Layers | ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 2] Testing SHA-256 Digest Preservation Across Layers...'); // ronald james morgan III 09212001 dob
  assert(verified.outerZipSha256 === rawOuterSha, `OUTER_ARTIFACT_SHA256 matches outer ZIP (${verified.outerZipSha256})`); // ronald james morgan III 09212001 dob
  assert(verified.innerZipSha256 === rawInnerSha, `INNER_RELEASE_ZIP_SHA256 matches inner ZIP (${verified.innerZipSha256})`); // ronald james morgan III 09212001 dob
  assert(verified.exeSha256 === rawExeSha, `CONTAINED_EXE_SHA256 matches executable (${verified.exeSha256})`); // ronald james morgan III 09212001 dob
  assert(verified.outerZipSha256 !== verified.innerZipSha256, 'Outer ZIP hash differs from Inner ZIP hash'); // ronald james morgan III 09212001 dob
  assert(verified.outerZipSha256 !== verified.exeSha256, 'Outer ZIP hash differs from EXE hash'); // ronald james morgan III 09212001 dob
  assert(verified.innerZipSha256 !== verified.exeSha256, 'Inner ZIP hash differs from EXE hash'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST 3: Failure Classification - OUTER_ZIP_INVALID | ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 3] Testing Failure Classification: OUTER_ZIP_INVALID...'); // ronald james morgan III 09212001 dob
  let outerZipInvalidCaught = false; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const invalidZipBytes = new Uint8Array([0x00, 0x01, 0x02, 0x03]); // Non-PK header | ronald james morgan III 09212001 dob
    await extractAndVerifyReleaseArchive(invalidZipBytes.buffer, 'TestApp'); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    outerZipInvalidCaught = true; // ronald james morgan III 09212001 dob
    assert(err instanceof ArtifactVerificationError, 'Error is instance of ArtifactVerificationError'); // ronald james morgan III 09212001 dob
    assert(err.code === 'OUTER_ZIP_INVALID', 'Classified as OUTER_ZIP_INVALID'); // ronald james morgan III 09212001 dob
    assert(err.message.includes('OUTER_ZIP_INVALID'), 'Message includes classification code'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  assert(outerZipInvalidCaught, 'Non-PK outer payload rejected with OUTER_ZIP_INVALID'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Empty buffer | ronald james morgan III 09212001 dob
  let emptyOuterCaught = false; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    await extractAndVerifyReleaseArchive(new ArrayBuffer(0), 'TestApp'); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    emptyOuterCaught = true; // ronald james morgan III 09212001 dob
    assert(err.code === 'OUTER_ZIP_INVALID', 'Empty buffer rejected with OUTER_ZIP_INVALID'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  assert(emptyOuterCaught, 'Empty buffer correctly rejected'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST 4: Failure Classification - INNER_RELEASE_ZIP_NOT_FOUND | ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 4] Testing Failure Classification: INNER_RELEASE_ZIP_NOT_FOUND...'); // ronald james morgan III 09212001 dob
  let innerZipNotFoundCaught = false; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const zipWithOnlyText = new JSZip(); // ronald james morgan III 09212001 dob
    zipWithOnlyText.file('notes.txt', 'No release zip and no executable here.'); // ronald james morgan III 09212001 dob
    const buf = await zipWithOnlyText.generateAsync({ type: 'arraybuffer' }); // ronald james morgan III 09212001 dob
    await extractAndVerifyReleaseArchive(buf, 'TestApp', { ensureDoubleZip: false }); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    innerZipNotFoundCaught = true; // ronald james morgan III 09212001 dob
    assert(err.code === 'INNER_RELEASE_ZIP_NOT_FOUND', 'Classified as INNER_RELEASE_ZIP_NOT_FOUND'); // ronald james morgan III 09212001 dob
    assert(err.message.includes('INNER_RELEASE_ZIP_NOT_FOUND'), 'Message includes INNER_RELEASE_ZIP_NOT_FOUND'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  assert(innerZipNotFoundCaught, 'Outer ZIP lacking inner release package rejected with INNER_RELEASE_ZIP_NOT_FOUND'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST 5: Failure Classification - INNER_RELEASE_ZIP_INVALID | ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 5] Testing Failure Classification: INNER_RELEASE_ZIP_INVALID...'); // ronald james morgan III 09212001 dob
  let corruptInnerCaught = false; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const outerWithCorruptInner = new JSZip(); // ronald james morgan III 09212001 dob
    outerWithCorruptInner.file('corrupt-release.zip', new Uint8Array([0x50, 0x4B, 0xFF, 0xFF, 0x00, 0x00])); // Malformed ZIP | ronald james morgan III 09212001 dob
    const buf = await outerWithCorruptInner.generateAsync({ type: 'arraybuffer' }); // ronald james morgan III 09212001 dob
    await extractAndVerifyReleaseArchive(buf, 'TestApp'); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    corruptInnerCaught = true; // ronald james morgan III 09212001 dob
    assert(err.code === 'INNER_RELEASE_ZIP_INVALID', 'Classified as INNER_RELEASE_ZIP_INVALID'); // ronald james morgan III 09212001 dob
    assert(err.message.includes('INNER_RELEASE_ZIP_INVALID'), 'Message includes INNER_RELEASE_ZIP_INVALID'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  assert(corruptInnerCaught, 'Corrupt inner ZIP rejected with INNER_RELEASE_ZIP_INVALID'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST 6: Failure Classification - EXE_NOT_FOUND_IN_RELEASE | ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 6] Testing Failure Classification: EXE_NOT_FOUND_IN_RELEASE...'); // ronald james morgan III 09212001 dob
  let exeNotFoundCaught = false; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const innerWithoutExe = new JSZip(); // ronald james morgan III 09212001 dob
    innerWithoutExe.file('README.txt', 'Only docs, no binary.'); // ronald james morgan III 09212001 dob
    const innerBuf = await innerWithoutExe.generateAsync({ type: 'arraybuffer' }); // ronald james morgan III 09212001 dob
    const outerContainer = new JSZip(); // ronald james morgan III 09212001 dob
    outerContainer.file('release-no-exe.zip', innerBuf); // ronald james morgan III 09212001 dob
    const outerBuf = await outerContainer.generateAsync({ type: 'arraybuffer' }); // ronald james morgan III 09212001 dob
    await extractAndVerifyReleaseArchive(outerBuf, 'TestApp'); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    exeNotFoundCaught = true; // ronald james morgan III 09212001 dob
    assert(err.code === 'EXE_NOT_FOUND_IN_RELEASE', 'Classified as EXE_NOT_FOUND_IN_RELEASE'); // ronald james morgan III 09212001 dob
    assert(err.message.includes('EXE_NOT_FOUND_IN_RELEASE'), 'Message includes EXE_NOT_FOUND_IN_RELEASE'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  assert(exeNotFoundCaught, 'Inner release ZIP missing executable rejected with EXE_NOT_FOUND_IN_RELEASE'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST 7: Failure Classification - INVALID_WINDOWS_EXE | ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 7] Testing Failure Classification: INVALID_WINDOWS_EXE...'); // ronald james morgan III 09212001 dob
  let invalidExeCaught = false; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const innerWithFakeExe = new JSZip(); // ronald james morgan III 09212001 dob
    innerWithFakeExe.file('TestApp.exe', new TextEncoder().encode('THIS IS A FAKE EXE FILE NOT A PE BINARY')); // ronald james morgan III 09212001 dob
    const innerBuf = await innerWithFakeExe.generateAsync({ type: 'arraybuffer' }); // ronald james morgan III 09212001 dob
    const outerContainer = new JSZip(); // ronald james morgan III 09212001 dob
    outerContainer.file('release-fake-exe.zip', innerBuf); // ronald james morgan III 09212001 dob
    const outerBuf = await outerContainer.generateAsync({ type: 'arraybuffer' }); // ronald james morgan III 09212001 dob
    await extractAndVerifyReleaseArchive(outerBuf, 'TestApp'); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    invalidExeCaught = true; // ronald james morgan III 09212001 dob
    assert(err.code === 'INVALID_WINDOWS_EXE', 'Classified as INVALID_WINDOWS_EXE'); // ronald james morgan III 09212001 dob
    assert(err.message.includes('INVALID_WINDOWS_EXE'), 'Message includes INVALID_WINDOWS_EXE'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  assert(invalidExeCaught, 'Non-PE binary inside inner release ZIP rejected with INVALID_WINDOWS_EXE'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST 8: downloadBuildArtifact - Mode: 'release-zip' | ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 8] Testing downloadBuildArtifact with artifactType: release-zip...'); // ronald james morgan III 09212001 dob
  const releaseZipResult = await downloadBuildArtifact({ // ronald james morgan III 09212001 dob
    jobId: 'job-regression-test', // ronald james morgan III 09212001 dob
    projectName: 'Open Codex Ai Agent', // ronald james morgan III 09212001 dob
    artifactType: 'release-zip', // ronald james morgan III 09212001 dob
    existingBuffer: outerZipBuffer // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  assert(releaseZipResult.success === true, 'Download operation succeeded'); // ronald james morgan III 09212001 dob
  assert(releaseZipResult.bytesDownloaded === outerZipBuffer.byteLength, 'Downloaded bytes equal outer ZIP size'); // ronald james morgan III 09212001 dob
  assert(releaseZipResult.sha256 === rawOuterSha, 'Returned sha256 matches outer ZIP hash'); // ronald james morgan III 09212001 dob
  assert(releaseZipResult.outerZipSha256 === rawOuterSha, 'outerZipSha256 matches outer ZIP hash'); // ronald james morgan III 09212001 dob
  assert(releaseZipResult.innerZipSha256 === rawInnerSha, 'innerZipSha256 matches inner ZIP hash'); // ronald james morgan III 09212001 dob
  assert(releaseZipResult.exeSha256 === rawExeSha, 'exeSha256 matches EXE hash'); // ronald james morgan III 09212001 dob
  assert(releaseZipResult.containedExeName === 'TestApplication.exe', 'Identified contained executable name'); // ronald james morgan III 09212001 dob
  assert(releaseZipResult.peValid === true, 'PE validation confirmed true'); // ronald james morgan III 09212001 dob
  assert(releaseZipResult.isDoubleZip === true, 'Double-ZIP structure confirmed true'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST 9: downloadBuildArtifact - Mode: 'exe' (Direct Binary Download) | ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 9] Testing downloadBuildArtifact with artifactType: exe...'); // ronald james morgan III 09212001 dob
  const exeResult = await downloadBuildArtifact({ // ronald james morgan III 09212001 dob
    jobId: 'job-regression-test', // ronald james morgan III 09212001 dob
    projectName: 'Open Codex Ai Agent', // ronald james morgan III 09212001 dob
    artifactType: 'exe', // ronald james morgan III 09212001 dob
    existingBuffer: outerZipBuffer // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  assert(exeResult.success === true, 'Direct EXE download succeeded'); // ronald james morgan III 09212001 dob
  assert(exeResult.bytesDownloaded === peBytes.length, 'Downloaded bytes equal raw EXE size'); // ronald james morgan III 09212001 dob
  assert(exeResult.sha256 === rawExeSha, 'Returned sha256 matches EXE hash directly'); // ronald james morgan III 09212001 dob
  assert(exeResult.filename === 'TestApplication.exe', 'Filename is the executable'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST 10: Diagnostic Report Formatting & Sections | ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 10] Testing Diagnostic Report Formatting & Headings...'); // ronald james morgan III 09212001 dob
  const testReport = formatDownloadDiagnosticReport({ // ronald james morgan III 09212001 dob
    operation: 'download-release-zip', // ronald james morgan III 09212001 dob
    artifactId: '87654321', // ronald james morgan III 09212001 dob
    artifactName: 'Open-Codex-Ai-Agent-windows-build', // ronald james morgan III 09212001 dob
    downloadUrl: 'https://api.github.com/repos/user/repo/actions/artifacts/87654321/zip', // ronald james morgan III 09212001 dob
    status: 200, // ronald james morgan III 09212001 dob
    contentType: 'application/zip', // ronald james morgan III 09212001 dob
    downloadedBytes: outerZipBuffer.byteLength, // ronald james morgan III 09212001 dob
    outerZipStatus: 'VALID', // ronald james morgan III 09212001 dob
    innerReleaseZipStatus: 'FOUND', // ronald james morgan III 09212001 dob
    containedExeName: 'Open Codex Ai Agent.exe', // ronald james morgan III 09212001 dob
    exePeStatus: 'VALID', // ronald james morgan III 09212001 dob
    outerZipSha256: rawOuterSha, // ronald james morgan III 09212001 dob
    innerZipSha256: rawInnerSha, // ronald james morgan III 09212001 dob
    exeSha256: rawExeSha, // ronald james morgan III 09212001 dob
    savePath: 'C:\\Users\\User\\Downloads\\Open-Codex-Ai-Agent-windows-build-artifact.zip' // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  assert(testReport.includes('Operation: download-release-zip'), 'Report includes Operation'); // ronald james morgan III 09212001 dob
  assert(testReport.includes('OUTER ZIP:\nVALID'), 'Report includes OUTER ZIP: VALID'); // ronald james morgan III 09212001 dob
  assert(testReport.includes('INNER RELEASE ZIP:\nFOUND'), 'Report includes INNER RELEASE ZIP: FOUND'); // ronald james morgan III 09212001 dob
  assert(testReport.includes('CONTAINED EXE:\nOpen Codex Ai Agent.exe'), 'Report includes CONTAINED EXE'); // ronald james morgan III 09212001 dob
  assert(testReport.includes('EXE PE:\nVALID'), 'Report includes EXE PE: VALID'); // ronald james morgan III 09212001 dob
  assert(testReport.includes(`Outer ZIP SHA256: ${rawOuterSha}`), 'Report includes Outer ZIP SHA256'); // ronald james morgan III 09212001 dob
  assert(testReport.includes(`Inner ZIP SHA256: ${rawInnerSha}`), 'Report includes Inner ZIP SHA256'); // ronald james morgan III 09212001 dob
  assert(testReport.includes(`EXE SHA256: ${rawExeSha}`), 'Report includes EXE SHA256'); // ronald james morgan III 09212001 dob
  assert(testReport.includes('Saved Path: C:\\Users\\User\\Downloads\\Open-Codex-Ai-Agent-windows-build-artifact.zip'), 'Report includes Saved Path'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST 11: Artifact Download State Machine Snapshot & Concurrency Guard | ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 11] Testing ArtifactDownloadManager snapshotting with double-zip...'); // ronald james morgan III 09212001 dob
  let lastSession: any = null; // ronald james morgan III 09212001 dob
  const unsubscribe = artifactDownloadManager.subscribe('job-manager-test', (session) => { // ronald james morgan III 09212001 dob
    if (session) lastSession = session; // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const managerResult = await artifactDownloadManager.startDownload({ // ronald james morgan III 09212001 dob
    jobId: 'job-manager-test', // ronald james morgan III 09212001 dob
    projectName: 'TestApplication', // ronald james morgan III 09212001 dob
    artifactType: 'release-zip', // ronald james morgan III 09212001 dob
    existingBuffer: outerZipBuffer // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  assert(managerResult.success === true, 'DownloadManager execution succeeded'); // ronald james morgan III 09212001 dob
  assert(lastSession !== null, 'Listener received session updates'); // ronald james morgan III 09212001 dob
  assert(lastSession.status === 'completed', 'Session transitioned to completed'); // ronald james morgan III 09212001 dob
  assert(lastSession.isDoubleZip === true, 'Session snapshot captures isDoubleZip: true'); // ronald james morgan III 09212001 dob
  assert(lastSession.outerZipSha256 === rawOuterSha, 'Session snapshot captures outerZipSha256'); // ronald james morgan III 09212001 dob
  assert(lastSession.innerZipSha256 === rawInnerSha, 'Session snapshot captures innerZipSha256'); // ronald james morgan III 09212001 dob
  assert(lastSession.exeSha256 === rawExeSha, 'Session snapshot captures exeSha256'); // ronald james morgan III 09212001 dob
  unsubscribe(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST 12: Single-ZIP wrapping for Browser/Preview Consistency (Requirement 14) | ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 12] Testing Single-to-Double ZIP wrapping for Browser Preview consistency...'); // ronald james morgan III 09212001 dob
  // Simulate single release ZIP with EXE directly (e.g. local preview or worker fallback) | ronald james morgan III 09212001 dob
  const singleReleaseZip = new JSZip(); // ronald james morgan III 09212001 dob
  singleReleaseZip.file('PreviewApp.exe', peBytes); // ronald james morgan III 09212001 dob
  singleReleaseZip.file('README.txt', 'Preview application'); // ronald james morgan III 09212001 dob
  const singleZipBuffer = await singleReleaseZip.generateAsync({ type: 'arraybuffer' }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const previewVerified = await extractAndVerifyReleaseArchive(singleZipBuffer, 'PreviewApp', { // ronald james morgan III 09212001 dob
    ensureDoubleZip: true // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  assert(previewVerified.isDoubleZip === true, 'Wrapped single ZIP into double-ZIP archive'); // ronald james morgan III 09212001 dob
  assert(previewVerified.containedExeName === 'PreviewApp.exe', 'Contained executable found in wrapped archive'); // ronald james morgan III 09212001 dob
  assert(previewVerified.isPeValid === true, 'PE verified in wrapped archive'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Verify the outer container contains the inner release ZIP | ronald james morgan III 09212001 dob
  const previewOuterLoaded = await new JSZip().loadAsync(previewVerified.outerZipBuffer); // ronald james morgan III 09212001 dob
  const previewOuterFiles = Object.keys(previewOuterLoaded.files); // ronald james morgan III 09212001 dob
  const foundInnerZip = previewOuterFiles.find(f => f.endsWith('.zip')); // ronald james morgan III 09212001 dob
  assert(Boolean(foundInnerZip), `Outer container contains inner release ZIP (${foundInnerZip})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST 13: Local Server Multi-Chunk Download & Raw EXE Download (Cloud Run >32 MiB Bypass) | ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 13] Testing local server chunked download (?offset=&length=) and direct raw .exe download...'); // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    isLocalServerArtifactUrl('/api/worker/jobs/job-mvy65oyl-1x62/download-release') === true, // ronald james morgan III 09212001 dob
    'isLocalServerArtifactUrl recognizes relative /api/worker/jobs/:id/download-release' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    isLocalServerArtifactUrl('https://ais-dev-example.run.app/api/worker/jobs/job-mvy65oyl-1x62/download-release') === true, // ronald james morgan III 09212001 dob
    'isLocalServerArtifactUrl recognizes full origin /api/worker/jobs/:id/download-release' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    isLocalServerArtifactUrl('https://api.github.com/repos/owner/repo/releases/assets/12345') === false, // ronald james morgan III 09212001 dob
    'isLocalServerArtifactUrl returns false for external GitHub API URLs' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const originalFetch = globalThis.fetch; // ronald james morgan III 09212001 dob
  let chunkRequestsCount = 0; // ronald james morgan III 09212001 dob
  const simulatedChunkCap = 512; // Force multiple chunks over outerZipBuffer | ronald james morgan III 09212001 dob
  const outerZipBytes = new Uint8Array(outerZipBuffer); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  globalThis.fetch = async (input: any): Promise<Response> => { // ronald james morgan III 09212001 dob
    const urlStr = typeof input === 'string' ? input : input?.url || String(input); // ronald james morgan III 09212001 dob
    const parsed = new URL(urlStr, 'http://localhost:3000'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (parsed.pathname === '/api/worker/jobs/job-chunk-test/download-release') { // ronald james morgan III 09212001 dob
      const offsetParam = parsed.searchParams.get('offset'); // ronald james morgan III 09212001 dob
      const lengthParam = parsed.searchParams.get('length'); // ronald james morgan III 09212001 dob
      if (offsetParam === null || lengthParam === null) { // ronald james morgan III 09212001 dob
        // Simulate Cloud Run Google Frontend HTTP 500 when an unchunked full response is attempted | ronald james morgan III 09212001 dob
        return new Response(null, { status: 500, statusText: 'Internal Server Error' }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      chunkRequestsCount++; // ronald james morgan III 09212001 dob
      const start = parseInt(offsetParam, 10); // ronald james morgan III 09212001 dob
      const reqLen = Math.min(simulatedChunkCap, parseInt(lengthParam, 10), outerZipBytes.byteLength - start); // ronald james morgan III 09212001 dob
      const slice = outerZipBytes.slice(start, start + reqLen); // ronald james morgan III 09212001 dob
      return new Response(slice, { // ronald james morgan III 09212001 dob
        status: 200, // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/zip', // ronald james morgan III 09212001 dob
          'Content-Disposition': 'attachment; filename="Universal-Exe-Builder-v1.0.0.zip"', // ronald james morgan III 09212001 dob
          'X-Artifact-Total-Length': String(outerZipBytes.byteLength), // ronald james morgan III 09212001 dob
          'X-Artifact-Chunk-Offset': String(start), // ronald james morgan III 09212001 dob
          'X-Artifact-Chunk-Length': String(slice.byteLength), // ronald james morgan III 09212001 dob
          'Content-Range': `bytes ${start}-${start + slice.byteLength - 1}/${outerZipBytes.byteLength}` // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (parsed.pathname === '/api/worker/jobs/job-chunk-test/download-exe') { // ronald james morgan III 09212001 dob
      return new Response(peBytes, { // ronald james morgan III 09212001 dob
        status: 200, // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/vnd.microsoft.portable-executable', // ronald james morgan III 09212001 dob
          'Content-Disposition': 'attachment; filename="Universal EXE Builder_1.0.0_x64-setup.exe"', // ronald james morgan III 09212001 dob
          'X-Artifact-Total-Length': String(peBytes.byteLength) // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return new Response('Not Found', { status: 404 }); // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const chunkedZipResult = await downloadBuildArtifact({ // ronald james morgan III 09212001 dob
      jobId: 'job-chunk-test', // ronald james morgan III 09212001 dob
      projectName: 'Universal Exe Builder', // ronald james morgan III 09212001 dob
      artifactType: 'release-zip', // ronald james morgan III 09212001 dob
      customDownloadUrl: '/api/worker/jobs/job-chunk-test/download-release' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(chunkedZipResult.success === true, 'Chunked release-zip download via local customDownloadUrl succeeded'); // ronald james morgan III 09212001 dob
    assert(chunkRequestsCount >= 2, `Downloaded release ZIP across multiple bounded chunks (${chunkRequestsCount} chunks)`); // ronald james morgan III 09212001 dob
    assert(chunkedZipResult.outerZipSha256 === rawOuterSha, 'Reassembled multi-chunk outer ZIP matches exact SHA-256'); // ronald james morgan III 09212001 dob
    assert(chunkedZipResult.innerZipSha256 === rawInnerSha, 'Reassembled multi-chunk inner ZIP matches exact SHA-256'); // ronald james morgan III 09212001 dob
    assert(chunkedZipResult.exeSha256 === rawExeSha, 'Reassembled multi-chunk EXE matches exact SHA-256'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const rawExeResult = await downloadBuildArtifact({ // ronald james morgan III 09212001 dob
      jobId: 'job-chunk-test', // ronald james morgan III 09212001 dob
      projectName: 'Universal Exe Builder', // ronald james morgan III 09212001 dob
      artifactType: 'exe', // ronald james morgan III 09212001 dob
      customDownloadUrl: '/api/worker/jobs/job-chunk-test/download-exe' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(rawExeResult.success === true, 'Direct raw .exe download from /download-exe succeeded'); // ronald james morgan III 09212001 dob
    assert(rawExeResult.peValid === true, 'Direct raw .exe passed PE validation'); // ronald james morgan III 09212001 dob
    assert(rawExeResult.exeSha256 === rawExeSha, 'Direct raw .exe SHA-256 matches expected digest'); // ronald james morgan III 09212001 dob
  } finally { // ronald james morgan III 09212001 dob
    globalThis.fetch = originalFetch; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.log('\n================================================================'); // ronald james morgan III 09212001 dob
  console.log(`DOUBLE-ZIP TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`); // ronald james morgan III 09212001 dob
  console.log('================================================================'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (failed > 0) { // ronald james morgan III 09212001 dob
    process.exit(1); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
runTestSuite().catch((err) => { // ronald james morgan III 09212001 dob
  console.error('Fatal error in double-zip test suite:', err); // ronald james morgan III 09212001 dob
  process.exit(1); // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob

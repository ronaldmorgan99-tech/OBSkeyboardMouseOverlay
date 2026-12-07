import JSZip from 'jszip'; // ronald james morgan III 09212001 dob
import crypto from 'crypto'; // ronald james morgan III 09212001 dob
import fs from 'fs'; // ronald james morgan III 09212001 dob
import path from 'path'; // ronald james morgan III 09212001 dob
import { workerManager, QueuedBuildJob, verifyZipIntegrity } from '../server/workerManager.js'; // ronald james morgan III 09212001 dob
import { validatePeExecutableStructure } from '../server/peValidator.js'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function computeSha256(buf: Uint8Array): string { // ronald james morgan III 09212001 dob
  return crypto.createHash('sha256').update(buf).digest('hex'); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Creates a structurally valid PE32+ (x64) executable binary buffer. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
function createValidTestPeBinary(): Uint8Array { // ronald james morgan III 09212001 dob
  const buffer = new Uint8Array(4096); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 1. DOS Header | ronald james morgan III 09212001 dob
  buffer[0] = 0x4D; // 'M' | ronald james morgan III 09212001 dob
  buffer[1] = 0x5A; // 'Z' | ronald james morgan III 09212001 dob
  const e_lfanew = 0x80; // 128 | ronald james morgan III 09212001 dob
  buffer[0x3C] = e_lfanew; // ronald james morgan III 09212001 dob
  buffer[0x3D] = 0; // ronald james morgan III 09212001 dob
  buffer[0x3E] = 0; // ronald james morgan III 09212001 dob
  buffer[0x3F] = 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 2. PE Signature 'PE\0\0' | ronald james morgan III 09212001 dob
  buffer[e_lfanew] = 0x50;     // 'P' | ronald james morgan III 09212001 dob
  buffer[e_lfanew + 1] = 0x45; // 'E' | ronald james morgan III 09212001 dob
  buffer[e_lfanew + 2] = 0x00; // ronald james morgan III 09212001 dob
  buffer[e_lfanew + 3] = 0x00; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 3. COFF Header (20 bytes) | ronald james morgan III 09212001 dob
  const coffOffset = e_lfanew + 4; // 132 | ronald james morgan III 09212001 dob
  // Machine: AMD64 (0x8664) | ronald james morgan III 09212001 dob
  buffer[coffOffset] = 0x64; // ronald james morgan III 09212001 dob
  buffer[coffOffset + 1] = 0x86; // ronald james morgan III 09212001 dob
  // Number of Sections: 2 | ronald james morgan III 09212001 dob
  buffer[coffOffset + 2] = 0x02; // ronald james morgan III 09212001 dob
  buffer[coffOffset + 3] = 0x00; // ronald james morgan III 09212001 dob
  // SizeOfOptionalHeader: 240 (0x00F0) | ronald james morgan III 09212001 dob
  buffer[coffOffset + 16] = 0xF0; // ronald james morgan III 09212001 dob
  buffer[coffOffset + 17] = 0x00; // ronald james morgan III 09212001 dob
  // Characteristics: 0x0022 | ronald james morgan III 09212001 dob
  buffer[coffOffset + 18] = 0x22; // ronald james morgan III 09212001 dob
  buffer[coffOffset + 19] = 0x00; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 4. Optional Header PE32+ (240 bytes) | ronald james morgan III 09212001 dob
  const optOffset = coffOffset + 20; // 152 | ronald james morgan III 09212001 dob
  // Magic: 0x020B (PE32+) | ronald james morgan III 09212001 dob
  buffer[optOffset] = 0x0B; // ronald james morgan III 09212001 dob
  buffer[optOffset + 1] = 0x02; // ronald james morgan III 09212001 dob
  // Linker version: 14.0 | ronald james morgan III 09212001 dob
  buffer[optOffset + 2] = 14; // ronald james morgan III 09212001 dob
  buffer[optOffset + 3] = 0; // ronald james morgan III 09212001 dob
  // EntryPoint RVA: 0x1000 | ronald james morgan III 09212001 dob
  buffer[optOffset + 16] = 0x00; // ronald james morgan III 09212001 dob
  buffer[optOffset + 17] = 0x10; // ronald james morgan III 09212001 dob
  buffer[optOffset + 18] = 0x00; // ronald james morgan III 09212001 dob
  buffer[optOffset + 19] = 0x00; // ronald james morgan III 09212001 dob
  // Subsystem: 2 (IMAGE_SUBSYSTEM_WINDOWS_GUI) | ronald james morgan III 09212001 dob
  buffer[optOffset + 68] = 0x02; // ronald james morgan III 09212001 dob
  buffer[optOffset + 69] = 0x00; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 5. Section Table (at optOffset + 240 = 392) | ronald james morgan III 09212001 dob
  const secTableOffset = optOffset + 240; // ronald james morgan III 09212001 dob
  // Section 0: .text | ronald james morgan III 09212001 dob
  const textName = Buffer.from('.text\0\0\0'); // ronald james morgan III 09212001 dob
  textName.copy(Buffer.from(buffer.buffer, buffer.byteOffset + secTableOffset, 8)); // ronald james morgan III 09212001 dob
  // VirtualSize: 0x1000 | ronald james morgan III 09212001 dob
  buffer[secTableOffset + 8] = 0x00; // ronald james morgan III 09212001 dob
  buffer[secTableOffset + 9] = 0x10; // ronald james morgan III 09212001 dob
  // VirtualAddress: 0x1000 | ronald james morgan III 09212001 dob
  buffer[secTableOffset + 12] = 0x00; // ronald james morgan III 09212001 dob
  buffer[secTableOffset + 13] = 0x10; // ronald james morgan III 09212001 dob
  // SizeOfRawData: 0x1000 | ronald james morgan III 09212001 dob
  buffer[secTableOffset + 16] = 0x00; // ronald james morgan III 09212001 dob
  buffer[secTableOffset + 17] = 0x10; // ronald james morgan III 09212001 dob
  // Characteristics: 0x60000020 (IMAGE_SCN_MEM_EXECUTE | IMAGE_SCN_MEM_READ | IMAGE_SCN_CNT_CODE) | ronald james morgan III 09212001 dob
  buffer[secTableOffset + 36] = 0x20; // ronald james morgan III 09212001 dob
  buffer[secTableOffset + 37] = 0x00; // ronald james morgan III 09212001 dob
  buffer[secTableOffset + 38] = 0x00; // ronald james morgan III 09212001 dob
  buffer[secTableOffset + 39] = 0x60; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Section 1: .rdata | ronald james morgan III 09212001 dob
  const rdataOffset = secTableOffset + 40; // ronald james morgan III 09212001 dob
  const rdataName = Buffer.from('.rdata\0\0'); // ronald james morgan III 09212001 dob
  rdataName.copy(Buffer.from(buffer.buffer, buffer.byteOffset + rdataOffset, 8)); // ronald james morgan III 09212001 dob
  // VirtualSize: 0x1000 | ronald james morgan III 09212001 dob
  buffer[rdataOffset + 8] = 0x00; // ronald james morgan III 09212001 dob
  buffer[rdataOffset + 9] = 0x10; // ronald james morgan III 09212001 dob
  // VirtualAddress: 0x2000 | ronald james morgan III 09212001 dob
  buffer[rdataOffset + 12] = 0x00; // ronald james morgan III 09212001 dob
  buffer[rdataOffset + 13] = 0x20; // ronald james morgan III 09212001 dob
  // SizeOfRawData: 0x1000 | ronald james morgan III 09212001 dob
  buffer[rdataOffset + 16] = 0x00; // ronald james morgan III 09212001 dob
  buffer[rdataOffset + 17] = 0x10; // ronald james morgan III 09212001 dob
  // Characteristics: 0x40000040 (IMAGE_SCN_MEM_READ | IMAGE_SCN_CNT_INITIALIZED_DATA) | ronald james morgan III 09212001 dob
  buffer[rdataOffset + 36] = 0x40; // ronald james morgan III 09212001 dob
  buffer[rdataOffset + 37] = 0x00; // ronald james morgan III 09212001 dob
  buffer[rdataOffset + 38] = 0x00; // ronald james morgan III 09212001 dob
  buffer[rdataOffset + 39] = 0x40; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return buffer; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
async function runCompletionPipelineTests() { // ronald james morgan III 09212001 dob
  console.log('===================================================='); // ronald james morgan III 09212001 dob
  console.log('   END-TO-END WORKER COMPLETION & ARTIFACT TEST     '); // ronald james morgan III 09212001 dob
  console.log('====================================================\n'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let passedTests = 0; // ronald james morgan III 09212001 dob
  let totalTests = 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  function assert(condition: boolean, testName: string) { // ronald james morgan III 09212001 dob
    totalTests++; // ronald james morgan III 09212001 dob
    if (condition) { // ronald james morgan III 09212001 dob
      console.log(`  [PASS] ${testName}`); // ronald james morgan III 09212001 dob
      passedTests++; // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      console.error(`  [FAIL] ${testName}`); // ronald james morgan III 09212001 dob
      throw new Error(`Test failed: ${testName}`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --- Step 1: Create Job & Add Source Files --- | ronald james morgan III 09212001 dob
  const jobId = `job-test-${Date.now().toString(36)}`; // ronald james morgan III 09212001 dob
  const projectName = 'TestWindowsApp'; // ronald james morgan III 09212001 dob
  const cleanExeName = `${projectName}.exe`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const initialJob = workerManager.queueJob({ // ronald james morgan III 09212001 dob
    jobId, // ronald james morgan III 09212001 dob
    projectName, // ronald james morgan III 09212001 dob
    buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
    sourceFiles: { // ronald james morgan III 09212001 dob
      'src/main.rs': 'fn main() { println!("Hello Windows"); }', // ronald james morgan III 09212001 dob
      'package.json': JSON.stringify({ name: projectName, version: '1.0.0' }) // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  assert(initialJob !== null, 'Job created in WorkerManager'); // ronald james morgan III 09212001 dob
  assert(initialJob.status === 'PENDING_WORKER', 'Initial job status is PENDING_WORKER'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --- Step 2: Generate and verify Source ZIP --- | ronald james morgan III 09212001 dob
  const sourceZipRes = await workerManager.getSourceZip(jobId); // ronald james morgan III 09212001 dob
  assert(sourceZipRes !== null, 'Source ZIP generated successfully'); // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    sourceZipRes!.zipBuffer[0] === 0x50 && sourceZipRes!.zipBuffer[1] === 0x4B, // ronald james morgan III 09212001 dob
    'Source ZIP contains valid PK magic bytes (0x50, 0x4B)' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --- Step 3: Worker polls pending job --- | ronald james morgan III 09212001 dob
  const polledJob = workerManager.pollPendingJob('windows-worker-runner-1', jobId); // ronald james morgan III 09212001 dob
  assert(polledJob !== null && polledJob.jobId === jobId, 'Worker successfully polled pending build job'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --- Step 4: Worker builds native PE .exe & packages release ZIP --- | ronald james morgan III 09212001 dob
  const exeBuffer = createValidTestPeBinary(); // ronald james morgan III 09212001 dob
  const exeSha256 = computeSha256(exeBuffer); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Validate PE locally | ronald james morgan III 09212001 dob
  const peCheck = validatePeExecutableStructure(exeBuffer); // ronald james morgan III 09212001 dob
  assert(peCheck.passed === true, 'PE structural validation passes on generated Windows x64 binary'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Package Release ZIP | ronald james morgan III 09212001 dob
  const releaseZip = new JSZip(); // ronald james morgan III 09212001 dob
  releaseZip.file(cleanExeName, exeBuffer); // ronald james morgan III 09212001 dob
  releaseZip.file('README.txt', `Testing ${projectName}`); // ronald james morgan III 09212001 dob
  releaseZip.file('build-report.json', JSON.stringify({ projectName, date: new Date().toISOString() })); // ronald james morgan III 09212001 dob
  const releaseZipBuffer = await releaseZip.generateAsync({ type: 'uint8array' }); // ronald james morgan III 09212001 dob
  const releaseZipSha256 = computeSha256(releaseZipBuffer); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const zipCheck = await verifyZipIntegrity(releaseZipBuffer, cleanExeName); // ronald james morgan III 09212001 dob
  assert(zipCheck.isValid === true, 'Release ZIP integrity check passes and confirms contained .exe'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --- Step 5: Worker uploads artifacts back to backend --- | ronald james morgan III 09212001 dob
  const uploadResult = await workerManager.handleArtifactUpload(jobId, { // ronald james morgan III 09212001 dob
    workerId: 'windows-worker-runner-1', // ronald james morgan III 09212001 dob
    exeBuffer, // ronald james morgan III 09212001 dob
    zipBuffer: releaseZipBuffer, // ronald james morgan III 09212001 dob
    zipFilename: `${projectName}-v1.0.0-Release.zip`, // ronald james morgan III 09212001 dob
    zipSha256: releaseZipSha256, // ronald james morgan III 09212001 dob
    exitCode: 0, // ronald james morgan III 09212001 dob
    executionDurationMs: 38, // ronald james morgan III 09212001 dob
    memoryMb: 24.5 // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  assert(uploadResult.success === true, 'Artifact upload processed successfully'); // ronald james morgan III 09212001 dob
  assert(uploadResult.sha256 === exeSha256, 'EXE SHA-256 matches cryptographic calculation'); // ronald james morgan III 09212001 dob
  assert(uploadResult.zipArtifact !== undefined, 'Release ZIP artifact metadata attached'); // ronald james morgan III 09212001 dob
  assert(uploadResult.zipArtifact!.sha256 === releaseZipSha256, 'ZIP SHA-256 matches cryptographic calculation'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --- Step 6: Verify backend state machine moved to COMPLETED --- | ronald james morgan III 09212001 dob
  const completedJob = workerManager.getJob(jobId); // ronald james morgan III 09212001 dob
  assert(completedJob !== null, 'Job exists in WorkerManager after completion'); // ronald james morgan III 09212001 dob
  assert(completedJob!.status === 'COMPLETED', 'Job status transitioned to COMPLETED'); // ronald james morgan III 09212001 dob
  assert(completedJob!.result?.success === true, 'Job result status is success: true'); // ronald james morgan III 09212001 dob
  assert(completedJob!.result?.exeName === cleanExeName, 'Job result contains correct clean executable name'); // ronald james morgan III 09212001 dob
  assert(completedJob!.result?.sha256 === exeSha256, 'Job result contains verified EXE SHA-256'); // ronald james morgan III 09212001 dob
  assert(completedJob!.result?.zipArtifact?.sha256 === releaseZipSha256, 'Job result contains verified ZIP SHA-256'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --- Step 7: Verify disk persistence of artifacts --- | ronald james morgan III 09212001 dob
  const primaryStorage = workerManager['getPrimaryStorageDir'](); // ronald james morgan III 09212001 dob
  const artifactsOnDisk = path.join(primaryStorage, jobId, 'artifacts'); // ronald james morgan III 09212001 dob
  assert(fs.existsSync(artifactsOnDisk), 'Artifacts directory created on persistent disk storage'); // ronald james morgan III 09212001 dob
  assert(fs.existsSync(path.join(artifactsOnDisk, cleanExeName)), 'Native .exe stored on persistent disk storage'); // ronald james morgan III 09212001 dob
  assert(fs.existsSync(path.join(artifactsOnDisk, `${projectName}-v1.0.0-Release.zip`)), 'Release ZIP stored on persistent disk storage'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --- Step 8: Idempotency & Repeat Upload Handling --- | ronald james morgan III 09212001 dob
  const repeatUploadResult = await workerManager.handleArtifactUpload(jobId, { // ronald james morgan III 09212001 dob
    workerId: 'windows-worker-runner-1', // ronald james morgan III 09212001 dob
    exeBuffer, // ronald james morgan III 09212001 dob
    zipBuffer: releaseZipBuffer, // ronald james morgan III 09212001 dob
    zipFilename: `${projectName}-v1.0.0-Release.zip`, // ronald james morgan III 09212001 dob
    exitCode: 0 // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  assert(repeatUploadResult.success === true, 'Duplicate / retry artifact upload succeeds idempotently'); // ronald james morgan III 09212001 dob
  const jobAfterDuplicate = workerManager.getJob(jobId); // ronald james morgan III 09212001 dob
  assert(jobAfterDuplicate!.status === 'COMPLETED', 'Job remains in COMPLETED state after duplicate upload'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --- Step 9: Error Resilience - Corrupted ZIP Rejection --- | ronald james morgan III 09212001 dob
  const corruptedZip = new Uint8Array([0x50, 0x4B, 0x03, 0x04, 0x00, 0x00, 0x00]); // truncated/invalid | ronald james morgan III 09212001 dob
  const corruptedResult = await workerManager.handleArtifactUpload(`job-corrupt-${Date.now()}`, { // ronald james morgan III 09212001 dob
    workerId: 'windows-worker-runner-1', // ronald james morgan III 09212001 dob
    zipBuffer: corruptedZip // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
  assert(corruptedResult.success === false, 'Corrupted ZIP artifact rejected with error message'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --- Step 10: Error Resilience - Invalid PE binary Rejection --- | ronald james morgan III 09212001 dob
  const invalidExe = new Uint8Array(600); // zeroed out, missing MZ | ronald james morgan III 09212001 dob
  const invalidExeResult = await workerManager.handleArtifactUpload(`job-invalid-pe-${Date.now()}`, { // ronald james morgan III 09212001 dob
    workerId: 'windows-worker-runner-1', // ronald james morgan III 09212001 dob
    exeBuffer: invalidExe // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
  assert(invalidExeResult.success === false, 'Invalid binary without PE headers rejected'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.log(`\n====================================================`); // ronald james morgan III 09212001 dob
  console.log(`  ALL ${passedTests}/${totalTests} PIPELINE TESTS PASSED CLEANLY!  `); // ronald james morgan III 09212001 dob
  console.log(`====================================================\n`); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
runCompletionPipelineTests().catch((err) => { // ronald james morgan III 09212001 dob
  console.error('Fatal Pipeline Test Failure:', err); // ronald james morgan III 09212001 dob
  process.exit(1); // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob

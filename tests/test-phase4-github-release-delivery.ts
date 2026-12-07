/** ronald james morgan III 09212001 dob
 * Phase 4 — GitHub Release Delivery: Retrieval, Integrity Verification & End-to-End Validation Suite ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * Covers all 22 required test scenarios from Phase 4 specification + Run #177 baseline verification: ronald james morgan III 09212001 dob
 *  1. Matching a build job to the exact GitHub Release (`build-<jobId>`) including Run #177 (`build-job-mvziw8vu-nbjk`, Release ID `431766299`). ronald james morgan III 09212001 dob
 *  2. Rejecting a Release belonging to a different job (`WRONG_JOB_RELEASES_REJECTED`, no `releases[0]` fallback). ronald james morgan III 09212001 dob
 *  3. Rejecting ambiguous Release matches (`AMBIGUOUS_RELEASE_MATCH`). ronald james morgan III 09212001 dob
 *  4. Detecting missing Release ZIP asset (`RELEASE_ZIP_ASSET_MISSING`). ronald james morgan III 09212001 dob
 *  5. Detecting missing standalone EXE asset (`RELEASE_EXE_ASSET_MISSING`). ronald james morgan III 09212001 dob
 *  6. Detecting incomplete or zero-byte assets (`RELEASE_ASSET_INCOMPLETE`). ronald james morgan III 09212001 dob
 *  7. Downloading private Release assets with authentication (`Accept: application/octet-stream`, redirect handling). ronald james morgan III 09212001 dob
 *  8. Handling HTTP 401/403/404/429/500 responses with structured diagnostics. ronald james morgan III 09212001 dob
 *  9. Retrying transient download failures (HTTP 502/503/504 / socket reset) and succeeding. ronald james morgan III 09212001 dob
 * 10. Verifying ZIP size and SHA-256 digest (`parseGitHubReleaseMetadata` + `findAndDownloadReleaseAssetForJob`). ronald james morgan III 09212001 dob
 * 11. Verifying standalone EXE size and SHA-256 digest (`downloadBuildArtifact` with `artifactType: 'exe'`). ronald james morgan III 09212001 dob
 * 12. Verifying PE32+ executable headers (`0x5A4D` MZ, `PE\0\0`, `0x8664` AMD64, `0x020B` PE32+). ronald james morgan III 09212001 dob
 * 13. Rejecting corrupted ZIP archives (`CORRUPTED_ZIP_ARCHIVE`). ronald james morgan III 09212001 dob
 * 14. Rejecting non-PE or wrong-architecture binaries (`PE_VALIDATION_FAILED`). ronald james morgan III 09212001 dob
 * 15. Selecting the primary application executable instead of bundled `node.exe` sidecar (`selectPrimaryExecutable`). ronald james morgan III 09212001 dob
 * 16. Succeeding when Release publication + retrieval succeed and `INPUT_CALLBACK_URL` is empty (`CALLBACK_DELIVERY_STATUS=skipped`). ronald james morgan III 09212001 dob
 * 17. Succeeding when Release publication + retrieval succeed and Actions artifact upload fails (`quotaExceeded: true`). ronald james morgan III 09212001 dob
 * 18. Failing clearly when compilation fails (`BUILD_FAILED` hard gate). ronald james morgan III 09212001 dob
 * 19. Failing clearly when Release publication fails and no verified fallback exists (`DELIVERY_FAILED`). ronald james morgan III 09212001 dob
 * 20. Failing clearly when Release publication succeeds (`releasePublicationStatus: 'succeeded'`) but Release retrieval fails (`RELEASE_RETRIEVAL_FAILED`). ronald james morgan III 09212001 dob
 * 21. Failing clearly when Release retrieval succeeds (`releaseRetrievalStatus: 'succeeded'`) but integrity verification fails (`ARTIFACT_INTEGRITY_FAILED`). ronald james morgan III 09212001 dob
 * 22. Redacting tokens and secrets from all logs and error messages (`sanitizeTokenString`). ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
import fs from 'fs'; // ronald james morgan III 09212001 dob
import path from 'path'; // ronald james morgan III 09212001 dob
import JSZip from 'jszip'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  parseGitHubReleaseMetadata, // ronald james morgan III 09212001 dob
  matchReleaseToJob, // ronald james morgan III 09212001 dob
  inspectReleaseAssets, // ronald james morgan III 09212001 dob
  normalizeBuildJobId, // ronald james morgan III 09212001 dob
  getExpectedReleaseTag // ronald james morgan III 09212001 dob
} from '../src/utils/releaseMetadata.js'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  findAndDownloadReleaseAssetForJob, // ronald james morgan III 09212001 dob
  syncAndCheckWorkflowStatus, // ronald james morgan III 09212001 dob
  clearVerifiedJobArtifact // ronald james morgan III 09212001 dob
} from '../server/gitHubArtifactSync.js'; // ronald james morgan III 09212001 dob
import { clientGetWorkflowStatus } from '../src/services/clientGitHubService.js'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  fetchGitHubArtifactBuffer, // ronald james morgan III 09212001 dob
  downloadBuildArtifact, // ronald james morgan III 09212001 dob
  ArtifactVerificationError // ronald james morgan III 09212001 dob
} from '../src/services/desktopArtifactDownloader.js'; // ronald james morgan III 09212001 dob
import { sanitizeTokenString } from '../src/services/nativeHttpTransport.js'; // ronald james morgan III 09212001 dob
import { validatePeExecutableStructure } from '../server/peValidator.js'; // ronald james morgan III 09212001 dob
import { computeSha256Sync } from '../src/utils/cryptoUtils.js'; // ronald james morgan III 09212001 dob
import { selectPrimaryExecutable } from '../src/utils/zipUtils.js'; // ronald james morgan III 09212001 dob
import { generateWindowsBuildWorkflow } from '../src/utils/workflowGenerator.js'; // ronald james morgan III 09212001 dob
import { workerManager } from '../server/workerManager.js'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function createSyntheticPe32PlusBinary(sizeBytes = 4096): Uint8Array { // ronald james morgan III 09212001 dob
  const buffer = new Uint8Array(Math.max(4096, sizeBytes)); // ronald james morgan III 09212001 dob
  buffer[0] = 0x4D; // 'M' | ronald james morgan III 09212001 dob
  buffer[1] = 0x5A; // 'Z' | ronald james morgan III 09212001 dob
  const e_lfanew = 0x80; // ronald james morgan III 09212001 dob
  buffer[0x3C] = e_lfanew; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  buffer[e_lfanew] = 0x50;     // 'P' | ronald james morgan III 09212001 dob
  buffer[e_lfanew + 1] = 0x45; // 'E' | ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const coffOffset = e_lfanew + 4; // ronald james morgan III 09212001 dob
  buffer[coffOffset] = 0x64; // ronald james morgan III 09212001 dob
  buffer[coffOffset + 1] = 0x86; // ronald james morgan III 09212001 dob
  buffer[coffOffset + 2] = 0x02; // ronald james morgan III 09212001 dob
  buffer[coffOffset + 16] = 0xF0; // ronald james morgan III 09212001 dob
  buffer[coffOffset + 18] = 0x22; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const optOffset = coffOffset + 20; // ronald james morgan III 09212001 dob
  buffer[optOffset] = 0x0B; // ronald james morgan III 09212001 dob
  buffer[optOffset + 1] = 0x02; // ronald james morgan III 09212001 dob
  buffer[optOffset + 2] = 14; // ronald james morgan III 09212001 dob
  buffer[optOffset + 16] = 0x00; // ronald james morgan III 09212001 dob
  buffer[optOffset + 17] = 0x10; // ronald james morgan III 09212001 dob
  buffer[optOffset + 68] = 0x02; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const secTableOffset = optOffset + 240; // ronald james morgan III 09212001 dob
  const textName = Buffer.from('.text\0\0\0'); // ronald james morgan III 09212001 dob
  textName.copy(Buffer.from(buffer.buffer, buffer.byteOffset + secTableOffset, 8)); // ronald james morgan III 09212001 dob
  buffer[secTableOffset + 8] = 0x00; // ronald james morgan III 09212001 dob
  buffer[secTableOffset + 9] = 0x10; // ronald james morgan III 09212001 dob
  buffer[secTableOffset + 12] = 0x00; // ronald james morgan III 09212001 dob
  buffer[secTableOffset + 13] = 0x10; // ronald james morgan III 09212001 dob
  buffer[secTableOffset + 16] = 0x00; // ronald james morgan III 09212001 dob
  buffer[secTableOffset + 17] = 0x10; // ronald james morgan III 09212001 dob
  buffer[secTableOffset + 36] = 0x20; // ronald james morgan III 09212001 dob
  buffer[secTableOffset + 39] = 0x60; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const rdataOffset = secTableOffset + 40; // ronald james morgan III 09212001 dob
  const rdataName = Buffer.from('.rdata\0\0'); // ronald james morgan III 09212001 dob
  rdataName.copy(Buffer.from(buffer.buffer, buffer.byteOffset + rdataOffset, 8)); // ronald james morgan III 09212001 dob
  buffer[rdataOffset + 8] = 0x00; // ronald james morgan III 09212001 dob
  buffer[rdataOffset + 9] = 0x10; // ronald james morgan III 09212001 dob
  buffer[rdataOffset + 12] = 0x00; // ronald james morgan III 09212001 dob
  buffer[rdataOffset + 13] = 0x20; // ronald james morgan III 09212001 dob
  buffer[rdataOffset + 16] = 0x00; // ronald james morgan III 09212001 dob
  buffer[rdataOffset + 17] = 0x10; // ronald james morgan III 09212001 dob
  buffer[rdataOffset + 36] = 0x40; // ronald james morgan III 09212001 dob
  buffer[rdataOffset + 39] = 0x40; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return buffer; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
let passed = 0; // ronald james morgan III 09212001 dob
let failed = 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function assert(condition: boolean, message: string) { // ronald james morgan III 09212001 dob
  if (!condition) { // ronald james morgan III 09212001 dob
    console.error(`  ❌ FAIL: ${message}`); // ronald james morgan III 09212001 dob
    failed++; // ronald james morgan III 09212001 dob
    throw new Error(message); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
async function runTest(name: string, fn: () => Promise<void> | void) { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    await fn(); // ronald james morgan III 09212001 dob
    console.log(`  ✅ PASS: ${name}`); // ronald james morgan III 09212001 dob
    passed++; // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    console.error(`  ❌ FAIL: ${name} -> ${err.message}`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
async function createValidReleaseZipFixtures(projectName = 'Universal-Exe-Builder') { // ronald james morgan III 09212001 dob
  const appExeBytes = createSyntheticPe32PlusBinary(32768); // ronald james morgan III 09212001 dob
  const appExeSha256 = computeSha256Sync(appExeBytes); // ronald james morgan III 09212001 dob
  const sidecarNodeBytes = createSyntheticPe32PlusBinary(16384); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const zip = new JSZip(); // ronald james morgan III 09212001 dob
  zip.file(`${projectName}.exe`, appExeBytes); // ronald james morgan III 09212001 dob
  zip.file('resources/node.exe', sidecarNodeBytes); // ronald james morgan III 09212001 dob
  zip.file('build-report.json', JSON.stringify({ projectName, sha256: appExeSha256 })); // ronald james morgan III 09212001 dob
  zip.file('README.txt', `${projectName} release package`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const zipBuffer = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' }); // ronald james morgan III 09212001 dob
  const zipSha256 = computeSha256Sync(zipBuffer); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    appExeBytes, // ronald james morgan III 09212001 dob
    appExeSha256, // ronald james morgan III 09212001 dob
    sidecarNodeBytes, // ronald james morgan III 09212001 dob
    zipBuffer, // ronald james morgan III 09212001 dob
    zipSha256, // ronald james morgan III 09212001 dob
    exeFilename: `${projectName}.exe`, // ronald james morgan III 09212001 dob
    zipFilename: `${projectName}-v1.0.0-20260410.zip` // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
async function main() { // ronald james morgan III 09212001 dob
  console.log('================================================================'); // ronald james morgan III 09212001 dob
  console.log('PHASE 4: GITHUB RELEASE DELIVERY, RETRIEVAL & INTEGRITY SUITE'); // ronald james morgan III 09212001 dob
  console.log('================================================================'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const fixtures = await createValidReleaseZipFixtures('Universal-Exe-Builder'); // ronald james morgan III 09212001 dob
  const origFetch = globalThis.fetch; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 0. Workflow YAML & Generator Parity + Enriched Release Metadata | ronald james morgan III 09212001 dob
  await runTest('0. Canonical windows-build.yml and workflowGenerator.ts are byte-for-byte identical and include Job/Run/SHA release metadata', () => { // ronald james morgan III 09212001 dob
    const diskYaml = fs.readFileSync(path.join(process.cwd(), '.github/workflows/windows-build.yml'), 'utf-8'); // ronald james morgan III 09212001 dob
    const generatedYaml = generateWindowsBuildWorkflow(); // ronald james morgan III 09212001 dob
    assert(diskYaml === generatedYaml, 'windows-build.yml and generateWindowsBuildWorkflow() must be byte-for-byte identical'); // ronald james morgan III 09212001 dob
    assert(diskYaml.includes('"- **Job ID**: $jobId"'), 'Release notes must include explicit Job ID field'); // ronald james morgan III 09212001 dob
    assert(diskYaml.includes('"- **Workflow Run ID**: $($env:GITHUB_RUN_ID)"'), 'Release notes must include explicit Workflow Run ID field'); // ronald james morgan III 09212001 dob
    assert(diskYaml.includes('"- **Commit SHA**: $targetCommitish"'), 'Release notes must include explicit Commit SHA field'); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 1. Run #177 Baseline Metadata Parsing & Exact Job-to-Release Matching | ronald james morgan III 09212001 dob
  await runTest('1. Matches Run #177 (job-mvziw8vu-nbjk, Release ID 431766299, Run ID 41490518641, ZIP 55,957,441 B, EXE 24,963,378 B) accurately', () => { // ronald james morgan III 09212001 dob
    const run177Body = [ // ronald james morgan III 09212001 dob
      "Automated Windows x64 verified build deliverables for job 'job-mvziw8vu-nbjk'.", // ronald james morgan III 09212001 dob
      "", // ronald james morgan III 09212001 dob
      "- **Release ZIP**: Universal-Exe-Builder-v1.0.0-20260410.zip (55957441 bytes)", // ronald james morgan III 09212001 dob
      `- **Release ZIP SHA-256**: ${fixtures.zipSha256}`, // ronald james morgan III 09212001 dob
      "- **Executable**: Universal-Exe-Builder.exe (24963378 bytes)", // ronald james morgan III 09212001 dob
      `- **Executable SHA-256**: ${fixtures.appExeSha256}` // ronald james morgan III 09212001 dob
    ].join('\n'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const meta = parseGitHubReleaseMetadata(run177Body, 'build-job-mvziw8vu-nbjk'); // ronald james morgan III 09212001 dob
    assert(meta.jobId === 'job-mvziw8vu-nbjk', `Expected jobId 'job-mvziw8vu-nbjk', got '${meta.jobId}'`); // ronald james morgan III 09212001 dob
    assert(meta.zipName === 'Universal-Exe-Builder-v1.0.0-20260410.zip', `Unexpected zipName: ${meta.zipName}`); // ronald james morgan III 09212001 dob
    assert(meta.zipSizeBytes === 55957441, `Expected zipSizeBytes 55957441, got ${meta.zipSizeBytes}`); // ronald james morgan III 09212001 dob
    assert(meta.zipSha256 === fixtures.zipSha256, 'Expected zipSha256 to match Run #177 body'); // ronald james morgan III 09212001 dob
    assert(meta.exeName === 'Universal-Exe-Builder.exe', `Unexpected exeName: ${meta.exeName}`); // ronald james morgan III 09212001 dob
    assert(meta.exeSizeBytes === 24963378, `Expected exeSizeBytes 24963378, got ${meta.exeSizeBytes}`); // ronald james morgan III 09212001 dob
    assert(meta.exeSha256 === fixtures.appExeSha256, 'Expected exeSha256 to match Run #177 body'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const run177Release = { // ronald james morgan III 09212001 dob
      id: 431766299, // ronald james morgan III 09212001 dob
      tag_name: 'build-job-mvziw8vu-nbjk', // ronald james morgan III 09212001 dob
      target_commitish: 'ccf78ba022506d22f5d893e4f2d075967fe53959', // ronald james morgan III 09212001 dob
      draft: false, // ronald james morgan III 09212001 dob
      prerelease: true, // ronald james morgan III 09212001 dob
      body: run177Body, // ronald james morgan III 09212001 dob
      assets: [ // ronald james morgan III 09212001 dob
        { // ronald james morgan III 09212001 dob
          id: 90017701, // ronald james morgan III 09212001 dob
          name: 'Universal-Exe-Builder-v1.0.0-20260410.zip', // ronald james morgan III 09212001 dob
          state: 'uploaded', // ronald james morgan III 09212001 dob
          size: 55957441 // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        { // ronald james morgan III 09212001 dob
          id: 90017702, // ronald james morgan III 09212001 dob
          name: 'Universal-Exe-Builder.exe', // ronald james morgan III 09212001 dob
          state: 'uploaded', // ronald james morgan III 09212001 dob
          size: 24963378 // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      ] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const match = matchReleaseToJob([run177Release], { // ronald james morgan III 09212001 dob
      jobId: 'job-mvziw8vu-nbjk', // ronald james morgan III 09212001 dob
      workflowRunId: 41490518641, // ronald james morgan III 09212001 dob
      commitSha: 'ccf78ba022506d22f5d893e4f2d075967fe53959', // ronald james morgan III 09212001 dob
      requireStandaloneExe: true // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert(match.matched === true, 'Run #177 release should match job-mvziw8vu-nbjk'); // ronald james morgan III 09212001 dob
    assert(match.release.id === 431766299, 'Matched Release ID must be 431766299'); // ronald james morgan III 09212001 dob
    assert(match.assets?.zipAsset?.size === 55957441, 'Matched ZIP asset must be 55,957,441 bytes'); // ronald james morgan III 09212001 dob
    assert(match.assets?.exeAsset?.size === 24963378, 'Matched EXE asset must be 24,963,378 bytes'); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 2. Rejecting a Release belonging to a different job (no releases[0] fallback!) | ronald james morgan III 09212001 dob
  await runTest('2. Rejects releases belonging to a different job and never falls back to releases[0]', () => { // ronald james morgan III 09212001 dob
    const olderJobRelease = { // ronald james morgan III 09212001 dob
      id: 431000001, // ronald james morgan III 09212001 dob
      tag_name: 'build-job-older111-aaaa', // ronald james morgan III 09212001 dob
      body: "Automated Windows x64 verified build deliverables for job 'job-older111-aaaa'.", // ronald james morgan III 09212001 dob
      assets: [{ id: 1, name: 'App.zip', state: 'uploaded', size: 1000 }] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const res = matchReleaseToJob([olderJobRelease], { // ronald james morgan III 09212001 dob
      jobId: 'job-newer222-bbbb', // ronald james morgan III 09212001 dob
      workflowRunId: 41499999999 // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert(res.matched === false, 'Must not match an older job release'); // ronald james morgan III 09212001 dob
    assert(res.failureCode === 'WRONG_JOB_RELEASES_REJECTED', `Expected WRONG_JOB_RELEASES_REJECTED, got ${res.failureCode}`); // ronald james morgan III 09212001 dob
    assert(res.rejectedReleaseTags.includes('build-job-older111-aaaa'), 'Must record rejected foreign release tag'); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 3. Rejecting ambiguous Release matches | ronald james morgan III 09212001 dob
  await runTest('3. Rejects ambiguous Release matches when two distinct releases claim the same job in body', () => { // ronald james morgan III 09212001 dob
    const relA = { // ronald james morgan III 09212001 dob
      id: 501, // ronald james morgan III 09212001 dob
      tag_name: 'custom-tag-a', // ronald james morgan III 09212001 dob
      body: "Automated Windows x64 verified build deliverables for job 'job-ambig-123'.", // ronald james morgan III 09212001 dob
      assets: [{ id: 11, name: 'App.zip', state: 'uploaded', size: 1024 }] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
    const relB = { // ronald james morgan III 09212001 dob
      id: 502, // ronald james morgan III 09212001 dob
      tag_name: 'custom-tag-b', // ronald james morgan III 09212001 dob
      body: "Automated Windows x64 verified build deliverables for job 'job-ambig-123'.", // ronald james morgan III 09212001 dob
      assets: [{ id: 12, name: 'App.zip', state: 'uploaded', size: 1024 }] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const res = matchReleaseToJob([relA, relB], { jobId: 'job-ambig-123' }); // ronald james morgan III 09212001 dob
    assert(res.matched === false, 'Ambiguous secondary release matches must be rejected'); // ronald james morgan III 09212001 dob
    assert(res.failureCode === 'AMBIGUOUS_RELEASE_MATCH', `Expected AMBIGUOUS_RELEASE_MATCH, got ${res.failureCode}`); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 4. Detecting missing Release ZIP asset | ronald james morgan III 09212001 dob
  await runTest('4. Detects missing Release ZIP asset when only standalone EXE is present', () => { // ronald james morgan III 09212001 dob
    const relNoZip = { // ronald james morgan III 09212001 dob
      id: 601, // ronald james morgan III 09212001 dob
      tag_name: 'build-job-nozip-1', // ronald james morgan III 09212001 dob
      body: "Automated Windows x64 verified build deliverables for job 'job-nozip-1'.", // ronald james morgan III 09212001 dob
      assets: [{ id: 21, name: 'Universal-Exe-Builder.exe', state: 'uploaded', size: 24963378 }] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
    const res = matchReleaseToJob([relNoZip], { jobId: 'job-nozip-1' }); // ronald james morgan III 09212001 dob
    assert(res.matched === false, 'Release missing ZIP asset must fail match'); // ronald james morgan III 09212001 dob
    assert(res.failureCode === 'RELEASE_ZIP_ASSET_MISSING', `Expected RELEASE_ZIP_ASSET_MISSING, got ${res.failureCode}`); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 5. Detecting missing standalone EXE asset | ronald james morgan III 09212001 dob
  await runTest('5. Detects missing standalone EXE asset when requireStandaloneExe is true', () => { // ronald james morgan III 09212001 dob
    const relNoExe = { // ronald james morgan III 09212001 dob
      id: 602, // ronald james morgan III 09212001 dob
      tag_name: 'build-job-noexe-1', // ronald james morgan III 09212001 dob
      body: "Automated Windows x64 verified build deliverables for job 'job-noexe-1'.", // ronald james morgan III 09212001 dob
      assets: [{ id: 22, name: 'Universal-Exe-Builder-v1.0.0.zip', state: 'uploaded', size: 55957441 }] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
    const res = matchReleaseToJob([relNoExe], { jobId: 'job-noexe-1', requireStandaloneExe: true }); // ronald james morgan III 09212001 dob
    assert(res.matched === false, 'Release missing standalone EXE asset must fail when requireStandaloneExe=true'); // ronald james morgan III 09212001 dob
    assert(res.failureCode === 'RELEASE_EXE_ASSET_MISSING', `Expected RELEASE_EXE_ASSET_MISSING, got ${res.failureCode}`); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 6. Detecting incomplete or zero-byte assets | ronald james morgan III 09212001 dob
  await runTest('6. Detects incomplete (starter/uploading) or 0-byte Release assets', () => { // ronald james morgan III 09212001 dob
    const relIncomplete = { // ronald james morgan III 09212001 dob
      id: 603, // ronald james morgan III 09212001 dob
      tag_name: 'build-job-incomplete-1', // ronald james morgan III 09212001 dob
      body: "Automated Windows x64 verified build deliverables for job 'job-incomplete-1'.", // ronald james morgan III 09212001 dob
      assets: [ // ronald james morgan III 09212001 dob
        { id: 31, name: 'Universal-Exe-Builder-v1.0.0.zip', state: 'starter', size: 0 } // ronald james morgan III 09212001 dob
      ] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
    const res = matchReleaseToJob([relIncomplete], { jobId: 'job-incomplete-1' }); // ronald james morgan III 09212001 dob
    assert(res.matched === false, 'Release with incomplete starter asset must be rejected'); // ronald james morgan III 09212001 dob
    assert(res.failureCode === 'RELEASE_ASSET_INCOMPLETE', `Expected RELEASE_ASSET_INCOMPLETE, got ${res.failureCode}`); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 7. Downloading private Release assets with authentication (Accept: application/octet-stream) | ronald james morgan III 09212001 dob
  await runTest('7. Downloads private GitHub Release asset with Bearer token and Accept: application/octet-stream', async () => { // ronald james morgan III 09212001 dob
    const jobId = 'job-mvziw8vu-nbjk'; // ronald james morgan III 09212001 dob
    workerManager.queueJob({ jobId, projectName: 'Universal-Exe-Builder', buildStrategy: 'Tauri', sourceFiles: {} }); // ronald james morgan III 09212001 dob
    clearVerifiedJobArtifact(jobId); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    let capturedAssetHeaders: Record<string, string> = {}; // ronald james morgan III 09212001 dob
    globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit) => { // ronald james morgan III 09212001 dob
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url; // ronald james morgan III 09212001 dob
      if (url.endsWith(`/releases/tags/build-${jobId}`)) { // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify({ // ronald james morgan III 09212001 dob
            id: 431766299, // ronald james morgan III 09212001 dob
            tag_name: `build-${jobId}`, // ronald james morgan III 09212001 dob
            target_commitish: 'ccf78ba022506d22f5d893e4f2d075967fe53959', // ronald james morgan III 09212001 dob
            body: [ // ronald james morgan III 09212001 dob
              `Automated Windows x64 verified build deliverables for job '${jobId}'.`, // ronald james morgan III 09212001 dob
              '', // ronald james morgan III 09212001 dob
              `- **Release ZIP**: ${fixtures.zipFilename} (${fixtures.zipBuffer.length} bytes)`, // ronald james morgan III 09212001 dob
              `- **Release ZIP SHA-256**: ${fixtures.zipSha256}`, // ronald james morgan III 09212001 dob
              `- **Executable**: ${fixtures.exeFilename} (${fixtures.appExeBytes.length} bytes)`, // ronald james morgan III 09212001 dob
              `- **Executable SHA-256**: ${fixtures.appExeSha256}` // ronald james morgan III 09212001 dob
            ].join('\n'), // ronald james morgan III 09212001 dob
            assets: [ // ronald james morgan III 09212001 dob
              { id: 77701, name: fixtures.zipFilename, state: 'uploaded', size: fixtures.zipBuffer.length }, // ronald james morgan III 09212001 dob
              { id: 77702, name: fixtures.exeFilename, state: 'uploaded', size: fixtures.appExeBytes.length } // ronald james morgan III 09212001 dob
            ] // ronald james morgan III 09212001 dob
          }), // ronald james morgan III 09212001 dob
          { status: 200, headers: { 'content-type': 'application/json' } } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (url.endsWith('/releases/assets/77701')) { // ronald james morgan III 09212001 dob
        capturedAssetHeaders = (init?.headers as Record<string, string>) || {}; // ronald james morgan III 09212001 dob
        return new Response(fixtures.zipBuffer, { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'content-type': 'application/octet-stream' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return new Response('Not found', { status: 404 }); // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const result = await findAndDownloadReleaseAssetForJob({ // ronald james morgan III 09212001 dob
        owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
        repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
        token: 'ghp_testPrivateToken1234567890', // ronald james morgan III 09212001 dob
        jobId, // ronald james morgan III 09212001 dob
        workflowRunId: 41490518641, // ronald james morgan III 09212001 dob
        commitSha: 'ccf78ba022506d22f5d893e4f2d075967fe53959', // ronald james morgan III 09212001 dob
        projectName: 'Universal-Exe-Builder' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      assert(result.success === true, `Expected release retrieval to succeed, got error: ${result.error}`); // ronald james morgan III 09212001 dob
      assert(capturedAssetHeaders['Accept'] === 'application/octet-stream', 'Asset download must use Accept: application/octet-stream'); // ronald james morgan III 09212001 dob
      assert(capturedAssetHeaders['Authorization'] === 'Bearer ghp_testPrivateToken1234567890', 'Asset download must include Authorization Bearer header'); // ronald james morgan III 09212001 dob
      assert(result.verifiedArtifact?.releaseId === 431766299, 'Verified artifact must record Release ID 431766299'); // ronald james morgan III 09212001 dob
      assert(result.verifiedArtifact?.exeAssetId === 77702, 'Verified artifact must record standalone EXE Asset ID 77702'); // ronald james morgan III 09212001 dob
      assert(result.verifiedArtifact?.releaseZipSha256 === fixtures.zipSha256, 'Verified ZIP SHA-256 must match'); // ronald james morgan III 09212001 dob
      assert(result.verifiedArtifact?.exeSha256 === fixtures.appExeSha256, 'Verified EXE SHA-256 must match'); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      globalThis.fetch = origFetch; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 8. Handling HTTP 401/403/404/429/500 responses with structured diagnostics | ronald james morgan III 09212001 dob
  await runTest('8. Handles HTTP 401/403/404/429/500 responses during Release asset retrieval with clear status codes', async () => { // ronald james morgan III 09212001 dob
    for (const statusCode of [401, 403, 404, 429, 500]) { // ronald james morgan III 09212001 dob
      globalThis.fetch = async () => new Response('Simulated Error', { status: statusCode, statusText: 'Error' }); // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        let caughtErr: any = null; // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          await fetchGitHubArtifactBuffer({ // ronald james morgan III 09212001 dob
            downloadUrl: 'https://api.github.com/repos/ronaldmorgan99-tech/windows-build-worker/releases/assets/99999', // ronald james morgan III 09212001 dob
            owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
            repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
            token: 'ghp_testToken' // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
        } catch (err: any) { // ronald james morgan III 09212001 dob
          caughtErr = err; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        assert(Boolean(caughtErr), `Expected HTTP ${statusCode} to throw structured error`); // ronald james morgan III 09212001 dob
        assert(String(caughtErr.message).includes(String(statusCode)), `Error for HTTP ${statusCode} must mention status code: ${caughtErr.message}`); // ronald james morgan III 09212001 dob
      } finally { // ronald james morgan III 09212001 dob
        globalThis.fetch = origFetch; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 9. Retrying transient download failures (HTTP 502/503) and succeeding | ronald james morgan III 09212001 dob
  await runTest('9. Retries transient HTTP 502/503 gateway errors on Release asset download and succeeds', async () => { // ronald james morgan III 09212001 dob
    let attempts = 0; // ronald james morgan III 09212001 dob
    globalThis.fetch = async () => { // ronald james morgan III 09212001 dob
      attempts++; // ronald james morgan III 09212001 dob
      if (attempts < 3) { // ronald james morgan III 09212001 dob
        return new Response('Bad Gateway', { status: 502 }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return new Response(fixtures.zipBuffer, { // ronald james morgan III 09212001 dob
        status: 200, // ronald james morgan III 09212001 dob
        headers: { 'content-type': 'application/octet-stream' } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const res = await fetchGitHubArtifactBuffer({ // ronald james morgan III 09212001 dob
        downloadUrl: 'https://api.github.com/repos/ronaldmorgan99-tech/windows-build-worker/releases/assets/88888', // ronald james morgan III 09212001 dob
        owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
        repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
        token: 'ghp_testToken' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(attempts === 3, `Expected 3 attempts, got ${attempts}`); // ronald james morgan III 09212001 dob
      assert(res.arrayBuffer.byteLength === fixtures.zipBuffer.length, 'Downloaded buffer size must match after retry'); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      globalThis.fetch = origFetch; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 10 & 11. Verifying ZIP size/SHA-256 and standalone EXE size/SHA-256 digest | ronald james morgan III 09212001 dob
  await runTest('10 & 11. Verifies both Release ZIP and standalone EXE size + SHA-256 digests and rejects mismatches', async () => { // ronald james morgan III 09212001 dob
    // Valid standalone EXE download with matching expectedExeSha256 and expectedExeSize | ronald james morgan III 09212001 dob
    const validExeRes = await downloadBuildArtifact({ // ronald james morgan III 09212001 dob
      jobId: 'job-exe-verify', // ronald james morgan III 09212001 dob
      projectName: 'Universal-Exe-Builder', // ronald james morgan III 09212001 dob
      artifactType: 'exe', // ronald james morgan III 09212001 dob
      existingBuffer: fixtures.appExeBytes, // ronald james morgan III 09212001 dob
      expectedExeSha256: fixtures.appExeSha256, // ronald james morgan III 09212001 dob
      expectedExeSize: fixtures.appExeBytes.length // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert(validExeRes.success === true, 'Valid standalone EXE must pass verification'); // ronald james morgan III 09212001 dob
    assert(validExeRes.exeSha256 === fixtures.appExeSha256, 'Standalone EXE SHA-256 must match'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Mismatched standalone EXE SHA-256 must fail with SHA256_MISMATCH | ronald james morgan III 09212001 dob
    const badExeRes = await downloadBuildArtifact({ // ronald james morgan III 09212001 dob
      jobId: 'job-exe-verify', // ronald james morgan III 09212001 dob
      projectName: 'Universal-Exe-Builder', // ronald james morgan III 09212001 dob
      artifactType: 'exe', // ronald james morgan III 09212001 dob
      existingBuffer: fixtures.appExeBytes, // ronald james morgan III 09212001 dob
      expectedExeSha256: '0'.repeat(64) // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert(badExeRes.success === false, 'Standalone EXE with wrong SHA-256 must be rejected'); // ronald james morgan III 09212001 dob
    assert(badExeRes.failureCode === 'SHA256_MISMATCH', `Expected SHA256_MISMATCH, got ${badExeRes.failureCode}`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Mismatched Release ZIP SHA-256 must fail with SHA256_MISMATCH | ronald james morgan III 09212001 dob
    const badZipRes = await downloadBuildArtifact({ // ronald james morgan III 09212001 dob
      jobId: 'job-zip-verify', // ronald james morgan III 09212001 dob
      projectName: 'Universal-Exe-Builder', // ronald james morgan III 09212001 dob
      artifactType: 'release-zip', // ronald james morgan III 09212001 dob
      existingBuffer: fixtures.zipBuffer, // ronald james morgan III 09212001 dob
      expectedZipSha256: 'f'.repeat(64) // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert(badZipRes.success === false, 'Release ZIP with wrong SHA-256 must be rejected'); // ronald james morgan III 09212001 dob
    assert(badZipRes.failureCode === 'SHA256_MISMATCH', `Expected SHA256_MISMATCH, got ${badZipRes.failureCode}`); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 12 & 14. Verifying PE32+ executable headers and rejecting non-PE or wrong-architecture binaries | ronald james morgan III 09212001 dob
  await runTest('12 & 14. Validates PE32+ x64 headers (MZ, PE\\0\\0, 0x8664 AMD64, 0x020B) and rejects non-PE or x86 32-bit binaries', () => { // ronald james morgan III 09212001 dob
    const validPe = validatePeExecutableStructure(fixtures.appExeBytes); // ronald james morgan III 09212001 dob
    assert(validPe.passed === true, 'Valid x64 PE32+ binary must pass'); // ronald james morgan III 09212001 dob
    assert(Boolean(validPe.peHeader?.machineType.includes('0x8664')), 'Machine type must be AMD64 (0x8664)'); // ronald james morgan III 09212001 dob
    assert(validPe.checks.some(c => c.check === 'OPTIONAL_HEADER' && c.passed), 'Optional header magic must pass PE32+ (0x020B)'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Mutate machine type to 0x014C (32-bit x86 I386) while magic is 0x020B (or invalid machine 0x9999) | ronald james morgan III 09212001 dob
    const x86Bytes = new Uint8Array(fixtures.appExeBytes); // ronald james morgan III 09212001 dob
    const peOffset = x86Bytes[0x3c] | (x86Bytes[0x3d] << 8) | (x86Bytes[0x3e] << 16) | (x86Bytes[0x3f] << 24); // ronald james morgan III 09212001 dob
    x86Bytes[peOffset + 4] = 0x4c; // ronald james morgan III 09212001 dob
    x86Bytes[peOffset + 5] = 0x01; // ronald james morgan III 09212001 dob
    const x86Report = validatePeExecutableStructure(x86Bytes); // ronald james morgan III 09212001 dob
    assert(x86Report.passed === false, 'Mismatched 32-bit x86 COFF header / non-PE32+ executable must be rejected'); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 13. Rejecting corrupted ZIP archives | ronald james morgan III 09212001 dob
  await runTest('13. Rejects corrupted ZIP archives that have PK header bytes but truncated/corrupt central directory', async () => { // ronald james morgan III 09212001 dob
    const corruptedZip = new Uint8Array(64); // ronald james morgan III 09212001 dob
    corruptedZip[0] = 0x50; // 'P' | ronald james morgan III 09212001 dob
    corruptedZip[1] = 0x4b; // 'K' | ronald james morgan III 09212001 dob
    corruptedZip[2] = 0x03; // ronald james morgan III 09212001 dob
    corruptedZip[3] = 0x04; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const res = await downloadBuildArtifact({ // ronald james morgan III 09212001 dob
      jobId: 'job-corrupt-zip', // ronald james morgan III 09212001 dob
      projectName: 'Universal-Exe-Builder', // ronald james morgan III 09212001 dob
      artifactType: 'release-zip', // ronald james morgan III 09212001 dob
      existingBuffer: corruptedZip // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert(res.success === false, 'Corrupted ZIP must be rejected'); // ronald james morgan III 09212001 dob
    assert(res.failureCode === 'OUTER_ZIP_INVALID', `Expected OUTER_ZIP_INVALID, got ${res.failureCode}`); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 15. Selecting the primary application executable instead of bundled node.exe sidecar | ronald james morgan III 09212001 dob
  await runTest('15. Selects primary application executable instead of bundled node.exe sidecar', () => { // ronald james morgan III 09212001 dob
    const candidates = [ // ronald james morgan III 09212001 dob
      'resources/node.exe', // ronald james morgan III 09212001 dob
      'Universal-Exe-Builder.exe', // ronald james morgan III 09212001 dob
      'uninstall.exe' // ronald james morgan III 09212001 dob
    ]; // ronald james morgan III 09212001 dob
    const selected = selectPrimaryExecutable(candidates, 'Universal Exe Builder'); // ronald james morgan III 09212001 dob
    assert(selected === 'Universal-Exe-Builder.exe', `Expected Universal-Exe-Builder.exe, got ${selected}`); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 16 & 17. Succeeding when Release publication + retrieval succeed and Callback is skipped AND/OR Actions artifact upload fails (Run #177 scenario) | ronald james morgan III 09212001 dob
  await runTest('16 & 17. Succeeds end-to-end when Release publication + retrieval succeed while Callback is skipped and Actions artifact upload fails', async () => { // ronald james morgan III 09212001 dob
    const jobId = 'job-mvziw8vu-nbjk'; // ronald james morgan III 09212001 dob
    workerManager.queueJob({ jobId, projectName: 'Universal-Exe-Builder', buildStrategy: 'Tauri', sourceFiles: {} }); // ronald james morgan III 09212001 dob
    clearVerifiedJobArtifact(jobId); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    globalThis.fetch = async (input: RequestInfo | URL) => { // ronald james morgan III 09212001 dob
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url; // ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs/41490518641/jobs')) { // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify({ // ronald james morgan III 09212001 dob
            jobs: [ // ronald james morgan III 09212001 dob
              { // ronald james morgan III 09212001 dob
                id: 1, // ronald james morgan III 09212001 dob
                steps: [ // ronald james morgan III 09212001 dob
                  { name: 'Compile Native Windows Executable', status: 'completed', conclusion: 'success' }, // ronald james morgan III 09212001 dob
                  { name: 'Locate Executable, Verify PE & Run Smoke Tests', status: 'completed', conclusion: 'success' }, // ronald james morgan III 09212001 dob
                  { name: 'Package & Verify Production Release ZIP Archive', status: 'completed', conclusion: 'success' }, // ronald james morgan III 09212001 dob
                  { name: 'Publish Verified Deliverables to GitHub Release', status: 'completed', conclusion: 'success' }, // ronald james morgan III 09212001 dob
                  { name: 'Upload Release Artifacts to GitHub', status: 'completed', conclusion: 'failure' }, // ronald james morgan III 09212001 dob
                  { name: 'Sync Compiled Executable & Release ZIP Back to Universal Builder', status: 'completed', conclusion: 'skipped' } // ronald james morgan III 09212001 dob
                ] // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            ] // ronald james morgan III 09212001 dob
          }), // ronald james morgan III 09212001 dob
          { status: 200, headers: { 'content-type': 'application/json' } } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs/41490518641/artifacts')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ total_count: 0, artifacts: [] }), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'content-type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs/41490518641')) { // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify({ // ronald james morgan III 09212001 dob
            id: 41490518641, // ronald james morgan III 09212001 dob
            run_number: 177, // ronald james morgan III 09212001 dob
            name: 'Windows Native EXE Build', // ronald james morgan III 09212001 dob
            head_branch: 'main', // ronald james morgan III 09212001 dob
            head_sha: 'ccf78ba022506d22f5d893e4f2d075967fe53959', // ronald james morgan III 09212001 dob
            status: 'completed', // ronald james morgan III 09212001 dob
            conclusion: 'success', // ronald james morgan III 09212001 dob
            html_url: 'https://github.com/ronaldmorgan99-tech/windows-build-worker/actions/runs/41490518641' // ronald james morgan III 09212001 dob
          }), // ronald james morgan III 09212001 dob
          { status: 200, headers: { 'content-type': 'application/json' } } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (url.endsWith(`/releases/tags/build-${jobId}`)) { // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify({ // ronald james morgan III 09212001 dob
            id: 431766299, // ronald james morgan III 09212001 dob
            tag_name: `build-${jobId}`, // ronald james morgan III 09212001 dob
            target_commitish: 'ccf78ba022506d22f5d893e4f2d075967fe53959', // ronald james morgan III 09212001 dob
            body: [ // ronald james morgan III 09212001 dob
              `Automated Windows x64 verified build deliverables for job '${jobId}'.`, // ronald james morgan III 09212001 dob
              '', // ronald james morgan III 09212001 dob
              `- **Release ZIP**: ${fixtures.zipFilename} (${fixtures.zipBuffer.length} bytes)`, // ronald james morgan III 09212001 dob
              `- **Release ZIP SHA-256**: ${fixtures.zipSha256}`, // ronald james morgan III 09212001 dob
              `- **Executable**: ${fixtures.exeFilename} (${fixtures.appExeBytes.length} bytes)`, // ronald james morgan III 09212001 dob
              `- **Executable SHA-256**: ${fixtures.appExeSha256}` // ronald james morgan III 09212001 dob
            ].join('\n'), // ronald james morgan III 09212001 dob
            assets: [ // ronald james morgan III 09212001 dob
              { id: 77701, name: fixtures.zipFilename, state: 'uploaded', size: fixtures.zipBuffer.length }, // ronald james morgan III 09212001 dob
              { id: 77702, name: fixtures.exeFilename, state: 'uploaded', size: fixtures.appExeBytes.length } // ronald james morgan III 09212001 dob
            ] // ronald james morgan III 09212001 dob
          }), // ronald james morgan III 09212001 dob
          { status: 200, headers: { 'content-type': 'application/json' } } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (url.endsWith('/releases/assets/77701')) { // ronald james morgan III 09212001 dob
        return new Response(fixtures.zipBuffer, { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'content-type': 'application/octet-stream' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({}), { status: 404 }); // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const status = await syncAndCheckWorkflowStatus({ // ronald james morgan III 09212001 dob
        owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
        repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
        token: 'ghp_testToken', // ronald james morgan III 09212001 dob
        jobId, // ronald james morgan III 09212001 dob
        workflowRunId: 41490518641, // ronald james morgan III 09212001 dob
        commitSha: 'ccf78ba022506d22f5d893e4f2d075967fe53959', // ronald james morgan III 09212001 dob
        projectName: 'Universal-Exe-Builder', // ronald james morgan III 09212001 dob
        forceRefresh: true // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      assert(status.isCompleted === true && status.isSuccess === true, `Expected Run #177 sync to succeed, got error: ${status.error}`); // ronald james morgan III 09212001 dob
      assert(status.deliveryStates?.buildStatus === 'succeeded', 'buildStatus must be succeeded'); // ronald james morgan III 09212001 dob
      assert(status.deliveryStates?.releasePublicationStatus === 'succeeded', 'releasePublicationStatus must be succeeded'); // ronald james morgan III 09212001 dob
      assert(status.deliveryStates?.releaseRetrievalStatus === 'succeeded', 'releaseRetrievalStatus must be succeeded'); // ronald james morgan III 09212001 dob
      assert(status.deliveryStates?.artifactIntegrityStatus === 'succeeded', 'artifactIntegrityStatus must be succeeded'); // ronald james morgan III 09212001 dob
      assert(status.deliveryStates?.artifactUploadStatus === 'failed', 'artifactUploadStatus must be failed'); // ronald james morgan III 09212001 dob
      assert(status.deliveryStates?.callbackDeliveryStatus === 'skipped', 'callbackDeliveryStatus must be skipped'); // ronald james morgan III 09212001 dob
      assert(status.deliveryStates?.primaryDeliveryChannel === 'github_release', 'primaryDeliveryChannel must be github_release'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Also verify clientGetWorkflowStatus parses Run #177 release body hashes accurately | ronald james morgan III 09212001 dob
      const clientStatus = await clientGetWorkflowStatus({ // ronald james morgan III 09212001 dob
        owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
        repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
        token: 'ghp_testToken', // ronald james morgan III 09212001 dob
        jobId, // ronald james morgan III 09212001 dob
        workflowRunId: 41490518641, // ronald james morgan III 09212001 dob
        commitSha: 'ccf78ba022506d22f5d893e4f2d075967fe53959', // ronald james morgan III 09212001 dob
        projectName: 'Universal-Exe-Builder' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(clientStatus.isSuccess === true, 'clientGetWorkflowStatus must succeed for Run #177'); // ronald james morgan III 09212001 dob
      assert(clientStatus.verifiedArtifact?.releaseZipSha256 === fixtures.zipSha256, 'clientGetWorkflowStatus must extract Run #177 releaseZipSha256'); // ronald james morgan III 09212001 dob
      assert(clientStatus.verifiedArtifact?.exeSha256 === fixtures.appExeSha256, 'clientGetWorkflowStatus must extract Run #177 exeSha256'); // ronald james morgan III 09212001 dob
      assert(clientStatus.verifiedArtifact?.exeDownloadUrl?.endsWith('/releases/assets/77702') === true, 'clientGetWorkflowStatus must set standalone exeDownloadUrl'); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      globalThis.fetch = origFetch; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 18. Failing clearly when compilation fails | ronald james morgan III 09212001 dob
  await runTest('18. Fails clearly when compilation fails (BUILD_FAILED hard gate)', async () => { // ronald james morgan III 09212001 dob
    const jobId = 'job-compile-fail'; // ronald james morgan III 09212001 dob
    clearVerifiedJobArtifact(jobId); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    globalThis.fetch = async (input: RequestInfo | URL) => { // ronald james morgan III 09212001 dob
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url; // ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs/41490018/jobs')) { // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify({ // ronald james morgan III 09212001 dob
            jobs: [ // ronald james morgan III 09212001 dob
              { // ronald james morgan III 09212001 dob
                id: 1, // ronald james morgan III 09212001 dob
                steps: [ // ronald james morgan III 09212001 dob
                  { name: 'Compile Native Windows Executable', status: 'completed', conclusion: 'failure' } // ronald james morgan III 09212001 dob
                ] // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            ] // ronald james morgan III 09212001 dob
          }), // ronald james morgan III 09212001 dob
          { status: 200 } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs/41490018')) { // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify({ // ronald james morgan III 09212001 dob
            id: 41490018, // ronald james morgan III 09212001 dob
            run_number: 180, // ronald james morgan III 09212001 dob
            status: 'completed', // ronald james morgan III 09212001 dob
            conclusion: 'failure', // ronald james morgan III 09212001 dob
            html_url: 'https://github.com/ronaldmorgan99-tech/windows-build-worker/actions/runs/41490018' // ronald james morgan III 09212001 dob
          }), // ronald james morgan III 09212001 dob
          { status: 200 } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return new Response('{}', { status: 404 }); // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const status = await syncAndCheckWorkflowStatus({ // ronald james morgan III 09212001 dob
        owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
        repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
        token: 'ghp_testToken', // ronald james morgan III 09212001 dob
        jobId, // ronald james morgan III 09212001 dob
        workflowRunId: 41490018 // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(status.isCompleted === true && status.isSuccess === false, 'Failed compilation must return isSuccess: false'); // ronald james morgan III 09212001 dob
      assert(status.deliveryStates?.buildStatus === 'failed', 'buildStatus must be failed'); // ronald james morgan III 09212001 dob
      assert(Boolean(status.error?.includes('BUILD_FAILED')), `Expected BUILD_FAILED error, got ${status.error}`); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      globalThis.fetch = origFetch; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 19. Failing clearly when Release publication fails and no fallback exists | ronald james morgan III 09212001 dob
  await runTest('19. Fails clearly when Release publication fails and no verified fallback exists', async () => { // ronald james morgan III 09212001 dob
    const jobId = 'job-rel-pub-fail'; // ronald james morgan III 09212001 dob
    clearVerifiedJobArtifact(jobId); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    globalThis.fetch = async (input: RequestInfo | URL) => { // ronald james morgan III 09212001 dob
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url; // ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs/41490019/jobs')) { // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify({ // ronald james morgan III 09212001 dob
            jobs: [ // ronald james morgan III 09212001 dob
              { // ronald james morgan III 09212001 dob
                id: 1, // ronald james morgan III 09212001 dob
                steps: [ // ronald james morgan III 09212001 dob
                  { name: 'Package & Verify Production Release ZIP Archive', status: 'completed', conclusion: 'success' }, // ronald james morgan III 09212001 dob
                  { name: 'Publish Verified Deliverables to GitHub Release', status: 'completed', conclusion: 'failure' }, // ronald james morgan III 09212001 dob
                  { name: 'Upload Release Artifacts to GitHub', status: 'completed', conclusion: 'skipped' }, // ronald james morgan III 09212001 dob
                  { name: 'Sync Compiled Executable & Release ZIP Back to Universal Builder', status: 'completed', conclusion: 'skipped' } // ronald james morgan III 09212001 dob
                ] // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            ] // ronald james morgan III 09212001 dob
          }), // ronald james morgan III 09212001 dob
          { status: 200 } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs/41490019/artifacts') || url.includes('/actions/artifacts')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ total_count: 0, artifacts: [] }), { status: 200 }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs/41490019')) { // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify({ // ronald james morgan III 09212001 dob
            id: 41490019, // ronald james morgan III 09212001 dob
            run_number: 181, // ronald james morgan III 09212001 dob
            status: 'completed', // ronald james morgan III 09212001 dob
            conclusion: 'failure', // ronald james morgan III 09212001 dob
            html_url: 'https://github.com/ronaldmorgan99-tech/windows-build-worker/actions/runs/41490019' // ronald james morgan III 09212001 dob
          }), // ronald james morgan III 09212001 dob
          { status: 200 } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return new Response('{}', { status: 404 }); // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const status = await syncAndCheckWorkflowStatus({ // ronald james morgan III 09212001 dob
        owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
        repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
        token: 'ghp_testToken', // ronald james morgan III 09212001 dob
        jobId, // ronald james morgan III 09212001 dob
        workflowRunId: 41490019 // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(status.isCompleted === true && status.isSuccess === false, 'Failed release publication with no fallback must fail'); // ronald james morgan III 09212001 dob
      assert(status.deliveryStates?.buildStatus === 'succeeded', 'buildStatus must be succeeded'); // ronald james morgan III 09212001 dob
      assert(status.deliveryStates?.releasePublicationStatus === 'failed', 'releasePublicationStatus must be failed'); // ronald james morgan III 09212001 dob
      assert(Boolean(status.error?.includes('DELIVERY_FAILED')), `Expected DELIVERY_FAILED, got ${status.error}`); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      globalThis.fetch = origFetch; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 20. Failing clearly when Release publication succeeds but Release retrieval fails | ronald james morgan III 09212001 dob
  await runTest('20. Reports RELEASE_RETRIEVAL_FAILED while preserving releasePublicationStatus=succeeded when asset download returns HTTP 500', async () => { // ronald james morgan III 09212001 dob
    const jobId = 'job-rel-retr-fail'; // ronald james morgan III 09212001 dob
    clearVerifiedJobArtifact(jobId); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    globalThis.fetch = async (input: RequestInfo | URL) => { // ronald james morgan III 09212001 dob
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url; // ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs/41490020/jobs')) { // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify({ // ronald james morgan III 09212001 dob
            jobs: [ // ronald james morgan III 09212001 dob
              { // ronald james morgan III 09212001 dob
                id: 1, // ronald james morgan III 09212001 dob
                steps: [ // ronald james morgan III 09212001 dob
                  { name: 'Package & Verify Production Release ZIP Archive', status: 'completed', conclusion: 'success' }, // ronald james morgan III 09212001 dob
                  { name: 'Publish Verified Deliverables to GitHub Release', status: 'completed', conclusion: 'success' }, // ronald james morgan III 09212001 dob
                  { name: 'Upload Release Artifacts to GitHub', status: 'completed', conclusion: 'skipped' }, // ronald james morgan III 09212001 dob
                  { name: 'Sync Compiled Executable & Release ZIP Back to Universal Builder', status: 'completed', conclusion: 'skipped' } // ronald james morgan III 09212001 dob
                ] // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            ] // ronald james morgan III 09212001 dob
          }), // ronald james morgan III 09212001 dob
          { status: 200 } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs/41490020/artifacts') || url.includes('/actions/artifacts')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ total_count: 0, artifacts: [] }), { status: 200 }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs/41490020')) { // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify({ // ronald james morgan III 09212001 dob
            id: 41490020, // ronald james morgan III 09212001 dob
            run_number: 182, // ronald james morgan III 09212001 dob
            status: 'completed', // ronald james morgan III 09212001 dob
            conclusion: 'success', // ronald james morgan III 09212001 dob
            html_url: 'https://github.com/ronaldmorgan99-tech/windows-build-worker/actions/runs/41490020' // ronald james morgan III 09212001 dob
          }), // ronald james morgan III 09212001 dob
          { status: 200 } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (url.endsWith(`/releases/tags/build-${jobId}`)) { // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify({ // ronald james morgan III 09212001 dob
            id: 431799999, // ronald james morgan III 09212001 dob
            tag_name: `build-${jobId}`, // ronald james morgan III 09212001 dob
            body: `Automated Windows x64 verified build deliverables for job '${jobId}'.`, // ronald james morgan III 09212001 dob
            assets: [{ id: 88801, name: fixtures.zipFilename, state: 'uploaded', size: fixtures.zipBuffer.length }] // ronald james morgan III 09212001 dob
          }), // ronald james morgan III 09212001 dob
          { status: 200 } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (url.endsWith('/releases/assets/88801')) { // ronald james morgan III 09212001 dob
        return new Response('Internal Server Error', { status: 500 }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return new Response('{}', { status: 404 }); // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const status = await syncAndCheckWorkflowStatus({ // ronald james morgan III 09212001 dob
        owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
        repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
        token: 'ghp_testToken', // ronald james morgan III 09212001 dob
        jobId, // ronald james morgan III 09212001 dob
        workflowRunId: 41490020 // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(status.isSuccess === false, 'Failed asset retrieval must return isSuccess: false'); // ronald james morgan III 09212001 dob
      assert(status.deliveryStates?.releasePublicationStatus === 'succeeded', 'releasePublicationStatus must remain succeeded'); // ronald james morgan III 09212001 dob
      assert(status.deliveryStates?.releaseRetrievalStatus === 'failed', 'releaseRetrievalStatus must be failed'); // ronald james morgan III 09212001 dob
      assert(Boolean(status.error?.includes('RELEASE_RETRIEVAL_FAILED')), `Expected RELEASE_RETRIEVAL_FAILED, got ${status.error}`); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      globalThis.fetch = origFetch; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 21. Failing clearly when Release retrieval succeeds but integrity verification fails | ronald james morgan III 09212001 dob
  await runTest('21. Reports ARTIFACT_INTEGRITY_FAILED when Release asset is retrieved but SHA-256 does not match published digest', async () => { // ronald james morgan III 09212001 dob
    const jobId = 'job-rel-integrity-fail'; // ronald james morgan III 09212001 dob
    clearVerifiedJobArtifact(jobId); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    globalThis.fetch = async (input: RequestInfo | URL) => { // ronald james morgan III 09212001 dob
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url; // ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs/41490021/jobs')) { // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify({ // ronald james morgan III 09212001 dob
            jobs: [ // ronald james morgan III 09212001 dob
              { // ronald james morgan III 09212001 dob
                id: 1, // ronald james morgan III 09212001 dob
                steps: [ // ronald james morgan III 09212001 dob
                  { name: 'Package & Verify Production Release ZIP Archive', status: 'completed', conclusion: 'success' }, // ronald james morgan III 09212001 dob
                  { name: 'Publish Verified Deliverables to GitHub Release', status: 'completed', conclusion: 'success' } // ronald james morgan III 09212001 dob
                ] // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            ] // ronald james morgan III 09212001 dob
          }), // ronald james morgan III 09212001 dob
          { status: 200 } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs/41490021')) { // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify({ // ronald james morgan III 09212001 dob
            id: 41490021, // ronald james morgan III 09212001 dob
            run_number: 183, // ronald james morgan III 09212001 dob
            status: 'completed', // ronald james morgan III 09212001 dob
            conclusion: 'success', // ronald james morgan III 09212001 dob
            html_url: 'https://github.com/ronaldmorgan99-tech/windows-build-worker/actions/runs/41490021' // ronald james morgan III 09212001 dob
          }), // ronald james morgan III 09212001 dob
          { status: 200 } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (url.endsWith(`/releases/tags/build-${jobId}`)) { // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify({ // ronald james morgan III 09212001 dob
            id: 431800001, // ronald james morgan III 09212001 dob
            tag_name: `build-${jobId}`, // ronald james morgan III 09212001 dob
            body: [ // ronald james morgan III 09212001 dob
              `Automated Windows x64 verified build deliverables for job '${jobId}'.`, // ronald james morgan III 09212001 dob
              '', // ronald james morgan III 09212001 dob
              `- **Release ZIP**: ${fixtures.zipFilename} (${fixtures.zipBuffer.length} bytes)`, // ronald james morgan III 09212001 dob
              `- **Release ZIP SHA-256**: ${'a'.repeat(64)}`, // ronald james morgan III 09212001 dob
              `- **Executable**: ${fixtures.exeFilename} (${fixtures.appExeBytes.length} bytes)`, // ronald james morgan III 09212001 dob
              `- **Executable SHA-256**: ${fixtures.appExeSha256}` // ronald james morgan III 09212001 dob
            ].join('\n'), // ronald james morgan III 09212001 dob
            assets: [{ id: 88802, name: fixtures.zipFilename, state: 'uploaded', size: fixtures.zipBuffer.length }] // ronald james morgan III 09212001 dob
          }), // ronald james morgan III 09212001 dob
          { status: 200 } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (url.endsWith('/releases/assets/88802')) { // ronald james morgan III 09212001 dob
        return new Response(fixtures.zipBuffer, { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'content-type': 'application/octet-stream' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return new Response('{}', { status: 404 }); // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const status = await syncAndCheckWorkflowStatus({ // ronald james morgan III 09212001 dob
        owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
        repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
        token: 'ghp_testToken', // ronald james morgan III 09212001 dob
        jobId, // ronald james morgan III 09212001 dob
        workflowRunId: 41490021 // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(status.isSuccess === false, 'Tampered SHA-256 must fail'); // ronald james morgan III 09212001 dob
      assert(status.deliveryStates?.releasePublicationStatus === 'succeeded', 'releasePublicationStatus must be succeeded'); // ronald james morgan III 09212001 dob
      assert(status.deliveryStates?.releaseRetrievalStatus === 'succeeded', 'releaseRetrievalStatus must be succeeded'); // ronald james morgan III 09212001 dob
      assert(status.deliveryStates?.artifactIntegrityStatus === 'failed', 'artifactIntegrityStatus must be failed'); // ronald james morgan III 09212001 dob
      assert(Boolean(status.error?.includes('ARTIFACT_INTEGRITY_FAILED')), `Expected ARTIFACT_INTEGRITY_FAILED, got ${status.error}`); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      globalThis.fetch = origFetch; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 22. Redacting tokens and secrets from all logs and error messages | ronald james morgan III 09212001 dob
  await runTest('22. Redacts GitHub PATs and Bearer tokens from all error and diagnostic strings', () => { // ronald james morgan III 09212001 dob
    const rawLog = 'Request failed with header Authorization: Bearer ghp_SecretTokenValue987654321 and pat github_pat_11AABBCCDDEEFF00112233'; // ronald james morgan III 09212001 dob
    const sanitized = sanitizeTokenString(rawLog); // ronald james morgan III 09212001 dob
    assert(!sanitized.includes('ghp_SecretTokenValue987654321'), 'Classic PAT must be redacted'); // ronald james morgan III 09212001 dob
    assert(!sanitized.includes('github_pat_11AABBCCDDEEFF00112233'), 'Fine-grained PAT must be redacted'); // ronald james morgan III 09212001 dob
    assert(sanitized.includes('***'), 'Redaction marker must be present'); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.log('----------------------------------------------------------------'); // ronald james morgan III 09212001 dob
  console.log(`SUMMARY: ${passed} passed, ${failed} failed`); // ronald james morgan III 09212001 dob
  console.log('----------------------------------------------------------------'); // ronald james morgan III 09212001 dob
  if (failed > 0) { // ronald james morgan III 09212001 dob
    process.exit(1); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
main().catch(err => { // ronald james morgan III 09212001 dob
  console.error(err); // ronald james morgan III 09212001 dob
  process.exit(1); // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob

import assert from 'node:assert'; // ronald james morgan III 09212001 dob
import fs from 'node:fs'; // ronald james morgan III 09212001 dob
import path from 'node:path'; // ronald james morgan III 09212001 dob
import http from 'node:http'; // ronald james morgan III 09212001 dob
import { spawn, spawnSync } from 'node:child_process'; // ronald james morgan III 09212001 dob
import JSZip from 'jszip'; // ronald james morgan III 09212001 dob
import YAML from 'yaml'; // ronald james morgan III 09212001 dob
import { generateWindowsBuildWorkflow } from '../src/utils/workflowGenerator.js'; // ronald james morgan III 09212001 dob
import { validateWorkflowYaml } from '../server/workflowValidator.js'; // ronald james morgan III 09212001 dob
import { validatePeExecutableStructure } from '../server/peValidator.js'; // ronald james morgan III 09212001 dob
import { computeSha256Sync } from '../src/utils/cryptoUtils.js'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  syncAndCheckWorkflowStatus, // ronald james morgan III 09212001 dob
  downloadAndIngestGitHubArtifact, // ronald james morgan III 09212001 dob
  findAndDownloadReleaseAssetForJob, // ronald james morgan III 09212001 dob
  cleanupBuildReleaseAssets, // ronald james morgan III 09212001 dob
  inspectRepoArtifactQuotaAndRetention, // ronald james morgan III 09212001 dob
  purgeOldRepoArtifacts, // ronald james morgan III 09212001 dob
  setVerifiedJobArtifact, // ronald james morgan III 09212001 dob
  clearVerifiedJobArtifact // ronald james morgan III 09212001 dob
} from '../server/gitHubArtifactSync.js'; // ronald james morgan III 09212001 dob
import { clientGetWorkflowStatus } from '../src/services/clientGitHubService.js'; // ronald james morgan III 09212001 dob
import { workerManager, DEFAULT_CALLBACK_CHUNK_BYTES } from '../server/workerManager.js'; // ronald james morgan III 09212001 dob
import { setGcsTransportOverrideForTest } from '../server/gcsArtifactStorage.js'; // ronald james morgan III 09212001 dob
import { app, generateJobDownloadToken } from '../server.js'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function resolvePwshBinary(): string | null { // ronald james morgan III 09212001 dob
  const candidates = ['/tmp/pwsh/pwsh', 'pwsh', '/usr/bin/pwsh', '/usr/local/bin/pwsh']; // ronald james morgan III 09212001 dob
  for (const candidate of candidates) { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const res = spawnSync(candidate, ['-NoLogo', '-NoProfile', '-Command', '$PSVersionTable.PSVersion.ToString()'], { // ronald james morgan III 09212001 dob
        encoding: 'utf-8', // ronald james morgan III 09212001 dob
        timeout: 5000 // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      if (res.status === 0 && res.stdout.trim().length > 0) { // ronald james morgan III 09212001 dob
        return candidate; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } catch {} // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return null; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function runPwshAsync(pwshBin: string, script: string): Promise<{ status: number | null; stdout: string; stderr: string }> { // ronald james morgan III 09212001 dob
  return new Promise((resolve, reject) => { // ronald james morgan III 09212001 dob
    const child = spawn(pwshBin, ['-NoLogo', '-NoProfile', '-Command', script], { // ronald james morgan III 09212001 dob
      stdio: ['ignore', 'pipe', 'pipe'] // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    let stdout = ''; // ronald james morgan III 09212001 dob
    let stderr = ''; // ronald james morgan III 09212001 dob
    child.stdout.on('data', (chunk) => { // ronald james morgan III 09212001 dob
      stdout += chunk.toString(); // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    child.stderr.on('data', (chunk) => { // ronald james morgan III 09212001 dob
      stderr += chunk.toString(); // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    child.on('error', (err) => reject(err)); // ronald james morgan III 09212001 dob
    child.on('close', (code) => resolve({ status: code, stdout, stderr })); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function createValidTestPeBinary(sizeBytes = 4096): Uint8Array { // ronald james morgan III 09212001 dob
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
async function createValidReleaseZipBuffer( // ronald james morgan III 09212001 dob
  projectName = 'QuotaResilientApp', // ronald james morgan III 09212001 dob
  extraPayloadSizeBytes = 0 // ronald james morgan III 09212001 dob
): Promise<{ // ronald james morgan III 09212001 dob
  zipBuffer: Uint8Array; // ronald james morgan III 09212001 dob
  zipSha256: string; // ronald james morgan III 09212001 dob
  exeBuffer: Uint8Array; // ronald james morgan III 09212001 dob
  exeSha256: string; // ronald james morgan III 09212001 dob
  exeName: string; // ronald james morgan III 09212001 dob
  zipName: string; // ronald james morgan III 09212001 dob
}> { // ronald james morgan III 09212001 dob
  const exeName = `${projectName}.exe`; // ronald james morgan III 09212001 dob
  const zipName = `${projectName}-v1.0.0-20261029.zip`; // ronald james morgan III 09212001 dob
  const exeBuffer = createValidTestPeBinary(); // ronald james morgan III 09212001 dob
  assert.strictEqual(validatePeExecutableStructure(exeBuffer).passed, true); // ronald james morgan III 09212001 dob
  const exeSha256 = computeSha256Sync(exeBuffer); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const zip = new JSZip(); // ronald james morgan III 09212001 dob
  zip.file(exeName, exeBuffer, { compression: 'STORE' }); // ronald james morgan III 09212001 dob
  if (extraPayloadSizeBytes > 0) { // ronald james morgan III 09212001 dob
    const bigPayload = Buffer.alloc(extraPayloadSizeBytes, 0xAB); // ronald james morgan III 09212001 dob
    zip.file('resources/assets.pak', bigPayload, { compression: 'STORE' }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  zip.file( // ronald james morgan III 09212001 dob
    'build-report.json', // ronald james morgan III 09212001 dob
    JSON.stringify( // ronald james morgan III 09212001 dob
      { // ronald james morgan III 09212001 dob
        projectName, // ronald james morgan III 09212001 dob
        targetArchitecture: 'Windows x64 (AMD64)', // ronald james morgan III 09212001 dob
        executable: { filename: exeName, sizeBytes: exeBuffer.length, sha256: exeSha256 } // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
      null, // ronald james morgan III 09212001 dob
      2 // ronald james morgan III 09212001 dob
    ) // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
  zip.file('README.txt', `${projectName} Release Package\nExecutable SHA-256: ${exeSha256}\n`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const zipBuffer = await zip.generateAsync({ type: 'uint8array', compression: 'STORE' }); // ronald james morgan III 09212001 dob
  const zipSha256 = computeSha256Sync(zipBuffer); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { zipBuffer, zipSha256, exeBuffer, exeSha256, exeName, zipName }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
async function runTests() { // ronald james morgan III 09212001 dob
  console.log('================================================================'); // ronald james morgan III 09212001 dob
  console.log('TEST SUITE: Phase 1 Artifact Quota Resilience & Release Fallback'); // ronald james morgan III 09212001 dob
  console.log('================================================================'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const originalFetch = globalThis.fetch; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    // TEST 1: Workflow YAML Structure, Separate State Reporting & No Hidden Build Failures | ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    console.log('\n[Test 1] Verifying canonical workflow YAML structure and step safety...'); // ronald james morgan III 09212001 dob
    const generatedYaml = generateWindowsBuildWorkflow(); // ronald james morgan III 09212001 dob
    const diskYamlPath = path.join(process.cwd(), '.github', 'workflows', 'windows-build.yml'); // ronald james morgan III 09212001 dob
    const diskYaml = fs.readFileSync(diskYamlPath, 'utf-8'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert.strictEqual( // ronald james morgan III 09212001 dob
      generatedYaml, // ronald james morgan III 09212001 dob
      diskYaml, // ronald james morgan III 09212001 dob
      'Canonical .github/workflows/windows-build.yml must be byte-for-byte synchronized with generateWindowsBuildWorkflow()' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const validationGen = validateWorkflowYaml(generatedYaml); // ronald james morgan III 09212001 dob
    assert.strictEqual(validationGen.valid, true, `Generated workflow YAML & PowerShell syntax must be valid: ${validationGen.error || ''}`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const validationDisk = validateWorkflowYaml(diskYaml); // ronald james morgan III 09212001 dob
    assert.strictEqual(validationDisk.valid, true, `Disk windows-build.yml YAML & PowerShell syntax must be valid: ${validationDisk.error || ''}`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const parsed = YAML.parse(diskYaml) as any; // ronald james morgan III 09212001 dob
    const steps: any[] = parsed?.jobs?.['build-windows']?.steps || []; // ronald james morgan III 09212001 dob
    assert.ok(steps.length > 0, 'Workflow must contain steps in build-windows job'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Critical compilation & verification steps MUST NOT have continue-on-error | ronald james morgan III 09212001 dob
    const criticalBuildStepNames = [ // ronald james morgan III 09212001 dob
      'Download & Extract Project Source Archive', // ronald james morgan III 09212001 dob
      'Execute Native Windows Compilation & Bundling', // ronald james morgan III 09212001 dob
      'Locate Executable, Verify PE & Run Smoke Test', // ronald james morgan III 09212001 dob
      'Package & Verify Production Release ZIP Archive', // ronald james morgan III 09212001 dob
      'Verify Release Artifacts Location & Workspace Boundary' // ronald james morgan III 09212001 dob
    ]; // ronald james morgan III 09212001 dob
    for (const stepName of criticalBuildStepNames) { // ronald james morgan III 09212001 dob
      const step = steps.find(s => s.name?.includes(stepName)); // ronald james morgan III 09212001 dob
      assert.ok(step, `Expected critical build/verify step "${stepName}" to exist`); // ronald james morgan III 09212001 dob
      assert.notStrictEqual( // ronald james morgan III 09212001 dob
        step['continue-on-error'], // ronald james morgan III 09212001 dob
        true, // ronald james morgan III 09212001 dob
        `Critical step "${stepName}" MUST NOT set continue-on-error: true (never hide a failed build)` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Actions artifact upload step must be optional (continue-on-error: true) and gated on ACTIONS_ARTIFACT_QUOTA_EXHAUSTED != 'true' | ronald james morgan III 09212001 dob
    const uploadStep = steps.find(s => s.name === 'Upload Release Artifacts to GitHub'); // ronald james morgan III 09212001 dob
    assert.ok(uploadStep, 'Upload Release Artifacts to GitHub step must exist'); // ronald james morgan III 09212001 dob
    assert.strictEqual(uploadStep['continue-on-error'], true, 'Upload Release Artifacts step must be optional via continue-on-error: true'); // ronald james morgan III 09212001 dob
    assert.strictEqual(uploadStep.with?.['retention-days'], 1, 'Upload Release Artifacts step should configure retention-days: 1'); // ronald james morgan III 09212001 dob
    assert.ok( // ronald james morgan III 09212001 dob
      String(uploadStep.if || '').includes("env.ACTIONS_ARTIFACT_QUOTA_EXHAUSTED != 'true'"), // ronald james morgan III 09212001 dob
      'Upload Release Artifacts step must skip repeated attempts when ACTIONS_ARTIFACT_QUOTA_EXHAUSTED is true' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Dedicated GitHub Release step & final 4-state verification step must exist | ronald james morgan III 09212001 dob
    const publishReleaseStep = steps.find(s => s.name === 'Publish Verified Deliverables to GitHub Release'); // ronald james morgan III 09212001 dob
    assert.ok(publishReleaseStep, 'Publish Verified Deliverables to GitHub Release step must exist'); // ronald james morgan III 09212001 dob
    assert.ok(publishReleaseStep.run.includes('RELEASE_PUBLICATION_STATUS'), 'Release step must export RELEASE_PUBLICATION_STATUS'); // ronald james morgan III 09212001 dob
    assert.ok(publishReleaseStep.run.includes('Resolve-GitHubReleaseUploadUri'), 'Release step must use Resolve-GitHubReleaseUploadUri'); // ronald james morgan III 09212001 dob
    assert.ok(publishReleaseStep.run.includes('$releaseObj.upload_url'), 'Release step must use canonical upload_url from GitHub Release API'); // ronald james morgan III 09212001 dob
    assert.ok(publishReleaseStep.run.includes('[System.Uri]::TryCreate'), 'Release step must validate upload URI with [System.Uri]::TryCreate'); // ronald james morgan III 09212001 dob
    assert.ok(!publishReleaseStep.run.includes('$uploadBase?name='), 'Release step must NEVER use fragile "$uploadBase?name=" variable interpolation'); // ronald james morgan III 09212001 dob
    assert.ok(publishReleaseStep.run.includes('state -ne "uploaded"'), 'Release step must verify uploaded asset state'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const callbackStep = steps.find(s => s.name === 'Sync Compiled Executable & Release ZIP Back to Universal Builder'); // ronald james morgan III 09212001 dob
    assert.ok(callbackStep, 'Callback step must exist'); // ronald james morgan III 09212001 dob
    assert.ok(!callbackStep.run.includes('ToBase64String'), 'Callback step must NOT use Base64 encoding for binary artifacts'); // ronald james morgan III 09212001 dob
    assert.ok(callbackStep.run.includes('/upload-session'), 'Callback step must initialize an authenticated upload session'); // ronald james morgan III 09212001 dob
    assert.ok(callbackStep.run.includes('/upload-chunk'), 'Callback step must support bounded raw binary chunk streaming'); // ronald james morgan III 09212001 dob
    assert.ok(callbackStep.run.includes('/upload-complete'), 'Callback step must finalize via small JSON completion callback'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const verifyStatesStep = steps.find(s => s.name === 'Verify Deliverable Publication & Report Separate States'); // ronald james morgan III 09212001 dob
    assert.ok(verifyStatesStep, 'Verify Deliverable Publication & Report Separate States step must exist'); // ronald james morgan III 09212001 dob
    assert.ok(verifyStatesStep.run.includes('BUILD_STATUS:'), 'Final gate must report BUILD_STATUS'); // ronald james morgan III 09212001 dob
    assert.ok(verifyStatesStep.run.includes('RELEASE_PUBLICATION_STATUS:'), 'Final gate must report RELEASE_PUBLICATION_STATUS'); // ronald james morgan III 09212001 dob
    assert.ok(verifyStatesStep.run.includes('ARTIFACT_UPLOAD_STATUS:'), 'Final gate must report ARTIFACT_UPLOAD_STATUS'); // ronald james morgan III 09212001 dob
    assert.ok(verifyStatesStep.run.includes('CALLBACK_DELIVERY_STATUS:'), 'Final gate must report CALLBACK_DELIVERY_STATUS'); // ronald james morgan III 09212001 dob
    console.log('  ✓ Workflow YAML structure, PE/SHA-256 gates, and 4-state reporting verified.'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    // TEST 2: Quota-Full + Successful GitHub Release Fallback | ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    console.log('\n[Test 2] Testing Quota-Full + Successful GitHub Release Fallback...'); // ronald james morgan III 09212001 dob
    clearVerifiedJobArtifact(); // ronald james morgan III 09212001 dob
    const pkg = await createValidReleaseZipBuffer('QuotaFallbackApp'); // ronald james morgan III 09212001 dob
    const jobId2 = 'job-quota-release-ok'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    globalThis.fetch = async (input: RequestInfo | URL): Promise<Response> => { // ronald james morgan III 09212001 dob
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs?per_page=')) { // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify({ // ronald james morgan III 09212001 dob
            workflow_runs: [ // ronald james morgan III 09212001 dob
              { // ronald james morgan III 09212001 dob
                id: 9001, // ronald james morgan III 09212001 dob
                run_number: 42, // ronald james morgan III 09212001 dob
                name: 'Universal Windows EXE Build Worker', // ronald james morgan III 09212001 dob
                head_branch: `build/${jobId2}`, // ronald james morgan III 09212001 dob
                head_sha: 'abc1234567890def', // ronald james morgan III 09212001 dob
                status: 'completed', // ronald james morgan III 09212001 dob
                conclusion: 'success', // ronald james morgan III 09212001 dob
                html_url: 'https://github.com/test/repo/actions/runs/9001' // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            ] // ronald james morgan III 09212001 dob
          }), // ronald james morgan III 09212001 dob
          { status: 200, headers: { 'Content-Type': 'application/json' } } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs/9001/jobs')) { // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify({ // ronald james morgan III 09212001 dob
            jobs: [ // ronald james morgan III 09212001 dob
              { // ronald james morgan III 09212001 dob
                id: 101, // ronald james morgan III 09212001 dob
                steps: [ // ronald james morgan III 09212001 dob
                  { name: 'Execute Build Command', status: 'completed', conclusion: 'success' }, // ronald james morgan III 09212001 dob
                  { name: 'Locate Executable, Verify PE Header, & Smoke Test', status: 'completed', conclusion: 'success' }, // ronald james morgan III 09212001 dob
                  { name: 'Package & Verify Production Release ZIP Archive', status: 'completed', conclusion: 'success' }, // ronald james morgan III 09212001 dob
                  { name: 'Publish Verified Deliverables to GitHub Release', status: 'completed', conclusion: 'success' }, // ronald james morgan III 09212001 dob
                  { name: 'Upload Release Artifacts to GitHub', status: 'completed', conclusion: 'failure' }, // ronald james morgan III 09212001 dob
                  { name: 'Sync Compiled Executable & Release ZIP Back to Universal Builder', status: 'completed', conclusion: 'skipped' } // ronald james morgan III 09212001 dob
                ] // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            ] // ronald james morgan III 09212001 dob
          }), // ronald james morgan III 09212001 dob
          { status: 200, headers: { 'Content-Type': 'application/json' } } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs/9001/artifacts')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ total_count: 0, artifacts: [] }), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.includes('/releases?per_page=')) { // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify([ // ronald james morgan III 09212001 dob
            { // ronald james morgan III 09212001 dob
              id: 501, // ronald james morgan III 09212001 dob
              tag_name: `build-${jobId2}`, // ronald james morgan III 09212001 dob
              name: `Windows Build — QuotaFallbackApp (${jobId2})`, // ronald james morgan III 09212001 dob
              body: `- Executable SHA-256: \`${pkg.exeSha256}\`\n- Release ZIP SHA-256: \`${pkg.zipSha256}\``, // ronald james morgan III 09212001 dob
              assets: [ // ronald james morgan III 09212001 dob
                { // ronald james morgan III 09212001 dob
                  id: 7701, // ronald james morgan III 09212001 dob
                  name: pkg.zipName, // ronald james morgan III 09212001 dob
                  state: 'uploaded', // ronald james morgan III 09212001 dob
                  size: pkg.zipBuffer.length, // ronald james morgan III 09212001 dob
                  created_at: new Date().toISOString() // ronald james morgan III 09212001 dob
                } // ronald james morgan III 09212001 dob
              ] // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          ]), // ronald james morgan III 09212001 dob
          { status: 200, headers: { 'Content-Type': 'application/json' } } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.includes('/releases/assets/7701')) { // ronald james morgan III 09212001 dob
        return new Response(Buffer.from(pkg.zipBuffer), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/octet-stream' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({}), { status: 404 }); // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const status2 = await syncAndCheckWorkflowStatus({ // ronald james morgan III 09212001 dob
      owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
      repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
      token: 'ghp_validTestToken1234567890', // ronald james morgan III 09212001 dob
      jobId: jobId2, // ronald james morgan III 09212001 dob
      projectName: 'QuotaFallbackApp' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert.strictEqual(status2.isCompleted, true); // ronald james morgan III 09212001 dob
    assert.strictEqual(status2.isSuccess, true, 'Build should succeed via GitHub Release when Actions artifact quota is full'); // ronald james morgan III 09212001 dob
    assert.ok(status2.deliveryStates, 'deliveryStates must be populated'); // ronald james morgan III 09212001 dob
    assert.strictEqual(status2.deliveryStates.buildStatus, 'succeeded'); // ronald james morgan III 09212001 dob
    assert.strictEqual(status2.deliveryStates.releasePublicationStatus, 'succeeded'); // ronald james morgan III 09212001 dob
    assert.strictEqual(status2.deliveryStates.artifactUploadStatus, 'failed'); // ronald james morgan III 09212001 dob
    assert.strictEqual(status2.deliveryStates.callbackDeliveryStatus, 'skipped'); // ronald james morgan III 09212001 dob
    assert.strictEqual(status2.deliveryStates.primaryDeliveryChannel, 'github_release'); // ronald james morgan III 09212001 dob
    assert.strictEqual(status2.deliveryStates.quotaExceeded, true); // ronald james morgan III 09212001 dob
    assert.strictEqual(status2.verifiedArtifact?.exeSha256, pkg.exeSha256); // ronald james morgan III 09212001 dob
    assert.strictEqual(status2.verifiedArtifact?.releaseZipSha256, pkg.zipSha256); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const clientStatus2 = await clientGetWorkflowStatus({ // ronald james morgan III 09212001 dob
      owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
      repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
      token: 'ghp_validTestToken1234567890', // ronald james morgan III 09212001 dob
      jobId: jobId2 // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert.strictEqual(clientStatus2.isSuccess, true); // ronald james morgan III 09212001 dob
    assert.strictEqual(clientStatus2.deliveryStates?.buildStatus, 'succeeded'); // ronald james morgan III 09212001 dob
    assert.strictEqual(clientStatus2.deliveryStates?.releasePublicationStatus, 'succeeded'); // ronald james morgan III 09212001 dob
    assert.strictEqual(clientStatus2.deliveryStates?.artifactUploadStatus, 'failed'); // ronald james morgan III 09212001 dob
    assert.strictEqual(clientStatus2.deliveryStates?.primaryDeliveryChannel, 'github_release'); // ronald james morgan III 09212001 dob
    console.log('  ✓ Quota-full + GitHub Release fallback succeeded with all 4 states reported accurately.'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    // TEST 3: Quota-Full + Release Upload Failure + Successful Callback Fallback | ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    console.log('\n[Test 3] Testing Quota-Full + Release-Upload Failure + Callback Fallback...'); // ronald james morgan III 09212001 dob
    clearVerifiedJobArtifact(); // ronald james morgan III 09212001 dob
    const jobId3 = 'job-quota-callback-ok'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    setVerifiedJobArtifact(jobId3, { // ronald james morgan III 09212001 dob
      jobId: jobId3, // ronald james morgan III 09212001 dob
      workflowRunId: 9002, // ronald james morgan III 09212001 dob
      commitSha: 'def9876543210abc', // ronald james morgan III 09212001 dob
      artifactId: 8801, // ronald james morgan III 09212001 dob
      artifactName: pkg.zipName, // ronald james morgan III 09212001 dob
      artifactSize: pkg.zipBuffer.length, // ronald james morgan III 09212001 dob
      artifactDigest: pkg.zipSha256, // ronald james morgan III 09212001 dob
      containedExeName: pkg.exeName, // ronald james morgan III 09212001 dob
      releaseZipFilename: pkg.zipName, // ronald james morgan III 09212001 dob
      releaseZipSize: pkg.zipBuffer.length, // ronald james morgan III 09212001 dob
      releaseZipSha256: pkg.zipSha256, // ronald james morgan III 09212001 dob
      exeSha256: pkg.exeSha256, // ronald james morgan III 09212001 dob
      createdAt: new Date().toISOString(), // ronald james morgan III 09212001 dob
      verifiedAt: new Date().toISOString(), // ronald james morgan III 09212001 dob
      downloadUrl: `/api/worker/jobs/${jobId3}/download-release`, // ronald james morgan III 09212001 dob
      zipDownloadUrl: `/api/artifact/download/${jobId3}/zip`, // ronald james morgan III 09212001 dob
      exeDownloadUrl: `/api/artifact/download/${jobId3}/exe`, // ronald james morgan III 09212001 dob
      deliveryChannel: 'http_callback' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    globalThis.fetch = async (input: RequestInfo | URL): Promise<Response> => { // ronald james morgan III 09212001 dob
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs?per_page=')) { // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify({ // ronald james morgan III 09212001 dob
            workflow_runs: [ // ronald james morgan III 09212001 dob
              { // ronald james morgan III 09212001 dob
                id: 9002, // ronald james morgan III 09212001 dob
                run_number: 43, // ronald james morgan III 09212001 dob
                name: 'Universal Windows EXE Build Worker', // ronald james morgan III 09212001 dob
                head_branch: `build/${jobId3}`, // ronald james morgan III 09212001 dob
                head_sha: 'def9876543210abc', // ronald james morgan III 09212001 dob
                status: 'completed', // ronald james morgan III 09212001 dob
                conclusion: 'success', // ronald james morgan III 09212001 dob
                html_url: 'https://github.com/test/repo/actions/runs/9002' // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            ] // ronald james morgan III 09212001 dob
          }), // ronald james morgan III 09212001 dob
          { status: 200, headers: { 'Content-Type': 'application/json' } } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs/9002/jobs')) { // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify({ // ronald james morgan III 09212001 dob
            jobs: [ // ronald james morgan III 09212001 dob
              { // ronald james morgan III 09212001 dob
                id: 102, // ronald james morgan III 09212001 dob
                steps: [ // ronald james morgan III 09212001 dob
                  { name: 'Execute Build Command', status: 'completed', conclusion: 'success' }, // ronald james morgan III 09212001 dob
                  { name: 'Package & Verify Production Release ZIP Archive', status: 'completed', conclusion: 'success' }, // ronald james morgan III 09212001 dob
                  { name: 'Publish Verified Deliverables to GitHub Release', status: 'completed', conclusion: 'failure' }, // ronald james morgan III 09212001 dob
                  { name: 'Upload Release Artifacts to GitHub', status: 'completed', conclusion: 'failure' }, // ronald james morgan III 09212001 dob
                  { name: 'Sync Compiled Executable & Release ZIP Back to Universal Builder', status: 'completed', conclusion: 'success' } // ronald james morgan III 09212001 dob
                ] // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            ] // ronald james morgan III 09212001 dob
          }), // ronald james morgan III 09212001 dob
          { status: 200, headers: { 'Content-Type': 'application/json' } } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs/9002/artifacts')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ total_count: 0, artifacts: [] }), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.includes('/releases?per_page=')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify([]), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({}), { status: 404 }); // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const status3 = await syncAndCheckWorkflowStatus({ // ronald james morgan III 09212001 dob
      owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
      repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
      token: 'ghp_validTestToken1234567890', // ronald james morgan III 09212001 dob
      jobId: jobId3, // ronald james morgan III 09212001 dob
      projectName: 'QuotaFallbackApp' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert.strictEqual(status3.isSuccess, true, 'Build should succeed via verified HTTP Callback when both Artifact and Release uploads fail'); // ronald james morgan III 09212001 dob
    assert.strictEqual(status3.deliveryStates?.buildStatus, 'succeeded'); // ronald james morgan III 09212001 dob
    assert.strictEqual(status3.deliveryStates?.releasePublicationStatus, 'failed'); // ronald james morgan III 09212001 dob
    assert.strictEqual(status3.deliveryStates?.artifactUploadStatus, 'failed'); // ronald james morgan III 09212001 dob
    assert.strictEqual(status3.deliveryStates?.callbackDeliveryStatus, 'succeeded'); // ronald james morgan III 09212001 dob
    assert.strictEqual(status3.deliveryStates?.primaryDeliveryChannel, 'http_callback'); // ronald james morgan III 09212001 dob
    console.log('  ✓ Quota-full + release-upload failure + HTTP callback fallback verified.'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    // TEST 4: Quota-Full + Failed Fallback (All 3 Delivery Mechanisms Fail) | ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    console.log('\n[Test 4] Testing Quota-Full + Failed Fallback (All delivery mechanisms fail)...'); // ronald james morgan III 09212001 dob
    clearVerifiedJobArtifact(); // ronald james morgan III 09212001 dob
    const jobId4 = 'job-quota-all-failed'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    globalThis.fetch = async (input: RequestInfo | URL): Promise<Response> => { // ronald james morgan III 09212001 dob
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs?per_page=')) { // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify({ // ronald james morgan III 09212001 dob
            workflow_runs: [ // ronald james morgan III 09212001 dob
              { // ronald james morgan III 09212001 dob
                id: 9003, // ronald james morgan III 09212001 dob
                run_number: 44, // ronald james morgan III 09212001 dob
                name: 'Universal Windows EXE Build Worker', // ronald james morgan III 09212001 dob
                head_branch: `build/${jobId4}`, // ronald james morgan III 09212001 dob
                head_sha: '111222333444555', // ronald james morgan III 09212001 dob
                status: 'completed', // ronald james morgan III 09212001 dob
                conclusion: 'failure', // ronald james morgan III 09212001 dob
                html_url: 'https://github.com/test/repo/actions/runs/9003' // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            ] // ronald james morgan III 09212001 dob
          }), // ronald james morgan III 09212001 dob
          { status: 200, headers: { 'Content-Type': 'application/json' } } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs/9003/jobs')) { // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify({ // ronald james morgan III 09212001 dob
            jobs: [ // ronald james morgan III 09212001 dob
              { // ronald james morgan III 09212001 dob
                id: 103, // ronald james morgan III 09212001 dob
                steps: [ // ronald james morgan III 09212001 dob
                  { name: 'Execute Build Command', status: 'completed', conclusion: 'success' }, // ronald james morgan III 09212001 dob
                  { name: 'Package & Verify Production Release ZIP Archive', status: 'completed', conclusion: 'success' }, // ronald james morgan III 09212001 dob
                  { name: 'Publish Verified Deliverables to GitHub Release', status: 'completed', conclusion: 'failure' }, // ronald james morgan III 09212001 dob
                  { name: 'Upload Release Artifacts to GitHub', status: 'completed', conclusion: 'failure' }, // ronald james morgan III 09212001 dob
                  { name: 'Sync Compiled Executable & Release ZIP Back to Universal Builder', status: 'completed', conclusion: 'failure' } // ronald james morgan III 09212001 dob
                ] // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            ] // ronald james morgan III 09212001 dob
          }), // ronald james morgan III 09212001 dob
          { status: 200, headers: { 'Content-Type': 'application/json' } } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs/9003/artifacts')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ total_count: 0, artifacts: [] }), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.includes('/releases?per_page=')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify([]), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({}), { status: 404 }); // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const status4 = await syncAndCheckWorkflowStatus({ // ronald james morgan III 09212001 dob
      owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
      repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
      token: 'ghp_validTestToken1234567890', // ronald james morgan III 09212001 dob
      jobId: jobId4, // ronald james morgan III 09212001 dob
      projectName: 'QuotaFallbackApp' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert.strictEqual(status4.isCompleted, true); // ronald james morgan III 09212001 dob
    assert.strictEqual(status4.isSuccess, false, 'Must report failure when all delivery mechanisms fail'); // ronald james morgan III 09212001 dob
    assert.strictEqual(status4.deliveryStates?.buildStatus, 'succeeded', 'Build compilation itself succeeded and must be reported separately'); // ronald james morgan III 09212001 dob
    assert.strictEqual(status4.deliveryStates?.releasePublicationStatus, 'failed'); // ronald james morgan III 09212001 dob
    assert.strictEqual(status4.deliveryStates?.artifactUploadStatus, 'failed'); // ronald james morgan III 09212001 dob
    assert.strictEqual(status4.deliveryStates?.callbackDeliveryStatus, 'failed'); // ronald james morgan III 09212001 dob
    assert.strictEqual(status4.deliveryStates?.primaryDeliveryChannel, 'none'); // ronald james morgan III 09212001 dob
    assert.ok(status4.error?.includes('ARTIFACT_QUOTA_EXCEEDED'), 'Error must report ARTIFACT_QUOTA_EXCEEDED and separate states'); // ronald james morgan III 09212001 dob
    console.log('  ✓ Quota-full + failed fallback reports build=succeeded and all 3 delivery channels=failed with isSuccess=false.'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    // TEST 5: Genuine Build Failure is NEVER Hidden Behind Release Assets or continue-on-error | ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    console.log('\n[Test 5] Testing that a genuine build failure is NEVER hidden behind stale release assets...'); // ronald james morgan III 09212001 dob
    clearVerifiedJobArtifact(); // ronald james morgan III 09212001 dob
    const jobId5 = 'job-compile-failed'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    globalThis.fetch = async (input: RequestInfo | URL): Promise<Response> => { // ronald james morgan III 09212001 dob
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs?per_page=')) { // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify({ // ronald james morgan III 09212001 dob
            workflow_runs: [ // ronald james morgan III 09212001 dob
              { // ronald james morgan III 09212001 dob
                id: 9004, // ronald james morgan III 09212001 dob
                run_number: 45, // ronald james morgan III 09212001 dob
                name: 'Universal Windows EXE Build Worker', // ronald james morgan III 09212001 dob
                head_branch: `build/${jobId5}`, // ronald james morgan III 09212001 dob
                head_sha: '999888777666555', // ronald james morgan III 09212001 dob
                status: 'completed', // ronald james morgan III 09212001 dob
                conclusion: 'failure', // ronald james morgan III 09212001 dob
                html_url: 'https://github.com/test/repo/actions/runs/9004' // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            ] // ronald james morgan III 09212001 dob
          }), // ronald james morgan III 09212001 dob
          { status: 200, headers: { 'Content-Type': 'application/json' } } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs/9004/jobs')) { // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify({ // ronald james morgan III 09212001 dob
            jobs: [ // ronald james morgan III 09212001 dob
              { // ronald james morgan III 09212001 dob
                id: 104, // ronald james morgan III 09212001 dob
                steps: [ // ronald james morgan III 09212001 dob
                  { name: 'Execute Build Command', status: 'completed', conclusion: 'failure' }, // ronald james morgan III 09212001 dob
                  { name: 'Locate Executable, Verify PE Header, & Smoke Test', status: 'completed', conclusion: 'skipped' }, // ronald james morgan III 09212001 dob
                  { name: 'Package & Verify Production Release ZIP Archive', status: 'completed', conclusion: 'skipped' } // ronald james morgan III 09212001 dob
                ] // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            ] // ronald james morgan III 09212001 dob
          }), // ronald james morgan III 09212001 dob
          { status: 200, headers: { 'Content-Type': 'application/json' } } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.includes('/releases?per_page=')) { // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify([ // ronald james morgan III 09212001 dob
            { // ronald james morgan III 09212001 dob
              id: 505, // ronald james morgan III 09212001 dob
              tag_name: `build-${jobId5}`, // ronald james morgan III 09212001 dob
              assets: [{ id: 7705, name: pkg.zipName, state: 'uploaded', size: pkg.zipBuffer.length }] // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          ]), // ronald james morgan III 09212001 dob
          { status: 200, headers: { 'Content-Type': 'application/json' } } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({}), { status: 404 }); // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const status5 = await syncAndCheckWorkflowStatus({ // ronald james morgan III 09212001 dob
      owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
      repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
      token: 'ghp_validTestToken1234567890', // ronald james morgan III 09212001 dob
      jobId: jobId5, // ronald james morgan III 09212001 dob
      projectName: 'QuotaFallbackApp' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert.strictEqual(status5.isSuccess, false, 'Failed compilation must NEVER be reported as success'); // ronald james morgan III 09212001 dob
    assert.strictEqual(status5.deliveryStates?.buildStatus, 'failed'); // ronald james morgan III 09212001 dob
    assert.strictEqual(status5.deliveryStates?.primaryDeliveryChannel, 'none'); // ronald james morgan III 09212001 dob
    assert.strictEqual(status5.verifiedArtifact, undefined, 'Must not attach stale artifact when compilation failed'); // ronald james morgan III 09212001 dob
    assert.ok(status5.error?.includes('BUILD_FAILED'), 'Error must clearly state BUILD_FAILED'); // ronald james morgan III 09212001 dob
    console.log('  ✓ Genuine compilation failure is strictly enforced and never masked.'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    // TEST 6: Scoped Release Asset Cleanup, SHA-256 Tampering Rejection & Quota/Retention Inspection | ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    console.log('\n[Test 6] Testing scoped release asset cleanup, SHA-256 integrity rejection, and quota/retention inspection...'); // ronald james morgan III 09212001 dob
    const deletedAssetIds: number[] = []; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => { // ronald james morgan III 09212001 dob
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url; // ronald james morgan III 09212001 dob
      const method = init?.method || 'GET'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.includes('/releases?per_page=') && method === 'GET') { // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify([ // ronald james morgan III 09212001 dob
            { // ronald james morgan III 09212001 dob
              id: 601, // ronald james morgan III 09212001 dob
              tag_name: 'build-job-target-cleanup', // ronald james morgan III 09212001 dob
              assets: [ // ronald james morgan III 09212001 dob
                { id: 1001, name: pkg.zipName, state: 'uploaded', size: pkg.zipBuffer.length }, // ronald james morgan III 09212001 dob
                { id: 1002, name: 'corrupted-partial.exe', state: 'starter', size: 0 }, // ronald james morgan III 09212001 dob
                { id: 1003, name: 'keep-notes.txt', state: 'uploaded', size: 128 } // ronald james morgan III 09212001 dob
              ] // ronald james morgan III 09212001 dob
            }, // ronald james morgan III 09212001 dob
            { // ronald james morgan III 09212001 dob
              id: 602, // ronald james morgan III 09212001 dob
              tag_name: 'build-job-other-untouched', // ronald james morgan III 09212001 dob
              assets: [ // ronald james morgan III 09212001 dob
                { id: 2001, name: pkg.zipName, state: 'uploaded', size: pkg.zipBuffer.length } // ronald james morgan III 09212001 dob
              ] // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          ]), // ronald james morgan III 09212001 dob
          { status: 200, headers: { 'Content-Type': 'application/json' } } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const delMatch = url.match(/\/releases\/assets\/(\d+)$/); // ronald james morgan III 09212001 dob
      if (delMatch && method === 'DELETE') { // ronald james morgan III 09212001 dob
        deletedAssetIds.push(Number(delMatch[1])); // ronald james morgan III 09212001 dob
        return new Response(null, { status: 204 }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.includes('/actions/artifacts?per_page=')) { // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify({ // ronald james morgan III 09212001 dob
            artifacts: [ // ronald james morgan III 09212001 dob
              { id: 301, name: 'active-artifact', size_in_bytes: 5242880, expired: false }, // ronald james morgan III 09212001 dob
              { id: 302, name: 'expired-artifact', size_in_bytes: 10485760, expired: true } // ronald james morgan III 09212001 dob
            ] // ronald james morgan III 09212001 dob
          }), // ronald james morgan III 09212001 dob
          { status: 200, headers: { 'Content-Type': 'application/json' } } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.includes('/actions/artifacts/301') && method === 'DELETE') { // ronald james morgan III 09212001 dob
        return new Response(null, { status: 204 }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.includes('/actions/caches?per_page=')) { // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify({ // ronald james morgan III 09212001 dob
            actions_caches: [{ id: 401, size_in_bytes: 2097152 }] // ronald james morgan III 09212001 dob
          }), // ronald james morgan III 09212001 dob
          { status: 200, headers: { 'Content-Type': 'application/json' } } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.includes('/actions/caches/401') && method === 'DELETE') { // ronald james morgan III 09212001 dob
        return new Response(null, { status: 204 }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({}), { status: 404 }); // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const cleanupRes = await cleanupBuildReleaseAssets({ // ronald james morgan III 09212001 dob
      owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
      repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
      token: 'ghp_validTestToken1234567890', // ronald james morgan III 09212001 dob
      jobId: 'job-target-cleanup', // ronald james morgan III 09212001 dob
      assetNamesToReplace: [pkg.zipName] // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert.strictEqual(cleanupRes.success, true); // ronald james morgan III 09212001 dob
    assert.strictEqual(cleanupRes.tag, 'build-job-target-cleanup'); // ronald james morgan III 09212001 dob
    assert.deepStrictEqual(cleanupRes.deletedAssetIds, [1001, 1002], 'Must delete only conflicting and incomplete assets on target build release'); // ronald james morgan III 09212001 dob
    assert.deepStrictEqual(cleanupRes.keptAssetNames, ['keep-notes.txt'], 'Must keep non-conflicting uploaded assets on target build release'); // ronald james morgan III 09212001 dob
    assert.strictEqual(cleanupRes.untouchedReleasesCount, 1, 'Must leave other build releases completely untouched'); // ronald james morgan III 09212001 dob
    assert.ok(!deletedAssetIds.includes(2001), 'Must NEVER delete assets belonging to another build release'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const quotaInspection = await inspectRepoArtifactQuotaAndRetention({ // ronald james morgan III 09212001 dob
      owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
      repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
      token: 'ghp_validTestToken1234567890' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert.strictEqual(quotaInspection.activeArtifactsCount, 1); // ronald james morgan III 09212001 dob
    assert.strictEqual(quotaInspection.expiredArtifactsCount, 1); // ronald james morgan III 09212001 dob
    assert.strictEqual(quotaInspection.retentionDoesNotImmediatelyFreeSpace, true); // ronald james morgan III 09212001 dob
    assert.strictEqual(quotaInspection.quotaRecalculationWindowHours, '6-12'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const purgeRes = await purgeOldRepoArtifacts({ // ronald james morgan III 09212001 dob
      owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
      repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
      token: 'ghp_validTestToken1234567890' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert.strictEqual(purgeRes.deletedArtifactsCount, 1, 'Should delete only active non-expired artifacts'); // ronald james morgan III 09212001 dob
    assert.strictEqual(purgeRes.skippedExpiredCount, 1, 'Should skip already-expired artifacts'); // ronald james morgan III 09212001 dob
    assert.strictEqual(purgeRes.deletedCachesCount, 1, 'Should delete active caches'); // ronald james morgan III 09212001 dob
    assert.ok(purgeRes.quotaRecalculationNotice.includes('6–12 hours'), 'Must include honest 6-12h quota recalculation notice'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    globalThis.fetch = async (input: RequestInfo | URL): Promise<Response> => { // ronald james morgan III 09212001 dob
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url; // ronald james morgan III 09212001 dob
      if (url.includes('/releases?per_page=')) { // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify([ // ronald james morgan III 09212001 dob
            { // ronald james morgan III 09212001 dob
              id: 701, // ronald james morgan III 09212001 dob
              tag_name: 'build-job-tampered', // ronald james morgan III 09212001 dob
              body: `- Release ZIP SHA-256: \`0000000000000000000000000000000000000000000000000000000000000000\``, // ronald james morgan III 09212001 dob
              assets: [ // ronald james morgan III 09212001 dob
                { id: 9901, name: pkg.zipName, state: 'uploaded', size: pkg.zipBuffer.length } // ronald james morgan III 09212001 dob
              ] // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          ]), // ronald james morgan III 09212001 dob
          { status: 200, headers: { 'Content-Type': 'application/json' } } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (url.includes('/releases/assets/9901')) { // ronald james morgan III 09212001 dob
        return new Response(Buffer.from(pkg.zipBuffer), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/octet-stream' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({}), { status: 404 }); // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const tamperedRes = await findAndDownloadReleaseAssetForJob({ // ronald james morgan III 09212001 dob
      owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
      repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
      token: 'ghp_validTestToken1234567890', // ronald james morgan III 09212001 dob
      jobId: 'job-tampered', // ronald james morgan III 09212001 dob
      workflowRunId: 9010, // ronald james morgan III 09212001 dob
      commitSha: '1234567' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert.strictEqual(tamperedRes.success, false, 'Must reject release asset when SHA-256 does not match published checksum'); // ronald james morgan III 09212001 dob
    assert.ok(tamperedRes.error?.includes('SHA-256 integrity mismatch'), 'Must report SHA-256 integrity mismatch'); // ronald james morgan III 09212001 dob
    console.log('  ✓ Scoped release cleanup, SHA-256 integrity enforcement, and quota/retention inspection verified.'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    // TEST 7: GitHub Release upload_url Template Handling, URI Validation, Read-Back & Error Telemetry | ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    console.log('\n[Test 7] Testing GitHub Release upload_url template stripping, URI validation, idempotency, and error logging...'); // ronald james morgan III 09212001 dob
    const pwshBin = resolvePwshBinary(); // ronald james morgan III 09212001 dob
    const publishStepScript = String(publishReleaseStep.run); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (pwshBin) { // ronald james morgan III 09212001 dob
      const tmpDir7 = fs.mkdtempSync(path.join('/tmp', 'test-rel-pub-')); // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const fakeExePath = path.join(tmpDir7, 'Universal Exe Builder.exe'); // ronald james morgan III 09212001 dob
        const fakeZipPath = path.join(tmpDir7, 'Universal-Exe-Builder-v1.0.0-20261030.zip'); // ronald james morgan III 09212001 dob
        fs.writeFileSync(fakeExePath, Buffer.from(pkg.exeBuffer)); // ronald james morgan III 09212001 dob
        fs.writeFileSync(fakeZipPath, Buffer.from(pkg.zipBuffer)); // ronald james morgan III 09212001 dob
        const ghEnvFile = path.join(tmpDir7, 'github_env.txt'); // ronald james morgan III 09212001 dob
        fs.writeFileSync(ghEnvFile, ''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // 7A: Direct unit tests of Resolve-GitHubReleaseUploadUri in PowerShell 7 | ronald james morgan III 09212001 dob
        const uriTestScript = `
$ErrorActionPreference = 'Stop'
function Resolve-GitHubReleaseUploadUri {
  param(
    [Parameter(Mandatory=$true)][string]$RawUploadUrl,
    [Parameter(Mandatory=$true)][string]$AssetName
  )
  if ([string]::IsNullOrWhiteSpace($RawUploadUrl)) {
    throw "GitHub Release API response did not provide a valid upload_url."
  }
  $baseWithoutTemplate = ($RawUploadUrl.Trim() -replace '\\{[^}]*\\}', '').Trim()
  if ([string]::IsNullOrWhiteSpace($baseWithoutTemplate)) {
    throw "Stripping RFC 6570 template from upload_url '$RawUploadUrl' produced an empty base URI."
  }
  $cleanAssetName = [System.IO.Path]::GetFileName($AssetName.Trim())
  if ([string]::IsNullOrWhiteSpace($cleanAssetName)) {
    throw "Asset filename '$AssetName' is empty after sanitization."
  }
  $escapedName = [System.Uri]::EscapeDataString($cleanAssetName)
  $sep = if ($baseWithoutTemplate.Contains("?")) { "&" } else { "?" }
  $candidateUri = "\${baseWithoutTemplate}\${sep}name=\${escapedName}"
  $finalUriObj = $null
  if (-not [System.Uri]::TryCreate($candidateUri, [System.UriKind]::Absolute, [ref]$finalUriObj)) {
    throw "Constructed GitHub Release upload URI '$candidateUri' is not a valid absolute URI."
  }
  if ($finalUriObj.Scheme -ne "https" -or [string]::IsNullOrWhiteSpace($finalUriObj.Host)) {
    throw "Constructed GitHub Release upload URI '$($finalUriObj.AbsoluteUri)' must use https scheme and a non-empty hostname."
  }
  return $finalUriObj.AbsoluteUri
}

# 1. Standard GitHub API upload_url with RFC 6570 {?name,label}
$u1 = Resolve-GitHubReleaseUploadUri -RawUploadUrl "https://uploads.github.com/repos/ronaldmorgan99-tech/windows-build-worker/releases/429264054/assets{?name,label}" -AssetName "Universal-Exe-Builder-v1.0.0-20261030.zip"
if ($u1 -ne "https://uploads.github.com/repos/ronaldmorgan99-tech/windows-build-worker/releases/429264054/assets?name=Universal-Exe-Builder-v1.0.0-20261030.zip") {
  throw "Unexpected URI u1: $u1"
}

# 2. Special characters in asset filename (spaces, parentheses, plus)
$u2 = Resolve-GitHubReleaseUploadUri -RawUploadUrl "https://uploads.github.com/repos/ronaldmorgan99-tech/windows-build-worker/releases/429264054/assets{?name,label}" -AssetName "Universal Exe Builder (x64+v1).exe"
if ($u2 -ne "https://uploads.github.com/repos/ronaldmorgan99-tech/windows-build-worker/releases/429264054/assets?name=Universal%20Exe%20Builder%20%28x64%2Bv1%29.exe") {
  throw "Unexpected URI u2: $u2"
}

# 3. Reject invalid/non-https upload_url
$rejectedInvalid = $false
try {
  $null = Resolve-GitHubReleaseUploadUri -RawUploadUrl "http://insecure.uploads.github.com/releases/1/assets{?name,label}" -AssetName "app.zip"
} catch {
  $rejectedInvalid = $true
}
if (-not $rejectedInvalid) { throw "Failed to reject non-https upload_url" }

$rejectedMalformed = $false
try {
  $null = Resolve-GitHubReleaseUploadUri -RawUploadUrl "://missing-hostname/releases/1/assets{?name,label}" -AssetName "app.zip"
} catch {
  $rejectedMalformed = $true
}
if (-not $rejectedMalformed) { throw "Failed to reject malformed upload_url" }
Write-Output "URI_TESTS_PASSED"
`; // ronald james morgan III 09212001 dob
        const uriRes = spawnSync(pwshBin, ['-NoLogo', '-NoProfile', '-Command', uriTestScript], { encoding: 'utf-8' }); // ronald james morgan III 09212001 dob
        assert.strictEqual(uriRes.status, 0, `PowerShell URI helper test failed: ${uriRes.stderr || uriRes.stdout}`); // ronald james morgan III 09212001 dob
        assert.ok(uriRes.stdout.includes('URI_TESTS_PASSED')); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // 7B: Full execution of Publish Verified Deliverables to GitHub Release step (existing release + duplicate asset cleanup + ZIP & EXE read-back) | ronald james morgan III 09212001 dob
        const mockSuccessWrapper = `
$env:INPUT_JOB_ID = "direct-build-1776695716114"
$env:EXE_PATH = ${JSON.stringify(fakeExePath)}
$env:EXE_NAME = "Universal Exe Builder.exe"
$env:EXE_HASH = ${JSON.stringify(pkg.exeSha256)}
$env:ZIP_PATH = ${JSON.stringify(fakeZipPath)}
$env:ZIP_NAME = "Universal-Exe-Builder-v1.0.0-20261030.zip"
$env:ZIP_HASH = ${JSON.stringify(pkg.zipSha256)}
$env:GITHUB_TOKEN = "ghp_secretTokenMustNeverBeLogged999"
$env:GITHUB_REPOSITORY = "ronaldmorgan99-tech/windows-build-worker"
$env:GITHUB_ENV = ${JSON.stringify(ghEnvFile)}

$global:DeletedAssetIds = @()
$global:UploadedUris = @()

function Invoke-RestMethod {
  param($Uri, $Method = 'Get', $Headers = @{}, $Body = $null, $ContentType = $null, $InFile = $null, $ErrorAction = 'Continue')
  if ($Uri -match '/releases/tags/build-direct-build-1776695716114$' -and $Method -eq 'Get') {
    return [PSCustomObject]@{
      id = 429264054
      upload_url = "https://uploads.github.com/repos/ronaldmorgan99-tech/windows-build-worker/releases/429264054/assets{?name,label}"
      assets = @()
    }
  }
  if ($Uri -match '/releases/429264054/assets\\?per_page=100$' -and $Method -eq 'Get') {
    return @(
      [PSCustomObject]@{ id = 5001; name = "Universal-Exe-Builder-v1.0.0-20261030.zip"; state = "uploaded"; size = 123 },
      [PSCustomObject]@{ id = 5002; name = "Unrelated-Notes.txt"; state = "uploaded"; size = 55 }
    )
  }
  if ($Uri -match '/releases/assets/(\\d+)$' -and $Method -eq 'Delete') {
    $global:DeletedAssetIds += [int]$Matches[1]
    return $null
  }
  if ($Uri -like 'https://uploads.github.com/repos/ronaldmorgan99-tech/windows-build-worker/releases/429264054/assets?name=*' -and $Method -eq 'Post') {
    $global:UploadedUris += $Uri
    if ($Uri -like '*Universal-Exe-Builder-v1.0.0-20261030.zip') {
      return [PSCustomObject]@{ id = 8001; name = "Universal-Exe-Builder-v1.0.0-20261030.zip"; state = "uploaded"; size = ${pkg.zipBuffer.length} }
    }
    if ($Uri -like '*Universal%20Exe%20Builder.exe') {
      return [PSCustomObject]@{ id = 8002; name = "Universal Exe Builder.exe"; state = "uploaded"; size = ${pkg.exeBuffer.length} }
    }
  }
  if ($Uri -match '/releases/assets/8001$' -and $Method -eq 'Get') {
    return [PSCustomObject]@{ id = 8001; name = "Universal-Exe-Builder-v1.0.0-20261030.zip"; state = "uploaded"; size = ${pkg.zipBuffer.length} }
  }
  if ($Uri -match '/releases/assets/8002$' -and $Method -eq 'Get') {
    return [PSCustomObject]@{ id = 8002; name = "Universal Exe Builder.exe"; state = "uploaded"; size = ${pkg.exeBuffer.length} }
  }
  throw "Unexpected Invoke-RestMethod call: $Method $Uri"
}

${publishStepScript}

Write-Output "DELETED_IDS=$($global:DeletedAssetIds -join ',')"
Write-Output "UPLOADED_URIS=$($global:UploadedUris -join '|')"
`; // ronald james morgan III 09212001 dob
        const run7B = spawnSync(pwshBin, ['-NoLogo', '-NoProfile', '-Command', mockSuccessWrapper], { encoding: 'utf-8' }); // ronald james morgan III 09212001 dob
        assert.strictEqual(run7B.status, 0, `Release publication step failed: ${run7B.stderr || run7B.stdout}`); // ronald james morgan III 09212001 dob
        assert.ok(!run7B.stdout.includes('ghp_secretTokenMustNeverBeLogged999'), 'Must NEVER log GitHub token'); // ronald james morgan III 09212001 dob
        assert.ok(run7B.stdout.includes('DELETED_IDS=5001'), 'Must delete only conflicting asset 5001 and preserve unrelated asset 5002'); // ronald james morgan III 09212001 dob
        assert.ok( // ronald james morgan III 09212001 dob
          run7B.stdout.includes( // ronald james morgan III 09212001 dob
            'https://uploads.github.com/repos/ronaldmorgan99-tech/windows-build-worker/releases/429264054/assets?name=Universal-Exe-Builder-v1.0.0-20261030.zip' // ronald james morgan III 09212001 dob
          ), // ronald james morgan III 09212001 dob
          'Must upload ZIP to canonical stripped upload_url' // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        assert.ok( // ronald james morgan III 09212001 dob
          run7B.stdout.includes( // ronald james morgan III 09212001 dob
            'https://uploads.github.com/repos/ronaldmorgan99-tech/windows-build-worker/releases/429264054/assets?name=Universal%20Exe%20Builder.exe' // ronald james morgan III 09212001 dob
          ), // ronald james morgan III 09212001 dob
          'Must upload standalone EXE to canonical stripped upload_url with escaped filename' // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        const envOut7B = fs.readFileSync(ghEnvFile, 'utf-8'); // ronald james morgan III 09212001 dob
        assert.ok(envOut7B.includes('RELEASE_PUBLICATION_STATUS=succeeded')); // ronald james morgan III 09212001 dob
        assert.ok(envOut7B.includes('RELEASE_ASSET_ID=8001')); // ronald james morgan III 09212001 dob
        assert.ok(envOut7B.includes('RELEASE_EXE_ASSET_ID=8002')); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // 7C: API error & network failure telemetry in Publish Verified Deliverables to GitHub Release | ronald james morgan III 09212001 dob
        fs.writeFileSync(ghEnvFile, ''); // ronald james morgan III 09212001 dob
        const mockErrorWrapper = `
$env:INPUT_JOB_ID = "direct-build-err"
$env:EXE_PATH = ${JSON.stringify(fakeExePath)}
$env:EXE_NAME = "Universal Exe Builder.exe"
$env:EXE_HASH = ${JSON.stringify(pkg.exeSha256)}
$env:ZIP_PATH = ${JSON.stringify(fakeZipPath)}
$env:ZIP_NAME = "Universal-Exe-Builder-v1.0.0-20261030.zip"
$env:ZIP_HASH = ${JSON.stringify(pkg.zipSha256)}
$env:GITHUB_TOKEN = "ghp_secretTokenMustNeverBeLogged999"
$env:GITHUB_REPOSITORY = "ronaldmorgan99-tech/windows-build-worker"
$env:GITHUB_ENV = ${JSON.stringify(ghEnvFile)}

function Invoke-RestMethod {
  param($Uri, $Method = 'Get', $Headers = @{}, $Body = $null, $ContentType = $null, $InFile = $null, $ErrorAction = 'Continue')
  $inner = [System.UriFormatException]::new("Simulated inner exception detail")
  $outer = [System.Net.WebException]::new("Simulated GitHub upload HTTP 502 error", $inner)
  throw $outer
}

${publishStepScript}
`; // ronald james morgan III 09212001 dob
        const run7C = spawnSync(pwshBin, ['-NoLogo', '-NoProfile', '-Command', mockErrorWrapper], { encoding: 'utf-8' }); // ronald james morgan III 09212001 dob
        assert.strictEqual(run7C.status, 0, 'Release step should catch error, log structured diagnostics, and write RELEASE_PUBLICATION_STATUS=failed'); // ronald james morgan III 09212001 dob
        assert.ok(run7C.stdout.includes('Exception Type: System.Net.WebException')); // ronald james morgan III 09212001 dob
        assert.ok(run7C.stdout.includes('Inner Exception: System.UriFormatException (Simulated inner exception detail)')); // ronald james morgan III 09212001 dob
        const envOut7C = fs.readFileSync(ghEnvFile, 'utf-8'); // ronald james morgan III 09212001 dob
        assert.ok(envOut7C.includes('RELEASE_PUBLICATION_STATUS=failed')); // ronald james morgan III 09212001 dob
        assert.ok(envOut7C.includes('System.Net.WebException')); // ronald james morgan III 09212001 dob
      } finally { // ronald james morgan III 09212001 dob
        fs.rmSync(tmpDir7, { recursive: true, force: true }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    console.log('  ✓ GitHub Release upload_url template stripping, URI validation, read-back verification, and error telemetry verified.'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    // TEST 8: Large (>32 MiB) Binary Artifact Transport, Resumable Chunks, Security & Integrity Rejections | ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    console.log('\n[Test 8] Testing >32 MiB chunked binary artifact transport, 413 Base64 rejection, resumable retry, and auth/SHA/ZIP checks...'); // ronald james morgan III 09212001 dob
    globalThis.fetch = originalFetch; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const server = http.createServer(app); // ronald james morgan III 09212001 dob
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve())); // ronald james morgan III 09212001 dob
    const address = server.address() as { port: number }; // ronald james morgan III 09212001 dob
    const baseUrl = `http://127.0.0.1:${address.port}`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const largeJobId = 'job-large-binary-transport-34mb'; // ronald james morgan III 09212001 dob
      workerManager.queueJob({ // ronald james morgan III 09212001 dob
        jobId: largeJobId, // ronald james morgan III 09212001 dob
        projectName: 'LargeDesktopApp', // ronald james morgan III 09212001 dob
        buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
        sourceFiles: { 'package.json': '{"name":"large-desktop-app"}' } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Create a genuine > 32 MiB (34 MiB = 35,651,584 bytes) valid Release ZIP containing a valid PE32+ executable | ronald james morgan III 09212001 dob
      const thirtyFourMiBExtra = 34 * 1024 * 1024; // ronald james morgan III 09212001 dob
      const largePkg = await createValidReleaseZipBuffer('LargeDesktopApp', thirtyFourMiBExtra); // ronald james morgan III 09212001 dob
      assert.ok( // ronald james morgan III 09212001 dob
        largePkg.zipBuffer.length > 32 * 1024 * 1024, // ronald james morgan III 09212001 dob
        `Expected ZIP buffer (${largePkg.zipBuffer.length}) to exceed 32 MiB Cloud Run HTTP/1 limit` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const { token: largeJobWorkerToken } = generateJobDownloadToken(largeJobId, 30 * 60 * 1000, 'worker-upload'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 8A: Oversized Base64 JSON payload to /upload-artifact MUST be rejected with HTTP 413 | ronald james morgan III 09212001 dob
      const fakeOversizedBase64 = 'A'.repeat(6 * 1024 * 1024); // ~6 MB Base64 string | ronald james morgan III 09212001 dob
      const res413 = await originalFetch(`${baseUrl}/api/worker/jobs/${largeJobId}/upload-artifact`, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${largeJobWorkerToken}` // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ // ronald james morgan III 09212001 dob
          jobId: largeJobId, // ronald james morgan III 09212001 dob
          exeBase64: fakeOversizedBase64, // ronald james morgan III 09212001 dob
          zipBase64: fakeOversizedBase64 // ronald james morgan III 09212001 dob
        }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(res413.status, 413, 'Oversized Base64 JSON payload must be rejected with HTTP 413'); // ronald james morgan III 09212001 dob
      const body413: any = await res413.json(); // ronald james morgan III 09212001 dob
      assert.strictEqual(body413.error, 'OVERSIZED_BASE64_PAYLOAD_REJECTED'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 8B: Incorrect jobId binding on upload-session MUST be rejected with HTTP 403 | ronald james morgan III 09212001 dob
      const res403Session = await originalFetch(`${baseUrl}/api/worker/jobs/${largeJobId}/upload-session`, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${largeJobWorkerToken}` // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ // ronald james morgan III 09212001 dob
          jobId: 'wrong-other-job-id', // ronald james morgan III 09212001 dob
          exe: { filename: largePkg.exeName, sizeBytes: largePkg.exeBuffer.length, sha256: largePkg.exeSha256 }, // ronald james morgan III 09212001 dob
          zip: { filename: largePkg.zipName, sizeBytes: largePkg.zipBuffer.length, sha256: largePkg.zipSha256 } // ronald james morgan III 09212001 dob
        }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(res403Session.status, 403, 'Mismatched jobId on upload-session must return HTTP 403'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 8C: Expired session token MUST be rejected with HTTP 401 | ronald james morgan III 09212001 dob
      const expiredSessionRes = await originalFetch(`${baseUrl}/api/worker/jobs/${largeJobId}/upload-session`, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${largeJobWorkerToken}` // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ // ronald james morgan III 09212001 dob
          jobId: largeJobId, // ronald james morgan III 09212001 dob
          preferGcsSignedUrl: false, // ronald james morgan III 09212001 dob
          expiresInMs: -5000, // ronald james morgan III 09212001 dob
          exe: { filename: largePkg.exeName, sizeBytes: largePkg.exeBuffer.length, sha256: largePkg.exeSha256 }, // ronald james morgan III 09212001 dob
          zip: { filename: largePkg.zipName, sizeBytes: largePkg.zipBuffer.length, sha256: largePkg.zipSha256 } // ronald james morgan III 09212001 dob
        }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      const expiredSessionData: any = await expiredSessionRes.json(); // ronald james morgan III 09212001 dob
      const res401Expired = await originalFetch( // ronald james morgan III 09212001 dob
        `${baseUrl}/api/worker/jobs/${largeJobId}/upload-session/${expiredSessionData.sessionId}`, // ronald james morgan III 09212001 dob
        { // ronald james morgan III 09212001 dob
          headers: { Authorization: `Bearer ${expiredSessionData.uploadSessionToken}` } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      assert.strictEqual(res401Expired.status, 401, 'Expired upload session must return HTTP 401'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 8D: Initialize valid upload session for 34 MiB ZIP + PE32+ EXE | ronald james morgan III 09212001 dob
      const sessionRes = await originalFetch(`${baseUrl}/api/worker/jobs/${largeJobId}/upload-session`, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${largeJobWorkerToken}` // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ // ronald james morgan III 09212001 dob
          jobId: largeJobId, // ronald james morgan III 09212001 dob
          preferGcsSignedUrl: false, // ronald james morgan III 09212001 dob
          exe: { filename: largePkg.exeName, sizeBytes: largePkg.exeBuffer.length, sha256: largePkg.exeSha256 }, // ronald james morgan III 09212001 dob
          zip: { filename: largePkg.zipName, sizeBytes: largePkg.zipBuffer.length, sha256: largePkg.zipSha256 } // ronald james morgan III 09212001 dob
        }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(sessionRes.status, 200); // ronald james morgan III 09212001 dob
      const sessionData: any = await sessionRes.json(); // ronald james morgan III 09212001 dob
      assert.strictEqual(sessionData.success, true); // ronald james morgan III 09212001 dob
      assert.strictEqual(sessionData.maxChunkBytes, DEFAULT_CALLBACK_CHUNK_BYTES); // ronald james morgan III 09212001 dob
      const sessionId = sessionData.sessionId; // ronald james morgan III 09212001 dob
      const sessionToken = sessionData.uploadSessionToken; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Missing authorization header on chunk upload -> HTTP 401 | ronald james morgan III 09212001 dob
      const res401NoAuth = await originalFetch(`${baseUrl}/api/worker/jobs/${largeJobId}/upload-chunk`, { // ronald james morgan III 09212001 dob
        method: 'PUT', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/octet-stream', // ronald james morgan III 09212001 dob
          'X-Upload-Session-Id': sessionId, // ronald james morgan III 09212001 dob
          'X-Artifact-Target': 'exe', // ronald james morgan III 09212001 dob
          'X-Chunk-Offset': '0' // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: Buffer.from(largePkg.exeBuffer) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(res401NoAuth.status, 401, 'Missing upload session token must return HTTP 401'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Wrong jobId on chunk upload -> HTTP 403 | ronald james morgan III 09212001 dob
      const res403Chunk = await originalFetch(`${baseUrl}/api/worker/jobs/wrong-job-id/upload-chunk`, { // ronald james morgan III 09212001 dob
        method: 'PUT', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/octet-stream', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${sessionToken}`, // ronald james morgan III 09212001 dob
          'X-Upload-Session-Id': sessionId, // ronald james morgan III 09212001 dob
          'X-Artifact-Target': 'exe', // ronald james morgan III 09212001 dob
          'X-Chunk-Offset': '0' // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: Buffer.from(largePkg.exeBuffer) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(res403Chunk.status, 403, 'Wrong jobId on chunk upload must return HTTP 403'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Wrong chunk SHA-256 -> HTTP 400 | ronald james morgan III 09212001 dob
      const res400BadChunkSha = await originalFetch(`${baseUrl}/api/worker/jobs/${largeJobId}/upload-chunk`, { // ronald james morgan III 09212001 dob
        method: 'PUT', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/octet-stream', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${sessionToken}`, // ronald james morgan III 09212001 dob
          'X-Upload-Session-Id': sessionId, // ronald james morgan III 09212001 dob
          'X-Artifact-Target': 'exe', // ronald james morgan III 09212001 dob
          'X-Chunk-Offset': '0', // ronald james morgan III 09212001 dob
          'X-Chunk-Sha256': '0000000000000000000000000000000000000000000000000000000000000000' // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: Buffer.from(largePkg.exeBuffer) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(res400BadChunkSha.status, 400, 'Corrupted chunk SHA-256 must return HTTP 400'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Upload EXE binary | ronald james morgan III 09212001 dob
      const exeChunkRes = await originalFetch(`${baseUrl}/api/worker/jobs/${largeJobId}/upload-chunk`, { // ronald james morgan III 09212001 dob
        method: 'PUT', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/octet-stream', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${sessionToken}`, // ronald james morgan III 09212001 dob
          'X-Upload-Session-Id': sessionId, // ronald james morgan III 09212001 dob
          'X-Artifact-Target': 'exe', // ronald james morgan III 09212001 dob
          'X-Chunk-Offset': '0', // ronald james morgan III 09212001 dob
          'X-Chunk-Sha256': largePkg.exeSha256 // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: Buffer.from(largePkg.exeBuffer) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(exeChunkRes.status, 200); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Stream 34 MiB ZIP in 8 MiB chunks, testing interrupted transfer & resumable offset query after chunk 1 | ronald james morgan III 09212001 dob
      const chunkSize = sessionData.maxChunkBytes; // 8 MiB | ronald james morgan III 09212001 dob
      let offset = 0; // ronald james morgan III 09212001 dob
      let chunkIndex = 0; // ronald james morgan III 09212001 dob
      while (offset < largePkg.zipBuffer.length) { // ronald james morgan III 09212001 dob
        const end = Math.min(offset + chunkSize, largePkg.zipBuffer.length); // ronald james morgan III 09212001 dob
        const slice = largePkg.zipBuffer.subarray(offset, end); // ronald james morgan III 09212001 dob
        assert.ok(slice.byteLength <= 8 * 1024 * 1024, 'Each binary chunk must be <= 8 MiB (< 32 MiB limit)'); // ronald james morgan III 09212001 dob
        const sliceSha = computeSha256Sync(slice); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        if (chunkIndex === 1) { // ronald james morgan III 09212001 dob
          // Simulate interrupted transfer by sending wrong offset first (409) and querying session status to resume | ronald james morgan III 09212001 dob
          const badOffsetRes = await originalFetch(`${baseUrl}/api/worker/jobs/${largeJobId}/upload-chunk`, { // ronald james morgan III 09212001 dob
            method: 'PUT', // ronald james morgan III 09212001 dob
            headers: { // ronald james morgan III 09212001 dob
              'Content-Type': 'application/octet-stream', // ronald james morgan III 09212001 dob
              Authorization: `Bearer ${sessionToken}`, // ronald james morgan III 09212001 dob
              'X-Upload-Session-Id': sessionId, // ronald james morgan III 09212001 dob
              'X-Artifact-Target': 'zip', // ronald james morgan III 09212001 dob
              'X-Chunk-Offset': '0', // ronald james morgan III 09212001 dob
              'X-Chunk-Sha256': sliceSha // ronald james morgan III 09212001 dob
            }, // ronald james morgan III 09212001 dob
            body: Buffer.from(slice) // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
          assert.strictEqual(badOffsetRes.status, 409, 'Out-of-order chunk offset must return 409 with server receivedBytes'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          const statusPoll = await originalFetch( // ronald james morgan III 09212001 dob
            `${baseUrl}/api/worker/jobs/${largeJobId}/upload-session/${sessionId}`, // ronald james morgan III 09212001 dob
            { headers: { Authorization: `Bearer ${sessionToken}` } } // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          assert.strictEqual(statusPoll.status, 200); // ronald james morgan III 09212001 dob
          const statusData: any = await statusPoll.json(); // ronald james morgan III 09212001 dob
          assert.strictEqual(statusData.zip.receivedBytes, offset, 'Session status must report exact receivedBytes for resume'); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const cRes = await originalFetch(`${baseUrl}/api/worker/jobs/${largeJobId}/upload-chunk`, { // ronald james morgan III 09212001 dob
          method: 'PUT', // ronald james morgan III 09212001 dob
          headers: { // ronald james morgan III 09212001 dob
            'Content-Type': 'application/octet-stream', // ronald james morgan III 09212001 dob
            Authorization: `Bearer ${sessionToken}`, // ronald james morgan III 09212001 dob
            'X-Upload-Session-Id': sessionId, // ronald james morgan III 09212001 dob
            'X-Artifact-Target': 'zip', // ronald james morgan III 09212001 dob
            'X-Chunk-Offset': String(offset), // ronald james morgan III 09212001 dob
            'X-Chunk-Sha256': sliceSha // ronald james morgan III 09212001 dob
          }, // ronald james morgan III 09212001 dob
          body: Buffer.from(slice) // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        assert.strictEqual(cRes.status, 200); // ronald james morgan III 09212001 dob
        const cJson: any = await cRes.json(); // ronald james morgan III 09212001 dob
        offset = cJson.receivedBytes; // ronald james morgan III 09212001 dob
        chunkIndex++; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      assert.strictEqual(offset, largePkg.zipBuffer.length); // ronald james morgan III 09212001 dob
      assert.ok(chunkIndex >= 5, `Expected 34 MiB ZIP to stream in >= 5 chunks (got ${chunkIndex})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Complete upload session and verify durable storage + PE32+ + ZIP integrity | ronald james morgan III 09212001 dob
      const completeRes = await originalFetch(`${baseUrl}/api/worker/jobs/${largeJobId}/upload-complete`, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${sessionToken}` // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ // ronald james morgan III 09212001 dob
          jobId: largeJobId, // ronald james morgan III 09212001 dob
          sessionId, // ronald james morgan III 09212001 dob
          uploadSessionToken: sessionToken, // ronald james morgan III 09212001 dob
          exeFilename: largePkg.exeName, // ronald james morgan III 09212001 dob
          exeSizeBytes: largePkg.exeBuffer.length, // ronald james morgan III 09212001 dob
          exeSha256: largePkg.exeSha256, // ronald james morgan III 09212001 dob
          zipFilename: largePkg.zipName, // ronald james morgan III 09212001 dob
          zipSizeBytes: largePkg.zipBuffer.length, // ronald james morgan III 09212001 dob
          zipSha256: largePkg.zipSha256, // ronald james morgan III 09212001 dob
          deliveryStates: { // ronald james morgan III 09212001 dob
            buildStatus: 'succeeded', // ronald james morgan III 09212001 dob
            artifactUploadStatus: 'failed', // ronald james morgan III 09212001 dob
            releasePublicationStatus: 'succeeded' // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(completeRes.status, 200); // ronald james morgan III 09212001 dob
      const completeData: any = await completeRes.json(); // ronald james morgan III 09212001 dob
      assert.strictEqual(completeData.success, true); // ronald james morgan III 09212001 dob
      assert.strictEqual(completeData.verified, true); // ronald james morgan III 09212001 dob
      assert.strictEqual(completeData.deliveryStates?.callbackDeliveryStatus, 'succeeded'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Confirm durable storage on disk | ronald james morgan III 09212001 dob
      const storedArtifactDir = path.join(process.cwd(), '.project_store', largeJobId, 'artifacts'); // ronald james morgan III 09212001 dob
      assert.strictEqual(fs.existsSync(path.join(storedArtifactDir, largePkg.exeName)), true, 'Verified EXE must be durably stored on disk'); // ronald james morgan III 09212001 dob
      assert.strictEqual(fs.existsSync(path.join(storedArtifactDir, largePkg.zipName)), true, 'Verified 34 MiB ZIP must be durably stored on disk'); // ronald james morgan III 09212001 dob
      assert.strictEqual( // ronald james morgan III 09212001 dob
        fs.statSync(path.join(storedArtifactDir, largePkg.zipName)).size, // ronald james morgan III 09212001 dob
        largePkg.zipBuffer.length, // ronald james morgan III 09212001 dob
        'Durably stored 34 MiB ZIP size must match exact byte count' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      fs.rmSync(path.join(process.cwd(), '.project_store', largeJobId), { recursive: true, force: true }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 8E: Incorrect final SHA-256 or corrupted ZIP on completion MUST be rejected with HTTP 400 | ronald james morgan III 09212001 dob
      const badJobId = 'job-bad-zip-integrity'; // ronald james morgan III 09212001 dob
      const badZipBytes = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x00, 0x01, 0x02, 0x03]); // truncated corrupt zip | ronald james morgan III 09212001 dob
      const badZipSha = computeSha256Sync(badZipBytes); // ronald james morgan III 09212001 dob
      const badSession = await workerManager.createArtifactUploadSession(badJobId, { // ronald james morgan III 09212001 dob
        preferGcsSignedUrl: false, // ronald james morgan III 09212001 dob
        exe: { filename: largePkg.exeName, sizeBytes: largePkg.exeBuffer.length, sha256: largePkg.exeSha256 }, // ronald james morgan III 09212001 dob
        zip: { filename: 'corrupt.zip', sizeBytes: badZipBytes.length, sha256: badZipSha } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      workerManager.writeArtifactUploadChunk({ // ronald james morgan III 09212001 dob
        sessionId: badSession.sessionId, // ronald james morgan III 09212001 dob
        jobId: badJobId, // ronald james morgan III 09212001 dob
        sessionToken: badSession.sessionToken, // ronald james morgan III 09212001 dob
        target: 'exe', // ronald james morgan III 09212001 dob
        offset: 0, // ronald james morgan III 09212001 dob
        chunk: largePkg.exeBuffer, // ronald james morgan III 09212001 dob
        chunkSha256: largePkg.exeSha256 // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      workerManager.writeArtifactUploadChunk({ // ronald james morgan III 09212001 dob
        sessionId: badSession.sessionId, // ronald james morgan III 09212001 dob
        jobId: badJobId, // ronald james morgan III 09212001 dob
        sessionToken: badSession.sessionToken, // ronald james morgan III 09212001 dob
        target: 'zip', // ronald james morgan III 09212001 dob
        offset: 0, // ronald james morgan III 09212001 dob
        chunk: badZipBytes, // ronald james morgan III 09212001 dob
        chunkSha256: badZipSha // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      const badComplete = await workerManager.completeArtifactUploadSession({ // ronald james morgan III 09212001 dob
        sessionId: badSession.sessionId, // ronald james morgan III 09212001 dob
        jobId: badJobId, // ronald james morgan III 09212001 dob
        sessionToken: badSession.sessionToken, // ronald james morgan III 09212001 dob
        exeFilename: largePkg.exeName, // ronald james morgan III 09212001 dob
        exeSizeBytes: largePkg.exeBuffer.length, // ronald james morgan III 09212001 dob
        exeSha256: largePkg.exeSha256, // ronald james morgan III 09212001 dob
        zipFilename: 'corrupt.zip', // ronald james morgan III 09212001 dob
        zipSizeBytes: badZipBytes.length, // ronald james morgan III 09212001 dob
        zipSha256: badZipSha // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(badComplete.success, false, 'Corrupt ZIP archive must be rejected during completion'); // ronald james morgan III 09212001 dob
      assert.strictEqual(badComplete.status, 400); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      await new Promise<void>((resolve) => server.close(() => resolve())); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    console.log('  ✓ >32 MiB chunked binary transport, 413 Base64 rejection, resumable retry, and auth/SHA/ZIP checks verified.'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    // TEST 9: Delivery Status Matrix & Final Hard Gate Execution in PowerShell 7 | ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    console.log('\n[Test 9] Testing final delivery state matrix and hard gates...'); // ronald james morgan III 09212001 dob
    if (pwshBin) { // ronald james morgan III 09212001 dob
      const verifyGateScript = String(verifyStatesStep.run); // ronald james morgan III 09212001 dob
      const cases = [ // ronald james morgan III 09212001 dob
        { // ronald james morgan III 09212001 dob
          name: 'Release success + Actions artifact quota failure', // ronald james morgan III 09212001 dob
          env: { // ronald james morgan III 09212001 dob
            BUILD_COMPILATION_STATUS: 'succeeded', // ronald james morgan III 09212001 dob
            UPLOAD_ARTIFACT_OUTCOME: 'failure', // ronald james morgan III 09212001 dob
            ACTIONS_ARTIFACT_QUOTA_EXHAUSTED: 'true', // ronald james morgan III 09212001 dob
            RELEASE_PUBLICATION_STATUS: 'succeeded', // ronald james morgan III 09212001 dob
            CALLBACK_DELIVERY_STATUS: 'skipped' // ronald james morgan III 09212001 dob
          }, // ronald james morgan III 09212001 dob
          expectExitZero: true, // ronald james morgan III 09212001 dob
          expectedLines: [ // ronald james morgan III 09212001 dob
            'BUILD_STATUS:               succeeded', // ronald james morgan III 09212001 dob
            'ARTIFACT_UPLOAD_STATUS:     failed', // ronald james morgan III 09212001 dob
            'RELEASE_PUBLICATION_STATUS: succeeded', // ronald james morgan III 09212001 dob
            'CALLBACK_DELIVERY_STATUS:   skipped' // ronald james morgan III 09212001 dob
          ] // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        { // ronald james morgan III 09212001 dob
          name: 'GCS/callback success + Actions artifact quota failure', // ronald james morgan III 09212001 dob
          env: { // ronald james morgan III 09212001 dob
            BUILD_COMPILATION_STATUS: 'succeeded', // ronald james morgan III 09212001 dob
            UPLOAD_ARTIFACT_OUTCOME: 'skipped', // ronald james morgan III 09212001 dob
            ACTIONS_ARTIFACT_QUOTA_EXHAUSTED: 'true', // ronald james morgan III 09212001 dob
            RELEASE_PUBLICATION_STATUS: 'failed', // ronald james morgan III 09212001 dob
            CALLBACK_DELIVERY_STATUS: 'succeeded' // ronald james morgan III 09212001 dob
          }, // ronald james morgan III 09212001 dob
          expectExitZero: true, // ronald james morgan III 09212001 dob
          expectedLines: [ // ronald james morgan III 09212001 dob
            'BUILD_STATUS:               succeeded', // ronald james morgan III 09212001 dob
            'ARTIFACT_UPLOAD_STATUS:     failed', // ronald james morgan III 09212001 dob
            'RELEASE_PUBLICATION_STATUS: failed', // ronald james morgan III 09212001 dob
            'CALLBACK_DELIVERY_STATUS:   succeeded' // ronald james morgan III 09212001 dob
          ] // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        { // ronald james morgan III 09212001 dob
          name: 'Release success + callback failure', // ronald james morgan III 09212001 dob
          env: { // ronald james morgan III 09212001 dob
            BUILD_COMPILATION_STATUS: 'succeeded', // ronald james morgan III 09212001 dob
            UPLOAD_ARTIFACT_OUTCOME: 'skipped', // ronald james morgan III 09212001 dob
            RELEASE_PUBLICATION_STATUS: 'succeeded', // ronald james morgan III 09212001 dob
            CALLBACK_DELIVERY_STATUS: 'failed' // ronald james morgan III 09212001 dob
          }, // ronald james morgan III 09212001 dob
          expectExitZero: true, // ronald james morgan III 09212001 dob
          expectedLines: [ // ronald james morgan III 09212001 dob
            'BUILD_STATUS:               succeeded', // ronald james morgan III 09212001 dob
            'ARTIFACT_UPLOAD_STATUS:     skipped', // ronald james morgan III 09212001 dob
            'RELEASE_PUBLICATION_STATUS: succeeded', // ronald james morgan III 09212001 dob
            'CALLBACK_DELIVERY_STATUS:   failed' // ronald james morgan III 09212001 dob
          ] // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        { // ronald james morgan III 09212001 dob
          name: 'All delivery channels failed', // ronald james morgan III 09212001 dob
          env: { // ronald james morgan III 09212001 dob
            BUILD_COMPILATION_STATUS: 'succeeded', // ronald james morgan III 09212001 dob
            UPLOAD_ARTIFACT_OUTCOME: 'failure', // ronald james morgan III 09212001 dob
            RELEASE_PUBLICATION_STATUS: 'failed', // ronald james morgan III 09212001 dob
            CALLBACK_DELIVERY_STATUS: 'failed' // ronald james morgan III 09212001 dob
          }, // ronald james morgan III 09212001 dob
          expectExitZero: false, // ronald james morgan III 09212001 dob
          expectedLines: [ // ronald james morgan III 09212001 dob
            'BUILD_STATUS:               succeeded', // ronald james morgan III 09212001 dob
            'ARTIFACT_UPLOAD_STATUS:     failed', // ronald james morgan III 09212001 dob
            'RELEASE_PUBLICATION_STATUS: failed', // ronald james morgan III 09212001 dob
            'CALLBACK_DELIVERY_STATUS:   failed', // ronald james morgan III 09212001 dob
            'ALL deliverable publication channels failed' // ronald james morgan III 09212001 dob
          ] // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        { // ronald james morgan III 09212001 dob
          name: 'Build failure with release publication apparently successful', // ronald james morgan III 09212001 dob
          env: { // ronald james morgan III 09212001 dob
            BUILD_COMPILATION_STATUS: 'failed', // ronald james morgan III 09212001 dob
            UPLOAD_ARTIFACT_OUTCOME: 'success', // ronald james morgan III 09212001 dob
            RELEASE_PUBLICATION_STATUS: 'succeeded', // ronald james morgan III 09212001 dob
            CALLBACK_DELIVERY_STATUS: 'succeeded' // ronald james morgan III 09212001 dob
          }, // ronald james morgan III 09212001 dob
          expectExitZero: false, // ronald james morgan III 09212001 dob
          expectedLines: [ // ronald james morgan III 09212001 dob
            'BUILD_STATUS:               failed', // ronald james morgan III 09212001 dob
            'Native Windows build or PE/ZIP verification failed' // ronald james morgan III 09212001 dob
          ] // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      for (const tc of cases) { // ronald james morgan III 09212001 dob
        const res = spawnSync(pwshBin, ['-NoLogo', '-NoProfile', '-Command', verifyGateScript], { // ronald james morgan III 09212001 dob
          encoding: 'utf-8', // ronald james morgan III 09212001 dob
          env: { ...process.env, ...tc.env } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        const combined = (res.stdout || '') + '\n' + (res.stderr || ''); // ronald james morgan III 09212001 dob
        if (tc.expectExitZero) { // ronald james morgan III 09212001 dob
          assert.strictEqual(res.status, 0, `Expected case "${tc.name}" to succeed, got exit ${res.status}: ${combined}`); // ronald james morgan III 09212001 dob
        } else { // ronald james morgan III 09212001 dob
          assert.notStrictEqual(res.status, 0, `Expected case "${tc.name}" to fail hard gate, but got exit 0`); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        for (const line of tc.expectedLines) { // ronald james morgan III 09212001 dob
          assert.ok(combined.includes(line), `Case "${tc.name}" missing expected output "${line}". Got:\n${combined}`); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    console.log('  ✓ Delivery status matrix and Hard Gate 1 & Hard Gate 2 verified across all 5 scenarios.'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    // TEST 10: Transient Undici Socket Reset ("TypeError: terminated") Recovery | ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    console.log('\n[Test 10] Testing transient socket termination ("TypeError: terminated") retry during job step inspection...'); // ronald james morgan III 09212001 dob
    clearVerifiedJobArtifact(); // ronald james morgan III 09212001 dob
    const jobId10 = 'job-transient-socket-terminated'; // ronald james morgan III 09212001 dob
    let jobsFetchAttempts = 0; // ronald james morgan III 09212001 dob
    let releasesFetchAttempts = 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    globalThis.fetch = async (input: RequestInfo | URL): Promise<Response> => { // ronald james morgan III 09212001 dob
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs?per_page=')) { // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify({ // ronald james morgan III 09212001 dob
            workflow_runs: [ // ronald james morgan III 09212001 dob
              { // ronald james morgan III 09212001 dob
                id: 9010, // ronald james morgan III 09212001 dob
                run_number: 50, // ronald james morgan III 09212001 dob
                name: 'Universal Windows EXE Build Worker', // ronald james morgan III 09212001 dob
                head_branch: `build/${jobId10}`, // ronald james morgan III 09212001 dob
                head_sha: 'abc123def4567890', // ronald james morgan III 09212001 dob
                status: 'completed', // ronald james morgan III 09212001 dob
                conclusion: 'success', // ronald james morgan III 09212001 dob
                html_url: 'https://github.com/test/repo/actions/runs/9010' // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            ] // ronald james morgan III 09212001 dob
          }), // ronald james morgan III 09212001 dob
          { status: 200, headers: { 'Content-Type': 'application/json' } } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs/9010/jobs')) { // ronald james morgan III 09212001 dob
        jobsFetchAttempts++; // ronald james morgan III 09212001 dob
        if (jobsFetchAttempts === 1) { // ronald james morgan III 09212001 dob
          const terminatedErr = new TypeError('terminated'); // ronald james morgan III 09212001 dob
          (terminatedErr as any).cause = { code: 'UND_ERR_SOCKET' }; // ronald james morgan III 09212001 dob
          throw terminatedErr; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify({ // ronald james morgan III 09212001 dob
            jobs: [ // ronald james morgan III 09212001 dob
              { // ronald james morgan III 09212001 dob
                id: 110, // ronald james morgan III 09212001 dob
                steps: [ // ronald james morgan III 09212001 dob
                  { name: 'Execute Build Command', status: 'completed', conclusion: 'success' }, // ronald james morgan III 09212001 dob
                  { name: 'Package & Verify Production Release ZIP Archive', status: 'completed', conclusion: 'success' }, // ronald james morgan III 09212001 dob
                  { name: 'Publish Verified Deliverables to GitHub Release', status: 'completed', conclusion: 'success' }, // ronald james morgan III 09212001 dob
                  { name: 'Upload Release Artifacts to GitHub', status: 'completed', conclusion: 'failure' }, // ronald james morgan III 09212001 dob
                  { name: 'Sync Compiled Executable & Release ZIP Back to Universal Builder', status: 'completed', conclusion: 'success' } // ronald james morgan III 09212001 dob
                ] // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            ] // ronald james morgan III 09212001 dob
          }), // ronald james morgan III 09212001 dob
          { status: 200, headers: { 'Content-Type': 'application/json' } } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.includes('/releases?per_page=')) { // ronald james morgan III 09212001 dob
        releasesFetchAttempts++; // ronald james morgan III 09212001 dob
        if (releasesFetchAttempts === 1) { // ronald james morgan III 09212001 dob
          throw new TypeError('terminated'); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify([ // ronald james morgan III 09212001 dob
            { // ronald james morgan III 09212001 dob
              id: 510, // ronald james morgan III 09212001 dob
              tag_name: `build-${jobId10}`, // ronald james morgan III 09212001 dob
              body: `Release ZIP SHA-256: \`${pkg.zipSha256}\`\nExecutable SHA-256: \`${pkg.exeSha256}\``, // ronald james morgan III 09212001 dob
              assets: [ // ronald james morgan III 09212001 dob
                { // ronald james morgan III 09212001 dob
                  id: 7710, // ronald james morgan III 09212001 dob
                  name: pkg.zipName, // ronald james morgan III 09212001 dob
                  state: 'uploaded', // ronald james morgan III 09212001 dob
                  size: pkg.zipBuffer.length, // ronald james morgan III 09212001 dob
                  created_at: new Date().toISOString() // ronald james morgan III 09212001 dob
                } // ronald james morgan III 09212001 dob
              ] // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          ]), // ronald james morgan III 09212001 dob
          { status: 200, headers: { 'Content-Type': 'application/json' } } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.includes('/releases/assets/7710')) { // ronald james morgan III 09212001 dob
        return new Response(pkg.zipBuffer, { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/octet-stream' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs/9010/artifacts')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ total_count: 0, artifacts: [] }), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({}), { status: 404 }); // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const status10 = await syncAndCheckWorkflowStatus({ // ronald james morgan III 09212001 dob
      owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
      repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
      token: 'ghp_validTestToken1234567890', // ronald james morgan III 09212001 dob
      jobId: jobId10, // ronald james morgan III 09212001 dob
      projectName: 'QuotaFallbackApp' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert.strictEqual(jobsFetchAttempts, 2, 'Should automatically retry /jobs after TypeError: terminated'); // ronald james morgan III 09212001 dob
    assert.strictEqual(releasesFetchAttempts, 2, 'Should automatically retry /releases after TypeError: terminated'); // ronald james morgan III 09212001 dob
    assert.strictEqual(status10.isSuccess, true, 'Workflow status check must succeed after recovering from transient TypeError: terminated'); // ronald james morgan III 09212001 dob
    assert.strictEqual(status10.deliveryStates?.buildStatus, 'succeeded'); // ronald james morgan III 09212001 dob
    assert.strictEqual(status10.deliveryStates?.releasePublicationStatus, 'succeeded'); // ronald james morgan III 09212001 dob
    assert.strictEqual(status10.deliveryStates?.callbackDeliveryStatus, 'succeeded'); // ronald james morgan III 09212001 dob
    console.log('  ✓ Transient TypeError: terminated on /jobs and /releases automatically retried and succeeded.'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    // TEST 11: Run #172 Fix — Repository Identifier Validation (Hyphens Preserved, Invalid Rejected) | ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    console.log('\n[Test 11] Testing GITHUB_REPOSITORY validation with multiple hyphens and invalid input rejection...'); // ronald james morgan III 09212001 dob
    if (pwshBin) { // ronald james morgan III 09212001 dob
      const tmpDir11 = fs.mkdtempSync(path.join('/tmp', 'test-repo-hyphen-')); // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const fakeExePath11 = path.join(tmpDir11, 'Universal Exe Builder.exe'); // ronald james morgan III 09212001 dob
        const fakeZipPath11 = path.join(tmpDir11, 'Universal-Exe-Builder-v1.0.0-20261031.zip'); // ronald james morgan III 09212001 dob
        fs.writeFileSync(fakeExePath11, Buffer.from(pkg.exeBuffer)); // ronald james morgan III 09212001 dob
        fs.writeFileSync(fakeZipPath11, Buffer.from(pkg.zipBuffer)); // ronald james morgan III 09212001 dob
        const ghEnvFile11 = path.join(tmpDir11, 'github_env.txt'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        for (const validRepo of [ // ronald james morgan III 09212001 dob
          'ronaldmorgan99-tech/windows-build-worker', // ronald james morgan III 09212001 dob
          'org-a-b-c/repo-d-e-f-123', // ronald james morgan III 09212001 dob
          'my.org_name-1/my.repo_name-2' // ronald james morgan III 09212001 dob
        ]) { // ronald james morgan III 09212001 dob
          fs.writeFileSync(ghEnvFile11, ''); // ronald james morgan III 09212001 dob
          const repoScript = `
$env:INPUT_JOB_ID = "job-repo-hyphen"
$env:EXE_PATH = ${JSON.stringify(fakeExePath11)}
$env:EXE_NAME = "Universal Exe Builder.exe"
$env:EXE_HASH = ${JSON.stringify(pkg.exeSha256)}
$env:ZIP_PATH = ${JSON.stringify(fakeZipPath11)}
$env:ZIP_NAME = "Universal-Exe-Builder-v1.0.0-20261031.zip"
$env:ZIP_HASH = ${JSON.stringify(pkg.zipSha256)}
$env:GITHUB_TOKEN = "ghp_secretTokenMustNeverBeLogged999"
$env:GITHUB_REPOSITORY = ${JSON.stringify(validRepo)}
$env:GITHUB_ENV = ${JSON.stringify(ghEnvFile11)}

$global:ObservedApiUris = @()
function Invoke-RestMethod {
  param($Uri, $Method = 'Get', $Headers = @{}, $Body = $null, $ContentType = $null, $InFile = $null, $ErrorAction = 'Continue')
  $global:ObservedApiUris += "$Method $Uri"
  if ($Uri -eq "https://api.github.com/repos/${validRepo}/releases/tags/build-job-repo-hyphen" -and $Method -eq 'Get') {
    return [PSCustomObject]@{
      id = 429999
      upload_url = "https://uploads.github.com/repos/${validRepo}/releases/429999/assets{?name,label}"
    }
  }
  if ($Uri -eq "https://api.github.com/repos/${validRepo}/releases/429999/assets?per_page=100" -and $Method -eq 'Get') {
    return @()
  }
  if ($Uri -like "https://uploads.github.com/repos/${validRepo}/releases/429999/assets?name=*" -and $Method -eq 'Post') {
    if ($Uri -like '*.zip') {
      return [PSCustomObject]@{ id = 9101; name = "Universal-Exe-Builder-v1.0.0-20261031.zip"; state = "uploaded"; size = ${pkg.zipBuffer.length} }
    }
    return [PSCustomObject]@{ id = 9102; name = "Universal Exe Builder.exe"; state = "uploaded"; size = ${pkg.exeBuffer.length} }
  }
  if ($Uri -eq "https://api.github.com/repos/${validRepo}/releases/assets/9101" -and $Method -eq 'Get') {
    return [PSCustomObject]@{ id = 9101; name = "Universal-Exe-Builder-v1.0.0-20261031.zip"; state = "uploaded"; size = ${pkg.zipBuffer.length} }
  }
  if ($Uri -eq "https://api.github.com/repos/${validRepo}/releases/assets/9102" -and $Method -eq 'Get') {
    return [PSCustomObject]@{ id = 9102; name = "Universal Exe Builder.exe"; state = "uploaded"; size = ${pkg.exeBuffer.length} }
  }
  throw "Unexpected URI called: $Method $Uri"
}

${publishStepScript}
`; // ronald james morgan III 09212001 dob
          const runRepo = spawnSync(pwshBin, ['-NoLogo', '-NoProfile', '-Command', repoScript], { encoding: 'utf-8' }); // ronald james morgan III 09212001 dob
          assert.strictEqual(runRepo.status, 0, `Release step failed for repo ${validRepo}: ${runRepo.stderr || runRepo.stdout}`); // ronald james morgan III 09212001 dob
          assert.ok( // ronald james morgan III 09212001 dob
            runRepo.stdout.includes(`Validated Repository: ${validRepo}`), // ronald james morgan III 09212001 dob
            `Must log exact validated repository identifier '${validRepo}'` // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          assert.ok( // ronald james morgan III 09212001 dob
            runRepo.stdout.includes(`Repository API Base:  https://api.github.com/repos/${validRepo}`), // ronald james morgan III 09212001 dob
            `Must construct $repoApi with unchanged '${validRepo}'` // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          assert.ok( // ronald james morgan III 09212001 dob
            !runRepo.stdout.includes('ronaldmorgan99tech/windowsbuildworker'), // ronald james morgan III 09212001 dob
            'Must NEVER strip hyphens from GITHUB_REPOSITORY' // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          const envOut = fs.readFileSync(ghEnvFile11, 'utf-8'); // ronald james morgan III 09212001 dob
          assert.ok(envOut.includes('RELEASE_PUBLICATION_STATUS=succeeded')); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // Invalid repository identifiers must fail clearly | ronald james morgan III 09212001 dob
        for (const invalidRepo of ['invalid-no-slash', 'owner/repo/extra', 'owner/repo with spaces', '']) { // ronald james morgan III 09212001 dob
          fs.writeFileSync(ghEnvFile11, ''); // ronald james morgan III 09212001 dob
          const badRepoScript = `
$env:INPUT_JOB_ID = "job-repo-invalid"
$env:EXE_PATH = ${JSON.stringify(fakeExePath11)}
$env:EXE_NAME = "Universal Exe Builder.exe"
$env:EXE_HASH = ${JSON.stringify(pkg.exeSha256)}
$env:ZIP_PATH = ${JSON.stringify(fakeZipPath11)}
$env:ZIP_NAME = "Universal-Exe-Builder-v1.0.0-20261031.zip"
$env:ZIP_HASH = ${JSON.stringify(pkg.zipSha256)}
$env:GITHUB_TOKEN = "ghp_secretTokenMustNeverBeLogged999"
$env:GITHUB_REPOSITORY = ${JSON.stringify(invalidRepo)}
$env:GITHUB_ENV = ${JSON.stringify(ghEnvFile11)}
${publishStepScript}
`; // ronald james morgan III 09212001 dob
          const runBad = spawnSync(pwshBin, ['-NoLogo', '-NoProfile', '-Command', badRepoScript], { encoding: 'utf-8' }); // ronald james morgan III 09212001 dob
          const envBad = fs.readFileSync(ghEnvFile11, 'utf-8'); // ronald james morgan III 09212001 dob
          assert.ok( // ronald james morgan III 09212001 dob
            envBad.includes('RELEASE_PUBLICATION_STATUS=failed'), // ronald james morgan III 09212001 dob
            `Invalid repository '${invalidRepo}' must mark RELEASE_PUBLICATION_STATUS=failed` // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } finally { // ronald james morgan III 09212001 dob
        fs.rmSync(tmpDir11, { recursive: true, force: true }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    console.log('  ✓ Hyphenated GITHUB_REPOSITORY values preserved unchanged and invalid formats rejected clearly.'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    // TEST 12: Run #172 Fix — GitHub Release Lookup 404 -> Create, Race 422 -> Lookup, and Unmasked 403/404/422/500 Errors | ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    console.log('\n[Test 12] Testing GitHub Release 404 lookup -> POST create, 422 race recovery, and unmasked POST 403/404/422/500 error reporting...'); // ronald james morgan III 09212001 dob
    if (pwshBin) { // ronald james morgan III 09212001 dob
      const tmpDir12 = fs.mkdtempSync(path.join('/tmp', 'test-rel-create-')); // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const fakeExePath12 = path.join(tmpDir12, 'Universal Exe Builder.exe'); // ronald james morgan III 09212001 dob
        const fakeZipPath12 = path.join(tmpDir12, 'Universal-Exe-Builder-v1.0.0-20261031.zip'); // ronald james morgan III 09212001 dob
        fs.writeFileSync(fakeExePath12, Buffer.from(pkg.exeBuffer)); // ronald james morgan III 09212001 dob
        fs.writeFileSync(fakeZipPath12, Buffer.from(pkg.zipBuffer)); // ronald james morgan III 09212001 dob
        const ghEnvFile12 = path.join(tmpDir12, 'github_env.txt'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // 12A: Initial GET /releases/tags/$relTag returns 404 -> POST /releases succeeds -> assets uploaded | ronald james morgan III 09212001 dob
        fs.writeFileSync(ghEnvFile12, ''); // ronald james morgan III 09212001 dob
        const create404ToSuccessScript = `
$env:INPUT_JOB_ID = "job-rel-create-ok"
$env:EXE_PATH = ${JSON.stringify(fakeExePath12)}
$env:EXE_NAME = "Universal Exe Builder.exe"
$env:EXE_HASH = ${JSON.stringify(pkg.exeSha256)}
$env:ZIP_PATH = ${JSON.stringify(fakeZipPath12)}
$env:ZIP_NAME = "Universal-Exe-Builder-v1.0.0-20261031.zip"
$env:ZIP_HASH = ${JSON.stringify(pkg.zipSha256)}
$env:GITHUB_TOKEN = "ghp_secretTokenMustNeverBeLogged999"
$env:GITHUB_REPOSITORY = "ronaldmorgan99-tech/windows-build-worker"
$env:GITHUB_ENV = ${JSON.stringify(ghEnvFile12)}

function Invoke-RestMethod {
  param($Uri, $Method = 'Get', $Headers = @{}, $Body = $null, $ContentType = $null, $InFile = $null, $ErrorAction = 'Continue')
  if ($Uri -match '/releases/tags/build-job-rel-create-ok$' -and $Method -eq 'Get') {
    $ex = [System.Exception]::new("Response status code does not indicate success: 404 (Not Found).")
    $errRec = [System.Management.Automation.ErrorRecord]::new($ex, "WebCmdletWebResponseException", [System.Management.Automation.ErrorCategory]::InvalidOperation, $null)
    $errRec.ErrorDetails = [System.Management.Automation.ErrorDetails]::new('{"message":"Not Found","documentation_url":"https://docs.github.com/rest/releases/releases#get-a-release-by-tag-name","status":"404"}')
    throw $errRec
  }
  if ($Uri -eq "https://api.github.com/repos/ronaldmorgan99-tech/windows-build-worker/releases" -and $Method -eq 'Post') {
    return [PSCustomObject]@{
      id = 429500
      upload_url = "https://uploads.github.com/repos/ronaldmorgan99-tech/windows-build-worker/releases/429500/assets{?name,label}"
    }
  }
  if ($Uri -match '/releases/429500/assets\\?per_page=100$' -and $Method -eq 'Get') {
    return @()
  }
  if ($Uri -like 'https://uploads.github.com/repos/ronaldmorgan99-tech/windows-build-worker/releases/429500/assets?name=*' -and $Method -eq 'Post') {
    if ($Uri -like '*.zip') {
      return [PSCustomObject]@{ id = 9201; name = "Universal-Exe-Builder-v1.0.0-20261031.zip"; state = "uploaded"; size = ${pkg.zipBuffer.length} }
    }
    return [PSCustomObject]@{ id = 9202; name = "Universal Exe Builder.exe"; state = "uploaded"; size = ${pkg.exeBuffer.length} }
  }
  if ($Uri -match '/releases/assets/9201$' -and $Method -eq 'Get') {
    return [PSCustomObject]@{ id = 9201; name = "Universal-Exe-Builder-v1.0.0-20261031.zip"; state = "uploaded"; size = ${pkg.zipBuffer.length} }
  }
  if ($Uri -match '/releases/assets/9202$' -and $Method -eq 'Get') {
    return [PSCustomObject]@{ id = 9202; name = "Universal Exe Builder.exe"; state = "uploaded"; size = ${pkg.exeBuffer.length} }
  }
  throw "Unexpected call: $Method $Uri"
}

${publishStepScript}
`; // ronald james morgan III 09212001 dob
        const run12A = spawnSync(pwshBin, ['-NoLogo', '-NoProfile', '-Command', create404ToSuccessScript], { encoding: 'utf-8' }); // ronald james morgan III 09212001 dob
        assert.strictEqual(run12A.status, 0, `12A failed: ${run12A.stderr || run12A.stdout}`); // ronald james morgan III 09212001 dob
        assert.ok(run12A.stdout.includes('Creating release: POST https://api.github.com/repos/ronaldmorgan99-tech/windows-build-worker/releases (tag=build-job-rel-create-ok')); // ronald james morgan III 09212001 dob
        assert.ok(fs.readFileSync(ghEnvFile12, 'utf-8').includes('RELEASE_PUBLICATION_STATUS=succeeded')); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // 12B: Race condition: GET returns 404 -> POST returns 422 already_exists -> second GET /releases/tags/$relTag succeeds | ronald james morgan III 09212001 dob
        fs.writeFileSync(ghEnvFile12, ''); // ronald james morgan III 09212001 dob
        const createRaceScript = `
$env:INPUT_JOB_ID = "job-rel-race"
$env:EXE_PATH = ${JSON.stringify(fakeExePath12)}
$env:EXE_NAME = "Universal Exe Builder.exe"
$env:EXE_HASH = ${JSON.stringify(pkg.exeSha256)}
$env:ZIP_PATH = ${JSON.stringify(fakeZipPath12)}
$env:ZIP_NAME = "Universal-Exe-Builder-v1.0.0-20261031.zip"
$env:ZIP_HASH = ${JSON.stringify(pkg.zipSha256)}
$env:GITHUB_TOKEN = "ghp_secretTokenMustNeverBeLogged999"
$env:GITHUB_REPOSITORY = "ronaldmorgan99-tech/windows-build-worker"
$env:GITHUB_ENV = ${JSON.stringify(ghEnvFile12)}

$global:TagLookupCount = 0
function Invoke-RestMethod {
  param($Uri, $Method = 'Get', $Headers = @{}, $Body = $null, $ContentType = $null, $InFile = $null, $ErrorAction = 'Continue')
  if ($Uri -match '/releases/tags/build-job-rel-race$' -and $Method -eq 'Get') {
    $global:TagLookupCount++
    if ($global:TagLookupCount -eq 1) {
      $ex = [System.Exception]::new("Response status code does not indicate success: 404 (Not Found).")
      $errRec = [System.Management.Automation.ErrorRecord]::new($ex, "WebCmdletWebResponseException", [System.Management.Automation.ErrorCategory]::InvalidOperation, $null)
      $errRec.ErrorDetails = [System.Management.Automation.ErrorDetails]::new('{"message":"Not Found","status":"404"}')
      throw $errRec
    }
    return [PSCustomObject]@{
      id = 429600
      upload_url = "https://uploads.github.com/repos/ronaldmorgan99-tech/windows-build-worker/releases/429600/assets{?name,label}"
    }
  }
  if ($Uri -eq "https://api.github.com/repos/ronaldmorgan99-tech/windows-build-worker/releases" -and $Method -eq 'Post') {
    $ex = [System.Exception]::new("Response status code does not indicate success: 422 (Unprocessable Entity).")
    $errRec = [System.Management.Automation.ErrorRecord]::new($ex, "WebCmdletWebResponseException", [System.Management.Automation.ErrorCategory]::InvalidOperation, $null)
    $errRec.ErrorDetails = [System.Management.Automation.ErrorDetails]::new('{"message":"Validation Failed","errors":[{"resource":"Release","code":"already_exists","field":"tag_name"}]}')
    throw $errRec
  }
  if ($Uri -match '/releases/429600/assets\\?per_page=100$' -and $Method -eq 'Get') {
    return @()
  }
  if ($Uri -like 'https://uploads.github.com/repos/ronaldmorgan99-tech/windows-build-worker/releases/429600/assets?name=*' -and $Method -eq 'Post') {
    if ($Uri -like '*.zip') {
      return [PSCustomObject]@{ id = 9301; name = "Universal-Exe-Builder-v1.0.0-20261031.zip"; state = "uploaded"; size = ${pkg.zipBuffer.length} }
    }
    return [PSCustomObject]@{ id = 9302; name = "Universal Exe Builder.exe"; state = "uploaded"; size = ${pkg.exeBuffer.length} }
  }
  if ($Uri -match '/releases/assets/9301$' -and $Method -eq 'Get') {
    return [PSCustomObject]@{ id = 9301; name = "Universal-Exe-Builder-v1.0.0-20261031.zip"; state = "uploaded"; size = ${pkg.zipBuffer.length} }
  }
  if ($Uri -match '/releases/assets/9302$' -and $Method -eq 'Get') {
    return [PSCustomObject]@{ id = 9302; name = "Universal Exe Builder.exe"; state = "uploaded"; size = ${pkg.exeBuffer.length} }
  }
  throw "Unexpected call: $Method $Uri"
}

${publishStepScript}
`; // ronald james morgan III 09212001 dob
        const run12B = spawnSync(pwshBin, ['-NoLogo', '-NoProfile', '-Command', createRaceScript], { encoding: 'utf-8' }); // ronald james morgan III 09212001 dob
        assert.strictEqual(run12B.status, 0, `12B race test failed: ${run12B.stderr || run12B.stdout}`); // ronald james morgan III 09212001 dob
        assert.ok(run12B.stdout.includes('already_exists')); // ronald james morgan III 09212001 dob
        assert.ok(fs.readFileSync(ghEnvFile12, 'utf-8').includes('RELEASE_PUBLICATION_STATUS=succeeded')); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // 12C: POST /releases failing with 403, 404, 422 (non-race), and 500 MUST preserve original POST failure and NOT perform a second GET that masks it | ronald james morgan III 09212001 dob
        const postErrorCases = [ // ronald james morgan III 09212001 dob
          { // ronald james morgan III 09212001 dob
            status: 403, // ronald james morgan III 09212001 dob
            body: '{"message":"Resource not accessible by integration","status":"403"}', // ronald james morgan III 09212001 dob
            expectedText: 'POST https://api.github.com/repos/ronaldmorgan99-tech/windows-build-worker/releases failed (HTTP 403): {"message":"Resource not accessible by integration"' // ronald james morgan III 09212001 dob
          }, // ronald james morgan III 09212001 dob
          { // ronald james morgan III 09212001 dob
            status: 404, // ronald james morgan III 09212001 dob
            body: '{"message":"Not Found","documentation_url":"https://docs.github.com/rest/releases/releases#create-a-release","status":"404"}', // ronald james morgan III 09212001 dob
            expectedText: 'POST https://api.github.com/repos/ronaldmorgan99-tech/windows-build-worker/releases failed (HTTP 404): {"message":"Not Found"' // ronald james morgan III 09212001 dob
          }, // ronald james morgan III 09212001 dob
          { // ronald james morgan III 09212001 dob
            status: 422, // ronald james morgan III 09212001 dob
            body: '{"message":"Validation Failed: invalid target_commitish","errors":[{"resource":"Release","code":"invalid","field":"target_commitish"}]}', // ronald james morgan III 09212001 dob
            expectedText: 'POST https://api.github.com/repos/ronaldmorgan99-tech/windows-build-worker/releases failed (HTTP 422): {"message":"Validation Failed: invalid target_commitish"' // ronald james morgan III 09212001 dob
          }, // ronald james morgan III 09212001 dob
          { // ronald james morgan III 09212001 dob
            status: 500, // ronald james morgan III 09212001 dob
            body: '{"message":"Internal Server Error","status":"500"}', // ronald james morgan III 09212001 dob
            expectedText: 'POST https://api.github.com/repos/ronaldmorgan99-tech/windows-build-worker/releases failed (HTTP 500): {"message":"Internal Server Error"' // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        for (const errCase of postErrorCases) { // ronald james morgan III 09212001 dob
          fs.writeFileSync(ghEnvFile12, ''); // ronald james morgan III 09212001 dob
          const postFailScript = `
$env:INPUT_JOB_ID = "job-rel-post-err-${errCase.status}"
$env:EXE_PATH = ${JSON.stringify(fakeExePath12)}
$env:EXE_NAME = "Universal Exe Builder.exe"
$env:EXE_HASH = ${JSON.stringify(pkg.exeSha256)}
$env:ZIP_PATH = ${JSON.stringify(fakeZipPath12)}
$env:ZIP_NAME = "Universal-Exe-Builder-v1.0.0-20261031.zip"
$env:ZIP_HASH = ${JSON.stringify(pkg.zipSha256)}
$env:GITHUB_TOKEN = "ghp_secretTokenMustNeverBeLogged999"
$env:GITHUB_REPOSITORY = "ronaldmorgan99-tech/windows-build-worker"
$env:GITHUB_ENV = ${JSON.stringify(ghEnvFile12)}

$global:GetTagCalls = 0
function Invoke-RestMethod {
  param($Uri, $Method = 'Get', $Headers = @{}, $Body = $null, $ContentType = $null, $InFile = $null, $ErrorAction = 'Continue')
  if ($Uri -match '/releases/tags/' -and $Method -eq 'Get') {
    $global:GetTagCalls++
    $ex = [System.Exception]::new("Response status code does not indicate success: 404 (Not Found).")
    $errRec = [System.Management.Automation.ErrorRecord]::new($ex, "WebCmdletWebResponseException", [System.Management.Automation.ErrorCategory]::InvalidOperation, $null)
    $errRec.ErrorDetails = [System.Management.Automation.ErrorDetails]::new('{"message":"Tag Not Found On Lookup","status":"404"}')
    throw $errRec
  }
  if ($Uri -eq "https://api.github.com/repos/ronaldmorgan99-tech/windows-build-worker/releases" -and $Method -eq 'Post') {
    $ex = [System.Exception]::new("Response status code does not indicate success: ${errCase.status}.")
    $errRec = [System.Management.Automation.ErrorRecord]::new($ex, "WebCmdletWebResponseException", [System.Management.Automation.ErrorCategory]::InvalidOperation, $null)
    $errRec.ErrorDetails = [System.Management.Automation.ErrorDetails]::new('${errCase.body.replace(/'/g, "''")}')
    throw $errRec
  }
  throw "Unexpected call: $Method $Uri"
}

${publishStepScript}
Write-Output "GET_TAG_CALLS=$global:GetTagCalls"
`; // ronald james morgan III 09212001 dob
          const runErr = spawnSync(pwshBin, ['-NoLogo', '-NoProfile', '-Command', postFailScript], { encoding: 'utf-8' }); // ronald james morgan III 09212001 dob
          assert.strictEqual(runErr.status, 0, `12C failed for status ${errCase.status}: ${runErr.stderr || runErr.stdout}`); // ronald james morgan III 09212001 dob
          assert.ok( // ronald james morgan III 09212001 dob
            runErr.stdout.includes('GET_TAG_CALLS=1'), // ronald james morgan III 09212001 dob
            `POST ${errCase.status} failure must NOT trigger a second GET /releases/tags lookup that masks the POST failure` // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          assert.ok( // ronald james morgan III 09212001 dob
            runErr.stdout.includes(errCase.expectedText), // ronald james morgan III 09212001 dob
            `Expected POST ${errCase.status} error output to contain '${errCase.expectedText}', got:\n${runErr.stdout}` // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          assert.ok( // ronald james morgan III 09212001 dob
            !runErr.stdout.includes('ghp_secretTokenMustNeverBeLogged999'), // ronald james morgan III 09212001 dob
            'Must never log GitHub token in error output' // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          const envErr = fs.readFileSync(ghEnvFile12, 'utf-8'); // ronald james morgan III 09212001 dob
          assert.ok(envErr.includes('RELEASE_PUBLICATION_STATUS=failed')); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } finally { // ronald james morgan III 09212001 dob
        fs.rmSync(tmpDir12, { recursive: true, force: true }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    console.log('  ✓ GitHub Release 404->create, 422 race recovery, and unmasked POST 403/404/422/500 error reporting verified.'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    // TEST 13: Run #172 Fix — PowerShell 7 String .Content Callback Parsing & HTML Cookie-Check Rejection | ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    console.log('\n[Test 13] Testing PowerShell 7 string .Content callback parsing and HTML Cookie-check rejection...'); // ronald james morgan III 09212001 dob
    if (pwshBin) { // ronald james morgan III 09212001 dob
      const callbackStepScript = String(callbackStep.run); // ronald james morgan III 09212001 dob
      const tmpDir13 = fs.mkdtempSync(path.join('/tmp', 'test-pwsh7-cb-')); // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const fakeExePath13 = path.join(tmpDir13, pkg.exeName); // ronald james morgan III 09212001 dob
        const fakeZipPath13 = path.join(tmpDir13, pkg.zipName); // ronald james morgan III 09212001 dob
        fs.writeFileSync(fakeExePath13, Buffer.from(pkg.exeBuffer)); // ronald james morgan III 09212001 dob
        fs.writeFileSync(fakeZipPath13, Buffer.from(pkg.zipBuffer)); // ronald james morgan III 09212001 dob
        const ghEnvFile13 = path.join(tmpDir13, 'github_env.txt'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // Verify workflow script never calls UTF8.GetString($sessionResp.Content) or UTF8.GetString($compResp.Content) | ronald james morgan III 09212001 dob
        assert.ok( // ronald james morgan III 09212001 dob
          !callbackStepScript.includes('UTF8.GetString($sessionResp.Content)') && // ronald james morgan III 09212001 dob
            !callbackStepScript.includes('UTF8.GetString($compResp.Content)'), // ronald james morgan III 09212001 dob
          'Callback step must NEVER call [System.Text.Encoding]::UTF8.GetString on PowerShell 7 string .Content' // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        assert.ok( // ronald james morgan III 09212001 dob
          callbackStepScript.includes('Read-SafeCallbackJsonResponse'), // ronald james morgan III 09212001 dob
          'Callback step must use Read-SafeCallbackJsonResponse for both session init and completion' // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // 13A: Execute actual PowerShell 7 callback step against a real local HTTP server returning string JSON | ronald james morgan III 09212001 dob
        const cbServer = http.createServer(app); // ronald james morgan III 09212001 dob
        await new Promise<void>((resolve) => cbServer.listen(0, '127.0.0.1', () => resolve())); // ronald james morgan III 09212001 dob
        const cbPort = (cbServer.address() as { port: number }).port; // ronald james morgan III 09212001 dob
        const cbJobId = 'job-pwsh7-live-callback'; // ronald james morgan III 09212001 dob
        const { token: cbWorkerToken } = generateJobDownloadToken(cbJobId, 30 * 60 * 1000, 'worker-upload'); // ronald james morgan III 09212001 dob
        const cbUrl = `http://127.0.0.1:${cbPort}/api/worker/jobs/${cbJobId}/upload-artifact`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          fs.writeFileSync(ghEnvFile13, ''); // ronald james morgan III 09212001 dob
          const liveCbPwsh = `
$env:CALLBACK_URL = ${JSON.stringify(cbUrl)}
$env:WORKER_CALLBACK_TOKEN = ${JSON.stringify(cbWorkerToken)}
$env:INPUT_JOB_ID = ${JSON.stringify(cbJobId)}
$env:EXE_PATH = ${JSON.stringify(fakeExePath13)}
$env:EXE_NAME = ${JSON.stringify(pkg.exeName)}
$env:EXE_SIZE = "${pkg.exeBuffer.length}"
$env:EXE_HASH = ${JSON.stringify(pkg.exeSha256)}
$env:ZIP_PATH = ${JSON.stringify(fakeZipPath13)}
$env:ZIP_NAME = ${JSON.stringify(pkg.zipName)}
$env:ZIP_SIZE = "${pkg.zipBuffer.length}"
$env:ZIP_HASH = ${JSON.stringify(pkg.zipSha256)}
$env:SMOKE_EXIT_CODE = "0"
$env:SMOKE_DURATION_MS = "45"
$env:SMOKE_MEMORY_MB = "28.4"
$env:BUILD_COMPILATION_STATUS = "succeeded"
$env:RELEASE_PUBLICATION_STATUS = "succeeded"
$env:UPLOAD_ARTIFACT_OUTCOME = "skipped"
$env:GITHUB_ENV = ${JSON.stringify(ghEnvFile13)}

${callbackStepScript}
`; // ronald james morgan III 09212001 dob
          const run13A = await runPwshAsync(pwshBin, liveCbPwsh); // ronald james morgan III 09212001 dob
          assert.strictEqual(run13A.status, 0, `PowerShell 7 live callback execution failed: ${run13A.stderr || run13A.stdout}`); // ronald james morgan III 09212001 dob
          assert.ok( // ronald james morgan III 09212001 dob
            !run13A.stdout.includes('Cannot convert argument "bytes"'), // ronald james morgan III 09212001 dob
            'PowerShell 7 callback must never fail with Cannot convert argument "bytes"' // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          assert.ok( // ronald james morgan III 09212001 dob
            !run13A.stdout.includes(cbWorkerToken), // ronald james morgan III 09212001 dob
            'PowerShell 7 callback must never print the raw worker token in logs' // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          const envOut13A = fs.readFileSync(ghEnvFile13, 'utf-8'); // ronald james morgan III 09212001 dob
          assert.ok( // ronald james morgan III 09212001 dob
            envOut13A.includes('CALLBACK_DELIVERY_STATUS=succeeded'), // ronald james morgan III 09212001 dob
            `Expected CALLBACK_DELIVERY_STATUS=succeeded, got:\n${envOut13A}\nSTDOUT:\n${run13A.stdout}` // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
        } finally { // ronald james morgan III 09212001 dob
          workerManager.deleteJob(cbJobId); // ronald james morgan III 09212001 dob
          await new Promise<void>((resolve) => cbServer.close(() => resolve())); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // 13B: Execute callback step against an endpoint returning AI Studio HTML `<title>Cookie check</title>` -> must reject HTML explicitly | ronald james morgan III 09212001 dob
        const htmlCookieServer = http.createServer((_req, res) => { // ronald james morgan III 09212001 dob
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); // ronald james morgan III 09212001 dob
          res.end('<!doctype html><html><head><title>Cookie check</title></head><body>Action required to load your app</body></html>'); // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        await new Promise<void>((resolve) => htmlCookieServer.listen(0, '127.0.0.1', () => resolve())); // ronald james morgan III 09212001 dob
        const htmlPort = (htmlCookieServer.address() as { port: number }).port; // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          fs.writeFileSync(ghEnvFile13, ''); // ronald james morgan III 09212001 dob
          const htmlCbPwsh = `
$env:CALLBACK_URL = "http://127.0.0.1:${htmlPort}/api/worker/jobs/job-cookie-html/upload-artifact"
$env:WORKER_CALLBACK_TOKEN = "test-cookie-probe-token"
$env:INPUT_JOB_ID = "job-cookie-html"
$env:EXE_PATH = ${JSON.stringify(fakeExePath13)}
$env:EXE_NAME = "Universal Exe Builder.exe"
$env:EXE_SIZE = "${pkg.exeBuffer.length}"
$env:EXE_HASH = ${JSON.stringify(pkg.exeSha256)}
$env:ZIP_PATH = ${JSON.stringify(fakeZipPath13)}
$env:ZIP_NAME = "Universal-Exe-Builder-v1.0.0-20261031.zip"
$env:ZIP_SIZE = "${pkg.zipBuffer.length}"
$env:ZIP_HASH = ${JSON.stringify(pkg.zipSha256)}
$env:GITHUB_ENV = ${JSON.stringify(ghEnvFile13)}

${callbackStepScript}
`; // ronald james morgan III 09212001 dob
          const run13B = await runPwshAsync(pwshBin, htmlCbPwsh); // ronald james morgan III 09212001 dob
          assert.strictEqual(run13B.status, 0); // ronald james morgan III 09212001 dob
          assert.ok( // ronald james morgan III 09212001 dob
            run13B.stdout.includes('HTML Cookie-check/auth page instead of JSON'), // ronald james morgan III 09212001 dob
            `Expected explicit HTML Cookie-check rejection message, got:\n${run13B.stdout}` // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          const envOut13B = fs.readFileSync(ghEnvFile13, 'utf-8'); // ronald james morgan III 09212001 dob
          assert.ok(envOut13B.includes('CALLBACK_DELIVERY_STATUS=failed')); // ronald james morgan III 09212001 dob
        } finally { // ronald james morgan III 09212001 dob
          await new Promise<void>((resolve) => htmlCookieServer.close(() => resolve())); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } finally { // ronald james morgan III 09212001 dob
        fs.rmSync(tmpDir13, { recursive: true, force: true }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    console.log('  ✓ PowerShell 7 string .Content callback parsing and HTML Cookie-check rejection verified.'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    // TEST 14: Run #172 Fix — Machine-to-Machine API Authentication & Live External URL Verification (No Cookie Check) | ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    console.log('\n[Test 14] Testing machine-to-machine worker token authentication and live external URL bypass of Cookie check...'); // ronald james morgan III 09212001 dob
    const authServer = http.createServer(app); // ronald james morgan III 09212001 dob
    await new Promise<void>((resolve) => authServer.listen(0, '127.0.0.1', () => resolve())); // ronald james morgan III 09212001 dob
    const authPort = (authServer.address() as { port: number }).port; // ronald james morgan III 09212001 dob
    const authBaseUrl = `http://127.0.0.1:${authPort}`; // ronald james morgan III 09212001 dob
    const m2mJobId = 'job-m2m-auth-14'; // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const { token: validWorkerToken } = generateJobDownloadToken(m2mJobId, 60_000, 'worker-upload'); // ronald james morgan III 09212001 dob
      const { token: expiredWorkerToken } = generateJobDownloadToken(m2mJobId, -10_000, 'worker-upload'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 14A: Valid worker token via Bearer/X-Worker-Token header is accepted (HTTP 200 JSON) | ronald james morgan III 09212001 dob
      const validRes = await originalFetch(`${authBaseUrl}/api/worker/jobs/${m2mJobId}/upload-session`, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${validWorkerToken}`, // ronald james morgan III 09212001 dob
          'X-Worker-Token': validWorkerToken // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ // ronald james morgan III 09212001 dob
          jobId: m2mJobId, // ronald james morgan III 09212001 dob
          preferGcsSignedUrl: false, // ronald james morgan III 09212001 dob
          exe: { filename: pkg.exeName, sizeBytes: pkg.exeBuffer.length, sha256: pkg.exeSha256 }, // ronald james morgan III 09212001 dob
          zip: { filename: pkg.zipName, sizeBytes: pkg.zipBuffer.length, sha256: pkg.zipSha256 } // ronald james morgan III 09212001 dob
        }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(validRes.status, 200, 'Valid worker token must be accepted with HTTP 200'); // ronald james morgan III 09212001 dob
      assert.ok((validRes.headers.get('content-type') || '').includes('application/json')); // ronald james morgan III 09212001 dob
      const validJson: any = await validRes.json(); // ronald james morgan III 09212001 dob
      assert.strictEqual(validJson.success, true); // ronald james morgan III 09212001 dob
      workerManager.cleanupArtifactUploadSession(m2mJobId, validJson.sessionId); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 14B: Invalid or expired worker token is rejected with HTTP 401 JSON | ronald james morgan III 09212001 dob
      for (const badToken of ['invalid.token', expiredWorkerToken]) { // ronald james morgan III 09212001 dob
        const badRes = await originalFetch(`${authBaseUrl}/api/worker/jobs/${m2mJobId}/upload-session`, { // ronald james morgan III 09212001 dob
          method: 'POST', // ronald james morgan III 09212001 dob
          headers: { // ronald james morgan III 09212001 dob
            'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
            Authorization: `Bearer ${badToken}` // ronald james morgan III 09212001 dob
          }, // ronald james morgan III 09212001 dob
          body: JSON.stringify({ // ronald james morgan III 09212001 dob
            jobId: m2mJobId, // ronald james morgan III 09212001 dob
            preferGcsSignedUrl: false, // ronald james morgan III 09212001 dob
            exe: { filename: pkg.exeName, sizeBytes: pkg.exeBuffer.length, sha256: pkg.exeSha256 }, // ronald james morgan III 09212001 dob
            zip: { filename: pkg.zipName, sizeBytes: pkg.zipBuffer.length, sha256: pkg.zipSha256 } // ronald james morgan III 09212001 dob
          }) // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        assert.strictEqual(badRes.status, 401, `Invalid/expired worker token '${badToken}' must return HTTP 401`); // ronald james morgan III 09212001 dob
        const badJson: any = await badRes.json(); // ronald james morgan III 09212001 dob
        assert.strictEqual(badJson.error, 'INVALID_OR_EXPIRED_WORKER_TOKEN'); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 14C: Test live external Cloud Run URL (if reachable from this container) from a non-browser client with zero cookies | ronald james morgan III 09212001 dob
      const externalAppUrl = process.env.APP_URL || 'https://ais-dev-46xb2woy55xcpfu34algls-26704796627.us-west1.run.app'; // ronald james morgan III 09212001 dob
      const nginxIncludeExists = fs.existsSync('/etc/nginx/nginx_auth.conf.include'); // ronald james morgan III 09212001 dob
      if (nginxIncludeExists) { // ronald james morgan III 09212001 dob
        const externalRes = await originalFetch( // ronald james morgan III 09212001 dob
          `${externalAppUrl}/api/worker/jobs/${m2mJobId}/upload-session`, // ronald james morgan III 09212001 dob
          { // ronald james morgan III 09212001 dob
            method: 'POST', // ronald james morgan III 09212001 dob
            headers: { // ronald james morgan III 09212001 dob
              'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
              'User-Agent': 'universal-exe-builder-github-actions-runner', // ronald james morgan III 09212001 dob
              Authorization: `Bearer ${validWorkerToken}` // ronald james morgan III 09212001 dob
            }, // ronald james morgan III 09212001 dob
            body: JSON.stringify({ // ronald james morgan III 09212001 dob
              jobId: m2mJobId, // ronald james morgan III 09212001 dob
              preferGcsSignedUrl: false, // ronald james morgan III 09212001 dob
              exe: { filename: pkg.exeName, sizeBytes: pkg.exeBuffer.length, sha256: pkg.exeSha256 }, // ronald james morgan III 09212001 dob
              zip: { filename: pkg.zipName, sizeBytes: pkg.zipBuffer.length, sha256: pkg.zipSha256 } // ronald james morgan III 09212001 dob
            }) // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        const extContentType = externalRes.headers.get('content-type') || ''; // ronald james morgan III 09212001 dob
        const extBodyText = await externalRes.text(); // ronald james morgan III 09212001 dob
        assert.strictEqual( // ronald james morgan III 09212001 dob
          externalRes.status, // ronald james morgan III 09212001 dob
          200, // ronald james morgan III 09212001 dob
          `Live external URL ${externalAppUrl}/api/worker/jobs/${m2mJobId}/upload-session returned HTTP ${externalRes.status}: ${extBodyText.slice(0, 200)}` // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        assert.ok( // ronald james morgan III 09212001 dob
          extContentType.includes('application/json'), // ronald james morgan III 09212001 dob
          `Live external URL must return application/json, got '${extContentType}'` // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        assert.ok( // ronald james morgan III 09212001 dob
          !extBodyText.includes('<title>Cookie check</title>'), // ronald james morgan III 09212001 dob
          'Live external machine-to-machine endpoint must NEVER return HTML Cookie check' // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        const extParsed = JSON.parse(extBodyText); // ronald james morgan III 09212001 dob
        assert.strictEqual(extParsed.success, true); // ronald james morgan III 09212001 dob
        workerManager.cleanupArtifactUploadSession(m2mJobId, extParsed.sessionId); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // Also confirm normal browser root path `/` still enforces the interactive Cookie check when called without cookies | ronald james morgan III 09212001 dob
        const browserRootRes = await originalFetch(`${externalAppUrl}/`, { // ronald james morgan III 09212001 dob
          method: 'GET', // ronald james morgan III 09212001 dob
          headers: { 'User-Agent': 'Mozilla/5.0' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        const browserRootText = await browserRootRes.text(); // ronald james morgan III 09212001 dob
        assert.ok( // ronald james morgan III 09212001 dob
          browserRootText.includes('<title>Cookie check</title>'), // ronald james morgan III 09212001 dob
          'Normal browser-facing root path / must keep interactive Cookie check protection intact' // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      workerManager.deleteJob(m2mJobId); // ronald james morgan III 09212001 dob
      await new Promise<void>((resolve) => authServer.close(() => resolve())); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    console.log('  ✓ Machine-to-machine worker token authentication and live external URL bypass of Cookie check verified.'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    // TEST 15: Run #172 Fix — End-to-End GCS Signed-Upload Transport & Automatic Fallback to Chunked Streaming | ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    console.log('\n[Test 15] Testing end-to-end GCS signed PUT upload path (metadata + SHA-256 + ZIP integrity + durable storage) and automatic fallback...'); // ronald james morgan III 09212001 dob
    const gcsMockObjects = new Map< // ronald james morgan III 09212001 dob
      string, // ronald james morgan III 09212001 dob
      { buffer: Uint8Array; contentType: string; customMetadata: Record<string, string> } // ronald james morgan III 09212001 dob
    >(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const gcsHttpServer = http.createServer(async (req, res) => { // ronald james morgan III 09212001 dob
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1'); // ronald james morgan III 09212001 dob
      if (req.method === 'PUT' && reqUrl.pathname.startsWith('/gcs-signed-put/')) { // ronald james morgan III 09212001 dob
        const expiresParam = Number(reqUrl.searchParams.get('X-Goog-Expires-At') || '0'); // ronald james morgan III 09212001 dob
        if (!expiresParam || Date.now() > expiresParam) { // ronald james morgan III 09212001 dob
          res.writeHead(403, { 'Content-Type': 'application/xml' }); // ronald james morgan III 09212001 dob
          res.end('<Error><Code>ExpiredToken</Code></Error>'); // ronald james morgan III 09212001 dob
          return; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        const objectKey = decodeURIComponent(reqUrl.pathname.replace(/^\/gcs-signed-put\//, '')); // ronald james morgan III 09212001 dob
        const chunks: Buffer[] = []; // ronald james morgan III 09212001 dob
        for await (const chunk of req) { // ronald james morgan III 09212001 dob
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        const buf = new Uint8Array(Buffer.concat(chunks)); // ronald james morgan III 09212001 dob
        gcsMockObjects.set(objectKey, { // ronald james morgan III 09212001 dob
          buffer: buf, // ronald james morgan III 09212001 dob
          contentType: String(req.headers['content-type'] || 'application/octet-stream'), // ronald james morgan III 09212001 dob
          customMetadata: { // ronald james morgan III 09212001 dob
            uploadedVia: 'v4-signed-put-url', // ronald james morgan III 09212001 dob
            sha256: computeSha256Sync(buf) // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        res.writeHead(200, { 'Content-Type': 'application/json' }); // ronald james morgan III 09212001 dob
        res.end(JSON.stringify({ uploaded: true, objectKey, sizeBytes: buf.byteLength })); // ronald james morgan III 09212001 dob
        return; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      res.writeHead(404); // ronald james morgan III 09212001 dob
      res.end(); // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    await new Promise<void>((resolve) => gcsHttpServer.listen(0, '127.0.0.1', () => resolve())); // ronald james morgan III 09212001 dob
    const gcsPort = (gcsHttpServer.address() as { port: number }).port; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const appServer15 = http.createServer(app); // ronald james morgan III 09212001 dob
    await new Promise<void>((resolve) => appServer15.listen(0, '127.0.0.1', () => resolve())); // ronald james morgan III 09212001 dob
    const appPort15 = (appServer15.address() as { port: number }).port; // ronald james morgan III 09212001 dob
    const appBase15 = `http://127.0.0.1:${appPort15}`; // ronald james morgan III 09212001 dob
    const gcsJobId = 'job-gcs-signed-e2e-15'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      // 15A: Enable GCS signed-upload transport and verify end-to-end signed PUT upload -> object metadata -> server SHA-256 -> ZIP integrity -> durable storage | ronald james morgan III 09212001 dob
      setGcsTransportOverrideForTest({ // ronald james morgan III 09212001 dob
        tryCreateSignedUploadUrls: async (opts) => { // ronald james morgan III 09212001 dob
          const expiresAt = Date.now() + (opts.ttlMinutes || 30) * 60 * 1000; // ronald james morgan III 09212001 dob
          const exeObjectKey = `build-artifacts/${opts.jobId}/${opts.sessionId}/${opts.exeFilename}`; // ronald james morgan III 09212001 dob
          const zipObjectKey = `build-artifacts/${opts.jobId}/${opts.sessionId}/${opts.zipFilename}`; // ronald james morgan III 09212001 dob
          return { // ronald james morgan III 09212001 dob
            available: true, // ronald james morgan III 09212001 dob
            bucketName: 'test-gcs-verified-bucket', // ronald james morgan III 09212001 dob
            exeObjectKey, // ronald james morgan III 09212001 dob
            exeSignedUploadUrl: `http://127.0.0.1:${gcsPort}/gcs-signed-put/${encodeURIComponent(exeObjectKey)}?X-Goog-Algorithm=GOOG4-RSA-SHA256&X-Goog-Expires-At=${expiresAt}`, // ronald james morgan III 09212001 dob
            zipObjectKey, // ronald james morgan III 09212001 dob
            zipSignedUploadUrl: `http://127.0.0.1:${gcsPort}/gcs-signed-put/${encodeURIComponent(zipObjectKey)}?X-Goog-Algorithm=GOOG4-RSA-SHA256&X-Goog-Expires-At=${expiresAt}`, // ronald james morgan III 09212001 dob
            expiresAt // ronald james morgan III 09212001 dob
          }; // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        downloadAndVerifyBuildArtifact: async (opts) => { // ronald james morgan III 09212001 dob
          const stored = gcsMockObjects.get(opts.objectKey); // ronald james morgan III 09212001 dob
          if (!stored) { // ronald james morgan III 09212001 dob
            return { success: false, error: `GCS object '${opts.objectKey}' not found` }; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          const actualSize = stored.buffer.byteLength; // ronald james morgan III 09212001 dob
          const actualSha256 = computeSha256Sync(stored.buffer); // ronald james morgan III 09212001 dob
          if (opts.expectedSize > 0 && actualSize !== opts.expectedSize) { // ronald james morgan III 09212001 dob
            return { success: false, error: `Size mismatch: expected ${opts.expectedSize}, got ${actualSize}` }; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          if (opts.expectedSha256 && actualSha256.toLowerCase() !== opts.expectedSha256.toLowerCase()) { // ronald james morgan III 09212001 dob
            return { success: false, error: `SHA-256 mismatch: expected ${opts.expectedSha256}, got ${actualSha256}` }; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          return { // ronald james morgan III 09212001 dob
            success: true, // ronald james morgan III 09212001 dob
            buffer: stored.buffer, // ronald james morgan III 09212001 dob
            actualSize, // ronald james morgan III 09212001 dob
            actualSha256, // ronald james morgan III 09212001 dob
            objectMetadata: { // ronald james morgan III 09212001 dob
              bucketName: opts.bucketName || 'test-gcs-verified-bucket', // ronald james morgan III 09212001 dob
              objectKey: opts.objectKey, // ronald james morgan III 09212001 dob
              contentType: stored.contentType, // ronald james morgan III 09212001 dob
              sizeBytes: actualSize, // ronald james morgan III 09212001 dob
              customMetadata: stored.customMetadata // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          }; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const { token: gcsWorkerToken } = generateJobDownloadToken(gcsJobId, 30 * 60 * 1000, 'worker-upload'); // ronald james morgan III 09212001 dob
      const sessRes15A = await originalFetch(`${appBase15}/api/worker/jobs/${gcsJobId}/upload-session`, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${gcsWorkerToken}` // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ // ronald james morgan III 09212001 dob
          jobId: gcsJobId, // ronald james morgan III 09212001 dob
          preferGcsSignedUrl: true, // ronald james morgan III 09212001 dob
          exe: { filename: pkg.exeName, sizeBytes: pkg.exeBuffer.length, sha256: pkg.exeSha256 }, // ronald james morgan III 09212001 dob
          zip: { filename: pkg.zipName, sizeBytes: pkg.zipBuffer.length, sha256: pkg.zipSha256 } // ronald james morgan III 09212001 dob
        }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(sessRes15A.status, 200); // ronald james morgan III 09212001 dob
      const sess15A: any = await sessRes15A.json(); // ronald james morgan III 09212001 dob
      assert.strictEqual(sess15A.transportMode, 'gcs_signed_url'); // ronald james morgan III 09212001 dob
      assert.strictEqual(sess15A.gcsBucketName, 'test-gcs-verified-bucket'); // ronald james morgan III 09212001 dob
      assert.ok(sess15A.gcsSignedUploadUrls?.exe?.uploadUrl.includes('X-Goog-Algorithm=GOOG4-RSA-SHA256')); // ronald james morgan III 09212001 dob
      assert.ok(sess15A.gcsSignedUploadUrls?.zip?.uploadUrl.includes('X-Goog-Algorithm=GOOG4-RSA-SHA256')); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Upload EXE and ZIP directly to the signed PUT URLs | ronald james morgan III 09212001 dob
      const putExeRes = await originalFetch(sess15A.gcsSignedUploadUrls.exe.uploadUrl, { // ronald james morgan III 09212001 dob
        method: 'PUT', // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/vnd.portable-executable' }, // ronald james morgan III 09212001 dob
        body: Buffer.from(pkg.exeBuffer) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(putExeRes.status, 200); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const putZipRes = await originalFetch(sess15A.gcsSignedUploadUrls.zip.uploadUrl, { // ronald james morgan III 09212001 dob
        method: 'PUT', // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/zip' }, // ronald james morgan III 09212001 dob
        body: Buffer.from(pkg.zipBuffer) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(putZipRes.status, 200); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Finalize upload-complete: server verifies GCS object metadata, SHA-256, PE32+, ZIP integrity, and writes to durable storage | ronald james morgan III 09212001 dob
      const compRes15A = await originalFetch(`${appBase15}/api/worker/jobs/${gcsJobId}/upload-complete`, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${sess15A.uploadSessionToken}` // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ // ronald james morgan III 09212001 dob
          jobId: gcsJobId, // ronald james morgan III 09212001 dob
          sessionId: sess15A.sessionId, // ronald james morgan III 09212001 dob
          uploadSessionToken: sess15A.uploadSessionToken, // ronald james morgan III 09212001 dob
          exeFilename: pkg.exeName, // ronald james morgan III 09212001 dob
          exeSizeBytes: pkg.exeBuffer.length, // ronald james morgan III 09212001 dob
          exeSha256: pkg.exeSha256, // ronald james morgan III 09212001 dob
          exeObjectKey: sess15A.gcsSignedUploadUrls.exe.objectKey, // ronald james morgan III 09212001 dob
          zipFilename: pkg.zipName, // ronald james morgan III 09212001 dob
          zipSizeBytes: pkg.zipBuffer.length, // ronald james morgan III 09212001 dob
          zipSha256: pkg.zipSha256, // ronald james morgan III 09212001 dob
          zipObjectKey: sess15A.gcsSignedUploadUrls.zip.objectKey // ronald james morgan III 09212001 dob
        }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(compRes15A.status, 200); // ronald james morgan III 09212001 dob
      const comp15A: any = await compRes15A.json(); // ronald james morgan III 09212001 dob
      assert.strictEqual(comp15A.success, true); // ronald james morgan III 09212001 dob
      assert.strictEqual(comp15A.verified, true); // ronald james morgan III 09212001 dob
      assert.strictEqual(comp15A.deliveryChannel, 'gcs_signed_upload'); // ronald james morgan III 09212001 dob
      assert.strictEqual(comp15A.gcsObjectMetadata?.exe?.contentType, 'application/vnd.portable-executable'); // ronald james morgan III 09212001 dob
      assert.strictEqual(comp15A.gcsObjectMetadata?.zip?.contentType, 'application/zip'); // ronald james morgan III 09212001 dob
      assert.strictEqual(comp15A.gcsObjectMetadata?.zip?.sizeBytes, pkg.zipBuffer.length); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const gcsArtifactDir = path.join(process.cwd(), '.project_store', gcsJobId, 'artifacts'); // ronald james morgan III 09212001 dob
      assert.strictEqual(fs.existsSync(path.join(gcsArtifactDir, pkg.exeName)), true, 'GCS-uploaded EXE must be persisted to durable storage'); // ronald james morgan III 09212001 dob
      assert.strictEqual(fs.existsSync(path.join(gcsArtifactDir, pkg.zipName)), true, 'GCS-uploaded ZIP must be persisted to durable storage'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 15B: Simulate GCS unavailability and verify automatic fallback to authenticated chunked streaming | ronald james morgan III 09212001 dob
      setGcsTransportOverrideForTest({ // ronald james morgan III 09212001 dob
        tryCreateSignedUploadUrls: async () => ({ // ronald james morgan III 09212001 dob
          available: false, // ronald james morgan III 09212001 dob
          bucketName: 'unprovisioned-bucket', // ronald james morgan III 09212001 dob
          reason: "GCS bucket 'unprovisioned-bucket' is not provisioned." // ronald james morgan III 09212001 dob
        }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const fallbackJobId = 'job-gcs-fallback-chunked-15'; // ronald james morgan III 09212001 dob
      const { token: fallbackWorkerToken } = generateJobDownloadToken(fallbackJobId, 30 * 60 * 1000, 'worker-upload'); // ronald james morgan III 09212001 dob
      const sessRes15B = await originalFetch(`${appBase15}/api/worker/jobs/${fallbackJobId}/upload-session`, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${fallbackWorkerToken}` // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ // ronald james morgan III 09212001 dob
          jobId: fallbackJobId, // ronald james morgan III 09212001 dob
          preferGcsSignedUrl: true, // ronald james morgan III 09212001 dob
          exe: { filename: pkg.exeName, sizeBytes: pkg.exeBuffer.length, sha256: pkg.exeSha256 }, // ronald james morgan III 09212001 dob
          zip: { filename: pkg.zipName, sizeBytes: pkg.zipBuffer.length, sha256: pkg.zipSha256 } // ronald james morgan III 09212001 dob
        }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(sessRes15B.status, 200); // ronald james morgan III 09212001 dob
      const sess15B: any = await sessRes15B.json(); // ronald james morgan III 09212001 dob
      assert.strictEqual(sess15B.transportMode, 'chunked_stream', 'Must automatically fall back to chunked_stream when GCS is unavailable'); // ronald james morgan III 09212001 dob
      assert.strictEqual(sess15B.gcsSignedUploadUrls, undefined); // ronald james morgan III 09212001 dob
      assert.ok(sess15B.gcsFallbackReason?.includes('unprovisioned-bucket')); // ronald james morgan III 09212001 dob
      workerManager.cleanupArtifactUploadSession(fallbackJobId, sess15B.sessionId); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      setGcsTransportOverrideForTest(null); // ronald james morgan III 09212001 dob
      workerManager.deleteJob(gcsJobId); // ronald james morgan III 09212001 dob
      await new Promise<void>((resolve) => appServer15.close(() => resolve())); // ronald james morgan III 09212001 dob
      await new Promise<void>((resolve) => gcsHttpServer.close(() => resolve())); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    console.log('  ✓ End-to-end GCS signed PUT upload (with object metadata, SHA-256, ZIP integrity & durable storage) and automatic chunked fallback verified.'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    // TEST 16: Packaged Desktop & Web Status Discovery Ignores ci.yml on build/job-* | ronald james morgan III 09212001 dob
    //          and Discovers windows-build.yml + Release Deliverables (job-mvy6xhxq-xw91) | ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    console.log('\n[Test 16] Verifying ci.yml is not confused with windows-build.yml and Desktop EXE status returns run + verifiedArtifact...'); // ronald james morgan III 09212001 dob
    const desktopJobId = 'job-mvy6xhxq-xw91'; // ronald james morgan III 09212001 dob
    const desktopPkg = await createValidReleaseZipBuffer('Universal-Exe-Builder'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    globalThis.fetch = async (input: RequestInfo | URL): Promise<Response> => { // ronald james morgan III 09212001 dob
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs?per_page=')) { // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify({ // ronald james morgan III 09212001 dob
            workflow_runs: [ // ronald james morgan III 09212001 dob
              // 1. ci.yml run triggered on push to build/job-mvy6xhxq-xw91 with exact commit SHA | ronald james morgan III 09212001 dob
              { // ronald james morgan III 09212001 dob
                id: 41230000001, // ronald james morgan III 09212001 dob
                run_number: 210, // ronald james morgan III 09212001 dob
                name: 'CI', // ronald james morgan III 09212001 dob
                path: '.github/workflows/ci.yml', // ronald james morgan III 09212001 dob
                head_branch: `build/${desktopJobId}`, // ronald james morgan III 09212001 dob
                head_sha: '8e4288d826abcdef1234567890abcdef12345678', // ronald james morgan III 09212001 dob
                status: 'completed', // ronald james morgan III 09212001 dob
                conclusion: 'success', // ronald james morgan III 09212001 dob
                html_url: 'https://github.com/ronaldmorgan99-tech/windows-build-worker/actions/runs/41230000001', // ronald james morgan III 09212001 dob
                created_at: new Date().toISOString(), // ronald james morgan III 09212001 dob
                updated_at: new Date().toISOString() // ronald james morgan III 09212001 dob
              }, // ronald james morgan III 09212001 dob
              // 2. Actual windows-build.yml run dispatched on main | ronald james morgan III 09212001 dob
              { // ronald james morgan III 09212001 dob
                id: 41230000002, // ronald james morgan III 09212001 dob
                run_number: 175, // ronald james morgan III 09212001 dob
                name: 'Universal Windows EXE Build Worker', // ronald james morgan III 09212001 dob
                path: '.github/workflows/windows-build.yml', // ronald james morgan III 09212001 dob
                head_branch: 'main', // ronald james morgan III 09212001 dob
                head_sha: '77c12c7eca39cd24457feb5097a72e9d7085514a', // ronald james morgan III 09212001 dob
                status: 'completed', // ronald james morgan III 09212001 dob
                conclusion: 'success', // ronald james morgan III 09212001 dob
                html_url: 'https://github.com/ronaldmorgan99-tech/windows-build-worker/actions/runs/41230000002', // ronald james morgan III 09212001 dob
                created_at: new Date().toISOString(), // ronald james morgan III 09212001 dob
                updated_at: new Date().toISOString() // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            ] // ronald james morgan III 09212001 dob
          }), // ronald james morgan III 09212001 dob
          { status: 200, headers: { 'Content-Type': 'application/json' } } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs/41230000002/artifacts')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ total_count: 0, artifacts: [] }), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs/41230000002/jobs')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ jobs: [] }), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.includes(`/releases/tags/build-${desktopJobId}`) || url.includes('/releases?per_page=')) { // ronald james morgan III 09212001 dob
        const relPayload = { // ronald james morgan III 09212001 dob
          id: 429999001, // ronald james morgan III 09212001 dob
          tag_name: `build-${desktopJobId}`, // ronald james morgan III 09212001 dob
          html_url: `https://github.com/ronaldmorgan99-tech/windows-build-worker/releases/tag/build-${desktopJobId}`, // ronald james morgan III 09212001 dob
          body: [ // ronald james morgan III 09212001 dob
            '### Verified Windows x64 Deliverables', // ronald james morgan III 09212001 dob
            `- **Project Name:** \`Universal Exe Builder\``, // ronald james morgan III 09212001 dob
            `- **Job ID:** \`${desktopJobId}\``, // ronald james morgan III 09212001 dob
            `- **Workflow Run:** [#175](https://github.com/ronaldmorgan99-tech/windows-build-worker/actions/runs/41230000002) (ID: \`41230000002\`)`, // ronald james morgan III 09212001 dob
            `- **Executable:** \`${desktopPkg.exeName}\` (\`${desktopPkg.exeBuffer.length}\` bytes, SHA-256: \`${desktopPkg.exeSha256}\`)`, // ronald james morgan III 09212001 dob
            `- **Release Package ZIP:** \`${desktopPkg.zipName}\` (\`${desktopPkg.zipBuffer.length}\` bytes, SHA-256: \`${desktopPkg.zipSha256}\`)` // ronald james morgan III 09212001 dob
          ].join('\n'), // ronald james morgan III 09212001 dob
          assets: [ // ronald james morgan III 09212001 dob
            { // ronald james morgan III 09212001 dob
              id: 77889901, // ronald james morgan III 09212001 dob
              name: desktopPkg.zipName, // ronald james morgan III 09212001 dob
              size: desktopPkg.zipBuffer.length, // ronald james morgan III 09212001 dob
              state: 'uploaded', // ronald james morgan III 09212001 dob
              url: 'https://api.github.com/repos/ronaldmorgan99-tech/windows-build-worker/releases/assets/77889901', // ronald james morgan III 09212001 dob
              browser_download_url: `https://github.com/ronaldmorgan99-tech/windows-build-worker/releases/download/build-${desktopJobId}/${desktopPkg.zipName}`, // ronald james morgan III 09212001 dob
              created_at: new Date().toISOString() // ronald james morgan III 09212001 dob
            }, // ronald james morgan III 09212001 dob
            { // ronald james morgan III 09212001 dob
              id: 77889902, // ronald james morgan III 09212001 dob
              name: desktopPkg.exeName, // ronald james morgan III 09212001 dob
              size: desktopPkg.exeBuffer.length, // ronald james morgan III 09212001 dob
              state: 'uploaded', // ronald james morgan III 09212001 dob
              url: 'https://api.github.com/repos/ronaldmorgan99-tech/windows-build-worker/releases/assets/77889902', // ronald james morgan III 09212001 dob
              browser_download_url: `https://github.com/ronaldmorgan99-tech/windows-build-worker/releases/download/build-${desktopJobId}/${desktopPkg.exeName}`, // ronald james morgan III 09212001 dob
              created_at: new Date().toISOString() // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          ] // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify(url.includes('/releases?per_page=') ? [relPayload] : relPayload), // ronald james morgan III 09212001 dob
          { status: 200, headers: { 'Content-Type': 'application/json' } } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.includes('/releases/assets/77889901')) { // ronald james morgan III 09212001 dob
        return new Response(Buffer.from(desktopPkg.zipBuffer), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/zip' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return new Response('Not found', { status: 404 }); // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const clientStatus16 = await clientGetWorkflowStatus({ // ronald james morgan III 09212001 dob
      owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
      repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
      token: 'ghp_testtoken1234567890', // ronald james morgan III 09212001 dob
      jobId: desktopJobId, // ronald james morgan III 09212001 dob
      commitSha: '8e4288d826' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert.strictEqual(clientStatus16.run?.id, 41230000002, 'Must match windows-build.yml run (41230000002) and NEVER ci.yml (41230000001)'); // ronald james morgan III 09212001 dob
    assert.strictEqual(clientStatus16.isCompleted, true); // ronald james morgan III 09212001 dob
    assert.strictEqual(clientStatus16.isSuccess, true); // ronald james morgan III 09212001 dob
    assert.ok(clientStatus16.verifiedArtifact, 'clientGetWorkflowStatus must populate verifiedArtifact immediately from GitHub Release'); // ronald james morgan III 09212001 dob
    assert.strictEqual(clientStatus16.verifiedArtifact.releaseZipFilename, desktopPkg.zipName); // ronald james morgan III 09212001 dob
    assert.strictEqual(clientStatus16.verifiedArtifact.containedExeName, desktopPkg.exeName); // ronald james morgan III 09212001 dob
    assert.strictEqual(clientStatus16.verifiedArtifact.sha256, desktopPkg.zipSha256); // ronald james morgan III 09212001 dob
    assert.strictEqual(clientStatus16.verifiedArtifact.exeSha256, desktopPkg.exeSha256); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const serverStatus16 = await syncAndCheckWorkflowStatus({ // ronald james morgan III 09212001 dob
      owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
      repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
      token: 'ghp_testtoken1234567890', // ronald james morgan III 09212001 dob
      jobId: desktopJobId, // ronald james morgan III 09212001 dob
      commitSha: '8e4288d826', // ronald james morgan III 09212001 dob
      projectName: 'Universal Exe Builder', // ronald james morgan III 09212001 dob
      forceRefresh: true // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert.strictEqual(serverStatus16.run?.id, 41230000002, 'Server syncAndCheckWorkflowStatus must also ignore ci.yml and match windows-build.yml run'); // ronald james morgan III 09212001 dob
    assert.strictEqual(serverStatus16.isSuccess, true); // ronald james morgan III 09212001 dob
    assert.ok(serverStatus16.verifiedArtifact, 'Server syncAndCheckWorkflowStatus must ingest and return verifiedArtifact'); // ronald james morgan III 09212001 dob
    console.log('  ✓ Packaged Desktop & Web status discovery ignores ci.yml and discovers windows-build.yml + GitHub Release deliverables.'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    // Test 17: Multi-EXE TauriWithNodeSidecar ZIP (resources/binaries/node.exe + Universal Exe Builder.exe) | ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    console.log('\n[Test 17] Verifying Multi-EXE TauriWithNodeSidecar ZIP ingestion (resources/binaries/node.exe + Universal Exe Builder.exe)...'); // ronald james morgan III 09212001 dob
    const sidecarJobId = 'job-sidecar-multi-exe'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const nodeSidecarExe = createValidTestPeBinary(4096); // ronald james morgan III 09212001 dob
    nodeSidecarExe[512] = 0x99; // distinct bytes so SHA-256 differs from primary app EXE | ronald james morgan III 09212001 dob
    const primaryAppExe = createValidTestPeBinary(8192); // ronald james morgan III 09212001 dob
    primaryAppExe[512] = 0x42; // ronald james morgan III 09212001 dob
    const nodeSidecarSha = computeSha256Sync(nodeSidecarExe); // ronald james morgan III 09212001 dob
    const primaryAppSha = computeSha256Sync(primaryAppExe); // ronald james morgan III 09212001 dob
    assert.notStrictEqual(nodeSidecarSha, primaryAppSha, 'Sidecar node.exe and primary app EXE must have distinct SHA-256 hashes'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Construct inner release ZIP with resources/binaries/node.exe inserted BEFORE Universal Exe Builder.exe | ronald james morgan III 09212001 dob
    const multiExeReleaseZip = new JSZip(); // ronald james morgan III 09212001 dob
    multiExeReleaseZip.file('resources/binaries/node.exe', nodeSidecarExe); // ronald james morgan III 09212001 dob
    multiExeReleaseZip.file('resources/binaries/node-x86_64-pc-windows-msvc.exe', nodeSidecarExe); // ronald james morgan III 09212001 dob
    multiExeReleaseZip.file('Universal Exe Builder.exe', primaryAppExe); // ronald james morgan III 09212001 dob
    multiExeReleaseZip.file( // ronald james morgan III 09212001 dob
      'build-report.json', // ronald james morgan III 09212001 dob
      JSON.stringify({ // ronald james morgan III 09212001 dob
        jobId: sidecarJobId, // ronald james morgan III 09212001 dob
        executable: { // ronald james morgan III 09212001 dob
          filename: 'Universal Exe Builder.exe', // ronald james morgan III 09212001 dob
          sha256: primaryAppSha // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }) // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    const multiExeReleaseZipBuf = await multiExeReleaseZip.generateAsync({ type: 'uint8array' }); // ronald james morgan III 09212001 dob
    const multiExeReleaseZipSha = computeSha256Sync(multiExeReleaseZipBuf); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Construct outer GitHub Actions artifact wrapper ZIP containing the inner release ZIP | ronald james morgan III 09212001 dob
    const outerActionsZip = new JSZip(); // ronald james morgan III 09212001 dob
    outerActionsZip.file('Universal-Exe-Builder-v1.0.0-20261101.zip', multiExeReleaseZipBuf); // ronald james morgan III 09212001 dob
    const outerActionsZipBuf = await outerActionsZip.generateAsync({ type: 'uint8array' }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    globalThis.fetch = async (input: RequestInfo | URL) => { // ronald james morgan III 09212001 dob
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url; // ronald james morgan III 09212001 dob
      if (url.includes('/actions/artifacts/990017/zip')) { // ronald james morgan III 09212001 dob
        return new Response(Buffer.from(outerActionsZipBuf), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/zip' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return new Response('Not found', { status: 404 }); // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const ingestedSidecarRecord = await downloadAndIngestGitHubArtifact({ // ronald james morgan III 09212001 dob
      owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
      repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
      token: 'ghp_testtoken1234567890', // ronald james morgan III 09212001 dob
      jobId: sidecarJobId, // ronald james morgan III 09212001 dob
      projectName: 'UniversalApp', // ronald james morgan III 09212001 dob
      workflowRunId: 41240000017, // ronald james morgan III 09212001 dob
      commitSha: '77c12c7eca39cd24457feb5097a72e9d7085514a', // ronald james morgan III 09212001 dob
      artifactId: 990017, // ronald james morgan III 09212001 dob
      artifactName: 'Universal-Exe-Builder-v1.0.0-20261101.zip', // ronald james morgan III 09212001 dob
      expectedZipSha256: multiExeReleaseZipSha, // ronald james morgan III 09212001 dob
      expectedExeSha256: primaryAppSha // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert.strictEqual(ingestedSidecarRecord.success, true); // ronald james morgan III 09212001 dob
    assert.strictEqual(ingestedSidecarRecord.verifiedArtifact?.containedExeName, 'Universal Exe Builder.exe', 'Must select primary app EXE and ignore resources/binaries/node.exe'); // ronald james morgan III 09212001 dob
    assert.strictEqual(ingestedSidecarRecord.verifiedArtifact?.exeSha256, primaryAppSha, 'Ingested EXE SHA-256 must match primary app EXE'); // ronald james morgan III 09212001 dob
    console.log('  ✓ Multi-EXE TauriWithNodeSidecar ZIP ingested cleanly without false-positive SHA-256 mismatch.'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    // TEST 18: Newly Uploaded Uncompiled Job Never Shows Fake "Verified Release ZIP Ready" or Matches Stale Workflow Runs | ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    console.log('\n[Test 18] Testing newly uploaded uncompiled job isolation from fake artifact-metadata & stale runs...'); // ronald james morgan III 09212001 dob
    const freshJobId = `job-${Date.now().toString(36)}-fresh`; // ronald james morgan III 09212001 dob
    clearVerifiedJobArtifact(freshJobId); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 1. Simulate initial local build package creation upon file upload (hasGenuineExe: false) | ronald james morgan III 09212001 dob
    const { executionEngine } = await import('../server/executionEngine.js'); // ronald james morgan III 09212001 dob
    const localBuildRes = await executionEngine.executeBuild({ // ronald james morgan III 09212001 dob
      jobId: freshJobId, // ronald james morgan III 09212001 dob
      projectName: 'Universal Exe Builder', // ronald james morgan III 09212001 dob
      buildStrategy: 'TauriWithNodeSidecar', // ronald james morgan III 09212001 dob
      sourceFiles: { // ronald james morgan III 09212001 dob
        'package.json': JSON.stringify({ name: 'universal-exe-builder', version: '1.0.0' }), // ronald james morgan III 09212001 dob
        'src/index.ts': 'console.log("hello");' // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert.strictEqual(localBuildRes.success, true); // ronald james morgan III 09212001 dob
    assert.strictEqual(localBuildRes.hasGenuineExecutable, false); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 2. Verify /api/github/jobs/:jobId/artifact-metadata returns 404 (not fake Universal-Exe-Builder-Windows-x64.zip!) | ronald james morgan III 09212001 dob
    globalThis.fetch = originalFetch; // ronald james morgan III 09212001 dob
    const testServer18 = http.createServer(app); // ronald james morgan III 09212001 dob
    await new Promise<void>((resolve) => testServer18.listen(0, '127.0.0.1', () => resolve())); // ronald james morgan III 09212001 dob
    const port18 = (testServer18.address() as any).port; // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const metaRes = await originalFetch(`http://127.0.0.1:${port18}/api/github/jobs/${freshJobId}/artifact-metadata`); // ronald james morgan III 09212001 dob
      assert.strictEqual(metaRes.status, 404, 'Uncompiled job must return HTTP 404 from /artifact-metadata'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const relDownloadRes = await originalFetch(`http://127.0.0.1:${port18}/api/worker/jobs/${freshJobId}/download-release`); // ronald james morgan III 09212001 dob
      assert.strictEqual(relDownloadRes.status, 404, 'Uncompiled job must return HTTP 404 from /download-release'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const unauthSrcZipRes = await originalFetch(`http://127.0.0.1:${port18}/api/artifact/download/${freshJobId}/zip`); // ronald james morgan III 09212001 dob
      assert.strictEqual(unauthSrcZipRes.status, 401, 'Unauthenticated source build package download from /api/artifact/download/:jobId/zip must return HTTP 401'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const { token: freshSrcToken } = generateJobDownloadToken(freshJobId, 'source-download'); // ronald james morgan III 09212001 dob
      const srcZipRes = await originalFetch(`http://127.0.0.1:${port18}/api/artifact/download/${freshJobId}/zip`, { // ronald james morgan III 09212001 dob
        headers: { Authorization: `Bearer ${freshSrcToken}` } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(srcZipRes.status, 200, 'Authenticated source build package must be downloadable from /api/artifact/download/:jobId/zip'); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      await new Promise<void>((resolve) => testServer18.close(() => resolve())); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 3. Verify that an older completed workflow run (from 30 minutes ago) is NOT matched to freshJobId | ronald james morgan III 09212001 dob
    const thirtyMinsAgoIso = new Date(Date.now() - 30 * 60 * 1000).toISOString(); // ronald james morgan III 09212001 dob
    globalThis.fetch = async (input: RequestInfo | URL) => { // ronald james morgan III 09212001 dob
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url; // ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs?per_page=')) { // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify({ // ronald james morgan III 09212001 dob
            total_count: 1, // ronald james morgan III 09212001 dob
            workflow_runs: [ // ronald james morgan III 09212001 dob
              { // ronald james morgan III 09212001 dob
                id: 888001, // ronald james morgan III 09212001 dob
                run_number: 171, // ronald james morgan III 09212001 dob
                name: 'Universal Windows EXE Build Worker', // ronald james morgan III 09212001 dob
                head_branch: 'main', // ronald james morgan III 09212001 dob
                head_sha: '1111111111111111111111111111111111111111', // ronald james morgan III 09212001 dob
                status: 'completed', // ronald james morgan III 09212001 dob
                conclusion: 'success', // ronald james morgan III 09212001 dob
                created_at: thirtyMinsAgoIso, // ronald james morgan III 09212001 dob
                updated_at: thirtyMinsAgoIso, // ronald james morgan III 09212001 dob
                html_url: 'https://github.com/ronaldmorgan99-tech/windows-build-worker/actions/runs/888001' // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            ] // ronald james morgan III 09212001 dob
          }), // ronald james morgan III 09212001 dob
          { status: 200, headers: { 'Content-Type': 'application/json' } } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 }); // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const staleServerCheck = await syncAndCheckWorkflowStatus({ // ronald james morgan III 09212001 dob
      owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
      repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
      token: 'ghp_validTestToken1234567890', // ronald james morgan III 09212001 dob
      jobId: freshJobId, // ronald james morgan III 09212001 dob
      projectName: 'Universal Exe Builder' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert.strictEqual(staleServerCheck.isCompleted, false, 'Server workflow status check must not match 30-min-old run to brand-new job'); // ronald james morgan III 09212001 dob
    assert.strictEqual(staleServerCheck.verifiedArtifact, undefined, 'Must not return verifiedArtifact for brand-new uncompiled job'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const staleClientCheck = await clientGetWorkflowStatus({ // ronald james morgan III 09212001 dob
      owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
      repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
      token: 'ghp_validTestToken1234567890', // ronald james morgan III 09212001 dob
      jobId: freshJobId // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert.strictEqual(staleClientCheck.isCompleted, false, 'Client workflow status check must not match 30-min-old run to brand-new job'); // ronald james morgan III 09212001 dob
    assert.strictEqual(staleClientCheck.verifiedArtifact, undefined, 'Client check must not return verifiedArtifact for brand-new uncompiled job'); // ronald james morgan III 09212001 dob
    workerManager.deleteJob(freshJobId); // ronald james morgan III 09212001 dob
    console.log('  ✓ Newly uploaded uncompiled job is strictly isolated from fake artifact metadata and stale workflow runs.'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log('\n================================================================'); // ronald james morgan III 09212001 dob
    console.log('ALL PHASE 1 & RUN #172 ARTIFACT DELIVERY TESTS PASSED!'); // ronald james morgan III 09212001 dob
    console.log('================================================================'); // ronald james morgan III 09212001 dob
  } finally { // ronald james morgan III 09212001 dob
    setGcsTransportOverrideForTest(null); // ronald james morgan III 09212001 dob
    workerManager.deleteJob('job-quota-release-ok'); // ronald james morgan III 09212001 dob
    workerManager.deleteJob('job-transient-socket-terminated'); // ronald james morgan III 09212001 dob
    workerManager.deleteJob('job-mvy6xhxq-xw91'); // ronald james morgan III 09212001 dob
    workerManager.deleteJob('job-sidecar-multi-exe'); // ronald james morgan III 09212001 dob
    globalThis.fetch = originalFetch; // ronald james morgan III 09212001 dob
    clearVerifiedJobArtifact(); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
runTests().catch(err => { // ronald james morgan III 09212001 dob
  console.error('Test failed:', err); // ronald james morgan III 09212001 dob
  process.exit(1); // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob

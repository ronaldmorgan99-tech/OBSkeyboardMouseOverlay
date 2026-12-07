import assert from 'node:assert'; // ronald james morgan III 09212001 dob
import { execFileSync } from 'node:child_process'; // ronald james morgan III 09212001 dob
import crypto from 'node:crypto'; // ronald james morgan III 09212001 dob
import fs from 'node:fs'; // ronald james morgan III 09212001 dob
import http from 'node:http'; // ronald james morgan III 09212001 dob
import net from 'node:net'; // ronald james morgan III 09212001 dob
import os from 'node:os'; // ronald james morgan III 09212001 dob
import path from 'node:path'; // ronald james morgan III 09212001 dob
import JSZip from 'jszip'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  validateSigningSecretStrength, // ronald james morgan III 09212001 dob
  getWorkerSigningSecret, // ronald james morgan III 09212001 dob
  computeSigningKeyId, // ronald james morgan III 09212001 dob
  setWorkerSecurityTestOverrides, // ronald james morgan III 09212001 dob
  generateWorkerJobToken, // ronald james morgan III 09212001 dob
  verifyWorkerJobToken, // ronald james morgan III 09212001 dob
  verifyGitHubActionsOidcToken, // ronald james morgan III 09212001 dob
  setOidcJwksOverrideForTests, // ronald james morgan III 09212001 dob
  resetOidcReplayStateForTests, // ronald james morgan III 09212001 dob
  clearInMemoryOidcReplayStateOnlyForTests, // ronald james morgan III 09212001 dob
  setForceOidcReplayStoreUnavailableForTests, // ronald james morgan III 09212001 dob
  setOidcReplayStoreForTests, // ronald james morgan III 09212001 dob
  RedisOidcReplayStore, // ronald james morgan III 09212001 dob
  EmbeddedRedisRespServer, // ronald james morgan III 09212001 dob
  redactSensitiveDiagnostics // ronald james morgan III 09212001 dob
} from '../server/workerAuthSecurity.ts'; // ronald james morgan III 09212001 dob
import { sanitizeTokenString } from '../src/services/nativeHttpTransport.ts'; // ronald james morgan III 09212001 dob
import { stripCredentialsFromCallbackUrl } from '../server/gitHubRepoSync.ts'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  generateWindowsBuildWorkflow, // ronald james morgan III 09212001 dob
  validateWorkflowYaml // ronald james morgan III 09212001 dob
} from '../src/utils/workflowGenerator.ts'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  getExpectedReleaseTag, // ronald james morgan III 09212001 dob
  parseGitHubReleaseMetadata, // ronald james morgan III 09212001 dob
  matchReleaseToJob // ronald james morgan III 09212001 dob
} from '../src/utils/releaseMetadata.ts'; // ronald james morgan III 09212001 dob
import { workerManager } from '../server/workerManager.ts'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  app, // ronald james morgan III 09212001 dob
  generateJobDownloadToken, // ronald james morgan III 09212001 dob
  verifyJobDownloadToken, // ronald james morgan III 09212001 dob
  buildAuthenticatedWorkerCallbackUrl, // ronald james morgan III 09212001 dob
  ensureWorkerMachineApiNginxProxy, // ronald james morgan III 09212001 dob
  verifyNginxWorkerLocationConfig, // ronald james morgan III 09212001 dob
  CANONICAL_NGINX_WORKER_LOCATION_REGEX, // ronald james morgan III 09212001 dob
  REQUIRED_NGINX_WORKER_ROUTE_MARKERS, // ronald james morgan III 09212001 dob
  REQUIRED_NGINX_WORKER_CONCRETE_TEST_PATHS, // ronald james morgan III 09212001 dob
  FORBIDDEN_NGINX_WORKER_CONCRETE_TEST_PATHS, // ronald james morgan III 09212001 dob
  FORBIDDEN_NGINX_EXPORT_ROUTE_MARKERS, // ronald james morgan III 09212001 dob
  buildSafeWorkerJobStatusResponse // ronald james morgan III 09212001 dob
} from '../server.ts'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  syncAndCheckWorkflowStatus, // ronald james morgan III 09212001 dob
  clearVerifiedJobArtifact // ronald james morgan III 09212001 dob
} from '../server/gitHubArtifactSync.ts'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  clientGetWorkflowStatus // ronald james morgan III 09212001 dob
} from '../src/services/clientGitHubService.ts'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  downloadBuildArtifact, // ronald james morgan III 09212001 dob
  fetchLocalServerArtifactBufferChunked, // ronald james morgan III 09212001 dob
  ArtifactVerificationError // ronald james morgan III 09212001 dob
} from '../src/services/desktopArtifactDownloader.ts'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  setJobSourceDownloadToken, // ronald james morgan III 09212001 dob
  getJobSourceDownloadToken, // ronald james morgan III 09212001 dob
  clearJobSourceDownloadToken, // ronald james morgan III 09212001 dob
  buildSourceDownloadAuthHeaders, // ronald james morgan III 09212001 dob
  assertUrlHasNoQueryCredentials, // ronald james morgan III 09212001 dob
  fetchJobSourceFilesAuthenticated, // ronald james morgan III 09212001 dob
  fetchJobSourceBase64Authenticated, // ronald james morgan III 09212001 dob
  fetchProjectDiagnosticsAuthenticated // ronald james morgan III 09212001 dob
} from '../src/utils/jobAuthTokenStore.ts'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function computeSha256(buf: Uint8Array | Buffer): string { // ronald james morgan III 09212001 dob
  return crypto.createHash('sha256').update(buf).digest('hex'); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function createValidPe32PlusExecutableBuffer(totalSize: number = 65536): Buffer { // ronald james morgan III 09212001 dob
  const size = Math.max(totalSize, 4096); // ronald james morgan III 09212001 dob
  const buf = Buffer.alloc(size, 0); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // DOS Header: 'MZ' (0x5A4D) | ronald james morgan III 09212001 dob
  buf.writeUInt16LE(0x5a4d, 0); // ronald james morgan III 09212001 dob
  const peOffset = 0x80; // ronald james morgan III 09212001 dob
  buf.writeUInt32LE(peOffset, 0x3c); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // PE Signature: 'PE\0\0' | ronald james morgan III 09212001 dob
  buf.writeUInt32LE(0x00004550, peOffset); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // COFF File Header (20 bytes at peOffset + 4) | ronald james morgan III 09212001 dob
  const coffOffset = peOffset + 4; // ronald james morgan III 09212001 dob
  buf.writeUInt16LE(0x8664, coffOffset + 0); // Machine: IMAGE_FILE_MACHINE_AMD64 | ronald james morgan III 09212001 dob
  buf.writeUInt16LE(2, coffOffset + 2); // NumberOfSections: 2 | ronald james morgan III 09212001 dob
  buf.writeUInt32LE(Math.floor(Date.now() / 1000), coffOffset + 4); // ronald james morgan III 09212001 dob
  buf.writeUInt16LE(0xf0, coffOffset + 16); // SizeOfOptionalHeader: 240 (PE32+) | ronald james morgan III 09212001 dob
  buf.writeUInt16LE(0x0022, coffOffset + 18); // Characteristics: EXECUTABLE_IMAGE | LARGE_ADDRESS_AWARE | ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Optional Header (PE32+ Magic 0x020B) | ronald james morgan III 09212001 dob
  const optOffset = coffOffset + 20; // ronald james morgan III 09212001 dob
  buf.writeUInt16LE(0x020b, optOffset + 0); // Magic: PE32+ (64-bit) | ronald james morgan III 09212001 dob
  buf.writeUInt8(14, optOffset + 2); // MajorLinkerVersion | ronald james morgan III 09212001 dob
  buf.writeUInt8(38, optOffset + 3); // MinorLinkerVersion | ronald james morgan III 09212001 dob
  buf.writeUInt32LE(0x4000, optOffset + 4); // SizeOfCode | ronald james morgan III 09212001 dob
  buf.writeUInt32LE(0x1000, optOffset + 16); // AddressOfEntryPoint | ronald james morgan III 09212001 dob
  buf.writeBigUInt64LE(0x140000000n, optOffset + 24); // ImageBase | ronald james morgan III 09212001 dob
  buf.writeUInt32LE(0x1000, optOffset + 32); // SectionAlignment | ronald james morgan III 09212001 dob
  buf.writeUInt32LE(0x0200, optOffset + 36); // FileAlignment | ronald james morgan III 09212001 dob
  buf.writeUInt32LE(0x10000, optOffset + 56); // SizeOfImage | ronald james morgan III 09212001 dob
  buf.writeUInt32LE(0x0400, optOffset + 60); // SizeOfHeaders | ronald james morgan III 09212001 dob
  buf.writeUInt16LE(2, optOffset + 68); // Subsystem: IMAGE_SUBSYSTEM_WINDOWS_GUI (2) | ronald james morgan III 09212001 dob
  buf.writeUInt32LE(16, optOffset + 108); // NumberOfRvaAndSizes | ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Section 1: .text | ronald james morgan III 09212001 dob
  const sec1Offset = optOffset + 0xf0; // ronald james morgan III 09212001 dob
  buf.write('.text\0\0\0', sec1Offset, 8, 'ascii'); // ronald james morgan III 09212001 dob
  buf.writeUInt32LE(0x2000, sec1Offset + 8); // ronald james morgan III 09212001 dob
  buf.writeUInt32LE(0x1000, sec1Offset + 12); // ronald james morgan III 09212001 dob
  buf.writeUInt32LE(0x2000, sec1Offset + 16); // ronald james morgan III 09212001 dob
  buf.writeUInt32LE(0x0400, sec1Offset + 20); // ronald james morgan III 09212001 dob
  buf.writeUInt32LE(0x60000020, sec1Offset + 36); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Section 2: .rdata | ronald james morgan III 09212001 dob
  const sec2Offset = sec1Offset + 40; // ronald james morgan III 09212001 dob
  buf.write('.rdata\0\0', sec2Offset, 8, 'ascii'); // ronald james morgan III 09212001 dob
  buf.writeUInt32LE(0x2000, sec2Offset + 8); // ronald james morgan III 09212001 dob
  buf.writeUInt32LE(0x3000, sec2Offset + 12); // ronald james morgan III 09212001 dob
  buf.writeUInt32LE(0x2000, sec2Offset + 16); // ronald james morgan III 09212001 dob
  buf.writeUInt32LE(0x2400, sec2Offset + 20); // ronald james morgan III 09212001 dob
  buf.writeUInt32LE(0x40000040, sec2Offset + 36); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  for (let i = 0x0400; i < size; i += 4) { // ronald james morgan III 09212001 dob
    buf.writeUInt32LE((((i * 2654435761) >>> 0) ^ 0x5a5aa5a5) >>> 0, i); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  buf.write('WebView2Loader.dll\0user32.dll\0kernel32.dll\0', 0x2500, 'ascii'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return buf; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
async function createReleasePackageFixture(projectName: string, jobId: string) { // ronald james morgan III 09212001 dob
  const exeName = `${projectName}.exe`; // ronald james morgan III 09212001 dob
  const zipName = `${projectName}-v1.0.0-20260330.zip`; // ronald james morgan III 09212001 dob
  const exeBuffer = createValidPe32PlusExecutableBuffer(65536); // ronald james morgan III 09212001 dob
  const exeSha256 = computeSha256(exeBuffer); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const zip = new JSZip(); // ronald james morgan III 09212001 dob
  zip.file(exeName, exeBuffer); // ronald james morgan III 09212001 dob
  zip.file('README.txt', `Release Package for ${projectName}\nJob ID: ${jobId}\n`); // ronald james morgan III 09212001 dob
  zip.file( // ronald james morgan III 09212001 dob
    'build-manifest.json', // ronald james morgan III 09212001 dob
    JSON.stringify( // ronald james morgan III 09212001 dob
      { // ronald james morgan III 09212001 dob
        jobId, // ronald james morgan III 09212001 dob
        projectName, // ronald james morgan III 09212001 dob
        executable: exeName, // ronald james morgan III 09212001 dob
        exeSizeBytes: exeBuffer.length, // ronald james morgan III 09212001 dob
        exeSha256 // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
      null, // ronald james morgan III 09212001 dob
      2 // ronald james morgan III 09212001 dob
    ) // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
  zip.file( // ronald james morgan III 09212001 dob
    'verification-report.json', // ronald james morgan III 09212001 dob
    JSON.stringify( // ronald james morgan III 09212001 dob
      { // ronald james morgan III 09212001 dob
        peVerified: true, // ronald james morgan III 09212001 dob
        machine: '0x8664', // ronald james morgan III 09212001 dob
        magic: '0x20b', // ronald james morgan III 09212001 dob
        smokeTestExitCode: 0 // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
      null, // ronald james morgan III 09212001 dob
      2 // ronald james morgan III 09212001 dob
    ) // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const zipUint8 = await zip.generateAsync({ // ronald james morgan III 09212001 dob
    type: 'uint8array', // ronald james morgan III 09212001 dob
    compression: 'DEFLATE', // ronald james morgan III 09212001 dob
    compressionOptions: { level: 6 } // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
  const zipBuffer = Buffer.from(zipUint8); // ronald james morgan III 09212001 dob
  const zipSha256 = computeSha256(zipBuffer); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    exeName, // ronald james morgan III 09212001 dob
    zipName, // ronald james morgan III 09212001 dob
    exeBuffer, // ronald james morgan III 09212001 dob
    exeSha256, // ronald james morgan III 09212001 dob
    zipBuffer, // ronald james morgan III 09212001 dob
    zipSha256 // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function signTestOidcJwt( // ronald james morgan III 09212001 dob
  privateKey: crypto.KeyObject, // ronald james morgan III 09212001 dob
  kid: string, // ronald james morgan III 09212001 dob
  claims: Record<string, any> // ronald james morgan III 09212001 dob
): string { // ronald james morgan III 09212001 dob
  const header = { // ronald james morgan III 09212001 dob
    alg: 'RS256', // ronald james morgan III 09212001 dob
    typ: 'JWT', // ronald james morgan III 09212001 dob
    kid // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
  const headerB64 = Buffer.from(JSON.stringify(header), 'utf8').toString('base64url'); // ronald james morgan III 09212001 dob
  const payloadB64 = Buffer.from(JSON.stringify(claims), 'utf8').toString('base64url'); // ronald james morgan III 09212001 dob
  const signingInput = `${headerB64}.${payloadB64}`; // ronald james morgan III 09212001 dob
  const sig = crypto.createSign('RSA-SHA256').update(signingInput, 'utf8').sign(privateKey); // ronald james morgan III 09212001 dob
  return `${signingInput}.${sig.toString('base64url')}`; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
async function runPhase41SecurityTests() { // ronald james morgan III 09212001 dob
  console.log('================================================================================'); // ronald james morgan III 09212001 dob
  console.log('PHASE 4.1 — SECURITY HARDENING, OIDC AUTH & LIVE RELEASE RETRIEVAL TEST SUITE'); // ronald james morgan III 09212001 dob
  console.log('================================================================================\n'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const originalFetch = globalThis.fetch; // ronald james morgan III 09212001 dob
  let passedGroups = 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Generate ephemeral RSA keypair for OIDC JWKS testing | ronald james morgan III 09212001 dob
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 }); // ronald james morgan III 09212001 dob
  const { privateKey: wrongPrivateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 }); // ronald james morgan III 09212001 dob
  const jwk = publicKey.export({ format: 'jwk' }) as Record<string, any>; // ronald james morgan III 09212001 dob
  const testKid = 'github-actions-oidc-key-2026-04'; // ronald james morgan III 09212001 dob
  setOidcJwksOverrideForTests([ // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      kty: String(jwk.kty || 'RSA'), // ronald james morgan III 09212001 dob
      n: String(jwk.n || ''), // ronald james morgan III 09212001 dob
      e: String(jwk.e || 'AQAB'), // ronald james morgan III 09212001 dob
      kid: testKid, // ronald james morgan III 09212001 dob
      use: 'sig', // ronald james morgan III 09212001 dob
      alg: 'RS256' // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  ]); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    // TEST 1: Missing signing secret in production -> fails closed | ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    console.log('[Test 1] Verifying missing signing secret in production fails closed...'); // ronald james morgan III 09212001 dob
    const missingCheck = validateSigningSecretStrength(undefined); // ronald james morgan III 09212001 dob
    assert.strictEqual(missingCheck.valid, false); // ronald james morgan III 09212001 dob
    assert.strictEqual(missingCheck.reasonCode, 'WORKER_SIGNING_SECRET_MISSING'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    setWorkerSecurityTestOverrides({ // ronald james morgan III 09212001 dob
      nodeEnv: 'production', // ronald james morgan III 09212001 dob
      signingSecret: '' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert.throws( // ronald james morgan III 09212001 dob
      () => getWorkerSigningSecret(), // ronald james morgan III 09212001 dob
      /WORKER_SIGNING_SECRET_INVALID/, // ronald james morgan III 09212001 dob
      'Production environment without WORKER_SIGNING_SECRET must fail closed' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    setWorkerSecurityTestOverrides(null); // ronald james morgan III 09212001 dob
    passedGroups++; // ronald james morgan III 09212001 dob
    console.log('  ✓ Missing signing secret in production fails closed.'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    // TEST 2: Weak signing secret (< 32 chars) -> rejected | ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    console.log('[Test 2] Verifying weak signing secret (< 32 chars) is rejected...'); // ronald james morgan III 09212001 dob
    const shortSecretCheck = validateSigningSecretStrength('too-short-secret-12345'); // ronald james morgan III 09212001 dob
    assert.strictEqual(shortSecretCheck.valid, false); // ronald james morgan III 09212001 dob
    assert.strictEqual(shortSecretCheck.reasonCode, 'WORKER_SIGNING_SECRET_TOO_SHORT'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    setWorkerSecurityTestOverrides({ // ronald james morgan III 09212001 dob
      nodeEnv: 'production', // ronald james morgan III 09212001 dob
      signingSecret: 'short-secret-under-32-chars' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert.throws( // ronald james morgan III 09212001 dob
      () => getWorkerSigningSecret(), // ronald james morgan III 09212001 dob
      /at least 32 characters/, // ronald james morgan III 09212001 dob
      'Production must reject signing secrets shorter than 32 characters' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    setWorkerSecurityTestOverrides(null); // ronald james morgan III 09212001 dob
    passedGroups++; // ronald james morgan III 09212001 dob
    console.log('  ✓ Weak signing secret (< 32 chars) is rejected.'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    // TEST 3: Retired fallback secret ('universal-windows-builder-secret-key-2026') -> rejected | ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    console.log('[Test 3] Verifying retired fallback secret is permanently rejected...'); // ronald james morgan III 09212001 dob
    const retiredSecret = 'universal-' + 'windows-builder-secret-key-2026'; // ronald james morgan III 09212001 dob
    const retiredCheck = validateSigningSecretStrength(retiredSecret); // ronald james morgan III 09212001 dob
    assert.strictEqual(retiredCheck.valid, false); // ronald james morgan III 09212001 dob
    assert.strictEqual(retiredCheck.reasonCode, 'WORKER_SIGNING_SECRET_PLACEHOLDER'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    setWorkerSecurityTestOverrides({ // ronald james morgan III 09212001 dob
      nodeEnv: 'production', // ronald james morgan III 09212001 dob
      signingSecret: retiredSecret // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert.throws( // ronald james morgan III 09212001 dob
      () => getWorkerSigningSecret(), // ronald james morgan III 09212001 dob
      /prohibited placeholder or retired default fallback/, // ronald james morgan III 09212001 dob
      'Retired hardcoded fallback secret must be rejected even though it is > 32 chars' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    setWorkerSecurityTestOverrides(null); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Also verify source files do not contain the retired fallback secret literal | ronald james morgan III 09212001 dob
    const serverTsSource = fs.readFileSync(path.join(process.cwd(), 'server.ts'), 'utf8'); // ronald james morgan III 09212001 dob
    const workerMgrSource = fs.readFileSync(path.join(process.cwd(), 'server/workerManager.ts'), 'utf8'); // ronald james morgan III 09212001 dob
    assert.strictEqual( // ronald james morgan III 09212001 dob
      serverTsSource.includes(retiredSecret), // ronald james morgan III 09212001 dob
      false, // ronald james morgan III 09212001 dob
      'server.ts must not contain the retired hardcoded fallback secret' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    assert.strictEqual( // ronald james morgan III 09212001 dob
      workerMgrSource.includes(retiredSecret), // ronald james morgan III 09212001 dob
      false, // ronald james morgan III 09212001 dob
      'server/workerManager.ts must not contain the retired hardcoded fallback secret' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    passedGroups++; // ronald james morgan III 09212001 dob
    console.log('  ✓ Retired fallback secret is permanently rejected and removed from server.ts & workerManager.ts.'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    // TEST 4: Valid rotated signing secret, compromise vs. rolling rotation & revocation cutoff | ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    console.log('[Test 4] Verifying rotated signing secret, compromise vs rolling rotation, and pre-cutoff token revocation...'); // ronald james morgan III 09212001 dob
    const strongSecretCurrent = crypto.randomBytes(32).toString('hex'); // ronald james morgan III 09212001 dob
    const strongSecretPrev = crypto.randomBytes(32).toString('hex'); // ronald james morgan III 09212001 dob
    const cutoffMs = Date.now() - 10_000; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    setWorkerSecurityTestOverrides({ // ronald james morgan III 09212001 dob
      nodeEnv: 'production', // ronald james morgan III 09212001 dob
      signingSecret: strongSecretCurrent, // ronald james morgan III 09212001 dob
      previousSigningSecret: strongSecretPrev, // ronald james morgan III 09212001 dob
      revokedBeforeMs: cutoffMs // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const newMint = generateWorkerJobToken('job-rot-test-4', 60_000, 'worker-upload'); // ronald james morgan III 09212001 dob
    const newVerify = verifyWorkerJobToken('job-rot-test-4', newMint.token, 'worker-upload'); // ronald james morgan III 09212001 dob
    assert.strictEqual(newVerify.valid, true, 'Token minted with strong rotated secret must be accepted'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Legacy v1 token format (`jobId:expiresAt.hmac`) signed with retired secret or old secret must be rejected | ronald james morgan III 09212001 dob
    const legacyExpiresAt = Date.now() + 3600_000; // ronald james morgan III 09212001 dob
    const legacyPayload = `job-rot-test-4:${legacyExpiresAt}`; // ronald james morgan III 09212001 dob
    const legacySig = crypto // ronald james morgan III 09212001 dob
      .createHmac('sha256', retiredSecret) // ronald james morgan III 09212001 dob
      .update(legacyPayload) // ronald james morgan III 09212001 dob
      .digest('hex'); // ronald james morgan III 09212001 dob
    const legacyToken = `${legacyPayload}.${legacySig}`; // ronald james morgan III 09212001 dob
    const legacyVerify = verifyWorkerJobToken('job-rot-test-4', legacyToken, 'worker-upload'); // ronald james morgan III 09212001 dob
    assert.strictEqual(legacyVerify.valid, false, 'Token signed with retired secret must be rejected'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Token issued before revocation cutoff (`iat < cutoffMs`) must be rejected even with valid signature and kid | ronald james morgan III 09212001 dob
    const preCutoffClaims = { // ronald james morgan III 09212001 dob
      v: 2, // ronald james morgan III 09212001 dob
      kid: computeSigningKeyId(strongSecretCurrent), // ronald james morgan III 09212001 dob
      jobId: 'job-rot-test-4', // ronald james morgan III 09212001 dob
      scope: 'worker-upload', // ronald james morgan III 09212001 dob
      iat: cutoffMs - 60_000, // ronald james morgan III 09212001 dob
      exp: Date.now() + 60_000, // ronald james morgan III 09212001 dob
      jti: 'precutoff1234' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
    const preCutoffPayloadB64 = Buffer.from(JSON.stringify(preCutoffClaims), 'utf8').toString('base64url'); // ronald james morgan III 09212001 dob
    const preCutoffSig = crypto // ronald james morgan III 09212001 dob
      .createHmac('sha256', strongSecretCurrent) // ronald james morgan III 09212001 dob
      .update(`v2.${preCutoffPayloadB64}`, 'utf8') // ronald james morgan III 09212001 dob
      .digest('base64url'); // ronald james morgan III 09212001 dob
    const preCutoffToken = `v2.${preCutoffPayloadB64}.${preCutoffSig}`; // ronald james morgan III 09212001 dob
    const preCutoffVerify = verifyWorkerJobToken('job-rot-test-4', preCutoffToken, 'worker-upload'); // ronald james morgan III 09212001 dob
    assert.strictEqual(preCutoffVerify.valid, false); // ronald james morgan III 09212001 dob
    assert.strictEqual(preCutoffVerify.reasonCode, 'TOKEN_REVOKED_BY_CUTOFF'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 4B: Legacy Format 2 (`<expiresAtMs>.<hex-hmac>`) token signed with active strong secret MUST BE REJECTED across all scopes | ronald james morgan III 09212001 dob
    const activeLegacyExp = Date.now() + 3600_000; // ronald james morgan III 09212001 dob
    const activeLegacySig = crypto // ronald james morgan III 09212001 dob
      .createHmac('sha256', strongSecretCurrent) // ronald james morgan III 09212001 dob
      .update(`job-rot-test-4:${activeLegacyExp}`) // ronald james morgan III 09212001 dob
      .digest('hex'); // ronald james morgan III 09212001 dob
    const activeLegacyToken = `${activeLegacyExp}.${activeLegacySig}`; // ronald james morgan III 09212001 dob
    const activeLegacyUploadCheck = verifyWorkerJobToken('job-rot-test-4', activeLegacyToken, 'worker-upload'); // ronald james morgan III 09212001 dob
    assert.strictEqual(activeLegacyUploadCheck.valid, false, 'Legacy <exp>.<hmac> format must be rejected for worker-upload'); // ronald james morgan III 09212001 dob
    assert.strictEqual(activeLegacyUploadCheck.reasonCode, 'LEGACY_TOKEN_FORMAT_REVOKED'); // ronald james morgan III 09212001 dob
    const activeLegacySourceCheck = verifyWorkerJobToken('job-rot-test-4', activeLegacyToken, 'source-download'); // ronald james morgan III 09212001 dob
    assert.strictEqual(activeLegacySourceCheck.valid, false, 'Legacy <exp>.<hmac> format must also be rejected for source-download'); // ronald james morgan III 09212001 dob
    assert.strictEqual(activeLegacySourceCheck.reasonCode, 'LEGACY_TOKEN_FORMAT_REVOKED'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 4C: Run #178 (`job-mvzlaxaz-gjsr`) token issued on 2026-11-02T19:00:00Z (1793646000000 ms) | ronald james morgan III 09212001 dob
    // MUST be rejected even if signed with active strong secret! | ronald james morgan III 09212001 dob
    const nov2Run178Iat = Date.parse('2026-11-02T19:00:00.000Z'); // ronald james morgan III 09212001 dob
    setWorkerSecurityTestOverrides({ // ronald james morgan III 09212001 dob
      nodeEnv: 'production', // ronald james morgan III 09212001 dob
      signingSecret: strongSecretCurrent, // ronald james morgan III 09212001 dob
      previousSigningSecret: null, // ronald james morgan III 09212001 dob
      revokedBeforeMs: 0 // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    const run178IncidentToken = generateWorkerJobToken({ // ronald james morgan III 09212001 dob
      jobId: 'job-mvzlaxaz-gjsr', // ronald james morgan III 09212001 dob
      scope: 'worker-upload', // ronald james morgan III 09212001 dob
      issuedAtMs: nov2Run178Iat, // ronald james morgan III 09212001 dob
      ttlMs: 30 * 24 * 3600_000 // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    const run178IncidentCheck = verifyWorkerJobToken('job-mvzlaxaz-gjsr', run178IncidentToken.token, 'worker-upload'); // ronald james morgan III 09212001 dob
    assert.strictEqual(run178IncidentCheck.valid, false, 'Run #178 Nov 2, 2026 token must be rejected'); // ronald james morgan III 09212001 dob
    assert.strictEqual(run178IncidentCheck.reasonCode, 'REVOKED_INCIDENT_CREDENTIAL'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 4D: COMPROMISE KEY ROTATION (Default mode = 'compromise'): | ronald james morgan III 09212001 dob
    // Even if WORKER_SIGNING_SECRET_PREVIOUS is set and an attacker mints a token with a brand-new `iat >= cutoffMs`, | ronald james morgan III 09212001 dob
    // it MUST be rejected with PREVIOUS_KEY_COMPROMISED_OR_DISABLED! | ronald james morgan III 09212001 dob
    const freshForgedWithCompromisedPrevKey = generateWorkerJobToken({ // ronald james morgan III 09212001 dob
      jobId: 'job-rot-test-4', // ronald james morgan III 09212001 dob
      scope: 'worker-upload', // ronald james morgan III 09212001 dob
      issuedAtMs: Date.now(), // ronald james morgan III 09212001 dob
      secretOverride: strongSecretPrev // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    setWorkerSecurityTestOverrides({ // ronald james morgan III 09212001 dob
      nodeEnv: 'production', // ronald james morgan III 09212001 dob
      signingSecret: strongSecretCurrent, // ronald james morgan III 09212001 dob
      previousSigningSecret: strongSecretPrev, // ronald james morgan III 09212001 dob
      revokedBeforeMs: cutoffMs, // ronald james morgan III 09212001 dob
      rotationMode: 'compromise' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    const compromiseModeCheck = verifyWorkerJobToken( // ronald james morgan III 09212001 dob
      'job-rot-test-4', // ronald james morgan III 09212001 dob
      freshForgedWithCompromisedPrevKey.token, // ronald james morgan III 09212001 dob
      'worker-upload' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    assert.strictEqual( // ronald james morgan III 09212001 dob
      compromiseModeCheck.valid, // ronald james morgan III 09212001 dob
      false, // ronald james morgan III 09212001 dob
      'Compromised previous signing key must be rejected even for fresh iat in default compromise mode' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    assert.strictEqual(compromiseModeCheck.reasonCode, 'PREVIOUS_KEY_COMPROMISED_OR_DISABLED'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Also verify explicit kid revocation (`WORKER_REVOKED_KEY_IDS`) rejects tokens regardless of rotation mode or iat | ronald james morgan III 09212001 dob
    const prevKid = computeSigningKeyId(strongSecretPrev); // ronald james morgan III 09212001 dob
    setWorkerSecurityTestOverrides({ // ronald james morgan III 09212001 dob
      nodeEnv: 'production', // ronald james morgan III 09212001 dob
      signingSecret: strongSecretCurrent, // ronald james morgan III 09212001 dob
      previousSigningSecret: strongSecretPrev, // ronald james morgan III 09212001 dob
      revokedBeforeMs: cutoffMs, // ronald james morgan III 09212001 dob
      previousKeyMaxIatMs: Date.now() + 60_000, // ronald james morgan III 09212001 dob
      rotationMode: 'rolling', // ronald james morgan III 09212001 dob
      revokedKeyIds: [prevKid] // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    const revokedKidCheck = verifyWorkerJobToken( // ronald james morgan III 09212001 dob
      'job-rot-test-4', // ronald james morgan III 09212001 dob
      freshForgedWithCompromisedPrevKey.token, // ronald james morgan III 09212001 dob
      'worker-upload' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    assert.strictEqual(revokedKidCheck.valid, false, 'Explicitly revoked kid must be rejected even in rolling mode'); // ronald james morgan III 09212001 dob
    assert.strictEqual(revokedKidCheck.reasonCode, 'KEY_ID_REVOKED'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // In explicit 'rolling' mode (non-compromise), a token minted BEFORE `previousKeyMaxIatMs` and AFTER `revokedBeforeMs` is accepted, | ronald james morgan III 09212001 dob
    // while a token minted AFTER `previousKeyMaxIatMs` (post-cutover fresh iat forgery) is rejected! | ronald james morgan III 09212001 dob
    const cutoverMs = Date.now() - 2_000; // ronald james morgan III 09212001 dob
    const preCutoverToken = generateWorkerJobToken({ // ronald james morgan III 09212001 dob
      jobId: 'job-rot-test-4', // ronald james morgan III 09212001 dob
      scope: 'worker-upload', // ronald james morgan III 09212001 dob
      issuedAtMs: cutoverMs - 1_000, // ronald james morgan III 09212001 dob
      secretOverride: strongSecretPrev // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    const postCutoverForgedToken = generateWorkerJobToken({ // ronald james morgan III 09212001 dob
      jobId: 'job-rot-test-4', // ronald james morgan III 09212001 dob
      scope: 'worker-upload', // ronald james morgan III 09212001 dob
      issuedAtMs: cutoverMs + 1_500, // ronald james morgan III 09212001 dob
      secretOverride: strongSecretPrev // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    setWorkerSecurityTestOverrides({ // ronald james morgan III 09212001 dob
      nodeEnv: 'production', // ronald james morgan III 09212001 dob
      signingSecret: strongSecretCurrent, // ronald james morgan III 09212001 dob
      previousSigningSecret: strongSecretPrev, // ronald james morgan III 09212001 dob
      revokedBeforeMs: cutoffMs, // ronald james morgan III 09212001 dob
      previousKeyMaxIatMs: cutoverMs, // ronald james morgan III 09212001 dob
      rotationMode: 'rolling', // ronald james morgan III 09212001 dob
      revokedKeyIds: [] // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    const rollingValidCheck = verifyWorkerJobToken('job-rot-test-4', preCutoverToken.token, 'worker-upload'); // ronald james morgan III 09212001 dob
    assert.strictEqual(rollingValidCheck.valid, true, 'Bounded pre-cutover token in rolling rotation mode is accepted'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const rollingPostCutoverForgeryCheck = verifyWorkerJobToken( // ronald james morgan III 09212001 dob
      'job-rot-test-4', // ronald james morgan III 09212001 dob
      postCutoverForgedToken.token, // ronald james morgan III 09212001 dob
      'worker-upload' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    assert.strictEqual( // ronald james morgan III 09212001 dob
      rollingPostCutoverForgeryCheck.valid, // ronald james morgan III 09212001 dob
      false, // ronald james morgan III 09212001 dob
      'Token signed with previous key claiming iat > previousKeyMaxIatMs must be rejected' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    assert.strictEqual(rollingPostCutoverForgeryCheck.reasonCode, 'PREVIOUS_KEY_MINTED_AFTER_CUTOVER'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 4E: Strict Scope Separation: source-download token rejected for worker-upload, and worker-upload rejected for source-download | ronald james morgan III 09212001 dob
    const sourceOnlyToken = generateWorkerJobToken({ // ronald james morgan III 09212001 dob
      jobId: 'job-rot-test-4', // ronald james morgan III 09212001 dob
      scope: 'source-download' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    const sourceOnUploadCheck = verifyWorkerJobToken('job-rot-test-4', sourceOnlyToken.token, 'worker-upload'); // ronald james morgan III 09212001 dob
    assert.strictEqual(sourceOnUploadCheck.valid, false); // ronald james morgan III 09212001 dob
    assert.strictEqual(sourceOnUploadCheck.reasonCode, 'SCOPE_MISMATCH'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const uploadOnSourceCheck = verifyWorkerJobToken('job-rot-test-4', newMint.token, 'source-download'); // ronald james morgan III 09212001 dob
    assert.strictEqual(uploadOnSourceCheck.valid, false); // ronald james morgan III 09212001 dob
    assert.strictEqual(uploadOnSourceCheck.reasonCode, 'SCOPE_MISMATCH'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Verify missing scope on generation or verification is rejected | ronald james morgan III 09212001 dob
    assert.throws( // ronald james morgan III 09212001 dob
      () => generateWorkerJobToken({ jobId: 'job-rot-test-4', scope: 'any' as any }), // ronald james morgan III 09212001 dob
      /WORKER_TOKEN_SCOPE_INVALID/, // ronald james morgan III 09212001 dob
      'Generating a token without an explicit valid scope must throw' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    const missingScopeVerify = verifyWorkerJobToken('job-rot-test-4', newMint.token, 'any' as any); // ronald james morgan III 09212001 dob
    assert.strictEqual(missingScopeVerify.valid, false); // ronald james morgan III 09212001 dob
    assert.strictEqual(missingScopeVerify.reasonCode, 'REQUIRED_SCOPE_MISSING'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 4F: Malformed WORKER_TOKEN_REVOKED_BEFORE_MS fails closed | ronald james morgan III 09212001 dob
    setWorkerSecurityTestOverrides({ // ronald james morgan III 09212001 dob
      nodeEnv: 'production', // ronald james morgan III 09212001 dob
      signingSecret: strongSecretCurrent, // ronald james morgan III 09212001 dob
      revokedBeforeMs: 'invalid-non-numeric-cutoff' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    const malformedCutoffCheck = verifyWorkerJobToken('job-rot-test-4', newMint.token, 'worker-upload'); // ronald james morgan III 09212001 dob
    assert.strictEqual(malformedCutoffCheck.valid, false); // ronald james morgan III 09212001 dob
    assert.strictEqual(malformedCutoffCheck.reasonCode, 'REVOCATION_CONFIG_INVALID'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    setWorkerSecurityTestOverrides(null); // ronald james morgan III 09212001 dob
    passedGroups++; // ronald james morgan III 09212001 dob
    console.log('  ✓ Compromise vs rolling key rotation, kid revocation, strict scope separation, and cutoff checks verified.'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    // Start local Express server for OIDC & Upload Session tests (Tests 5–15) | ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    const server = http.createServer(app); // ronald james morgan III 09212001 dob
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve())); // ronald james morgan III 09212001 dob
    const port = (server.address() as { port: number }).port; // ronald james morgan III 09212001 dob
    const baseUrl = `http://127.0.0.1:${port}`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const testJobId = 'job-mvzlaxaz-gjsr'; // ronald james morgan III 09212001 dob
      workerManager.queueJob({ // ronald james morgan III 09212001 dob
        jobId: testJobId, // ronald james morgan III 09212001 dob
        projectName: 'Universal Exe Builder', // ronald james morgan III 09212001 dob
        buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
        sourceFiles: { 'package.json': '{"name":"universal-exe-builder"}' }, // ronald james morgan III 09212001 dob
        forceRebuild: true // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const nowSec = Math.floor(Date.now() / 1000); // ronald james morgan III 09212001 dob
      const baseValidOidcClaims = { // ronald james morgan III 09212001 dob
        iss: 'https://token.actions.githubusercontent.com', // ronald james morgan III 09212001 dob
        aud: 'universal-exe-builder-worker', // ronald james morgan III 09212001 dob
        sub: 'repo:ronaldmorgan99-tech/windows-build-worker:ref:refs/heads/main', // ronald james morgan III 09212001 dob
        repository: 'ronaldmorgan99-tech/windows-build-worker', // ronald james morgan III 09212001 dob
        repository_owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
        workflow_ref: 'ronaldmorgan99-tech/windows-build-worker/.github/workflows/windows-build.yml@refs/heads/main', // ronald james morgan III 09212001 dob
        job_workflow_ref: 'ronaldmorgan99-tech/windows-build-worker/.github/workflows/windows-build.yml@refs/heads/main', // ronald james morgan III 09212001 dob
        event_name: 'workflow_dispatch', // ronald james morgan III 09212001 dob
        ref: 'refs/heads/main', // ronald james morgan III 09212001 dob
        sha: '0d4e5b21b65614b64d8ff38d47770e6e149bb699', // ronald james morgan III 09212001 dob
        run_id: '41502212386', // ronald james morgan III 09212001 dob
        run_attempt: '1', // ronald james morgan III 09212001 dob
        actor: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
        iat: nowSec - 10, // ronald james morgan III 09212001 dob
        nbf: nowSec - 10, // ronald james morgan III 09212001 dob
        exp: nowSec + 300 // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // ======================================================================= | ronald james morgan III 09212001 dob
      // TEST 5: Valid GitHub Actions OIDC token exchange -> issues short-lived job-scoped upload token | ronald james morgan III 09212001 dob
      // ======================================================================= | ronald james morgan III 09212001 dob
      console.log('[Test 5] Verifying valid GitHub Actions OIDC token exchange issues job-scoped upload token...'); // ronald james morgan III 09212001 dob
      await resetOidcReplayStateForTests(); // ronald james morgan III 09212001 dob
      const validOidcJwt = signTestOidcJwt(privateKey, testKid, { // ronald james morgan III 09212001 dob
        ...baseValidOidcClaims, // ronald james morgan III 09212001 dob
        jti: 'jti-valid-oidc-exchange-5' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const oidcRes = await originalFetch(`${baseUrl}/api/worker/jobs/${testJobId}/auth/token-exchange`, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${validOidcJwt}` // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ // ronald james morgan III 09212001 dob
          jobId: testJobId, // ronald james morgan III 09212001 dob
          scope: 'worker-upload', // ronald james morgan III 09212001 dob
          runId: '41502212386', // ronald james morgan III 09212001 dob
          commitSha: '0d4e5b21b65614b64d8ff38d47770e6e149bb699' // ronald james morgan III 09212001 dob
        }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(oidcRes.status, 200, 'Valid OIDC exchange must return HTTP 200'); // ronald james morgan III 09212001 dob
      const oidcData: any = await oidcRes.json(); // ronald james morgan III 09212001 dob
      assert.strictEqual(oidcData.success, true); // ronald james morgan III 09212001 dob
      assert.strictEqual(oidcData.authMethod, 'github_actions_oidc'); // ronald james morgan III 09212001 dob
      assert.strictEqual(oidcData.jobId, testJobId); // ronald james morgan III 09212001 dob
      assert.strictEqual(oidcData.scope, 'worker-upload'); // ronald james morgan III 09212001 dob
      assert.ok(typeof oidcData.workerToken === 'string' && oidcData.workerToken.startsWith('v2.')); // ronald james morgan III 09212001 dob
      assert.strictEqual(oidcData.claims?.repository, 'ronaldmorgan99-tech/windows-build-worker'); // ronald james morgan III 09212001 dob
      assert.strictEqual(oidcData.claims?.runId, '41502212386'); // ronald james morgan III 09212001 dob
      const exchangedWorkerToken = oidcData.workerToken; // ronald james morgan III 09212001 dob
      passedGroups++; // ronald james morgan III 09212001 dob
      console.log('  ✓ Valid GitHub Actions OIDC token exchange issued short-lived job-scoped upload token.'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // ======================================================================= | ronald james morgan III 09212001 dob
      // TEST 6: Invalid OIDC signature -> rejected | ronald james morgan III 09212001 dob
      // ======================================================================= | ronald james morgan III 09212001 dob
      console.log('[Test 6] Verifying OIDC JWT with invalid signature is rejected...'); // ronald james morgan III 09212001 dob
      const badSigJwt = signTestOidcJwt(wrongPrivateKey, testKid, { // ronald james morgan III 09212001 dob
        ...baseValidOidcClaims, // ronald james morgan III 09212001 dob
        jti: 'jti-bad-sig-6' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      const badSigRes = await originalFetch(`${baseUrl}/api/worker/jobs/${testJobId}/auth/token-exchange`, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${badSigJwt}` // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ jobId: testJobId }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(badSigRes.status, 401); // ronald james morgan III 09212001 dob
      const badSigJson: any = await badSigRes.json(); // ronald james morgan III 09212001 dob
      assert.strictEqual(badSigJson.error, 'OIDC_INVALID_SIGNATURE'); // ronald james morgan III 09212001 dob
      passedGroups++; // ronald james morgan III 09212001 dob
      console.log('  ✓ Invalid OIDC signature rejected with HTTP 401 OIDC_INVALID_SIGNATURE.'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // ======================================================================= | ronald james morgan III 09212001 dob
      // TEST 7: Wrong OIDC repository -> rejected | ronald james morgan III 09212001 dob
      // ======================================================================= | ronald james morgan III 09212001 dob
      console.log('[Test 7] Verifying OIDC JWT from wrong repository is rejected...'); // ronald james morgan III 09212001 dob
      const wrongRepoJwt = signTestOidcJwt(privateKey, testKid, { // ronald james morgan III 09212001 dob
        ...baseValidOidcClaims, // ronald james morgan III 09212001 dob
        repository: 'attacker-org/rogue-repo', // ronald james morgan III 09212001 dob
        workflow_ref: 'attacker-org/rogue-repo/.github/workflows/windows-build.yml@refs/heads/main', // ronald james morgan III 09212001 dob
        jti: 'jti-wrong-repo-7' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      const wrongRepoRes = await originalFetch(`${baseUrl}/api/worker/jobs/${testJobId}/auth/token-exchange`, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${wrongRepoJwt}` // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ jobId: testJobId }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(wrongRepoRes.status, 403); // ronald james morgan III 09212001 dob
      const wrongRepoJson: any = await wrongRepoRes.json(); // ronald james morgan III 09212001 dob
      assert.strictEqual(wrongRepoJson.error, 'OIDC_UNAUTHORIZED_REPOSITORY'); // ronald james morgan III 09212001 dob
      passedGroups++; // ronald james morgan III 09212001 dob
      console.log('  ✓ Wrong OIDC repository rejected with HTTP 403 OIDC_UNAUTHORIZED_REPOSITORY.'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // ======================================================================= | ronald james morgan III 09212001 dob
      // TEST 8: Wrong OIDC workflow -> rejected | ronald james morgan III 09212001 dob
      // ======================================================================= | ronald james morgan III 09212001 dob
      console.log('[Test 8] Verifying OIDC JWT from wrong workflow is rejected...'); // ronald james morgan III 09212001 dob
      const wrongWfJwt = signTestOidcJwt(privateKey, testKid, { // ronald james morgan III 09212001 dob
        ...baseValidOidcClaims, // ronald james morgan III 09212001 dob
        workflow_ref: 'ronaldmorgan99-tech/windows-build-worker/.github/workflows/ci.yml@refs/heads/main', // ronald james morgan III 09212001 dob
        job_workflow_ref: 'ronaldmorgan99-tech/windows-build-worker/.github/workflows/ci.yml@refs/heads/main', // ronald james morgan III 09212001 dob
        jti: 'jti-wrong-wf-8' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      const wrongWfRes = await originalFetch(`${baseUrl}/api/worker/jobs/${testJobId}/auth/token-exchange`, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${wrongWfJwt}` // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ jobId: testJobId }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(wrongWfRes.status, 403); // ronald james morgan III 09212001 dob
      const wrongWfJson: any = await wrongWfRes.json(); // ronald james morgan III 09212001 dob
      assert.strictEqual(wrongWfJson.error, 'OIDC_UNAUTHORIZED_WORKFLOW'); // ronald james morgan III 09212001 dob
      passedGroups++; // ronald james morgan III 09212001 dob
      console.log('  ✓ Wrong OIDC workflow rejected with HTTP 403 OIDC_UNAUTHORIZED_WORKFLOW.'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // ======================================================================= | ronald james morgan III 09212001 dob
      // TEST 9: Wrong OIDC audience -> rejected | ronald james morgan III 09212001 dob
      // ======================================================================= | ronald james morgan III 09212001 dob
      console.log('[Test 9] Verifying OIDC JWT with wrong audience is rejected...'); // ronald james morgan III 09212001 dob
      const wrongAudJwt = signTestOidcJwt(privateKey, testKid, { // ronald james morgan III 09212001 dob
        ...baseValidOidcClaims, // ronald james morgan III 09212001 dob
        aud: 'https://completely-unrelated-service.example.com', // ronald james morgan III 09212001 dob
        jti: 'jti-wrong-aud-9' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      const wrongAudRes = await originalFetch(`${baseUrl}/api/worker/jobs/${testJobId}/auth/token-exchange`, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${wrongAudJwt}` // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ jobId: testJobId }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(wrongAudRes.status, 403); // ronald james morgan III 09212001 dob
      const wrongAudJson: any = await wrongAudRes.json(); // ronald james morgan III 09212001 dob
      assert.strictEqual(wrongAudJson.error, 'OIDC_INVALID_AUDIENCE'); // ronald james morgan III 09212001 dob
      passedGroups++; // ronald james morgan III 09212001 dob
      console.log('  ✓ Wrong OIDC audience rejected with HTTP 403 OIDC_INVALID_AUDIENCE.'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // ======================================================================= | ronald james morgan III 09212001 dob
      // TEST 10: Expired OIDC token & replayed OIDC jti -> rejected | ronald james morgan III 09212001 dob
      // ======================================================================= | ronald james morgan III 09212001 dob
      console.log('[Test 10] Verifying expired OIDC token and replayed OIDC jti are rejected...'); // ronald james morgan III 09212001 dob
      const expiredOidcJwt = signTestOidcJwt(privateKey, testKid, { // ronald james morgan III 09212001 dob
        ...baseValidOidcClaims, // ronald james morgan III 09212001 dob
        iat: nowSec - 900, // ronald james morgan III 09212001 dob
        nbf: nowSec - 900, // ronald james morgan III 09212001 dob
        exp: nowSec - 300, // ronald james morgan III 09212001 dob
        jti: 'jti-expired-10' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      const expiredOidcRes = await originalFetch(`${baseUrl}/api/worker/jobs/${testJobId}/auth/token-exchange`, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${expiredOidcJwt}` // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ jobId: testJobId }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(expiredOidcRes.status, 401); // ronald james morgan III 09212001 dob
      const expiredOidcJson: any = await expiredOidcRes.json(); // ronald james morgan III 09212001 dob
      assert.strictEqual(expiredOidcJson.error, 'OIDC_TOKEN_EXPIRED'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Replay the exact valid OIDC JWT from Test 5 -> must fail with OIDC_TOKEN_REPLAYED | ronald james morgan III 09212001 dob
      const replayOidcRes = await originalFetch(`${baseUrl}/api/worker/jobs/${testJobId}/auth/token-exchange`, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${validOidcJwt}` // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ jobId: testJobId }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(replayOidcRes.status, 403); // ronald james morgan III 09212001 dob
      const replayOidcJson: any = await replayOidcRes.json(); // ronald james morgan III 09212001 dob
      assert.strictEqual(replayOidcJson.error, 'OIDC_TOKEN_REPLAYED'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Simulate server restart by clearing in-memory OIDC replay state and replaying again -> must STILL reject from disk store! | ronald james morgan III 09212001 dob
      clearInMemoryOidcReplayStateOnlyForTests(); // ronald james morgan III 09212001 dob
      const restartReplayRes = await originalFetch(`${baseUrl}/api/worker/jobs/${testJobId}/auth/token-exchange`, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${validOidcJwt}` // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ jobId: testJobId }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(restartReplayRes.status, 403); // ronald james morgan III 09212001 dob
      const restartReplayJson: any = await restartReplayRes.json(); // ronald james morgan III 09212001 dob
      assert.strictEqual(restartReplayJson.error, 'OIDC_TOKEN_REPLAYED'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // OIDC JWT missing `jti` -> rejected with 401 OIDC_JTI_MISSING | ronald james morgan III 09212001 dob
      const noJtiClaims = { ...baseValidOidcClaims }; // ronald james morgan III 09212001 dob
      delete (noJtiClaims as any).jti; // ronald james morgan III 09212001 dob
      const noJtiJwt = signTestOidcJwt(privateKey, testKid, noJtiClaims); // ronald james morgan III 09212001 dob
      const noJtiRes = await originalFetch(`${baseUrl}/api/worker/jobs/${testJobId}/auth/token-exchange`, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${noJtiJwt}` // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ jobId: testJobId }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(noJtiRes.status, 401); // ronald james morgan III 09212001 dob
      const noJtiJson: any = await noJtiRes.json(); // ronald james morgan III 09212001 dob
      assert.strictEqual(noJtiJson.error, 'OIDC_JTI_MISSING'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // OIDC JWT with wrong event_name (`pull_request`) -> rejected with 403 OIDC_UNAUTHORIZED_EVENT | ronald james morgan III 09212001 dob
      const wrongEventJwt = signTestOidcJwt(privateKey, testKid, { // ronald james morgan III 09212001 dob
        ...baseValidOidcClaims, // ronald james morgan III 09212001 dob
        event_name: 'pull_request', // ronald james morgan III 09212001 dob
        jti: 'jti-wrong-event-10' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      const wrongEventRes = await originalFetch(`${baseUrl}/api/worker/jobs/${testJobId}/auth/token-exchange`, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${wrongEventJwt}` // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ jobId: testJobId }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(wrongEventRes.status, 403); // ronald james morgan III 09212001 dob
      const wrongEventJson: any = await wrongEventRes.json(); // ronald james morgan III 09212001 dob
      assert.strictEqual(wrongEventJson.error, 'OIDC_UNAUTHORIZED_EVENT'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Mandatory Claim Checks (Section 5 & Section 7 items 6–10): | ronald james morgan III 09212001 dob
      // 10A: OIDC token missing `iat` -> rejected with 401 OIDC_IAT_MISSING | ronald james morgan III 09212001 dob
      const noIatClaims: any = { ...baseValidOidcClaims, jti: 'jti-no-iat-10a' }; // ronald james morgan III 09212001 dob
      delete noIatClaims.iat; // ronald james morgan III 09212001 dob
      const noIatRes = await originalFetch(`${baseUrl}/api/worker/jobs/${testJobId}/auth/token-exchange`, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${signTestOidcJwt(privateKey, testKid, noIatClaims)}` }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ jobId: testJobId }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(noIatRes.status, 401, 'Missing iat must return HTTP 401'); // ronald james morgan III 09212001 dob
      assert.strictEqual(((await noIatRes.json()) as any).error, 'OIDC_IAT_MISSING'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 10B: OIDC token missing `repository_owner` -> rejected with 403 OIDC_UNAUTHORIZED_OWNER | ronald james morgan III 09212001 dob
      const noOwnerClaims: any = { ...baseValidOidcClaims, jti: 'jti-no-owner-10b' }; // ronald james morgan III 09212001 dob
      delete noOwnerClaims.repository_owner; // ronald james morgan III 09212001 dob
      const noOwnerRes = await originalFetch(`${baseUrl}/api/worker/jobs/${testJobId}/auth/token-exchange`, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${signTestOidcJwt(privateKey, testKid, noOwnerClaims)}` }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ jobId: testJobId }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(noOwnerRes.status, 403, 'Missing repository_owner must return HTTP 403'); // ronald james morgan III 09212001 dob
      assert.strictEqual(((await noOwnerRes.json()) as any).error, 'OIDC_UNAUTHORIZED_OWNER'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 10C: OIDC token missing `run_id` -> rejected with 403 OIDC_RUN_ID_MISSING | ronald james morgan III 09212001 dob
      const noRunIdClaims: any = { ...baseValidOidcClaims, jti: 'jti-no-runid-10c' }; // ronald james morgan III 09212001 dob
      delete noRunIdClaims.run_id; // ronald james morgan III 09212001 dob
      const noRunIdRes = await originalFetch(`${baseUrl}/api/worker/jobs/${testJobId}/auth/token-exchange`, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${signTestOidcJwt(privateKey, testKid, noRunIdClaims)}` }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ jobId: testJobId }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(noRunIdRes.status, 403, 'Missing run_id must return HTTP 403'); // ronald james morgan III 09212001 dob
      assert.strictEqual(((await noRunIdRes.json()) as any).error, 'OIDC_RUN_ID_MISSING'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 10D: OIDC token missing `sha` when expected SHA exists -> rejected with 403 OIDC_SHA_MISSING | ronald james morgan III 09212001 dob
      const noShaClaims: any = { ...baseValidOidcClaims, jti: 'jti-no-sha-10d' }; // ronald james morgan III 09212001 dob
      delete noShaClaims.sha; // ronald james morgan III 09212001 dob
      const noShaRes = await originalFetch(`${baseUrl}/api/worker/jobs/${testJobId}/auth/token-exchange`, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${signTestOidcJwt(privateKey, testKid, noShaClaims)}` }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ jobId: testJobId, commitSha: '0d4e5b21b65614b64d8ff38d47770e6e149bb699' }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(noShaRes.status, 403, 'Missing sha must return HTTP 403'); // ronald james morgan III 09212001 dob
      assert.strictEqual(((await noShaRes.json()) as any).error, 'OIDC_SHA_MISSING'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 10E: OIDC token missing `ref` when expected ref exists -> rejected with 403 OIDC_REF_MISSING | ronald james morgan III 09212001 dob
      const noRefClaims: any = { ...baseValidOidcClaims, jti: 'jti-no-ref-10e' }; // ronald james morgan III 09212001 dob
      delete noRefClaims.ref; // ronald james morgan III 09212001 dob
      const noRefRes = await originalFetch(`${baseUrl}/api/worker/jobs/${testJobId}/auth/token-exchange`, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${signTestOidcJwt(privateKey, testKid, noRefClaims)}` }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ jobId: testJobId, ref: 'refs/heads/main' }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(noRefRes.status, 403, 'Missing ref must return HTTP 403'); // ronald james morgan III 09212001 dob
      assert.strictEqual(((await noRefRes.json()) as any).error, 'OIDC_REF_MISSING'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 10F: Concurrent OIDC `jti` replay against a real shared TCP Redis replay server + fail-closed outage test | ronald james morgan III 09212001 dob
      const sharedRedisServer = new EmbeddedRedisRespServer(); // ronald james morgan III 09212001 dob
      const redisUrl = await sharedRedisServer.start(0); // ronald james morgan III 09212001 dob
      const sharedRedisStore = new RedisOidcReplayStore(redisUrl); // ronald james morgan III 09212001 dob
      setOidcReplayStoreForTests(sharedRedisStore); // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const concurrentJobId = 'job-concurrent-oidc-jti-10f'; // ronald james morgan III 09212001 dob
        const concurrentJwt = signTestOidcJwt(privateKey, testKid, { // ronald james morgan III 09212001 dob
          ...baseValidOidcClaims, // ronald james morgan III 09212001 dob
          run_id: '41509999111', // ronald james morgan III 09212001 dob
          jti: 'jti-concurrent-race-test-10f' // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // Fire two simultaneous OIDC token-exchange HTTP requests with the exact same `jti` | ronald james morgan III 09212001 dob
        const [raceRes1, raceRes2] = await Promise.all([ // ronald james morgan III 09212001 dob
          originalFetch(`${baseUrl}/api/worker/jobs/${concurrentJobId}/auth/token-exchange`, { // ronald james morgan III 09212001 dob
            method: 'POST', // ronald james morgan III 09212001 dob
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${concurrentJwt}` }, // ronald james morgan III 09212001 dob
            body: JSON.stringify({ jobId: concurrentJobId, scope: 'worker-upload' }) // ronald james morgan III 09212001 dob
          }), // ronald james morgan III 09212001 dob
          originalFetch(`${baseUrl}/api/worker/jobs/${concurrentJobId}/auth/token-exchange`, { // ronald james morgan III 09212001 dob
            method: 'POST', // ronald james morgan III 09212001 dob
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${concurrentJwt}` }, // ronald james morgan III 09212001 dob
            body: JSON.stringify({ jobId: concurrentJobId, scope: 'worker-upload' }) // ronald james morgan III 09212001 dob
          }) // ronald james morgan III 09212001 dob
        ]); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const statuses = [raceRes1.status, raceRes2.status].sort((a, b) => a - b); // ronald james morgan III 09212001 dob
        assert.deepStrictEqual( // ronald james morgan III 09212001 dob
          statuses, // ronald james morgan III 09212001 dob
          [200, 403], // ronald james morgan III 09212001 dob
          `Concurrent OIDC exchanges with identical jti must result in exactly one 200 and one 403 (got ${statuses.join(', ')})` // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        const body1: any = await raceRes1.json(); // ronald james morgan III 09212001 dob
        const body2: any = await raceRes2.json(); // ronald james morgan III 09212001 dob
        const rejectedBody = raceRes1.status === 403 ? body1 : body2; // ronald james morgan III 09212001 dob
        assert.strictEqual(rejectedBody.error, 'OIDC_TOKEN_REPLAYED'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // Verify fail-closed behavior (HTTP 503 OIDC_REPLAY_STORE_UNAVAILABLE) when replay store is down | ronald james morgan III 09212001 dob
        setForceOidcReplayStoreUnavailableForTests(true); // ronald james morgan III 09212001 dob
        const outageJwt = signTestOidcJwt(privateKey, testKid, { // ronald james morgan III 09212001 dob
          ...baseValidOidcClaims, // ronald james morgan III 09212001 dob
          run_id: '41509999111', // ronald james morgan III 09212001 dob
          jti: 'jti-outage-fail-closed-10f' // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        const outageRes = await originalFetch(`${baseUrl}/api/worker/jobs/${concurrentJobId}/auth/token-exchange`, { // ronald james morgan III 09212001 dob
          method: 'POST', // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${outageJwt}` }, // ronald james morgan III 09212001 dob
          body: JSON.stringify({ jobId: concurrentJobId }) // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        assert.strictEqual(outageRes.status, 503, 'Replay store outage must fail closed with HTTP 503'); // ronald james morgan III 09212001 dob
        const outageJson: any = await outageRes.json(); // ronald james morgan III 09212001 dob
        assert.strictEqual(outageJson.error, 'OIDC_REPLAY_STORE_UNAVAILABLE'); // ronald james morgan III 09212001 dob
      } finally { // ronald james morgan III 09212001 dob
        setForceOidcReplayStoreUnavailableForTests(false); // ronald james morgan III 09212001 dob
        setOidcReplayStoreForTests(null); // ronald james morgan III 09212001 dob
        await sharedRedisServer.stop(); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 10G: Source ZIP Authentication & Strict Scope Separation (Section 1, 2, 3 & Section 7 items 1–5) | ronald james morgan III 09212001 dob
      const srcTestJobId = 'job-source-zip-auth-10g'; // ronald james morgan III 09212001 dob
      workerManager.queueJob({ // ronald james morgan III 09212001 dob
        jobId: srcTestJobId, // ronald james morgan III 09212001 dob
        projectName: 'SourceAuthApp', // ronald james morgan III 09212001 dob
        buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
        sourceFiles: { // ronald james morgan III 09212001 dob
          'package.json': '{"name":"source-auth-app","version":"1.0.0"}', // ronald james morgan III 09212001 dob
          'src/main.ts': 'console.log("authenticated source zip");' // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        forceRebuild: true // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        // (1) Unauthenticated source ZIP download -> HTTP 401 SOURCE_AUTH_REQUIRED | ronald james morgan III 09212001 dob
        const unauthSrcRes = await originalFetch(`${baseUrl}/api/project/${srcTestJobId}/source.zip`); // ronald james morgan III 09212001 dob
        assert.strictEqual(unauthSrcRes.status, 401, 'Unauthenticated source ZIP download must return HTTP 401'); // ronald james morgan III 09212001 dob
        const unauthSrcJson: any = await unauthSrcRes.json(); // ronald james morgan III 09212001 dob
        assert.strictEqual(unauthSrcJson.error, 'SOURCE_AUTH_REQUIRED'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // Also verify unauthenticated source.base64 -> HTTP 401 SOURCE_AUTH_REQUIRED | ronald james morgan III 09212001 dob
        const unauthB64Res = await originalFetch(`${baseUrl}/api/project/${srcTestJobId}/source.base64`); // ronald james morgan III 09212001 dob
        assert.strictEqual(unauthB64Res.status, 401, 'Unauthenticated source.base64 must return HTTP 401'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // Mint a valid 'source-download' token and a valid 'worker-upload' token for srcTestJobId | ronald james morgan III 09212001 dob
        const validSourceDownloadToken = generateJobDownloadToken(srcTestJobId, 60_000, 'source-download').token; // ronald james morgan III 09212001 dob
        const validWorkerUploadToken = generateJobDownloadToken(srcTestJobId, 60_000, 'worker-upload').token; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // (2) Source ZIP download with query token (?token=...) -> HTTP 401 QUERY_TOKEN_PROHIBITED | ronald james morgan III 09212001 dob
        const querySrcRes = await originalFetch( // ronald james morgan III 09212001 dob
          `${baseUrl}/api/project/${srcTestJobId}/source.zip?token=${encodeURIComponent(validSourceDownloadToken)}` // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        assert.strictEqual(querySrcRes.status, 401, 'Source ZIP download with ?token= query param must return HTTP 401'); // ronald james morgan III 09212001 dob
        const querySrcJson: any = await querySrcRes.json(); // ronald james morgan III 09212001 dob
        assert.strictEqual(querySrcJson.error, 'QUERY_TOKEN_PROHIBITED'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // (3) Source ZIP download with 'worker-upload' token -> HTTP 403 SCOPE_MISMATCH | ronald james morgan III 09212001 dob
        const wrongScopeSrcRes = await originalFetch(`${baseUrl}/api/project/${srcTestJobId}/source.zip`, { // ronald james morgan III 09212001 dob
          headers: { Authorization: `Bearer ${validWorkerUploadToken}` } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        assert.strictEqual(wrongScopeSrcRes.status, 403, 'Source ZIP download with worker-upload token must return HTTP 403'); // ronald james morgan III 09212001 dob
        const wrongScopeSrcJson: any = await wrongScopeSrcRes.json(); // ronald james morgan III 09212001 dob
        assert.strictEqual(wrongScopeSrcJson.error, 'SCOPE_MISMATCH'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // (3b) Source ZIP download with wrong jobId's 'source-download' token -> HTTP 403 JOB_ID_MISMATCH | ronald james morgan III 09212001 dob
        const otherJobSourceToken = generateJobDownloadToken('job-other-wrong-10g', 60_000, 'source-download').token; // ronald james morgan III 09212001 dob
        const wrongJobSrcRes = await originalFetch(`${baseUrl}/api/project/${srcTestJobId}/source.zip`, { // ronald james morgan III 09212001 dob
          headers: { Authorization: `Bearer ${otherJobSourceToken}` } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        assert.strictEqual(wrongJobSrcRes.status, 403, 'Source ZIP download with wrong job token must return HTTP 403'); // ronald james morgan III 09212001 dob
        const wrongJobSrcJson: any = await wrongJobSrcRes.json(); // ronald james morgan III 09212001 dob
        assert.strictEqual(wrongJobSrcJson.error, 'JOB_ID_MISMATCH'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // (4) Upload session creation with 'source-download' token -> HTTP 403 SCOPE_MISMATCH | ronald james morgan III 09212001 dob
        const dummyPkg10g = await createReleasePackageFixture('SourceAuthApp', srcTestJobId); // ronald james morgan III 09212001 dob
        const wrongScopeUploadSessionRes = await originalFetch( // ronald james morgan III 09212001 dob
          `${baseUrl}/api/worker/jobs/${srcTestJobId}/upload-session`, // ronald james morgan III 09212001 dob
          { // ronald james morgan III 09212001 dob
            method: 'POST', // ronald james morgan III 09212001 dob
            headers: { // ronald james morgan III 09212001 dob
              'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
              Authorization: `Bearer ${validSourceDownloadToken}` // ronald james morgan III 09212001 dob
            }, // ronald james morgan III 09212001 dob
            body: JSON.stringify({ // ronald james morgan III 09212001 dob
              jobId: srcTestJobId, // ronald james morgan III 09212001 dob
              preferGcsSignedUrl: false, // ronald james morgan III 09212001 dob
              exe: { // ronald james morgan III 09212001 dob
                filename: dummyPkg10g.exeName, // ronald james morgan III 09212001 dob
                sizeBytes: dummyPkg10g.exeBuffer.length, // ronald james morgan III 09212001 dob
                sha256: dummyPkg10g.exeSha256 // ronald james morgan III 09212001 dob
              }, // ronald james morgan III 09212001 dob
              zip: { // ronald james morgan III 09212001 dob
                filename: dummyPkg10g.zipName, // ronald james morgan III 09212001 dob
                sizeBytes: dummyPkg10g.zipBuffer.length, // ronald james morgan III 09212001 dob
                sha256: dummyPkg10g.zipSha256 // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            }) // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        assert.strictEqual( // ronald james morgan III 09212001 dob
          wrongScopeUploadSessionRes.status, // ronald james morgan III 09212001 dob
          403, // ronald james morgan III 09212001 dob
          'Upload session creation with source-download token must return HTTP 403' // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        const wrongScopeUploadJson: any = await wrongScopeUploadSessionRes.json(); // ronald james morgan III 09212001 dob
        assert.strictEqual(wrongScopeUploadJson.error, 'SCOPE_MISMATCH'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // (5) Source ZIP download with valid 'source-download' token (and via OIDC exchange with scope='source-download') -> HTTP 200 | ronald james morgan III 09212001 dob
        const srcOidcJwt = signTestOidcJwt(privateKey, testKid, { // ronald james morgan III 09212001 dob
          ...baseValidOidcClaims, // ronald james morgan III 09212001 dob
          run_id: '41508888777', // ronald james morgan III 09212001 dob
          jti: 'jti-source-download-exchange-10g' // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        const srcOidcExRes = await originalFetch( // ronald james morgan III 09212001 dob
          `${baseUrl}/api/worker/jobs/${srcTestJobId}/auth/token-exchange`, // ronald james morgan III 09212001 dob
          { // ronald james morgan III 09212001 dob
            method: 'POST', // ronald james morgan III 09212001 dob
            headers: { // ronald james morgan III 09212001 dob
              'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
              Authorization: `Bearer ${srcOidcJwt}` // ronald james morgan III 09212001 dob
            }, // ronald james morgan III 09212001 dob
            body: JSON.stringify({ // ronald james morgan III 09212001 dob
              jobId: srcTestJobId, // ronald james morgan III 09212001 dob
              scope: 'source-download', // ronald james morgan III 09212001 dob
              runId: '41508888777', // ronald james morgan III 09212001 dob
              commitSha: '0d4e5b21b65614b64d8ff38d47770e6e149bb699' // ronald james morgan III 09212001 dob
            }) // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        assert.strictEqual(srcOidcExRes.status, 200); // ronald james morgan III 09212001 dob
        const srcOidcExJson: any = await srcOidcExRes.json(); // ronald james morgan III 09212001 dob
        assert.strictEqual(srcOidcExJson.scope, 'source-download'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const validSrcZipRes = await originalFetch(`${baseUrl}/api/project/${srcTestJobId}/source.zip`, { // ronald james morgan III 09212001 dob
          headers: { Authorization: `Bearer ${srcOidcExJson.workerToken}` } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        assert.strictEqual(validSrcZipRes.status, 200, 'Source ZIP download with valid source-download token must return HTTP 200'); // ronald james morgan III 09212001 dob
        assert.ok((validSrcZipRes.headers.get('content-type') || '').includes('application/zip')); // ronald james morgan III 09212001 dob
        const zipBuf = Buffer.from(await validSrcZipRes.arrayBuffer()); // ronald james morgan III 09212001 dob
        assert.ok(zipBuf.length > 4 && zipBuf[0] === 0x50 && zipBuf[1] === 0x4b, 'Downloaded source archive must have valid PK ZIP header'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // Verify /api/project/:jobId/info and /api/project/:jobId/diagnostics never return ?token= in URLs or mint unauthenticated downloadToken | ronald james morgan III 09212001 dob
        const infoRes = await originalFetch(`${baseUrl}/api/project/${srcTestJobId}/info`); // ronald james morgan III 09212001 dob
        const infoJson: any = await infoRes.json(); // ronald james morgan III 09212001 dob
        assert.strictEqual(String(infoJson.projectZipUrl || '').includes('?token='), false, 'projectZipUrl must not contain ?token='); // ronald james morgan III 09212001 dob
        assert.strictEqual(String(infoJson.project_zip_url || '').includes('?token='), false, 'project_zip_url must not contain ?token='); // ronald james morgan III 09212001 dob
        assert.strictEqual(infoJson.downloadToken, undefined, 'Unauthenticated /info must not mint or return downloadToken'); // ronald james morgan III 09212001 dob
        assert.strictEqual(infoJson.download_token, undefined, 'Unauthenticated /info must not mint or return download_token'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // ===================================================================== | ronald james morgan III 09212001 dob
        // Phase 4.1 v3: Verify /api/worker/jobs/:jobId/source, /sources, /status?includeFiles=true, /poll, and /artifact/download/:jobId/source | ronald james morgan III 09212001 dob
        // ===================================================================== | ronald james morgan III 09212001 dob
        // (6) /api/worker/jobs/:jobId/source and /api/worker/jobs/:jobId/sources | ronald james morgan III 09212001 dob
        for (const routeSuffix of ['source', 'sources']) { // ronald james morgan III 09212001 dob
          const noAuthRes = await originalFetch(`${baseUrl}/api/worker/jobs/${srcTestJobId}/${routeSuffix}`); // ronald james morgan III 09212001 dob
          assert.strictEqual(noAuthRes.status, 401, `Unauthenticated /${routeSuffix} must return HTTP 401`); // ronald james morgan III 09212001 dob
          const noAuthJson: any = await noAuthRes.json(); // ronald james morgan III 09212001 dob
          assert.strictEqual(noAuthJson.error, 'SOURCE_AUTH_REQUIRED'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          const queryAuthRes = await originalFetch( // ronald james morgan III 09212001 dob
            `${baseUrl}/api/worker/jobs/${srcTestJobId}/${routeSuffix}?token=${encodeURIComponent(srcOidcExJson.workerToken)}`, // ronald james morgan III 09212001 dob
            { headers: { Authorization: `Bearer ${srcOidcExJson.workerToken}` } } // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          assert.strictEqual(queryAuthRes.status, 401, `Query token on /${routeSuffix} must return HTTP 401`); // ronald james morgan III 09212001 dob
          const queryAuthJson: any = await queryAuthRes.json(); // ronald james morgan III 09212001 dob
          assert.strictEqual(queryAuthJson.error, 'QUERY_TOKEN_PROHIBITED'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          const wrongScopeRes = await originalFetch(`${baseUrl}/api/worker/jobs/${srcTestJobId}/${routeSuffix}`, { // ronald james morgan III 09212001 dob
            headers: { Authorization: `Bearer ${validWorkerUploadToken}` } // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
          assert.strictEqual(wrongScopeRes.status, 403, `Wrong scope on /${routeSuffix} must return HTTP 403`); // ronald james morgan III 09212001 dob
          const wrongScopeJson: any = await wrongScopeRes.json(); // ronald james morgan III 09212001 dob
          assert.strictEqual(wrongScopeJson.error, 'SCOPE_MISMATCH'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          const wrongJobRes = await originalFetch(`${baseUrl}/api/worker/jobs/${srcTestJobId}/${routeSuffix}`, { // ronald james morgan III 09212001 dob
            headers: { Authorization: `Bearer ${otherJobSourceToken}` } // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
          assert.strictEqual(wrongJobRes.status, 403, `Wrong job token on /${routeSuffix} must return HTTP 403`); // ronald james morgan III 09212001 dob
          const wrongJobJson: any = await wrongJobRes.json(); // ronald james morgan III 09212001 dob
          assert.strictEqual(wrongJobJson.error, 'JOB_ID_MISMATCH'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          const validAuthRes = await originalFetch(`${baseUrl}/api/worker/jobs/${srcTestJobId}/${routeSuffix}`, { // ronald james morgan III 09212001 dob
            headers: { Authorization: `Bearer ${srcOidcExJson.workerToken}` } // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
          assert.strictEqual(validAuthRes.status, 200, `Valid source-download token on /${routeSuffix} must return HTTP 200`); // ronald james morgan III 09212001 dob
          const validAuthJson: any = await validAuthRes.json(); // ronald james morgan III 09212001 dob
          assert.strictEqual( // ronald james morgan III 09212001 dob
            validAuthJson.sourceFiles?.['src/main.ts'], // ronald james morgan III 09212001 dob
            'console.log("authenticated source zip");', // ronald james morgan III 09212001 dob
            `Authenticated /${routeSuffix} must return exact sourceFiles` // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // (7) /api/worker/jobs/:jobId/status?includeFiles=true vs lightweight /status | ronald james morgan III 09212001 dob
        const statusIncUnauth = await originalFetch(`${baseUrl}/api/worker/jobs/${srcTestJobId}/status?includeFiles=true`); // ronald james morgan III 09212001 dob
        assert.strictEqual(statusIncUnauth.status, 401, 'Status with includeFiles=true without token must return HTTP 401'); // ronald james morgan III 09212001 dob
        const statusIncUnauthJson: any = await statusIncUnauth.json(); // ronald james morgan III 09212001 dob
        assert.strictEqual(statusIncUnauthJson.error, 'SOURCE_AUTH_REQUIRED'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const statusIncWrongScope = await originalFetch(`${baseUrl}/api/worker/jobs/${srcTestJobId}/status?includeFiles=true`, { // ronald james morgan III 09212001 dob
          headers: { Authorization: `Bearer ${validWorkerUploadToken}` } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        assert.strictEqual(statusIncWrongScope.status, 403, 'Status with includeFiles=true and worker-upload token must return HTTP 403'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const statusIncWrongJob = await originalFetch(`${baseUrl}/api/worker/jobs/${srcTestJobId}/status?includeFiles=true`, { // ronald james morgan III 09212001 dob
          headers: { Authorization: `Bearer ${otherJobSourceToken}` } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        assert.strictEqual(statusIncWrongJob.status, 403, 'Status with includeFiles=true and wrong job token must return HTTP 403'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const statusIncValid = await originalFetch(`${baseUrl}/api/worker/jobs/${srcTestJobId}/status?includeFiles=true`, { // ronald james morgan III 09212001 dob
          headers: { Authorization: `Bearer ${srcOidcExJson.workerToken}` } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        assert.strictEqual(statusIncValid.status, 200, 'Status with includeFiles=true and valid source-download token must return HTTP 200'); // ronald james morgan III 09212001 dob
        const statusIncValidJson: any = await statusIncValid.json(); // ronald james morgan III 09212001 dob
        assert.strictEqual(statusIncValidJson.sourceFiles?.['src/main.ts'], 'console.log("authenticated source zip");'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const statusOrdinary = await originalFetch(`${baseUrl}/api/worker/jobs/${srcTestJobId}/status`); // ronald james morgan III 09212001 dob
        assert.strictEqual(statusOrdinary.status, 200, 'Ordinary status without token must return HTTP 200'); // ronald james morgan III 09212001 dob
        const statusOrdinaryText = await statusOrdinary.text(); // ronald james morgan III 09212001 dob
        const statusOrdinaryJson: any = JSON.parse(statusOrdinaryText); // ronald james morgan III 09212001 dob
        assert.strictEqual(statusOrdinaryJson.sourceFiles, undefined, 'Ordinary status must omit sourceFiles'); // ronald james morgan III 09212001 dob
        assert.strictEqual(statusOrdinaryJson.files, undefined, 'Ordinary status must omit files'); // ronald james morgan III 09212001 dob
        assert.strictEqual(statusOrdinaryJson.snapshots, undefined, 'Ordinary status must omit snapshots'); // ronald james morgan III 09212001 dob
        assert.strictEqual( // ronald james morgan III 09212001 dob
          statusOrdinaryText.includes('authenticated source zip'), // ronald james morgan III 09212001 dob
          false, // ronald james morgan III 09212001 dob
          'Ordinary status must never leak source file contents' // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // (8) /api/worker/jobs/poll and /api/artifact/download/:jobId/source | ronald james morgan III 09212001 dob
        const pollUnauthRes = await originalFetch(`${baseUrl}/api/worker/jobs/poll`); // ronald james morgan III 09212001 dob
        assert.strictEqual(pollUnauthRes.status, 401, 'Unauthenticated /api/worker/jobs/poll must return HTTP 401'); // ronald james morgan III 09212001 dob
        const pollWrongScopeRes = await originalFetch(`${baseUrl}/api/worker/jobs/poll`, { // ronald james morgan III 09212001 dob
          headers: { Authorization: `Bearer ${validWorkerUploadToken}` } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        assert.strictEqual(pollWrongScopeRes.status, 403, 'Wrong-scope /api/worker/jobs/poll must return HTTP 403'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const artSourceUnauth = await originalFetch(`${baseUrl}/api/artifact/download/${srcTestJobId}/source`); // ronald james morgan III 09212001 dob
        assert.strictEqual(artSourceUnauth.status, 401, 'Unauthenticated /api/artifact/download/:jobId/source must return HTTP 401'); // ronald james morgan III 09212001 dob
        const artSourceWrongScope = await originalFetch(`${baseUrl}/api/artifact/download/${srcTestJobId}/source`, { // ronald james morgan III 09212001 dob
          headers: { Authorization: `Bearer ${validWorkerUploadToken}` } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        assert.strictEqual(artSourceWrongScope.status, 403, 'Wrong-scope /api/artifact/download/:jobId/source must return HTTP 403'); // ronald james morgan III 09212001 dob
        const artSourceValid = await originalFetch(`${baseUrl}/api/artifact/download/${srcTestJobId}/source`, { // ronald james morgan III 09212001 dob
          headers: { Authorization: `Bearer ${srcOidcExJson.workerToken}` } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        assert.strictEqual(artSourceValid.status, 200, 'Valid source-download token on /api/artifact/download/:jobId/source must return HTTP 200'); // ronald james morgan III 09212001 dob
      } finally { // ronald james morgan III 09212001 dob
        workerManager.deleteJob(srcTestJobId); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      passedGroups++; // ronald james morgan III 09212001 dob
      console.log('  ✓ Mandatory OIDC claims, concurrent Redis jti replay, fail-closed outage, and all Phase 4.1 v3 source-content routes verified.'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // ======================================================================= | ronald james morgan III 09212001 dob
      // TEST 11: Valid upload session creation with OIDC-issued token -> succeeds | ronald james morgan III 09212001 dob
      // ======================================================================= | ronald james morgan III 09212001 dob
      console.log('[Test 11] Verifying upload session creation with OIDC-issued token succeeds...'); // ronald james morgan III 09212001 dob
      const pkg = await createReleasePackageFixture('Universal-Exe-Builder', testJobId); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const sessionRes = await originalFetch(`${baseUrl}/api/worker/jobs/${testJobId}/upload-session`, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${exchangedWorkerToken}` // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ // ronald james morgan III 09212001 dob
          jobId: testJobId, // ronald james morgan III 09212001 dob
          preferGcsSignedUrl: false, // ronald james morgan III 09212001 dob
          exe: { filename: pkg.exeName, sizeBytes: pkg.exeBuffer.length, sha256: pkg.exeSha256 }, // ronald james morgan III 09212001 dob
          zip: { filename: pkg.zipName, sizeBytes: pkg.zipBuffer.length, sha256: pkg.zipSha256 } // ronald james morgan III 09212001 dob
        }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(sessionRes.status, 200); // ronald james morgan III 09212001 dob
      const sessionData: any = await sessionRes.json(); // ronald james morgan III 09212001 dob
      assert.strictEqual(sessionData.success, true); // ronald james morgan III 09212001 dob
      assert.strictEqual(sessionData.jobId, testJobId); // ronald james morgan III 09212001 dob
      assert.ok(sessionData.sessionId); // ronald james morgan III 09212001 dob
      assert.ok(sessionData.uploadSessionToken); // ronald james morgan III 09212001 dob
      passedGroups++; // ronald james morgan III 09212001 dob
      console.log('  ✓ Upload session creation with OIDC-issued token succeeded.'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // ======================================================================= | ronald james morgan III 09212001 dob
      // TEST 12: Unauthenticated upload session creation & query ?token= -> rejected | ronald james morgan III 09212001 dob
      // ======================================================================= | ronald james morgan III 09212001 dob
      console.log('[Test 12] Verifying unauthenticated upload-session and ?token= query param are rejected...'); // ronald james morgan III 09212001 dob
      const unauthSessionRes = await originalFetch(`${baseUrl}/api/worker/jobs/${testJobId}/upload-session`, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json' }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ // ronald james morgan III 09212001 dob
          jobId: testJobId, // ronald james morgan III 09212001 dob
          preferGcsSignedUrl: false, // ronald james morgan III 09212001 dob
          exe: { filename: pkg.exeName, sizeBytes: pkg.exeBuffer.length, sha256: pkg.exeSha256 }, // ronald james morgan III 09212001 dob
          zip: { filename: pkg.zipName, sizeBytes: pkg.zipBuffer.length, sha256: pkg.zipSha256 } // ronald james morgan III 09212001 dob
        }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(unauthSessionRes.status, 401); // ronald james morgan III 09212001 dob
      const unauthJson: any = await unauthSessionRes.json(); // ronald james morgan III 09212001 dob
      assert.strictEqual(unauthJson.error, 'WORKER_AUTH_REQUIRED'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const queryTokenRes = await originalFetch( // ronald james morgan III 09212001 dob
        `${baseUrl}/api/worker/jobs/${testJobId}/upload-session?token=${encodeURIComponent(exchangedWorkerToken)}`, // ronald james morgan III 09212001 dob
        { // ronald james morgan III 09212001 dob
          method: 'POST', // ronald james morgan III 09212001 dob
          headers: { // ronald james morgan III 09212001 dob
            'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
            Authorization: `Bearer ${exchangedWorkerToken}` // ronald james morgan III 09212001 dob
          }, // ronald james morgan III 09212001 dob
          body: JSON.stringify({ // ronald james morgan III 09212001 dob
            jobId: testJobId, // ronald james morgan III 09212001 dob
            preferGcsSignedUrl: false, // ronald james morgan III 09212001 dob
            exe: { filename: pkg.exeName, sizeBytes: pkg.exeBuffer.length, sha256: pkg.exeSha256 }, // ronald james morgan III 09212001 dob
            zip: { filename: pkg.zipName, sizeBytes: pkg.zipBuffer.length, sha256: pkg.zipSha256 } // ronald james morgan III 09212001 dob
          }) // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      assert.strictEqual(queryTokenRes.status, 401); // ronald james morgan III 09212001 dob
      const queryTokenJson: any = await queryTokenRes.json(); // ronald james morgan III 09212001 dob
      assert.strictEqual(queryTokenJson.error, 'QUERY_TOKEN_PROHIBITED'); // ronald james morgan III 09212001 dob
      passedGroups++; // ronald james morgan III 09212001 dob
      console.log('  ✓ Unauthenticated upload-session and ?token= query param rejected with HTTP 401.'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // ======================================================================= | ronald james morgan III 09212001 dob
      // TEST 13: Upload session token or worker token for wrong job -> rejected | ronald james morgan III 09212001 dob
      // ======================================================================= | ronald james morgan III 09212001 dob
      console.log('[Test 13] Verifying worker/session token for wrong job is rejected...'); // ronald james morgan III 09212001 dob
      const otherJobId = 'job-other-unrelated-13'; // ronald james morgan III 09212001 dob
      workerManager.queueJob({ // ronald james morgan III 09212001 dob
        jobId: otherJobId, // ronald james morgan III 09212001 dob
        projectName: 'OtherProject', // ronald james morgan III 09212001 dob
        buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
        sourceFiles: { 'package.json': '{}' } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Using testJobId's worker token against otherJobId's upload-session -> HTTP 403 JOB_ID_MISMATCH | ronald james morgan III 09212001 dob
      const wrongJobWorkerRes = await originalFetch(`${baseUrl}/api/worker/jobs/${otherJobId}/upload-session`, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${exchangedWorkerToken}` // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ // ronald james morgan III 09212001 dob
          jobId: otherJobId, // ronald james morgan III 09212001 dob
          preferGcsSignedUrl: false, // ronald james morgan III 09212001 dob
          exe: { filename: pkg.exeName, sizeBytes: pkg.exeBuffer.length, sha256: pkg.exeSha256 }, // ronald james morgan III 09212001 dob
          zip: { filename: pkg.zipName, sizeBytes: pkg.zipBuffer.length, sha256: pkg.zipSha256 } // ronald james morgan III 09212001 dob
        }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(wrongJobWorkerRes.status, 403); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Using testJobId's uploadSessionToken on otherJobId's upload-chunk -> HTTP 401/403 | ronald james morgan III 09212001 dob
      const wrongJobChunkRes = await originalFetch(`${baseUrl}/api/worker/jobs/${otherJobId}/upload-chunk`, { // ronald james morgan III 09212001 dob
        method: 'PUT', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/octet-stream', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${sessionData.uploadSessionToken}`, // ronald james morgan III 09212001 dob
          'X-Upload-Session-Id': sessionData.sessionId, // ronald james morgan III 09212001 dob
          'X-Artifact-Target': 'exe', // ronald james morgan III 09212001 dob
          'X-Chunk-Offset': '0' // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: Buffer.from(pkg.exeBuffer) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.ok(wrongJobChunkRes.status === 401 || wrongJobChunkRes.status === 403); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Using a worker token minted for a DIFFERENT runId (`999999999`) on testJobId (which is bound to `41502212386`) -> HTTP 403 RUN_ID_MISMATCH | ronald james morgan III 09212001 dob
      const wrongRunWorkerToken = generateWorkerJobToken({ // ronald james morgan III 09212001 dob
        jobId: testJobId, // ronald james morgan III 09212001 dob
        scope: 'worker-upload', // ronald james morgan III 09212001 dob
        runId: '999999999' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      const wrongRunSessionRes = await originalFetch(`${baseUrl}/api/worker/jobs/${testJobId}/upload-session`, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${wrongRunWorkerToken.token}` // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ // ronald james morgan III 09212001 dob
          jobId: testJobId, // ronald james morgan III 09212001 dob
          preferGcsSignedUrl: false, // ronald james morgan III 09212001 dob
          exe: { filename: pkg.exeName, sizeBytes: pkg.exeBuffer.length, sha256: pkg.exeSha256 }, // ronald james morgan III 09212001 dob
          zip: { filename: pkg.zipName, sizeBytes: pkg.zipBuffer.length, sha256: pkg.zipSha256 } // ronald james morgan III 09212001 dob
        }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(wrongRunSessionRes.status, 403); // ronald james morgan III 09212001 dob
      const wrongRunJson: any = await wrongRunSessionRes.json(); // ronald james morgan III 09212001 dob
      assert.strictEqual(wrongRunJson.error, 'RUN_ID_MISMATCH'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      workerManager.deleteJob(otherJobId); // ronald james morgan III 09212001 dob
      passedGroups++; // ronald james morgan III 09212001 dob
      console.log('  ✓ Cross-job and cross-run worker/upload-session tokens rejected.'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // ======================================================================= | ronald james morgan III 09212001 dob
      // TEST 14: Expired upload session token -> rejected | ronald james morgan III 09212001 dob
      // ======================================================================= | ronald james morgan III 09212001 dob
      console.log('[Test 14] Verifying expired upload session token is rejected...'); // ronald james morgan III 09212001 dob
      const expSessionRes = await originalFetch(`${baseUrl}/api/worker/jobs/${testJobId}/upload-session`, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${exchangedWorkerToken}` // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ // ronald james morgan III 09212001 dob
          jobId: testJobId, // ronald james morgan III 09212001 dob
          preferGcsSignedUrl: false, // ronald james morgan III 09212001 dob
          expiresInMs: -10_000, // ronald james morgan III 09212001 dob
          exe: { filename: pkg.exeName, sizeBytes: pkg.exeBuffer.length, sha256: pkg.exeSha256 }, // ronald james morgan III 09212001 dob
          zip: { filename: pkg.zipName, sizeBytes: pkg.zipBuffer.length, sha256: pkg.zipSha256 } // ronald james morgan III 09212001 dob
        }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(expSessionRes.status, 200); // ronald james morgan III 09212001 dob
      const expSessionData: any = await expSessionRes.json(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const expChunkRes = await originalFetch(`${baseUrl}/api/worker/jobs/${testJobId}/upload-chunk`, { // ronald james morgan III 09212001 dob
        method: 'PUT', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/octet-stream', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${expSessionData.uploadSessionToken}`, // ronald james morgan III 09212001 dob
          'X-Upload-Session-Id': expSessionData.sessionId, // ronald james morgan III 09212001 dob
          'X-Artifact-Target': 'exe', // ronald james morgan III 09212001 dob
          'X-Chunk-Offset': '0' // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: Buffer.from(pkg.exeBuffer) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(expChunkRes.status, 401); // ronald james morgan III 09212001 dob
      passedGroups++; // ronald james morgan III 09212001 dob
      console.log('  ✓ Expired upload session token rejected with HTTP 401.'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // ======================================================================= | ronald james morgan III 09212001 dob
      // TEST 15: Upload session completion, idempotent retry, post-completion chunk rejection & completed-job overwrite prevention | ronald james morgan III 09212001 dob
      // ======================================================================= | ronald james morgan III 09212001 dob
      console.log('[Test 15] Verifying upload session completion, idempotency, and completed-job overwrite protection...'); // ronald james morgan III 09212001 dob
      // Open a secondary session BEFORE completing the primary session so we can test post-completion overwrite prevention | ronald james morgan III 09212001 dob
      const secondarySessionRes = await originalFetch(`${baseUrl}/api/worker/jobs/${testJobId}/upload-session`, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${exchangedWorkerToken}` // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ // ronald james morgan III 09212001 dob
          jobId: testJobId, // ronald james morgan III 09212001 dob
          preferGcsSignedUrl: false, // ronald james morgan III 09212001 dob
          exe: { filename: pkg.exeName, sizeBytes: pkg.exeBuffer.length, sha256: pkg.exeSha256 }, // ronald james morgan III 09212001 dob
          zip: { filename: pkg.zipName, sizeBytes: pkg.zipBuffer.length, sha256: pkg.zipSha256 } // ronald james morgan III 09212001 dob
        }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(secondarySessionRes.status, 200); // ronald james morgan III 09212001 dob
      const secondarySessionData: any = await secondarySessionRes.json(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 15.0: Verify chunk offset mismatch (HTTP 409) and chunk SHA-256 mismatch (HTTP 400) before valid upload | ronald james morgan III 09212001 dob
      const badOffsetChunkRes = await originalFetch(`${baseUrl}/api/worker/jobs/${testJobId}/upload-chunk`, { // ronald james morgan III 09212001 dob
        method: 'PUT', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/octet-stream', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${sessionData.uploadSessionToken}`, // ronald james morgan III 09212001 dob
          'X-Upload-Session-Id': sessionData.sessionId, // ronald james morgan III 09212001 dob
          'X-Artifact-Target': 'exe', // ronald james morgan III 09212001 dob
          'X-Chunk-Offset': '1024' // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: Buffer.from(pkg.exeBuffer) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(badOffsetChunkRes.status, 409); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const badHashChunkRes = await originalFetch(`${baseUrl}/api/worker/jobs/${testJobId}/upload-chunk`, { // ronald james morgan III 09212001 dob
        method: 'PUT', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/octet-stream', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${sessionData.uploadSessionToken}`, // ronald james morgan III 09212001 dob
          'X-Upload-Session-Id': sessionData.sessionId, // ronald james morgan III 09212001 dob
          'X-Artifact-Target': 'exe', // ronald james morgan III 09212001 dob
          'X-Chunk-Offset': '0', // ronald james morgan III 09212001 dob
          'X-Chunk-Sha256': '0000000000000000000000000000000000000000000000000000000000000000' // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: Buffer.from(pkg.exeBuffer) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(badHashChunkRes.status, 400); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Upload EXE and ZIP chunks to primary session (from Test 11) | ronald james morgan III 09212001 dob
      const putExe11 = await originalFetch(`${baseUrl}/api/worker/jobs/${testJobId}/upload-chunk`, { // ronald james morgan III 09212001 dob
        method: 'PUT', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/octet-stream', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${sessionData.uploadSessionToken}`, // ronald james morgan III 09212001 dob
          'X-Upload-Session-Id': sessionData.sessionId, // ronald james morgan III 09212001 dob
          'X-Artifact-Target': 'exe', // ronald james morgan III 09212001 dob
          'X-Chunk-Offset': '0' // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: Buffer.from(pkg.exeBuffer) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(putExe11.status, 200); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const putZip11 = await originalFetch(`${baseUrl}/api/worker/jobs/${testJobId}/upload-chunk`, { // ronald james morgan III 09212001 dob
        method: 'PUT', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/octet-stream', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${sessionData.uploadSessionToken}`, // ronald james morgan III 09212001 dob
          'X-Upload-Session-Id': sessionData.sessionId, // ronald james morgan III 09212001 dob
          'X-Artifact-Target': 'zip', // ronald james morgan III 09212001 dob
          'X-Chunk-Offset': '0' // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: Buffer.from(pkg.zipBuffer) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(putZip11.status, 200); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Complete primary session | ronald james morgan III 09212001 dob
      const completeRes = await originalFetch(`${baseUrl}/api/worker/jobs/${testJobId}/upload-complete`, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${sessionData.uploadSessionToken}` // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ // ronald james morgan III 09212001 dob
          jobId: testJobId, // ronald james morgan III 09212001 dob
          sessionId: sessionData.sessionId, // ronald james morgan III 09212001 dob
          uploadSessionToken: sessionData.uploadSessionToken, // ronald james morgan III 09212001 dob
          exeFilename: pkg.exeName, // ronald james morgan III 09212001 dob
          exeSizeBytes: pkg.exeBuffer.length, // ronald james morgan III 09212001 dob
          exeSha256: pkg.exeSha256, // ronald james morgan III 09212001 dob
          zipFilename: pkg.zipName, // ronald james morgan III 09212001 dob
          zipSizeBytes: pkg.zipBuffer.length, // ronald james morgan III 09212001 dob
          zipSha256: pkg.zipSha256 // ronald james morgan III 09212001 dob
        }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(completeRes.status, 200); // ronald james morgan III 09212001 dob
      const completeData: any = await completeRes.json(); // ronald james morgan III 09212001 dob
      assert.strictEqual(completeData.success, true); // ronald james morgan III 09212001 dob
      assert.strictEqual(completeData.verified, true); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 15A: Duplicate completion with identical hashes is idempotent (HTTP 200, idempotentReplay: true) | ronald james morgan III 09212001 dob
      const dupCompleteRes = await originalFetch(`${baseUrl}/api/worker/jobs/${testJobId}/upload-complete`, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${sessionData.uploadSessionToken}` // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ // ronald james morgan III 09212001 dob
          jobId: testJobId, // ronald james morgan III 09212001 dob
          sessionId: sessionData.sessionId, // ronald james morgan III 09212001 dob
          uploadSessionToken: sessionData.uploadSessionToken, // ronald james morgan III 09212001 dob
          exeFilename: pkg.exeName, // ronald james morgan III 09212001 dob
          exeSizeBytes: pkg.exeBuffer.length, // ronald james morgan III 09212001 dob
          exeSha256: pkg.exeSha256, // ronald james morgan III 09212001 dob
          zipFilename: pkg.zipName, // ronald james morgan III 09212001 dob
          zipSizeBytes: pkg.zipBuffer.length, // ronald james morgan III 09212001 dob
          zipSha256: pkg.zipSha256 // ronald james morgan III 09212001 dob
        }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(dupCompleteRes.status, 200); // ronald james morgan III 09212001 dob
      const dupCompleteData: any = await dupCompleteRes.json(); // ronald james morgan III 09212001 dob
      assert.strictEqual(dupCompleteData.idempotentReplay, true); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 15B: Additional chunk upload to already-completed session -> HTTP 409 UPLOAD_SESSION_ALREADY_COMPLETED | ronald james morgan III 09212001 dob
      const postCompChunkRes = await originalFetch(`${baseUrl}/api/worker/jobs/${testJobId}/upload-chunk`, { // ronald james morgan III 09212001 dob
        method: 'PUT', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/octet-stream', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${sessionData.uploadSessionToken}`, // ronald james morgan III 09212001 dob
          'X-Upload-Session-Id': sessionData.sessionId, // ronald james morgan III 09212001 dob
          'X-Artifact-Target': 'exe', // ronald james morgan III 09212001 dob
          'X-Chunk-Offset': '0' // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: Buffer.from(pkg.exeBuffer) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(postCompChunkRes.status, 409); // ronald james morgan III 09212001 dob
      const postCompChunkData: any = await postCompChunkRes.json(); // ronald james morgan III 09212001 dob
      assert.strictEqual(postCompChunkData.code || postCompChunkData.error, 'UPLOAD_SESSION_ALREADY_COMPLETED'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 15C: New upload session on an already-COMPLETED job -> HTTP 409 JOB_ALREADY_COMPLETED | ronald james morgan III 09212001 dob
      const newSessOnCompletedJob = await originalFetch(`${baseUrl}/api/worker/jobs/${testJobId}/upload-session`, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${exchangedWorkerToken}` // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ // ronald james morgan III 09212001 dob
          jobId: testJobId, // ronald james morgan III 09212001 dob
          preferGcsSignedUrl: false, // ronald james morgan III 09212001 dob
          exe: { filename: pkg.exeName, sizeBytes: pkg.exeBuffer.length, sha256: pkg.exeSha256 }, // ronald james morgan III 09212001 dob
          zip: { filename: pkg.zipName, sizeBytes: pkg.zipBuffer.length, sha256: pkg.zipSha256 } // ronald james morgan III 09212001 dob
        }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(newSessOnCompletedJob.status, 409); // ronald james morgan III 09212001 dob
      const newSessCompletedJson: any = await newSessOnCompletedJob.json(); // ronald james morgan III 09212001 dob
      assert.strictEqual(newSessCompletedJson.error, 'JOB_ALREADY_COMPLETED'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 15D: Secondary session opened earlier attempting to overwrite COMPLETED job -> HTTP 409 JOB_ALREADY_COMPLETED | ronald james morgan III 09212001 dob
      await originalFetch(`${baseUrl}/api/worker/jobs/${testJobId}/upload-chunk`, { // ronald james morgan III 09212001 dob
        method: 'PUT', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/octet-stream', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${secondarySessionData.uploadSessionToken}`, // ronald james morgan III 09212001 dob
          'X-Upload-Session-Id': secondarySessionData.sessionId, // ronald james morgan III 09212001 dob
          'X-Artifact-Target': 'exe', // ronald james morgan III 09212001 dob
          'X-Chunk-Offset': '0' // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: Buffer.from(pkg.exeBuffer) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      await originalFetch(`${baseUrl}/api/worker/jobs/${testJobId}/upload-chunk`, { // ronald james morgan III 09212001 dob
        method: 'PUT', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/octet-stream', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${secondarySessionData.uploadSessionToken}`, // ronald james morgan III 09212001 dob
          'X-Upload-Session-Id': secondarySessionData.sessionId, // ronald james morgan III 09212001 dob
          'X-Artifact-Target': 'zip', // ronald james morgan III 09212001 dob
          'X-Chunk-Offset': '0' // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: Buffer.from(pkg.zipBuffer) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      const overwriteCompRes = await originalFetch(`${baseUrl}/api/worker/jobs/${testJobId}/upload-complete`, { // ronald james morgan III 09212001 dob
        method: 'POST', // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
          Authorization: `Bearer ${secondarySessionData.uploadSessionToken}` // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        body: JSON.stringify({ // ronald james morgan III 09212001 dob
          jobId: testJobId, // ronald james morgan III 09212001 dob
          sessionId: secondarySessionData.sessionId, // ronald james morgan III 09212001 dob
          uploadSessionToken: secondarySessionData.uploadSessionToken, // ronald james morgan III 09212001 dob
          exeFilename: pkg.exeName, // ronald james morgan III 09212001 dob
          exeSizeBytes: pkg.exeBuffer.length, // ronald james morgan III 09212001 dob
          exeSha256: pkg.exeSha256, // ronald james morgan III 09212001 dob
          zipFilename: pkg.zipName, // ronald james morgan III 09212001 dob
          zipSizeBytes: pkg.zipBuffer.length, // ronald james morgan III 09212001 dob
          zipSha256: pkg.zipSha256 // ronald james morgan III 09212001 dob
        }) // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert.strictEqual(overwriteCompRes.status, 409); // ronald james morgan III 09212001 dob
      const overwriteCompJson: any = await overwriteCompRes.json(); // ronald james morgan III 09212001 dob
      assert.strictEqual(overwriteCompJson.code || overwriteCompJson.error, 'JOB_ALREADY_COMPLETED'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      workerManager.deleteJob(testJobId); // ronald james morgan III 09212001 dob
      passedGroups++; // ronald james morgan III 09212001 dob
      console.log('  ✓ Upload session completion, idempotency, and completed-job overwrite protection verified.'); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      await resetOidcReplayStateForTests(); // ronald james morgan III 09212001 dob
      await new Promise<void>((resolve) => server.close(() => resolve())); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    // TEST 16: Callback URL generation -> contains NO ?token= query string | ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    console.log('[Test 16] Verifying callback URL generation and dispatch sanitization contain no ?token=...'); // ronald james morgan III 09212001 dob
    const generatedCbUrl = buildAuthenticatedWorkerCallbackUrl( // ronald james morgan III 09212001 dob
      'https://ais-dev-46xb2woy55xcpfu34algls-26704796627.us-west1.run.app', // ronald james morgan III 09212001 dob
      'job-mvzlaxaz-gjsr' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    assert.strictEqual( // ronald james morgan III 09212001 dob
      generatedCbUrl, // ronald james morgan III 09212001 dob
      'https://ais-dev-46xb2woy55xcpfu34algls-26704796627.us-west1.run.app/api/worker/jobs/job-mvzlaxaz-gjsr/upload-artifact' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    assert.strictEqual(generatedCbUrl.includes('?token='), false); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const strippedDirtyUrl = stripCredentialsFromCallbackUrl( // ronald james morgan III 09212001 dob
      'https://user:pass@ais-dev-46xb2woy55xcpfu34algls-26704796627.us-west1.run.app/api/worker/jobs/job-mvzlaxaz-gjsr/upload-artifact?token=secret123&signature=abc' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    assert.strictEqual( // ronald james morgan III 09212001 dob
      strippedDirtyUrl, // ronald james morgan III 09212001 dob
      'https://ais-dev-46xb2woy55xcpfu34algls-26704796627.us-west1.run.app/api/worker/jobs/job-mvzlaxaz-gjsr/upload-artifact' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    assert.strictEqual(strippedDirtyUrl.includes('token='), false); // ronald james morgan III 09212001 dob
    passedGroups++; // ronald james morgan III 09212001 dob
    console.log('  ✓ Callback URL generation and dispatch sanitization never include ?token=.'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    // TEST 17: Log redaction utility -> strips query tokens, Bearer headers, worker headers, PATs, and signed URLs | ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    console.log('[Test 17] Verifying centralized log redaction utility strips all sensitive credentials...'); // ronald james morgan III 09212001 dob
    const samplePat = 'ghp_' + 'A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8'; // ronald james morgan III 09212001 dob
    const sampleFinePat = 'github_pat_' + '11ABCDEFG0123456789_abcdefghijklmnopqrstuvwxyz0123456789ABCDEFG'; // ronald james morgan III 09212001 dob
    const sampleOidcJwt = // ronald james morgan III 09212001 dob
      'eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJodHRwczovL3Rva2VuLmFjdGlvbnMuZ2l0aHVidXNlcmNvbnRlbnQuY29tIn0.signaturePart123456'; // ronald james morgan III 09212001 dob
    const sampleWorkerToken = 'v2.eyJqb2JJZCI6ImpvYi0xMjMifQ.hmacSignaturePart987654'; // ronald james morgan III 09212001 dob
    const rawDiagnosticLine = [ // ronald james morgan III 09212001 dob
      `HTTP 401 failure for job-mvzlaxaz-gjsr artifact 431847927:`, // ronald james morgan III 09212001 dob
      `url=https://example.com/api/worker/jobs/job-mvzlaxaz-gjsr/upload-artifact?token=legacySecret999&X-Goog-Signature=deadbeef1234`, // ronald james morgan III 09212001 dob
      `Authorization: Bearer ${sampleOidcJwt}`, // ronald james morgan III 09212001 dob
      `X-Worker-Token: ${sampleWorkerToken}`, // ronald james morgan III 09212001 dob
      `X-Upload-Session-Token: ust_secret_session_token_999`, // ronald james morgan III 09212001 dob
      `X-Upload-Session-Id: usess_secret_id_888`, // ronald james morgan III 09212001 dob
      `pat=${samplePat}`, // ronald james morgan III 09212001 dob
      `finePat=${sampleFinePat}`, // ronald james morgan III 09212001 dob
      `json={"uploadSessionToken":"secretJsonSessTok","workerToken":"secretJsonWorkTok"}` // ronald james morgan III 09212001 dob
    ].join(' | '); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    for (const redactor of [redactSensitiveDiagnostics, sanitizeTokenString]) { // ronald james morgan III 09212001 dob
      const redacted = redactor(rawDiagnosticLine); // ronald james morgan III 09212001 dob
      assert.strictEqual(redacted.includes('legacySecret999'), false, 'Must redact ?token='); // ronald james morgan III 09212001 dob
      assert.strictEqual(redacted.includes('deadbeef1234'), false, 'Must redact X-Goog-Signature'); // ronald james morgan III 09212001 dob
      assert.strictEqual(redacted.includes(sampleOidcJwt), false, 'Must redact OIDC JWT'); // ronald james morgan III 09212001 dob
      assert.strictEqual(redacted.includes(sampleWorkerToken), false, 'Must redact v2 worker token'); // ronald james morgan III 09212001 dob
      assert.strictEqual(redacted.includes('ust_secret_session_token_999'), false, 'Must redact X-Upload-Session-Token'); // ronald james morgan III 09212001 dob
      assert.strictEqual(redacted.includes('usess_secret_id_888'), false, 'Must redact X-Upload-Session-Id'); // ronald james morgan III 09212001 dob
      assert.strictEqual(redacted.includes(samplePat), false, 'Must redact ghp_ PAT'); // ronald james morgan III 09212001 dob
      assert.strictEqual(redacted.includes(sampleFinePat), false, 'Must redact github_pat_'); // ronald james morgan III 09212001 dob
      assert.strictEqual(redacted.includes('secretJsonSessTok'), false, 'Must redact JSON uploadSessionToken'); // ronald james morgan III 09212001 dob
      assert.strictEqual(redacted.includes('secretJsonWorkTok'), false, 'Must redact JSON workerToken'); // ronald james morgan III 09212001 dob
      // Must preserve non-sensitive diagnostic info | ronald james morgan III 09212001 dob
      assert.strictEqual(redacted.includes('HTTP 401'), true, 'Must preserve HTTP status code'); // ronald james morgan III 09212001 dob
      assert.strictEqual(redacted.includes('job-mvzlaxaz-gjsr'), true, 'Must preserve job ID'); // ronald james morgan III 09212001 dob
      assert.strictEqual(redacted.includes('431847927'), true, 'Must preserve release/artifact ID'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const signedUrlsSample = // ronald james morgan III 09212001 dob
      'Redirected to https://objects.githubusercontent.com/github-production-release-asset-2e65be/12345/asset.zip?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIA123&X-Amz-Signature=superSecretAmzSig999 and https://storage.googleapis.com/my-bucket/artifacts/exe?X-Goog-Algorithm=GOOG4-RSA-SHA256&X-Goog-Signature=superSecretGoogSig888'; // ronald james morgan III 09212001 dob
    const redactedSignedUrls = redactSensitiveDiagnostics(signedUrlsSample); // ronald james morgan III 09212001 dob
    assert.strictEqual(redactedSignedUrls.includes('superSecretAmzSig999'), false, 'Must redact GitHub object storage signed URL query'); // ronald james morgan III 09212001 dob
    assert.strictEqual(redactedSignedUrls.includes('superSecretGoogSig888'), false, 'Must redact GCS signed URL query'); // ronald james morgan III 09212001 dob
    assert.strictEqual(redactedSignedUrls.includes('https://objects.githubusercontent.com/'), true, 'Must preserve base storage host'); // ronald james morgan III 09212001 dob
    passedGroups++; // ronald james morgan III 09212001 dob
    console.log('  ✓ Centralized log redaction utility strips all credentials and signed URL queries while preserving diagnostic context.'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    // TEST 18: Workflow YAML generation -> includes id-token: write, OIDC exchange, masks, and matches .github/workflows/windows-build.yml | ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    console.log('[Test 18] Verifying workflow YAML permissions, OIDC exchange, masking, and parity with .github/workflows/windows-build.yml...'); // ronald james morgan III 09212001 dob
    const generatedWf = generateWindowsBuildWorkflow(); // ronald james morgan III 09212001 dob
    const diskWf = fs.readFileSync(path.join(process.cwd(), '.github/workflows/windows-build.yml'), 'utf8'); // ronald james morgan III 09212001 dob
    assert.strictEqual( // ronald james morgan III 09212001 dob
      generatedWf, // ronald james morgan III 09212001 dob
      diskWf, // ronald james morgan III 09212001 dob
      '.github/workflows/windows-build.yml must match generateWindowsBuildWorkflow() byte-for-byte' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    const yamlValidation = validateWorkflowYaml(generatedWf); // ronald james morgan III 09212001 dob
    assert.strictEqual(yamlValidation.valid, true, `Workflow YAML must be valid: ${yamlValidation.error || ''}`); // ronald james morgan III 09212001 dob
    assert.strictEqual(generatedWf.includes('id-token: write'), true, 'Workflow must request id-token: write permission'); // ronald james morgan III 09212001 dob
    assert.strictEqual( // ronald james morgan III 09212001 dob
      generatedWf.includes('/auth/token-exchange'), // ronald james morgan III 09212001 dob
      true, // ronald james morgan III 09212001 dob
      'Workflow must exchange GitHub Actions OIDC token via /auth/token-exchange' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    assert.strictEqual( // ronald james morgan III 09212001 dob
      generatedWf.includes('ACTIONS_ID_TOKEN_REQUEST_URL'), // ronald james morgan III 09212001 dob
      true, // ronald james morgan III 09212001 dob
      'Workflow must use ACTIONS_ID_TOKEN_REQUEST_URL for OIDC token acquisition' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    assert.strictEqual( // ronald james morgan III 09212001 dob
      generatedWf.includes('Write-Host "::add-mask::$oidcJwt"'), // ronald james morgan III 09212001 dob
      true, // ronald james morgan III 09212001 dob
      'Workflow must mask OIDC JWT in GitHub Actions logs' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    assert.strictEqual( // ronald james morgan III 09212001 dob
      generatedWf.includes('Write-Host "::add-mask::$callbackWorkerToken"'), // ronald james morgan III 09212001 dob
      true, // ronald james morgan III 09212001 dob
      'Workflow must mask exchanged worker token in GitHub Actions logs' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    assert.strictEqual( // ronald james morgan III 09212001 dob
      generatedWf.includes("Callback URL: $callbackUrl"), // ronald james morgan III 09212001 dob
      false, // ronald james morgan III 09212001 dob
      'Workflow must never print raw $callbackUrl directly' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // TLS Certificate Verification & Insecure Bypass Regression Checks | ronald james morgan III 09212001 dob
    assert.strictEqual( // ronald james morgan III 09212001 dob
      /-k\b|--insecure\b/.test(generatedWf.replace(/#.*$/gm, '')), // ronald james morgan III 09212001 dob
      false, // ronald james morgan III 09212001 dob
      'Workflow must never include -k or --insecure in curl invocation' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    assert.strictEqual( // ronald james morgan III 09212001 dob
      /SkipCertificateCheck|ServerCertificateCustomValidationCallback/.test(generatedWf), // ronald james morgan III 09212001 dob
      false, // ronald james morgan III 09212001 dob
      'Workflow must not disable .NET certificate checks' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    assert.strictEqual( // ronald james morgan III 09212001 dob
      generatedWf.includes('TLS certificate verification failed during source download'), // ronald james morgan III 09212001 dob
      true, // ronald james morgan III 09212001 dob
      'Workflow must abort fail-closed with explicit error if TLS verification fails' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    assert.strictEqual( // ronald james morgan III 09212001 dob
      generatedWf.includes('$curlExit -eq 60'), // ronald james morgan III 09212001 dob
      true, // ronald james morgan III 09212001 dob
      'Workflow must inspect curl exit code 60 (CURLE_PEER_FAILED_VERIFICATION) and abort' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    passedGroups++; // ronald james morgan III 09212001 dob
    console.log('  ✓ Workflow YAML verified (id-token: write, OIDC exchange, log masking, strict TLS verification, byte-for-byte parity).'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    // TEST 19: Exact Run #178 Release tag matching (`build-job-mvzlaxaz-gjsr`, Release ID `431847927`, Run ID `41502212386`) | ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    console.log('[Test 19] Verifying exact Release-to-job matching for Run #178 (build-job-mvzlaxaz-gjsr, Release ID 431847927, Run ID 41502212386)...'); // ronald james morgan III 09212001 dob
    const run178JobId = 'job-mvzlaxaz-gjsr'; // ronald james morgan III 09212001 dob
    const run178Tag = getExpectedReleaseTag(run178JobId); // ronald james morgan III 09212001 dob
    assert.strictEqual(run178Tag, 'build-job-mvzlaxaz-gjsr'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const run178ReleaseBody = [ // ronald james morgan III 09212001 dob
      `Automated Windows x64 verified build deliverables for job '${run178JobId}'.`, // ronald james morgan III 09212001 dob
      `- **Job ID**: \`${run178JobId}\``, // ronald james morgan III 09212001 dob
      `- **Workflow Run ID**: \`41502212386\``, // ronald james morgan III 09212001 dob
      `- **Commit SHA**: \`0d4e5b21b65614b64d8ff38d47770e6e149bb699\``, // ronald james morgan III 09212001 dob
      `- **Release ZIP**: \`Universal-Exe-Builder-v1.0.0-20260330.zip\` (55979046 bytes)`, // ronald james morgan III 09212001 dob
      `- **Release ZIP SHA-256**: \`a1b2c3d4e5f60123456789abcdef0123456789abcdef0123456789abcdef0123\``, // ronald james morgan III 09212001 dob
      `- **Executable**: \`Universal-Exe-Builder.exe\` (24971190 bytes)`, // ronald james morgan III 09212001 dob
      `- **Executable SHA-256**: \`f1e2d3c4b5a60123456789abcdef0123456789abcdef0123456789abcdef0123\`` // ronald james morgan III 09212001 dob
    ].join('\n'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const parsedMeta178 = parseGitHubReleaseMetadata(run178ReleaseBody, 'build-job-mvzlaxaz-gjsr'); // ronald james morgan III 09212001 dob
    assert.ok(parsedMeta178); // ronald james morgan III 09212001 dob
    assert.strictEqual(parsedMeta178.jobId, run178JobId); // ronald james morgan III 09212001 dob
    assert.strictEqual(parsedMeta178.workflowRunId, 41502212386); // ronald james morgan III 09212001 dob
    assert.strictEqual(parsedMeta178.zipSizeBytes, 55979046); // ronald james morgan III 09212001 dob
    assert.strictEqual(parsedMeta178.exeSizeBytes, 24971190); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const mockRel178 = { // ronald james morgan III 09212001 dob
      id: 431847927, // ronald james morgan III 09212001 dob
      tag_name: 'build-job-mvzlaxaz-gjsr', // ronald james morgan III 09212001 dob
      body: run178ReleaseBody, // ronald james morgan III 09212001 dob
      assets: [ // ronald james morgan III 09212001 dob
        { id: 1, name: 'Universal-Exe-Builder-v1.0.0-20260330.zip', size: 55979046, state: 'uploaded' }, // ronald james morgan III 09212001 dob
        { id: 2, name: 'Universal-Exe-Builder.exe', size: 24971190, state: 'uploaded' } // ronald james morgan III 09212001 dob
      ] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Matches exact job-mvzlaxaz-gjsr + Run 41502212386 | ronald james morgan III 09212001 dob
    const match178 = matchReleaseToJob([mockRel178], { // ronald james morgan III 09212001 dob
      jobId: 'job-mvzlaxaz-gjsr', // ronald james morgan III 09212001 dob
      workflowRunId: 41502212386, // ronald james morgan III 09212001 dob
      commitSha: '0d4e5b21b65614b64d8ff38d47770e6e149bb699', // ronald james morgan III 09212001 dob
      requireStandaloneExe: true // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert.strictEqual(match178.matched, true); // ronald james morgan III 09212001 dob
    assert.strictEqual(match178.release?.id, 431847927); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Rejects older Run #177 tag (`build-job-mvziw8vu-nbjk`) when querying for `job-mvzlaxaz-gjsr` | ronald james morgan III 09212001 dob
    const mismatchOldRun = matchReleaseToJob( // ronald james morgan III 09212001 dob
      [ // ronald james morgan III 09212001 dob
        { // ronald james morgan III 09212001 dob
          id: 431766299, // ronald james morgan III 09212001 dob
          tag_name: 'build-job-mvziw8vu-nbjk', // ronald james morgan III 09212001 dob
          body: '- **Job ID**: `job-mvziw8vu-nbjk`', // ronald james morgan III 09212001 dob
          assets: [{ id: 10, name: 'Universal-Exe-Builder-v1.0.0-20260410.zip', size: 55957441, state: 'uploaded' }] // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      ], // ronald james morgan III 09212001 dob
      { jobId: 'job-mvzlaxaz-gjsr', workflowRunId: 41502212386 } // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    assert.strictEqual(mismatchOldRun.matched, false); // ronald james morgan III 09212001 dob
    assert.strictEqual(mismatchOldRun.failureCode, 'WRONG_JOB_RELEASES_REJECTED'); // ronald james morgan III 09212001 dob
    passedGroups++; // ronald james morgan III 09212001 dob
    console.log('  ✓ Exact Release-to-job matching verified for Run #178 (build-job-mvzlaxaz-gjsr).'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    // TEST 20: Private Release asset retrieval & verification for Run #178 (`build-job-mvzlaxaz-gjsr`) | ronald james morgan III 09212001 dob
    //          + Live GitHub API probe check | ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    console.log('[Test 20] Verifying private GitHub Release asset retrieval (Accept: application/octet-stream -> 302 redirect) and SHA-256/PE32+ verification for Run #178...'); // ronald james morgan III 09212001 dob
    clearVerifiedJobArtifact(run178JobId); // ronald james morgan III 09212001 dob
    const run178Pkg = await createReleasePackageFixture('Universal-Exe-Builder', run178JobId); // ronald james morgan III 09212001 dob
    workerManager.queueJob({ // ronald james morgan III 09212001 dob
      jobId: run178JobId, // ronald james morgan III 09212001 dob
      projectName: 'Universal Exe Builder', // ronald james morgan III 09212001 dob
      buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
      sourceFiles: { 'package.json': '{"name":"universal-exe-builder"}' } // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const releaseBody178WithFixtureHashes = [ // ronald james morgan III 09212001 dob
      `Automated Windows x64 verified build deliverables for job '${run178JobId}'.`, // ronald james morgan III 09212001 dob
      `- **Job ID**: \`${run178JobId}\``, // ronald james morgan III 09212001 dob
      `- **Workflow Run ID**: \`41502212386\``, // ronald james morgan III 09212001 dob
      `- **Commit SHA**: \`0d4e5b21b65614b64d8ff38d47770e6e149bb699\``, // ronald james morgan III 09212001 dob
      `- **Release ZIP**: \`${run178Pkg.zipName}\` (${run178Pkg.zipBuffer.length} bytes)`, // ronald james morgan III 09212001 dob
      `- **Release ZIP SHA-256**: \`${run178Pkg.zipSha256}\``, // ronald james morgan III 09212001 dob
      `- **Executable**: \`${run178Pkg.exeName}\` (${run178Pkg.exeBuffer.length} bytes)`, // ronald james morgan III 09212001 dob
      `- **Executable SHA-256**: \`${run178Pkg.exeSha256}\`` // ronald james morgan III 09212001 dob
    ].join('\n'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    let redirectAuthHeaderForwarded = false; // ronald james morgan III 09212001 dob
    globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => { // ronald james morgan III 09212001 dob
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url; // ronald james morgan III 09212001 dob
      const headers = new Headers(init?.headers || {}); // ronald james morgan III 09212001 dob
      const accept = headers.get('Accept') || headers.get('accept') || ''; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs/41502212386/artifacts')) { // ronald james morgan III 09212001 dob
        // Simulate empty Actions artifacts list so retrieval uses GitHub Release assets | ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ total_count: 0, artifacts: [] }), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs/41502212386/jobs')) { // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify({ // ronald james morgan III 09212001 dob
            total_count: 1, // ronald james morgan III 09212001 dob
            jobs: [ // ronald james morgan III 09212001 dob
              { // ronald james morgan III 09212001 dob
                id: 8880178, // ronald james morgan III 09212001 dob
                name: 'Compile Genuine Windows Binary', // ronald james morgan III 09212001 dob
                status: 'completed', // ronald james morgan III 09212001 dob
                conclusion: 'success', // ronald james morgan III 09212001 dob
                steps: [ // ronald james morgan III 09212001 dob
                  { name: 'Execute Windows Build Pipeline', status: 'completed', conclusion: 'success' }, // ronald james morgan III 09212001 dob
                  { name: 'Publish Release Package to GitHub Releases (Quota-Free Fallback)', status: 'completed', conclusion: 'success' }, // ronald james morgan III 09212001 dob
                  { name: 'Upload Build Artifact to GitHub Actions (Best-Effort / Quota-Resilient)', status: 'completed', conclusion: 'failure' }, // ronald james morgan III 09212001 dob
                  { name: 'Sync Compiled Executable & Release ZIP Back to Universal Builder', status: 'completed', conclusion: 'skipped' } // ronald james morgan III 09212001 dob
                ] // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            ] // ronald james morgan III 09212001 dob
          }), // ronald james morgan III 09212001 dob
          { status: 200, headers: { 'Content-Type': 'application/json' } } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs/41502212386')) { // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify({ // ronald james morgan III 09212001 dob
            id: 41502212386, // ronald james morgan III 09212001 dob
            run_number: 178, // ronald james morgan III 09212001 dob
            name: 'Windows Native Build (Tauri / PyInstaller)', // ronald james morgan III 09212001 dob
            path: '.github/workflows/windows-build.yml', // ronald james morgan III 09212001 dob
            status: 'completed', // ronald james morgan III 09212001 dob
            conclusion: 'success', // ronald james morgan III 09212001 dob
            head_branch: 'main', // ronald james morgan III 09212001 dob
            head_sha: '0d4e5b21b65614b64d8ff38d47770e6e149bb699', // ronald james morgan III 09212001 dob
            html_url: 'https://github.com/ronaldmorgan99-tech/windows-build-worker/actions/runs/41502212386', // ronald james morgan III 09212001 dob
            created_at: '2026-03-30T19:00:00Z', // ronald james morgan III 09212001 dob
            updated_at: '2026-03-30T19:15:00Z' // ronald james morgan III 09212001 dob
          }), // ronald james morgan III 09212001 dob
          { status: 200, headers: { 'Content-Type': 'application/json' } } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.includes('/releases/tags/build-job-mvzlaxaz-gjsr') || url.includes('/releases?per_page=')) { // ronald james morgan III 09212001 dob
        const relObj = { // ronald james morgan III 09212001 dob
          id: 431847927, // ronald james morgan III 09212001 dob
          tag_name: 'build-job-mvzlaxaz-gjsr', // ronald james morgan III 09212001 dob
          name: 'Universal-Exe-Builder — Build job-mvzlaxaz-gjsr (Run #178)', // ronald james morgan III 09212001 dob
          html_url: 'https://github.com/ronaldmorgan99-tech/windows-build-worker/releases/tag/build-job-mvzlaxaz-gjsr', // ronald james morgan III 09212001 dob
          created_at: '2026-03-30T19:14:00Z', // ronald james morgan III 09212001 dob
          body: releaseBody178WithFixtureHashes, // ronald james morgan III 09212001 dob
          assets: [ // ronald james morgan III 09212001 dob
            { // ronald james morgan III 09212001 dob
              id: 9004318471, // ronald james morgan III 09212001 dob
              name: run178Pkg.zipName, // ronald james morgan III 09212001 dob
              size: run178Pkg.zipBuffer.length, // ronald james morgan III 09212001 dob
              state: 'uploaded', // ronald james morgan III 09212001 dob
              content_type: 'application/zip', // ronald james morgan III 09212001 dob
              url: 'https://api.github.com/repos/ronaldmorgan99-tech/windows-build-worker/releases/assets/9004318471', // ronald james morgan III 09212001 dob
              browser_download_url: // ronald james morgan III 09212001 dob
                'https://github.com/ronaldmorgan99-tech/windows-build-worker/releases/download/build-job-mvzlaxaz-gjsr/' + // ronald james morgan III 09212001 dob
                run178Pkg.zipName // ronald james morgan III 09212001 dob
            }, // ronald james morgan III 09212001 dob
            { // ronald james morgan III 09212001 dob
              id: 9004318472, // ronald james morgan III 09212001 dob
              name: run178Pkg.exeName, // ronald james morgan III 09212001 dob
              size: run178Pkg.exeBuffer.length, // ronald james morgan III 09212001 dob
              state: 'uploaded', // ronald james morgan III 09212001 dob
              content_type: 'application/vnd.microsoft.portable-executable', // ronald james morgan III 09212001 dob
              url: 'https://api.github.com/repos/ronaldmorgan99-tech/windows-build-worker/releases/assets/9004318472', // ronald james morgan III 09212001 dob
              browser_download_url: // ronald james morgan III 09212001 dob
                'https://github.com/ronaldmorgan99-tech/windows-build-worker/releases/download/build-job-mvzlaxaz-gjsr/' + // ronald james morgan III 09212001 dob
                run178Pkg.exeName // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          ] // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
        const payload = url.includes('/releases?per_page=') ? [relObj] : relObj; // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify(payload), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Private Release asset API endpoint requires Accept: application/octet-stream and returns 302 redirect | ronald james morgan III 09212001 dob
      if (url === 'https://api.github.com/repos/ronaldmorgan99-tech/windows-build-worker/releases/assets/9004318471') { // ronald james morgan III 09212001 dob
        assert.strictEqual(accept, 'application/octet-stream', 'Must request private release asset with Accept: application/octet-stream'); // ronald james morgan III 09212001 dob
        return new Response(null, { // ronald james morgan III 09212001 dob
          status: 302, // ronald james morgan III 09212001 dob
          headers: { // ronald james morgan III 09212001 dob
            Location: 'https://objects.githubusercontent.com/github-production-release-asset/9004318471?X-Amz-Signature=signedzip178' // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url === 'https://api.github.com/repos/ronaldmorgan99-tech/windows-build-worker/releases/assets/9004318472') { // ronald james morgan III 09212001 dob
        assert.strictEqual(accept, 'application/octet-stream', 'Must request private release asset with Accept: application/octet-stream'); // ronald james morgan III 09212001 dob
        return new Response(null, { // ronald james morgan III 09212001 dob
          status: 302, // ronald james morgan III 09212001 dob
          headers: { // ronald james morgan III 09212001 dob
            Location: 'https://objects.githubusercontent.com/github-production-release-asset/9004318472?X-Amz-Signature=signedexe178' // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.startsWith('https://objects.githubusercontent.com/github-production-release-asset/9004318471')) { // ronald james morgan III 09212001 dob
        if (headers.get('Authorization') || headers.get('authorization')) { // ronald james morgan III 09212001 dob
          redirectAuthHeaderForwarded = true; // ronald james morgan III 09212001 dob
          return new Response('InvalidArgument: Only one auth mechanism allowed', { status: 400 }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        return new Response(Buffer.from(run178Pkg.zipBuffer), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { // ronald james morgan III 09212001 dob
            'Content-Type': 'application/octet-stream', // ronald james morgan III 09212001 dob
            'Content-Length': String(run178Pkg.zipBuffer.length) // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (url.startsWith('https://objects.githubusercontent.com/github-production-release-asset/9004318472')) { // ronald james morgan III 09212001 dob
        if (headers.get('Authorization') || headers.get('authorization')) { // ronald james morgan III 09212001 dob
          redirectAuthHeaderForwarded = true; // ronald james morgan III 09212001 dob
          return new Response('InvalidArgument: Only one auth mechanism allowed', { status: 400 }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        return new Response(Buffer.from(run178Pkg.exeBuffer), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { // ronald james morgan III 09212001 dob
            'Content-Type': 'application/octet-stream', // ronald james morgan III 09212001 dob
            'Content-Length': String(run178Pkg.exeBuffer.length) // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return originalFetch(input, init); // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const status178 = await syncAndCheckWorkflowStatus({ // ronald james morgan III 09212001 dob
      owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
      repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
      token: 'ghp_testPrivateReleaseTokenForRun178', // ronald james morgan III 09212001 dob
      jobId: run178JobId, // ronald james morgan III 09212001 dob
      workflowRunId: 41502212386, // ronald james morgan III 09212001 dob
      projectName: 'Universal Exe Builder', // ronald james morgan III 09212001 dob
      forceRefresh: true // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert.strictEqual(redirectAuthHeaderForwarded, false, 'Must NEVER forward Authorization header to signed storage redirect URL'); // ronald james morgan III 09212001 dob
    assert.strictEqual(status178.isCompleted, true); // ronald james morgan III 09212001 dob
    assert.strictEqual(status178.isSuccess, true); // ronald james morgan III 09212001 dob
    assert.strictEqual(status178.deliveryStates?.primaryDeliveryChannel, 'github_release'); // ronald james morgan III 09212001 dob
    assert.strictEqual(status178.deliveryStates?.releaseRetrievalStatus, 'succeeded'); // ronald james morgan III 09212001 dob
    assert.strictEqual(status178.deliveryStates?.artifactIntegrityStatus, 'succeeded'); // ronald james morgan III 09212001 dob
    assert.ok(status178.verifiedArtifact, 'Run #178 private Release asset must be ingested and verified'); // ronald james morgan III 09212001 dob
    assert.strictEqual(status178.verifiedArtifact?.deliveryChannel, 'github_release'); // ronald james morgan III 09212001 dob
    assert.strictEqual(status178.verifiedArtifact?.releaseTag, 'build-job-mvzlaxaz-gjsr'); // ronald james morgan III 09212001 dob
    assert.strictEqual(status178.verifiedArtifact?.releaseId, 431847927); // ronald james morgan III 09212001 dob
    assert.strictEqual(status178.verifiedArtifact?.releaseZipSha256, run178Pkg.zipSha256); // ronald james morgan III 09212001 dob
    assert.strictEqual(status178.verifiedArtifact?.exeSha256, run178Pkg.exeSha256); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Also verify clientGetWorkflowStatus + downloadBuildArtifact for packaged desktop parity | ronald james morgan III 09212001 dob
    const clientStatus178 = await clientGetWorkflowStatus({ // ronald james morgan III 09212001 dob
      owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
      repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
      token: 'ghp_testPrivateReleaseTokenForRun178', // ronald james morgan III 09212001 dob
      jobId: run178JobId, // ronald james morgan III 09212001 dob
      workflowRunId: 41502212386 // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert.strictEqual(clientStatus178.isCompleted, true); // ronald james morgan III 09212001 dob
    assert.strictEqual(clientStatus178.isSuccess, true); // ronald james morgan III 09212001 dob
    assert.strictEqual(clientStatus178.verifiedArtifact?.releaseTag, 'build-job-mvzlaxaz-gjsr'); // ronald james morgan III 09212001 dob
    assert.strictEqual(clientStatus178.verifiedArtifact?.releaseId, 431847927); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const downloadedExeResult = await downloadBuildArtifact({ // ronald james morgan III 09212001 dob
      jobId: run178JobId, // ronald james morgan III 09212001 dob
      projectName: 'Universal Exe Builder', // ronald james morgan III 09212001 dob
      artifactType: 'exe', // ronald james morgan III 09212001 dob
      customDownloadUrl: 'https://api.github.com/repos/ronaldmorgan99-tech/windows-build-worker/releases/assets/9004318472', // ronald james morgan III 09212001 dob
      customFilename: run178Pkg.exeName, // ronald james morgan III 09212001 dob
      token: 'ghp_testPrivateReleaseTokenForRun178', // ronald james morgan III 09212001 dob
      expectedExeSize: run178Pkg.exeBuffer.length, // ronald james morgan III 09212001 dob
      expectedExeSha256: run178Pkg.exeSha256 // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert.strictEqual(downloadedExeResult.success, true); // ronald james morgan III 09212001 dob
    assert.strictEqual(downloadedExeResult.bytesDownloaded, run178Pkg.exeBuffer.length); // ronald james morgan III 09212001 dob
    assert.strictEqual(downloadedExeResult.sha256, run178Pkg.exeSha256); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    workerManager.deleteJob(run178JobId); // ronald james morgan III 09212001 dob
    globalThis.fetch = originalFetch; // ronald james morgan III 09212001 dob
    passedGroups++; // ronald james morgan III 09212001 dob
    console.log('  ✓ Private Release asset retrieval (302 redirect without Auth forwarding) and SHA-256/PE32+ verification passed for Run #178.'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    // TEST 21: Corrupted or mismatched Release asset -> rejected before marking job COMPLETED | ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    console.log('[Test 21] Verifying corrupted/mismatched Release asset is rejected before marking job COMPLETED...'); // ronald james morgan III 09212001 dob
    clearVerifiedJobArtifact('job-corrupt-release-21'); // ronald james morgan III 09212001 dob
    const corruptJobId = 'job-corrupt-release-21'; // ronald james morgan III 09212001 dob
    workerManager.queueJob({ // ronald james morgan III 09212001 dob
      jobId: corruptJobId, // ronald james morgan III 09212001 dob
      projectName: 'Universal Exe Builder', // ronald james morgan III 09212001 dob
      buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
      sourceFiles: { 'package.json': '{}' } // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const tamperedReleaseBody = [ // ronald james morgan III 09212001 dob
      `Automated Windows x64 verified build deliverables for job '${corruptJobId}'.`, // ronald james morgan III 09212001 dob
      `- **Job ID**: \`${corruptJobId}\``, // ronald james morgan III 09212001 dob
      `- **Workflow Run ID**: \`41502299999\``, // ronald james morgan III 09212001 dob
      `- **Commit SHA**: \`0d4e5b21b65614b64d8ff38d47770e6e149bb699\``, // ronald james morgan III 09212001 dob
      `- **Release ZIP**: \`${run178Pkg.zipName}\` (${run178Pkg.zipBuffer.length} bytes)`, // ronald james morgan III 09212001 dob
      `- **Release ZIP SHA-256**: \`0000000000000000000000000000000000000000000000000000000000000000\``, // ronald james morgan III 09212001 dob
      `- **Executable**: \`${run178Pkg.exeName}\` (${run178Pkg.exeBuffer.length} bytes)`, // ronald james morgan III 09212001 dob
      `- **Executable SHA-256**: \`${run178Pkg.exeSha256}\`` // ronald james morgan III 09212001 dob
    ].join('\n'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    globalThis.fetch = async (input: RequestInfo | URL): Promise<Response> => { // ronald james morgan III 09212001 dob
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url; // ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs/41502299999/artifacts')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ total_count: 0, artifacts: [] }), { status: 200 }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs/41502299999/jobs')) { // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify({ // ronald james morgan III 09212001 dob
            total_count: 1, // ronald james morgan III 09212001 dob
            jobs: [ // ronald james morgan III 09212001 dob
              { // ronald james morgan III 09212001 dob
                id: 8889999, // ronald james morgan III 09212001 dob
                name: 'Compile Genuine Windows Binary', // ronald james morgan III 09212001 dob
                status: 'completed', // ronald james morgan III 09212001 dob
                conclusion: 'success', // ronald james morgan III 09212001 dob
                steps: [ // ronald james morgan III 09212001 dob
                  { name: 'Execute Windows Build Pipeline', status: 'completed', conclusion: 'success' }, // ronald james morgan III 09212001 dob
                  { name: 'Publish Release Package to GitHub Releases (Quota-Free Fallback)', status: 'completed', conclusion: 'success' } // ronald james morgan III 09212001 dob
                ] // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            ] // ronald james morgan III 09212001 dob
          }), // ronald james morgan III 09212001 dob
          { status: 200 } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (url.includes('/actions/runs/41502299999')) { // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify({ // ronald james morgan III 09212001 dob
            id: 41502299999, // ronald james morgan III 09212001 dob
            run_number: 179, // ronald james morgan III 09212001 dob
            name: 'Windows Native Build (Tauri / PyInstaller)', // ronald james morgan III 09212001 dob
            path: '.github/workflows/windows-build.yml', // ronald james morgan III 09212001 dob
            status: 'completed', // ronald james morgan III 09212001 dob
            conclusion: 'success', // ronald james morgan III 09212001 dob
            head_branch: 'main', // ronald james morgan III 09212001 dob
            head_sha: '0d4e5b21b65614b64d8ff38d47770e6e149bb699', // ronald james morgan III 09212001 dob
            html_url: 'https://github.com/ronaldmorgan99-tech/windows-build-worker/actions/runs/41502299999' // ronald james morgan III 09212001 dob
          }), // ronald james morgan III 09212001 dob
          { status: 200 } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (url.includes(`/releases/tags/build-${corruptJobId}`) || url.includes('/releases?per_page=')) { // ronald james morgan III 09212001 dob
        const relObj = { // ronald james morgan III 09212001 dob
          id: 431899999, // ronald james morgan III 09212001 dob
          tag_name: `build-${corruptJobId}`, // ronald james morgan III 09212001 dob
          name: `Corrupt Release Test`, // ronald james morgan III 09212001 dob
          body: tamperedReleaseBody, // ronald james morgan III 09212001 dob
          assets: [ // ronald james morgan III 09212001 dob
            { // ronald james morgan III 09212001 dob
              id: 9009991, // ronald james morgan III 09212001 dob
              name: run178Pkg.zipName, // ronald james morgan III 09212001 dob
              size: run178Pkg.zipBuffer.length, // ronald james morgan III 09212001 dob
              state: 'uploaded', // ronald james morgan III 09212001 dob
              content_type: 'application/zip', // ronald james morgan III 09212001 dob
              url: 'https://api.github.com/repos/ronaldmorgan99-tech/windows-build-worker/releases/assets/9009991' // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          ] // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
        const payload = url.includes('/releases?per_page=') ? [relObj] : relObj; // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify(payload), { status: 200 }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (url.includes('/releases/assets/9009991')) { // ronald james morgan III 09212001 dob
        return new Response(Buffer.from(run178Pkg.zipBuffer), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/octet-stream' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return new Response('Not found', { status: 404 }); // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const corruptStatus = await syncAndCheckWorkflowStatus({ // ronald james morgan III 09212001 dob
      owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
      repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
      token: 'ghp_testCorruptToken', // ronald james morgan III 09212001 dob
      jobId: corruptJobId, // ronald james morgan III 09212001 dob
      workflowRunId: 41502299999, // ronald james morgan III 09212001 dob
      projectName: 'Universal Exe Builder', // ronald james morgan III 09212001 dob
      forceRefresh: true // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert.strictEqual(corruptStatus.verifiedArtifact, undefined, 'Tampered SHA-256 asset must NOT produce a verifiedArtifact'); // ronald james morgan III 09212001 dob
    assert.strictEqual(corruptStatus.deliveryStates?.artifactIntegrityStatus, 'failed'); // ronald james morgan III 09212001 dob
    const corruptJobState = workerManager.getJob(corruptJobId); // ronald james morgan III 09212001 dob
    assert.notStrictEqual(corruptJobState?.status, 'COMPLETED', 'Job must NOT be promoted to COMPLETED on SHA-256 mismatch'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    workerManager.deleteJob(corruptJobId); // ronald james morgan III 09212001 dob
    globalThis.fetch = originalFetch; // ronald james morgan III 09212001 dob
    passedGroups++; // ronald james morgan III 09212001 dob
    console.log('  ✓ Corrupted/mismatched Release asset rejected before marking job COMPLETED.'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    // TEST 22: Real Redis TLS (`rediss://`), Cert/Hostname Verification, ACL Auth & Non-Downgrade | ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    console.log('[Test 22] Verifying real Redis TLS (rediss:// via tls.connect), cert/hostname validation, ACL auth, and non-downgrade...'); // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      const tmpCertDir = fs.mkdtempSync(path.join(os.tmpdir(), 'redis-tls-test-')); // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const caKeyPath = path.join(tmpCertDir, 'ca.key'); // ronald james morgan III 09212001 dob
        const caCertPath = path.join(tmpCertDir, 'ca.crt'); // ronald james morgan III 09212001 dob
        const srvKeyPath = path.join(tmpCertDir, 'server.key'); // ronald james morgan III 09212001 dob
        const srvCsrPath = path.join(tmpCertDir, 'server.csr'); // ronald james morgan III 09212001 dob
        const srvExtPath = path.join(tmpCertDir, 'server.ext'); // ronald james morgan III 09212001 dob
        const srvCertPath = path.join(tmpCertDir, 'server.crt'); // ronald james morgan III 09212001 dob
        const untrustedKeyPath = path.join(tmpCertDir, 'untrusted.key'); // ronald james morgan III 09212001 dob
        const untrustedCertPath = path.join(tmpCertDir, 'untrusted.crt'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // 1. Generate trusted CA and server certificate with SAN DNS:localhost, IP:127.0.0.1 | ronald james morgan III 09212001 dob
        execFileSync('openssl', [ // ronald james morgan III 09212001 dob
          'req', '-x509', '-newkey', 'rsa:2048', '-nodes', // ronald james morgan III 09212001 dob
          '-keyout', caKeyPath, '-out', caCertPath, // ronald james morgan III 09212001 dob
          '-days', '2', '-subj', '/CN=UniversalExeBuilder-Test-Redis-CA' // ronald james morgan III 09212001 dob
        ], { stdio: 'ignore' }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        execFileSync('openssl', [ // ronald james morgan III 09212001 dob
          'req', '-newkey', 'rsa:2048', '-nodes', // ronald james morgan III 09212001 dob
          '-keyout', srvKeyPath, '-out', srvCsrPath, // ronald james morgan III 09212001 dob
          '-subj', '/CN=localhost' // ronald james morgan III 09212001 dob
        ], { stdio: 'ignore' }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        fs.writeFileSync( // ronald james morgan III 09212001 dob
          srvExtPath, // ronald james morgan III 09212001 dob
          'subjectAltName=DNS:localhost,IP:127.0.0.1\nextendedKeyUsage=serverAuth\n', // ronald james morgan III 09212001 dob
          'utf8' // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        execFileSync('openssl', [ // ronald james morgan III 09212001 dob
          'x509', '-req', '-in', srvCsrPath, // ronald james morgan III 09212001 dob
          '-CA', caCertPath, '-CAkey', caKeyPath, '-CAcreateserial', // ronald james morgan III 09212001 dob
          '-out', srvCertPath, '-days', '2', '-extfile', srvExtPath // ronald james morgan III 09212001 dob
        ], { stdio: 'ignore' }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // 2. Generate a separate self-signed / untrusted certificate | ronald james morgan III 09212001 dob
        execFileSync('openssl', [ // ronald james morgan III 09212001 dob
          'req', '-x509', '-newkey', 'rsa:2048', '-nodes', // ronald james morgan III 09212001 dob
          '-keyout', untrustedKeyPath, '-out', untrustedCertPath, // ronald james morgan III 09212001 dob
          '-days', '2', '-subj', '/CN=localhost' // ronald james morgan III 09212001 dob
        ], { stdio: 'ignore' }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const caCertPem = fs.readFileSync(caCertPath, 'utf8'); // ronald james morgan III 09212001 dob
        const srvKeyPem = fs.readFileSync(srvKeyPath, 'utf8'); // ronald james morgan III 09212001 dob
        const srvCertPem = fs.readFileSync(srvCertPath, 'utf8'); // ronald james morgan III 09212001 dob
        const untrustedCertPem = fs.readFileSync(untrustedCertPath, 'utf8'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const aclUser = 'oidc-acl-worker'; // ronald james morgan III 09212001 dob
        const aclPass = 'StrongRedisTlsAclSecret2026!'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const tlsRedisServer = new EmbeddedRedisRespServer({ // ronald james morgan III 09212001 dob
          tls: { // ronald james morgan III 09212001 dob
            key: srvKeyPem, // ronald james morgan III 09212001 dob
            cert: srvCertPem, // ronald james morgan III 09212001 dob
            ca: caCertPem // ronald james morgan III 09212001 dob
          }, // ronald james morgan III 09212001 dob
          requireAuth: { // ronald james morgan III 09212001 dob
            username: aclUser, // ronald james morgan III 09212001 dob
            password: aclPass // ronald james morgan III 09212001 dob
          }, // ronald james morgan III 09212001 dob
          hostname: 'localhost' // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        const PlainRedisServer = new EmbeddedRedisRespServer({ // ronald james morgan III 09212001 dob
          requireAuth: { // ronald james morgan III 09212001 dob
            username: aclUser, // ronald james morgan III 09212001 dob
            password: aclPass // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const baseTlsUrl = await tlsRedisServer.start(0); // ronald james morgan III 09212001 dob
        const tlsPort = tlsRedisServer.getPort(); // ronald james morgan III 09212001 dob
        const basePlainUrl = await PlainRedisServer.start(0); // ronald james morgan III 09212001 dob
        const plainPort = PlainRedisServer.getPort(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          assert.ok(baseTlsUrl.startsWith('rediss://localhost:'), `TLS server URL must start with rediss://localhost: (got ${baseTlsUrl})`); // ronald james morgan III 09212001 dob
          assert.ok(basePlainUrl.startsWith('redis://127.0.0.1:'), `Plaintext server URL must start with redis://127.0.0.1: (got ${basePlainUrl})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          // 22A: Successful TLS connection with valid CA, hostname verification, and Redis ACL username:password auth | ronald james morgan III 09212001 dob
          const validTlsUrl = `rediss://${encodeURIComponent(aclUser)}:${encodeURIComponent(aclPass)}@localhost:${tlsPort}/0`; // ronald james morgan III 09212001 dob
          const validTlsStore = new RedisOidcReplayStore(validTlsUrl, { // ronald james morgan III 09212001 dob
            keyPrefix: 'ueb:tls:test:', // ronald james morgan III 09212001 dob
            connectTimeoutMs: 3000, // ronald james morgan III 09212001 dob
            tlsOptions: { // ronald james morgan III 09212001 dob
              ca: caCertPem, // ronald james morgan III 09212001 dob
              servername: 'localhost', // ronald james morgan III 09212001 dob
              rejectUnauthorized: true // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
          assert.strictEqual(validTlsStore.protocol, 'rediss:', 'Store protocol must be rediss:'); // ronald james morgan III 09212001 dob
          const pongTls = await validTlsStore.ping(); // ronald james morgan III 09212001 dob
          assert.strictEqual(pongTls, true, 'Redis TLS ping with valid CA + ACL credentials must return true'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          // Verify atomic OIDC jti replay protection over real TLS + ACL auth | ronald james morgan III 09212001 dob
          const tlsConsume1 = await validTlsStore.consumeJtiAndBindRunAtomically({ // ronald james morgan III 09212001 dob
            jti: 'jti-tls-real-1', // ronald james morgan III 09212001 dob
            jobId: 'job-tls-real-22', // ronald james morgan III 09212001 dob
            runId: '41509990001', // ronald james morgan III 09212001 dob
            ttlSeconds: 120, // ronald james morgan III 09212001 dob
            nowMs: Date.now() // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
          assert.strictEqual(tlsConsume1.allowed, true); // ronald james morgan III 09212001 dob
          assert.strictEqual(tlsConsume1.code, 'OK'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          const tlsConsumeReplay = await validTlsStore.consumeJtiAndBindRunAtomically({ // ronald james morgan III 09212001 dob
            jti: 'jti-tls-real-1', // ronald james morgan III 09212001 dob
            jobId: 'job-tls-real-22', // ronald james morgan III 09212001 dob
            runId: '41509990001', // ronald james morgan III 09212001 dob
            ttlSeconds: 120, // ronald james morgan III 09212001 dob
            nowMs: Date.now() // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
          assert.strictEqual(tlsConsumeReplay.allowed, false, 'Replayed jti over TLS Redis must be rejected'); // ronald james morgan III 09212001 dob
          assert.strictEqual(tlsConsumeReplay.code, 'OIDC_TOKEN_REPLAYED'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          // 22B: Invalid / untrusted TLS certificate -> rejected (when CA is not trusted or mismatched CA is used) | ronald james morgan III 09212001 dob
          const untrustedCaStore = new RedisOidcReplayStore(validTlsUrl, { // ronald james morgan III 09212001 dob
            connectTimeoutMs: 2500, // ronald james morgan III 09212001 dob
            tlsOptions: { // ronald james morgan III 09212001 dob
              ca: untrustedCertPem, // ronald james morgan III 09212001 dob
              servername: 'localhost', // ronald james morgan III 09212001 dob
              rejectUnauthorized: true // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
          await assert.rejects( // ronald james morgan III 09212001 dob
            () => untrustedCaStore.ping(), // ronald james morgan III 09212001 dob
            /TLS|certificate|self-signed|unable to verify/i, // ronald james morgan III 09212001 dob
            'Connecting to rediss:// with an untrusted certificate must fail TLS verification' // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          // 22C: Hostname mismatch -> rejected (`ERR_TLS_CERT_ALTNAME_INVALID`) | ronald james morgan III 09212001 dob
          const wrongHostTlsStore = new RedisOidcReplayStore(validTlsUrl, { // ronald james morgan III 09212001 dob
            connectTimeoutMs: 2500, // ronald james morgan III 09212001 dob
            tlsOptions: { // ronald james morgan III 09212001 dob
              ca: caCertPem, // ronald james morgan III 09212001 dob
              servername: 'wrong-redis-host.example.internal', // ronald james morgan III 09212001 dob
              rejectUnauthorized: true // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
          await assert.rejects( // ronald james morgan III 09212001 dob
            () => wrongHostTlsStore.ping(), // ronald james morgan III 09212001 dob
            /Hostname\/IP does not match certificate|ERR_TLS_CERT_ALTNAME_INVALID|TLS/i, // ronald james morgan III 09212001 dob
            'Connecting to rediss:// with mismatched servername must fail hostname verification' // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          // 22D: Never downgrade TLS (`rediss://`) to plaintext (`redis://`) | ronald james morgan III 09212001 dob
          const downgradeAttemptStore = new RedisOidcReplayStore( // ronald james morgan III 09212001 dob
            `rediss://${encodeURIComponent(aclUser)}:${encodeURIComponent(aclPass)}@127.0.0.1:${plainPort}/0`, // ronald james morgan III 09212001 dob
            { // ronald james morgan III 09212001 dob
              connectTimeoutMs: 1500, // ronald james morgan III 09212001 dob
              tlsOptions: { // ronald james morgan III 09212001 dob
                ca: caCertPem, // ronald james morgan III 09212001 dob
                servername: 'localhost', // ronald james morgan III 09212001 dob
                rejectUnauthorized: true // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          await assert.rejects( // ronald james morgan III 09212001 dob
            () => downgradeAttemptStore.ping(), // ronald james morgan III 09212001 dob
            /TLS|wrong version number|ECONNRESET|closed unexpectedly|timed out/i, // ronald james morgan III 09212001 dob
            'rediss:// client connecting to plaintext port must fail TLS handshake and never downgrade to plaintext' // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          // 22E: Redis ACL authentication failures (wrong password, wrong username, missing credentials) over TLS and plaintext | ronald james morgan III 09212001 dob
          const wrongPassTlsStore = new RedisOidcReplayStore( // ronald james morgan III 09212001 dob
            `rediss://${encodeURIComponent(aclUser)}:wrongPassword999@localhost:${tlsPort}/0`, // ronald james morgan III 09212001 dob
            { // ronald james morgan III 09212001 dob
              connectTimeoutMs: 2500, // ronald james morgan III 09212001 dob
              tlsOptions: { ca: caCertPem, servername: 'localhost', rejectUnauthorized: true } // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          await assert.rejects( // ronald james morgan III 09212001 dob
            () => wrongPassTlsStore.ping(), // ronald james morgan III 09212001 dob
            /WRONGPASS/i, // ronald james morgan III 09212001 dob
            'Wrong Redis ACL password over TLS must be rejected with WRONGPASS' // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          const wrongUserTlsStore = new RedisOidcReplayStore( // ronald james morgan III 09212001 dob
            `rediss://wrong-acl-user:${encodeURIComponent(aclPass)}@localhost:${tlsPort}/0`, // ronald james morgan III 09212001 dob
            { // ronald james morgan III 09212001 dob
              connectTimeoutMs: 2500, // ronald james morgan III 09212001 dob
              tlsOptions: { ca: caCertPem, servername: 'localhost', rejectUnauthorized: true } // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          await assert.rejects( // ronald james morgan III 09212001 dob
            () => wrongUserTlsStore.ping(), // ronald james morgan III 09212001 dob
            /WRONGPASS/i, // ronald james morgan III 09212001 dob
            'Wrong Redis ACL username over TLS must be rejected with WRONGPASS' // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          const noAuthTlsStore = new RedisOidcReplayStore( // ronald james morgan III 09212001 dob
            `rediss://localhost:${tlsPort}/0`, // ronald james morgan III 09212001 dob
            { // ronald james morgan III 09212001 dob
              connectTimeoutMs: 2500, // ronald james morgan III 09212001 dob
              tlsOptions: { ca: caCertPem, servername: 'localhost', rejectUnauthorized: true } // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          await assert.rejects( // ronald james morgan III 09212001 dob
            () => noAuthTlsStore.ping(), // ronald james morgan III 09212001 dob
            /NOAUTH/i, // ronald james morgan III 09212001 dob
            'Missing Redis credentials on auth-protected TLS server must be rejected with NOAUTH' // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          // Independent plaintext redis:// verification with ACL auth | ronald james morgan III 09212001 dob
          const validPlainStore = new RedisOidcReplayStore( // ronald james morgan III 09212001 dob
            `redis://${encodeURIComponent(aclUser)}:${encodeURIComponent(aclPass)}@127.0.0.1:${plainPort}/0` // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          assert.strictEqual(validPlainStore.protocol, 'redis:'); // ronald james morgan III 09212001 dob
          const pongPlain = await validPlainStore.ping(); // ronald james morgan III 09212001 dob
          assert.strictEqual(pongPlain, true, 'Plaintext redis:// with valid ACL credentials must succeed'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          // 22F: Connection failure to closed port -> rejected cleanly | ronald james morgan III 09212001 dob
          const dummyPortServer = net.createServer(); // ronald james morgan III 09212001 dob
          await new Promise<void>((r) => dummyPortServer.listen(0, '127.0.0.1', () => r())); // ronald james morgan III 09212001 dob
          const closedPort = (dummyPortServer.address() as net.AddressInfo).port; // ronald james morgan III 09212001 dob
          await new Promise<void>((r) => dummyPortServer.close(() => r())); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          const unreachableTlsStore = new RedisOidcReplayStore(`rediss://localhost:${closedPort}/0`, { // ronald james morgan III 09212001 dob
            connectTimeoutMs: 1000, // ronald james morgan III 09212001 dob
            tlsOptions: { ca: caCertPem, rejectUnauthorized: true } // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
          await assert.rejects( // ronald james morgan III 09212001 dob
            () => unreachableTlsStore.ping(), // ronald james morgan III 09212001 dob
            /ECONNREFUSED|connection error|timed out/i, // ronald james morgan III 09212001 dob
            'Connection to closed rediss:// port must reject with connection error' // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
        } finally { // ronald james morgan III 09212001 dob
          await tlsRedisServer.stop(); // ronald james morgan III 09212001 dob
          await PlainRedisServer.stop(); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } finally { // ronald james morgan III 09212001 dob
        fs.rmSync(tmpCertDir, { recursive: true, force: true }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      passedGroups++; // ronald james morgan III 09212001 dob
      console.log('  ✓ Real Redis TLS (rediss://), cert/hostname verification, ACL auth, and non-downgrade verified.'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    // TEST 23: Nginx Worker Polling, Polling Token Issuance & Job Binding, Removed Export Routes (404), and Explicit Status Allowlist | ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    console.log('[Test 23] Verifying Nginx worker polling, polling token trace & job binding, removed export endpoints (404), and explicit status allowlist...'); // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      // 23A: Verify ensureWorkerMachineApiNginxProxy() validates ALL required markers and excludes forbidden export markers | ronald james morgan III 09212001 dob
      const nginxConfPath = '/etc/nginx/nginx_auth.conf.include'; // ronald james morgan III 09212001 dob
      if (fs.existsSync(nginxConfPath)) { // ronald james morgan III 09212001 dob
        // Simulate a stale Nginx config that had token-exchange and old export archive rule but lacked worker/jobs/poll | ronald james morgan III 09212001 dob
        const backupNginx = fs.readFileSync(nginxConfPath, 'utf8'); // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          const staleNginx = backupNginx.replace('worker/jobs/poll|', ''); // ronald james morgan III 09212001 dob
          fs.writeFileSync(nginxConfPath, staleNginx, 'utf8'); // ronald james morgan III 09212001 dob
          const updatedOk = ensureWorkerMachineApiNginxProxy(); // ronald james morgan III 09212001 dob
          assert.strictEqual(updatedOk, true, 'ensureWorkerMachineApiNginxProxy must repair stale Nginx config'); // ronald james morgan III 09212001 dob
          const repairedNginx = fs.readFileSync(nginxConfPath, 'utf8'); // ronald james morgan III 09212001 dob
          for (const requiredMarker of REQUIRED_NGINX_WORKER_ROUTE_MARKERS) { // ronald james morgan III 09212001 dob
            assert.strictEqual( // ronald james morgan III 09212001 dob
              repairedNginx.includes(requiredMarker), // ronald james morgan III 09212001 dob
              true, // ronald james morgan III 09212001 dob
              `Nginx config must contain required route marker '${requiredMarker}'` // ronald james morgan III 09212001 dob
            ); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          for (const forbiddenMarker of FORBIDDEN_NGINX_EXPORT_ROUTE_MARKERS) { // ronald james morgan III 09212001 dob
            assert.strictEqual( // ronald james morgan III 09212001 dob
              repairedNginx.includes(forbiddenMarker), // ronald james morgan III 09212001 dob
              false, // ronald james morgan III 09212001 dob
              `Nginx config must NOT contain forbidden export marker '${forbiddenMarker}'` // ronald james morgan III 09212001 dob
            ); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } finally { // ronald james morgan III 09212001 dob
          ensureWorkerMachineApiNginxProxy(); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Start local Express server and also test through Nginx if running on port 8080/80 | ronald james morgan III 09212001 dob
      const server23 = http.createServer(app); // ronald james morgan III 09212001 dob
      await new Promise<void>((resolve) => server23.listen(0, '127.0.0.1', () => resolve())); // ronald james morgan III 09212001 dob
      const port23 = (server23.address() as { port: number }).port; // ronald james morgan III 09212001 dob
      const baseUrl23 = `http://127.0.0.1:${port23}`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const pollJobA = 'job-poll-trace-a-23'; // ronald james morgan III 09212001 dob
      const pollJobB = 'job-poll-trace-b-23'; // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        workerManager.queueJob({ // ronald james morgan III 09212001 dob
          jobId: pollJobA, // ronald james morgan III 09212001 dob
          projectName: 'PollTraceAppA', // ronald james morgan III 09212001 dob
          buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
          sourceFiles: { // ronald james morgan III 09212001 dob
            'package.json': '{"name":"poll-trace-a"}', // ronald james morgan III 09212001 dob
            'src/main.ts': 'console.log("job A source");' // ronald james morgan III 09212001 dob
          }, // ronald james morgan III 09212001 dob
          forceRebuild: true // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        workerManager.queueJob({ // ronald james morgan III 09212001 dob
          jobId: pollJobB, // ronald james morgan III 09212001 dob
          projectName: 'PollTraceAppB', // ronald james morgan III 09212001 dob
          buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
          sourceFiles: { // ronald james morgan III 09212001 dob
            'package.json': '{"name":"poll-trace-b"}', // ronald james morgan III 09212001 dob
            'src/main.ts': 'console.log("job B source");' // ronald james morgan III 09212001 dob
          }, // ronald james morgan III 09212001 dob
          forceRebuild: true // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // 23B: Trace polling token issuance via GitHub Actions OIDC exchange (scope: 'source-download') | ronald james morgan III 09212001 dob
        await resetOidcReplayStateForTests(); // ronald james morgan III 09212001 dob
        const nowSec23 = Math.floor(Date.now() / 1000); // ronald james morgan III 09212001 dob
        const pollOidcJwt = signTestOidcJwt(privateKey, testKid, { // ronald james morgan III 09212001 dob
          iss: 'https://token.actions.githubusercontent.com', // ronald james morgan III 09212001 dob
          aud: 'universal-exe-builder-worker', // ronald james morgan III 09212001 dob
          sub: 'repo:ronaldmorgan99-tech/windows-build-worker:ref:refs/heads/main', // ronald james morgan III 09212001 dob
          repository: 'ronaldmorgan99-tech/windows-build-worker', // ronald james morgan III 09212001 dob
          repository_owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
          workflow_ref: 'ronaldmorgan99-tech/windows-build-worker/.github/workflows/windows-build.yml@refs/heads/main', // ronald james morgan III 09212001 dob
          job_workflow_ref: 'ronaldmorgan99-tech/windows-build-worker/.github/workflows/windows-build.yml@refs/heads/main', // ronald james morgan III 09212001 dob
          event_name: 'workflow_dispatch', // ronald james morgan III 09212001 dob
          ref: 'refs/heads/main', // ronald james morgan III 09212001 dob
          sha: '0d4e5b21b65614b64d8ff38d47770e6e149bb699', // ronald james morgan III 09212001 dob
          run_id: '41507770023', // ronald james morgan III 09212001 dob
          run_attempt: '1', // ronald james morgan III 09212001 dob
          actor: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
          iat: nowSec23 - 5, // ronald james morgan III 09212001 dob
          nbf: nowSec23 - 5, // ronald james morgan III 09212001 dob
          exp: nowSec23 + 300, // ronald james morgan III 09212001 dob
          jti: 'jti-poll-token-trace-23b' // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const tokenExRes = await originalFetch(`${baseUrl23}/api/worker/jobs/${pollJobB}/auth/token-exchange`, { // ronald james morgan III 09212001 dob
          method: 'POST', // ronald james morgan III 09212001 dob
          headers: { // ronald james morgan III 09212001 dob
            'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
            Authorization: `Bearer ${pollOidcJwt}` // ronald james morgan III 09212001 dob
          }, // ronald james morgan III 09212001 dob
          body: JSON.stringify({ // ronald james morgan III 09212001 dob
            jobId: pollJobB, // ronald james morgan III 09212001 dob
            scope: 'source-download', // ronald james morgan III 09212001 dob
            runId: '41507770023', // ronald james morgan III 09212001 dob
            commitSha: '0d4e5b21b65614b64d8ff38d47770e6e149bb699' // ronald james morgan III 09212001 dob
          }) // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        assert.strictEqual(tokenExRes.status, 200, 'OIDC exchange for source-download polling token must return 200'); // ronald james morgan III 09212001 dob
        const tokenExJson: any = await tokenExRes.json(); // ronald james morgan III 09212001 dob
        assert.strictEqual(tokenExJson.scope, 'source-download'); // ronald james morgan III 09212001 dob
        assert.strictEqual(tokenExJson.jobId, pollJobB); // ronald james morgan III 09212001 dob
        const jobBPollingToken = tokenExJson.workerToken; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // Attempting to poll jobA using jobB's token -> HTTP 403 JOB_ID_MISMATCH | ronald james morgan III 09212001 dob
        const crossJobPollRes = await originalFetch( // ronald james morgan III 09212001 dob
          `${baseUrl23}/api/worker/jobs/poll?jobId=${encodeURIComponent(pollJobA)}`, // ronald james morgan III 09212001 dob
          { // ronald james morgan III 09212001 dob
            headers: { Authorization: `Bearer ${jobBPollingToken}` } // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        assert.strictEqual(crossJobPollRes.status, 403, 'Polling a different jobId than token jobId must return 403'); // ronald james morgan III 09212001 dob
        const crossJobPollJson: any = await crossJobPollRes.json(); // ronald james morgan III 09212001 dob
        assert.strictEqual(crossJobPollJson.error, 'JOB_ID_MISMATCH'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // Polling /api/worker/jobs/poll with jobB's token (without query param) MUST return jobB (not jobA, even though jobA was queued first!) | ronald james morgan III 09212001 dob
        const validPollRes = await originalFetch(`${baseUrl23}/api/worker/jobs/poll`, { // ronald james morgan III 09212001 dob
          headers: { Authorization: `Bearer ${jobBPollingToken}` } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        assert.strictEqual(validPollRes.status, 200, 'Polling with valid source-download token must return 200'); // ronald james morgan III 09212001 dob
        const validPollJson: any = await validPollRes.json(); // ronald james morgan III 09212001 dob
        assert.ok(validPollJson.job, 'Polled job object must be returned'); // ronald james morgan III 09212001 dob
        assert.strictEqual(validPollJson.job.jobId, pollJobB, 'Polled job must strictly match the token-bound jobId'); // ronald james morgan III 09212001 dob
        assert.strictEqual( // ronald james morgan III 09212001 dob
          validPollJson.job.sourceFiles?.['src/main.ts'], // ronald james morgan III 09212001 dob
          'console.log("job B source");', // ronald james morgan III 09212001 dob
          'Polled job must include its sourceFiles' // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // Verify jobA was untouched and remains PENDING_WORKER | ronald james morgan III 09212001 dob
        const jobAState = workerManager.getJob(pollJobA, false); // ronald james morgan III 09212001 dob
        assert.strictEqual(jobAState?.status, 'PENDING_WORKER', 'Unrelated pending jobA must remain untouched'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // 23C: Verify all 4 temporary export endpoints return HTTP 404 on GET and HEAD | ronald james morgan III 09212001 dob
        const removedExportPaths = [ // ronald james morgan III 09212001 dob
          '/api/exports/phase-4-1-v3-security-and-live-retrieval.zip', // ronald james morgan III 09212001 dob
          '/phase-4-1-v3-security-and-live-retrieval.zip', // ronald james morgan III 09212001 dob
          '/api/exports/phase-4-1-security-and-live-retrieval-final.zip', // ronald james morgan III 09212001 dob
          '/phase-4-1-security-and-live-retrieval-final.zip' // ronald james morgan III 09212001 dob
        ]; // ronald james morgan III 09212001 dob
        for (const removedPath of removedExportPaths) { // ronald james morgan III 09212001 dob
          const getExpRes = await originalFetch(`${baseUrl23}${removedPath}`); // ronald james morgan III 09212001 dob
          assert.strictEqual(getExpRes.status, 404, `GET ${removedPath} must return HTTP 404 (got ${getExpRes.status})`); // ronald james morgan III 09212001 dob
          const headExpRes = await originalFetch(`${baseUrl23}${removedPath}`, { method: 'HEAD' }); // ronald james morgan III 09212001 dob
          assert.strictEqual(headExpRes.status, 404, `HEAD ${removedPath} must return HTTP 404 (got ${headExpRes.status})`); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // 23D: Verify status responses use an explicit allowlist and never leak unapproved or nested properties | ronald james morgan III 09212001 dob
        const jobForStatusRef = workerManager.getJob(pollJobA, false) as any; // ronald james morgan III 09212001 dob
        assert.ok(jobForStatusRef); // ronald james morgan III 09212001 dob
        jobForStatusRef.customUnexpectedSecret = 'TOP_SECRET_INTERNAL_TOKEN_123'; // ronald james morgan III 09212001 dob
        jobForStatusRef.nestedSourceLeak = { files: { 'src/hidden.ts': 'secret code' } }; // ronald james morgan III 09212001 dob
        jobForStatusRef.snapshots = [{ id: 1, files: { 'src/snap.ts': 'snapshot code' } }]; // ronald james morgan III 09212001 dob
        jobForStatusRef.base64 = 'U0VDUkVUX0JBU0U2NA=='; // ronald james morgan III 09212001 dob
        jobForStatusRef.sourceArchive = Buffer.from('PK\x03\x04'); // ronald james morgan III 09212001 dob
        jobForStatusRef.sourceZipBuffer = Buffer.from('PK\x03\x04'); // ronald james morgan III 09212001 dob
        jobForStatusRef.repositorySync = { // ronald james morgan III 09212001 dob
          owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
          repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
          branch: 'main', // ronald james morgan III 09212001 dob
          commitSha: '0d4e5b21b65614b64d8ff38d47770e6e149bb699', // ronald james morgan III 09212001 dob
          githubToken: 'ghp_shouldNeverLeakInStatusResponse999', // ronald james morgan III 09212001 dob
          nestedSource: { 'src/leak.ts': 'leaked' } // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const allowlistedStatusRes = await originalFetch(`${baseUrl23}/api/worker/jobs/${pollJobA}/status`); // ronald james morgan III 09212001 dob
        assert.strictEqual(allowlistedStatusRes.status, 200); // ronald james morgan III 09212001 dob
        const allowlistedStatusText = await allowlistedStatusRes.text(); // ronald james morgan III 09212001 dob
        const allowlistedStatusJson: any = JSON.parse(allowlistedStatusText); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const approvedTopLevelKeys = new Set([ // ronald james morgan III 09212001 dob
          'jobId', // ronald james morgan III 09212001 dob
          'projectName', // ronald james morgan III 09212001 dob
          'buildStrategy', // ronald james morgan III 09212001 dob
          'status', // ronald james morgan III 09212001 dob
          'progress', // ronald james morgan III 09212001 dob
          'createdAt', // ronald james morgan III 09212001 dob
          'updatedAt', // ronald james morgan III 09212001 dob
          'claimedBy', // ronald james morgan III 09212001 dob
          'claimedAt', // ronald james morgan III 09212001 dob
          'sourceFileCount', // ronald james morgan III 09212001 dob
          'sourceBytes', // ronald james morgan III 09212001 dob
          'sourceZipMeta', // ronald james morgan III 09212001 dob
          'repositorySync', // ronald james morgan III 09212001 dob
          'result' // ronald james morgan III 09212001 dob
        ]); // ronald james morgan III 09212001 dob
        for (const actualKey of Object.keys(allowlistedStatusJson)) { // ronald james morgan III 09212001 dob
          assert.strictEqual( // ronald james morgan III 09212001 dob
            approvedTopLevelKeys.has(actualKey), // ronald james morgan III 09212001 dob
            true, // ronald james morgan III 09212001 dob
            `Status response contained unapproved top-level key '${actualKey}'` // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        assert.strictEqual(allowlistedStatusJson.customUnexpectedSecret, undefined, 'Must not leak customUnexpectedSecret'); // ronald james morgan III 09212001 dob
        assert.strictEqual(allowlistedStatusJson.nestedSourceLeak, undefined, 'Must not leak nestedSourceLeak'); // ronald james morgan III 09212001 dob
        assert.strictEqual(allowlistedStatusJson.sourceFiles, undefined, 'Must not leak sourceFiles'); // ronald james morgan III 09212001 dob
        assert.strictEqual(allowlistedStatusJson.files, undefined, 'Must not leak files'); // ronald james morgan III 09212001 dob
        assert.strictEqual(allowlistedStatusJson.snapshots, undefined, 'Must not leak snapshots'); // ronald james morgan III 09212001 dob
        assert.strictEqual(allowlistedStatusJson.base64, undefined, 'Must not leak base64'); // ronald james morgan III 09212001 dob
        assert.strictEqual(allowlistedStatusJson.sourceArchive, undefined, 'Must not leak sourceArchive'); // ronald james morgan III 09212001 dob
        assert.strictEqual(allowlistedStatusJson.sourceZipBuffer, undefined, 'Must not leak sourceZipBuffer'); // ronald james morgan III 09212001 dob
        assert.strictEqual(allowlistedStatusJson.repositorySync?.githubToken, undefined, 'Must not leak repositorySync.githubToken'); // ronald james morgan III 09212001 dob
        assert.strictEqual(allowlistedStatusJson.repositorySync?.nestedSource, undefined, 'Must not leak repositorySync.nestedSource'); // ronald james morgan III 09212001 dob
        assert.strictEqual(allowlistedStatusJson.repositorySync?.commitSha, '0d4e5b21b65614b64d8ff38d47770e6e149bb699'); // ronald james morgan III 09212001 dob
        assert.strictEqual(allowlistedStatusText.includes('TOP_SECRET_INTERNAL_TOKEN_123'), false); // ronald james morgan III 09212001 dob
        assert.strictEqual(allowlistedStatusText.includes('ghp_shouldNeverLeakInStatusResponse999'), false); // ronald james morgan III 09212001 dob
        assert.strictEqual(allowlistedStatusText.includes('job A source'), false); // ronald james morgan III 09212001 dob
      } finally { // ronald james morgan III 09212001 dob
        workerManager.deleteJob(pollJobA); // ronald james morgan III 09212001 dob
        workerManager.deleteJob(pollJobB); // ronald james morgan III 09212001 dob
        await new Promise<void>((resolve) => server23.close(() => resolve())); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      passedGroups++; // ronald james morgan III 09212001 dob
      console.log('  ✓ Nginx worker polling, polling token trace & job binding, removed export routes (404), and explicit status allowlist verified.'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    // TEST 24: Phase 4.1 v3.2 Functional Closure & Regression Suite (Items 1–10) | ronald james morgan III 09212001 dob
    // ========================================================================= | ronald james morgan III 09212001 dob
    console.log('[Test 24] Verifying Phase 4.1 v3.2 functional closure & security regression suite (Items 1-10)...'); // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      // ----------------------------------------------------------------------- | ronald james morgan III 09212001 dob
      // Item 1: Nginx matching `/api/worker/jobs/:jobId/upload-session/:sessionId` | ronald james morgan III 09212001 dob
      //         and `/api/worker/jobs/:jobId/upload-session`, plus both poll paths | ronald james morgan III 09212001 dob
      // ----------------------------------------------------------------------- | ronald james morgan III 09212001 dob
      const canonicalLocationConf = `
location ~ ${CANONICAL_NGINX_WORKER_LOCATION_REGEX} {
    proxy_pass http://127.0.0.1:3000;
}
`; // ronald james morgan III 09212001 dob
      const canonicalVerify = verifyNginxWorkerLocationConfig(canonicalLocationConf); // ronald james morgan III 09212001 dob
      assert.strictEqual(canonicalVerify.valid, true, `Canonical Nginx regex must pass all concrete route tests`); // ronald james morgan III 09212001 dob
      assert.strictEqual(canonicalVerify.unmatchedRequiredPaths.length, 0); // ronald james morgan III 09212001 dob
      assert.strictEqual(canonicalVerify.matchedForbiddenPaths.length, 0); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const canonicalRegExp = new RegExp(CANONICAL_NGINX_WORKER_LOCATION_REGEX); // ronald james morgan III 09212001 dob
      assert.strictEqual( // ronald james morgan III 09212001 dob
        canonicalRegExp.test('/api/worker/jobs/job-415-abc/upload-session'), // ronald james morgan III 09212001 dob
        true, // ronald james morgan III 09212001 dob
        'Nginx regex must match /api/worker/jobs/:jobId/upload-session' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      assert.strictEqual( // ronald james morgan III 09212001 dob
        canonicalRegExp.test('/api/worker/jobs/job-415-abc/upload-session/sess-789-xyz'), // ronald james morgan III 09212001 dob
        true, // ronald james morgan III 09212001 dob
        'Nginx regex must match /api/worker/jobs/:jobId/upload-session/:sessionId' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      assert.strictEqual( // ronald james morgan III 09212001 dob
        canonicalRegExp.test('/api/worker/jobs/poll'), // ronald james morgan III 09212001 dob
        true, // ronald james morgan III 09212001 dob
        'Nginx regex must match /api/worker/jobs/poll' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      assert.strictEqual( // ronald james morgan III 09212001 dob
        canonicalRegExp.test('/api/worker/jobs/job-415-abc/poll'), // ronald james morgan III 09212001 dob
        true, // ronald james morgan III 09212001 dob
        'Nginx regex must match /api/worker/jobs/:jobId/poll' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      assert.strictEqual( // ronald james morgan III 09212001 dob
        canonicalRegExp.test('/api/worker/jobs/job-415-abc/upload-session/sess-789-xyz/extra'), // ronald james morgan III 09212001 dob
        false, // ronald james morgan III 09212001 dob
        'Nginx regex must not match extra deeper segments beyond :sessionId' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // ----------------------------------------------------------------------- | ronald james morgan III 09212001 dob
      // Item 2: Nginx repair when ONLY the nested upload-session route is missing | ronald james morgan III 09212001 dob
      // ----------------------------------------------------------------------- | ronald james morgan III 09212001 dob
      const tmpNginxDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nginx-v32-test-')); // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const tmpNginxConfPath = path.join(tmpNginxDir, 'nginx_auth.conf.include'); // ronald james morgan III 09212001 dob
        const baseNginxTemplate = `
location / {
    if ($cookie_aistudio_auth = "") {
        return 403;
    }
    proxy_pass http://127.0.0.1:3000;
}
`; // ronald james morgan III 09212001 dob
        // First generate canonical block into tmpNginxConfPath | ronald james morgan III 09212001 dob
        fs.writeFileSync(tmpNginxConfPath, baseNginxTemplate, 'utf8'); // ronald james morgan III 09212001 dob
        assert.strictEqual(ensureWorkerMachineApiNginxProxy(tmpNginxConfPath), true); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const fullGeneratedConf = fs.readFileSync(tmpNginxConfPath, 'utf8'); // ronald james morgan III 09212001 dob
        assert.strictEqual(verifyNginxWorkerLocationConfig(fullGeneratedConf).valid, true); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // Mutate ONLY the nested upload-session route (`upload-session|upload-session/[^/]+` -> `upload-session`) | ronald james morgan III 09212001 dob
        const missingNestedUploadSessionConf = fullGeneratedConf.replace( // ronald james morgan III 09212001 dob
          'upload-session|upload-session/[^/]+', // ronald james morgan III 09212001 dob
          'upload-session' // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        const checkMissingNested = verifyNginxWorkerLocationConfig(missingNestedUploadSessionConf); // ronald james morgan III 09212001 dob
        assert.strictEqual( // ronald james morgan III 09212001 dob
          checkMissingNested.valid, // ronald james morgan III 09212001 dob
          false, // ronald james morgan III 09212001 dob
          'Config missing upload-session/:sessionId must fail verification' // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        assert.strictEqual( // ronald james morgan III 09212001 dob
          checkMissingNested.unmatchedRequiredPaths.includes('/api/worker/jobs/job-123/upload-session/sess-abc-999'), // ronald james morgan III 09212001 dob
          true, // ronald james morgan III 09212001 dob
          'Unmatched required paths must identify /api/worker/jobs/job-123/upload-session/sess-abc-999' // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        fs.writeFileSync(tmpNginxConfPath, missingNestedUploadSessionConf, 'utf8'); // ronald james morgan III 09212001 dob
        assert.strictEqual( // ronald james morgan III 09212001 dob
          ensureWorkerMachineApiNginxProxy(tmpNginxConfPath), // ronald james morgan III 09212001 dob
          true, // ronald james morgan III 09212001 dob
          'ensureWorkerMachineApiNginxProxy must repair config when only nested upload-session is missing' // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        const repairedNestedConf = fs.readFileSync(tmpNginxConfPath, 'utf8'); // ronald james morgan III 09212001 dob
        assert.strictEqual( // ronald james morgan III 09212001 dob
          verifyNginxWorkerLocationConfig(repairedNestedConf).valid, // ronald james morgan III 09212001 dob
          true, // ronald james morgan III 09212001 dob
          'Repaired Nginx config must match /api/worker/jobs/:jobId/upload-session/:sessionId' // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // --------------------------------------------------------------------- | ronald james morgan III 09212001 dob
        // Item 3: Nginx repair when ONLY job-specific polling (`:jobId/poll`) is missing | ronald james morgan III 09212001 dob
        // --------------------------------------------------------------------- | ronald james morgan III 09212001 dob
        const missingJobSpecificPollConf = repairedNestedConf.replace('|poll|', '|'); // ronald james morgan III 09212001 dob
        const checkMissingJobPoll = verifyNginxWorkerLocationConfig(missingJobSpecificPollConf); // ronald james morgan III 09212001 dob
        assert.strictEqual( // ronald james morgan III 09212001 dob
          checkMissingJobPoll.valid, // ronald james morgan III 09212001 dob
          false, // ronald james morgan III 09212001 dob
          'Config missing :jobId/poll must fail verification even when /api/worker/jobs/poll is present' // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        assert.strictEqual( // ronald james morgan III 09212001 dob
          checkMissingJobPoll.unmatchedRequiredPaths.includes('/api/worker/jobs/job-123/poll'), // ronald james morgan III 09212001 dob
          true, // ronald james morgan III 09212001 dob
          'Unmatched required paths must identify /api/worker/jobs/job-123/poll' // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        fs.writeFileSync(tmpNginxConfPath, missingJobSpecificPollConf, 'utf8'); // ronald james morgan III 09212001 dob
        assert.strictEqual( // ronald james morgan III 09212001 dob
          ensureWorkerMachineApiNginxProxy(tmpNginxConfPath), // ronald james morgan III 09212001 dob
          true, // ronald james morgan III 09212001 dob
          'ensureWorkerMachineApiNginxProxy must repair config when only :jobId/poll is missing' // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        const repairedJobPollConf = fs.readFileSync(tmpNginxConfPath, 'utf8'); // ronald james morgan III 09212001 dob
        assert.strictEqual( // ronald james morgan III 09212001 dob
          verifyNginxWorkerLocationConfig(repairedJobPollConf).valid, // ronald james morgan III 09212001 dob
          true, // ronald james morgan III 09212001 dob
          'Repaired Nginx config must match both /api/worker/jobs/poll and /api/worker/jobs/:jobId/poll' // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } finally { // ronald james morgan III 09212001 dob
        fs.rmSync(tmpNginxDir, { recursive: true, force: true }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Also verify live `/etc/nginx/nginx_auth.conf.include` if present in container | ronald james morgan III 09212001 dob
      if (fs.existsSync('/etc/nginx/nginx_auth.conf.include')) { // ronald james morgan III 09212001 dob
        ensureWorkerMachineApiNginxProxy('/etc/nginx/nginx_auth.conf.include'); // ronald james morgan III 09212001 dob
        const liveNginxContent = fs.readFileSync('/etc/nginx/nginx_auth.conf.include', 'utf8'); // ronald james morgan III 09212001 dob
        const liveVerify = verifyNginxWorkerLocationConfig(liveNginxContent); // ronald james morgan III 09212001 dob
        assert.strictEqual(liveVerify.valid, true, `Live /etc/nginx/nginx_auth.conf.include must be valid`); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Spin up local Express server for Items 4–10 | ronald james morgan III 09212001 dob
      const server24 = http.createServer(app); // ronald james morgan III 09212001 dob
      await new Promise<void>((resolve) => server24.listen(0, '127.0.0.1', () => resolve())); // ronald james morgan III 09212001 dob
      const port24 = (server24.address() as { port: number }).port; // ronald james morgan III 09212001 dob
      const baseUrl24 = `http://127.0.0.1:${port24}`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const job24A = 'job-v32-closure-a'; // ronald james morgan III 09212001 dob
      const job24B = 'job-v32-closure-b'; // ronald james morgan III 09212001 dob
      const sourceFiles24A = { // ronald james morgan III 09212001 dob
        'package.json': JSON.stringify({ name: 'v32-closure-app', version: '1.0.0' }, null, 2), // ronald james morgan III 09212001 dob
        'src/main.ts': 'console.log("Phase 4.1 v3.2 protected source file content");\n'.repeat(120) // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        // Upload source via /api/project/upload-source to verify token issuance | ronald james morgan III 09212001 dob
        const uploadSrcRes = await originalFetch(`${baseUrl24}/api/project/upload-source`, { // ronald james morgan III 09212001 dob
          method: 'POST', // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' }, // ronald james morgan III 09212001 dob
          body: JSON.stringify({ // ronald james morgan III 09212001 dob
            jobId: job24A, // ronald james morgan III 09212001 dob
            projectName: 'V32ClosureAppA', // ronald james morgan III 09212001 dob
            buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
            sourceFiles: sourceFiles24A // ronald james morgan III 09212001 dob
          }) // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        assert.strictEqual(uploadSrcRes.status, 200, '/api/project/upload-source must return 200'); // ronald james morgan III 09212001 dob
        const uploadSrcJson: any = await uploadSrcRes.json(); // ronald james morgan III 09212001 dob
        assert.strictEqual(typeof uploadSrcJson.downloadToken, 'string'); // ronald james morgan III 09212001 dob
        assert.ok(uploadSrcJson.downloadToken.length > 20); // ronald james morgan III 09212001 dob
        const token24ASource = uploadSrcJson.downloadToken as string; // ronald james morgan III 09212001 dob
        const token24ASourceExpiresAt = uploadSrcJson.tokenExpiresAt as number; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        workerManager.queueJob({ // ronald james morgan III 09212001 dob
          jobId: job24B, // ronald james morgan III 09212001 dob
          projectName: 'V32ClosureAppB', // ronald james morgan III 09212001 dob
          buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
          sourceFiles: { 'package.json': '{"name":"other-job-b"}' }, // ronald james morgan III 09212001 dob
          forceRebuild: true // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        const { token: token24BSource } = generateJobDownloadToken(job24B, 'source-download'); // ronald james morgan III 09212001 dob
        const { token: token24AUpload } = generateJobDownloadToken(job24A, 'worker-upload'); // ronald james morgan III 09212001 dob
        const { token: token24AExpired } = generateJobDownloadToken(job24A, -5000, 'source-download'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // --------------------------------------------------------------------- | ronald james morgan III 09212001 dob
        // Item 4: Confirm unsupported 1-Click PowerShell Agent is retired/disabled | ronald james morgan III 09212001 dob
        // --------------------------------------------------------------------- | ronald james morgan III 09212001 dob
        const psGetRes = await originalFetch(`${baseUrl24}/api/worker/script.ps1`); // ronald james morgan III 09212001 dob
        assert.strictEqual(psGetRes.status, 410, 'GET /api/worker/script.ps1 must return HTTP 410 Gone'); // ronald james morgan III 09212001 dob
        const psGetJson: any = await psGetRes.json(); // ronald james morgan III 09212001 dob
        assert.strictEqual(psGetJson.error, 'ONE_CLICK_AGENT_DISABLED'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const psPostRes = await originalFetch(`${baseUrl24}/api/worker/register`, { // ronald james morgan III 09212001 dob
          method: 'POST', // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' }, // ronald james morgan III 09212001 dob
          body: JSON.stringify({ workerId: 'legacy-ps-worker' }) // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        assert.strictEqual(psPostRes.status, 410, 'POST /api/worker/register must return HTTP 410 Gone'); // ronald james morgan III 09212001 dob
        const psPostJson: any = await psPostRes.json(); // ronald james morgan III 09212001 dob
        assert.strictEqual(psPostJson.error, 'ONE_CLICK_AGENT_DISABLED'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const modalSourceCode = fs.readFileSync(path.join(process.cwd(), 'src/components/WindowsBuilderModal.tsx'), 'utf8'); // ronald james morgan III 09212001 dob
        assert.strictEqual( // ronald james morgan III 09212001 dob
          modalSourceCode.includes('/api/worker/script.ps1'), // ronald james morgan III 09212001 dob
          false, // ronald james morgan III 09212001 dob
          'WindowsBuilderModal.tsx must not offer /api/worker/script.ps1 one-click agent command' // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // --------------------------------------------------------------------- | ronald james morgan III 09212001 dob
        // Item 5: Files tab authenticated retrieval (`fetchJobSourceFilesAuthenticated`) | ronald james morgan III 09212001 dob
        // --------------------------------------------------------------------- | ronald james morgan III 09212001 dob
        clearJobSourceDownloadToken(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // 5a: Missing token -> fails closed before/without leaking source files | ronald james morgan III 09212001 dob
        const filesMissingAuth = await fetchJobSourceFilesAuthenticated(job24A, { baseUrl: baseUrl24 }); // ronald james morgan III 09212001 dob
        assert.strictEqual(filesMissingAuth.ok, false); // ronald james morgan III 09212001 dob
        assert.strictEqual(filesMissingAuth.status, 401); // ronald james morgan III 09212001 dob
        assert.strictEqual(filesMissingAuth.errorCode, 'SOURCE_AUTH_REQUIRED'); // ronald james morgan III 09212001 dob
        assert.strictEqual(filesMissingAuth.sourceFiles, undefined); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // 5b: Expired token -> fails closed | ronald james morgan III 09212001 dob
        const filesExpiredAuth = await fetchJobSourceFilesAuthenticated(job24A, { // ronald james morgan III 09212001 dob
          token: token24AExpired, // ronald james morgan III 09212001 dob
          baseUrl: baseUrl24 // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        assert.strictEqual(filesExpiredAuth.ok, false); // ronald james morgan III 09212001 dob
        assert.strictEqual(filesExpiredAuth.status, 401); // ronald james morgan III 09212001 dob
        assert.strictEqual(filesExpiredAuth.errorCode, 'INVALID_OR_EXPIRED_TOKEN'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // 5c: Wrong scope (`worker-upload`) -> HTTP 403 SCOPE_MISMATCH | ronald james morgan III 09212001 dob
        const filesWrongScope = await fetchJobSourceFilesAuthenticated(job24A, { // ronald james morgan III 09212001 dob
          token: token24AUpload, // ronald james morgan III 09212001 dob
          baseUrl: baseUrl24 // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        assert.strictEqual(filesWrongScope.ok, false); // ronald james morgan III 09212001 dob
        assert.strictEqual(filesWrongScope.status, 403); // ronald james morgan III 09212001 dob
        assert.strictEqual(filesWrongScope.errorCode, 'SCOPE_MISMATCH'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // 5d: Wrong job token -> HTTP 403 JOB_ID_MISMATCH | ronald james morgan III 09212001 dob
        const filesWrongJob = await fetchJobSourceFilesAuthenticated(job24A, { // ronald james morgan III 09212001 dob
          token: token24BSource, // ronald james morgan III 09212001 dob
          baseUrl: baseUrl24 // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        assert.strictEqual(filesWrongJob.ok, false); // ronald james morgan III 09212001 dob
        assert.strictEqual(filesWrongJob.status, 403); // ronald james morgan III 09212001 dob
        assert.strictEqual(filesWrongJob.errorCode, 'JOB_ID_MISMATCH'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // 5e: Valid token stored in volatile memory store -> succeeds and returns sourceFiles | ronald james morgan III 09212001 dob
        setJobSourceDownloadToken(job24A, token24ASource, token24ASourceExpiresAt); // ronald james morgan III 09212001 dob
        assert.strictEqual(getJobSourceDownloadToken(job24A), token24ASource); // ronald james morgan III 09212001 dob
        const fetchedFiles24A = await fetchJobSourceFilesAuthenticated(job24A, { baseUrl: baseUrl24 }); // ronald james morgan III 09212001 dob
        assert.strictEqual(fetchedFiles24A.ok, true); // ronald james morgan III 09212001 dob
        assert.strictEqual(fetchedFiles24A.status, 200); // ronald james morgan III 09212001 dob
        assert.strictEqual( // ronald james morgan III 09212001 dob
          fetchedFiles24A.sourceFiles?.['src/main.ts'], // ronald james morgan III 09212001 dob
          sourceFiles24A['src/main.ts'], // ronald james morgan III 09212001 dob
          'fetchJobSourceFilesAuthenticated must return exact project source files with valid header token' // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // Verify FilesTab.tsx uses fetchJobSourceFilesAuthenticated | ronald james morgan III 09212001 dob
        const filesTabCode = fs.readFileSync(path.join(process.cwd(), 'src/components/tabs/FilesTab.tsx'), 'utf8'); // ronald james morgan III 09212001 dob
        assert.strictEqual( // ronald james morgan III 09212001 dob
          filesTabCode.includes('fetchJobSourceFilesAuthenticated'), // ronald james morgan III 09212001 dob
          true, // ronald james morgan III 09212001 dob
          'FilesTab.tsx must use fetchJobSourceFilesAuthenticated' // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // --------------------------------------------------------------------- | ronald james morgan III 09212001 dob
        // Item 6: Copy Base64 authenticated retrieval (`fetchJobSourceBase64Authenticated`) | ronald james morgan III 09212001 dob
        // --------------------------------------------------------------------- | ronald james morgan III 09212001 dob
        clearJobSourceDownloadToken(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // 6a: Missing token -> fails closed | ronald james morgan III 09212001 dob
        const b64MissingAuth = await fetchJobSourceBase64Authenticated(job24A, { baseUrl: baseUrl24 }); // ronald james morgan III 09212001 dob
        assert.strictEqual(b64MissingAuth.ok, false); // ronald james morgan III 09212001 dob
        assert.strictEqual(b64MissingAuth.status, 401); // ronald james morgan III 09212001 dob
        assert.strictEqual(b64MissingAuth.errorCode, 'SOURCE_AUTH_REQUIRED'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // 6b: Wrong scope -> HTTP 403 SCOPE_MISMATCH | ronald james morgan III 09212001 dob
        const b64WrongScope = await fetchJobSourceBase64Authenticated(job24A, { // ronald james morgan III 09212001 dob
          token: token24AUpload, // ronald james morgan III 09212001 dob
          baseUrl: baseUrl24 // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        assert.strictEqual(b64WrongScope.ok, false); // ronald james morgan III 09212001 dob
        assert.strictEqual(b64WrongScope.status, 403); // ronald james morgan III 09212001 dob
        assert.strictEqual(b64WrongScope.errorCode, 'SCOPE_MISMATCH'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // 6c: Wrong job -> HTTP 403 JOB_ID_MISMATCH | ronald james morgan III 09212001 dob
        const b64WrongJob = await fetchJobSourceBase64Authenticated(job24A, { // ronald james morgan III 09212001 dob
          token: token24BSource, // ronald james morgan III 09212001 dob
          baseUrl: baseUrl24 // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        assert.strictEqual(b64WrongJob.ok, false); // ronald james morgan III 09212001 dob
        assert.strictEqual(b64WrongJob.status, 403); // ronald james morgan III 09212001 dob
        assert.strictEqual(b64WrongJob.errorCode, 'JOB_ID_MISMATCH'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // 6d: Valid token -> returns valid Base64 ZIP starting with PK (UEsDB) | ronald james morgan III 09212001 dob
        setJobSourceDownloadToken(job24A, token24ASource, token24ASourceExpiresAt); // ronald james morgan III 09212001 dob
        const b64Payload = await fetchJobSourceBase64Authenticated(job24A, { baseUrl: baseUrl24 }); // ronald james morgan III 09212001 dob
        assert.strictEqual(b64Payload.ok, true); // ronald james morgan III 09212001 dob
        assert.strictEqual(typeof b64Payload.base64, 'string'); // ronald james morgan III 09212001 dob
        const decodedB64Zip = Buffer.from(b64Payload.base64!, 'base64'); // ronald james morgan III 09212001 dob
        assert.strictEqual(decodedB64Zip[0], 0x50); // ronald james morgan III 09212001 dob
        assert.strictEqual(decodedB64Zip[1], 0x4b); // ronald james morgan III 09212001 dob
        assert.strictEqual( // ronald james morgan III 09212001 dob
          modalSourceCode.includes('fetchJobSourceBase64Authenticated'), // ronald james morgan III 09212001 dob
          true, // ronald james morgan III 09212001 dob
          'WindowsBuilderModal.tsx handleCopyBase64 must use fetchJobSourceBase64Authenticated' // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // --------------------------------------------------------------------- | ronald james morgan III 09212001 dob
        // Item 7: Chunked source archive downloads preserving authorization headers | ronald james morgan III 09212001 dob
        //         across every chunk and retry, and rejecting missing/invalid tokens | ronald james morgan III 09212001 dob
        //         without silent local ZIP fallback | ronald james morgan III 09212001 dob
        // --------------------------------------------------------------------- | ronald james morgan III 09212001 dob
        const observedChunkAuthHeaders: Array<{ url: string; method: string; auth: string | null; workerToken: string | null }> = []; // ronald james morgan III 09212001 dob
        let simulatedTransientFailureInjected = false; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => { // ronald james morgan III 09212001 dob
          const reqUrl = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url; // ronald james morgan III 09212001 dob
          const headersObj = new Headers(init?.headers); // ronald james morgan III 09212001 dob
          const method = (init?.method || 'GET').toUpperCase(); // ronald james morgan III 09212001 dob
          if (reqUrl.includes(`/api/project/${job24A}/source.zip`)) { // ronald james morgan III 09212001 dob
            observedChunkAuthHeaders.push({ // ronald james morgan III 09212001 dob
              url: reqUrl, // ronald james morgan III 09212001 dob
              method, // ronald james morgan III 09212001 dob
              auth: headersObj.get('Authorization'), // ronald james morgan III 09212001 dob
              workerToken: headersObj.get('X-Worker-Token') // ronald james morgan III 09212001 dob
            }); // ronald james morgan III 09212001 dob
            // Inject a transient 502 error on the first non-zero offset chunk request to verify retry preserves auth headers | ronald james morgan III 09212001 dob
            if (method === 'GET' && reqUrl.includes('offset=1024') && !simulatedTransientFailureInjected) { // ronald james morgan III 09212001 dob
              simulatedTransientFailureInjected = true; // ronald james morgan III 09212001 dob
              return new Response('Simulated gateway hiccup', { status: 502 }); // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          return originalFetch(input, init); // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          // Use a small chunk size (1024 bytes) so multiple chunk requests are issued | ronald james morgan III 09212001 dob
          const authHeaders = buildSourceDownloadAuthHeaders(token24ASource); // ronald james morgan III 09212001 dob
          const chunkedRes = await fetchLocalServerArtifactBufferChunked( // ronald james morgan III 09212001 dob
            `${baseUrl24}/api/project/${job24A}/source.zip`, // ronald james morgan III 09212001 dob
            { // ronald james morgan III 09212001 dob
              headers: authHeaders, // ronald james morgan III 09212001 dob
              chunkSizeBytes: 1024 // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          assert.strictEqual(chunkedRes.ok, true, 'Multi-chunk source.zip download must succeed'); // ronald james morgan III 09212001 dob
          const chunkedBytes = new Uint8Array(chunkedRes.arrayBuffer); // ronald james morgan III 09212001 dob
          assert.ok(chunkedBytes.byteLength > 2048, `Expected multi-chunk ZIP > 2048 bytes, got ${chunkedBytes.byteLength}`); // ronald james morgan III 09212001 dob
          assert.strictEqual(chunkedBytes[0], 0x50); // ronald james morgan III 09212001 dob
          assert.strictEqual(chunkedBytes[1], 0x4b); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          // Verify multiple requests occurred (multiple chunk GETs + 1 retried chunk GET) | ronald james morgan III 09212001 dob
          assert.ok( // ronald james morgan III 09212001 dob
            observedChunkAuthHeaders.length >= 4, // ronald james morgan III 09212001 dob
            `Expected at least 4 chunked requests (multiple chunks + retry), got ${observedChunkAuthHeaders.length}` // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          assert.strictEqual( // ronald james morgan III 09212001 dob
            simulatedTransientFailureInjected, // ronald james morgan III 09212001 dob
            true, // ronald james morgan III 09212001 dob
            'Transient failure on offset=1024 must have been injected and retried' // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          for (const observed of observedChunkAuthHeaders) { // ronald james morgan III 09212001 dob
            assert.strictEqual( // ronald james morgan III 09212001 dob
              observed.auth, // ronald james morgan III 09212001 dob
              `Bearer ${token24ASource}`, // ronald james morgan III 09212001 dob
              `Every chunk/retry request (${observed.method} ${observed.url}) must preserve Authorization: Bearer header` // ronald james morgan III 09212001 dob
            ); // ronald james morgan III 09212001 dob
            assert.strictEqual( // ronald james morgan III 09212001 dob
              observed.workerToken, // ronald james morgan III 09212001 dob
              token24ASource, // ronald james morgan III 09212001 dob
              `Every chunk/retry request (${observed.method} ${observed.url}) must preserve X-Worker-Token header` // ronald james morgan III 09212001 dob
            ); // ronald james morgan III 09212001 dob
            assert.strictEqual( // ronald james morgan III 09212001 dob
              observed.url.includes('token='), // ronald james morgan III 09212001 dob
              false, // ronald james morgan III 09212001 dob
              'Chunked download URL must never include query-string token' // ronald james morgan III 09212001 dob
            ); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          // Verify downloadBuildArtifact({ artifactType: 'source-zip' }) fails closed without token (no silent fallback to local createSourceBuildPackageZip) | ronald james morgan III 09212001 dob
          clearJobSourceDownloadToken(); // ronald james morgan III 09212001 dob
          const noTokenDlResult = await downloadBuildArtifact({ // ronald james morgan III 09212001 dob
            jobId: job24A, // ronald james morgan III 09212001 dob
            projectName: 'V32ClosureAppA', // ronald james morgan III 09212001 dob
            job: { // ronald james morgan III 09212001 dob
              id: job24A, // ronald james morgan III 09212001 dob
              projectName: 'V32ClosureAppA', // ronald james morgan III 09212001 dob
              buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
              targetArch: 'win-x64', // ronald james morgan III 09212001 dob
              status: 'QUEUED', // ronald james morgan III 09212001 dob
              progress: 0, // ronald james morgan III 09212001 dob
              attemptsCount: 1, // ronald james morgan III 09212001 dob
              currentAttempt: 1, // ronald james morgan III 09212001 dob
              maxAttempts: 3, // ronald james morgan III 09212001 dob
              maxRepairs: 2, // ronald james morgan III 09212001 dob
              maxExecutionTimeSec: 180, // ronald james morgan III 09212001 dob
              durationMs: 0, // ronald james morgan III 09212001 dob
              analysis: {} as any, // ronald james morgan III 09212001 dob
              logs: [], // ronald james morgan III 09212001 dob
              repairs: [], // ronald james morgan III 09212001 dob
              smokeTests: [], // ronald james morgan III 09212001 dob
              snapshots: [], // ronald james morgan III 09212001 dob
              sourceProjectHash: 'hash-24a', // ronald james morgan III 09212001 dob
              sourceFiles: { 'src/main.ts': 'should NOT silently fallback' }, // ronald james morgan III 09212001 dob
              createdAt: new Date().toISOString(), // ronald james morgan III 09212001 dob
              updatedAt: new Date().toISOString() // ronald james morgan III 09212001 dob
            }, // ronald james morgan III 09212001 dob
            artifactType: 'source-zip' // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
          assert.strictEqual( // ronald james morgan III 09212001 dob
            noTokenDlResult.success, // ronald james morgan III 09212001 dob
            false, // ronald james morgan III 09212001 dob
            'downloadBuildArtifact(source-zip) without token must fail closed (success: false) and NOT fall back to local ZIP' // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          assert.strictEqual(noTokenDlResult.failureCode, 'SOURCE_AUTH_REQUIRED'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          // Also verify downloadBuildArtifact({ artifactType: 'source-zip' }) fails closed with wrong-scope token | ronald james morgan III 09212001 dob
          const wrongScopeDlResult = await downloadBuildArtifact({ // ronald james morgan III 09212001 dob
            jobId: job24A, // ronald james morgan III 09212001 dob
            projectName: 'V32ClosureAppA', // ronald james morgan III 09212001 dob
            sourceDownloadToken: token24AUpload, // ronald james morgan III 09212001 dob
            customDownloadUrl: `${baseUrl24}/api/project/${job24A}/source.zip`, // ronald james morgan III 09212001 dob
            artifactType: 'source-zip' // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
          assert.strictEqual( // ronald james morgan III 09212001 dob
            wrongScopeDlResult.success, // ronald james morgan III 09212001 dob
            false, // ronald james morgan III 09212001 dob
            'downloadBuildArtifact(source-zip) with wrong-scope token must fail closed' // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          assert.strictEqual(wrongScopeDlResult.failureCode, 'SOURCE_AUTH_FAILED'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          // And verify downloadBuildArtifact({ artifactType: 'source-zip' }) succeeds when valid source-download token is supplied | ronald james morgan III 09212001 dob
          const validTokenDlResult = await downloadBuildArtifact({ // ronald james morgan III 09212001 dob
            jobId: job24A, // ronald james morgan III 09212001 dob
            projectName: 'V32ClosureAppA', // ronald james morgan III 09212001 dob
            sourceDownloadToken: token24ASource, // ronald james morgan III 09212001 dob
            customDownloadUrl: `${baseUrl24}/api/project/${job24A}/source.zip`, // ronald james morgan III 09212001 dob
            artifactType: 'source-zip' // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
          assert.strictEqual( // ronald james morgan III 09212001 dob
            validTokenDlResult.success, // ronald james morgan III 09212001 dob
            true, // ronald james morgan III 09212001 dob
            `downloadBuildArtifact(source-zip) with valid source-download token must succeed (error: ${validTokenDlResult.error})` // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          assert.ok((validTokenDlResult.bytesDownloaded || 0) > 2048); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          // Verify query token in URL is rejected client-side | ronald james morgan III 09212001 dob
          assert.throws( // ronald james morgan III 09212001 dob
            () => assertUrlHasNoQueryCredentials(`${baseUrl24}/api/project/${job24A}/source.zip?token=${token24ASource}`), // ronald james morgan III 09212001 dob
            /QUERY_TOKEN_PROHIBITED/, // ronald james morgan III 09212001 dob
            'assertUrlHasNoQueryCredentials must reject ?token= in URL' // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
        } finally { // ronald james morgan III 09212001 dob
          globalThis.fetch = originalFetch; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // --------------------------------------------------------------------- | ronald james morgan III 09212001 dob
        // Item 8: Diagnostics metadata access controls | ronald james morgan III 09212001 dob
        // --------------------------------------------------------------------- | ronald james morgan III 09212001 dob
        const diagAliases = [ // ronald james morgan III 09212001 dob
          `/api/project/${job24A}/diagnostics`, // ronald james morgan III 09212001 dob
          `/api/project/${job24A}/source.zip/diagnostics`, // ronald james morgan III 09212001 dob
          `/project/${job24A}/diagnostics`, // ronald james morgan III 09212001 dob
          `/project/${job24A}/source.zip/diagnostics` // ronald james morgan III 09212001 dob
        ]; // ronald james morgan III 09212001 dob
        for (const diagPath of diagAliases) { // ronald james morgan III 09212001 dob
          // 8a: Missing token -> 401 | ronald james morgan III 09212001 dob
          const noAuthRes = await originalFetch(`${baseUrl24}${diagPath}`); // ronald james morgan III 09212001 dob
          assert.strictEqual(noAuthRes.status, 401, `Unauthenticated ${diagPath} must return 401`); // ronald james morgan III 09212001 dob
          const noAuthText = await noAuthRes.text(); // ronald james morgan III 09212001 dob
          assert.strictEqual(noAuthText.includes('src/main.ts'), false, '401 response must not leak source file paths'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          // 8b: Query string token -> 401 QUERY_TOKEN_PROHIBITED | ronald james morgan III 09212001 dob
          const queryAuthRes = await originalFetch(`${baseUrl24}${diagPath}?token=${encodeURIComponent(token24ASource)}`); // ronald james morgan III 09212001 dob
          assert.strictEqual(queryAuthRes.status, 401, `Query token on ${diagPath} must return 401`); // ronald james morgan III 09212001 dob
          const queryAuthJson: any = await queryAuthRes.json(); // ronald james morgan III 09212001 dob
          assert.strictEqual(queryAuthJson.error, 'QUERY_TOKEN_PROHIBITED'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          // 8c: Wrong scope -> 403 SCOPE_MISMATCH | ronald james morgan III 09212001 dob
          const wrongScopeRes = await originalFetch(`${baseUrl24}${diagPath}`, { // ronald james morgan III 09212001 dob
            headers: { Authorization: `Bearer ${token24AUpload}` } // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
          assert.strictEqual(wrongScopeRes.status, 403, `Wrong scope on ${diagPath} must return 403`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          // 8d: Wrong job -> 403 JOB_ID_MISMATCH | ronald james morgan III 09212001 dob
          const wrongJobRes = await originalFetch(`${baseUrl24}${diagPath}`, { // ronald james morgan III 09212001 dob
            headers: { Authorization: `Bearer ${token24BSource}` } // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
          assert.strictEqual(wrongJobRes.status, 403, `Wrong job token on ${diagPath} must return 403`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          // 8e: Valid token -> 200 | ronald james morgan III 09212001 dob
          const okDiagRes = await originalFetch(`${baseUrl24}${diagPath}`, { // ronald james morgan III 09212001 dob
            headers: { Authorization: `Bearer ${token24ASource}` } // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
          assert.strictEqual(okDiagRes.status, 200, `Valid source-download token on ${diagPath} must return 200`); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // Also check client helper fetchProjectDiagnosticsAuthenticated | ronald james morgan III 09212001 dob
        setJobSourceDownloadToken(job24A, token24ASource, token24ASourceExpiresAt); // ronald james morgan III 09212001 dob
        const clientDiagData = await fetchProjectDiagnosticsAuthenticated(job24A, { baseUrl: baseUrl24 }); // ronald james morgan III 09212001 dob
        assert.strictEqual(clientDiagData.ok, true); // ronald james morgan III 09212001 dob
        assert.strictEqual(clientDiagData.data?.jobId, job24A); // ronald james morgan III 09212001 dob
        assert.strictEqual(clientDiagData.data?.isValidZip, true); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // --------------------------------------------------------------------- | ronald james morgan III 09212001 dob
        // Item 9: Status-response nested allowlists (`sourceZipMeta`, `repositorySync`, | ronald james morgan III 09212001 dob
        //         `result`, `result.zipArtifact`, `result.steps`) | ronald james morgan III 09212001 dob
        // --------------------------------------------------------------------- | ronald james morgan III 09212001 dob
        const rawJob24A = workerManager.getJob(job24A, false) as any; // ronald james morgan III 09212001 dob
        assert.ok(rawJob24A); // ronald james morgan III 09212001 dob
        rawJob24A.sourceZipMeta = { // ronald james morgan III 09212001 dob
          fileName: 'V32ClosureAppA-Source.zip', // ronald james morgan III 09212001 dob
          sizeBytes: 4096, // ronald james morgan III 09212001 dob
          sha256: 'a'.repeat(64), // ronald james morgan III 09212001 dob
          fileCount: 2, // ronald james morgan III 09212001 dob
          uploadedAt: new Date().toISOString(), // ronald james morgan III 09212001 dob
          sourceFiles: { 'src/secret.ts': 'LEAKED_FROM_ZIP_META' }, // ronald james morgan III 09212001 dob
          rawBuffer: 'LEAKED_BUFFER' // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
        rawJob24A.repositorySync = { // ronald james morgan III 09212001 dob
          owner: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
          repo: 'windows-build-worker', // ronald james morgan III 09212001 dob
          branch: 'main', // ronald james morgan III 09212001 dob
          commitSha: '0d4e5b21b65614b64d8ff38d47770e6e149bb699', // ronald james morgan III 09212001 dob
          syncedAt: Date.now(), // ronald james morgan III 09212001 dob
          oauthToken: 'gho_secretOAuthTokenShouldBeStripped', // ronald james morgan III 09212001 dob
          sourceFiles: { 'src/secret.ts': 'LEAKED_FROM_REPO_SYNC' } // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
        rawJob24A.result = { // ronald james morgan III 09212001 dob
          success: true, // ronald james morgan III 09212001 dob
          exeName: 'App.exe', // ronald james morgan III 09212001 dob
          sizeBytes: 65536, // ronald james morgan III 09212001 dob
          sha256: 'b'.repeat(64), // ronald james morgan III 09212001 dob
          completedAt: Date.now(), // ronald james morgan III 09212001 dob
          unapprovedResultSecret: 'SHOULD_NOT_APPEAR_IN_RESULT', // ronald james morgan III 09212001 dob
          sourceFiles: { 'src/secret.ts': 'LEAKED_FROM_RESULT' }, // ronald james morgan III 09212001 dob
          zipArtifact: { // ronald james morgan III 09212001 dob
            filename: 'App-bundle.zip', // ronald james morgan III 09212001 dob
            sizeBytes: 32768, // ronald james morgan III 09212001 dob
            sizeFormatted: '32 KB', // ronald james morgan III 09212001 dob
            sha256: 'c'.repeat(64), // ronald james morgan III 09212001 dob
            downloadUrl: '/api/artifact/download/job-v32-closure-a/zip', // ronald james morgan III 09212001 dob
            verified: true, // ronald james morgan III 09212001 dob
            containedExeName: 'App.exe', // ronald james morgan III 09212001 dob
            internalPath: '/tmp/secret-internal-path.zip', // ronald james morgan III 09212001 dob
            rawZipBase64: 'UEsDBAoAAAAAA' // ronald james morgan III 09212001 dob
          }, // ronald james morgan III 09212001 dob
          steps: [ // ronald james morgan III 09212001 dob
            { // ronald james morgan III 09212001 dob
              id: 'compile-step', // ronald james morgan III 09212001 dob
              label: 'Compile', // ronald james morgan III 09212001 dob
              status: 'completed', // ronald james morgan III 09212001 dob
              details: 'Compiled cleanly', // ronald james morgan III 09212001 dob
              secretEnvVars: { GITHUB_TOKEN: 'ghp_stepSecretLeak' }, // ronald james morgan III 09212001 dob
              sourceFiles: { 'src/secret.ts': 'LEAKED_FROM_STEP' } // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          ] // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const status24Res = await originalFetch(`${baseUrl24}/api/worker/jobs/${job24A}/status`); // ronald james morgan III 09212001 dob
        assert.strictEqual(status24Res.status, 200); // ronald james morgan III 09212001 dob
        const status24Text = await status24Res.text(); // ronald james morgan III 09212001 dob
        const status24Json: any = JSON.parse(status24Text); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        assert.strictEqual(status24Json.sourceZipMeta.sizeBytes, 4096); // ronald james morgan III 09212001 dob
        assert.strictEqual(status24Json.sourceZipMeta.sourceFiles, undefined, 'sourceZipMeta must strip unapproved nested fields'); // ronald james morgan III 09212001 dob
        assert.strictEqual(status24Json.sourceZipMeta.rawBuffer, undefined, 'sourceZipMeta must strip rawBuffer'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        assert.strictEqual(status24Json.repositorySync.commitSha, '0d4e5b21b65614b64d8ff38d47770e6e149bb699'); // ronald james morgan III 09212001 dob
        assert.strictEqual(status24Json.repositorySync.oauthToken, undefined, 'repositorySync must strip oauthToken'); // ronald james morgan III 09212001 dob
        assert.strictEqual(status24Json.repositorySync.sourceFiles, undefined, 'repositorySync must strip sourceFiles'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        assert.strictEqual(status24Json.result.exeName, 'App.exe'); // ronald james morgan III 09212001 dob
        assert.strictEqual(status24Json.result.unapprovedResultSecret, undefined, 'result must strip unapprovedResultSecret'); // ronald james morgan III 09212001 dob
        assert.strictEqual(status24Json.result.sourceFiles, undefined, 'result must strip sourceFiles'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        assert.strictEqual(status24Json.result.zipArtifact.filename, 'App-bundle.zip'); // ronald james morgan III 09212001 dob
        assert.strictEqual(status24Json.result.zipArtifact.internalPath, undefined, 'result.zipArtifact must strip internalPath'); // ronald james morgan III 09212001 dob
        assert.strictEqual(status24Json.result.zipArtifact.rawZipBase64, undefined, 'result.zipArtifact must strip rawZipBase64'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        assert.strictEqual(Array.isArray(status24Json.result.steps), true); // ronald james morgan III 09212001 dob
        assert.strictEqual(status24Json.result.steps[0].label, 'Compile'); // ronald james morgan III 09212001 dob
        assert.strictEqual(status24Json.result.steps[0].secretEnvVars, undefined, 'result.steps[0] must strip secretEnvVars'); // ronald james morgan III 09212001 dob
        assert.strictEqual(status24Json.result.steps[0].sourceFiles, undefined, 'result.steps[0] must strip sourceFiles'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        assert.strictEqual(status24Text.includes('LEAKED_'), false); // ronald james morgan III 09212001 dob
        assert.strictEqual(status24Text.includes('SHOULD_NOT_APPEAR_IN_RESULT'), false); // ronald james morgan III 09212001 dob
        assert.strictEqual(status24Text.includes('gho_secretOAuthTokenShouldBeStripped'), false); // ronald james morgan III 09212001 dob
        assert.strictEqual(status24Text.includes('ghp_stepSecretLeak'), false); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // Also check GET /api/jobs applies the same nested allowlist sanitization | ronald james morgan III 09212001 dob
        const jobsListRes = await originalFetch(`${baseUrl24}/api/jobs`); // ronald james morgan III 09212001 dob
        assert.strictEqual(jobsListRes.status, 200); // ronald james morgan III 09212001 dob
        const jobsListText = await jobsListRes.text(); // ronald james morgan III 09212001 dob
        assert.strictEqual(jobsListText.includes('SHOULD_NOT_APPEAR_IN_RESULT'), false); // ronald james morgan III 09212001 dob
        assert.strictEqual(jobsListText.includes('ghp_stepSecretLeak'), false); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // --------------------------------------------------------------------- | ronald james morgan III 09212001 dob
        // Item 10: Wrong-job and wrong-scope rejection across all relevant worker routes | ronald james morgan III 09212001 dob
        // --------------------------------------------------------------------- | ronald james morgan III 09212001 dob
        const sourceDownloadProtectedRoutes: Array<{ method: string; path: string }> = [ // ronald james morgan III 09212001 dob
          { method: 'GET', path: `/api/project/${job24A}/source.zip` }, // ronald james morgan III 09212001 dob
          { method: 'HEAD', path: `/api/project/${job24A}/source.zip` }, // ronald james morgan III 09212001 dob
          { method: 'GET', path: `/api/project/${job24A}/source.base64` }, // ronald james morgan III 09212001 dob
          { method: 'GET', path: `/api/project/${job24A}/diagnostics` }, // ronald james morgan III 09212001 dob
          { method: 'GET', path: `/api/project/${job24A}/validate-zip` }, // ronald james morgan III 09212001 dob
          { method: 'GET', path: `/api/worker/jobs/${job24A}/source` }, // ronald james morgan III 09212001 dob
          { method: 'GET', path: `/api/worker/jobs/${job24A}/sources` }, // ronald james morgan III 09212001 dob
          { method: 'GET', path: `/api/worker/jobs/${job24A}/status?includeFiles=true` }, // ronald james morgan III 09212001 dob
          { method: 'GET', path: `/api/worker/jobs/${job24A}/poll` }, // ronald james morgan III 09212001 dob
          { method: 'GET', path: `/api/worker/jobs/poll?jobId=${encodeURIComponent(job24A)}` }, // ronald james morgan III 09212001 dob
          { method: 'GET', path: `/api/artifact/download/${job24A}/source` } // ronald james morgan III 09212001 dob
        ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        for (const route of sourceDownloadProtectedRoutes) { // ronald james morgan III 09212001 dob
          const unauthRes = await originalFetch(`${baseUrl24}${route.path}`, { method: route.method }); // ronald james morgan III 09212001 dob
          assert.strictEqual(unauthRes.status, 401, `Unauthenticated ${route.method} ${route.path} must return 401 (got ${unauthRes.status})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          const wrongScopeRes = await originalFetch(`${baseUrl24}${route.path}`, { // ronald james morgan III 09212001 dob
            method: route.method, // ronald james morgan III 09212001 dob
            headers: { Authorization: `Bearer ${token24AUpload}` } // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
          assert.strictEqual(wrongScopeRes.status, 403, `Wrong-scope (worker-upload) on ${route.method} ${route.path} must return 403 (got ${wrongScopeRes.status})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          const wrongJobRes = await originalFetch(`${baseUrl24}${route.path}`, { // ronald james morgan III 09212001 dob
            method: route.method, // ronald james morgan III 09212001 dob
            headers: { Authorization: `Bearer ${token24BSource}` } // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
          assert.strictEqual(wrongJobRes.status, 403, `Wrong-job token on ${route.method} ${route.path} must return 403 (got ${wrongJobRes.status})`); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const session24A = await workerManager.createArtifactUploadSession(job24A, { // ronald james morgan III 09212001 dob
          workerId: 'test-worker-24a', // ronald james morgan III 09212001 dob
          exe: { filename: 'App.exe', sizeBytes: 1024, sha256: 'a'.repeat(64) }, // ronald james morgan III 09212001 dob
          zip: { filename: 'App.zip', sizeBytes: 1024, sha256: 'b'.repeat(64) }, // ronald james morgan III 09212001 dob
          preferChunkedStream: true // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // Verify valid upload-session recovery endpoint (GET /api/worker/jobs/:jobId/upload-session/:sessionId) returns 200 | ronald james morgan III 09212001 dob
        const validSessionRecoveryRes = await originalFetch( // ronald james morgan III 09212001 dob
          `${baseUrl24}/api/worker/jobs/${job24A}/upload-session/${session24A.sessionId}`, // ronald james morgan III 09212001 dob
          { // ronald james morgan III 09212001 dob
            headers: { Authorization: `Bearer ${session24A.sessionToken}` } // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        assert.strictEqual( // ronald james morgan III 09212001 dob
          validSessionRecoveryRes.status, // ronald james morgan III 09212001 dob
          200, // ronald james morgan III 09212001 dob
          'Valid uploadSessionToken on GET /upload-session/:sessionId must return 200' // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        const validSessionRecoveryJson: any = await validSessionRecoveryRes.json(); // ronald james morgan III 09212001 dob
        assert.strictEqual(validSessionRecoveryJson.sessionId, session24A.sessionId); // ronald james morgan III 09212001 dob
        assert.strictEqual(validSessionRecoveryJson.jobId, job24A); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // Verify cross-job session token reuse on GET /upload-session/:sessionId returns 403 JOB_ID_MISMATCH | ronald james morgan III 09212001 dob
        const crossJobSessionRecoveryRes = await originalFetch( // ronald james morgan III 09212001 dob
          `${baseUrl24}/api/worker/jobs/${job24B}/upload-session/${session24A.sessionId}`, // ronald james morgan III 09212001 dob
          { // ronald james morgan III 09212001 dob
            headers: { Authorization: `Bearer ${session24A.sessionToken}` } // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        assert.strictEqual( // ronald james morgan III 09212001 dob
          crossJobSessionRecoveryRes.status, // ronald james morgan III 09212001 dob
          403, // ronald james morgan III 09212001 dob
          'Cross-job sessionToken on GET /upload-session/:sessionId must return 403' // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const workerUploadProtectedRoutes: Array<{ method: string; path: string; body?: any }> = [ // ronald james morgan III 09212001 dob
          { // ronald james morgan III 09212001 dob
            method: 'POST', // ronald james morgan III 09212001 dob
            path: `/api/worker/jobs/${job24A}/upload-session`, // ronald james morgan III 09212001 dob
            body: { // ronald james morgan III 09212001 dob
              exe: { filename: 'App.exe', sizeBytes: 1024, sha256: 'a'.repeat(64) }, // ronald james morgan III 09212001 dob
              zip: { filename: 'App.zip', sizeBytes: 1024, sha256: 'b'.repeat(64) } // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          }, // ronald james morgan III 09212001 dob
          { // ronald james morgan III 09212001 dob
            method: 'GET', // ronald james morgan III 09212001 dob
            path: `/api/worker/jobs/${job24A}/upload-session/${session24A.sessionId}` // ronald james morgan III 09212001 dob
          }, // ronald james morgan III 09212001 dob
          { // ronald james morgan III 09212001 dob
            method: 'PUT', // ronald james morgan III 09212001 dob
            path: `/api/worker/jobs/${job24A}/upload-chunk?sessionId=${encodeURIComponent(session24A.sessionId)}&target=exe` // ronald james morgan III 09212001 dob
          }, // ronald james morgan III 09212001 dob
          { // ronald james morgan III 09212001 dob
            method: 'POST', // ronald james morgan III 09212001 dob
            path: `/api/worker/jobs/${job24A}/upload-complete`, // ronald james morgan III 09212001 dob
            body: { sessionId: session24A.sessionId } // ronald james morgan III 09212001 dob
          }, // ronald james morgan III 09212001 dob
          { // ronald james morgan III 09212001 dob
            method: 'POST', // ronald james morgan III 09212001 dob
            path: `/api/worker/jobs/${job24A}/upload-artifact`, // ronald james morgan III 09212001 dob
            body: {} // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        for (const route of workerUploadProtectedRoutes) { // ronald james morgan III 09212001 dob
          const unauthRes = await originalFetch(`${baseUrl24}${route.path}`, { // ronald james morgan III 09212001 dob
            method: route.method, // ronald james morgan III 09212001 dob
            headers: route.body ? { 'Content-Type': 'application/json' } : undefined, // ronald james morgan III 09212001 dob
            body: route.body ? JSON.stringify(route.body) : undefined // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
          assert.strictEqual(unauthRes.status, 401, `Unauthenticated ${route.method} ${route.path} must return 401 (got ${unauthRes.status})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          // Using source-download token on worker-upload endpoint -> 403 | ronald james morgan III 09212001 dob
          const wrongScopeRes = await originalFetch(`${baseUrl24}${route.path}`, { // ronald james morgan III 09212001 dob
            method: route.method, // ronald james morgan III 09212001 dob
            headers: { // ronald james morgan III 09212001 dob
              ...(route.body ? { 'Content-Type': 'application/json' } : {}), // ronald james morgan III 09212001 dob
              Authorization: `Bearer ${token24ASource}` // ronald james morgan III 09212001 dob
            }, // ronald james morgan III 09212001 dob
            body: route.body ? JSON.stringify(route.body) : undefined // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
          assert.strictEqual(wrongScopeRes.status, 403, `Wrong-scope (source-download) on ${route.method} ${route.path} must return 403 (got ${wrongScopeRes.status})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          // Using job B's worker-upload token on job A's endpoint -> 403 | ronald james morgan III 09212001 dob
          const { token: token24BUpload } = generateJobDownloadToken(job24B, 'worker-upload'); // ronald james morgan III 09212001 dob
          const wrongJobRes = await originalFetch(`${baseUrl24}${route.path}`, { // ronald james morgan III 09212001 dob
            method: route.method, // ronald james morgan III 09212001 dob
            headers: { // ronald james morgan III 09212001 dob
              ...(route.body ? { 'Content-Type': 'application/json' } : {}), // ronald james morgan III 09212001 dob
              Authorization: `Bearer ${token24BUpload}` // ronald james morgan III 09212001 dob
            }, // ronald james morgan III 09212001 dob
            body: route.body ? JSON.stringify(route.body) : undefined // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
          assert.strictEqual(wrongJobRes.status, 403, `Wrong-job token on ${route.method} ${route.path} must return 403 (got ${wrongJobRes.status})`); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        workerManager.cleanupArtifactUploadSession(job24A, session24A.sessionId); // ronald james morgan III 09212001 dob
      } finally { // ronald james morgan III 09212001 dob
        clearJobSourceDownloadToken(); // ronald james morgan III 09212001 dob
        workerManager.deleteJob(job24A); // ronald james morgan III 09212001 dob
        workerManager.deleteJob(job24B); // ronald james morgan III 09212001 dob
        await new Promise<void>((resolve) => server24.close(() => resolve())); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      passedGroups++; // ronald james morgan III 09212001 dob
      console.log('  ✓ Phase 4.1 v3.2 functional closure & security regression suite (Items 1-10) verified.'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log('\n================================================================================'); // ronald james morgan III 09212001 dob
    console.log(`ALL ${passedGroups}/24 PHASE 4.1 SECURITY, OIDC & RELEASE RETRIEVAL TESTS PASSED!`); // ronald james morgan III 09212001 dob
    console.log('================================================================================'); // ronald james morgan III 09212001 dob
  } finally { // ronald james morgan III 09212001 dob
    globalThis.fetch = originalFetch; // ronald james morgan III 09212001 dob
    setOidcJwksOverrideForTests(null); // ronald james morgan III 09212001 dob
    setWorkerSecurityTestOverrides(null); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
runPhase41SecurityTests() // ronald james morgan III 09212001 dob
  .then(() => { // ronald james morgan III 09212001 dob
    process.exit(0); // ronald james morgan III 09212001 dob
  }) // ronald james morgan III 09212001 dob
  .catch((err) => { // ronald james morgan III 09212001 dob
    console.error('Phase 4.1 Security Test Suite Failed:', err); // ronald james morgan III 09212001 dob
    process.exit(1); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob

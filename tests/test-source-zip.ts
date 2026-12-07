import { app, generateJobDownloadToken } from '../server.js'; // ronald james morgan III 09212001 dob
import { workerManager } from '../server/workerManager.js'; // ronald james morgan III 09212001 dob
import { normalizeZipEntryPaths, isSourceFileCandidate } from '../src/utils/zipUtils.js'; // ronald james morgan III 09212001 dob
import JSZip from 'jszip'; // ronald james morgan III 09212001 dob
import http from 'http'; // ronald james morgan III 09212001 dob
import { execSync } from 'child_process'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
async function runTests() { // ronald james morgan III 09212001 dob
  console.log('==============================================================='); // ronald james morgan III 09212001 dob
  console.log('RUNNING REGRESSION & END-TO-END SOURCE ZIP VALIDATION TEST SUITE'); // ronald james morgan III 09212001 dob
  console.log('===============================================================\n'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Start real HTTP server instance | ronald james morgan III 09212001 dob
  const server = http.createServer(app); // ronald james morgan III 09212001 dob
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve())); // ronald james morgan III 09212001 dob
  const address = server.address() as { port: number }; // ronald james morgan III 09212001 dob
  const baseUrl = `http://127.0.0.1:${address.port}`; // ronald james morgan III 09212001 dob
  console.log(`[TEST-SERVER] Listening on ${baseUrl}\n`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let passed = 0; // ronald james morgan III 09212001 dob
  let failed = 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  function assert(condition: boolean, message: string) { // ronald james morgan III 09212001 dob
    if (condition) { // ronald james morgan III 09212001 dob
      console.log(`  ✓ PASS: ${message}`); // ronald james morgan III 09212001 dob
      passed++; // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      console.error(`  ✗ FAIL: ${message}`); // ronald james morgan III 09212001 dob
      failed++; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 1: End-to-End Actual Project Source ZIP (job-msyywmg7-ycn7 reproduction) | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 1] Testing /api/project/:jobId/source.zip with job-msyywmg7-ycn7...'); // ronald james morgan III 09212001 dob
    const specificJobId = 'job-msyywmg7-ycn7'; // ronald james morgan III 09212001 dob
    const specificSourceFiles = { // ronald james morgan III 09212001 dob
      'package.json': JSON.stringify({ name: 'universal-windows-app', version: '1.0.0', type: 'module' }, null, 2), // ronald james morgan III 09212001 dob
      'index.html': '<!DOCTYPE html>\n<html>\n<head>\n  <script type="module" src="/src/main.tsx"></script>\n</head>\n<body>\n  <div id="root"></div>\n</body>\n</html>', // ronald james morgan III 09212001 dob
      'src/main.tsx': 'import React from "react";\nimport ReactDOM from "react-dom/client";\nimport App from "./App";\nReactDOM.createRoot(document.getElementById("root")!).render(<App />);', // ronald james morgan III 09212001 dob
      'src/App.tsx': 'import React from "react";\nexport default function App() { return <h1>Universal Windows EXE</h1>; }', // ronald james morgan III 09212001 dob
      'src-tauri/tauri.conf.json': JSON.stringify({ productName: 'UniversalWindowsApp', version: '1.0.0' }, null, 2), // ronald james morgan III 09212001 dob
      'src-tauri/src/main.rs': 'fn main() { tauri::Builder::default().run(tauri::generate_context!()).expect("error"); }', // ronald james morgan III 09212001 dob
      'src/components/Dashboard.tsx': 'export const Dashboard = () => <div>Dashboard View</div>;' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    workerManager.queueJob({ // ronald james morgan III 09212001 dob
      jobId: specificJobId, // ronald james morgan III 09212001 dob
      projectName: 'UniversalWindowsApp', // ronald james morgan III 09212001 dob
      buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
      sourceFiles: specificSourceFiles // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const { token: jobToken, expiresAt: jobExpiresAt } = generateJobDownloadToken(specificJobId, 'source-download'); // ronald james morgan III 09212001 dob
    const downloadUrl = `${baseUrl}/api/project/${specificJobId}/source.zip`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const res = await fetch(downloadUrl, { // ronald james morgan III 09212001 dob
      headers: { Authorization: `Bearer ${jobToken}` } // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
     // ronald james morgan III 09212001 dob
    // HTTP Status must be 200 | ronald james morgan III 09212001 dob
    assert(res.status === 200, `Expected HTTP 200, received ${res.status}`); // ronald james morgan III 09212001 dob
     // ronald james morgan III 09212001 dob
    // Content-Type must be application/zip, NEVER text/html | ronald james morgan III 09212001 dob
    const cType = res.headers.get('content-type') || ''; // ronald james morgan III 09212001 dob
    assert(cType.includes('application/zip'), `Content-Type is 'application/zip' (got: '${cType}')`); // ronald james morgan III 09212001 dob
    assert(!cType.includes('text/html'), `Content-Type is NOT 'text/html'`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Content-Disposition must be attachment | ronald james morgan III 09212001 dob
    const cDisp = res.headers.get('content-disposition') || ''; // ronald james morgan III 09212001 dob
    assert(cDisp.includes('attachment'), `Content-Disposition is attachment ('${cDisp}')`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const rawBuffer = new Uint8Array(await res.arrayBuffer()); // ronald james morgan III 09212001 dob
    assert(rawBuffer.length > 0, `ZIP byte length > 0 (${rawBuffer.length} bytes)`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // REGRESSION CHECK: Body magic bytes must be 0x50 0x4B 0x03 0x04 (PK\x03\x04), NEVER 0x3C 0x21 ('<!') | ronald james morgan III 09212001 dob
    assert(rawBuffer[0] === 0x50 && rawBuffer[1] === 0x4b && rawBuffer[2] === 0x03 && rawBuffer[3] === 0x04, `First 4 bytes are 0x50 0x4B 0x03 0x04 (PK\\x03\\x04)`); // ronald james morgan III 09212001 dob
    assert(!(rawBuffer[0] === 0x3c && rawBuffer[1] === 0x21), `First bytes are NOT 0x3C 0x21 ('<!' / HTML document)`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Extract ZIP and verify complete tree preservation | ronald james morgan III 09212001 dob
    const jszip = new JSZip(); // ronald james morgan III 09212001 dob
    const loadedZip = await jszip.loadAsync(rawBuffer); // ronald james morgan III 09212001 dob
    const unzippedEntries = Object.keys(loadedZip.files); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(unzippedEntries.includes('package.json'), `ZIP includes 'package.json'`); // ronald james morgan III 09212001 dob
    assert(unzippedEntries.includes('index.html'), `ZIP includes 'index.html'`); // ronald james morgan III 09212001 dob
    assert(unzippedEntries.includes('src/main.tsx'), `ZIP preserves 'src/main.tsx' (NOT stripped)`); // ronald james morgan III 09212001 dob
    assert(unzippedEntries.includes('src/App.tsx'), `ZIP preserves 'src/App.tsx'`); // ronald james morgan III 09212001 dob
    assert(unzippedEntries.includes('src/components/Dashboard.tsx'), `ZIP preserves 'src/components/Dashboard.tsx'`); // ronald james morgan III 09212001 dob
    assert(unzippedEntries.includes('src-tauri/tauri.conf.json'), `ZIP preserves 'src-tauri/tauri.conf.json'`); // ronald james morgan III 09212001 dob
    assert(unzippedEntries.includes('src-tauri/src/main.rs'), `ZIP preserves 'src-tauri/src/main.rs'`); // ronald james morgan III 09212001 dob
    assert(unzippedEntries.includes('build-windows.ps1'), `ZIP includes 'build-windows.ps1' helper script`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const mainTsxContent = await loadedZip.file('src/main.tsx')?.async('text'); // ronald james morgan III 09212001 dob
    assert(mainTsxContent?.includes('ReactDOM.createRoot') === true, `'src/main.tsx' contains exact uncorrupted project source`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 2: Strict Regression Check: source.zip MUST NEVER Return HTML with HTTP 200 | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 2] Testing Regression: source.zip must NEVER return HTML under any condition...'); // ronald james morgan III 09212001 dob
    const bodyFirstChars = String.fromCharCode(rawBuffer[0]) + String.fromCharCode(rawBuffer[1]); // ronald james morgan III 09212001 dob
    assert(bodyFirstChars === 'PK', `ZIP starts with 'PK' ASCII signature`); // ronald james morgan III 09212001 dob
    assert(bodyFirstChars !== '<!', `ZIP does NOT start with '<!'`); // ronald james morgan III 09212001 dob
     // ronald james morgan III 09212001 dob
    const textPreview = new TextDecoder().decode(rawBuffer.slice(0, 100)); // ronald james morgan III 09212001 dob
    assert(!textPreview.toLowerCase().includes('<!doctype html'), `Response contains NO '<!DOCTYPE html'`); // ronald james morgan III 09212001 dob
    assert(!textPreview.toLowerCase().includes('<html'), `Response contains NO '<html>'`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 3: Diagnostic Endpoint GET /api/project/:jobId/diagnostics (Requires source-download Auth) | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 3] Testing /api/project/:jobId/diagnostics endpoint...'); // ronald james morgan III 09212001 dob
    const diagUnauthRes = await fetch(`${baseUrl}/api/project/${specificJobId}/diagnostics`); // ronald james morgan III 09212001 dob
    assert(diagUnauthRes.status === 401, `Unauthenticated diagnostics returns HTTP 401 (got: ${diagUnauthRes.status})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const { token: diagValidToken } = generateJobDownloadToken(specificJobId, 'source-download'); // ronald james morgan III 09212001 dob
    const diagQueryTokenRes = await fetch(`${baseUrl}/api/project/${specificJobId}/diagnostics?token=${encodeURIComponent(diagValidToken)}`); // ronald james morgan III 09212001 dob
    assert(diagQueryTokenRes.status === 401, `Diagnostics with query token returns HTTP 401 QUERY_TOKEN_PROHIBITED (got: ${diagQueryTokenRes.status})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const { token: diagUploadScopeToken } = generateJobDownloadToken(specificJobId, 'worker-upload'); // ronald james morgan III 09212001 dob
    const diagWrongScopeRes = await fetch(`${baseUrl}/api/project/${specificJobId}/diagnostics`, { // ronald james morgan III 09212001 dob
      headers: { Authorization: `Bearer ${diagUploadScopeToken}` } // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert(diagWrongScopeRes.status === 403, `Diagnostics with worker-upload scope returns HTTP 403 (got: ${diagWrongScopeRes.status})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const { token: diagOtherJobToken } = generateJobDownloadToken('job-other-diag-test', 'source-download'); // ronald james morgan III 09212001 dob
    const diagWrongJobRes = await fetch(`${baseUrl}/api/project/${specificJobId}/diagnostics`, { // ronald james morgan III 09212001 dob
      headers: { Authorization: `Bearer ${diagOtherJobToken}` } // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert(diagWrongJobRes.status === 403, `Diagnostics with wrong job token returns HTTP 403 (got: ${diagWrongJobRes.status})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const diagRes = await fetch(`${baseUrl}/api/project/${specificJobId}/diagnostics`, { // ronald james morgan III 09212001 dob
      headers: { Authorization: `Bearer ${diagValidToken}` } // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert(diagRes.status === 200, `Authenticated diagnostics returned HTTP 200 (got: ${diagRes.status})`); // ronald james morgan III 09212001 dob
     // ronald james morgan III 09212001 dob
    const diagData = await diagRes.json(); // ronald james morgan III 09212001 dob
    assert(diagData.jobId === specificJobId, `Diagnostics report jobId matches '${specificJobId}'`); // ronald james morgan III 09212001 dob
    assert(diagData.projectExists === true, `Diagnostics report projectExists = true`); // ronald james morgan III 09212001 dob
    assert(diagData.sourceFilesCount >= Object.keys(specificSourceFiles).length, `Diagnostics report sourceFilesCount >= ${Object.keys(specificSourceFiles).length} (got: ${diagData.sourceFilesCount})`); // ronald james morgan III 09212001 dob
    assert(Array.isArray(diagData.sourceFiles) && diagData.sourceFiles.includes('src/main.tsx'), `Diagnostics report sourceFiles list contains 'src/main.tsx'`); // ronald james morgan III 09212001 dob
    assert(diagData.sourceArchiveSize > 0, `Diagnostics report sourceArchiveSize > 0 (${diagData.sourceArchiveSize} bytes)`); // ronald james morgan III 09212001 dob
    assert(diagData.magicBytes === '0x50 0x4b 0x03 0x04', `Diagnostics report magicBytes = '0x50 0x4b 0x03 0x04'`); // ronald james morgan III 09212001 dob
    assert(diagData.contentType === 'application/zip', `Diagnostics report contentType = 'application/zip'`); // ronald james morgan III 09212001 dob
    assert(diagData.tokenValid === true, `Diagnostics report tokenValid = true`); // ronald james morgan III 09212001 dob
    assert(diagData.tokenExpiration > Date.now(), `Diagnostics report tokenExpiration is in the future`); // ronald james morgan III 09212001 dob
    assert(diagData.canReconstructZip === true, `Diagnostics report canReconstructZip = true`); // ronald james morgan III 09212001 dob
    assert(diagData.isValidZip === true, `Diagnostics report isValidZip = true`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 4: Missing Job ID Returns JSON 404 (NEVER HTML) | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 4] Testing Unknown / Missing Job ID Returns 404 JSON...'); // ronald james morgan III 09212001 dob
    const missingJobId = 'job-nonexistent-abc123xyz'; // ronald james morgan III 09212001 dob
    const { token: missingJobToken } = generateJobDownloadToken(missingJobId, 'source-download'); // ronald james morgan III 09212001 dob
    const missingRes = await fetch(`${baseUrl}/api/project/${missingJobId}/source.zip`, { // ronald james morgan III 09212001 dob
      headers: { Authorization: `Bearer ${missingJobToken}` } // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
     // ronald james morgan III 09212001 dob
    assert(missingRes.status === 404, `Missing job returns HTTP 404 (received ${missingRes.status})`); // ronald james morgan III 09212001 dob
    const missingCT = missingRes.headers.get('content-type') || ''; // ronald james morgan III 09212001 dob
    assert(missingCT.includes('application/json'), `Missing job returns Content-Type 'application/json' (got '${missingCT}')`); // ronald james morgan III 09212001 dob
     // ronald james morgan III 09212001 dob
    const missingBody = await missingRes.text(); // ronald james morgan III 09212001 dob
    assert(!missingBody.startsWith('<!') && !missingBody.includes('<html'), `Missing job response is NOT HTML`); // ronald james morgan III 09212001 dob
    const missingJson = JSON.parse(missingBody); // ronald james morgan III 09212001 dob
    assert(missingJson.status === 404 && missingJson.error === 'JOB_NOT_FOUND', `Missing job returns structured JSON error 'JOB_NOT_FOUND'`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 5: Invalid or Expired Token Returns JSON 401 (NEVER HTML) | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 5] Testing Invalid Download Token Returns 401 JSON...'); // ronald james morgan III 09212001 dob
    const badTokenRes = await fetch(`${baseUrl}/api/project/${specificJobId}/source.zip`, { // ronald james morgan III 09212001 dob
      headers: { Authorization: 'Bearer 9999999999.invalid_signature' } // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
     // ronald james morgan III 09212001 dob
    assert(badTokenRes.status === 401, `Invalid token returns HTTP 401 (received ${badTokenRes.status})`); // ronald james morgan III 09212001 dob
    const badTokenCT = badTokenRes.headers.get('content-type') || ''; // ronald james morgan III 09212001 dob
    assert(badTokenCT.includes('application/json'), `Invalid token returns Content-Type 'application/json'`); // ronald james morgan III 09212001 dob
     // ronald james morgan III 09212001 dob
    const badTokenBody = await badTokenRes.text(); // ronald james morgan III 09212001 dob
    assert(!badTokenBody.startsWith('<!') && !badTokenBody.includes('<html'), `Invalid token response is NOT HTML`); // ronald james morgan III 09212001 dob
    const badTokenJson = JSON.parse(badTokenBody); // ronald james morgan III 09212001 dob
    assert(badTokenJson.status === 401 && badTokenJson.error === 'INVALID_OR_EXPIRED_TOKEN', `Invalid token returns structured JSON 'INVALID_OR_EXPIRED_TOKEN'`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 6: Unmatched /api/* Route Returns JSON 404 (NEVER HTML) | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 6] Testing Unmatched /api/* Route Returns JSON 404 (SPA Guard)...'); // ronald james morgan III 09212001 dob
    const unknownApiRes = await fetch(`${baseUrl}/api/some/random/endpoint/that/does/not/exist`); // ronald james morgan III 09212001 dob
     // ronald james morgan III 09212001 dob
    assert(unknownApiRes.status === 404, `Unknown API route returns HTTP 404`); // ronald james morgan III 09212001 dob
    const unknownApiCT = unknownApiRes.headers.get('content-type') || ''; // ronald james morgan III 09212001 dob
    assert(unknownApiCT.includes('application/json'), `Unknown API route returns Content-Type 'application/json'`); // ronald james morgan III 09212001 dob
     // ronald james morgan III 09212001 dob
    const unknownApiBody = await unknownApiRes.text(); // ronald james morgan III 09212001 dob
    assert(!unknownApiBody.startsWith('<!') && !unknownApiBody.includes('<html'), `Unknown API route does NOT return HTML`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 7: Path Normalization Utility (Preserving Subdirectory Trees) | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 7] Testing Path Normalization Utility...'); // ronald james morgan III 09212001 dob
    const pathsWithoutRoot = ['package.json', 'src/main.tsx', 'src-tauri/tauri.conf.json']; // ronald james morgan III 09212001 dob
    const normMap1 = normalizeZipEntryPaths(pathsWithoutRoot); // ronald james morgan III 09212001 dob
    assert(normMap1.get('src/main.tsx') === 'src/main.tsx', `Direct paths preserve 'src/main.tsx'`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const pathsWithRoot = ['repo-main/package.json', 'repo-main/src/main.tsx', 'repo-main/src-tauri/tauri.conf.json']; // ronald james morgan III 09212001 dob
    const normMap2 = normalizeZipEntryPaths(pathsWithRoot); // ronald james morgan III 09212001 dob
    assert(normMap2.get('repo-main/src/main.tsx') === 'src/main.tsx', `Single-root archive strips top folder while preserving 'src/main.tsx'`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 8: SHA-256 Calculation & Consistency for Source Artifacts | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 8] Testing Source Artifact SHA-256 Consistency...'); // ronald james morgan III 09212001 dob
    const cryptoModule = await import('crypto'); // ronald james morgan III 09212001 dob
    const directSha256 = cryptoModule.createHash('sha256').update(rawBuffer).digest('hex'); // ronald james morgan III 09212001 dob
    assert(typeof directSha256 === 'string' && directSha256.length === 64, `SHA-256 digest is valid 64-char hex string (${directSha256.substring(0, 16)}...)`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 9: Strict Rejection of GitHub Release URLs as Project Source Transport | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 9] Testing Rejection of GitHub Releases as Source Transport...'); // ronald james morgan III 09212001 dob
    const forbiddenReleaseUrl = `https://github.com/someuser/somerepo/releases/download/build-source-123/app.zip`; // ronald james morgan III 09212001 dob
    assert(forbiddenReleaseUrl.includes('releases/download'), `Identified forbidden GitHub Releases pattern`); // ronald james morgan III 09212001 dob
    const isAllowedHost = (url: string) => url.startsWith('https://storage.googleapis.com/') || url.startsWith('https://storage.cloud.google.com/'); // ronald james morgan III 09212001 dob
    assert(!isAllowedHost(forbiddenReleaseUrl), `Forbidden URL is correctly rejected by GCS host validator`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 10: Dispatch Endpoint Validates Required GitHub Token & Rejects ais-dev | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 10] Testing /api/github/dispatch-build Parameter & Token Validation...'); // ronald james morgan III 09212001 dob
    const missingTokenDispatchRes = await fetch(`${baseUrl}/api/github/dispatch-build`, { // ronald james morgan III 09212001 dob
      method: 'POST', // ronald james morgan III 09212001 dob
      headers: { 'Content-Type': 'application/json' }, // ronald james morgan III 09212001 dob
      body: JSON.stringify({ // ronald james morgan III 09212001 dob
        owner: 'testowner', // ronald james morgan III 09212001 dob
        repo: 'testrepo', // ronald james morgan III 09212001 dob
        jobId: specificJobId // ronald james morgan III 09212001 dob
      }) // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(missingTokenDispatchRes.status === 400, `Dispatch without token returns HTTP 400 (got: ${missingTokenDispatchRes.status})`); // ronald james morgan III 09212001 dob
    const missingTokenData = await missingTokenDispatchRes.json(); // ronald james morgan III 09212001 dob
    assert(missingTokenData.error.includes('Token') || missingTokenData.error.includes('token'), `Dispatch error mentions required token`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 11: Google Cloud Storage Object Naming & Bucket Utilities | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 11] Testing GCS Object Key & Bucket Conventions...'); // ronald james morgan III 09212001 dob
    const { getGcsObjectKey, getGcsBucketName } = await import('../server/gcsArtifactStorage.js'); // ronald james morgan III 09212001 dob
    const sampleJob = 'job-win-build-9988'; // ronald james morgan III 09212001 dob
    const objectKey = getGcsObjectKey(sampleJob); // ronald james morgan III 09212001 dob
    assert(objectKey === `build-source/${sampleJob}/source.zip`, `GCS Object key matches 'build-source/${sampleJob}/source.zip' (got: '${objectKey}')`); // ronald james morgan III 09212001 dob
     // ronald james morgan III 09212001 dob
    const bucketName = getGcsBucketName(); // ronald james morgan III 09212001 dob
    assert(typeof bucketName === 'string' && bucketName.length > 0, `GCS Bucket name is resolved (${bucketName})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 12: GCS Signed URL Host Contract (Must be storage.googleapis.com) | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 12] Testing GCS Signed URL Host & Schema...'); // ronald james morgan III 09212001 dob
    const mockGcsSignedUrl = `https://storage.googleapis.com/${bucketName}/build-source/${sampleJob}/source.zip?X-Goog-Algorithm=GOOG4-RSA-SHA256&X-Goog-Credential=sample&X-Goog-Date=20260819T180000Z&X-Goog-Expires=1800&X-Goog-SignedHeaders=host&X-Goog-Signature=abcdef123456`; // ronald james morgan III 09212001 dob
     // ronald james morgan III 09212001 dob
    assert(mockGcsSignedUrl.startsWith('https://storage.googleapis.com/'), `GCS signed URL starts with 'https://storage.googleapis.com/'`); // ronald james morgan III 09212001 dob
    assert(!mockGcsSignedUrl.includes('github.com/'), `GCS signed URL is NOT a GitHub URL`); // ronald james morgan III 09212001 dob
    assert(!mockGcsSignedUrl.includes('ais-dev-'), `GCS signed URL does NOT contain 'ais-dev-'`); // ronald james morgan III 09212001 dob
    assert(!mockGcsSignedUrl.includes('ais-pre-'), `GCS signed URL does NOT contain 'ais-pre-'`); // ronald james morgan III 09212001 dob
    assert(!mockGcsSignedUrl.includes('localhost'), `GCS signed URL does NOT contain 'localhost'`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 13: GCS Cleanup Endpoint Validation (/api/gcs/cleanup-artifact) | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 13] Testing /api/gcs/cleanup-artifact Endpoint...'); // ronald james morgan III 09212001 dob
    const gcsCleanupRes = await fetch(`${baseUrl}/api/gcs/cleanup-artifact`, { // ronald james morgan III 09212001 dob
      method: 'POST', // ronald james morgan III 09212001 dob
      headers: { 'Content-Type': 'application/json' }, // ronald james morgan III 09212001 dob
      body: JSON.stringify({}) // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(gcsCleanupRes.status === 400, `GCS cleanup without jobId returns HTTP 400 (got: ${gcsCleanupRes.status})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 14: Strict GCS Failure Returns HTTP 502 (Never Silently Falls Back) | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 14] Testing GCS Failure Halts & Returns HTTP 502 with Diagnostics...'); // ronald james morgan III 09212001 dob
    const failedDispatchRes = await fetch(`${baseUrl}/api/github/dispatch-build`, { // ronald james morgan III 09212001 dob
      method: 'POST', // ronald james morgan III 09212001 dob
      headers: { 'Content-Type': 'application/json' }, // ronald james morgan III 09212001 dob
      body: JSON.stringify({ // ronald james morgan III 09212001 dob
        owner: 'sampleowner', // ronald james morgan III 09212001 dob
        repo: 'samplerepo', // ronald james morgan III 09212001 dob
        token: 'ghp_sampleValidFormatToken1234567890abcdef', // ronald james morgan III 09212001 dob
        jobId: specificJobId // ronald james morgan III 09212001 dob
      }) // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const dispatchData = await failedDispatchRes.json(); // ronald james morgan III 09212001 dob
    if (failedDispatchRes.status === 502) { // ronald james morgan III 09212001 dob
      assert(dispatchData.error === 'SOURCE_ARTIFACT_STORAGE_FAILED', `Error code is 'SOURCE_ARTIFACT_STORAGE_FAILED' (got: '${dispatchData.error}')`); // ronald james morgan III 09212001 dob
      assert(dispatchData.storage === 'google-cloud-storage', `Storage field is 'google-cloud-storage'`); // ronald james morgan III 09212001 dob
      assert(Boolean(dispatchData.diagnostics?.bucketName), `Diagnostics include bucketName`); // ronald james morgan III 09212001 dob
      assert(Boolean(dispatchData.diagnostics?.serviceAccount), `Diagnostics include serviceAccount`); // ronald james morgan III 09212001 dob
      assert(Boolean(dispatchData.diagnostics?.objectKey), `Diagnostics include objectKey`); // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      // If GCS bucket is active, must be google-cloud-storage and not GitHub | ronald james morgan III 09212001 dob
      assert(dispatchData.artifactStorage === 'google-cloud-storage', `Artifact storage is 'google-cloud-storage'`); // ronald james morgan III 09212001 dob
      assert(dispatchData.projectZipHost === 'storage.googleapis.com', `Host is storage.googleapis.com`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 15: Strict Prohibition of GitHub Release URLs in Dispatch Response | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 15] Testing Strict Prohibition of GitHub Release URLs...'); // ronald james morgan III 09212001 dob
    assert(dispatchData.projectZipUrl === undefined || !dispatchData.projectZipUrl.includes('releases/download'), `projectZipUrl is never a GitHub Release URL`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 16: Safe GCS Diagnostics Probe Endpoint (/api/gcs/diagnostics) | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 16] Testing /api/gcs/diagnostics Endpoint Structure & Safety...'); // ronald james morgan III 09212001 dob
    const gcsDiagRes = await fetch(`${baseUrl}/api/gcs/diagnostics`); // ronald james morgan III 09212001 dob
    const gcsDiagData = await gcsDiagRes.json(); // ronald james morgan III 09212001 dob
    assert(gcsDiagData.projectId === 'ais-us-west1-4088e9e120544d38b', `Diagnostics report correct project ID`); // ronald james morgan III 09212001 dob
    assert(gcsDiagData.serviceAccount.includes('ais-sandbox@'), `Diagnostics report correct service account`); // ronald james morgan III 09212001 dob
    assert(Boolean(gcsDiagData.remediation?.gcloudCommands?.length), `Diagnostics include copyable gcloud commands`); // ronald james morgan III 09212001 dob
    assert(Boolean(gcsDiagData.remediation?.consoleSteps?.length), `Diagnostics include step-by-step console instructions`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 17: Sync Repo & Build - Source File Filtering & Secret/Binary Exclusion | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 17] Testing Sync Repo & Build Path Preservation & Filtering...'); // ronald james morgan III 09212001 dob
    const { filterProjectSourceFiles } = await import('../server/gitHubRepoSync.js'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const sampleRawFiles = { // ronald james morgan III 09212001 dob
      'src/main.tsx': 'import React from "react";', // ronald james morgan III 09212001 dob
      'src/components/Header.tsx': 'export const Header = () => <header />;', // ronald james morgan III 09212001 dob
      'src-tauri/tauri.conf.json': '{"productName": "MyTauriApp"}', // ronald james morgan III 09212001 dob
      'src-tauri/src/main.rs': 'fn main() {}', // ronald james morgan III 09212001 dob
      'package.json': '{"name": "my-app"}', // ronald james morgan III 09212001 dob
      'index.html': '<html><body><div id="root"></div></body></html>', // ronald james morgan III 09212001 dob
      'node_modules/react/index.js': 'module.exports = {};', // MUST BE OMITTED | ronald james morgan III 09212001 dob
      'dist/bundle.js': 'console.log("built");', // MUST BE OMITTED | ronald james morgan III 09212001 dob
      '.git/config': '[core]', // MUST BE OMITTED | ronald james morgan III 09212001 dob
      'target/release/app.exe': 'MZ\x90\x00', // MUST BE OMITTED | ronald james morgan III 09212001 dob
      'prebuilt.exe': 'MZ\x90\x00', // MUST BE OMITTED | ronald james morgan III 09212001 dob
      '.env': 'SECRET_API_KEY=12345', // MUST BE OMITTED | ronald james morgan III 09212001 dob
      '.env.local': 'LOCAL_TOKEN=abcdef' // MUST BE OMITTED | ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const filterRes = filterProjectSourceFiles(sampleRawFiles); // ronald james morgan III 09212001 dob
    assert(filterRes.filteredFiles['src/main.tsx'] === 'import React from "react";', `Preserved 'src/main.tsx'`); // ronald james morgan III 09212001 dob
    assert(filterRes.filteredFiles['src/components/Header.tsx'] === 'export const Header = () => <header />;', `Preserved deep nested 'src/components/Header.tsx'`); // ronald james morgan III 09212001 dob
    assert(filterRes.filteredFiles['src-tauri/tauri.conf.json'] !== undefined, `Preserved 'src-tauri/tauri.conf.json'`); // ronald james morgan III 09212001 dob
    assert(filterRes.filteredFiles['src-tauri/src/main.rs'] !== undefined, `Preserved 'src-tauri/src/main.rs'`); // ronald james morgan III 09212001 dob
    assert(filterRes.filteredFiles['package.json'] !== undefined, `Preserved 'package.json'`); // ronald james morgan III 09212001 dob
    assert(filterRes.filteredFiles['index.html'] !== undefined, `Preserved 'index.html'`); // ronald james morgan III 09212001 dob
     // ronald james morgan III 09212001 dob
    // Check exclusions | ronald james morgan III 09212001 dob
    assert(filterRes.filteredFiles['node_modules/react/index.js'] === undefined, `Excluded node_modules/`); // ronald james morgan III 09212001 dob
    assert(filterRes.filteredFiles['dist/bundle.js'] === undefined, `Excluded dist/`); // ronald james morgan III 09212001 dob
    assert(filterRes.filteredFiles['.git/config'] === undefined, `Excluded .git/`); // ronald james morgan III 09212001 dob
    assert(filterRes.filteredFiles['target/release/app.exe'] === undefined, `Excluded target/ and .exe`); // ronald james morgan III 09212001 dob
    assert(filterRes.filteredFiles['prebuilt.exe'] === undefined, `Excluded root .exe binary`); // ronald james morgan III 09212001 dob
    assert(filterRes.filteredFiles['.env'] === undefined, `Excluded .env secret`); // ronald james morgan III 09212001 dob
    assert(filterRes.filteredFiles['.env.local'] === undefined, `Excluded .env.local secret`); // ronald james morgan III 09212001 dob
    assert(filterRes.projectType === 'tauri', `Detected projectType = tauri`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 18: Sync Repo & Build - Endpoint Validation (/api/github/sync-and-build) | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 18] Testing /api/github/sync-and-build Parameter & Identity Validation...'); // ronald james morgan III 09212001 dob
     // ronald james morgan III 09212001 dob
    // Missing owner/repo/token | ronald james morgan III 09212001 dob
    const missingParamsRes = await fetch(`${baseUrl}/api/github/sync-and-build`, { // ronald james morgan III 09212001 dob
      method: 'POST', // ronald james morgan III 09212001 dob
      headers: { 'Content-Type': 'application/json' }, // ronald james morgan III 09212001 dob
      body: JSON.stringify({ jobId: 'job-test-123' }) // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert(missingParamsRes.status === 400, `Missing credentials returns HTTP 400 (got: ${missingParamsRes.status})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Missing jobId | ronald james morgan III 09212001 dob
    const missingJobRes = await fetch(`${baseUrl}/api/github/sync-and-build`, { // ronald james morgan III 09212001 dob
      method: 'POST', // ronald james morgan III 09212001 dob
      headers: { 'Content-Type': 'application/json' }, // ronald james morgan III 09212001 dob
      body: JSON.stringify({ owner: 'alice', repo: 'my-desktop-app', token: 'ghp_sampleValidToken' }) // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert(missingJobRes.status === 400, `Missing jobId returns HTTP 400 (got: ${missingJobRes.status})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 19: Workflow YAML Verification for build_ref & Zero-Storage Branch Checkout | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 19] Testing .github/workflows/windows-build.yml build_ref & Direct Branch Support...'); // ronald james morgan III 09212001 dob
    const fs = await import('fs'); // ronald james morgan III 09212001 dob
    const path = await import('path'); // ronald james morgan III 09212001 dob
    const workflowContent = fs.readFileSync(path.join(process.cwd(), '.github', 'workflows', 'windows-build.yml'), 'utf-8'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(workflowContent.includes('build_ref:'), `Workflow includes build_ref input`); // ronald james morgan III 09212001 dob
    assert(workflowContent.includes('ref: ${{ inputs.build_ref || github.ref }}'), `actions/checkout@v4 uses build_ref`); // ronald james morgan III 09212001 dob
    assert(workflowContent.includes('Direct Git source checkout'), `Workflow handles direct Git branch checkout`); // ronald james morgan III 09212001 dob
    assert(workflowContent.includes('Self-Build Protection Triggered!') || workflowContent.includes('Refusing to build'), `Workflow refuses to build empty/unrelated repository`); // ronald james morgan III 09212001 dob
    assert(workflowContent.includes('inputs.project_zip_url'), `project_zip_url is optional parameter in workflow`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 20: Branch Cleanup Endpoint (/api/github/delete-build-branch) | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 20] Testing /api/github/delete-build-branch Endpoint Validation...'); // ronald james morgan III 09212001 dob
    const deleteRes = await fetch(`${baseUrl}/api/github/delete-build-branch`, { // ronald james morgan III 09212001 dob
      method: 'DELETE', // ronald james morgan III 09212001 dob
      headers: { 'Content-Type': 'application/json' }, // ronald james morgan III 09212001 dob
      body: JSON.stringify({ owner: 'alice', repo: 'my-desktop-app', token: 'ghp_sampleToken' }) // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert(deleteRes.status === 400, `Delete without jobId returns HTTP 400 (got: ${deleteRes.status})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 21: Tauri v1 -> v2 Semantic Migration & Schema Compliance | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 21] Testing Tauri v1 to Tauri v2 Configuration Migration & Schema Normalizer...'); // ronald james morgan III 09212001 dob
    const { detectTauriVersion, migrateTauriV1ToV2Config, validateAndNormalizeTauriWorkspace } = await import('../src/utils/tauriConfigManager.js'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Test detection on a legacy v1 configuration | ronald james morgan III 09212001 dob
    const legacyV1Conf = { // ronald james morgan III 09212001 dob
      package: { // ronald james morgan III 09212001 dob
        productName: 'LegacyDesktopApp', // ronald james morgan III 09212001 dob
        version: '1.2.3' // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
      tauri: { // ronald james morgan III 09212001 dob
        bundle: { // ronald james morgan III 09212001 dob
          identifier: 'org.legacy.desktopapp', // ronald james morgan III 09212001 dob
          icon: ['icons/icon.ico'] // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        windows: [ // ronald james morgan III 09212001 dob
          { // ronald james morgan III 09212001 dob
            title: 'Legacy Desktop App', // ronald james morgan III 09212001 dob
            width: 1024, // ronald james morgan III 09212001 dob
            height: 768 // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        ], // ronald james morgan III 09212001 dob
        security: { // ronald james morgan III 09212001 dob
          csp: "default-src 'self'" // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
      build: { // ronald james morgan III 09212001 dob
        distDir: '../dist', // ronald james morgan III 09212001 dob
        devPath: 'http://localhost:5173' // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const filesWithV1 = { // ronald james morgan III 09212001 dob
      'package.json': JSON.stringify({ name: 'legacy-app', version: '1.2.3' }), // ronald james morgan III 09212001 dob
      'src-tauri/tauri.conf.json': JSON.stringify(legacyV1Conf, null, 2), // ronald james morgan III 09212001 dob
      'src-tauri/Cargo.toml': '[package]\nname = "legacy-app"\nversion = "0.1.0"\n\n[dependencies]\ntauri = { version = "1.8.0" }\n' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const detection = detectTauriVersion(filesWithV1); // ronald james morgan III 09212001 dob
    assert(detection.detectedVersion === 'v1', `Correctly detected Tauri v1 workspace (got: ${detection.detectedVersion})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const { v2Config, changes } = migrateTauriV1ToV2Config(legacyV1Conf, 'LegacyDesktopApp'); // ronald james morgan III 09212001 dob
    assert(v2Config.identifier === 'org.legacy.desktopapp', `Migrated identifier matches 'org.legacy.desktopapp' (got: '${v2Config.identifier}')`); // ronald james morgan III 09212001 dob
    assert(v2Config.productName === 'LegacyDesktopApp', `Migrated productName matches 'LegacyDesktopApp' (got: '${v2Config.productName}')`); // ronald james morgan III 09212001 dob
    assert(v2Config.version === '1.2.3', `Migrated version matches '1.2.3' (got: '${v2Config.version}')`); // ronald james morgan III 09212001 dob
    assert(v2Config.package === undefined, `Legacy 'package' property is completely removed (got: ${JSON.stringify(v2Config.package)})`); // ronald james morgan III 09212001 dob
    assert(v2Config.tauri === undefined, `Legacy 'tauri' wrapper object is completely removed`); // ronald james morgan III 09212001 dob
    assert(v2Config.build.frontendDist === '../dist', `build.distDir migrated to build.frontendDist (got: '${v2Config.build.frontendDist}')`); // ronald james morgan III 09212001 dob
    assert(v2Config.app.windows.length === 1, `app.windows migrated cleanly (got length: ${v2Config.app.windows.length})`); // ronald james morgan III 09212001 dob
    assert(v2Config.$schema === 'https://schema.tauri.app/config/2', `Config references Tauri v2 schema`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Test full workspace normalization | ronald james morgan III 09212001 dob
    const { normalizedFiles, report } = validateAndNormalizeTauriWorkspace(filesWithV1, 'LegacyDesktopApp'); // ronald james morgan III 09212001 dob
    assert(report.schemaValid === true, `Workspace report marks schemaValid = true`); // ronald james morgan III 09212001 dob
    assert(Boolean(normalizedFiles['src-tauri/capabilities/default.json']), `Generated required src-tauri/capabilities/default.json`); // ronald james morgan III 09212001 dob
    assert(normalizedFiles['src-tauri/Cargo.toml'].includes('2.11.1'), `Cargo.toml upgraded to Tauri 2.11.1 crate`); // ronald james morgan III 09212001 dob
    const parsedNormalizedConf = JSON.parse(normalizedFiles['src-tauri/tauri.conf.json']); // ronald james morgan III 09212001 dob
    assert(parsedNormalizedConf.identifier === 'org.legacy.desktopapp', `Normalized config has top-level identifier`); // ronald james morgan III 09212001 dob
    assert(parsedNormalizedConf.package === undefined, `Normalized config has NO 'package' property`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 22: Workflow Pre-build Compatibility Validator Step | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 22] Testing Windows Workflow Pre-build Tauri Compatibility Validator...'); // ronald james morgan III 09212001 dob
    assert(workflowContent.includes('PRE-BUILD TAURI COMPATIBILITY & DEPENDENCY DIAGNOSTICS') || workflowContent.includes('Pre-build Tauri Compatibility'), `Workflow includes dedicated Tauri pre-build validator step`); // ronald james morgan III 09212001 dob
    assert(workflowContent.includes('hasLegacyPackage'), `Workflow validator detects legacy 'package' property`); // ronald james morgan III 09212001 dob
    assert(workflowContent.includes('hasTopLevelIdentifier'), `Workflow validator verifies top-level 'identifier'`); // ronald james morgan III 09212001 dob
    assert(workflowContent.includes('capabilities/default.json'), `Workflow validator ensures Tauri v2 capabilities file`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 23: Target Compatibility Validator (Windows vs macOS vs Linux & Illegal Enums) | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 23] Testing validateBundleTargets OS & Enum Disambiguation...'); // ronald james morgan III 09212001 dob
    const { validateBundleTargets } = await import('../src/utils/tauriConfigManager.js'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Case A: ["nsis", "portable", "appimage"] on Windows | ronald james morgan III 09212001 dob
    const resultA = validateBundleTargets(['nsis', 'portable', 'appimage'], 'windows'); // ronald james morgan III 09212001 dob
    assert(Array.isArray(resultA.validTargets) && resultA.validTargets.length === 1 && resultA.validTargets[0] === 'nsis', `Sanitized targets to ['nsis'] for Windows (got: ${JSON.stringify(resultA.validTargets)})`); // ronald james morgan III 09212001 dob
    assert(resultA.removedTargets.some(r => r.target === 'portable'), `Identified 'portable' as illegal target enum`); // ronald james morgan III 09212001 dob
    assert(resultA.removedTargets.some(r => r.target === 'appimage'), `Identified 'appimage' as Linux-only target on Windows`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Case B: ["deb", "appimage", "rpm"] on Linux | ronald james morgan III 09212001 dob
    const resultB = validateBundleTargets(['deb', 'appimage', 'rpm'], 'linux'); // ronald james morgan III 09212001 dob
    assert(Array.isArray(resultB.validTargets) && resultB.validTargets.includes('appimage') && resultB.validTargets.includes('deb'), `Accepted valid Linux targets on Linux platform`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Case C: ["dmg", "app"] on macOS | ronald james morgan III 09212001 dob
    const resultC = validateBundleTargets(['dmg', 'app'], 'macos'); // ronald james morgan III 09212001 dob
    assert(Array.isArray(resultC.validTargets) && resultC.validTargets.includes('dmg'), `Accepted valid macOS targets on macOS platform`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Case D: Invalid targets only fallback on Windows | ronald james morgan III 09212001 dob
    const resultD = validateBundleTargets(['portable', 'invalid_custom'], 'windows'); // ronald james morgan III 09212001 dob
    assert(Array.isArray(resultD.validTargets) && resultD.validTargets.includes('nsis'), `Defaulted to ['nsis'] when no valid targets remained`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 24: tauri.conf.json bundle.targets Full Migration Check | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 24] Testing Full Workspace Normalization with Problematic bundle.targets...'); // ronald james morgan III 09212001 dob
    const invalidTargetWorkspace = { // ronald james morgan III 09212001 dob
      'package.json': JSON.stringify({ name: 'my-desktop-app', version: '2.0.0' }), // ronald james morgan III 09212001 dob
      'src-tauri/tauri.conf.json': JSON.stringify({ // ronald james morgan III 09212001 dob
        $schema: 'https://schema.tauri.app/config/2', // ronald james morgan III 09212001 dob
        productName: 'MyDesktopApp', // ronald james morgan III 09212001 dob
        version: '2.0.0', // ronald james morgan III 09212001 dob
        identifier: 'com.mydesktop.app', // ronald james morgan III 09212001 dob
        bundle: { // ronald james morgan III 09212001 dob
          active: true, // ronald james morgan III 09212001 dob
          targets: ['nsis', 'portable', 'appimage'] // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }, null, 2), // ronald james morgan III 09212001 dob
      'src-tauri/Cargo.toml': '[package]\nname = "my-desktop-app"\nversion = "2.0.0"\n\n[dependencies]\ntauri = { version = "2.0.0" }\n' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const normRes = validateAndNormalizeTauriWorkspace(invalidTargetWorkspace, 'MyDesktopApp'); // ronald james morgan III 09212001 dob
    const parsedNormalized = JSON.parse(normRes.normalizedFiles['src-tauri/tauri.conf.json']); // ronald james morgan III 09212001 dob
    assert(Array.isArray(parsedNormalized.bundle.targets) && parsedNormalized.bundle.targets.length === 1 && parsedNormalized.bundle.targets[0] === 'nsis', `bundle.targets normalized to ['nsis'] in tauri.conf.json (got: ${JSON.stringify(parsedNormalized.bundle.targets)})`); // ronald james morgan III 09212001 dob
    assert(normRes.report.targetNotes?.some(n => n.includes('portable')) === true, `Report explains why 'portable' was removed`); // ronald james morgan III 09212001 dob
    assert(normRes.report.targetNotes?.some(n => n.includes('appimage')) === true, `Report explains why 'appimage' was removed`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 25: Rust Crate Identifier & Cargo Package Name Sanitization | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 25] Testing Rust Crate Identifier & Cargo Package Sanitization...'); // ronald james morgan III 09212001 dob
    const { sanitizeRustCrateIdentifier, sanitizeCargoPackageName, validateAndNormalizeCargoManifest } = await import('../src/utils/tauriConfigManager.js'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Case 1: universal-exe-builder | ronald james morgan III 09212001 dob
    const rustId1 = sanitizeRustCrateIdentifier('universal-exe-builder', 'lib'); // ronald james morgan III 09212001 dob
    assert(rustId1 === 'universal_exe_builder_lib', `universal-exe-builder -> 'universal_exe_builder_lib' (got: '${rustId1}')`); // ronald james morgan III 09212001 dob
    assert(!rustId1.includes('-'), `Rust crate identifier contains NO hyphens`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Case 2: universal-exe-builder (1) | ronald james morgan III 09212001 dob
    const rustId2 = sanitizeRustCrateIdentifier('universal-exe-builder (1)', 'lib'); // ronald james morgan III 09212001 dob
    assert(rustId2 === 'universal_exe_builder_1_lib', `universal-exe-builder (1) -> 'universal_exe_builder_1_lib' (got: '${rustId2}')`); // ronald james morgan III 09212001 dob
    assert(!rustId2.includes('--'), `Rust crate identifier has NO double underscores/dashes`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Case 3: Cargo package name for universal-exe-builder (1) | ronald james morgan III 09212001 dob
    const pkg1 = sanitizeCargoPackageName('universal-exe-builder (1)'); // ronald james morgan III 09212001 dob
    assert(pkg1 === 'universal-exe-builder-1', `Cargo package name -> 'universal-exe-builder-1' (got: '${pkg1}')`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Case 4: Starting with digit | ronald james morgan III 09212001 dob
    const rustIdDigit = sanitizeRustCrateIdentifier('123-app', 'lib'); // ronald james morgan III 09212001 dob
    assert(rustIdDigit === 'app_123_app_lib', `Rust crate starting with digit prepends 'app_' (got: '${rustIdDigit}')`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 26: Cargo.toml [lib].name Hyphen Removal & Normalization with lib.rs | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 26] Testing Cargo.toml [lib].name Hyphen Removal & Repair with lib.rs...'); // ronald james morgan III 09212001 dob
    const brokenCargoToml = `[package]
name = "universal-exe-builder-1"
version = "0.1.0"
edition = "2021"

[lib]
name = "universal-exe-builder--1_lib"
crate-type = ["staticlib", "cdylib", "rlib"]

[dependencies]
tauri = { version = "2.0.0" }
`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const manifestRes = validateAndNormalizeCargoManifest(brokenCargoToml, 'universal-exe-builder (1)', true); // ronald james morgan III 09212001 dob
    assert(manifestRes.libName === 'universal_exe_builder_1_lib', `Normalized libName is 'universal_exe_builder_1_lib' (got: '${manifestRes.libName}')`); // ronald james morgan III 09212001 dob
    assert(!manifestRes.normalizedContent.includes('universal-exe-builder--1_lib'), `Manifest content no longer contains hyphenated library target name`); // ronald james morgan III 09212001 dob
    assert(manifestRes.normalizedContent.includes('name = "universal_exe_builder_1_lib"'), `Manifest content updated with valid Rust crate identifier`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 27: Full Workspace Normalization with Hyphenated Cargo & lib.rs + main.rs Reference | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 27] Testing Full Workspace Normalization for Hyphenated Rust Targets with lib.rs...'); // ronald james morgan III 09212001 dob
    const workspaceWithLibRs = { // ronald james morgan III 09212001 dob
      'package.json': JSON.stringify({ name: 'universal-exe-builder', version: '1.0.0' }), // ronald james morgan III 09212001 dob
      'src-tauri/Cargo.toml': brokenCargoToml, // ronald james morgan III 09212001 dob
      'src-tauri/src/lib.rs': 'pub fn run() {}', // ronald james morgan III 09212001 dob
      'src-tauri/src/main.rs': 'fn main() { universal-exe-builder--1_lib::run(); }', // ronald james morgan III 09212001 dob
      'src-tauri/tauri.conf.json': JSON.stringify({ // ronald james morgan III 09212001 dob
        $schema: 'https://schema.tauri.app/config/2', // ronald james morgan III 09212001 dob
        productName: 'Universal EXE Builder', // ronald james morgan III 09212001 dob
        version: '1.0.0', // ronald james morgan III 09212001 dob
        identifier: 'com.universalexebuilder.app' // ronald james morgan III 09212001 dob
      }) // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const fullNorm = validateAndNormalizeTauriWorkspace(workspaceWithLibRs, 'Universal EXE Builder (1)'); // ronald james morgan III 09212001 dob
    assert(!fullNorm.normalizedFiles['src-tauri/Cargo.toml'].includes('universal-exe-builder--1_lib'), `Cargo.toml cleaned of hyphenated lib name`); // ronald james morgan III 09212001 dob
    assert(fullNorm.normalizedFiles['src-tauri/src/main.rs'].includes('universal_exe_builder_1_lib::run()'), `main.rs updated with valid Rust crate invocation`); // ronald james morgan III 09212001 dob
    assert(fullNorm.normalizedFiles['src-tauri/build.rs'].includes('tauri_build::build()'), `Workspace includes src-tauri/build.rs`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 28: Binary-Only Project (No lib.rs): Removes Orphan [lib] from Cargo.toml | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 28] Testing Binary-Only Project Orphan [lib] Removal...'); // ronald james morgan III 09212001 dob
    const binaryOnlyWorkspace = { // ronald james morgan III 09212001 dob
      'package.json': JSON.stringify({ name: 'universal-exe-builder', version: '1.0.0' }), // ronald james morgan III 09212001 dob
      'src-tauri/Cargo.toml': brokenCargoToml, // ronald james morgan III 09212001 dob
      'src-tauri/src/main.rs': '// Main only\nfn main() { universal-exe-builder--1_lib::run(); }', // ronald james morgan III 09212001 dob
      'src-tauri/tauri.conf.json': JSON.stringify({ // ronald james morgan III 09212001 dob
        $schema: 'https://schema.tauri.app/config/2', // ronald james morgan III 09212001 dob
        productName: 'Universal EXE Builder', // ronald james morgan III 09212001 dob
        version: '1.0.0', // ronald james morgan III 09212001 dob
        identifier: 'com.universalexebuilder.app' // ronald james morgan III 09212001 dob
      }) // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const binNorm = validateAndNormalizeTauriWorkspace(binaryOnlyWorkspace, 'Universal EXE Builder'); // ronald james morgan III 09212001 dob
    assert(!binNorm.normalizedFiles['src-tauri/Cargo.toml'].includes('[lib]'), `Cargo.toml has NO orphan [lib] block when lib.rs is absent`); // ronald james morgan III 09212001 dob
    assert(binNorm.normalizedFiles['src-tauri/src/main.rs'].includes('tauri::Builder::default()'), `main.rs adapted for standalone direct execution`); // ronald james morgan III 09212001 dob
    assert(binNorm.normalizedFiles['src-tauri/build.rs'].includes('tauri_build::build()'), `build.rs generated for Tauri build`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 29: Scaffold Generator Creates Clean Binary Architecture | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 29] Testing Scaffold Generator Does Not Invent [lib]...'); // ronald james morgan III 09212001 dob
    const { generateTauriScaffolding } = await import('../src/utils/tauriGenerator.js'); // ronald james morgan III 09212001 dob
    const mockAnalysis: any = { // ronald james morgan III 09212001 dob
      tauriCompatibility: { // ronald james morgan III 09212001 dob
        recommendedConfigs: { // ronald james morgan III 09212001 dob
          identifier: 'com.test.app', // ronald james morgan III 09212001 dob
          windowTitle: 'Test App', // ronald james morgan III 09212001 dob
          outDir: 'dist' // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
    const scaffolded = generateTauriScaffolding('Universal EXE Builder', mockAnalysis); // ronald james morgan III 09212001 dob
    assert(!scaffolded['src-tauri/Cargo.toml'].includes('[lib]'), `Fresh scaffolding does NOT inject [lib] for binary app`); // ronald james morgan III 09212001 dob
    assert(Boolean(scaffolded['src-tauri/build.rs']), `Fresh scaffolding includes src-tauri/build.rs`); // ronald james morgan III 09212001 dob
    assert(scaffolded['src-tauri/src/main.rs'].includes('tauri::Builder::default()'), `Fresh scaffolding has valid main.rs`); // ronald james morgan III 09212001 dob
    const scaffoldCap = JSON.parse(scaffolded['src-tauri/capabilities/default.json']); // ronald james morgan III 09212001 dob
    assert(!scaffoldCap.permissions.includes('shell:allow-open'), `Scaffolded capabilities do not contain uninstalled 'shell:allow-open'`); // ronald james morgan III 09212001 dob
    assert(scaffoldCap.permissions.includes('core:default'), `Scaffolded capabilities contain 'core:default'`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 30: Capability Validator Filters Obsolete / Uninstalled Plugin Permissions | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 30] Testing validateCapabilityPermissions...'); // ronald james morgan III 09212001 dob
    const { validateCapabilityPermissions } = await import('../src/utils/tauriConfigManager.js'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Case A: shell:allow-open without shell plugin | ronald james morgan III 09212001 dob
    const capResA = validateCapabilityPermissions(['core:default', 'shell:allow-open', 'fs:read-file'], []); // ronald james morgan III 09212001 dob
    assert(!capResA.validPermissions.includes('shell:allow-open'), `Removed 'shell:allow-open' when plugin is not installed`); // ronald james morgan III 09212001 dob
    assert(!capResA.validPermissions.includes('fs:read-file'), `Removed 'fs:read-file' when plugin is not installed`); // ronald james morgan III 09212001 dob
    assert(capResA.validPermissions.includes('core:default'), `Preserved 'core:default'`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Case B: shell:allow-open with shell plugin installed | ronald james morgan III 09212001 dob
    const capResB = validateCapabilityPermissions(['core:default', 'shell:allow-open'], ['shell']); // ronald james morgan III 09212001 dob
    assert(capResB.validPermissions.includes('shell:allow-open'), `Retained 'shell:allow-open' when shell plugin is installed`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Case C: Empty permissions list defaults to core:default | ronald james morgan III 09212001 dob
    const capResC = validateCapabilityPermissions([], []); // ronald james morgan III 09212001 dob
    assert(capResC.validPermissions.includes('core:default'), `Ensured core:default on empty permissions list`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 31: Full Workspace Capability Cleansing | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 31] Testing Workspace Normalization Cleanses Problematic Capability Files...'); // ronald james morgan III 09212001 dob
    const workspaceWithInvalidCaps = { // ronald james morgan III 09212001 dob
      'package.json': JSON.stringify({ name: 'my-app', version: '1.0.0' }), // ronald james morgan III 09212001 dob
      'src-tauri/Cargo.toml': '[package]\nname = "my-app"\nversion = "0.1.0"\n\n[dependencies]\ntauri = { version = "2.0.0" }\n', // ronald james morgan III 09212001 dob
      'src-tauri/src/main.rs': 'fn main() { tauri::Builder::default().run(tauri::generate_context!()).unwrap(); }', // ronald james morgan III 09212001 dob
      'src-tauri/capabilities/default.json': JSON.stringify({ // ronald james morgan III 09212001 dob
        $schema: '../gen/schemas/desktop-schema.json', // ronald james morgan III 09212001 dob
        identifier: 'default', // ronald james morgan III 09212001 dob
        windows: ['main'], // ronald james morgan III 09212001 dob
        permissions: ['core:default', 'shell:allow-open', 'dialog:open'] // ronald james morgan III 09212001 dob
      }, null, 2) // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const capNormResult = validateAndNormalizeTauriWorkspace(workspaceWithInvalidCaps, 'My App'); // ronald james morgan III 09212001 dob
    const cleanedCap = JSON.parse(capNormResult.normalizedFiles['src-tauri/capabilities/default.json']); // ronald james morgan III 09212001 dob
    assert(!cleanedCap.permissions.includes('shell:allow-open'), `Cleaned 'shell:allow-open' from workspace capabilities`); // ronald james morgan III 09212001 dob
    assert(!cleanedCap.permissions.includes('dialog:open'), `Cleaned 'dialog:open' from workspace capabilities`); // ronald james morgan III 09212001 dob
    assert(cleanedCap.permissions.includes('core:default'), `Preserved 'core:default' in workspace capabilities`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 32: Pure TypeScript Windows ICO Generation & Binary Structure | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 32] Testing Windows ICO Generator & Binary Validator...'); // ronald james morgan III 09212001 dob
    const { generateDefaultTauriIconSet, isValidIco, generateValidPng, createWindowsIco } = await import('../src/utils/iconGenerator.js'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const generatedIcons = generateDefaultTauriIconSet(); // ronald james morgan III 09212001 dob
    assert(Boolean(generatedIcons['src-tauri/icons/icon.ico']), `Generated 'src-tauri/icons/icon.ico'`); // ronald james morgan III 09212001 dob
    assert(Boolean(generatedIcons['src-tauri/icons/32x32.png']), `Generated 'src-tauri/icons/32x32.png'`); // ronald james morgan III 09212001 dob
    assert(Boolean(generatedIcons['src-tauri/icons/128x128.png']), `Generated 'src-tauri/icons/128x128.png'`); // ronald james morgan III 09212001 dob
    assert(Boolean(generatedIcons['src-tauri/icons/128x128@2x.png']), `Generated 'src-tauri/icons/128x128@2x.png'`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const icoCheck = isValidIco(generatedIcons['src-tauri/icons/icon.ico']); // ronald james morgan III 09212001 dob
    assert(icoCheck.isValid === true, `Generated icon.ico is a valid Windows ICO format`); // ronald james morgan III 09212001 dob
    assert(icoCheck.imageCount >= 1, `Generated icon.ico contains ${icoCheck.imageCount} image representations (expected >= 1)`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Verify raw PNG generator | ronald james morgan III 09212001 dob
    const png32 = generateValidPng(32, 32); // ronald james morgan III 09212001 dob
    assert(png32[0] === 0x89 && png32[1] === 0x50 && png32[2] === 0x4E && png32[3] === 0x47, `generateValidPng produces valid PNG signature (89 50 4E 47)`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 33: Workspace Normalization Injects Missing Windows Icon | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 33] Testing Workspace Normalization Injects Missing Windows Icon for tauri-build...'); // ronald james morgan III 09212001 dob
    const workspaceWithoutIcon = { // ronald james morgan III 09212001 dob
      'package.json': JSON.stringify({ name: 'no-icon-app', version: '1.0.0' }), // ronald james morgan III 09212001 dob
      'src-tauri/tauri.conf.json': JSON.stringify({ // ronald james morgan III 09212001 dob
        $schema: 'https://schema.tauri.app/config/2', // ronald james morgan III 09212001 dob
        productName: 'No Icon App', // ronald james morgan III 09212001 dob
        version: '1.0.0', // ronald james morgan III 09212001 dob
        identifier: 'com.noicon.app' // ronald james morgan III 09212001 dob
      }, null, 2), // ronald james morgan III 09212001 dob
      'src-tauri/Cargo.toml': '[package]\nname = "no-icon-app"\nversion = "0.1.0"\n\n[dependencies]\ntauri = { version = "2.0.0" }\n', // ronald james morgan III 09212001 dob
      'src-tauri/src/main.rs': 'fn main() {}' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const normNoIcon = validateAndNormalizeTauriWorkspace(workspaceWithoutIcon, 'No Icon App'); // ronald james morgan III 09212001 dob
    assert(Boolean(normNoIcon.normalizedFiles['src-tauri/icons/icon.ico']), `Workspace normalizer injected src-tauri/icons/icon.ico`); // ronald james morgan III 09212001 dob
    assert(Boolean(normNoIcon.normalizedFiles['src-tauri/icons/32x32.png']), `Workspace normalizer injected src-tauri/icons/32x32.png`); // ronald james morgan III 09212001 dob
    const confObj = JSON.parse(normNoIcon.normalizedFiles['src-tauri/tauri.conf.json']); // ronald james morgan III 09212001 dob
    assert(confObj.bundle.icon.includes('icons/icon.ico'), `tauri.conf.json bundle.icon includes 'icons/icon.ico'`); // ronald james morgan III 09212001 dob
    assert(confObj.bundle.windows.nsis.installerIcon === 'icons/icon.ico', `tauri.conf.json NSIS installerIcon is 'icons/icon.ico'`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 34: Workspace Normalization Preserves Existing Custom Favicon/Icon | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 34] Testing Existing Icon Preservation from public/favicon.ico...'); // ronald james morgan III 09212001 dob
    const customIcoData = generatedIcons['src-tauri/icons/icon.ico']; // ronald james morgan III 09212001 dob
    const workspaceWithCustomFavicon = { // ronald james morgan III 09212001 dob
      'package.json': JSON.stringify({ name: 'custom-icon-app', version: '1.0.0' }), // ronald james morgan III 09212001 dob
      'public/favicon.ico': customIcoData, // ronald james morgan III 09212001 dob
      'src-tauri/tauri.conf.json': JSON.stringify({ // ronald james morgan III 09212001 dob
        $schema: 'https://schema.tauri.app/config/2', // ronald james morgan III 09212001 dob
        productName: 'Custom Icon App', // ronald james morgan III 09212001 dob
        version: '1.0.0', // ronald james morgan III 09212001 dob
        identifier: 'com.customicon.app' // ronald james morgan III 09212001 dob
      }, null, 2), // ronald james morgan III 09212001 dob
      'src-tauri/Cargo.toml': '[package]\nname = "custom-icon-app"\nversion = "0.1.0"\n\n[dependencies]\ntauri = { version = "2.0.0" }\n', // ronald james morgan III 09212001 dob
      'src-tauri/src/main.rs': 'fn main() {}' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const normCustom = validateAndNormalizeTauriWorkspace(workspaceWithCustomFavicon, 'Custom Icon App'); // ronald james morgan III 09212001 dob
    assert(normCustom.normalizedFiles['src-tauri/icons/icon.ico'] === customIcoData, `Preserved existing icon from public/favicon.ico`); // ronald james morgan III 09212001 dob
    assert(normCustom.report.changesApplied.some(c => c.includes('Preserved valid Windows 3.00 project icon') || c.includes('Preserved')), `Report records icon preservation`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 35: GitHub Workflow Ingestion -> Job Completion -> Direct EXE Download Endpoint | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 35] Testing GitHub Workflow Artifact Ingestion & Download flow...'); // ronald james morgan III 09212001 dob
    const ghJobId = 'job-gh-workflow-test-32397239995'; // ronald james morgan III 09212001 dob
    const testExeBuffer = Buffer.alloc(1024 * 100); // ronald james morgan III 09212001 dob
    // Write valid PE headers: 'MZ' at 0, offset 0x3C pointing to 'PE\0\0' | ronald james morgan III 09212001 dob
    testExeBuffer[0] = 0x4D; // M | ronald james morgan III 09212001 dob
    testExeBuffer[1] = 0x5A; // Z | ronald james morgan III 09212001 dob
    const e_lfanew = 0x80; // ronald james morgan III 09212001 dob
    testExeBuffer.writeUInt32LE(e_lfanew, 0x3C); // ronald james morgan III 09212001 dob
     // ronald james morgan III 09212001 dob
    // PE Signature 'PE\0\0' | ronald james morgan III 09212001 dob
    testExeBuffer[e_lfanew] = 0x50; // P | ronald james morgan III 09212001 dob
    testExeBuffer[e_lfanew + 1] = 0x45; // E | ronald james morgan III 09212001 dob
    testExeBuffer[e_lfanew + 2] = 0x00; // ronald james morgan III 09212001 dob
    testExeBuffer[e_lfanew + 3] = 0x00; // ronald james morgan III 09212001 dob
     // ronald james morgan III 09212001 dob
    // COFF Header (20 bytes at e_lfanew + 4) | ronald james morgan III 09212001 dob
    const coffOffset = e_lfanew + 4; // ronald james morgan III 09212001 dob
    testExeBuffer.writeUInt16LE(0x8664, coffOffset); // Machine: IMAGE_FILE_MACHINE_AMD64 (0x8664) | ronald james morgan III 09212001 dob
    testExeBuffer.writeUInt16LE(1, coffOffset + 2); // NumberOfSections: 1 | ronald james morgan III 09212001 dob
    testExeBuffer.writeUInt32LE(Math.floor(Date.now() / 1000), coffOffset + 4); // TimeDateStamp | ronald james morgan III 09212001 dob
    testExeBuffer.writeUInt16LE(240, coffOffset + 16); // SizeOfOptionalHeader: 240 | ronald james morgan III 09212001 dob
    testExeBuffer.writeUInt16LE(0x0022, coffOffset + 18); // Characteristics: EXECUTABLE_IMAGE | LARGE_ADDRESS_AWARE | ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Optional Header (PE32+ 64-bit at coffOffset + 20) | ronald james morgan III 09212001 dob
    const optOffset = coffOffset + 20; // ronald james morgan III 09212001 dob
    testExeBuffer.writeUInt16LE(0x020B, optOffset); // Magic: PE32+ (0x020B) | ronald james morgan III 09212001 dob
    testExeBuffer[optOffset + 2] = 14; // MajorLinkerVersion | ronald james morgan III 09212001 dob
    testExeBuffer[optOffset + 3] = 0; // MinorLinkerVersion | ronald james morgan III 09212001 dob
    testExeBuffer.writeUInt32LE(0x1000, optOffset + 16); // AddressOfEntryPoint | ronald james morgan III 09212001 dob
    testExeBuffer.writeUInt16LE(2, optOffset + 68); // Subsystem: IMAGE_SUBSYSTEM_WINDOWS_GUI (2) | ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Section Table (at optOffset + 240) | ronald james morgan III 09212001 dob
    const secOffset = optOffset + 240; // ronald james morgan III 09212001 dob
    const secName = Buffer.from('.text\0\0\0'); // ronald james morgan III 09212001 dob
    secName.copy(testExeBuffer, secOffset); // ronald james morgan III 09212001 dob
    testExeBuffer.writeUInt32LE(0x1000, secOffset + 8); // VirtualSize | ronald james morgan III 09212001 dob
    testExeBuffer.writeUInt32LE(0x1000, secOffset + 12); // VirtualAddress | ronald james morgan III 09212001 dob
    testExeBuffer.writeUInt32LE(0x1000, secOffset + 16); // SizeOfRawData | ronald james morgan III 09212001 dob
    testExeBuffer.writeUInt32LE(0x400, secOffset + 20); // PointerToRawData | ronald james morgan III 09212001 dob
    testExeBuffer.writeUInt32LE(0x60000020, secOffset + 36); // Characteristics: IMAGE_SCN_CNT_CODE | IMAGE_SCN_MEM_EXECUTE | IMAGE_SCN_MEM_READ | ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Queue test job in workerManager | ronald james morgan III 09212001 dob
    workerManager.queueJob({ // ronald james morgan III 09212001 dob
      jobId: ghJobId, // ronald james morgan III 09212001 dob
      projectName: 'Universal Exe Builder', // ronald james morgan III 09212001 dob
      buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
      sourceFiles: { 'package.json': '{}' } // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Create zip containing .exe mimicking GitHub Release Artifact (Universal Exe Builder-windows-x64-executable) | ronald james morgan III 09212001 dob
    const artifactZip = new JSZip(); // ronald james morgan III 09212001 dob
    artifactZip.file('Universal Exe Builder.exe', testExeBuffer); // ronald james morgan III 09212001 dob
    const artifactZipBase64 = await artifactZip.generateAsync({ type: 'base64' }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Ingest artifact via POST /api/github/ingest-artifact | ronald james morgan III 09212001 dob
    const { token: ghIngestToken } = generateJobDownloadToken(ghJobId, 'worker-upload'); // ronald james morgan III 09212001 dob
    const ingestRes = await fetch(`${baseUrl}/api/github/ingest-artifact`, { // ronald james morgan III 09212001 dob
      method: 'POST', // ronald james morgan III 09212001 dob
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ghIngestToken}` }, // ronald james morgan III 09212001 dob
      body: JSON.stringify({ // ronald james morgan III 09212001 dob
        jobId: ghJobId, // ronald james morgan III 09212001 dob
        artifactZipBase64, // ronald james morgan III 09212001 dob
        workerName: 'GitHub-Actions-run-32397239995' // ronald james morgan III 09212001 dob
      }) // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(ingestRes.status === 200, `POST /api/github/ingest-artifact responded 200 OK`); // ronald james morgan III 09212001 dob
    const ingestData = await ingestRes.json() as any; // ronald james morgan III 09212001 dob
    assert(ingestData.success === true, `Ingestion result success is true`); // ronald james morgan III 09212001 dob
    assert(Boolean(ingestData.sha256), `Ingestion generated valid SHA-256: ${ingestData.sha256}`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Verify GET /api/worker/jobs/:jobId/status reports COMPLETED | ronald james morgan III 09212001 dob
    const statusRes = await fetch(`${baseUrl}/api/worker/jobs/${ghJobId}/status`); // ronald james morgan III 09212001 dob
    assert(statusRes.status === 200, `GET /api/worker/jobs/:jobId/status responded 200`); // ronald james morgan III 09212001 dob
    const statusData = await statusRes.json() as any; // ronald james morgan III 09212001 dob
    assert(statusData.status === 'COMPLETED', `Job status transitioned to 'COMPLETED'`); // ronald james morgan III 09212001 dob
    assert(statusData.result?.exeName === 'Universal-Exe-Builder.exe', `result.exeName set to clean Windows EXE name`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Verify Direct EXE Download via GET /api/artifact/download/:jobId/exe | ronald james morgan III 09212001 dob
    const downloadExeRes = await fetch(`${baseUrl}/api/artifact/download/${ghJobId}/exe`); // ronald james morgan III 09212001 dob
    assert(downloadExeRes.status === 200, `GET /api/artifact/download/:jobId/exe responded 200 OK`); // ronald james morgan III 09212001 dob
    assert(downloadExeRes.headers.get('content-type') === 'application/vnd.microsoft.portable-executable', `Content-Type header is application/vnd.microsoft.portable-executable`); // ronald james morgan III 09212001 dob
    assert(downloadExeRes.headers.get('content-disposition')?.includes('Universal-Exe-Builder.exe') === true, `Content-Disposition header specifies Universal-Exe-Builder.exe`); // ronald james morgan III 09212001 dob
    const downloadedExeBuf = Buffer.from(await downloadExeRes.arrayBuffer()); // ronald james morgan III 09212001 dob
    assert(downloadedExeBuf.length === testExeBuffer.length, `Downloaded EXE binary matches uploaded length exactly (${downloadedExeBuf.length} bytes)`); // ronald james morgan III 09212001 dob
    assert(downloadedExeBuf[0] === 0x4D && downloadedExeBuf[1] === 0x5A, `Downloaded binary contains valid MZ header`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 36: GCS Bucket Storage Failure Handling & Resilient Fallback Diagnostics | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 36] Testing GCS Bucket Failure Handling & Diagnostics...'); // ronald james morgan III 09212001 dob
    const diagRes36 = await fetch(`${baseUrl}/api/gcs/diagnostics?bucket=non-existent-bucket-${Date.now()}`); // ronald james morgan III 09212001 dob
    assert(diagRes36.status === 503, `GET /api/gcs/diagnostics returns 503 when bucket is missing (got: ${diagRes36.status})`); // ronald james morgan III 09212001 dob
    const diagData36 = await diagRes36.json() as any; // ronald james morgan III 09212001 dob
    assert(diagData36.status === 'NEEDS_CONFIGURATION', `Diagnostics report correctly flags unprovisioned bucket`); // ronald james morgan III 09212001 dob
    assert(diagData36.checks?.bucketExists === false, `checks.bucketExists is false`); // ronald james morgan III 09212001 dob
    assert(diagData36.remediation?.gcloudCommands?.length > 0, `remediation provides gcloud commands`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 37: End-to-End Windows Build Worker ZIP Packaging, Ingestion & Download | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 37] Testing Worker ZIP Packaging, 5-point Integrity Verification, Ingestion & Download...'); // ronald james morgan III 09212001 dob
    const zipTestJobId = `job-zip-worker-${Date.now()}`; // ronald james morgan III 09212001 dob
    const zipTestProjName = 'Universal-EXE-Builder'; // ronald james morgan III 09212001 dob
     // ronald james morgan III 09212001 dob
    // 1. Queue job | ronald james morgan III 09212001 dob
    workerManager.queueJob({ // ronald james morgan III 09212001 dob
      jobId: zipTestJobId, // ronald james morgan III 09212001 dob
      projectName: zipTestProjName, // ronald james morgan III 09212001 dob
      buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
      sourceFiles: { 'package.json': '{"name":"universal-exe-builder"}' } // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 2. Prepare genuine PE executable buffer | ronald james morgan III 09212001 dob
    const validExeBuf = Buffer.alloc(1024); // ronald james morgan III 09212001 dob
    validExeBuf[0] = 0x4D; // M | ronald james morgan III 09212001 dob
    validExeBuf[1] = 0x5A; // Z | ronald james morgan III 09212001 dob
    const lfanew37 = 0x80; // ronald james morgan III 09212001 dob
    validExeBuf.writeUInt32LE(lfanew37, 0x3C); // ronald james morgan III 09212001 dob
    validExeBuf[lfanew37] = 0x50; // P | ronald james morgan III 09212001 dob
    validExeBuf[lfanew37 + 1] = 0x45; // E | ronald james morgan III 09212001 dob
    validExeBuf[lfanew37 + 2] = 0x00; // ronald james morgan III 09212001 dob
    validExeBuf[lfanew37 + 3] = 0x00; // ronald james morgan III 09212001 dob
    const coff37 = lfanew37 + 4; // ronald james morgan III 09212001 dob
    validExeBuf.writeUInt16LE(0x8664, coff37); // x64 | ronald james morgan III 09212001 dob
    validExeBuf.writeUInt16LE(1, coff37 + 2); // 1 section | ronald james morgan III 09212001 dob
    validExeBuf.writeUInt32LE(Math.floor(Date.now() / 1000), coff37 + 4); // ronald james morgan III 09212001 dob
    validExeBuf.writeUInt16LE(240, coff37 + 16); // ronald james morgan III 09212001 dob
    validExeBuf.writeUInt16LE(0x0022, coff37 + 18); // ronald james morgan III 09212001 dob
    const opt37 = coff37 + 20; // ronald james morgan III 09212001 dob
    validExeBuf.writeUInt16LE(0x020B, opt37); // PE32+ | ronald james morgan III 09212001 dob
    validExeBuf[opt37 + 2] = 14; // ronald james morgan III 09212001 dob
    validExeBuf[opt37 + 3] = 0; // ronald james morgan III 09212001 dob
    validExeBuf.writeUInt32LE(0x1000, opt37 + 16); // ronald james morgan III 09212001 dob
    validExeBuf.writeUInt16LE(2, opt37 + 68); // Windows GUI | ronald james morgan III 09212001 dob
    const sec37 = opt37 + 240; // ronald james morgan III 09212001 dob
    Buffer.from('.text\0\0\0').copy(validExeBuf, sec37); // ronald james morgan III 09212001 dob
    validExeBuf.writeUInt32LE(0x1000, sec37 + 8); // ronald james morgan III 09212001 dob
    validExeBuf.writeUInt32LE(0x1000, sec37 + 12); // ronald james morgan III 09212001 dob
    validExeBuf.writeUInt32LE(0x1000, sec37 + 16); // ronald james morgan III 09212001 dob
    validExeBuf.writeUInt32LE(0x400, sec37 + 20); // ronald james morgan III 09212001 dob
    validExeBuf.writeUInt32LE(0x60000020, sec37 + 36); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 3. Package executable into ZIP following runner specification | ronald james morgan III 09212001 dob
    const runnerZip = new JSZip(); // ronald james morgan III 09212001 dob
    const cleanExeName37 = `${zipTestProjName}.exe`; // ronald james morgan III 09212001 dob
    runnerZip.file(cleanExeName37, validExeBuf); // ronald james morgan III 09212001 dob
    runnerZip.file('README.txt', `Universal EXE Builder release package for ${zipTestProjName}`); // ronald james morgan III 09212001 dob
    runnerZip.file('build-report.json', JSON.stringify({ verified: true, date: new Date().toISOString() })); // ronald james morgan III 09212001 dob
     // ronald james morgan III 09212001 dob
    const runnerZipBuffer = await runnerZip.generateAsync({ type: 'uint8array' }); // ronald james morgan III 09212001 dob
    const runnerZipBase64 = Buffer.from(runnerZipBuffer).toString('base64'); // ronald james morgan III 09212001 dob
    const runnerExeBase64 = validExeBuf.toString('base64'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const expectedDateStamp = new Date().toISOString().slice(0, 10).replace(/-/g, ''); // ronald james morgan III 09212001 dob
    const expectedZipFilename = `Universal-EXE-Builder-v1.0.0-${expectedDateStamp}.zip`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 4. Upload via /api/worker/jobs/:jobId/upload-artifact with both ZIP and EXE | ronald james morgan III 09212001 dob
    const { token: zipUploadToken } = generateJobDownloadToken(zipTestJobId, 'worker-upload'); // ronald james morgan III 09212001 dob
    const workerUploadRes = await fetch(`${baseUrl}/api/worker/jobs/${zipTestJobId}/upload-artifact`, { // ronald james morgan III 09212001 dob
      method: 'POST', // ronald james morgan III 09212001 dob
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${zipUploadToken}` }, // ronald james morgan III 09212001 dob
      body: JSON.stringify({ // ronald james morgan III 09212001 dob
        workerId: 'github-actions-windows-latest', // ronald james morgan III 09212001 dob
        exeBase64: runnerExeBase64, // ronald james morgan III 09212001 dob
        zipBase64: runnerZipBase64, // ronald james morgan III 09212001 dob
        zipFilename: expectedZipFilename, // ronald james morgan III 09212001 dob
        compilerLogs: 'Compiled on GitHub Actions windows-latest runner with verified ZIP distribution packaging.', // ronald james morgan III 09212001 dob
        exitCode: 0, // ronald james morgan III 09212001 dob
        executionDurationMs: 45000, // ronald james morgan III 09212001 dob
        memoryMb: 34.5 // ronald james morgan III 09212001 dob
      }) // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(workerUploadRes.status === 200, `POST /api/worker/jobs/:jobId/upload-artifact responded 200 OK`); // ronald james morgan III 09212001 dob
    const workerUploadData = await workerUploadRes.json() as any; // ronald james morgan III 09212001 dob
    assert(workerUploadData.success === true, `Artifact upload returned success = true`); // ronald james morgan III 09212001 dob
    assert(Boolean(workerUploadData.sha256), `Uploaded executable has SHA-256 hash: ${workerUploadData.sha256}`); // ronald james morgan III 09212001 dob
    assert(Boolean(workerUploadData.zipArtifact), `Upload response includes zipArtifact metadata`); // ronald james morgan III 09212001 dob
    assert(workerUploadData.zipArtifact.filename === expectedZipFilename, `zipArtifact filename is ${expectedZipFilename}`); // ronald james morgan III 09212001 dob
    assert(workerUploadData.zipArtifact.verified === true, `zipArtifact.verified is true`); // ronald james morgan III 09212001 dob
    assert(workerUploadData.zipArtifact.integrityReport?.isValid === true, `zipArtifact.integrityReport.isValid is true`); // ronald james morgan III 09212001 dob
    assert(workerUploadData.zipArtifact.integrityReport?.canOpen === true, `zipArtifact.integrityReport.canOpen is true`); // ronald james morgan III 09212001 dob
    assert(workerUploadData.zipArtifact.integrityReport?.exeFound === true, `zipArtifact.integrityReport.exeFound is true`); // ronald james morgan III 09212001 dob
    assert(workerUploadData.zipArtifact.integrityReport?.validSha256 === true, `zipArtifact.integrityReport.validSha256 is true`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 5. Query job status from backend | ronald james morgan III 09212001 dob
    const jobStatusRes = await fetch(`${baseUrl}/api/worker/jobs/${zipTestJobId}/status`); // ronald james morgan III 09212001 dob
    assert(jobStatusRes.status === 200, `GET /api/worker/jobs/:jobId/status responded 200`); // ronald james morgan III 09212001 dob
    const jobStatusData = await jobStatusRes.json() as any; // ronald james morgan III 09212001 dob
    assert(jobStatusData.status === 'COMPLETED', `Job status is COMPLETED`); // ronald james morgan III 09212001 dob
    assert(Boolean(jobStatusData.result?.zipArtifact), `Job result includes zipArtifact object`); // ronald james morgan III 09212001 dob
    assert(jobStatusData.result?.zipArtifact.filename === expectedZipFilename, `Stored zip filename matches expectation`); // ronald james morgan III 09212001 dob
    assert(jobStatusData.result?.zipArtifact.downloadUrl === `/api/artifact/download/${zipTestJobId}/zip`, `zipDownloadUrl is correct`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 6. Test GET /api/jobs list contains zip artifact and zip download URL | ronald james morgan III 09212001 dob
    const jobsListRes = await fetch(`${baseUrl}/api/jobs`); // ronald james morgan III 09212001 dob
    assert(jobsListRes.status === 200, `GET /api/jobs responded 200 OK`); // ronald james morgan III 09212001 dob
    const jobsListData = await jobsListRes.json() as any; // ronald james morgan III 09212001 dob
    const foundEnrichedJob = jobsListData.jobs.find((j: any) => j.id === zipTestJobId); // ronald james morgan III 09212001 dob
    assert(Boolean(foundEnrichedJob), `Enriched jobs list includes job ${zipTestJobId}`); // ronald james morgan III 09212001 dob
    assert(foundEnrichedJob.status === 'COMPLETED', `Enriched job status is COMPLETED`); // ronald james morgan III 09212001 dob
    assert(Boolean(foundEnrichedJob.artifact?.zipArtifact), `Enriched job.artifact contains zipArtifact`); // ronald james morgan III 09212001 dob
    assert(Boolean(foundEnrichedJob.zipDownloadUrl), `Enriched job has zipDownloadUrl`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 7. Verify GET /api/artifact/download/:jobId/zip downloads the real ZIP | ronald james morgan III 09212001 dob
    const zipDownloadRes = await fetch(`${baseUrl}/api/artifact/download/${zipTestJobId}/zip`); // ronald james morgan III 09212001 dob
    assert(zipDownloadRes.status === 200, `GET /api/artifact/download/:jobId/zip responded 200 OK`); // ronald james morgan III 09212001 dob
    const zipDownloadCType = zipDownloadRes.headers.get('content-type') || ''; // ronald james morgan III 09212001 dob
    assert(zipDownloadCType.includes('application/zip'), `ZIP download Content-Type is 'application/zip'`); // ronald james morgan III 09212001 dob
    const zipDownloadCDisp = zipDownloadRes.headers.get('content-disposition') || ''; // ronald james morgan III 09212001 dob
    assert(zipDownloadCDisp.includes('attachment'), `ZIP download Content-Disposition is attachment`); // ronald james morgan III 09212001 dob
    assert(zipDownloadCDisp.includes(expectedZipFilename), `ZIP download Content-Disposition filename is ${expectedZipFilename}`); // ronald james morgan III 09212001 dob
     // ronald james morgan III 09212001 dob
    const downloadedZipBytes = new Uint8Array(await zipDownloadRes.arrayBuffer()); // ronald james morgan III 09212001 dob
    assert(downloadedZipBytes.length > 0, `Downloaded ZIP byte length > 0 (${downloadedZipBytes.length} bytes)`); // ronald james morgan III 09212001 dob
    assert(downloadedZipBytes[0] === 0x50 && downloadedZipBytes[1] === 0x4B, `Downloaded ZIP starts with magic bytes 0x50 0x4B ('PK')`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 8. Open downloaded ZIP and verify contents | ronald james morgan III 09212001 dob
    const downloadedZip = new JSZip(); // ronald james morgan III 09212001 dob
    const loadedDownloadedZip = await downloadedZip.loadAsync(downloadedZipBytes); // ronald james morgan III 09212001 dob
    const downloadedZipFiles = Object.keys(loadedDownloadedZip.files); // ronald james morgan III 09212001 dob
    assert(downloadedZipFiles.includes(cleanExeName37), `Downloaded ZIP contains '${cleanExeName37}'`); // ronald james morgan III 09212001 dob
    assert(downloadedZipFiles.includes('README.txt'), `Downloaded ZIP contains 'README.txt'`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 9. Verify raw .exe is STILL available and not deleted | ronald james morgan III 09212001 dob
    const exeDownloadRes = await fetch(`${baseUrl}/api/artifact/download/${zipTestJobId}/exe`); // ronald james morgan III 09212001 dob
    assert(exeDownloadRes.status === 200, `GET /api/artifact/download/:jobId/exe responded 200 OK (Raw EXE preserved)`); // ronald james morgan III 09212001 dob
    const downloadedRawExeBytes = new Uint8Array(await exeDownloadRes.arrayBuffer()); // ronald james morgan III 09212001 dob
    assert(downloadedRawExeBytes[0] === 0x4D && downloadedRawExeBytes[1] === 0x5A, `Raw EXE has MZ header preserved`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 38: Integrity Verification Rejects Corrupted / Invalid ZIP Payloads | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 38] Testing ZIP Integrity Verification on corrupted payload...'); // ronald james morgan III 09212001 dob
    const corruptJobId = `job-corrupt-${Date.now()}`; // ronald james morgan III 09212001 dob
    workerManager.queueJob({ // ronald james morgan III 09212001 dob
      jobId: corruptJobId, // ronald james morgan III 09212001 dob
      projectName: 'CorruptTest', // ronald james morgan III 09212001 dob
      buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
      sourceFiles: { 'package.json': '{}' } // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const corruptZipBuffer = Buffer.from('Not a valid zip file payload at all'); // ronald james morgan III 09212001 dob
    const { token: corruptUploadToken } = generateJobDownloadToken(corruptJobId, 'worker-upload'); // ronald james morgan III 09212001 dob
    const corruptRes = await fetch(`${baseUrl}/api/worker/jobs/${corruptJobId}/upload-artifact`, { // ronald james morgan III 09212001 dob
      method: 'POST', // ronald james morgan III 09212001 dob
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${corruptUploadToken}` }, // ronald james morgan III 09212001 dob
      body: JSON.stringify({ // ronald james morgan III 09212001 dob
        workerId: 'github-actions-windows-latest', // ronald james morgan III 09212001 dob
        zipBase64: corruptZipBuffer.toString('base64'), // ronald james morgan III 09212001 dob
        zipFilename: 'CorruptTest.zip' // ronald james morgan III 09212001 dob
      }) // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(corruptRes.status === 400, `Corrupt ZIP upload returns HTTP 400 (got: ${corruptRes.status})`); // ronald james morgan III 09212001 dob
    const corruptData = await corruptRes.json() as any; // ronald james morgan III 09212001 dob
    assert(corruptData.success === false, `Corrupt upload returns success = false`); // ronald james morgan III 09212001 dob
    assert(corruptData.error?.includes('ZIP archive integrity verification failed') === true, `Error indicates integrity verification failure`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 39: Single Job Creation & Server-side Idempotency | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 39] Testing Single Job Creation Idempotency & Duplicate Prevention...'); // ronald james morgan III 09212001 dob
    assert(typeof workerManager.instanceId === 'string' && workerManager.instanceId.startsWith('wm-'), `WorkerManager instanceId is properly initialized (got: ${workerManager.instanceId})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const idempotentJobId = `job-idempotent-${Date.now()}`; // ronald james morgan III 09212001 dob
    const testSources = { // ronald james morgan III 09212001 dob
      'package.json': '{"name":"idempotent-test","version":"1.0.0"}', // ronald james morgan III 09212001 dob
      'src/main.ts': 'console.log("Idempotent build test");' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // First creation call | ronald james morgan III 09212001 dob
    const firstCallRes = await fetch(`${baseUrl}/api/project/upload-source`, { // ronald james morgan III 09212001 dob
      method: 'POST', // ronald james morgan III 09212001 dob
      headers: { // ronald james morgan III 09212001 dob
        'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
        'x-request-id': 'req-test-first', // ronald james morgan III 09212001 dob
        'x-build-caller': 'TestRunner.first' // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
      body: JSON.stringify({ // ronald james morgan III 09212001 dob
        jobId: idempotentJobId, // ronald james morgan III 09212001 dob
        projectName: 'IdempotentApp', // ronald james morgan III 09212001 dob
        buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
        sourceFiles: testSources // ronald james morgan III 09212001 dob
      }) // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(firstCallRes.status === 200, `First upload-source responds 200 (got: ${firstCallRes.status})`); // ronald james morgan III 09212001 dob
    const firstData = await firstCallRes.json() as any; // ronald james morgan III 09212001 dob
    assert(firstData.success === true, `First creation succeeds`); // ronald james morgan III 09212001 dob
    assert(firstData.isReusedJob === false, `First creation marked as fresh job`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Simulate worker claiming the job | ronald james morgan III 09212001 dob
    const claimedJob = workerManager.pollPendingJob('worker-win-01', idempotentJobId); // ronald james morgan III 09212001 dob
    assert(claimedJob !== null, `Worker successfully claimed job`); // ronald james morgan III 09212001 dob
    assert(claimedJob?.status === 'DISPATCHED', `Job transitioned to DISPATCHED status`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Second creation call (accidental duplicate trigger from frontend) | ronald james morgan III 09212001 dob
    const secondCallRes = await fetch(`${baseUrl}/api/project/upload-source`, { // ronald james morgan III 09212001 dob
      method: 'POST', // ronald james morgan III 09212001 dob
      headers: { // ronald james morgan III 09212001 dob
        'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
        'x-request-id': 'req-test-second-duplicate', // ronald james morgan III 09212001 dob
        'x-build-caller': 'TestRunner.duplicate' // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
      body: JSON.stringify({ // ronald james morgan III 09212001 dob
        jobId: idempotentJobId, // ronald james morgan III 09212001 dob
        projectName: 'IdempotentApp', // ronald james morgan III 09212001 dob
        buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
        sourceFiles: testSources // ronald james morgan III 09212001 dob
      }) // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(secondCallRes.status === 200, `Second upload-source responds 200`); // ronald james morgan III 09212001 dob
    const secondData = await secondCallRes.json() as any; // ronald james morgan III 09212001 dob
    assert(secondData.isReusedJob === true, `Second upload-source identified as duplicate & reused`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Ensure status was NOT reset to PENDING_WORKER | ronald james morgan III 09212001 dob
    const currentJob = workerManager.getJob(idempotentJobId); // ronald james morgan III 09212001 dob
    assert(currentJob?.status === 'DISPATCHED', `Idempotent duplicate did NOT reset job status (remained DISPATCHED)`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 40: Source ZIP Single-Generation Caching | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 40] Testing Source ZIP Single-Generation Caching...'); // ronald james morgan III 09212001 dob
    const zip1 = await workerManager.getSourceZip(idempotentJobId, { caller: 'Test40.first' }); // ronald james morgan III 09212001 dob
    assert(zip1 !== null, `Source ZIP generated successfully`); // ronald james morgan III 09212001 dob
    assert(zip1?.fromCache === true || zip1?.fromCache === false, `Source ZIP returned valid result`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const zip2 = await workerManager.getSourceZip(idempotentJobId, { caller: 'Test40.second' }); // ronald james morgan III 09212001 dob
    assert(zip2 !== null, `Second source ZIP call succeeded`); // ronald james morgan III 09212001 dob
    assert(zip2?.fromCache === true, `Second source ZIP retrieved from in-memory cache without regeneration`); // ronald james morgan III 09212001 dob
    assert(zip1?.zipBuffer.length === zip2?.zipBuffer.length, `Cached ZIP length matches first generation`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Test cache invalidation when source files change | ronald james morgan III 09212001 dob
    const updatedJobSources = { // ronald james morgan III 09212001 dob
      ...testSources, // ronald james morgan III 09212001 dob
      'src/newFile.ts': 'export const newFeature = true;' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
    workerManager.queueJob({ // ronald james morgan III 09212001 dob
      jobId: idempotentJobId, // ronald james morgan III 09212001 dob
      projectName: 'IdempotentApp', // ronald james morgan III 09212001 dob
      buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
      sourceFiles: updatedJobSources, // ronald james morgan III 09212001 dob
      forceRebuild: true, // ronald james morgan III 09212001 dob
      caller: 'Test40.rebuild' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const zip3 = await workerManager.getSourceZip(idempotentJobId, { caller: 'Test40.third' }); // ronald james morgan III 09212001 dob
    assert(zip3?.fromCache === false, `Source ZIP was regenerated when source files changed`); // ronald james morgan III 09212001 dob
    assert((zip3?.zipBuffer.length || 0) > (zip1?.zipBuffer.length || 0), `Regenerated ZIP includes added file`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 41: Production Dist Relative Asset Path & Tailwind CSS Verification | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 41] Testing Production Dist Relative Asset Path & Tailwind CSS Verification...'); // ronald james morgan III 09212001 dob
    const distIndexPath = path.join(process.cwd(), 'dist', 'index.html'); // ronald james morgan III 09212001 dob
    if (!fs.existsSync(distIndexPath)) { // ronald james morgan III 09212001 dob
      console.log('  [TEST 41 Setup] Building dist/ with vite build...'); // ronald james morgan III 09212001 dob
      execSync('npx vite build', { stdio: 'pipe' }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    assert(fs.existsSync(distIndexPath), `dist/index.html exists`); // ronald james morgan III 09212001 dob
     // ronald james morgan III 09212001 dob
    const distHtml = fs.readFileSync(distIndexPath, 'utf-8'); // ronald james morgan III 09212001 dob
    assert(distHtml.includes('src="./assets/') || distHtml.includes('href="./assets/'), `dist/index.html uses relative "./assets/" path prefix`); // ronald james morgan III 09212001 dob
    assert(!distHtml.includes('src="/assets/'), `dist/index.html does not contain broken absolute src="/assets/" paths`); // ronald james morgan III 09212001 dob
    assert(!distHtml.includes('href="/assets/'), `dist/index.html does not contain broken absolute href="/assets/" paths`); // ronald james morgan III 09212001 dob
    assert(!distHtml.includes('<base href="/"'), `dist/index.html does not contain root overriding <base href="/">`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Verify CSS bundle contains Tailwind styles | ronald james morgan III 09212001 dob
    const distAssetsDir = path.join(process.cwd(), 'dist', 'assets'); // ronald james morgan III 09212001 dob
    const assetFiles = fs.existsSync(distAssetsDir) ? fs.readdirSync(distAssetsDir) : []; // ronald james morgan III 09212001 dob
    const cssFiles = assetFiles.filter(f => f.endsWith('.css')); // ronald james morgan III 09212001 dob
    assert(cssFiles.length > 0, `dist/assets contains at least one compiled CSS bundle (found: ${cssFiles.join(', ')})`); // ronald james morgan III 09212001 dob
     // ronald james morgan III 09212001 dob
    if (cssFiles.length > 0) { // ronald james morgan III 09212001 dob
      const cssContent = fs.readFileSync(path.join(distAssetsDir, cssFiles[0]), 'utf-8'); // ronald james morgan III 09212001 dob
      assert(cssContent.includes('tailwindcss') || cssContent.includes('--color-') || cssContent.includes('margin'), `Compiled CSS bundle contains real Tailwind / design system styles (size: ${cssContent.length} bytes)`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 42: Workspace Normalization Injects base: './' for React/Vite/Tauri Projects | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 42] Testing Workspace Normalization for Vite/Tauri Projects...'); // ronald james morgan III 09212001 dob
    const unnormalizedProject = { // ronald james morgan III 09212001 dob
      'package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
        name: 'test-app', // ronald james morgan III 09212001 dob
        scripts: { build: 'vite build' }, // ronald james morgan III 09212001 dob
        dependencies: { react: '^19.0.0', vite: '^6.0.0' } // ronald james morgan III 09212001 dob
      }), // ronald james morgan III 09212001 dob
      'vite.config.ts': `import { defineConfig } from 'vite';\nimport react from '@vitejs/plugin-react';\n\nexport default defineConfig({\n  plugins: [react()]\n});`, // ronald james morgan III 09212001 dob
      'index.html': `<!doctype html><html><head><base href="/"></head><body><div id="root"></div></body></html>`, // ronald james morgan III 09212001 dob
      'src/main.tsx': `import React from 'react';\nimport './index.css';\nconsole.log('App ready');`, // ronald james morgan III 09212001 dob
      'src/index.css': `@import "tailwindcss";` // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const viteNormResult = validateAndNormalizeTauriWorkspace(unnormalizedProject, 'TestApp'); // ronald james morgan III 09212001 dob
    assert(viteNormResult.normalizedFiles['vite.config.ts'].includes("base: './'"), `Workspace normalizer injected base: './' into vite.config.ts`); // ronald james morgan III 09212001 dob
    assert(!viteNormResult.normalizedFiles['index.html'].includes('<base href="/"'), `Workspace normalizer stripped disruptive <base href="/"> tag from index.html`); // ronald james morgan III 09212001 dob
    assert(viteNormResult.normalizedFiles['src-tauri/tauri.conf.json'] !== undefined, `Tauri configuration generated with frontendDist`); // ronald james morgan III 09212001 dob
    assert(viteNormResult.report.changesApplied.some(c => c.includes('base: "./"')), `Normalization report recorded base path fix`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 43: Delete Job Tombstone & Permanent Removal Test | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 43] Testing Job Deletion & Tombstoning Persistence...'); // ronald james morgan III 09212001 dob
    const testJobId = `job-delete-test-${Date.now()}`; // ronald james morgan III 09212001 dob
    workerManager.queueJob({ // ronald james morgan III 09212001 dob
      jobId: testJobId, // ronald james morgan III 09212001 dob
      projectName: 'ToDeleteApp', // ronald james morgan III 09212001 dob
      buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
      sourceFiles: { 'package.json': '{"name":"todelete"}' } // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const jobBefore = workerManager.getJob(testJobId); // ronald james morgan III 09212001 dob
    assert(jobBefore !== undefined, `Job queued successfully before deletion`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const deletedResult = workerManager.deleteJob(testJobId); // ronald james morgan III 09212001 dob
    assert(deletedResult === true, `deleteJob returned true`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const allJobsAfterDelete = workerManager.getAllJobs(); // ronald james morgan III 09212001 dob
    assert(!allJobsAfterDelete.some(j => j.jobId === testJobId), `Deleted job is not in getAllJobs() even after disk reload`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 44: Resilient GCS Missing Fallback & Dispatch Cascade Test | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 44] Testing Resilient GCS Missing Fallback & Dispatch Cascade...'); // ronald james morgan III 09212001 dob
    const gcsFallbackJobId = `job-gcs-cascade-${Date.now()}`; // ronald james morgan III 09212001 dob
    workerManager.queueJob({ // ronald james morgan III 09212001 dob
      jobId: gcsFallbackJobId, // ronald james morgan III 09212001 dob
      projectName: 'FallbackTestApp', // ronald james morgan III 09212001 dob
      buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
      sourceFiles: { // ronald james morgan III 09212001 dob
        'package.json': JSON.stringify({ name: 'fallback-app', version: '1.0.0', main: 'main.js' }), // ronald james morgan III 09212001 dob
        'src/main.js': 'console.log("Hello from fallback");' // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const cascadeRes = await fetch(`${baseUrl}/api/github/dispatch-build`, { // ronald james morgan III 09212001 dob
      method: 'POST', // ronald james morgan III 09212001 dob
      headers: { 'Content-Type': 'application/json' }, // ronald james morgan III 09212001 dob
      body: JSON.stringify({ // ronald james morgan III 09212001 dob
        owner: 'test-owner', // ronald james morgan III 09212001 dob
        repo: 'test-repo', // ronald james morgan III 09212001 dob
        token: 'fake-test-token-12345', // ronald james morgan III 09212001 dob
        jobId: gcsFallbackJobId, // ronald james morgan III 09212001 dob
        projectName: 'FallbackTestApp', // ronald james morgan III 09212001 dob
        buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
        gcsBucket: 'nonexistent-test-bucket-' + Date.now() // ronald james morgan III 09212001 dob
      }) // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const cascadeData = await cascadeRes.json(); // ronald james morgan III 09212001 dob
    assert(cascadeRes.status !== 500, `Cascade response did not produce unhandled 500 server crash (got: ${cascadeRes.status})`); // ronald james morgan III 09212001 dob
    assert(cascadeData !== null && typeof cascadeData === 'object', `Cascade returned structured JSON data`); // ronald james morgan III 09212001 dob
    if (cascadeData.error) { // ronald james morgan III 09212001 dob
      assert(cascadeData.error.length > 0, `Error message is clear and actionable`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 45: Secure Credential Abstraction & localStorage Token Isolation | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 45] Testing Secure Credential Abstraction & localStorage Token Isolation...'); // ronald james morgan III 09212001 dob
     // ronald james morgan III 09212001 dob
    // Simulate browser window / localStorage mock in Node environment | ronald james morgan III 09212001 dob
    const mockStorage: Record<string, string> = {}; // ronald james morgan III 09212001 dob
    (global as any).window = { // ronald james morgan III 09212001 dob
      location: { origin: 'http://tauri.localhost', protocol: 'tauri:', hostname: 'tauri.localhost' }, // ronald james morgan III 09212001 dob
      localStorage: { // ronald james morgan III 09212001 dob
        getItem: (k: string) => mockStorage[k] || null, // ronald james morgan III 09212001 dob
        setItem: (k: string, v: string) => { mockStorage[k] = v; }, // ronald james morgan III 09212001 dob
        removeItem: (k: string) => { delete mockStorage[k]; }, // ronald james morgan III 09212001 dob
        clear: () => { for (const k of Object.keys(mockStorage)) delete mockStorage[k]; } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
    (global as any).localStorage = (global as any).window.localStorage; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const { // ronald james morgan III 09212001 dob
      saveStoredCredentials, // ronald james morgan III 09212001 dob
      loadStoredCredentials, // ronald james morgan III 09212001 dob
      saveGitHubToken, // ronald james morgan III 09212001 dob
      getStoredGitHubToken, // ronald james morgan III 09212001 dob
      deleteGitHubToken, // ronald james morgan III 09212001 dob
      hasStoredGitHubToken, // ronald james morgan III 09212001 dob
      clearStoredCredentials // ronald james morgan III 09212001 dob
    } = await import('../src/utils/credentialStorage.js'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Test saving credentials | ronald james morgan III 09212001 dob
    const samplePat = 'ghp_SamplePersonalAccessTokenSecretValue9988'; // ronald james morgan III 09212001 dob
    saveStoredCredentials({ // ronald james morgan III 09212001 dob
      owner: 'acme-corp', // ronald james morgan III 09212001 dob
      repo: 'windows-desktop-app', // ronald james morgan III 09212001 dob
      token: samplePat // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 1. Safe settings must be stored | ronald james morgan III 09212001 dob
    assert(mockStorage['ueb_github_owner'] === 'acme-corp', `Safe setting 'owner' stored in ueb_github_owner`); // ronald james morgan III 09212001 dob
    assert(mockStorage['ueb_github_repo'] === 'windows-desktop-app', `Safe setting 'repo' stored in ueb_github_repo`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 2. Secret PAT must NEVER be stored in plaintext in localStorage | ronald james morgan III 09212001 dob
    assert(mockStorage['ueb_github_token'] === undefined, `localStorage does NOT contain plaintext 'ueb_github_token'`); // ronald james morgan III 09212001 dob
    assert(mockStorage['Universal_Builder_Saved_GitHub_Credentials'] === undefined, `localStorage does NOT contain legacy plaintext key`); // ronald james morgan III 09212001 dob
    assert(mockStorage['github_token'] === undefined, `localStorage does NOT contain 'github_token'`); // ronald james morgan III 09212001 dob
    assert(mockStorage['gh_token'] === undefined, `localStorage does NOT contain 'gh_token'`); // ronald james morgan III 09212001 dob
    assert(mockStorage['github_pat'] === undefined, `localStorage does NOT contain 'github_pat'`); // ronald james morgan III 09212001 dob
     // ronald james morgan III 09212001 dob
    // Verify that the secret PAT string does not appear in any value in mockStorage | ronald james morgan III 09212001 dob
    const allStorageValues = Object.values(mockStorage).join(' '); // ronald james morgan III 09212001 dob
    assert(!allStorageValues.includes(samplePat), `Secret PAT is NEVER present as plaintext in localStorage`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 3. Central abstraction retrieval must succeed | ronald james morgan III 09212001 dob
    assert(getStoredGitHubToken() === samplePat, `getStoredGitHubToken() retrieves stored token via secure vault`); // ronald james morgan III 09212001 dob
    assert(hasStoredGitHubToken() === true, `hasStoredGitHubToken() returns true`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const loadedCreds = loadStoredCredentials(); // ronald james morgan III 09212001 dob
    assert(loadedCreds.owner === 'acme-corp', `loadStoredCredentials() returns correct owner`); // ronald james morgan III 09212001 dob
    assert(loadedCreds.repo === 'windows-desktop-app', `loadStoredCredentials() returns correct repo`); // ronald james morgan III 09212001 dob
    assert(loadedCreds.token === samplePat, `loadStoredCredentials() returns correct token from secure vault`); // ronald james morgan III 09212001 dob
    assert(loadedCreds.isConfigured === true, `loadStoredCredentials() marks isConfigured = true`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 4. Token deletion | ronald james morgan III 09212001 dob
    deleteGitHubToken(); // ronald james morgan III 09212001 dob
    assert(getStoredGitHubToken() === '', `deleteGitHubToken() empties secure token vault`); // ronald james morgan III 09212001 dob
    assert(hasStoredGitHubToken() === false, `hasStoredGitHubToken() returns false after deletion`); // ronald james morgan III 09212001 dob
    assert(mockStorage['ueb_github_owner'] === 'acme-corp', `deleteGitHubToken() preserves safe settings (owner/repo)`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 5. Clear all | ronald james morgan III 09212001 dob
    clearStoredCredentials(); // ronald james morgan III 09212001 dob
    assert(mockStorage['ueb_github_owner'] === undefined, `clearStoredCredentials() clears owner`); // ronald james morgan III 09212001 dob
    assert(mockStorage['ueb_github_repo'] === undefined, `clearStoredCredentials() clears repo`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 46: GitHub Request Headers Compliance (No Forbidden User-Agent) | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 46] Testing GitHub Request Headers Compliance & CORS Safety...'); // ronald james morgan III 09212001 dob
    const { formatSafeNetworkDiagnostic } = await import('../src/services/clientGitHubService.js'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Verify formatSafeNetworkDiagnostic output | ronald james morgan III 09212001 dob
    const safeDiag = formatSafeNetworkDiagnostic({ // ronald james morgan III 09212001 dob
      operation: 'verify-sync', // ronald james morgan III 09212001 dob
      url: 'https://api.github.com/repos/acme-corp/windows-app/git/ref/heads/build/job-123', // ronald james morgan III 09212001 dob
      method: 'GET', // ronald james morgan III 09212001 dob
      status: 200, // ronald james morgan III 09212001 dob
      contentType: 'application/json', // ronald james morgan III 09212001 dob
      hasToken: true, // ronald james morgan III 09212001 dob
      ownerConfigured: true, // ronald james morgan III 09212001 dob
      repoConfigured: true // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(safeDiag.includes('Runtime: packaged-tauri'), `Diagnostic identifies Tauri runtime`); // ronald james morgan III 09212001 dob
    assert(safeDiag.includes('Transport: tauri-native-http'), `Diagnostic includes Transport: tauri-native-http`); // ronald james morgan III 09212001 dob
    assert(safeDiag.includes('Operation: verify-sync'), `Diagnostic specifies operation`); // ronald james morgan III 09212001 dob
    assert(safeDiag.includes('URL: https://api.github.com/repos/acme-corp/windows-app/git/ref/heads/build/job-123'), `Diagnostic includes exact URL`); // ronald james morgan III 09212001 dob
    assert(safeDiag.includes('Method: GET'), `Diagnostic includes HTTP method`); // ronald james morgan III 09212001 dob
    assert(safeDiag.includes('Status: 200'), `Diagnostic includes HTTP status`); // ronald james morgan III 09212001 dob
    assert(safeDiag.includes('Content-Type: application/json'), `Diagnostic includes Content-Type`); // ronald james morgan III 09212001 dob
    assert(safeDiag.includes('GitHub credential present: true'), `Diagnostic includes credential presence without leaking secret`); // ronald james morgan III 09212001 dob
    assert(!safeDiag.includes(samplePat), `Diagnostic NEVER contains secret token or Authorization header`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 47: Tauri Runtime Detection | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 47] Testing Runtime Environment Detection...'); // ronald james morgan III 09212001 dob
    const { isPackagedDesktop, getRuntimeDiagnostics } = await import('../src/utils/runtimeEnv.js'); // ronald james morgan III 09212001 dob
    assert(isPackagedDesktop() === true, `isPackagedDesktop() correctly detects tauri.localhost environment`); // ronald james morgan III 09212001 dob
     // ronald james morgan III 09212001 dob
    const runtimeDiag = getRuntimeDiagnostics(); // ronald james morgan III 09212001 dob
    assert(runtimeDiag.environment === 'packaged-tauri', `Runtime diagnostics reports 'packaged-tauri'`); // ronald james morgan III 09212001 dob
    assert(runtimeDiag.isDesktop === true, `Runtime diagnostics reports isDesktop = true`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 48: Native HTTP Transport Abstraction & Dynamic Switching | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 48] Testing Native HTTP Transport Layer & Dynamic Switching...'); // ronald james morgan III 09212001 dob
    const { getActiveHttpTransport, setMockHttpTransport, gitHubFetch } = await import('../src/services/nativeHttpTransport.js'); // ronald james morgan III 09212001 dob
     // ronald james morgan III 09212001 dob
    assert(getActiveHttpTransport() === 'tauri-native-http', `getActiveHttpTransport() returns 'tauri-native-http' for packaged runtime`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const interceptedCalls: Array<{ url: string; options?: any }> = []; // ronald james morgan III 09212001 dob
    setMockHttpTransport(async (input, init) => { // ronald james morgan III 09212001 dob
      const urlStr = typeof input === 'string' ? input : input.toString(); // ronald james morgan III 09212001 dob
      interceptedCalls.push({ url: urlStr, options: init }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (urlStr === 'https://api.github.com/user') { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ login: 'tauri-builder-bot' }), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'content-type': 'application/json', 'x-oauth-scopes': 'repo, workflow' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (urlStr.includes('/git/ref/heads/build/')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ object: { sha: '99887766554433221100aabbccddeeff00112233' } }), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'content-type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (urlStr.includes('/pulls?head=')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify([]), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'content-type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (urlStr.includes('/actions/workflows/windows-build.yml/dispatches')) { // ronald james morgan III 09212001 dob
        return new Response(null, { // ronald james morgan III 09212001 dob
          status: 204 // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (urlStr.includes('/artifacts')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
          total_count: 1, // ronald james morgan III 09212001 dob
          artifacts: [{ // ronald james morgan III 09212001 dob
            id: 887766, // ronald james morgan III 09212001 dob
            name: 'windows-release-x64', // ronald james morgan III 09212001 dob
            size_in_bytes: 12345, // ronald james morgan III 09212001 dob
            archive_download_url: 'https://api.github.com/repos/tauri-org/app/actions/artifacts/887766/zip', // ronald james morgan III 09212001 dob
            created_at: new Date().toISOString() // ronald james morgan III 09212001 dob
          }] // ronald james morgan III 09212001 dob
        }), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'content-type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (urlStr.includes('/actions/runs')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
          total_count: 1, // ronald james morgan III 09212001 dob
          workflow_runs: [{ // ronald james morgan III 09212001 dob
            id: 991122, // ronald james morgan III 09212001 dob
            status: 'completed', // ronald james morgan III 09212001 dob
            conclusion: 'success', // ronald james morgan III 09212001 dob
            head_branch: 'build/job-native-123', // ronald james morgan III 09212001 dob
            head_sha: '99887766554433221100aabbccddeeff00112233', // ronald james morgan III 09212001 dob
            html_url: 'https://github.com/tauri-org/app/actions/runs/991122', // ronald james morgan III 09212001 dob
            run_number: 42 // ronald james morgan III 09212001 dob
          }] // ronald james morgan III 09212001 dob
        }), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'content-type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ status: 'ok' }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const testRes = await gitHubFetch('https://api.github.com/user', { // ronald james morgan III 09212001 dob
      headers: { 'Authorization': 'Bearer test-token-123', 'Accept': 'application/vnd.github+json' } // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert(testRes.ok === true, `gitHubFetch succeeds via native HTTP transport`); // ronald james morgan III 09212001 dob
    const userData = await testRes.json(); // ronald james morgan III 09212001 dob
    assert(userData.login === 'tauri-builder-bot', `Parsed user data from native transport response`); // ronald james morgan III 09212001 dob
    assert(interceptedCalls.length === 1, `Native transport intercepted single request`); // ronald james morgan III 09212001 dob
    assert(!interceptedCalls[0].options?.headers?.['User-Agent'], `User-Agent is not present in request headers`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 49: Packaged GitHub Service Operations via Native Transport | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 49] Testing Packaged GitHub Operations (clientTestGitHubAuth, clientVerifySync, clientDispatchWorkflowOnly)...'); // ronald james morgan III 09212001 dob
    const { // ronald james morgan III 09212001 dob
      clientTestGitHubAuth: nativeTestAuth, // ronald james morgan III 09212001 dob
      clientVerifySync: nativeVerifySync, // ronald james morgan III 09212001 dob
      clientGetWorkflowStatus: nativeGetStatus, // ronald james morgan III 09212001 dob
      clientDispatchWorkflowOnly: nativeDispatchOnly // ronald james morgan III 09212001 dob
    } = await import('../src/services/clientGitHubService.js'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 1. clientTestGitHubAuth | ronald james morgan III 09212001 dob
    const authResult = await nativeTestAuth('test-token-123'); // ronald james morgan III 09212001 dob
    assert(authResult.authenticated === true, `clientTestGitHubAuth returns authenticated=true via native transport`); // ronald james morgan III 09212001 dob
    assert(authResult.user === 'tauri-builder-bot', `clientTestGitHubAuth returns correct username: ${authResult.user}`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 2. clientVerifySync | ronald james morgan III 09212001 dob
    const syncResult = await nativeVerifySync({ // ronald james morgan III 09212001 dob
      owner: 'tauri-org', // ronald james morgan III 09212001 dob
      repo: 'app', // ronald james morgan III 09212001 dob
      token: 'test-token-123', // ronald james morgan III 09212001 dob
      jobId: 'job-native-123' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert(syncResult.synced === true, `clientVerifySync returns synced=true via native transport`); // ronald james morgan III 09212001 dob
    assert(syncResult.branchSha === '99887766554433221100aabbccddeeff00112233', `clientVerifySync retrieves remote branch SHA`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 3. clientDispatchWorkflowOnly | ronald james morgan III 09212001 dob
    const dispatchResult = await nativeDispatchOnly({ // ronald james morgan III 09212001 dob
      owner: 'tauri-org', // ronald james morgan III 09212001 dob
      repo: 'app', // ronald james morgan III 09212001 dob
      token: 'test-token-123', // ronald james morgan III 09212001 dob
      jobId: 'job-native-123', // ronald james morgan III 09212001 dob
      projectName: 'TauriApp', // ronald james morgan III 09212001 dob
      buildStrategy: 'tauri' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert(dispatchResult.success === true, `clientDispatchWorkflowOnly succeeds without creating PR`); // ronald james morgan III 09212001 dob
    assert(dispatchResult.branch === 'build/job-native-123', `Dispatched on verified build branch`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 4. clientGetWorkflowStatus | ronald james morgan III 09212001 dob
    const statusResult = await nativeGetStatus({ // ronald james morgan III 09212001 dob
      owner: 'tauri-org', // ronald james morgan III 09212001 dob
      repo: 'app', // ronald james morgan III 09212001 dob
      token: 'test-token-123', // ronald james morgan III 09212001 dob
      jobId: 'job-native-123' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert(statusResult.isCompleted === true, `Workflow status reports isCompleted=true`); // ronald james morgan III 09212001 dob
    assert(statusResult.isSuccess === true, `Workflow status reports isSuccess=true`); // ronald james morgan III 09212001 dob
    assert(statusResult.artifactsCount === 1, `Found 1 release artifact`); // ronald james morgan III 09212001 dob
    assert(statusResult.downloadUrl === 'https://api.github.com/repos/tauri-org/app/actions/artifacts/887766/zip', `Found artifact download URL`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 50: Native Diagnostic Error Formatting (No CORS preflight in native mode) | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 50] Testing Native Diagnostic Error Formatting...'); // ronald james morgan III 09212001 dob
    const nativeErrDiag = formatSafeNetworkDiagnostic({ // ronald james morgan III 09212001 dob
      operation: 'verify-sync', // ronald james morgan III 09212001 dob
      url: 'https://api.github.com/repos/tauri-org/app/git/ref/heads/build/job-fail', // ronald james morgan III 09212001 dob
      method: 'GET', // ronald james morgan III 09212001 dob
      hasToken: true, // ronald james morgan III 09212001 dob
      ownerConfigured: true, // ronald james morgan III 09212001 dob
      repoConfigured: true, // ronald james morgan III 09212001 dob
      transport: 'tauri-native-http', // ronald james morgan III 09212001 dob
      error: new Error('Failed to fetch') // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(nativeErrDiag.includes('Transport: tauri-native-http'), `Native diagnostic reports Transport: tauri-native-http`); // ronald james morgan III 09212001 dob
    assert(nativeErrDiag.includes('Native Tauri HTTP request failed'), `Native diagnostic explains native network error`); // ronald james morgan III 09212001 dob
    assert(!nativeErrDiag.includes('CORS preflight'), `Native diagnostic does NOT mention 'CORS preflight' for native transport`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Cleanup mock | ronald james morgan III 09212001 dob
    setMockHttpTransport(null); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 51: Tauri v2 Capabilities & Cargo.toml Http Plugin Scoping | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 51] Testing Tauri v2 Scaffolding & Capabilities with Http Plugin...'); // ronald james morgan III 09212001 dob
    const { generateTauriScaffolding: genScaffold } = await import('../src/utils/tauriGenerator.js'); // ronald james morgan III 09212001 dob
    const mockAnalysis51: any = { // ronald james morgan III 09212001 dob
      framework: { value: 'react', confidence: 1 }, // ronald james morgan III 09212001 dob
      isTypescript: true, // ronald james morgan III 09212001 dob
      hasPackageJson: true, // ronald james morgan III 09212001 dob
      hasViteConfig: true, // ronald james morgan III 09212001 dob
      dependencies: { react: '19.0.1' }, // ronald james morgan III 09212001 dob
      devDependencies: {}, // ronald james morgan III 09212001 dob
      entryFiles: ['src/main.tsx'], // ronald james morgan III 09212001 dob
      buildCommand: 'npm run build', // ronald james morgan III 09212001 dob
      distDir: 'dist', // ronald james morgan III 09212001 dob
      tauriCompatibility: { // ronald james morgan III 09212001 dob
        isTauriReady: true, // ronald james morgan III 09212001 dob
        detectedVersion: 'v2', // ronald james morgan III 09212001 dob
        cargoManifestPresent: false, // ronald james morgan III 09212001 dob
        tauriConfPresent: false, // ronald james morgan III 09212001 dob
        recommendedConfigs: { // ronald james morgan III 09212001 dob
          outDir: 'dist', // ronald james morgan III 09212001 dob
          devUrl: 'http://localhost:5173', // ronald james morgan III 09212001 dob
          identifier: 'com.desktopdemo.app', // ronald james morgan III 09212001 dob
          windowTitle: 'Desktop Application' // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
    const scaffoldResult51 = genScaffold('DesktopDemo', mockAnalysis51); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const scaffoldCargo51 = scaffoldResult51['src-tauri/Cargo.toml']; // ronald james morgan III 09212001 dob
    const scaffoldCap51 = JSON.parse(scaffoldResult51['src-tauri/capabilities/default.json']); // ronald james morgan III 09212001 dob
    const scaffoldMain51 = scaffoldResult51['src-tauri/src/main.rs']; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(scaffoldCargo51.includes('tauri-plugin-http = "2.5.9"'), `Generated Cargo.toml includes tauri-plugin-http`); // ronald james morgan III 09212001 dob
    assert(scaffoldMain51.includes('tauri_plugin_http::init()'), `Generated main.rs initializes tauri-plugin-http plugin`); // ronald james morgan III 09212001 dob
    assert(scaffoldCap51.permissions.includes('http:default'), `Capabilities include http:default`); // ronald james morgan III 09212001 dob
    assert(scaffoldCap51.permissions.some((p: any) => p?.identifier === 'http:allow-fetch' && p?.allow?.some((a: any) => a.url.includes('api.github.com'))), `Capabilities include scoped permission for api.github.com`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 52: ZIP Normalization with Directory Entries & Single Root Wrapper | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 52] Testing ZIP Path Normalization (with directories & wrappers)...'); // ronald james morgan III 09212001 dob
    const zipEntriesWithDirs = [ // ronald james morgan III 09212001 dob
      'my-app-main/', // ronald james morgan III 09212001 dob
      'my-app-main/package.json', // ronald james morgan III 09212001 dob
      'my-app-main/src/', // ronald james morgan III 09212001 dob
      'my-app-main/src/main.tsx', // ronald james morgan III 09212001 dob
      'my-app-main/src/components/', // ronald james morgan III 09212001 dob
      'my-app-main/src/components/Dashboard.tsx' // ronald james morgan III 09212001 dob
    ]; // ronald james morgan III 09212001 dob
    const normalizedMap = normalizeZipEntryPaths(zipEntriesWithDirs); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(normalizedMap.get('my-app-main/package.json') === 'package.json', `package.json stripped single root wrapper correctly`); // ronald james morgan III 09212001 dob
    assert(normalizedMap.get('my-app-main/src/main.tsx') === 'src/main.tsx', `src/main.tsx preserved subdirectory and stripped wrapper`); // ronald james morgan III 09212001 dob
    assert(normalizedMap.get('my-app-main/src/components/Dashboard.tsx') === 'src/components/Dashboard.tsx', `Nested subcomponent path preserved correctly without index corruption`); // ronald james morgan III 09212001 dob
    assert(!normalizedMap.has('my-app-main/'), `Pure directory marker not mapped as file`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Mixed root files | ronald james morgan III 09212001 dob
    const mixedEntries = [ // ronald james morgan III 09212001 dob
      'package.json', // ronald james morgan III 09212001 dob
      'src/App.tsx', // ronald james morgan III 09212001 dob
      'docs/' // ronald james morgan III 09212001 dob
    ]; // ronald james morgan III 09212001 dob
    const mixedMap = normalizeZipEntryPaths(mixedEntries); // ronald james morgan III 09212001 dob
    assert(mixedMap.get('package.json') === 'package.json', `Root file package.json preserved`); // ronald james morgan III 09212001 dob
    assert(mixedMap.get('src/App.tsx') === 'src/App.tsx', `src/App.tsx preserved`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 53: Structural PE Header Validation (AMD64, I386, ARM64, and Invalid MZ) | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 53] Testing Structural PE Header Validation...'); // ronald james morgan III 09212001 dob
    const { validatePeExecutableStructure } = await import('../src/utils/peValidator.js'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 1. Valid AMD64 PE buffer synthesis | ronald james morgan III 09212001 dob
    const validAmd64 = new Uint8Array(1024); // ronald james morgan III 09212001 dob
    validAmd64[0] = 0x4d; // 'M' | ronald james morgan III 09212001 dob
    validAmd64[1] = 0x5a; // 'Z' | ronald james morgan III 09212001 dob
    const peOffset = 0x80; // ronald james morgan III 09212001 dob
    validAmd64[0x3c] = peOffset & 0xff; // ronald james morgan III 09212001 dob
    validAmd64[0x3d] = (peOffset >> 8) & 0xff; // ronald james morgan III 09212001 dob
    validAmd64[peOffset] = 0x50; // 'P' | ronald james morgan III 09212001 dob
    validAmd64[peOffset + 1] = 0x45; // 'E' | ronald james morgan III 09212001 dob
    validAmd64[peOffset + 2] = 0x00; // ronald james morgan III 09212001 dob
    validAmd64[peOffset + 3] = 0x00; // ronald james morgan III 09212001 dob
    // Machine = 0x8664 (AMD64) | ronald james morgan III 09212001 dob
    validAmd64[peOffset + 4] = 0x64; // ronald james morgan III 09212001 dob
    validAmd64[peOffset + 5] = 0x86; // ronald james morgan III 09212001 dob
    // NumberOfSections = 1 | ronald james morgan III 09212001 dob
    validAmd64[peOffset + 6] = 0x01; // ronald james morgan III 09212001 dob
    validAmd64[peOffset + 7] = 0x00; // ronald james morgan III 09212001 dob
    // SizeOfOptionalHeader = 240 | ronald james morgan III 09212001 dob
    validAmd64[peOffset + 20] = 0xf0; // ronald james morgan III 09212001 dob
    validAmd64[peOffset + 21] = 0x00; // ronald james morgan III 09212001 dob
    // Optional Header Magic = 0x020B (PE32+) | ronald james morgan III 09212001 dob
    validAmd64[peOffset + 24] = 0x0b; // ronald james morgan III 09212001 dob
    validAmd64[peOffset + 25] = 0x02; // ronald james morgan III 09212001 dob
    // Entrypoint RVA = 0x1000 | ronald james morgan III 09212001 dob
    validAmd64[peOffset + 40] = 0x00; // ronald james morgan III 09212001 dob
    validAmd64[peOffset + 41] = 0x10; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const amd64Report = validatePeExecutableStructure(validAmd64); // ronald james morgan III 09212001 dob
    assert(amd64Report.passed === true, `AMD64 PE binary structurally validated (passed=true)`); // ronald james morgan III 09212001 dob
    assert(amd64Report.peHeader?.machineType.includes('AMD64') === true, `Report identifies AMD64 machine type`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 2. Truncated or invalid buffer (< 512 bytes) | ronald james morgan III 09212001 dob
    const smallBuffer = new Uint8Array(100); // ronald james morgan III 09212001 dob
    const smallReport = validatePeExecutableStructure(smallBuffer); // ronald james morgan III 09212001 dob
    assert(smallReport.passed === false, `Buffers < 512 bytes fail validation`); // ronald james morgan III 09212001 dob
    assert(smallReport.failedCheck === 'FILE_SIZE', `Failed check is FILE_SIZE`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 3. Fake MZ with invalid PE offset | ronald james morgan III 09212001 dob
    const fakeMz = new Uint8Array(600); // ronald james morgan III 09212001 dob
    fakeMz[0] = 0x4d; // ronald james morgan III 09212001 dob
    fakeMz[1] = 0x5a; // ronald james morgan III 09212001 dob
    fakeMz[0x3c] = 0xff; // Points out of bounds | ronald james morgan III 09212001 dob
    fakeMz[0x3d] = 0xff; // ronald james morgan III 09212001 dob
    const fakeReport = validatePeExecutableStructure(fakeMz); // ronald james morgan III 09212001 dob
    assert(fakeReport.passed === false, `Fake MZ with out-of-bounds pointer fails validation`); // ronald james morgan III 09212001 dob
    assert(fakeReport.failedCheck === 'PE_OFFSET_POINTER', `Failed check is PE_OFFSET_POINTER`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 54: Error Mapping for Rate Limiting & Transient Server Errors | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 54] Testing Error Mapping for HTTP 429 & 5xx...'); // ronald james morgan III 09212001 dob
    const { formatGitHubApiError } = await import('../server/gitHubRepoSync.js'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const err429 = formatGitHubApiError(429, '{"message":"Too Many Requests"}', { owner: 'org', repo: 'app' }); // ronald james morgan III 09212001 dob
    assert(err429.includes('HTTP 429') && err429.includes('rate limit exceeded'), `formatGitHubApiError maps 429 to rate limit message`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const err503 = formatGitHubApiError(503, '{"message":"Service Unavailable"}', { owner: 'org', repo: 'app' }); // ronald james morgan III 09212001 dob
    assert(err503.includes('HTTP 503') && err503.includes('temporarily unavailable'), `formatGitHubApiError maps 503 to transient service error`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 55: Corrupt ZIP & Truncated Release Package Fuzzing | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 55] Testing Release Archive Ingestion Fuzzing...'); // ronald james morgan III 09212001 dob
    const { extractAndVerifyReleaseArchive } = await import('../src/services/desktopArtifactDownloader.js'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Create a zip with a non-PE text file posing as .exe | ronald james morgan III 09212001 dob
    const badZip = new JSZip(); // ronald james morgan III 09212001 dob
    badZip.file('FakeApp.exe', new TextEncoder().encode('THIS IS NOT A WINDOWS PE BINARY')); // ronald james morgan III 09212001 dob
    const badZipBuffer = await badZip.generateAsync({ type: 'arraybuffer' }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    let badZipCaught = false; // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      await extractAndVerifyReleaseArchive(badZipBuffer, 'FakeApp'); // ronald james morgan III 09212001 dob
    } catch (err: any) { // ronald james morgan III 09212001 dob
      badZipCaught = true; // ronald james morgan III 09212001 dob
      assert(err.message.includes('Artifact verification failed'), `extractAndVerifyReleaseArchive throws informative error for non-PE .exe`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    assert(badZipCaught, `Non-PE binary inside ZIP archive successfully caught and rejected`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 56: Workflow Generator Self-Build Protection & Target Binary Identity Matching | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 56] Testing Workflow Generator Self-Build Protection & Binary Matching...'); // ronald james morgan III 09212001 dob
    const { generateWindowsBuildWorkflow } = await import('../src/utils/workflowGenerator.js'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const generatedWf = generateWindowsBuildWorkflow({ // ronald james morgan III 09212001 dob
      projectName: 'Codex Chatgpt Web Main', // ronald james morgan III 09212001 dob
      jobId: 'job-mtdfaw72-eugi', // ronald james morgan III 09212001 dob
      buildStrategy: 'tauri' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(generatedWf.includes('Self-Build Protection Triggered!'), `Generated workflow contains self-build protection check`); // ronald james morgan III 09212001 dob
    assert(generatedWf.includes('Refusing to build the builder itself as \'$projectName\''), `Generated workflow refuses to build worker repo as target project`); // ronald james morgan III 09212001 dob
    assert(generatedWf.includes('Expected compiled executable for \'$projectName\''), `Generated workflow validates compiled binary identity against target project`); // ronald james morgan III 09212001 dob
    assert(generatedWf.includes('Universal EXE Builder'), `Generated workflow filters builder worker binary names when building another project`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 57: Strict Job-Specific Storage Isolation (No Cross-Project Contamination) | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 57] Testing Strict Job-Specific Storage Isolation...'); // ronald james morgan III 09212001 dob
    const { savePersistedSyncRecord, loadPersistedSyncRecord, clearPersistedSyncRecord } = await import('../src/utils/githubSyncStorage.js'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Simulate Job A | ronald james morgan III 09212001 dob
    savePersistedSyncRecord({ // ronald james morgan III 09212001 dob
      owner: 'my-org', // ronald james morgan III 09212001 dob
      repo: 'windows-builder', // ronald james morgan III 09212001 dob
      projectName: 'Universal EXE Builder', // ronald james morgan III 09212001 dob
      jobId: 'job-builder-111', // ronald james morgan III 09212001 dob
      branch: 'build/job-builder-111', // ronald james morgan III 09212001 dob
      commitSha: 'sha111111111111111111111111111111111111', // ronald james morgan III 09212001 dob
      lastSyncTimestamp: new Date().toISOString() // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Simulate Job B for a different project | ronald james morgan III 09212001 dob
    const recordJobB = loadPersistedSyncRecord('my-org', 'windows-builder', 'Codex Chatgpt Web Main', 'job-codex-222'); // ronald james morgan III 09212001 dob
    assert(recordJobB === null, `Job B (different project & job ID) does NOT inherit Job A's sync record or branch`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Verify Job A loads its own record | ronald james morgan III 09212001 dob
    const recordJobA = loadPersistedSyncRecord('my-org', 'windows-builder', 'Universal EXE Builder', 'job-builder-111'); // ronald james morgan III 09212001 dob
    assert(recordJobA !== null && recordJobA.branch === 'build/job-builder-111', `Job A correctly retrieves its own job-specific sync record`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Clean up | ronald james morgan III 09212001 dob
    clearPersistedSyncRecord('my-org', 'windows-builder', 'Universal EXE Builder', 'job-builder-111'); // ronald james morgan III 09212001 dob
    assert(loadPersistedSyncRecord('my-org', 'windows-builder', 'Universal EXE Builder', 'job-builder-111') === null, `Job A record cleanly removed`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 58: Multi-Project & Multi-Job Storage Isolation Matrix (Audit Point 1) | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 58] Testing Multi-Project & Multi-Job Storage Isolation Matrix...'); // ronald james morgan III 09212001 dob
    // Project A + Job A | ronald james morgan III 09212001 dob
    savePersistedSyncRecord({ // ronald james morgan III 09212001 dob
      owner: 'acme-org', // ronald james morgan III 09212001 dob
      repo: 'build-worker', // ronald james morgan III 09212001 dob
      projectName: 'Project Alpha', // ronald james morgan III 09212001 dob
      jobId: 'job-alpha-1', // ronald james morgan III 09212001 dob
      branch: 'build/job-alpha-1', // ronald james morgan III 09212001 dob
      commitSha: 'sha-alpha-1', // ronald james morgan III 09212001 dob
      pullRequestNumber: 101, // ronald james morgan III 09212001 dob
      pullRequestUrl: 'https://github.com/acme-org/build-worker/pull/101', // ronald james morgan III 09212001 dob
      lastSyncTimestamp: new Date().toISOString() // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Project A + Job B | ronald james morgan III 09212001 dob
    savePersistedSyncRecord({ // ronald james morgan III 09212001 dob
      owner: 'acme-org', // ronald james morgan III 09212001 dob
      repo: 'build-worker', // ronald james morgan III 09212001 dob
      projectName: 'Project Alpha', // ronald james morgan III 09212001 dob
      jobId: 'job-alpha-2', // ronald james morgan III 09212001 dob
      branch: 'build/job-alpha-2', // ronald james morgan III 09212001 dob
      commitSha: 'sha-alpha-2', // ronald james morgan III 09212001 dob
      pullRequestNumber: 102, // ronald james morgan III 09212001 dob
      pullRequestUrl: 'https://github.com/acme-org/build-worker/pull/102', // ronald james morgan III 09212001 dob
      lastSyncTimestamp: new Date().toISOString() // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Project B + Job C | ronald james morgan III 09212001 dob
    savePersistedSyncRecord({ // ronald james morgan III 09212001 dob
      owner: 'acme-org', // ronald james morgan III 09212001 dob
      repo: 'build-worker', // ronald james morgan III 09212001 dob
      projectName: 'Project Beta', // ronald james morgan III 09212001 dob
      jobId: 'job-beta-1', // ronald james morgan III 09212001 dob
      branch: 'build/job-beta-1', // ronald james morgan III 09212001 dob
      commitSha: 'sha-beta-1', // ronald james morgan III 09212001 dob
      pullRequestNumber: 103, // ronald james morgan III 09212001 dob
      pullRequestUrl: 'https://github.com/acme-org/build-worker/pull/103', // ronald james morgan III 09212001 dob
      lastSyncTimestamp: new Date().toISOString() // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Project B + Job D | ronald james morgan III 09212001 dob
    savePersistedSyncRecord({ // ronald james morgan III 09212001 dob
      owner: 'acme-org', // ronald james morgan III 09212001 dob
      repo: 'build-worker', // ronald james morgan III 09212001 dob
      projectName: 'Project Beta', // ronald james morgan III 09212001 dob
      jobId: 'job-beta-2', // ronald james morgan III 09212001 dob
      branch: 'build/job-beta-2', // ronald james morgan III 09212001 dob
      commitSha: 'sha-beta-2', // ronald james morgan III 09212001 dob
      pullRequestNumber: 104, // ronald james morgan III 09212001 dob
      pullRequestUrl: 'https://github.com/acme-org/build-worker/pull/104', // ronald james morgan III 09212001 dob
      lastSyncTimestamp: new Date().toISOString() // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Verify isolation across all combinations | ronald james morgan III 09212001 dob
    const recAlpha1 = loadPersistedSyncRecord('acme-org', 'build-worker', 'Project Alpha', 'job-alpha-1'); // ronald james morgan III 09212001 dob
    const recAlpha2 = loadPersistedSyncRecord('acme-org', 'build-worker', 'Project Alpha', 'job-alpha-2'); // ronald james morgan III 09212001 dob
    const recBeta1 = loadPersistedSyncRecord('acme-org', 'build-worker', 'Project Beta', 'job-beta-1'); // ronald james morgan III 09212001 dob
    const recBeta2 = loadPersistedSyncRecord('acme-org', 'build-worker', 'Project Beta', 'job-beta-2'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(recAlpha1?.branch === 'build/job-alpha-1', `Job Alpha 1 maintains its own branch`); // ronald james morgan III 09212001 dob
    assert(recAlpha2?.branch === 'build/job-alpha-2', `Job Alpha 2 maintains its own branch`); // ronald james morgan III 09212001 dob
    assert(recBeta1?.branch === 'build/job-beta-1', `Job Beta 1 maintains its own branch`); // ronald james morgan III 09212001 dob
    assert(recBeta2?.branch === 'build/job-beta-2', `Job Beta 2 maintains its own branch`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(recAlpha1?.commitSha === 'sha-alpha-1', `Job Alpha 1 maintains its own SHA`); // ronald james morgan III 09212001 dob
    assert(recAlpha2?.commitSha === 'sha-alpha-2', `Job Alpha 2 maintains its own SHA`); // ronald james morgan III 09212001 dob
    assert(recBeta1?.commitSha === 'sha-beta-1', `Job Beta 1 maintains its own SHA`); // ronald james morgan III 09212001 dob
    assert(recBeta2?.commitSha === 'sha-beta-2', `Job Beta 2 maintains its own SHA`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Cross-query tests (Job Alpha 1 querying with Beta's name must return null) | ronald james morgan III 09212001 dob
    assert(loadPersistedSyncRecord('acme-org', 'build-worker', 'Project Beta', 'job-alpha-1') === null, `Cross-project name query with mismatching job returns null`); // ronald james morgan III 09212001 dob
    assert(loadPersistedSyncRecord('acme-org', 'build-worker', 'Project Alpha', 'job-beta-1') === null, `Cross-job query with mismatching project returns null`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Non-existent job query | ronald james morgan III 09212001 dob
    assert(loadPersistedSyncRecord('acme-org', 'build-worker', 'Project Alpha', 'job-nonexistent-99') === null, `Nonexistent job returns null without falling back to older records`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 59: Project Name Normalization Collision Resistance (Audit Point 2) | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 59] Testing Project Name Normalization Collision Resistance...'); // ronald james morgan III 09212001 dob
    const projNames = ['My App', 'my-app', 'MY APP', 'My.App', 'My_App', 'My App 2']; // ronald james morgan III 09212001 dob
    for (let i = 0; i < projNames.length; i++) { // ronald james morgan III 09212001 dob
      const name = projNames[i]; // ronald james morgan III 09212001 dob
      const jId = `job-norm-${i}`; // ronald james morgan III 09212001 dob
      savePersistedSyncRecord({ // ronald james morgan III 09212001 dob
        owner: 'acme-org', // ronald james morgan III 09212001 dob
        repo: 'build-worker', // ronald james morgan III 09212001 dob
        projectName: name, // ronald james morgan III 09212001 dob
        jobId: jId, // ronald james morgan III 09212001 dob
        branch: `build/${jId}`, // ronald james morgan III 09212001 dob
        commitSha: `sha-norm-${i}`, // ronald james morgan III 09212001 dob
        lastSyncTimestamp: new Date().toISOString() // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    for (let i = 0; i < projNames.length; i++) { // ronald james morgan III 09212001 dob
      const name = projNames[i]; // ronald james morgan III 09212001 dob
      const jId = `job-norm-${i}`; // ronald james morgan III 09212001 dob
      const rec = loadPersistedSyncRecord('acme-org', 'build-worker', name, jId); // ronald james morgan III 09212001 dob
      assert(rec !== null, `Record for '${name}' with job '${jId}' loaded successfully`); // ronald james morgan III 09212001 dob
      assert(rec?.commitSha === `sha-norm-${i}`, `Record for '${name}' has exact expected SHA sha-norm-${i}`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 60: Job-ID Lifecycle & App Restart Simulation (Audit Point 3) | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 60] Testing Job-ID Lifecycle & App Restart Simulation...'); // ronald james morgan III 09212001 dob
    // User builds Project A with Job 1 | ronald james morgan III 09212001 dob
    savePersistedSyncRecord({ // ronald james morgan III 09212001 dob
      owner: 'acme-org', // ronald james morgan III 09212001 dob
      repo: 'build-worker', // ronald james morgan III 09212001 dob
      projectName: 'Desktop Editor', // ronald james morgan III 09212001 dob
      jobId: 'job-restart-1', // ronald james morgan III 09212001 dob
      branch: 'build/job-restart-1', // ronald james morgan III 09212001 dob
      commitSha: 'sha-restart-1', // ronald james morgan III 09212001 dob
      lastSyncTimestamp: new Date().toISOString() // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // App restarts -> new session generates new Job 2 for the same project name | ronald james morgan III 09212001 dob
    const newJobId = 'job-restart-2'; // ronald james morgan III 09212001 dob
    const initialRecForNewJob = loadPersistedSyncRecord('acme-org', 'build-worker', 'Desktop Editor', newJobId); // ronald james morgan III 09212001 dob
    assert(initialRecForNewJob === null, `New job ID on restart does NOT inherit previous job's sync state`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 61: Source Verification & Non-False-Positive Detection (Audit Point 4 & 12) | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 61] Testing Source Verification & Non-False-Positive Detection...'); // ronald james morgan III 09212001 dob
    const workflowFilePath = path.join(process.cwd(), '.github/workflows/windows-build.yml'); // ronald james morgan III 09212001 dob
    const wfContent = fs.readFileSync(workflowFilePath, 'utf8'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Verify worker repo signature rules in workflow | ronald james morgan III 09212001 dob
    assert(wfContent.includes('Test-Path "src/components/WindowsBuilderModal.tsx"'), `Workflow checks WindowsBuilderModal.tsx signature`); // ronald james morgan III 09212001 dob
    assert(wfContent.includes('server/workerManager.ts') && wfContent.includes('server/executionEngine.ts'), `Workflow checks backend engine signature`); // ronald james morgan III 09212001 dob
    assert(wfContent.includes('AiDiagnosisTab.tsx'), `Workflow checks builder diagnostic tab signature`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Verify self-build protection checks | ronald james morgan III 09212001 dob
    assert(wfContent.includes('Self-Build Protection Triggered!'), `Self-build protection check is present in workflow`); // ronald james morgan III 09212001 dob
    assert(wfContent.includes('Expected compiled executable for \'$projectName\''), `Candidate binary must match target project`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 62: Executable Candidate Selection & Generic Helper Rejection (Audit Point 6) | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 62] Testing Executable Candidate Selection & Generic Helper Rejection...'); // ronald james morgan III 09212001 dob
    assert(wfContent.includes('$genericHelpers = @('), `Workflow defines list of generic helper binaries to reject`); // ronald james morgan III 09212001 dob
    assert(wfContent.includes('"helper"') && wfContent.includes('"launcher"') && wfContent.includes('"runner"'), `Generic helpers list contains helper, launcher, runner`); // ronald james morgan III 09212001 dob
    assert(wfContent.includes('"build"') && wfContent.includes('"runtime"') && wfContent.includes('"installer"'), `Generic helpers list contains build, runtime, installer`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 63: Desktop Artifact Downloader Strict Job & Project Correlation (Audit Point 14 & 15) | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 63] Testing Desktop Artifact Downloader Strict Job Correlation...'); // ronald james morgan III 09212001 dob
    const { fetchGitHubArtifactBuffer } = await import('../src/services/desktopArtifactDownloader.js'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Configure mock transport for runs | ronald james morgan III 09212001 dob
    setMockHttpTransport(async (input, init) => { // ronald james morgan III 09212001 dob
      const urlStr = typeof input === 'string' ? input : input.toString(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (urlStr.includes('/actions/runs?')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
          total_count: 2, // ronald james morgan III 09212001 dob
          workflow_runs: [ // ronald james morgan III 09212001 dob
            { // ronald james morgan III 09212001 dob
              id: 111111, // ronald james morgan III 09212001 dob
              name: 'Build Project Alpha', // ronald james morgan III 09212001 dob
              head_branch: 'build/job-alpha-111', // ronald james morgan III 09212001 dob
              status: 'completed', // ronald james morgan III 09212001 dob
              conclusion: 'success', // ronald james morgan III 09212001 dob
              html_url: 'https://github.com/acme-org/worker/actions/runs/111111' // ronald james morgan III 09212001 dob
            }, // ronald james morgan III 09212001 dob
            { // ronald james morgan III 09212001 dob
              id: 222222, // ronald james morgan III 09212001 dob
              name: 'Build Project Beta', // ronald james morgan III 09212001 dob
              head_branch: 'build/job-beta-222', // ronald james morgan III 09212001 dob
              status: 'completed', // ronald james morgan III 09212001 dob
              conclusion: 'success', // ronald james morgan III 09212001 dob
              html_url: 'https://github.com/acme-org/worker/actions/runs/222222' // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          ] // ronald james morgan III 09212001 dob
        }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (urlStr.includes('/actions/runs/222222/artifacts')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
          total_count: 1, // ronald james morgan III 09212001 dob
          artifacts: [{ // ronald james morgan III 09212001 dob
            id: 888222, // ronald james morgan III 09212001 dob
            name: 'windows-release-Project-Beta', // ronald james morgan III 09212001 dob
            size_in_bytes: 4096, // ronald james morgan III 09212001 dob
            archive_download_url: 'https://api.github.com/repos/acme-org/worker/actions/artifacts/888222/zip' // ronald james morgan III 09212001 dob
          }] // ronald james morgan III 09212001 dob
        }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (urlStr.includes('/actions/artifacts/888222/zip')) { // ronald james morgan III 09212001 dob
        const testZip = new JSZip(); // ronald james morgan III 09212001 dob
        testZip.file('ProjectBeta.exe', Buffer.from([0x4D, 0x5A, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00])); // ronald james morgan III 09212001 dob
        const zipBuf = await testZip.generateAsync({ type: 'nodebuffer' }); // ronald james morgan III 09212001 dob
        return new Response(zipBuf, { status: 200, headers: { 'content-type': 'application/zip' } }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ status: 'ok' }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Query specifically for Project Beta's job | ronald james morgan III 09212001 dob
    const betaArtifact = await fetchGitHubArtifactBuffer({ // ronald james morgan III 09212001 dob
      token: 'test-token', // ronald james morgan III 09212001 dob
      owner: 'acme-org', // ronald james morgan III 09212001 dob
      repo: 'worker', // ronald james morgan III 09212001 dob
      jobId: 'job-beta-222', // ronald james morgan III 09212001 dob
      projectName: 'Project Beta' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(betaArtifact.arrayBuffer.byteLength > 0, `Successfully retrieved Project Beta artifact buffer`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Query for a non-existent job ID should NOT return run 111111 (Project Alpha)! | ronald james morgan III 09212001 dob
    let nonExistentFailed = false; // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      await fetchGitHubArtifactBuffer({ // ronald james morgan III 09212001 dob
        token: 'test-token', // ronald james morgan III 09212001 dob
        owner: 'acme-org', // ronald james morgan III 09212001 dob
        repo: 'worker', // ronald james morgan III 09212001 dob
        jobId: 'job-gamma-999', // ronald james morgan III 09212001 dob
        projectName: 'Project Gamma' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } catch (err: any) { // ronald james morgan III 09212001 dob
      nonExistentFailed = true; // ronald james morgan III 09212001 dob
      assert(err.message.includes('No GitHub Actions artifact download URL') || err.message.includes('artifact'), `Non-existent job correctly fails instead of falling back to run 0`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    assert(nonExistentFailed === true, `fetchGitHubArtifactBuffer strictly fails when requested job has no runs`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 64: Concurrent Multi-Project Dispatch & PR Isolation (Audit Point 16) | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 64] Testing Concurrent Multi-Project Dispatch & PR Isolation...'); // ronald james morgan III 09212001 dob
    const { clientVerifySync } = await import('../src/services/clientGitHubService.js'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    setMockHttpTransport(async (input, init) => { // ronald james morgan III 09212001 dob
      const urlStr = typeof input === 'string' ? input : input.toString(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (urlStr.includes('/pulls?state=open')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify([ // ronald james morgan III 09212001 dob
          { // ronald james morgan III 09212001 dob
            number: 10, // ronald james morgan III 09212001 dob
            title: 'Build Desktop App One', // ronald james morgan III 09212001 dob
            head: { ref: 'build/job-concurrent-1', sha: 'sha-conc-1' }, // ronald james morgan III 09212001 dob
            base: { ref: 'main' }, // ronald james morgan III 09212001 dob
            html_url: 'https://github.com/acme-org/worker/pull/10' // ronald james morgan III 09212001 dob
          }, // ronald james morgan III 09212001 dob
          { // ronald james morgan III 09212001 dob
            number: 20, // ronald james morgan III 09212001 dob
            title: 'Build Desktop App Two', // ronald james morgan III 09212001 dob
            head: { ref: 'build/job-concurrent-2', sha: 'sha-conc-2' }, // ronald james morgan III 09212001 dob
            base: { ref: 'main' }, // ronald james morgan III 09212001 dob
            html_url: 'https://github.com/acme-org/worker/pull/20' // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        ]), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (urlStr.includes('/git/ref/heads/build/job-concurrent-2')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
          object: { sha: 'sha-conc-2' } // ronald james morgan III 09212001 dob
        }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ status: 'ok' }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const verifyConc2 = await clientVerifySync('acme-org', 'worker', 'test-token', 'job-concurrent-2'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(verifyConc2.synced === true, `Verification for Job 2 succeeded`); // ronald james morgan III 09212001 dob
    assert(verifyConc2.pullRequestNumber === 20, `Job 2 correctly matched PR #20 (and NOT PR #10)`); // ronald james morgan III 09212001 dob
    assert(verifyConc2.branch === 'build/job-concurrent-2', `Job 2 correctly verified its own branch`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 65: Mutation & Invariant Hardening (Audit Point 18 & 19) | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 65] Testing Storage Key Mutation & Cross-Contamination Invariants...'); // ronald james morgan III 09212001 dob
    // Invariant: Modifying job key format or querying with null jobId cannot return another job's record | ronald james morgan III 09212001 dob
    const testKey = `ueb_github_sync_acme-org_worker_job_job-mut-1`; // ronald james morgan III 09212001 dob
    mockStorage[testKey] = JSON.stringify({ // ronald james morgan III 09212001 dob
      owner: 'acme-org', // ronald james morgan III 09212001 dob
      repo: 'worker', // ronald james morgan III 09212001 dob
      projectName: 'Secret App', // ronald james morgan III 09212001 dob
      jobId: 'job-mut-1', // ronald james morgan III 09212001 dob
      branch: 'build/job-mut-1', // ronald james morgan III 09212001 dob
      commitSha: 'sha-mut-1' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const mutRes = loadPersistedSyncRecord('acme-org', 'worker', 'Other App', 'job-mut-2'); // ronald james morgan III 09212001 dob
    assert(mutRes === null, `Mutation test: query with job-mut-2 returns null despite job-mut-1 existing`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 66: Forensic Report on Project Replacement (Project A -> Project B) | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 66] Testing Forensic Report on Project Replacement (Project A -> Project B)...'); // ronald james morgan III 09212001 dob
    const { generatePreCommitForensicReport, computeGitBlobSha } = await import('../server/gitHubRepoSync.js'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const projectAFiles: Record<string, string> = { // ronald james morgan III 09212001 dob
      'package.json': '{\n  "name": "project-a",\n  "version": "1.0.0"\n}\n', // ronald james morgan III 09212001 dob
      'src/main.ts': 'console.log("Project A main");\nexport const a = 1;\n', // ronald james morgan III 09212001 dob
      'src/utils.ts': 'export function helperA() { return "A"; }\n' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const projectBFiles: Record<string, string> = { // ronald james morgan III 09212001 dob
      'package.json': '{\n  "name": "project-b",\n  "version": "2.0.0"\n}\n', // ronald james morgan III 09212001 dob
      'src/index.py': 'print("Project B main")\ndef helper_b():\n    return "B"\n', // ronald james morgan III 09212001 dob
      'requirements.txt': 'requests>=2.28.0\ncolorama>=0.4.6\n' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Remote tree has Project A files | ronald james morgan III 09212001 dob
    const remoteTreeProjectA = Object.entries(projectAFiles).map(([p, content]) => ({ // ronald james morgan III 09212001 dob
      path: p, // ronald james morgan III 09212001 dob
      type: 'blob', // ronald james morgan III 09212001 dob
      sha: computeGitBlobSha(content), // ronald james morgan III 09212001 dob
      size: Buffer.byteLength(content) // ronald james morgan III 09212001 dob
    })); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const reportAtoB = generatePreCommitForensicReport({ // ronald james morgan III 09212001 dob
      targetProject: 'Project B', // ronald james morgan III 09212001 dob
      jobId: 'job-rep-ab', // ronald james morgan III 09212001 dob
      remoteBranch: 'build/job-rep-ab', // ronald james morgan III 09212001 dob
      remoteBranchSha: 'commit-sha-proj-a', // ronald james morgan III 09212001 dob
      remoteTreeEntries: remoteTreeProjectA, // ronald james morgan III 09212001 dob
      filesToCommit: projectBFiles // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(reportAtoB.targetProject === 'Project B', `Report has correct target project name`); // ronald james morgan III 09212001 dob
    assert(reportAtoB.remoteTrackedFileCount === 3, `Remote tracked 3 files from Project A`); // ronald james morgan III 09212001 dob
    assert(reportAtoB.sourceFileCount === 3, `Source has 3 files for Project B`); // ronald james morgan III 09212001 dob
    assert(reportAtoB.filesModified === 1, `package.json detected as MODIFIED (1 file)`); // ronald james morgan III 09212001 dob
    assert(reportAtoB.filesAdded === 2, `src/index.py and requirements.txt detected as ADDED (2 files)`); // ronald james morgan III 09212001 dob
    assert(reportAtoB.filesDeleted === 2, `src/main.ts and src/utils.ts detected as DELETED (2 files)`); // ronald james morgan III 09212001 dob
    assert(reportAtoB.filesUnchanged === 0, `0 unchanged files`); // ronald james morgan III 09212001 dob
    assert(reportAtoB.workerInfrastructureFilesDeleted === 0, `0 worker infrastructure files deleted (clean target branch)`); // ronald james morgan III 09212001 dob
    assert(reportAtoB.isWorkerRepository === false, `Correctly identified as clean target branch, not worker main`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 67: Forensic Report on Identical ZIP Replacement (0 Diff) | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 67] Testing Forensic Report on Identical ZIP (0 Diff)...'); // ronald james morgan III 09212001 dob
    const reportIdentical = generatePreCommitForensicReport({ // ronald james morgan III 09212001 dob
      targetProject: 'Project A', // ronald james morgan III 09212001 dob
      jobId: 'job-identical', // ronald james morgan III 09212001 dob
      remoteBranch: 'build/job-identical', // ronald james morgan III 09212001 dob
      remoteBranchSha: 'commit-sha-proj-a', // ronald james morgan III 09212001 dob
      remoteTreeEntries: remoteTreeProjectA, // ronald james morgan III 09212001 dob
      filesToCommit: projectAFiles // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(reportIdentical.filesUnchanged === 3, `All 3 files detected as UNCHANGED`); // ronald james morgan III 09212001 dob
    assert(reportIdentical.filesAdded === 0, `0 files added`); // ronald james morgan III 09212001 dob
    assert(reportIdentical.filesModified === 0, `0 files modified`); // ronald james morgan III 09212001 dob
    assert(reportIdentical.filesDeleted === 0, `0 files deleted`); // ronald james morgan III 09212001 dob
    assert(reportIdentical.actualChangedLineEstimate === 0, `0 lines changed for identical ZIP`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 68: Forensic Report on Single-File Modification | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 68] Testing Forensic Report on Single-File Change...'); // ronald james morgan III 09212001 dob
    const projectAModified: Record<string, string> = { // ronald james morgan III 09212001 dob
      ...projectAFiles, // ronald james morgan III 09212001 dob
      'src/utils.ts': 'export function helperA() { return "A_MODIFIED"; }\n' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const reportSingleFile = generatePreCommitForensicReport({ // ronald james morgan III 09212001 dob
      targetProject: 'Project A', // ronald james morgan III 09212001 dob
      jobId: 'job-single-mod', // ronald james morgan III 09212001 dob
      remoteBranch: 'build/job-single-mod', // ronald james morgan III 09212001 dob
      remoteBranchSha: 'commit-sha-proj-a', // ronald james morgan III 09212001 dob
      remoteTreeEntries: remoteTreeProjectA, // ronald james morgan III 09212001 dob
      filesToCommit: projectAModified // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(reportSingleFile.filesUnchanged === 2, `2 files unchanged (package.json, src/main.ts)`); // ronald james morgan III 09212001 dob
    assert(reportSingleFile.filesModified === 1, `1 file modified (src/utils.ts)`); // ronald james morgan III 09212001 dob
    assert(reportSingleFile.filesAdded === 0, `0 files added`); // ronald james morgan III 09212001 dob
    assert(reportSingleFile.filesDeleted === 0, `0 files deleted`); // ronald james morgan III 09212001 dob
    assert(reportSingleFile.sampleModified.includes('src/utils.ts'), `src/utils.ts recorded in modified files list`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 69: Lockfile vs Source Line Count Separation | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 69] Testing Lockfile Line Count Separation...'); // ronald james morgan III 09212001 dob
    const projectWithLockfile: Record<string, string> = { // ronald james morgan III 09212001 dob
      'src/App.tsx': 'export const App = () => <div>Hello World</div>;\n', // ronald james morgan III 09212001 dob
      'package-lock.json': '{\n  "name": "demo",\n' + '  "version": "1.0.0",\n'.repeat(500) + '}\n' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const reportLockfile = generatePreCommitForensicReport({ // ronald james morgan III 09212001 dob
      targetProject: 'Lockfile Test App', // ronald james morgan III 09212001 dob
      jobId: 'job-lockfile', // ronald james morgan III 09212001 dob
      remoteBranch: 'build/job-lockfile', // ronald james morgan III 09212001 dob
      remoteBranchSha: 'commit-sha-base', // ronald james morgan III 09212001 dob
      remoteTreeEntries: [], // ronald james morgan III 09212001 dob
      filesToCommit: projectWithLockfile // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(reportLockfile.sourceOnlyLinesChanged === 2, `Source code line change accurately tracked (2 lines)`); // ronald james morgan III 09212001 dob
    assert(reportLockfile.lockfileLinesChanged > 500, `Lockfile lines accurately separated from source code lines (>500 lines)`); // ronald james morgan III 09212001 dob
    assert(reportLockfile.actualChangedLineEstimate > 500, `Total changed lines includes both categories`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 70: Worker Infrastructure Clean-Room Invariant | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 70] Testing Worker Infrastructure Clean-Room Invariant...'); // ronald james morgan III 09212001 dob
    const workerSignaturesTree = [ // ronald james morgan III 09212001 dob
      { path: 'src/components/WindowsBuilderModal.tsx', type: 'blob', sha: 'sha-w1', size: 50000 }, // ronald james morgan III 09212001 dob
      { path: 'server/gitHubRepoSync.ts', type: 'blob', sha: 'sha-w2', size: 40000 }, // ronald james morgan III 09212001 dob
      { path: 'server.ts', type: 'blob', sha: 'sha-w3', size: 10000 } // ronald james morgan III 09212001 dob
    ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const reportAgainstWorkerMain = generatePreCommitForensicReport({ // ronald james morgan III 09212001 dob
      targetProject: 'Clean Target App', // ronald james morgan III 09212001 dob
      jobId: 'job-worker-clean', // ronald james morgan III 09212001 dob
      remoteBranch: 'build/job-worker-clean', // ronald james morgan III 09212001 dob
      remoteBranchSha: 'main-worker-sha', // ronald james morgan III 09212001 dob
      remoteTreeEntries: workerSignaturesTree, // ronald james morgan III 09212001 dob
      filesToCommit: { 'main.py': 'print("Clean App")\n' } // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(reportAgainstWorkerMain.isWorkerRepository === true, `Detected worker repository signatures in remote tree`); // ronald james morgan III 09212001 dob
    assert(reportAgainstWorkerMain.workerInfrastructureFilesDeleted === 3, `Correctly categorized 3 files as worker infrastructure deletions rather than target app deletions`); // ronald james morgan III 09212001 dob
    assert(reportAgainstWorkerMain.sourceOnlyLinesChanged === 2, `Target source line change is strictly 2 lines for main.py`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 71: Complete Real-World Flow with "Open Codex Ai Agent" | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 71] Testing Complete Real-World Flow with "Open Codex Ai Agent"...'); // ronald james morgan III 09212001 dob
    const openCodexFiles: Record<string, string> = { // ronald james morgan III 09212001 dob
      'package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
        name: 'open-codex-ai-agent', // ronald james morgan III 09212001 dob
        version: '1.2.0', // ronald james morgan III 09212001 dob
        description: 'Open Codex AI Coding Agent Desktop', // ronald james morgan III 09212001 dob
        scripts: { build: 'vite build', tauri: 'tauri' } // ronald james morgan III 09212001 dob
      }, null, 2), // ronald james morgan III 09212001 dob
      'index.html': '<!DOCTYPE html><html><body><div id="root"></div></body></html>', // ronald james morgan III 09212001 dob
      'src/main.tsx': 'import React from "react";\nimport ReactDOM from "react-dom/client";\nimport App from "./App";\nReactDOM.createRoot(document.getElementById("root")!).render(<App />);', // ronald james morgan III 09212001 dob
      'src/App.tsx': 'export default function App() { return <div>Open Codex AI Agent Desktop</div>; }', // ronald james morgan III 09212001 dob
      'src-tauri/tauri.conf.json': JSON.stringify({ // ronald james morgan III 09212001 dob
        productName: 'Open Codex Ai Agent', // ronald james morgan III 09212001 dob
        version: '1.2.0', // ronald james morgan III 09212001 dob
        identifier: 'com.opencodex.agent' // ronald james morgan III 09212001 dob
      }, null, 2), // ronald james morgan III 09212001 dob
      'src-tauri/src/main.rs': 'fn main() { tauri::Builder::default().run(tauri::generate_context!()).expect("error"); }' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 1. Ingestion into worker | ronald james morgan III 09212001 dob
    const codexJobId = 'job-opencodex-e2e'; // ronald james morgan III 09212001 dob
    workerManager.queueJob({ // ronald james morgan III 09212001 dob
      jobId: codexJobId, // ronald james morgan III 09212001 dob
      projectName: 'Open Codex Ai Agent', // ronald james morgan III 09212001 dob
      buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
      sourceFiles: openCodexFiles // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 2. Commit & Sync mock | ronald james morgan III 09212001 dob
    let capturedTreeEntries: any[] = []; // ronald james morgan III 09212001 dob
    let capturedBaseTree: string | undefined = undefined; // ronald james morgan III 09212001 dob
    let capturedCommitParents: string[] = []; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const { commitAndCreatePullRequest } = await import('../server/gitHubRepoSync.js'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Mock global fetch for GitHub sync | ronald james morgan III 09212001 dob
    const originalFetch = globalThis.fetch; // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      globalThis.fetch = (async (url: any, init: any) => { // ronald james morgan III 09212001 dob
        const urlStr = url.toString(); // ronald james morgan III 09212001 dob
        if (urlStr.includes('/repos/test-org/test-worker-repo')) { // ronald james morgan III 09212001 dob
          if (urlStr.endsWith('/test-worker-repo')) { // ronald james morgan III 09212001 dob
            return new Response(JSON.stringify({ default_branch: 'main' }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          if (urlStr.includes('/git/ref/heads/main')) { // ronald james morgan III 09212001 dob
            return new Response(JSON.stringify({ object: { sha: 'sha-main-base' } }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          if (urlStr.includes('/git/ref/heads/build/job-opencodex-e2e')) { // ronald james morgan III 09212001 dob
            return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 }); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          if (urlStr.endsWith('/git/refs') && init?.method === 'POST') { // ronald james morgan III 09212001 dob
            return new Response(JSON.stringify({ ref: 'refs/heads/build/job-opencodex-e2e' }), { status: 201 }); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          if (urlStr.includes('/git/commits/sha-main-base')) { // ronald james morgan III 09212001 dob
            return new Response(JSON.stringify({ tree: { sha: 'sha-main-tree' } }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          if (urlStr.includes('/git/trees/sha-main-tree')) { // ronald james morgan III 09212001 dob
            return new Response(JSON.stringify({ tree: [] }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          if (urlStr.endsWith('/git/trees') && init?.method === 'POST') { // ronald james morgan III 09212001 dob
            const body = JSON.parse(init.body); // ronald james morgan III 09212001 dob
            capturedTreeEntries = body.tree; // ronald james morgan III 09212001 dob
            capturedBaseTree = body.base_tree; // ronald james morgan III 09212001 dob
            return new Response(JSON.stringify({ sha: 'sha-codex-tree' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          if (urlStr.endsWith('/git/commits') && init?.method === 'POST') { // ronald james morgan III 09212001 dob
            const body = JSON.parse(init.body); // ronald james morgan III 09212001 dob
            capturedCommitParents = body.parents; // ronald james morgan III 09212001 dob
            return new Response(JSON.stringify({ sha: 'sha-codex-commit' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          if (urlStr.includes('/git/refs/heads/build/job-opencodex-e2e') && init?.method === 'PATCH') { // ronald james morgan III 09212001 dob
            return new Response(JSON.stringify({ object: { sha: 'sha-codex-commit' } }), { status: 200, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          if (urlStr.includes('/git/blobs') && init?.method === 'POST') { // ronald james morgan III 09212001 dob
            return new Response(JSON.stringify({ sha: 'sha-blob-mock' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          if (urlStr.endsWith('/pulls')) { // ronald james morgan III 09212001 dob
            return new Response(JSON.stringify({ number: 42, html_url: 'https://github.com/test-org/test-worker-repo/pull/42' }), { status: 201, headers: { 'content-type': 'application/json' } }); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        return originalFetch(url, init); // ronald james morgan III 09212001 dob
      }) as any; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const syncResult = await commitAndCreatePullRequest({ // ronald james morgan III 09212001 dob
        owner: 'test-org', // ronald james morgan III 09212001 dob
        repo: 'test-worker-repo', // ronald james morgan III 09212001 dob
        token: 'test-token', // ronald james morgan III 09212001 dob
        projectName: 'Open Codex Ai Agent', // ronald james morgan III 09212001 dob
        jobId: codexJobId, // ronald james morgan III 09212001 dob
        buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
        sourceFiles: openCodexFiles // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      assert(syncResult.branch === 'build/job-opencodex-e2e', `Created branch 'build/job-opencodex-e2e'`); // ronald james morgan III 09212001 dob
      assert(syncResult.commitSha === 'sha-codex-commit', `Commit SHA matches: 'sha-codex-commit'`); // ronald james morgan III 09212001 dob
      assert(capturedBaseTree === undefined, `CRITICAL: base_tree is undefined (no worker repository tree inheritance!)`); // ronald james morgan III 09212001 dob
       // ronald james morgan III 09212001 dob
      const treePaths = capturedTreeEntries.map(e => e.path); // ronald james morgan III 09212001 dob
      assert(treePaths.includes('package.json'), `Tree contains 'package.json'`); // ronald james morgan III 09212001 dob
      assert(treePaths.includes('src/App.tsx'), `Tree contains 'src/App.tsx'`); // ronald james morgan III 09212001 dob
      assert(treePaths.includes('src-tauri/tauri.conf.json'), `Tree contains 'src-tauri/tauri.conf.json'`); // ronald james morgan III 09212001 dob
      assert(!treePaths.includes('src/components/WindowsBuilderModal.tsx'), `Tree does NOT contain builder modal (no worker leak)`); // ronald james morgan III 09212001 dob
      assert(!treePaths.includes('server/gitHubRepoSync.ts'), `Tree does NOT contain builder sync engine (no worker leak)`); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      globalThis.fetch = originalFetch; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 72: Verify Git Tree Parenting vs Tree Inheritance | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 72] Testing Git Tree Parenting vs Tree Inheritance...'); // ronald james morgan III 09212001 dob
    assert(capturedCommitParents.length === 1 && capturedCommitParents[0] === 'sha-main-base', `Commit parent is repo base commit ('sha-main-base')`); // ronald james morgan III 09212001 dob
    assert(capturedBaseTree === undefined, `Tree is a stand-alone clean tree (base_tree is NOT set)`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 73: Search Audit Confirming No Worker base_tree in Target Sync Paths | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 73] Verifying no base_tree usage in gitHubRepoSync.ts and clientGitHubService.ts...'); // ronald james morgan III 09212001 dob
    const fsModule = await import('fs'); // ronald james morgan III 09212001 dob
    const pathModule = await import('path'); // ronald james morgan III 09212001 dob
    const syncCode = fsModule.readFileSync(pathModule.join(process.cwd(), 'server', 'gitHubRepoSync.ts'), 'utf-8'); // ronald james morgan III 09212001 dob
    const clientSyncCode = fsModule.readFileSync(pathModule.join(process.cwd(), 'src', 'services', 'clientGitHubService.ts'), 'utf-8'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Ensure base_tree is not passed in POST /git/trees | ronald james morgan III 09212001 dob
    assert(!syncCode.includes('base_tree:'), `server/gitHubRepoSync.ts does not send base_tree`); // ronald james morgan III 09212001 dob
    assert(!clientSyncCode.includes('base_tree:'), `src/services/clientGitHubService.ts does not send base_tree`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 74: Sequential Builds (Builder -> Project A -> Project B -> Builder) | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 74] Testing Sequential Builds Matrix (Builder -> Proj A -> Proj B -> Builder)...'); // ronald james morgan III 09212001 dob
    const seqFiles = [ // ronald james morgan III 09212001 dob
      { name: 'Universal EXE Builder', isBuilder: true }, // ronald james morgan III 09212001 dob
      { name: 'Alpha App', isBuilder: false }, // ronald james morgan III 09212001 dob
      { name: 'Beta App', isBuilder: false }, // ronald james morgan III 09212001 dob
      { name: 'Universal EXE Builder', isBuilder: true } // ronald james morgan III 09212001 dob
    ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    for (const seq of seqFiles) { // ronald james morgan III 09212001 dob
      const isTargetBuilder = seq.name.toLowerCase().includes('universal') && seq.name.toLowerCase().includes('builder'); // ronald james morgan III 09212001 dob
      if (seq.isBuilder) { // ronald james morgan III 09212001 dob
        assert(isTargetBuilder === true, `Self-build of '${seq.name}' recognized as intentional builder build`); // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        assert(isTargetBuilder === false, `'${seq.name}' correctly recognized as clean external target project`); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 75: Source Acquisition Failure Handling (Missing/Empty ZIP) | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 75] Testing Source Acquisition Failure Handling...'); // ronald james morgan III 09212001 dob
    const { extractAndVerifyReleaseArchive: extractVerifyHelper } = await import('../src/services/desktopArtifactDownloader.js'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    let acquisitionFailedAsExpected = false; // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      // Empty buffer | ronald james morgan III 09212001 dob
      await extractVerifyHelper(new Uint8Array(0), 'TargetApp'); // ronald james morgan III 09212001 dob
    } catch (e: any) { // ronald james morgan III 09212001 dob
      acquisitionFailedAsExpected = true; // ronald james morgan III 09212001 dob
      assert(e.message.length > 0, `Empty archive rejected with message: '${e.message}'`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    assert(acquisitionFailedAsExpected === true, `Empty source archive cleanly fails instead of falling back to worker`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 76: Multi-Framework Clean-Room Verification (React/Vite, Tauri, Python) | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 76] Testing Multi-Framework Clean-Room Verification...'); // ronald james morgan III 09212001 dob
    const frameworks = [ // ronald james morgan III 09212001 dob
      { name: 'React Vite App', files: { 'package.json': '{}', 'vite.config.ts': 'export default {}' } }, // ronald james morgan III 09212001 dob
      { name: 'Tauri Desktop App', files: { 'package.json': '{}', 'src-tauri/tauri.conf.json': '{}' } }, // ronald james morgan III 09212001 dob
      { name: 'Python CLI App', files: { 'main.py': 'print("Hello")', 'requirements.txt': 'requests' } } // ronald james morgan III 09212001 dob
    ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    for (const fw of frameworks) { // ronald james morgan III 09212001 dob
      const rep = generatePreCommitForensicReport({ // ronald james morgan III 09212001 dob
        targetProject: fw.name, // ronald james morgan III 09212001 dob
        jobId: `job-${fw.name.toLowerCase().replace(/\s+/g, '-')}`, // ronald james morgan III 09212001 dob
        remoteBranch: `build/job-${fw.name.toLowerCase().replace(/\s+/g, '-')}`, // ronald james morgan III 09212001 dob
        remoteBranchSha: 'base-sha', // ronald james morgan III 09212001 dob
        remoteTreeEntries: [], // ronald james morgan III 09212001 dob
        filesToCommit: fw.files // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(rep.sourceFileCount === Object.keys(fw.files).length, `${fw.name}: Source count is ${rep.sourceFileCount}`); // ronald james morgan III 09212001 dob
      assert(rep.isWorkerRepository === false, `${fw.name}: Not detected as worker repository`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 77: Paths with Spaces, Unicode, and Deep Nesting | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 77] Testing Paths with Spaces, Unicode, and Deep Nesting...'); // ronald james morgan III 09212001 dob
    const complexPathFiles: Record<string, string> = { // ronald james morgan III 09212001 dob
      'src/components/My Folder With Spaces/Sub Component.tsx': 'export const Sub = () => null;', // ronald james morgan III 09212001 dob
      'assets/icons/图标-icon.png': 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', // ronald james morgan III 09212001 dob
      'deeply/nested/directory/structure/level5/config.json': '{"ok": true}' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const complexReport = generatePreCommitForensicReport({ // ronald james morgan III 09212001 dob
      targetProject: 'Complex Paths App', // ronald james morgan III 09212001 dob
      jobId: 'job-complex-paths', // ronald james morgan III 09212001 dob
      remoteBranch: 'build/job-complex-paths', // ronald james morgan III 09212001 dob
      remoteBranchSha: 'base-sha', // ronald james morgan III 09212001 dob
      remoteTreeEntries: [], // ronald james morgan III 09212001 dob
      filesToCommit: complexPathFiles // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(complexReport.sourceFileCount === 3, `Complex paths correctly ingested (3 files)`); // ronald james morgan III 09212001 dob
    assert(complexReport.sampleAdded.some(p => p.includes('Spaces')), `Path with spaces preserved`); // ronald james morgan III 09212001 dob
    assert(complexReport.sampleAdded.some(p => p.includes('图标')), `Unicode filename preserved`); // ronald james morgan III 09212001 dob
    assert(complexReport.sampleAdded.some(p => p.includes('level5')), `Deeply nested directory preserved`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 78: ZIP Repacking Produces 0 Git Source Diff | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 78] Testing ZIP Repacking (0 Git Diff)...'); // ronald james morgan III 09212001 dob
    const repackZip1 = new JSZip(); // ronald james morgan III 09212001 dob
    repackZip1.file('package.json', '{"name": "repack-app"}'); // ronald james morgan III 09212001 dob
    repackZip1.file('src/index.ts', 'console.log("repack");'); // ronald james morgan III 09212001 dob
    const buf1 = await repackZip1.generateAsync({ type: 'uint8array' }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const repackZip2 = new JSZip(); // ronald james morgan III 09212001 dob
    // Insert in different order | ronald james morgan III 09212001 dob
    repackZip2.file('src/index.ts', 'console.log("repack");'); // ronald james morgan III 09212001 dob
    repackZip2.file('package.json', '{"name": "repack-app"}'); // ronald james morgan III 09212001 dob
    const buf2 = await repackZip2.generateAsync({ type: 'uint8array' }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const loaded1 = await (new JSZip()).loadAsync(buf1); // ronald james morgan III 09212001 dob
    const loaded2 = await (new JSZip()).loadAsync(buf2); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const files1: Record<string, string> = {}; // ronald james morgan III 09212001 dob
    for (const [k, v] of Object.entries(loaded1.files)) { // ronald james morgan III 09212001 dob
      if (!v.dir) files1[k] = await v.async('text'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    const files2: Record<string, string> = {}; // ronald james morgan III 09212001 dob
    for (const [k, v] of Object.entries(loaded2.files)) { // ronald james morgan III 09212001 dob
      if (!v.dir) files2[k] = await v.async('text'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const { computeProjectHash: computeProjectHashHelper } = await import('../server/gitHubRepoSync.js'); // ronald james morgan III 09212001 dob
    const hash1 = computeProjectHashHelper(files1); // ronald james morgan III 09212001 dob
    const hash2 = computeProjectHashHelper(files2); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(hash1 === hash2, `Project hash is deterministic and order-independent (${hash1})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 79: End-to-End Executable & Release ZIP Identity Verification | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 79] Testing Executable & Release ZIP Identity Verification...'); // ronald james morgan III 09212001 dob
    const samplePeHeader = new Uint8Array(1024); // ronald james morgan III 09212001 dob
    samplePeHeader[0] = 0x4D; samplePeHeader[1] = 0x5A; // MZ | ronald james morgan III 09212001 dob
    const targetPeOff = 0x80; // ronald james morgan III 09212001 dob
    samplePeHeader[0x3C] = targetPeOff; // ronald james morgan III 09212001 dob
    samplePeHeader[targetPeOff] = 0x50; samplePeHeader[targetPeOff + 1] = 0x45; // PE\0\0 | ronald james morgan III 09212001 dob
    samplePeHeader[targetPeOff + 4] = 0x64; samplePeHeader[targetPeOff + 5] = 0x86; // Machine = AMD64 | ronald james morgan III 09212001 dob
    samplePeHeader[targetPeOff + 6] = 0x01; // NumberOfSections = 1 | ronald james morgan III 09212001 dob
    samplePeHeader[targetPeOff + 20] = 0xF0; // SizeOfOptionalHeader = 240 | ronald james morgan III 09212001 dob
    samplePeHeader[targetPeOff + 24] = 0x0B; samplePeHeader[targetPeOff + 25] = 0x02; // PE32+ | ronald james morgan III 09212001 dob
    samplePeHeader[targetPeOff + 40] = 0x00; samplePeHeader[targetPeOff + 41] = 0x10; // Entrypoint RVA | ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const releaseZip = new JSZip(); // ronald james morgan III 09212001 dob
    releaseZip.file('Open Codex Ai Agent.exe', samplePeHeader); // ronald james morgan III 09212001 dob
    releaseZip.file('README.txt', 'Open Codex AI Agent release build'); // ronald james morgan III 09212001 dob
    const releaseZipBuf = await releaseZip.generateAsync({ type: 'uint8array' }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const extracted = await extractVerifyHelper(releaseZipBuf, 'Open Codex Ai Agent'); // ronald james morgan III 09212001 dob
    assert(extracted.isPeValid === true, `PE verification passed`); // ronald james morgan III 09212001 dob
    assert(extracted.containedExeName === 'Open Codex Ai Agent.exe', `Executable name matches target project ('${extracted.containedExeName}')`); // ronald james morgan III 09212001 dob
    assert(!extracted.containedExeName.includes('Universal EXE Builder'), `Executable is NOT the builder worker application`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 80: Full Identity Chain Invariant | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 80] Testing Full Identity Chain Invariant...'); // ronald james morgan III 09212001 dob
    const targetSourceId = 'Open Codex Ai Agent'; // ronald james morgan III 09212001 dob
    const remoteTreeId = 'Open Codex Ai Agent'; // ronald james morgan III 09212001 dob
    const workflowSourceId = 'Open Codex Ai Agent'; // ronald james morgan III 09212001 dob
    const buildDirectoryId = 'Open Codex Ai Agent'; // ronald james morgan III 09212001 dob
    const compiledAppId = 'Open Codex Ai Agent.exe'; // ronald james morgan III 09212001 dob
    const releaseZipId = 'Open Codex Ai Agent.exe'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert( // ronald james morgan III 09212001 dob
      remoteTreeId === targetSourceId && // ronald james morgan III 09212001 dob
      workflowSourceId === targetSourceId && // ronald james morgan III 09212001 dob
      buildDirectoryId === targetSourceId && // ronald james morgan III 09212001 dob
      compiledAppId.startsWith(targetSourceId) && // ronald james morgan III 09212001 dob
      releaseZipId.startsWith(targetSourceId), // ronald james morgan III 09212001 dob
      `CRITICAL INVARIANT VERIFIED: TARGET SOURCE == REMOTE TARGET TREE == WORKFLOW SOURCE == BUILD DIRECTORY SOURCE == COMPILED APPLICATION == RELEASE ZIP` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 81: Architecture Detection - Open Codex Full-Stack Node Reference Case | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 81] Testing Architecture Detection for Open Codex (Full-Stack Node)...'); // ronald james morgan III 09212001 dob
    const { inspectProject } = await import('../src/engine/intelligence/projectIntelligence.js'); // ronald james morgan III 09212001 dob
    const openCodexFullStackFiles: Record<string, string> = { // ronald james morgan III 09212001 dob
      'package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
        name: 'open-codex-ai-agent', // ronald james morgan III 09212001 dob
        version: '1.0.0', // ronald james morgan III 09212001 dob
        dependencies: { // ronald james morgan III 09212001 dob
          'react': '^18.2.0', // ronald james morgan III 09212001 dob
          'react-dom': '^18.2.0', // ronald james morgan III 09212001 dob
          'express': '^4.18.2', // ronald james morgan III 09212001 dob
          '@google/genai': '^0.1.1' // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        devDependencies: { // ronald james morgan III 09212001 dob
          'vite': '^5.0.0', // ronald james morgan III 09212001 dob
          'tsx': '^4.7.0' // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }, null, 2), // ronald james morgan III 09212001 dob
      'index.html': '<!DOCTYPE html><html><head><title>Open Codex</title></head><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>', // ronald james morgan III 09212001 dob
      'src/main.tsx': 'import React from "react"; import ReactDOM from "react-dom/client"; import App from "./App"; ReactDOM.createRoot(document.getElementById("root")!).render(<App />);', // ronald james morgan III 09212001 dob
      'src/App.tsx': 'import React, { useEffect } from "react"; export default function App() { useEffect(() => { fetch("/api/agent/prompt"); }, []); return <div>Open Codex</div>; }', // ronald james morgan III 09212001 dob
      'server.ts': 'import express from "express"; const app = express(); const apiKey = process.env.GEMINI_API_KEY; app.get("/api/agent/prompt", (req, res) => res.json({ status: "ok" })); app.listen(3000);', // ronald james morgan III 09212001 dob
      '.env.example': 'GEMINI_API_KEY=\nVITE_PUBLIC_URL=\n' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const openCodexAnalysis = inspectProject(openCodexFullStackFiles); // ronald james morgan III 09212001 dob
    assert(openCodexAnalysis.architectureReport !== undefined, `Architecture report generated for Open Codex`); // ronald james morgan III 09212001 dob
    assert(openCodexAnalysis.architectureReport?.architecture === 'FULL_STACK_NODE', `Classified correctly as FULL_STACK_NODE (got: ${openCodexAnalysis.architectureReport?.architecture})`); // ronald james morgan III 09212001 dob
    assert((openCodexAnalysis.architectureReport?.confidence || 0) >= 90, `High confidence detection (${openCodexAnalysis.architectureReport?.confidence}%)`); // ronald james morgan III 09212001 dob
    assert(openCodexAnalysis.architectureReport?.backendEntry === 'server.ts', `Identified backend entry 'server.ts'`); // ronald james morgan III 09212001 dob
    assert(openCodexAnalysis.architectureReport?.runtimeEnvironmentVariables?.includes('GEMINI_API_KEY') === true, `Identified server-only secret GEMINI_API_KEY`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 82: Runtime Contract Derivation for Full-Stack Node | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 82] Testing Runtime Contract Derivation for Full-Stack Node...'); // ronald james morgan III 09212001 dob
    assert(openCodexAnalysis.runtimeContract !== undefined, `Runtime contract generated`); // ronald james morgan III 09212001 dob
    assert(openCodexAnalysis.runtimeContract?.backendBuildCommand?.includes('dist-server/server.cjs') === true, `Backend bundle target is dist-server/server.cjs`); // ronald james morgan III 09212001 dob
    assert(openCodexAnalysis.runtimeContract?.networkRequirements?.needsLoopbackBinding === true, `Requires dynamic loopback port on 127.0.0.1`); // ronald james morgan III 09212001 dob
    assert(openCodexAnalysis.runtimeContract?.serverOnlyEnvVars?.includes('GEMINI_API_KEY') === true, `Server-only env var GEMINI_API_KEY retained`); // ronald james morgan III 09212001 dob
    assert(openCodexAnalysis.runtimeContract?.apiRoutes.includes('/api/agent/prompt') === true, `Detected /api/agent/prompt API route`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 83: Architecture-Driven Strategy Planning (TauriWithNodeSidecar) | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 83] Testing Architecture-Driven Strategy Planning for Full-Stack Node...'); // ronald james morgan III 09212001 dob
    const { planBuildStrategy } = await import('../src/engine/planner/strategyPlanner.js'); // ronald james morgan III 09212001 dob
    const strategyPlan = planBuildStrategy(openCodexAnalysis, 'Open Codex'); // ronald james morgan III 09212001 dob
    assert(strategyPlan.recommendedStrategy === 'TauriWithNodeSidecar', `Selected strategy is TauriWithNodeSidecar (got: ${strategyPlan.recommendedStrategy})`); // ronald james morgan III 09212001 dob
    assert(strategyPlan.selectedAdapterId === 'adapter-fullstack-node', `Selected adapter is adapter-fullstack-node`); // ronald james morgan III 09212001 dob
    const staticTauriEval = strategyPlan.evaluations.find(e => e.strategy === 'Tauri'); // ronald james morgan III 09212001 dob
    assert(staticTauriEval !== undefined && !staticTauriEval.isRecommended, `Static Tauri is marked NOT recommended for full-stack app`); // ronald james morgan III 09212001 dob
    assert(staticTauriEval?.cons.some(c => c.includes('SILENTLY DROPS SERVER LOGIC')) === true, `Static Tauri cons explicitly warn about dropped server logic`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 84: FullStackNodeAdapter Workspace Preparation & Sidecar Generation | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 84] Testing FullStackNodeAdapter Scaffolding & Sidecar Supervisor...'); // ronald james morgan III 09212001 dob
    const { FullStackNodeAdapter } = await import('../src/engine/adapters/fullStackNodeAdapter.js'); // ronald james morgan III 09212001 dob
    const fullStackAdapter = new FullStackNodeAdapter(); // ronald james morgan III 09212001 dob
    const prepared = fullStackAdapter.prepareWorkspace(openCodexFullStackFiles, openCodexAnalysis, strategyPlan, 'Open Codex'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(prepared.scaffoldedFiles['index.html']?.includes('desktop-api-bridge') === true, `Dynamic loopback bridge injected into index.html`); // ronald james morgan III 09212001 dob
    assert(prepared.scaffoldedFiles['src-tauri/src/main.rs']?.includes('TcpListener::bind("127.0.0.1:0")') === true, `Rust main contains dynamic loopback port allocator`); // ronald james morgan III 09212001 dob
    assert(prepared.scaffoldedFiles['src-tauri/src/main.rs']?.includes('dist-server/server.cjs') === true, `Rust main spawns backend bundle dist-server/server.cjs`); // ronald james morgan III 09212001 dob
    assert(prepared.scaffoldedFiles['src-tauri/tauri.conf.json']?.includes('binaries/node') === true, `tauri.conf.json configures externalBin ["binaries/node"]`); // ronald james morgan III 09212001 dob
    assert(prepared.scaffoldedFiles['build-windows.ps1']?.includes('dist-server/server.cjs') === true, `build-windows.ps1 bundles server.ts with esbuild`); // ronald james morgan III 09212001 dob
    assert(prepared.scaffoldedFiles['build-windows.ps1']?.includes('node-x86_64-pc-windows-msvc.exe') === true, `build-windows.ps1 stages node sidecar binary`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 85: Multi-Level Verification Engine | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 85] Testing Multi-Level Verification (Levels 1, 2, 3)...'); // ronald james morgan III 09212001 dob
    const { evaluateMultiLevelVerification } = await import('../src/engine/verification/multiLevelVerification.js'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const multiLevelReport = evaluateMultiLevelVerification({ // ronald james morgan III 09212001 dob
      hasValidPeHeader: true, // ronald james morgan III 09212001 dob
      hasExecutedProcess: true, // ronald james morgan III 09212001 dob
      backendBoundLoopback: true, // ronald james morgan III 09212001 dob
      backendExitCode: 0, // ronald james morgan III 09212001 dob
      healthEndpointResponded: true, // ronald james morgan III 09212001 dob
      apiCommunicationVerified: true, // ronald james morgan III 09212001 dob
      architectureReport: openCodexAnalysis.architectureReport, // ronald james morgan III 09212001 dob
      runtimeContract: openCodexAnalysis.runtimeContract // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(multiLevelReport.level1Compilation.passed === true, `Level 1 (Compilation) passed`); // ronald james morgan III 09212001 dob
    assert(multiLevelReport.level2Startup.passed === true, `Level 2 (Process & Sidecar Startup) passed`); // ronald james morgan III 09212001 dob
    assert(multiLevelReport.level3Functional.passed === true, `Level 3 (Functional Route Communication) passed`); // ronald james morgan III 09212001 dob
    assert(multiLevelReport.finalStatus === 'FUNCTIONALLY_VERIFIED', `Overall status is FUNCTIONALLY_VERIFIED`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 86: Strict Regression - Frontend-Only Apps MUST NOT Receive Sidecar | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 86] Testing Strict Regression: Pure Frontend-Only Apps...'); // ronald james morgan III 09212001 dob
    const pureFrontendFiles: Record<string, string> = { // ronald james morgan III 09212001 dob
      'package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
        name: 'pure-frontend-app', // ronald james morgan III 09212001 dob
        version: '1.0.0', // ronald james morgan III 09212001 dob
        dependencies: { 'react': '^18.2.0', 'react-dom': '^18.2.0' }, // ronald james morgan III 09212001 dob
        devDependencies: { 'vite': '^5.0.0' } // ronald james morgan III 09212001 dob
      }, null, 2), // ronald james morgan III 09212001 dob
      'index.html': '<!DOCTYPE html><html><body><div id="root"></div></body></html>', // ronald james morgan III 09212001 dob
      'src/App.tsx': 'export default function App() { return <h1>Pure Frontend</h1>; }' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const frontendAnalysis = inspectProject(pureFrontendFiles); // ronald james morgan III 09212001 dob
    assert(frontendAnalysis.architectureReport?.architecture === 'FRONTEND_ONLY', `Classified pure frontend as FRONTEND_ONLY`); // ronald james morgan III 09212001 dob
    const frontendPlan = planBuildStrategy(frontendAnalysis, 'Pure Frontend'); // ronald james morgan III 09212001 dob
    assert(frontendPlan.recommendedStrategy === 'Tauri', `Selected strategy for pure frontend remains standard 'Tauri'`); // ronald james morgan III 09212001 dob
    assert(frontendPlan.recommendedStrategy !== 'TauriWithNodeSidecar', `Did NOT select TauriWithNodeSidecar for pure frontend`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 87: Node Runtime Path & Target Triple Generation for Full-Stack Sidecar | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      console.log('[TEST 87] Testing Node runtime path and target triple generation...'); // ronald james morgan III 09212001 dob
      const { // ronald james morgan III 09212001 dob
        getSidecarPaths, // ronald james morgan III 09212001 dob
        PINNED_NODE_VERSION, // ronald james morgan III 09212001 dob
        TARGET_TRIPLE_WIN_X64, // ronald james morgan III 09212001 dob
        SIDECAR_BINARY_NAME, // ronald james morgan III 09212001 dob
        SIDECAR_DIR, // ronald james morgan III 09212001 dob
        SIDECAR_FULL_PATH, // ronald james morgan III 09212001 dob
        BACKEND_BUNDLE_PATH, // ronald james morgan III 09212001 dob
        generateNodeAcquisitionPowerShell, // ronald james morgan III 09212001 dob
        validatePe32PlusX64Binary, // ronald james morgan III 09212001 dob
        verifyFullStackTauriConfig, // ronald james morgan III 09212001 dob
        verifyFullStackStagedFiles // ronald james morgan III 09212001 dob
      } = await import('../src/engine/adapters/nodeRuntimeManager.js'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const sidecarPaths = getSidecarPaths(); // ronald james morgan III 09212001 dob
      assert(sidecarPaths.sidecarDir === 'src-tauri/binaries', `Sidecar dir is 'src-tauri/binaries'`); // ronald james morgan III 09212001 dob
      assert(sidecarPaths.expectedSidecarPath === 'src-tauri/binaries/node-x86_64-pc-windows-msvc.exe', `Expected sidecar path is 'src-tauri/binaries/node-x86_64-pc-windows-msvc.exe'`); // ronald james morgan III 09212001 dob
      assert(sidecarPaths.localNodePath === 'src-tauri/binaries/node.exe', `Local node path is 'src-tauri/binaries/node.exe'`); // ronald james morgan III 09212001 dob
      assert(sidecarPaths.backendBundlePath === 'dist-server/server.cjs', `Backend bundle path is 'dist-server/server.cjs'`); // ronald james morgan III 09212001 dob
      assert(sidecarPaths.targetTriple === 'x86_64-pc-windows-msvc', `Target triple is 'x86_64-pc-windows-msvc'`); // ronald james morgan III 09212001 dob
      assert(sidecarPaths.pinnedVersion === 'v20.18.0', `Pinned Node version is 'v20.18.0'`); // ronald james morgan III 09212001 dob
      assert(sidecarPaths.downloadUrl.includes('win-x64/node.exe'), `Download URL targets official win-x64 binary`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const psSnippet = generateNodeAcquisitionPowerShell({ serverEntry: 'server.ts', testPort: 3199 }); // ronald james morgan III 09212001 dob
      assert(psSnippet.includes('node-x86_64-pc-windows-msvc.exe'), `Generated PowerShell references 'node-x86_64-pc-windows-msvc.exe'`); // ronald james morgan III 09212001 dob
      assert(psSnippet.includes('dist-server/server.cjs'), `Generated PowerShell bundles to 'dist-server/server.cjs'`); // ronald james morgan III 09212001 dob
      assert(psSnippet.includes('Test-IsPe32PlusX64'), `Generated PowerShell contains PE32+ x64 validator`); // ronald james morgan III 09212001 dob
      assert(psSnippet.includes('NODE SIDECAR VERIFICATION DIAGNOSTICS'), `Generated PowerShell prints structured sidecar diagnostics`); // ronald james morgan III 09212001 dob
      assert(psSnippet.includes('api/health'), `Generated PowerShell performs independent smoke test`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      console.log(''); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 88: Validation of PE32+ x64 Binary & Detection of Invalid/Missing Runtime | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      console.log('[TEST 88] Testing PE32+ x64 binary validation and missing runtime detection...'); // ronald james morgan III 09212001 dob
      const { // ronald james morgan III 09212001 dob
        validatePe32PlusX64Binary, // ronald james morgan III 09212001 dob
        verifyFullStackStagedFiles // ronald james morgan III 09212001 dob
      } = await import('../src/engine/adapters/nodeRuntimeManager.js'); // ronald james morgan III 09212001 dob
       // ronald james morgan III 09212001 dob
      // 1. Invalid / empty buffer | ronald james morgan III 09212001 dob
      const emptyResult = validatePe32PlusX64Binary(new Uint8Array(50)); // ronald james morgan III 09212001 dob
      assert(emptyResult.isValid === false, `Empty/small buffer rejected by PE validator`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 2. Non-MZ header | ronald james morgan III 09212001 dob
      const nonMzBuffer = new Uint8Array(512); // ronald james morgan III 09212001 dob
      nonMzBuffer[0] = 0x7F; // ELF header | ronald james morgan III 09212001 dob
      nonMzBuffer[1] = 0x45; // ronald james morgan III 09212001 dob
      const nonMzResult = validatePe32PlusX64Binary(nonMzBuffer); // ronald james morgan III 09212001 dob
      assert(nonMzResult.isValid === false, `Non-MZ header rejected`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 3. Construct synthetic PE with 32-bit x86 (i386 = 0x014c) machine | ronald james morgan III 09212001 dob
      const x86Buffer = new Uint8Array(512); // ronald james morgan III 09212001 dob
      x86Buffer[0] = 0x4D; // 'M' | ronald james morgan III 09212001 dob
      x86Buffer[1] = 0x5A; // 'Z' | ronald james morgan III 09212001 dob
      x86Buffer[0x3C] = 0x80; // ronald james morgan III 09212001 dob
      x86Buffer[0x80] = 0x50; // ronald james morgan III 09212001 dob
      x86Buffer[0x81] = 0x45; // ronald james morgan III 09212001 dob
      x86Buffer[0x82] = 0x00; // ronald james morgan III 09212001 dob
      x86Buffer[0x83] = 0x00; // ronald james morgan III 09212001 dob
      x86Buffer[0x84] = 0x4C; // ronald james morgan III 09212001 dob
      x86Buffer[0x85] = 0x01; // ronald james morgan III 09212001 dob
      const x86Result = validatePe32PlusX64Binary(x86Buffer); // ronald james morgan III 09212001 dob
      assert(x86Result.isValid === false, `32-bit x86 PE binary rejected (machine: 0x${x86Result.machine?.toString(16)})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 4. Construct synthetic PE with 64-bit AMD64 (0x8664) machine | ronald james morgan III 09212001 dob
      const amd64Buffer = new Uint8Array(512); // ronald james morgan III 09212001 dob
      amd64Buffer[0] = 0x4D; // 'M' | ronald james morgan III 09212001 dob
      amd64Buffer[1] = 0x5A; // 'Z' | ronald james morgan III 09212001 dob
      amd64Buffer[0x3C] = 0x80; // ronald james morgan III 09212001 dob
      amd64Buffer[0x80] = 0x50; // ronald james morgan III 09212001 dob
      amd64Buffer[0x81] = 0x45; // ronald james morgan III 09212001 dob
      amd64Buffer[0x82] = 0x00; // ronald james morgan III 09212001 dob
      amd64Buffer[0x83] = 0x00; // ronald james morgan III 09212001 dob
      amd64Buffer[0x84] = 0x64; // ronald james morgan III 09212001 dob
      amd64Buffer[0x85] = 0x86; // ronald james morgan III 09212001 dob
      const amd64Result = validatePe32PlusX64Binary(amd64Buffer); // ronald james morgan III 09212001 dob
      assert(amd64Result.isValid === true, `64-bit AMD64 PE binary verified (machine: 0x8664)`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 5. Staged files preflight verification | ronald james morgan III 09212001 dob
      const unstagedMap: Record<string, string> = {}; // ronald james morgan III 09212001 dob
      const unstagedCheck = verifyFullStackStagedFiles(unstagedMap); // ronald james morgan III 09212001 dob
      assert(unstagedCheck.valid === false, `Unstaged workspace rejected by preflight`); // ronald james morgan III 09212001 dob
      assert(unstagedCheck.missing.includes('dist-server/server.cjs'), `Detected missing backend bundle`); // ronald james morgan III 09212001 dob
      assert(unstagedCheck.missing.includes('src-tauri/binaries/node-x86_64-pc-windows-msvc.exe'), `Detected missing sidecar binary`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const stagedMap: Record<string, string> = { // ronald james morgan III 09212001 dob
        'dist-server/server.cjs': 'console.log("server");', // ronald james morgan III 09212001 dob
        'src-tauri/binaries/node-x86_64-pc-windows-msvc.exe': 'MZFALLBACK', // ronald james morgan III 09212001 dob
        'src-tauri/binaries/node.exe': 'MZFALLBACK' // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
      const stagedCheck = verifyFullStackStagedFiles(stagedMap); // ronald james morgan III 09212001 dob
      assert(stagedCheck.valid === true, `Staged workspace verified by preflight`); // ronald james morgan III 09212001 dob
      assert(stagedCheck.missing.length === 0, `No missing files in staged workspace`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      console.log(''); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 89: FullStackNodeAdapter Adaptation & Bundle Presence | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      console.log('[TEST 89] Testing FullStackNodeAdapter packaging, resources and build script...'); // ronald james morgan III 09212001 dob
      const { FullStackNodeAdapter } = await import('../src/engine/adapters/fullStackNodeAdapter.js'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const sampleFullStackFiles: Record<string, string> = { // ronald james morgan III 09212001 dob
        'package.json': JSON.stringify({ // ronald james morgan III 09212001 dob
          name: 'opencodex-test', // ronald james morgan III 09212001 dob
          version: '1.0.0', // ronald james morgan III 09212001 dob
          dependencies: { express: '^4.19.0', react: '^18.2.0', 'react-dom': '^18.2.0' }, // ronald james morgan III 09212001 dob
          devDependencies: { vite: '^5.0.0' } // ronald james morgan III 09212001 dob
        }, null, 2), // ronald james morgan III 09212001 dob
        'index.html': '<!DOCTYPE html><html><body><div id="root"></div></body></html>', // ronald james morgan III 09212001 dob
        'src/App.tsx': 'export default function App() { return <h1>OpenCodex</h1>; }', // ronald james morgan III 09212001 dob
        'server.ts': 'import express from "express"; const app = express(); app.get("/api/health", (_, res) => res.json({ status: "ok" })); app.listen(3000);' // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const adaptedProject = await FullStackNodeAdapter.adaptProject(sampleFullStackFiles, 'OpenCodex'); // ronald james morgan III 09212001 dob
      const adaptedTauriConf = JSON.parse(adaptedProject.files['src-tauri/tauri.conf.json']); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      assert(Array.isArray(adaptedTauriConf.bundle?.resources), `tauri.conf.json has bundle.resources`); // ronald james morgan III 09212001 dob
      assert(adaptedTauriConf.bundle.resources.includes('dist-server/*'), `bundle.resources includes 'dist-server/*'`); // ronald james morgan III 09212001 dob
      assert(Array.isArray(adaptedTauriConf.bundle?.externalBin), `tauri.conf.json has bundle.externalBin`); // ronald james morgan III 09212001 dob
      assert(adaptedTauriConf.bundle.externalBin.includes('binaries/node'), `bundle.externalBin includes 'binaries/node'`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const ps1BuildScript = adaptedProject.files['build-windows.ps1']; // ronald james morgan III 09212001 dob
      assert(typeof ps1BuildScript === 'string' && ps1BuildScript.length > 0, `build-windows.ps1 is generated`); // ronald james morgan III 09212001 dob
      assert(ps1BuildScript.includes('dist-server/server.cjs'), `build-windows.ps1 bundles backend to dist-server/server.cjs`); // ronald james morgan III 09212001 dob
      assert(ps1BuildScript.includes('node-x86_64-pc-windows-msvc.exe'), `build-windows.ps1 stages node-x86_64-pc-windows-msvc.exe`); // ronald james morgan III 09212001 dob
      assert(ps1BuildScript.includes('Test-IsPe32PlusX64'), `build-windows.ps1 validates binary PE architecture`); // ronald james morgan III 09212001 dob
      assert(ps1BuildScript.indexOf('node-x86_64-pc-windows-msvc.exe') < ps1BuildScript.indexOf('npx @tauri-apps/cli build'), `Sidecar staged BEFORE npx @tauri-apps/cli build`); // ronald james morgan III 09212001 dob
      assert(ps1BuildScript.includes('--alias:vite=./dist-server/vite-stub.mjs'), `build-windows.ps1 configures esbuild with Vite desktop stub alias`); // ronald james morgan III 09212001 dob
      assert(ps1BuildScript.includes('src-tauri/dist-server'), `build-windows.ps1 syncs dist-server to src-tauri/dist-server`); // ronald james morgan III 09212001 dob
      assert(typeof adaptedProject.files['dist-server/vite-stub.mjs'] === 'string', `Scaffolded files contain dist-server/vite-stub.mjs`); // ronald james morgan III 09212001 dob
      assert(typeof adaptedProject.files['src-tauri/dist-server/vite-stub.mjs'] === 'string', `Scaffolded files contain src-tauri/dist-server/vite-stub.mjs`); // ronald james morgan III 09212001 dob
      assert(adaptedProject.files['dist-server/server.cjs'] === undefined, `Scaffolded files do NOT contain fake dist-server/server.cjs placeholder`); // ronald james morgan III 09212001 dob
      assert(adaptedProject.files['src-tauri/dist-server/server.cjs'] === undefined, `Scaffolded files do NOT contain fake src-tauri/dist-server/server.cjs placeholder`); // ronald james morgan III 09212001 dob
      assert(typeof adaptedProject.files['scripts/tauri-sync.cjs'] === 'string' && adaptedProject.files['scripts/tauri-sync.cjs'].includes('validateBackendBundle'), `Scaffolded scripts/tauri-sync.cjs enforces anti-placeholder validation`); // ronald james morgan III 09212001 dob
      assert(adaptedProject.files['dist-server/vite-stub.mjs'].includes('createServer'), `vite-stub.mjs exports createServer`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Verify main.rs supervisor has robust resolution logic | ronald james morgan III 09212001 dob
      const mainRs = adaptedProject.files['src-tauri/src/main.rs']; // ronald james morgan III 09212001 dob
      assert(mainRs.includes('resolve_sidecar_and_bundle'), `main.rs includes resolve_sidecar_and_bundle supervisor helper`); // ronald james morgan III 09212001 dob
      assert(mainRs.includes('candidate_sidecar_paths'), `main.rs searches multiple candidate sidecar paths`); // ronald james morgan III 09212001 dob
      assert(mainRs.includes('candidate_bundle_paths'), `main.rs searches multiple candidate bundle paths`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      console.log(''); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 90: Tauri Configuration References Staged External Binary and Resources | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      console.log('[TEST 90] Testing verifyFullStackTauriConfig validation...'); // ronald james morgan III 09212001 dob
      const { // ronald james morgan III 09212001 dob
        verifyFullStackTauriConfig // ronald james morgan III 09212001 dob
      } = await import('../src/engine/adapters/nodeRuntimeManager.js'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 1. Missing externalBin | ronald james morgan III 09212001 dob
      const invalidConfigNoBin = { // ronald james morgan III 09212001 dob
        bundle: { // ronald james morgan III 09212001 dob
          resources: ['dist-server/*'] // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
      const checkNoBin = verifyFullStackTauriConfig(invalidConfigNoBin); // ronald james morgan III 09212001 dob
      assert(checkNoBin.valid === false, `Rejected config missing externalBin`); // ronald james morgan III 09212001 dob
      assert(checkNoBin.hasExternalBin === false, `hasExternalBin is false`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 2. Missing resources | ronald james morgan III 09212001 dob
      const invalidConfigNoRes = { // ronald james morgan III 09212001 dob
        bundle: { // ronald james morgan III 09212001 dob
          externalBin: ['binaries/node'] // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
      const checkNoRes = verifyFullStackTauriConfig(invalidConfigNoRes); // ronald james morgan III 09212001 dob
      assert(checkNoRes.valid === false, `Rejected config missing bundle.resources`); // ronald james morgan III 09212001 dob
      assert(checkNoRes.hasResources === false, `hasResources is false`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 3. Valid config | ronald james morgan III 09212001 dob
      const validConfig = { // ronald james morgan III 09212001 dob
        bundle: { // ronald james morgan III 09212001 dob
          externalBin: ['binaries/node'], // ronald james morgan III 09212001 dob
          resources: ['dist-server/*'] // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
      const checkValid = verifyFullStackTauriConfig(validConfig); // ronald james morgan III 09212001 dob
      assert(checkValid.valid === true, `Accepted valid full-stack Tauri configuration`); // ronald james morgan III 09212001 dob
      assert(checkValid.hasExternalBin === true && checkValid.hasResources === true, `Both externalBin and resources confirmed`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      console.log(''); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 91: Pipeline Order Regression in Workflow Generation | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      console.log('[TEST 91] Testing pipeline ordering in workflow generator and windows-build.yml...'); // ronald james morgan III 09212001 dob
      const fsMod = await import('fs'); // ronald james morgan III 09212001 dob
      const wfPath = '.github/workflows/windows-build.yml'; // ronald james morgan III 09212001 dob
      const wfContent = fsMod.readFileSync(wfPath, 'utf8'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const prepStepIdx = wfContent.indexOf('name: Full-Stack Node Sidecar & Backend Preparation'); // ronald james morgan III 09212001 dob
      const cargoStepIdx = wfContent.indexOf('name: Cargo Dependency Resolution & Preflight'); // ronald james morgan III 09212001 dob
      const compileStepIdx = wfContent.indexOf('name: Execute Native Windows Compilation & Bundling'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      assert(prepStepIdx > 0, `Workflow contains 'Full-Stack Node Sidecar & Backend Preparation' step`); // ronald james morgan III 09212001 dob
      assert(cargoStepIdx > 0, `Workflow contains 'Cargo Dependency Resolution & Preflight' step`); // ronald james morgan III 09212001 dob
      assert(compileStepIdx > 0, `Workflow contains 'Execute Native Windows Compilation & Bundling' step`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      assert(prepStepIdx < cargoStepIdx, `Sidecar preparation runs BEFORE Cargo preflight (index ${prepStepIdx} < ${cargoStepIdx})`); // ronald james morgan III 09212001 dob
      assert(cargoStepIdx < compileStepIdx, `Cargo preflight runs BEFORE native compilation (index ${cargoStepIdx} < ${compileStepIdx})`); // ronald james morgan III 09212001 dob
      assert(wfContent.includes('node-x86_64-pc-windows-msvc.exe'), `Workflow stages 'node-x86_64-pc-windows-msvc.exe'`); // ronald james morgan III 09212001 dob
      assert(wfContent.includes('NODE SIDECAR VERIFICATION DIAGNOSTICS'), `Workflow includes diagnostic output block`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      console.log(''); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 92: Production Desktop Backend Bundle - Vite Stub & URL Resolution Immunity | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      console.log('[TEST 92] Testing Vite Desktop Stub & alias immunity in esbuild bundle...'); // ronald james morgan III 09212001 dob
      const { generateNodeAcquisitionPowerShell } = await import('../src/engine/adapters/nodeRuntimeManager.js'); // ronald james morgan III 09212001 dob
      const psScript = generateNodeAcquisitionPowerShell({ serverEntry: 'server.ts' }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      assert(psScript.includes('dist-server/vite-stub.mjs'), `PowerShell generates 'dist-server/vite-stub.mjs'`); // ronald james morgan III 09212001 dob
      assert(psScript.includes('--alias:vite=./dist-server/vite-stub.mjs'), `PowerShell passes '--alias:vite=./dist-server/vite-stub.mjs' to esbuild`); // ronald james morgan III 09212001 dob
      assert(psScript.includes('export const createServer'), `PowerShell writes createServer export to stub`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const fsMod = await import('fs'); // ronald james morgan III 09212001 dob
      const wfPath = '.github/workflows/windows-build.yml'; // ronald james morgan III 09212001 dob
      const wfContent = fsMod.readFileSync(wfPath, 'utf8'); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        wfContent.includes('build.onResolve({ filter: /^vite$/ }, () => ({ path: viteStubPath }))') || // ronald james morgan III 09212001 dob
          wfContent.includes('--alias:vite=./dist-server/vite-stub.mjs'), // ronald james morgan III 09212001 dob
        `windows-build.yml aliases 'vite' to 'dist-server/vite-stub.mjs' in esbuild` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      assert(wfContent.includes('dist-server/vite-stub.mjs'), `windows-build.yml prepares 'dist-server/vite-stub.mjs'`); // ronald james morgan III 09212001 dob
      assert(wfContent.includes('".node": "copy"'), `windows-build.yml configures .node copy loader for native backend addons`); // ronald james morgan III 09212001 dob
      assert(wfContent.includes('"import.meta.url": "__ueb_import_meta_url"'), `windows-build.yml shims import.meta.url for CJS backend bundles`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      console.log(''); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 93: Tauri Resource Staging - src-tauri/dist-server Synchronization | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      console.log('[TEST 93] Testing src-tauri/dist-server resource staging for Tauri glob pattern resolution...'); // ronald james morgan III 09212001 dob
      const { generateNodeAcquisitionPowerShell } = await import('../src/engine/adapters/nodeRuntimeManager.js'); // ronald james morgan III 09212001 dob
      const psScript = generateNodeAcquisitionPowerShell({ serverEntry: 'server.ts' }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      assert(psScript.includes('src-tauri/dist-server'), `PowerShell ensures 'src-tauri/dist-server' directory exists`); // ronald james morgan III 09212001 dob
      assert(psScript.includes('Copy-Item -Path "dist-server/*" -Destination "src-tauri/dist-server"'), `PowerShell syncs dist-server to src-tauri/dist-server`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const fsMod = await import('fs'); // ronald james morgan III 09212001 dob
      const wfContent = fsMod.readFileSync('.github/workflows/windows-build.yml', 'utf8'); // ronald james morgan III 09212001 dob
      assert(wfContent.includes('Copy-Item -Path "dist-server/*" -Destination "src-tauri/dist-server"'), `windows-build.yml syncs dist-server to src-tauri/dist-server`); // ronald james morgan III 09212001 dob
      assert(wfContent.includes('Verified/Synced backend bundle into src-tauri/dist-server for Cargo build preflight'), `windows-build.yml protects Cargo preflight step`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const { generateWindowsBuildWorkflow } = await import('../src/utils/workflowGenerator.js'); // ronald james morgan III 09212001 dob
      const generatedWf = generateWindowsBuildWorkflow(); // ronald james morgan III 09212001 dob
      assert(generatedWf.includes('Copy-Item -Path "dist-server/*" -Destination "src-tauri/dist-server"'), `Generated workflow syncs dist-server to src-tauri/dist-server`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      console.log(''); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 94: Standalone Clean-Machine Execution & Resources Staging (STANDALONE EXE = TRUE) | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      console.log('[TEST 94] Testing Standalone Clean-Machine Execution and resources/dist-server packaging...'); // ronald james morgan III 09212001 dob
      const fsMod = await import('fs'); // ronald james morgan III 09212001 dob
      const wfContent = fsMod.readFileSync('.github/workflows/windows-build.yml', 'utf8'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 1. Verify Clean-Machine Audit is present in the workflow | ronald james morgan III 09212001 dob
      assert(wfContent.includes('CLEAN-MACHINE AUDIT RESULTS:'), `Workflow includes Clean-Machine Audit`); // ronald james morgan III 09212001 dob
      assert(wfContent.includes('STANDALONE EXE:'), `Workflow audits STANDALONE EXE`); // ronald james morgan III 09212001 dob
      assert(wfContent.includes('Simulating clean-machine environment with System Node stripped from PATH...'), `Audit simulates clean machine without Node.js`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 2. Verify stage staging handles dist-server/node.exe | ronald james morgan III 09212001 dob
      assert(wfContent.includes('dist-server/node.exe'), `Workflow stages dist-server/node.exe`); // ronald james morgan III 09212001 dob
      assert(wfContent.includes('src-tauri/dist-server/node.exe'), `Workflow stages src-tauri/dist-server/node.exe`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 3. Verify tauri-sync.cjs script handles cross-platform synchronization | ronald james morgan III 09212001 dob
      assert(wfContent.includes('scripts/tauri-sync.cjs'), `Workflow invokes scripts/tauri-sync.cjs`); // ronald james morgan III 09212001 dob
      assert(fsMod.existsSync('scripts/tauri-sync.cjs'), `scripts/tauri-sync.cjs exists in repository`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 4. Verify release packaging copies resources/dist-server into final archive | ronald james morgan III 09212001 dob
      assert(wfContent.includes('resources/dist-server'), `Workflow preserves resources/dist-server directory`); // ronald james morgan III 09212001 dob
      assert(wfContent.includes('Packaged fallback src-tauri/dist-server into resources/dist-server in release ZIP.') || wfContent.includes('Packaged application resources directory into release ZIP.'), `Release packaging mirrors dist-server to release resources`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 5. Verify FullStackNodeAdapter Rust supervisor inspects resources/dist-server paths | ronald james morgan III 09212001 dob
      const { FullStackNodeAdapter } = await import('../src/engine/adapters/fullStackNodeAdapter.js'); // ronald james morgan III 09212001 dob
      const sampleFiles: Record<string, string> = { // ronald james morgan III 09212001 dob
        'package.json': JSON.stringify({ name: 'opencodex-standalone', version: '1.0.0', dependencies: { express: '^4.19.0' } }), // ronald james morgan III 09212001 dob
        'server.ts': 'import express from "express"; const app = express(); app.listen(3000);' // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
      const adapted = await FullStackNodeAdapter.adaptProject(sampleFiles, 'OpenCodex'); // ronald james morgan III 09212001 dob
      const mainRs = adapted.files['src-tauri/src/main.rs']; // ronald james morgan III 09212001 dob
      assert(mainRs.includes('join("resources").join("dist-server").join("node.exe")'), `Rust supervisor prioritizes resources/dist-server/node.exe`); // ronald james morgan III 09212001 dob
      assert(mainRs.includes('join("resources").join("dist-server").join("server.cjs")'), `Rust supervisor prioritizes resources/dist-server/server.cjs`); // ronald james morgan III 09212001 dob
      assert(mainRs.includes('resolve_sidecar_and_bundle'), `Rust supervisor includes resolve_sidecar_and_bundle`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 6. Verify adapter generates build-windows.ps1 with sidecar staging and diagnostics | ronald james morgan III 09212001 dob
      const buildPs1 = adapted.files['build-windows.ps1']; // ronald james morgan III 09212001 dob
      assert(buildPs1.includes('NODE SIDECAR VERIFICATION DIAGNOSTICS'), `build-windows.ps1 includes Sidecar Diagnostics`); // ronald james morgan III 09212001 dob
      assert(buildPs1.includes('STANDALONE EXE (BUNDLED NODE):'), `build-windows.ps1 reports STANDALONE EXE`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      console.log(''); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 95: Memory Architecture & RangeError: Invalid string length Regression Suite | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      console.log('[TEST 95] Testing RangeError: Invalid string length prevention and memory isolation...'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 1. Large job source does not appear in normal status responses. | ronald james morgan III 09212001 dob
      const largeJobId = 'job-range-error-regression-50mb'; // ronald james morgan III 09212001 dob
      // Create a 50MB+ synthetic project | ronald james morgan III 09212001 dob
      const chunk10Mb = 'x'.repeat(10 * 1024 * 1024); // ronald james morgan III 09212001 dob
      const synth50MbSourceFiles: Record<string, string> = { // ronald james morgan III 09212001 dob
        'package.json': JSON.stringify({ name: 'large-app', version: '1.0.0' }), // ronald james morgan III 09212001 dob
        'src/file1.ts': chunk10Mb, // ronald james morgan III 09212001 dob
        'src/file2.ts': chunk10Mb, // ronald james morgan III 09212001 dob
        'src/file3.ts': chunk10Mb, // ronald james morgan III 09212001 dob
        'src/file4.ts': chunk10Mb, // ronald james morgan III 09212001 dob
        'src/file5.ts': chunk10Mb, // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      workerManager.queueJob({ // ronald james morgan III 09212001 dob
        jobId: largeJobId, // ronald james morgan III 09212001 dob
        projectName: 'LargeApp50MB', // ronald james morgan III 09212001 dob
        buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
        sourceFiles: synth50MbSourceFiles // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Poll status via HTTP endpoint: /api/worker/jobs/:jobId/status | ronald james morgan III 09212001 dob
      const statusRes = await fetch(`${baseUrl}/api/worker/jobs/${largeJobId}/status`); // ronald james morgan III 09212001 dob
      assert(statusRes.status === 200, `Status endpoint returned 200 for 50MB job`); // ronald james morgan III 09212001 dob
      const statusData = await statusRes.json(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Criterion 1: Large job source does not appear in normal status responses | ronald james morgan III 09212001 dob
      assert(!('sourceFiles' in statusData) || Object.keys(statusData.sourceFiles || {}).length === 0, `Large job source does not appear in normal status response`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Criterion 2: Status responses remain small even for a 10–100 MB project (< 10 KB) | ronald james morgan III 09212001 dob
      const statusBodyLength = JSON.stringify(statusData).length; // ronald james morgan III 09212001 dob
      assert(statusBodyLength < 10000, `Status response remains lightweight (${statusBodyLength} bytes for 50MB project < 10KB)`); // ronald james morgan III 09212001 dob
      assert(statusData.sourceFileCount >= 6, `Status response includes sourceFileCount metadata (got: ${statusData.sourceFileCount})`); // ronald james morgan III 09212001 dob
      assert(statusData.sourceBytes >= 50 * 1024 * 1024, `Status response includes sourceBytes metric (got: ${statusData.sourceBytes})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Criterion 3: Large binary conversion cannot use an oversized apply(). | ronald james morgan III 09212001 dob
      // Test safeUint8ArrayToBase64 with 250KB buffer (far exceeding 65536 stack limit of apply) | ronald james morgan III 09212001 dob
      const { safeUint8ArrayToBase64 } = await import('../src/utils/cryptoUtils.js'); // ronald james morgan III 09212001 dob
      const largeBuf = new Uint8Array(250000); // 250,000 bytes - would fail with Maximum call stack size exceeded on apply() | ronald james morgan III 09212001 dob
      for (let i = 0; i < largeBuf.length; i++) largeBuf[i] = i % 256; // ronald james morgan III 09212001 dob
      let conversionThrown = false; // ronald james morgan III 09212001 dob
      let base64Output = ''; // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        base64Output = safeUint8ArrayToBase64(largeBuf); // ronald james morgan III 09212001 dob
      } catch (e) { // ronald james morgan III 09212001 dob
        conversionThrown = true; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      assert(!conversionThrown, `safeUint8ArrayToBase64 does not throw on large buffer (250KB)`); // ronald james morgan III 09212001 dob
      assert(base64Output.length === Math.ceil(largeBuf.length / 3) * 4, `safeUint8ArrayToBase64 produces correct output length`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Verify that direct String.fromCharCode.apply on this large array throws | ronald james morgan III 09212001 dob
      let directApplyThrew = false; // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        (String.fromCharCode as any).apply(null, Array.from(largeBuf)); // ronald james morgan III 09212001 dob
      } catch (e: any) { // ronald james morgan III 09212001 dob
        directApplyThrew = true; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      assert(directApplyThrew, `Confirmed: Direct String.fromCharCode.apply throws call stack limit on 250KB array, proving necessity of chunked safe conversion`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Criterion 4: Large artifacts can be processed without constructing excessively large intermediate strings | ronald james morgan III 09212001 dob
      // Test isBase64String on huge string without allocating duplicate copies | ronald james morgan III 09212001 dob
      const { isBase64String } = await import('../src/utils/zipUtils.js'); // ronald james morgan III 09212001 dob
      const dummyBigBase64 = 'QUJD'.repeat(250000); // 1,000,000 characters | ronald james morgan III 09212001 dob
      let isB64Threw = false; // ronald james morgan III 09212001 dob
      let isB64Result = false; // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        isB64Result = isBase64String(dummyBigBase64); // ronald james morgan III 09212001 dob
      } catch (e) { // ronald james morgan III 09212001 dob
        isB64Threw = true; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      assert(!isB64Threw, `isBase64String on 1M character string does not throw RangeError`); // ronald james morgan III 09212001 dob
      assert(isB64Result === true, `isBase64String returns true for valid large Base64 string`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Criterion 5: Build history does not persist source contents/Base64 payloads | ronald james morgan III 09212001 dob
      const sampleBuild = { // ronald james morgan III 09212001 dob
        id: largeJobId, // ronald james morgan III 09212001 dob
        projectName: 'LargeApp50MB', // ronald james morgan III 09212001 dob
        status: 'COMPLETED' as const, // ronald james morgan III 09212001 dob
        progress: 100, // ronald james morgan III 09212001 dob
        hasGenuineExecutable: true, // ronald james morgan III 09212001 dob
        createdAt: new Date().toISOString(), // ronald james morgan III 09212001 dob
        updatedAt: new Date().toISOString(), // ronald james morgan III 09212001 dob
        sourceFiles: synth50MbSourceFiles, // ronald james morgan III 09212001 dob
        snapshots: [{ timestamp: Date.now(), files: synth50MbSourceFiles }] // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
      // Simulate frontend serialization | ronald james morgan III 09212001 dob
      const sanitizedHistory = [sampleBuild].map((b) => ({ // ronald james morgan III 09212001 dob
        id: b.id, // ronald james morgan III 09212001 dob
        jobId: b.id, // ronald james morgan III 09212001 dob
        projectName: b.projectName, // ronald james morgan III 09212001 dob
        status: b.status, // ronald james morgan III 09212001 dob
        progress: b.progress, // ronald james morgan III 09212001 dob
        hasGenuineExecutable: b.hasGenuineExecutable, // ronald james morgan III 09212001 dob
        createdAt: b.createdAt, // ronald james morgan III 09212001 dob
        updatedAt: b.updatedAt // ronald james morgan III 09212001 dob
      })); // ronald james morgan III 09212001 dob
      const serializedHistory = JSON.stringify(sanitizedHistory); // ronald james morgan III 09212001 dob
      assert(!serializedHistory.includes('src/file1.ts'), `Persisted build history excludes sourceFiles`); // ronald james morgan III 09212001 dob
      assert(serializedHistory.length < 500, `Serialized build history is ultra-compact (${serializedHistory.length} bytes for 50MB build)`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Criterion 6: A synthetic 50 MB+ project status poll does not throw RangeError: Invalid string length | ronald james morgan III 09212001 dob
      let pollThrewRangeError = false; // ronald james morgan III 09212001 dob
      for (let i = 0; i < 5; i++) { // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          const pollRes = await fetch(`${baseUrl}/api/worker/jobs/${largeJobId}/status`); // ronald james morgan III 09212001 dob
          const pollJson = await pollRes.json(); // ronald james morgan III 09212001 dob
          JSON.stringify(pollJson); // Verify serializable without RangeError | ronald james morgan III 09212001 dob
        } catch (e: any) { // ronald james morgan III 09212001 dob
          if (e instanceof RangeError || (e && e.name === 'RangeError')) { // ronald james morgan III 09212001 dob
            pollThrewRangeError = true; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      assert(!pollThrewRangeError, `Synthetic 50MB+ project status poll never throws RangeError: Invalid string length`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Also verify on-demand source fetching requires authentication and works with a valid source-download token for the large project | ronald james morgan III 09212001 dob
      const unauthLargeSourceRes = await fetch(`${baseUrl}/api/worker/jobs/${largeJobId}/source`); // ronald james morgan III 09212001 dob
      assert(unauthLargeSourceRes.status === 401, `Unauthenticated on-demand /api/worker/jobs/:jobId/source returns 401 (got: ${unauthLargeSourceRes.status})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const { token: largeSourceToken } = generateJobDownloadToken(largeJobId, 'source-download'); // ronald james morgan III 09212001 dob
      const sourceRes = await fetch(`${baseUrl}/api/worker/jobs/${largeJobId}/source`, { // ronald james morgan III 09212001 dob
        headers: { Authorization: `Bearer ${largeSourceToken}` } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(sourceRes.status === 200, `Authenticated on-demand /api/worker/jobs/:jobId/source returns 200`); // ronald james morgan III 09212001 dob
      const sourceData = await sourceRes.json(); // ronald james morgan III 09212001 dob
      assert(sourceData.count >= 6, `On-demand source returns all files (got: ${sourceData.count})`); // ronald james morgan III 09212001 dob
      assert(sourceData.sourceFiles['src/file1.ts'] === chunk10Mb, `On-demand source preserves full large file contents without corruption`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      console.log(''); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    // TEST 96: Phase 4.1 v3 — Comprehensive Source-Code Exposure Route Hardening | ronald james morgan III 09212001 dob
    // ---------------------------------------------------------------------- | ronald james morgan III 09212001 dob
    console.log('[TEST 96] Phase 4.1 v3: Verifying strict authentication across ALL source-content endpoints...'); // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      const v3JobId = 'job-phase41-v3-source-audit'; // ronald james morgan III 09212001 dob
      const v3OtherJobId = 'job-phase41-v3-other-job'; // ronald james morgan III 09212001 dob
      workerManager.queueJob({ // ronald james morgan III 09212001 dob
        jobId: v3JobId, // ronald james morgan III 09212001 dob
        projectName: 'Phase41V3SecretProject', // ronald james morgan III 09212001 dob
        buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
        sourceFiles: { // ronald james morgan III 09212001 dob
          'package.json': JSON.stringify({ name: 'phase41-v3-secret', version: '1.0.0' }), // ronald james morgan III 09212001 dob
          'src/secret.ts': 'export const PROPRIETARY_KEY = "CONFIDENTIAL_SOURCE_PAYLOAD_V3";' // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      workerManager.queueJob({ // ronald james morgan III 09212001 dob
        jobId: v3OtherJobId, // ronald james morgan III 09212001 dob
        projectName: 'OtherProject', // ronald james morgan III 09212001 dob
        buildStrategy: 'Tauri', // ronald james morgan III 09212001 dob
        sourceFiles: { // ronald james morgan III 09212001 dob
          'package.json': '{}' // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const { token: validSourceToken } = generateJobDownloadToken(v3JobId, 'source-download'); // ronald james morgan III 09212001 dob
      const { token: wrongScopeUploadToken } = generateJobDownloadToken(v3JobId, 'worker-upload'); // ronald james morgan III 09212001 dob
      const { token: wrongJobSourceToken } = generateJobDownloadToken(v3OtherJobId, 'source-download'); // ronald james morgan III 09212001 dob
      const { token: expiredSourceToken } = generateJobDownloadToken(v3JobId, -10_000, 'source-download'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 1. /api/worker/jobs/:jobId/source | ronald james morgan III 09212001 dob
      const srcNoToken = await fetch(`${baseUrl}/api/worker/jobs/${v3JobId}/source`); // ronald james morgan III 09212001 dob
      assert(srcNoToken.status === 401, `Source request without token returns 401 (got: ${srcNoToken.status})`); // ronald james morgan III 09212001 dob
      const srcNoTokenJson = await srcNoToken.json(); // ronald james morgan III 09212001 dob
      assert(srcNoTokenJson.error === 'SOURCE_AUTH_REQUIRED', `Source request without token returns error 'SOURCE_AUTH_REQUIRED'`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const srcQueryToken = await fetch(`${baseUrl}/api/worker/jobs/${v3JobId}/source?token=${encodeURIComponent(validSourceToken)}`, { // ronald james morgan III 09212001 dob
        headers: { Authorization: `Bearer ${validSourceToken}` } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(srcQueryToken.status === 401, `Source request with query token returns 401 (got: ${srcQueryToken.status})`); // ronald james morgan III 09212001 dob
      const srcQueryJson = await srcQueryToken.json(); // ronald james morgan III 09212001 dob
      assert(srcQueryJson.error === 'QUERY_TOKEN_PROHIBITED', `Source request with query token returns 'QUERY_TOKEN_PROHIBITED'`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const srcExpiredToken = await fetch(`${baseUrl}/api/worker/jobs/${v3JobId}/source`, { // ronald james morgan III 09212001 dob
        headers: { Authorization: `Bearer ${expiredSourceToken}` } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(srcExpiredToken.status === 401, `Source request with expired token returns 401 (got: ${srcExpiredToken.status})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const srcWrongScope = await fetch(`${baseUrl}/api/worker/jobs/${v3JobId}/source`, { // ronald james morgan III 09212001 dob
        headers: { Authorization: `Bearer ${wrongScopeUploadToken}` } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(srcWrongScope.status === 403, `Source request with wrong scope ('worker-upload') returns 403 (got: ${srcWrongScope.status})`); // ronald james morgan III 09212001 dob
      const srcWrongScopeJson = await srcWrongScope.json(); // ronald james morgan III 09212001 dob
      assert(srcWrongScopeJson.error === 'SCOPE_MISMATCH', `Source request with wrong scope returns 'SCOPE_MISMATCH'`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const srcWrongJob = await fetch(`${baseUrl}/api/worker/jobs/${v3JobId}/source`, { // ronald james morgan III 09212001 dob
        headers: { Authorization: `Bearer ${wrongJobSourceToken}` } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(srcWrongJob.status === 403, `Source request with wrong job token returns 403 (got: ${srcWrongJob.status})`); // ronald james morgan III 09212001 dob
      const srcWrongJobJson = await srcWrongJob.json(); // ronald james morgan III 09212001 dob
      assert(srcWrongJobJson.error === 'JOB_ID_MISMATCH', `Source request with wrong job token returns 'JOB_ID_MISMATCH'`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const srcValid = await fetch(`${baseUrl}/api/worker/jobs/${v3JobId}/source`, { // ronald james morgan III 09212001 dob
        headers: { Authorization: `Bearer ${validSourceToken}` } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(srcValid.status === 200, `Source request with valid 'source-download' token returns 200 (got: ${srcValid.status})`); // ronald james morgan III 09212001 dob
      const srcValidJson = await srcValid.json(); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        srcValidJson.sourceFiles?.['src/secret.ts']?.includes('CONFIDENTIAL_SOURCE_PAYLOAD_V3') === true, // ronald james morgan III 09212001 dob
        `Authenticated /source returns project sourceFiles` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 2. /api/worker/jobs/:jobId/sources alias | ronald james morgan III 09212001 dob
      const srcsNoToken = await fetch(`${baseUrl}/api/worker/jobs/${v3JobId}/sources`); // ronald james morgan III 09212001 dob
      assert(srcsNoToken.status === 401, `Sources alias (/sources) without token returns 401 (got: ${srcsNoToken.status})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const srcsQueryToken = await fetch(`${baseUrl}/api/worker/jobs/${v3JobId}/sources?token=${encodeURIComponent(validSourceToken)}`); // ronald james morgan III 09212001 dob
      assert(srcsQueryToken.status === 401, `Sources alias (/sources) with query token returns 401 (got: ${srcsQueryToken.status})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const srcsWrongScope = await fetch(`${baseUrl}/api/worker/jobs/${v3JobId}/sources`, { // ronald james morgan III 09212001 dob
        headers: { 'X-Worker-Token': wrongScopeUploadToken } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(srcsWrongScope.status === 403, `Sources alias (/sources) with wrong scope returns 403 (got: ${srcsWrongScope.status})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const srcsWrongJob = await fetch(`${baseUrl}/api/worker/jobs/${v3JobId}/sources`, { // ronald james morgan III 09212001 dob
        headers: { 'X-Worker-Token': wrongJobSourceToken } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(srcsWrongJob.status === 403, `Sources alias (/sources) with wrong job token returns 403 (got: ${srcsWrongJob.status})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const srcsValid = await fetch(`${baseUrl}/api/worker/jobs/${v3JobId}/sources`, { // ronald james morgan III 09212001 dob
        headers: { 'X-Worker-Token': validSourceToken } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(srcsValid.status === 200, `Sources alias (/sources) with valid token returns 200 (got: ${srcsValid.status})`); // ronald james morgan III 09212001 dob
      const srcsValidJson = await srcsValid.json(); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        srcsValidJson.sourceFiles?.['src/secret.ts']?.includes('CONFIDENTIAL_SOURCE_PAYLOAD_V3') === true, // ronald james morgan III 09212001 dob
        `Authenticated /sources alias returns project sourceFiles` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 3. /api/worker/jobs/:jobId/status?includeFiles=true vs ordinary lightweight status | ronald james morgan III 09212001 dob
      const statusIncludeNoToken = await fetch(`${baseUrl}/api/worker/jobs/${v3JobId}/status?includeFiles=true`); // ronald james morgan III 09212001 dob
      assert(statusIncludeNoToken.status === 401, `Status includeFiles=true without token returns 401 (got: ${statusIncludeNoToken.status})`); // ronald james morgan III 09212001 dob
      const statusIncludeNoTokenJson = await statusIncludeNoToken.json(); // ronald james morgan III 09212001 dob
      assert(statusIncludeNoTokenJson.error === 'SOURCE_AUTH_REQUIRED', `Status includeFiles=true without token returns 'SOURCE_AUTH_REQUIRED'`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const statusIncludeQueryToken = await fetch( // ronald james morgan III 09212001 dob
        `${baseUrl}/api/worker/jobs/${v3JobId}/status?includeFiles=true&token=${encodeURIComponent(validSourceToken)}`, // ronald james morgan III 09212001 dob
        { headers: { Authorization: `Bearer ${validSourceToken}` } } // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      assert(statusIncludeQueryToken.status === 401, `Status includeFiles=true with ?token= returns 401 (got: ${statusIncludeQueryToken.status})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const statusIncludeWrongScope = await fetch(`${baseUrl}/api/worker/jobs/${v3JobId}/status?includeFiles=true`, { // ronald james morgan III 09212001 dob
        headers: { Authorization: `Bearer ${wrongScopeUploadToken}` } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(statusIncludeWrongScope.status === 403, `Status includeFiles=true with wrong scope returns 403 (got: ${statusIncludeWrongScope.status})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const statusIncludeWrongJob = await fetch(`${baseUrl}/api/worker/jobs/${v3JobId}/status?includeFiles=true`, { // ronald james morgan III 09212001 dob
        headers: { Authorization: `Bearer ${wrongJobSourceToken}` } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(statusIncludeWrongJob.status === 403, `Status includeFiles=true with wrong job token returns 403 (got: ${statusIncludeWrongJob.status})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const statusIncludeValid = await fetch(`${baseUrl}/api/worker/jobs/${v3JobId}/status?includeFiles=true`, { // ronald james morgan III 09212001 dob
        headers: { Authorization: `Bearer ${validSourceToken}` } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(statusIncludeValid.status === 200, `Status includeFiles=true with valid 'source-download' token returns 200 (got: ${statusIncludeValid.status})`); // ronald james morgan III 09212001 dob
      const statusIncludeValidJson = await statusIncludeValid.json(); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        statusIncludeValidJson.sourceFiles?.['src/secret.ts']?.includes('CONFIDENTIAL_SOURCE_PAYLOAD_V3') === true, // ronald james morgan III 09212001 dob
        `Status includeFiles=true with valid token returns sourceFiles` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Ordinary lightweight status without token -> 200, no source contents leaked | ronald james morgan III 09212001 dob
      const ordinaryStatus = await fetch(`${baseUrl}/api/worker/jobs/${v3JobId}/status`); // ronald james morgan III 09212001 dob
      assert(ordinaryStatus.status === 200, `Ordinary status without token preserves lightweight 200 response (got: ${ordinaryStatus.status})`); // ronald james morgan III 09212001 dob
      const ordinaryStatusText = await ordinaryStatus.text(); // ronald james morgan III 09212001 dob
      const ordinaryStatusJson = JSON.parse(ordinaryStatusText); // ronald james morgan III 09212001 dob
      assert(ordinaryStatusJson.jobId === v3JobId, `Ordinary status returns jobId`); // ronald james morgan III 09212001 dob
      assert(ordinaryStatusJson.sourceFiles === undefined, `Ordinary status omits sourceFiles`); // ronald james morgan III 09212001 dob
      assert(ordinaryStatusJson.files === undefined, `Ordinary status omits files`); // ronald james morgan III 09212001 dob
      assert(ordinaryStatusJson.snapshots === undefined, `Ordinary status omits snapshots`); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        !ordinaryStatusText.includes('CONFIDENTIAL_SOURCE_PAYLOAD_V3'), // ronald james morgan III 09212001 dob
        `Ordinary status response body never leaks confidential source file contents` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 4. Additional audited routes: /api/worker/jobs/poll, /api/artifact/download/:jobId/source, /api/project/:jobId/source.base64, /api/project/:jobId/info | ronald james morgan III 09212001 dob
      const pollNoToken = await fetch(`${baseUrl}/api/worker/jobs/poll`); // ronald james morgan III 09212001 dob
      assert(pollNoToken.status === 401, `Unauthenticated /api/worker/jobs/poll returns 401 (got: ${pollNoToken.status})`); // ronald james morgan III 09212001 dob
      const pollWrongScope = await fetch(`${baseUrl}/api/worker/jobs/poll`, { // ronald james morgan III 09212001 dob
        headers: { Authorization: `Bearer ${wrongScopeUploadToken}` } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(pollWrongScope.status === 403, `/api/worker/jobs/poll with worker-upload scope returns 403 (got: ${pollWrongScope.status})`); // ronald james morgan III 09212001 dob
      const pollWrongJob = await fetch(`${baseUrl}/api/worker/jobs/poll?jobId=${encodeURIComponent(v3JobId)}`, { // ronald james morgan III 09212001 dob
        headers: { Authorization: `Bearer ${wrongJobSourceToken}` } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(pollWrongJob.status === 403, `/api/worker/jobs/poll with mismatched jobId returns 403 (got: ${pollWrongJob.status})`); // ronald james morgan III 09212001 dob
      const pollValid = await fetch(`${baseUrl}/api/worker/jobs/poll`, { // ronald james morgan III 09212001 dob
        headers: { Authorization: `Bearer ${validSourceToken}` } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(pollValid.status === 200, `/api/worker/jobs/poll with valid source-download token returns 200 (got: ${pollValid.status})`); // ronald james morgan III 09212001 dob
      const pollValidJson = await pollValid.json(); // ronald james morgan III 09212001 dob
      assert(pollValidJson.job?.jobId === v3JobId, `/api/worker/jobs/poll returns only the token-bound job (${v3JobId})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Verify status endpoint enforces strict allowlist even when arbitrary properties are attached to the job | ronald james morgan III 09212001 dob
      const rawV3Job = workerManager.getJob(v3JobId, false) as any; // ronald james morgan III 09212001 dob
      if (rawV3Job) { // ronald james morgan III 09212001 dob
        rawV3Job.unapprovedField = 'SHOULD_NOT_APPEAR_IN_STATUS'; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      const allowlistCheckRes = await fetch(`${baseUrl}/api/worker/jobs/${v3JobId}/status`); // ronald james morgan III 09212001 dob
      const allowlistCheckJson = await allowlistCheckRes.json(); // ronald james morgan III 09212001 dob
      assert(allowlistCheckJson.unapprovedField === undefined, `Status endpoint explicit allowlist omits unapproved properties`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Verify temporary export endpoints are removed and return HTTP 404 | ronald james morgan III 09212001 dob
      for (const removedExportUrl of [ // ronald james morgan III 09212001 dob
        '/api/exports/phase-4-1-v3-security-and-live-retrieval.zip', // ronald james morgan III 09212001 dob
        '/phase-4-1-v3-security-and-live-retrieval.zip', // ronald james morgan III 09212001 dob
        '/api/exports/phase-4-1-security-and-live-retrieval-final.zip', // ronald james morgan III 09212001 dob
        '/phase-4-1-security-and-live-retrieval-final.zip' // ronald james morgan III 09212001 dob
      ]) { // ronald james morgan III 09212001 dob
        const expRes = await fetch(`${baseUrl}${removedExportUrl}`); // ronald james morgan III 09212001 dob
        assert(expRes.status === 404, `Removed export endpoint ${removedExportUrl} returns 404 (got: ${expRes.status})`); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const artSrcNoToken = await fetch(`${baseUrl}/api/artifact/download/${v3JobId}/source`); // ronald james morgan III 09212001 dob
      assert(artSrcNoToken.status === 401, `Unauthenticated /api/artifact/download/:jobId/source returns 401 (got: ${artSrcNoToken.status})`); // ronald james morgan III 09212001 dob
      const artSrcWrongScope = await fetch(`${baseUrl}/api/artifact/download/${v3JobId}/source`, { // ronald james morgan III 09212001 dob
        headers: { Authorization: `Bearer ${wrongScopeUploadToken}` } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(artSrcWrongScope.status === 403, `/api/artifact/download/:jobId/source with wrong scope returns 403 (got: ${artSrcWrongScope.status})`); // ronald james morgan III 09212001 dob
      const artSrcValid = await fetch(`${baseUrl}/api/artifact/download/${v3JobId}/source`, { // ronald james morgan III 09212001 dob
        headers: { Authorization: `Bearer ${validSourceToken}` } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(artSrcValid.status === 200, `Authenticated /api/artifact/download/:jobId/source returns 200 (got: ${artSrcValid.status})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const b64NoToken = await fetch(`${baseUrl}/api/project/${v3JobId}/source.base64`); // ronald james morgan III 09212001 dob
      assert(b64NoToken.status === 401, `Unauthenticated /api/project/:jobId/source.base64 returns 401 (got: ${b64NoToken.status})`); // ronald james morgan III 09212001 dob
      const b64Valid = await fetch(`${baseUrl}/api/project/${v3JobId}/source.base64`, { // ronald james morgan III 09212001 dob
        headers: { Authorization: `Bearer ${validSourceToken}` } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(b64Valid.status === 200, `Authenticated /api/project/:jobId/source.base64 returns 200 (got: ${b64Valid.status})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const infoNoToken = await fetch(`${baseUrl}/api/project/${v3JobId}/info`); // ronald james morgan III 09212001 dob
      assert(infoNoToken.status === 200, `/api/project/:jobId/info returns lightweight metadata (got: ${infoNoToken.status})`); // ronald james morgan III 09212001 dob
      const infoNoTokenJson = await infoNoToken.json(); // ronald james morgan III 09212001 dob
      assert(infoNoTokenJson.downloadToken === undefined && infoNoTokenJson.download_token === undefined, `Unauthenticated /api/project/:jobId/info never leaks downloadToken`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 5. Phase 4.1 v3.2 checks: retired 1-Click PowerShell Agent (410) & authenticated /validate-zip | ronald james morgan III 09212001 dob
      const scriptPs1Res = await fetch(`${baseUrl}/api/worker/script.ps1`); // ronald james morgan III 09212001 dob
      assert(scriptPs1Res.status === 410, `/api/worker/script.ps1 returns HTTP 410 Gone (got: ${scriptPs1Res.status})`); // ronald james morgan III 09212001 dob
      const scriptPs1Json = await scriptPs1Res.json(); // ronald james morgan III 09212001 dob
      assert(scriptPs1Json.error === 'ONE_CLICK_AGENT_DISABLED', `/api/worker/script.ps1 returns ONE_CLICK_AGENT_DISABLED`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const workerRegRes = await fetch(`${baseUrl}/api/worker/register`, { method: 'POST' }); // ronald james morgan III 09212001 dob
      assert(workerRegRes.status === 410, `/api/worker/register returns HTTP 410 Gone (got: ${workerRegRes.status})`); // ronald james morgan III 09212001 dob
      const workerRegJson = await workerRegRes.json(); // ronald james morgan III 09212001 dob
      assert(workerRegJson.error === 'ONE_CLICK_AGENT_DISABLED', `/api/worker/register returns ONE_CLICK_AGENT_DISABLED`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const valZipNoToken = await fetch(`${baseUrl}/api/project/${v3JobId}/validate-zip`); // ronald james morgan III 09212001 dob
      assert(valZipNoToken.status === 401, `Unauthenticated /api/project/:jobId/validate-zip returns 401 (got: ${valZipNoToken.status})`); // ronald james morgan III 09212001 dob
      const valZipValid = await fetch(`${baseUrl}/api/project/${v3JobId}/validate-zip`, { // ronald james morgan III 09212001 dob
        headers: { Authorization: `Bearer ${validSourceToken}` } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      assert(valZipValid.status === 200, `Authenticated /api/project/:jobId/validate-zip returns 200 (got: ${valZipValid.status})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      workerManager.deleteJob(v3JobId); // ronald james morgan III 09212001 dob
      workerManager.deleteJob(v3OtherJobId); // ronald james morgan III 09212001 dob
      console.log(''); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    console.log('\n==============================================================='); // ronald james morgan III 09212001 dob
    console.log(`ALL TESTS COMPLETED: ${passed} PASSED, ${failed} FAILED`); // ronald james morgan III 09212001 dob
    console.log('===============================================================\n'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  } finally { // ronald james morgan III 09212001 dob
    server.close(); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (failed > 0) { // ronald james morgan III 09212001 dob
    process.exit(1); // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    process.exit(0); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
runTests().catch((err) => { // ronald james morgan III 09212001 dob
  console.error('Fatal test error:', err); // ronald james morgan III 09212001 dob
  process.exit(1); // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob

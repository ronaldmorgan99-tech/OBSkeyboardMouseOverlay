/** ronald james morgan III 09212001 dob
 * Verification Test Suite for Packaged Tauri GitHub Native HTTP Transport & Diagnostics ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * Validates Requirements: ronald james morgan III 09212001 dob
 * - Test A: Packaged Tauri -> GET https://api.github.com/ (unauthenticated read) ronald james morgan III 09212001 dob
 * - Test B: Packaged Tauri -> authenticated /user ronald james morgan III 09212001 dob
 * - Test C: Packaged Tauri -> repository GET ronald james morgan III 09212001 dob
 * - Test D: Create branch (exact method POST, exact URL) ronald james morgan III 09212001 dob
 * - Test E: Create commit (exact method POST, exact URL) ronald james morgan III 09212001 dob
 * - Test F: Create PR (exact method POST, exact URL) ronald james morgan III 09212001 dob
 * - Test G: Invalid token (Expected: 401, classified as GITHUB_HTTP_401, not network error) ronald james morgan III 09212001 dob
 * - Test H: Unavailable network (Expected: GITHUB_NETWORK_UNAVAILABLE / GITHUB_CONNECT_FAILED) ronald james morgan III 09212001 dob
 * - Test I: Timeout (Expected: GITHUB_REQUEST_TIMEOUT) ronald james morgan III 09212001 dob
 * - Test J: Tauri HTTP Plugin check when failed (TAURI_HTTP_PLUGIN_INITIALIZATION_FAILED) ronald james morgan III 09212001 dob
 * - Test K: clientDiagnoseGitHubConnection diagnostic report format ronald james morgan III 09212001 dob
 * - Test L: Preflight Stop Gate (fails read tests before any write operation) ronald james morgan III 09212001 dob
 * - Test M: Token scrub verification (tokens never appear in diagnostics) ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
import assert from 'assert'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 1. Setup mock packaged desktop environment globals | ronald james morgan III 09212001 dob
(global as any).window = { // ronald james morgan III 09212001 dob
  __TAURI_INTERNALS__: {}, // ronald james morgan III 09212001 dob
  __TAURI__: {}, // ronald james morgan III 09212001 dob
  location: { // ronald james morgan III 09212001 dob
    hostname: 'tauri.localhost', // ronald james morgan III 09212001 dob
    origin: 'http://tauri.localhost', // ronald james morgan III 09212001 dob
    protocol: 'tauri:' // ronald james morgan III 09212001 dob
  }, // ronald james morgan III 09212001 dob
  navigator: { // ronald james morgan III 09212001 dob
    userAgent: 'Mozilla/5.0 Windows NT 10.0 Win64 x64 Tauri/2.0' // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
}; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
async function runNativeHttpTests() { // ronald james morgan III 09212001 dob
  console.log('==============================================================='); // ronald james morgan III 09212001 dob
  console.log('STARTING PACKAGED TAURI GITHUB NATIVE HTTP TEST SUITE'); // ronald james morgan III 09212001 dob
  console.log('===============================================================\n'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let passed = 0; // ronald james morgan III 09212001 dob
  let failed = 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  function testAssert(condition: boolean, msg: string) { // ronald james morgan III 09212001 dob
    if (condition) { // ronald james morgan III 09212001 dob
      console.log(`  ✓ PASS: ${msg}`); // ronald james morgan III 09212001 dob
      passed++; // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      console.error(`  ✗ FAIL: ${msg}`); // ronald james morgan III 09212001 dob
      failed++; // ronald james morgan III 09212001 dob
      throw new Error(`Assertion failed: ${msg}`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const { // ronald james morgan III 09212001 dob
    gitHubFetch, // ronald james morgan III 09212001 dob
    getActiveHttpTransport, // ronald james morgan III 09212001 dob
    setMockHttpTransport, // ronald james morgan III 09212001 dob
    setMockPluginInitOverride, // ronald james morgan III 09212001 dob
    checkTauriHttpPlugin, // ronald james morgan III 09212001 dob
    classifyNetworkError, // ronald james morgan III 09212001 dob
    formatPluginStartupDiagnostic, // ronald james morgan III 09212001 dob
    GitHubRequestError // ronald james morgan III 09212001 dob
  } = await import('../src/services/nativeHttpTransport.js'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const { // ronald james morgan III 09212001 dob
    clientDiagnoseGitHubConnection, // ronald james morgan III 09212001 dob
    clientPreflightGitHubConnectivity, // ronald james morgan III 09212001 dob
    clientTestGitHubAuth, // ronald james morgan III 09212001 dob
    clientCommitAndSendPR, // ronald james morgan III 09212001 dob
    formatSafeNetworkDiagnostic // ronald james morgan III 09212001 dob
  } = await import('../src/services/clientGitHubService.js'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const { isPackagedDesktop } = await import('../src/utils/runtimeEnv.js'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Verify runtime detection | ronald james morgan III 09212001 dob
  testAssert(isPackagedDesktop() === true, 'Environment detected as packaged-tauri'); // ronald james morgan III 09212001 dob
  testAssert(getActiveHttpTransport() === 'tauri-native-http', 'Active transport is tauri-native-http'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // ------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // Test A: Packaged Tauri -> GET https://api.github.com/ (unauthenticated read) | ronald james morgan III 09212001 dob
  // ------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[Test A] Packaged Tauri -> GET https://api.github.com/ (unauthenticated read)...'); // ronald james morgan III 09212001 dob
  const interceptedCalls: Array<{ url: string; method: string; headers: Record<string, string>; body?: any }> = []; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  setMockHttpTransport(async (input, init) => { // ronald james morgan III 09212001 dob
    const urlStr = typeof input === 'string' ? input : input.toString(); // ronald james morgan III 09212001 dob
    const method = (init?.method || 'GET').toUpperCase(); // ronald james morgan III 09212001 dob
    const headers: Record<string, string> = {}; // ronald james morgan III 09212001 dob
    if (init?.headers) { // ronald james morgan III 09212001 dob
      if (init.headers instanceof Headers) { // ronald james morgan III 09212001 dob
        init.headers.forEach((v, k) => { headers[k] = v; }); // ronald james morgan III 09212001 dob
      } else if (Array.isArray(init.headers)) { // ronald james morgan III 09212001 dob
        init.headers.forEach(([k, v]) => { headers[k] = v; }); // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        Object.assign(headers, init.headers); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    interceptedCalls.push({ url: urlStr, method, headers, body: init?.body }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (urlStr === 'https://api.github.com/') { // ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
        current_user_url: 'https://api.github.com/user', // ronald james morgan III 09212001 dob
        rate_limit_url: 'https://api.github.com/rate_limit', // ronald james morgan III 09212001 dob
        repository_url: 'https://api.github.com/repos/{owner}/{repo}' // ronald james morgan III 09212001 dob
      }), { // ronald james morgan III 09212001 dob
        status: 200, // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (urlStr === 'https://api.github.com/rate_limit') { // ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
        resources: { // ronald james morgan III 09212001 dob
          core: { limit: 5000, remaining: 4999, reset: 1700000000 } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }), { // ronald james morgan III 09212001 dob
        status: 200, // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (urlStr === 'https://api.github.com/user') { // ronald james morgan III 09212001 dob
      const auth = headers['authorization'] || headers['Authorization']; // ronald james morgan III 09212001 dob
      if (!auth || auth.includes('invalid_pat')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
          message: 'Bad credentials', // ronald james morgan III 09212001 dob
          documentation_url: 'https://docs.github.com/rest' // ronald james morgan III 09212001 dob
        }), { // ronald james morgan III 09212001 dob
          status: 401, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
        login: 'tauri-windows-tester', // ronald james morgan III 09212001 dob
        id: 1234567, // ronald james morgan III 09212001 dob
        type: 'User' // ronald james morgan III 09212001 dob
      }), { // ronald james morgan III 09212001 dob
        status: 200, // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json', 'x-oauth-scopes': 'repo, workflow' } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (urlStr === 'https://api.github.com/repos/test-org/test-worker-repo') { // ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
        id: 998877, // ronald james morgan III 09212001 dob
        name: 'test-worker-repo', // ronald james morgan III 09212001 dob
        full_name: 'test-org/test-worker-repo', // ronald james morgan III 09212001 dob
        default_branch: 'main', // ronald james morgan III 09212001 dob
        permissions: { // ronald james morgan III 09212001 dob
          admin: true, // ronald james morgan III 09212001 dob
          push: true, // ronald james morgan III 09212001 dob
          pull: true // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }), { // ronald james morgan III 09212001 dob
        status: 200, // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (urlStr.includes('/git/ref/heads/build/')) { // ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
        message: 'Not Found' // ronald james morgan III 09212001 dob
      }), { // ronald james morgan III 09212001 dob
        status: 404, // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (urlStr.includes('/git/ref/heads/main')) { // ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
        ref: 'refs/heads/main', // ronald james morgan III 09212001 dob
        object: { // ronald james morgan III 09212001 dob
          sha: '1111222233334444555566667777888899990000', // ronald james morgan III 09212001 dob
          type: 'commit' // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }), { // ronald james morgan III 09212001 dob
        status: 200, // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (urlStr.endsWith('/git/refs') && method === 'POST') { // ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
        ref: 'refs/heads/build/job-tauri-001', // ronald james morgan III 09212001 dob
        object: { sha: '1111222233334444555566667777888899990000' } // ronald james morgan III 09212001 dob
      }), { // ronald james morgan III 09212001 dob
        status: 201, // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (urlStr.endsWith('/git/trees') && method === 'POST') { // ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
        sha: 'tree-sha-aabbccddeeff' // ronald james morgan III 09212001 dob
      }), { // ronald james morgan III 09212001 dob
        status: 201, // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (urlStr.endsWith('/git/commits') && method === 'POST') { // ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
        sha: 'commit-sha-778899aabbcc' // ronald james morgan III 09212001 dob
      }), { // ronald james morgan III 09212001 dob
        status: 201, // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (urlStr.includes('/git/refs/heads/') && method === 'PATCH') { // ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
        ref: 'refs/heads/build/job-tauri-001', // ronald james morgan III 09212001 dob
        object: { sha: 'commit-sha-778899aabbcc' } // ronald james morgan III 09212001 dob
      }), { // ronald james morgan III 09212001 dob
        status: 200, // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (urlStr.includes('/pulls?head=')) { // ronald james morgan III 09212001 dob
      return new Response(JSON.stringify([]), { // ronald james morgan III 09212001 dob
        status: 200, // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (urlStr.endsWith('/pulls') && method === 'POST') { // ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
        number: 42, // ronald james morgan III 09212001 dob
        html_url: 'https://github.com/test-org/test-worker-repo/pull/42', // ronald james morgan III 09212001 dob
        head: { sha: 'commit-sha-778899aabbcc' } // ronald james morgan III 09212001 dob
      }), { // ronald james morgan III 09212001 dob
        status: 201, // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return new Response(JSON.stringify({ status: 'ok' }), { status: 200, headers: { 'Content-Type': 'application/json' } }); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const rootRes = await gitHubFetch('https://api.github.com/'); // ronald james morgan III 09212001 dob
  testAssert(rootRes.ok === true, 'Root GET https://api.github.com/ succeeded'); // ronald james morgan III 09212001 dob
  testAssert(rootRes.status === 200, 'HTTP status is 200'); // ronald james morgan III 09212001 dob
  const rootData = await rootRes.json(); // ronald james morgan III 09212001 dob
  testAssert(Boolean(rootData.rate_limit_url), 'Root payload contains rate_limit_url'); // ronald james morgan III 09212001 dob
  testAssert(interceptedCalls[0].method === 'GET', 'Request method is GET'); // ronald james morgan III 09212001 dob
  testAssert(interceptedCalls[0].url === 'https://api.github.com/', 'Request target URL is https://api.github.com/'); // ronald james morgan III 09212001 dob
  testAssert(interceptedCalls[0].headers['Accept'] === 'application/vnd.github+json', 'Accept header is application/vnd.github+json'); // ronald james morgan III 09212001 dob
  testAssert(interceptedCalls[0].headers['X-GitHub-Api-Version'] === '2022-11-28', 'X-GitHub-Api-Version is 2022-11-28'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // ------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // Test B: Packaged Tauri -> authenticated /user | ronald james morgan III 09212001 dob
  // ------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[Test B] Packaged Tauri -> authenticated /user...'); // ronald james morgan III 09212001 dob
  const authRes = await clientTestGitHubAuth('ghp_valid_secret_token_123456789'); // ronald james morgan III 09212001 dob
  testAssert(authRes.authenticated === true, 'clientTestGitHubAuth returns authenticated=true'); // ronald james morgan III 09212001 dob
  testAssert(authRes.user === 'tauri-windows-tester', 'Returned username is tauri-windows-tester'); // ronald james morgan III 09212001 dob
  testAssert(authRes.scopes?.includes('repo'), 'Returned scopes include repo'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // ------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // Test C: Packaged Tauri -> repository GET | ronald james morgan III 09212001 dob
  // ------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[Test C] Packaged Tauri -> repository GET...'); // ronald james morgan III 09212001 dob
  const repoRes = await gitHubFetch('https://api.github.com/repos/test-org/test-worker-repo', { // ronald james morgan III 09212001 dob
    headers: { 'Authorization': 'Bearer ghp_valid_secret_token_123456789' } // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
  testAssert(repoRes.ok === true, 'GET repository returns 200 OK'); // ronald james morgan III 09212001 dob
  const repoJson = await repoRes.json(); // ronald james morgan III 09212001 dob
  testAssert(repoJson.full_name === 'test-org/test-worker-repo', 'Repository full_name matches'); // ronald james morgan III 09212001 dob
  testAssert(repoJson.permissions?.push === true, 'Token has push permission on repository'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // ------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // Test D, E, F: Write operations (Create branch, commit, PR) | ronald james morgan III 09212001 dob
  // ------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[Test D, E, F] Packaged Tauri -> Create branch, commit, PR...'); // ronald james morgan III 09212001 dob
  interceptedCalls.length = 0; // Clear history | ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const commitResult = await clientCommitAndSendPR({ // ronald james morgan III 09212001 dob
    owner: 'test-org', // ronald james morgan III 09212001 dob
    repo: 'test-worker-repo', // ronald james morgan III 09212001 dob
    token: 'ghp_valid_secret_token_123456789', // ronald james morgan III 09212001 dob
    jobId: 'job-tauri-001', // ronald james morgan III 09212001 dob
    projectName: 'DesktopApp', // ronald james morgan III 09212001 dob
    buildStrategy: 'tauri', // ronald james morgan III 09212001 dob
    files: { // ronald james morgan III 09212001 dob
      'src/main.rs': 'fn main() { println!("Hello Windows"); }', // ronald james morgan III 09212001 dob
      'package.json': '{"name": "desktop-app", "version": "1.0.0"}' // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    modifiedFilesSummary: [ // ronald james morgan III 09212001 dob
      { path: 'src/main.rs', action: 'added' } // ronald james morgan III 09212001 dob
    ], // ronald james morgan III 09212001 dob
    forceDirectClient: true // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  testAssert(commitResult.success === true, 'clientCommitAndSendPR succeeded'); // ronald james morgan III 09212001 dob
  testAssert(commitResult.branch === 'build/job-tauri-001', 'Created expected branch name build/job-tauri-001'); // ronald james morgan III 09212001 dob
  testAssert(commitResult.commitSha === 'commit-sha-778899aabbcc', 'Recorded new commit SHA'); // ronald james morgan III 09212001 dob
  testAssert(commitResult.pullRequestNumber === 42, 'Created PR #42'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Verify exact HTTP methods used during write pipeline (Requirements 9 & 10) | ronald james morgan III 09212001 dob
  const branchCreationCall = interceptedCalls.find(c => c.url.endsWith('/git/refs') && c.method === 'POST'); // ronald james morgan III 09212001 dob
  testAssert(Boolean(branchCreationCall), 'Stage CREATE_BRANCH used exact method POST on /git/refs'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const commitCreationCall = interceptedCalls.find(c => c.url.endsWith('/git/commits') && c.method === 'POST'); // ronald james morgan III 09212001 dob
  testAssert(Boolean(commitCreationCall), 'Stage CREATE_COMMIT used exact method POST on /git/commits'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const branchUpdateCall = interceptedCalls.find(c => c.url.includes('/git/refs/heads/') && c.method === 'PATCH'); // ronald james morgan III 09212001 dob
  testAssert(Boolean(branchUpdateCall), 'Stage UPDATE_BRANCH_REF used exact method PATCH on /git/refs/heads/...'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const prCreationCall = interceptedCalls.find(c => c.url.endsWith('/pulls') && c.method === 'POST'); // ronald james morgan III 09212001 dob
  testAssert(Boolean(prCreationCall), 'Stage CREATE_PR used exact method POST on /pulls'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // ------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // Test G: Invalid token (Expected: HTTP 401, not generic network error) | ronald james morgan III 09212001 dob
  // ------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[Test G] Invalid token handling...'); // ronald james morgan III 09212001 dob
  const invalidAuthResult = await clientTestGitHubAuth('invalid_pat_token_value_999'); // ronald james morgan III 09212001 dob
  testAssert(invalidAuthResult.authenticated === false, 'Invalid token returns authenticated=false'); // ronald james morgan III 09212001 dob
  testAssert(invalidAuthResult.error?.includes('401'), `Error explicitly indicates HTTP 401 (got: ${invalidAuthResult.error})`); // ronald james morgan III 09212001 dob
  testAssert(!invalidAuthResult.error?.toLowerCase().includes('offline'), '401 is NOT converted to network offline'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // ------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // Test H: Unavailable network (Expected: GITHUB_NETWORK_UNAVAILABLE / GITHUB_CONNECT_FAILED / GITHUB_CONNECTION_REFUSED) | ronald james morgan III 09212001 dob
  // ------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[Test H] Unavailable network classification...'); // ronald james morgan III 09212001 dob
  const connRefusedError = new Error('request failed: connection refused'); // ronald james morgan III 09212001 dob
  const classifiedRefused = classifyNetworkError(connRefusedError); // ronald james morgan III 09212001 dob
  testAssert( // ronald james morgan III 09212001 dob
    classifiedRefused === 'GITHUB_CONNECTION_REFUSED' || classifiedRefused === 'GITHUB_CONNECT_FAILED', // ronald james morgan III 09212001 dob
    `Connection refused classified as GITHUB_CONNECTION_REFUSED (got: ${classifiedRefused})` // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const netOfflineError = new Error('request failed: network offline: host unreachable, network is down'); // ronald james morgan III 09212001 dob
  const classifiedOffline = classifyNetworkError(netOfflineError); // ronald james morgan III 09212001 dob
  testAssert( // ronald james morgan III 09212001 dob
    classifiedOffline === 'GITHUB_NETWORK_UNAVAILABLE' || classifiedOffline === 'GITHUB_CONNECT_FAILED', // ronald james morgan III 09212001 dob
    `Network outage classified as GITHUB_NETWORK_UNAVAILABLE (got: ${classifiedOffline})` // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const netDiag = formatSafeNetworkDiagnostic({ // ronald james morgan III 09212001 dob
    operation: 'commit and create Pull Request', // ronald james morgan III 09212001 dob
    url: 'https://api.github.com/repos/test-org/test-worker-repo', // ronald james morgan III 09212001 dob
    method: 'POST', // ronald james morgan III 09212001 dob
    transport: 'tauri-native-http', // ronald james morgan III 09212001 dob
    hasToken: true, // ronald james morgan III 09212001 dob
    ownerConfigured: true, // ronald james morgan III 09212001 dob
    repoConfigured: true, // ronald james morgan III 09212001 dob
    error: netOfflineError // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  testAssert(netDiag.includes('Transport: tauri-native-http'), 'Diagnostic specifies Transport: tauri-native-http'); // ronald james morgan III 09212001 dob
  testAssert(netDiag.includes('Method: POST'), 'Diagnostic specifies exact Method: POST (not ambiguous POST/PATCH)'); // ronald james morgan III 09212001 dob
  testAssert(netDiag.includes('Native Tauri HTTP request failed'), 'Diagnostic includes native failure explanation'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // ------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // Test I: Timeout (Expected: GITHUB_REQUEST_TIMEOUT) | ronald james morgan III 09212001 dob
  // ------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[Test I] Timeout classification & instrumentation...'); // ronald james morgan III 09212001 dob
  setMockHttpTransport(async () => { // ronald james morgan III 09212001 dob
    // Delay 300ms to exceed 50ms timeout | ronald james morgan III 09212001 dob
    await new Promise(resolve => setTimeout(resolve, 300)); // ronald james morgan III 09212001 dob
    return new Response(JSON.stringify({ ok: true })); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let timeoutCaught = false; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    await gitHubFetch('https://api.github.com/user', { // ronald james morgan III 09212001 dob
      headers: { 'Authorization': 'Bearer ghp_some_token_123' } // ronald james morgan III 09212001 dob
    }, 50); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    timeoutCaught = true; // ronald james morgan III 09212001 dob
    testAssert(err instanceof GitHubRequestError, 'Thrown error is instance of GitHubRequestError'); // ronald james morgan III 09212001 dob
    testAssert( // ronald james morgan III 09212001 dob
      err.failureCode === 'GITHUB_REQUEST_TIMEOUT' || err.failureCode === 'GITHUB_TIMEOUT', // ronald james morgan III 09212001 dob
      `Timeout correctly classified as GITHUB_REQUEST_TIMEOUT (got: ${err.failureCode})` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    testAssert(err.name === 'TimeoutError' || err.errorName === 'TimeoutError', 'Error name is TimeoutError'); // ronald james morgan III 09212001 dob
    testAssert(err.timeoutMs === 50, 'Timeout value preserved in error (50ms)'); // ronald james morgan III 09212001 dob
    testAssert(err.elapsedMs >= 40, `Elapsed milliseconds measured (${err.elapsedMs}ms)`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  testAssert(timeoutCaught, 'Timeout triggered AbortController and threw error'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // ------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // Test J: Tauri HTTP Plugin check when failed | ronald james morgan III 09212001 dob
  // ------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[Test J] Tauri HTTP Plugin initialization failure reporting...'); // ronald james morgan III 09212001 dob
  setMockPluginInitOverride(false); // ronald james morgan III 09212001 dob
  const pluginCheckFail = await checkTauriHttpPlugin(); // ronald james morgan III 09212001 dob
  testAssert(pluginCheckFail.initialized === false, 'checkTauriHttpPlugin reports initialized=false'); // ronald james morgan III 09212001 dob
  testAssert(pluginCheckFail.status === 'failed', 'Plugin status is failed'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const pluginStartupDiag = formatPluginStartupDiagnostic(pluginCheckFail); // ronald james morgan III 09212001 dob
  testAssert(pluginStartupDiag.includes('TAURI HTTP PLUGIN:\nFAILED'), 'Startup diagnostic reports TAURI HTTP PLUGIN: FAILED'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let pluginThrowCaught = false; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    await gitHubFetch('https://api.github.com/user', {}); // ronald james morgan III 09212001 dob
  } catch (pluginErr: any) { // ronald james morgan III 09212001 dob
    pluginThrowCaught = true; // ronald james morgan III 09212001 dob
    testAssert( // ronald james morgan III 09212001 dob
      pluginErr.failureCode === 'TAURI_HTTP_PLUGIN_INITIALIZATION_FAILED' || pluginErr.failureCode === 'TAURI_HTTP_PLUGIN_INIT_FAILED', // ronald james morgan III 09212001 dob
      `Plugin failure classified as TAURI_HTTP_PLUGIN_INITIALIZATION_FAILED (got: ${pluginErr.failureCode})` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    testAssert( // ronald james morgan III 09212001 dob
      pluginErr.underlyingNativeError?.includes('Tauri HTTP plugin initialization failed'), // ronald james morgan III 09212001 dob
      'Underlying error contains clear plugin failure reason' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  testAssert(pluginThrowCaught, 'gitHubFetch threw immediately on uninitialized plugin without claiming network offline'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Reset plugin override | ronald james morgan III 09212001 dob
  setMockPluginInitOverride(true); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // ------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // Test K: clientDiagnoseGitHubConnection Diagnostic Report | ronald james morgan III 09212001 dob
  // ------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[Test K] clientDiagnoseGitHubConnection full suite...'); // ronald james morgan III 09212001 dob
  // Restore normal mock | ronald james morgan III 09212001 dob
  setMockHttpTransport(async (input, init) => { // ronald james morgan III 09212001 dob
    const urlStr = typeof input === 'string' ? input : input.toString(); // ronald james morgan III 09212001 dob
    if (urlStr === 'https://api.github.com/') return new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } }); // ronald james morgan III 09212001 dob
    if (urlStr === 'https://api.github.com/rate_limit') return new Response(JSON.stringify({ resources: { core: { remaining: 4950 } } }), { status: 200, headers: { 'Content-Type': 'application/json' } }); // ronald james morgan III 09212001 dob
    if (urlStr === 'https://api.github.com/user') return new Response(JSON.stringify({ login: 'tauri-windows-tester' }), { status: 200, headers: { 'Content-Type': 'application/json' } }); // ronald james morgan III 09212001 dob
    if (urlStr.includes('/repos/test-org/test-worker-repo')) { // ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
        full_name: 'test-org/test-worker-repo', // ronald james morgan III 09212001 dob
        permissions: { push: true, admin: true } // ronald james morgan III 09212001 dob
      }), { status: 200, headers: { 'Content-Type': 'application/json' } }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } }); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const fullDiagnostic = await clientDiagnoseGitHubConnection({ // ronald james morgan III 09212001 dob
    owner: 'test-org', // ronald james morgan III 09212001 dob
    repo: 'test-worker-repo', // ronald james morgan III 09212001 dob
    token: 'ghp_valid_secret_token_123456789' // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  testAssert(fullDiagnostic.allPassed === true, 'All diagnostic checks passed'); // ronald james morgan III 09212001 dob
  testAssert(fullDiagnostic.pluginStatus === 'PASS', 'Plugin status is PASS'); // ronald james morgan III 09212001 dob
  testAssert(fullDiagnostic.networkStatus === 'PASS', 'Network status is PASS'); // ronald james morgan III 09212001 dob
  testAssert(fullDiagnostic.tlsStatus === 'PASS', 'TLS/HTTPS status is PASS'); // ronald james morgan III 09212001 dob
  testAssert(fullDiagnostic.authStatus === 'PASS', 'GitHub authentication is PASS'); // ronald james morgan III 09212001 dob
  testAssert(fullDiagnostic.repoStatus === 'PASS', 'Repository access is PASS'); // ronald james morgan III 09212001 dob
  testAssert(fullDiagnostic.writePermission === 'PASS', 'Write permission is PASS'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.log('\n--- Generated Diagnostic Report Output ---'); // ronald james morgan III 09212001 dob
  console.log(fullDiagnostic.report); // ronald james morgan III 09212001 dob
  console.log('------------------------------------------\n'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  testAssert(fullDiagnostic.report.includes('Tauri HTTP plugin:          PASS'), 'Report contains Tauri HTTP plugin: PASS'); // ronald james morgan III 09212001 dob
  testAssert(fullDiagnostic.report.includes('api.github.com network:     PASS'), 'Report contains api.github.com network: PASS'); // ronald james morgan III 09212001 dob
  testAssert(fullDiagnostic.report.includes('TLS/HTTPS:                  PASS'), 'Report contains TLS/HTTPS: PASS'); // ronald james morgan III 09212001 dob
  testAssert(fullDiagnostic.report.includes('GitHub authentication:      PASS'), 'Report contains GitHub authentication: PASS'); // ronald james morgan III 09212001 dob
  testAssert(fullDiagnostic.report.includes('Repository access:          PASS'), 'Report contains Repository access: PASS'); // ronald james morgan III 09212001 dob
  testAssert(fullDiagnostic.report.includes('Write permission:           PASS'), 'Report contains Write permission: PASS'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // ------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // Test L: Preflight Stop Gate (Stops before writing if read connectivity fails) | ronald james morgan III 09212001 dob
  // ------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[Test L] Preflight Stop Gate...'); // ronald james morgan III 09212001 dob
  // Force api.github.com network to fail | ronald james morgan III 09212001 dob
  setMockHttpTransport(async (input) => { // ronald james morgan III 09212001 dob
    const urlStr = typeof input === 'string' ? input : input.toString(); // ronald james morgan III 09212001 dob
    if (urlStr === 'https://api.github.com/') { // ronald james morgan III 09212001 dob
      throw new Error('DNS failure: getaddrinfo ENOTFOUND api.github.com'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return new Response('{}', { status: 200 }); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let preflightHalted = false; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    await clientPreflightGitHubConnectivity({ // ronald james morgan III 09212001 dob
      owner: 'test-org', // ronald james morgan III 09212001 dob
      repo: 'test-worker-repo', // ronald james morgan III 09212001 dob
      token: 'ghp_valid_secret_token_123456789' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } catch (gateErr: any) { // ronald james morgan III 09212001 dob
    preflightHalted = true; // ronald james morgan III 09212001 dob
    testAssert(gateErr.method === 'GET', 'Preflight failing request used method GET (no write attempted)'); // ronald james morgan III 09212001 dob
    testAssert(gateErr.url === 'https://api.github.com/', 'Preflight halted at root URL https://api.github.com/'); // ronald james morgan III 09212001 dob
    testAssert( // ronald james morgan III 09212001 dob
      gateErr.failureCode === 'GITHUB_DNS_FAILED' || gateErr.failureCode === 'GITHUB_CONNECT_FAILED', // ronald james morgan III 09212001 dob
      `DNS failure classified appropriately (got: ${gateErr.failureCode})` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  testAssert(preflightHalted, 'Preflight stop gate halted immediately before attempting write operations'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // ------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // Test M: Token scrub verification | ronald james morgan III 09212001 dob
  // ------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[Test M] Token scrub security verification...'); // ronald james morgan III 09212001 dob
  const secretPat = 'ghp_super_secret_pat_9876543210zyxwvu'; // ronald james morgan III 09212001 dob
  const rawSecretError = new Error(`Request failed with Authorization: Bearer ${secretPat} and token ${secretPat}`); // ronald james morgan III 09212001 dob
  const scrubbedDiag = formatSafeNetworkDiagnostic({ // ronald james morgan III 09212001 dob
    operation: 'commit and create Pull Request', // ronald james morgan III 09212001 dob
    url: 'https://api.github.com/repos/test-org/test-worker-repo', // ronald james morgan III 09212001 dob
    method: 'POST', // ronald james morgan III 09212001 dob
    error: rawSecretError // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  testAssert(!scrubbedDiag.includes(secretPat), 'Diagnostic never leaks secret GitHub PAT'); // ronald james morgan III 09212001 dob
  testAssert(scrubbedDiag.includes('ghp_***'), 'Secret PAT is scrubbed to ghp_*** in diagnostic'); // ronald james morgan III 09212001 dob
  testAssert(scrubbedDiag.includes('Bearer ***'), 'Authorization header is scrubbed to Bearer ***'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Cleanup | ronald james morgan III 09212001 dob
  setMockHttpTransport(null); // ronald james morgan III 09212001 dob
  setMockPluginInitOverride(null); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.log('\n==============================================================='); // ronald james morgan III 09212001 dob
  console.log(`TEST SUITE FINISHED: ${passed} PASSED, ${failed} FAILED`); // ronald james morgan III 09212001 dob
  console.log('===============================================================\n'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (failed > 0) { // ronald james morgan III 09212001 dob
    process.exit(1); // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    process.exit(0); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
runNativeHttpTests().catch(err => { // ronald james morgan III 09212001 dob
  console.error('Fatal test error:', err); // ronald james morgan III 09212001 dob
  process.exit(1); // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob

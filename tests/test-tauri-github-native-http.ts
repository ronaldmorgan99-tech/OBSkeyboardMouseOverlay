/** ronald james morgan III 09212001 dob
 * Automated test suite for Packaged Tauri GitHub Native HTTP transport and diagnostics. ronald james morgan III 09212001 dob
 * Tests A through I as specified in requirements: ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * Test A: Packaged Tauri -> GET https://api.github.com/ ronald james morgan III 09212001 dob
 * Test B: Packaged Tauri -> authenticated /user ronald james morgan III 09212001 dob
 * Test C: Packaged Tauri -> repository GET ronald james morgan III 09212001 dob
 * Test D: Create branch ronald james morgan III 09212001 dob
 * Test E: Create commit ronald james morgan III 09212001 dob
 * Test F: Create PR ronald james morgan III 09212001 dob
 * Test G: Invalid token (Expected: 401, not network error) ronald james morgan III 09212001 dob
 * Test H: Unavailable network (Expected: GITHUB_NETWORK_UNAVAILABLE) ronald james morgan III 09212001 dob
 * Test I: Timeout (Expected: GITHUB_REQUEST_TIMEOUT) ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  gitHubFetch, // ronald james morgan III 09212001 dob
  setMockHttpTransport, // ronald james morgan III 09212001 dob
  setMockPluginInitOverride, // ronald james morgan III 09212001 dob
  checkTauriHttpPlugin, // ronald james morgan III 09212001 dob
  classifyNetworkError, // ronald james morgan III 09212001 dob
  GitHubRequestError, // ronald james morgan III 09212001 dob
  formatPluginStartupDiagnostic // ronald james morgan III 09212001 dob
} from '../src/services/nativeHttpTransport.js'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  clientDiagnoseGitHubConnection, // ronald james morgan III 09212001 dob
  clientCommitAndSendPR, // ronald james morgan III 09212001 dob
  clientTestGitHubAuth, // ronald james morgan III 09212001 dob
  formatSafeNetworkDiagnostic // ronald james morgan III 09212001 dob
} from '../src/services/clientGitHubService.js'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function assert(condition: boolean, msg: string) { // ronald james morgan III 09212001 dob
  if (!condition) { // ronald james morgan III 09212001 dob
    console.error(`FAILED: ${msg}`); // ronald james morgan III 09212001 dob
    throw new Error(`Assertion failed: ${msg}`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  console.log(`  ✓ ${msg}`); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
async function runTests() { // ronald james morgan III 09212001 dob
  console.log('================================================================'); // ronald james morgan III 09212001 dob
  console.log('RUNNING PACKAGED TAURI GITHUB NATIVE HTTP TEST SUITE (A - I)'); // ronald james morgan III 09212001 dob
  console.log('================================================================\n'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Set mock plugin init override to true so packaged desktop checks succeed | ronald james morgan III 09212001 dob
  setMockPluginInitOverride(true); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Track HTTP requests | ronald james morgan III 09212001 dob
  const interceptedCalls: Array<{ url: string; method: string; headers: Record<string, string>; body?: any }> = []; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Mock server state | ronald james morgan III 09212001 dob
  const repoOwner = 'ronaldmorgan99-tech'; // ronald james morgan III 09212001 dob
  const repoName = 'windows-build-worker'; // ronald james morgan III 09212001 dob
  const validToken = 'ghp_valid_test_token_secret_123'; // ronald james morgan III 09212001 dob
  const invalidToken = 'ghp_invalid_expired_token_456'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let defaultBranchSha = '1111222233334444555566667777888899990000'; // ronald james morgan III 09212001 dob
  let createdTreeSha = ''; // ronald james morgan III 09212001 dob
  let createdCommitSha = ''; // ronald james morgan III 09212001 dob
  let createdBranchRef = ''; // ronald james morgan III 09212001 dob
  let createdPrNumber = 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  setMockHttpTransport(async (input: string | URL, init?: RequestInit) => { // ronald james morgan III 09212001 dob
    const url = typeof input === 'string' ? input : input.toString(); // ronald james morgan III 09212001 dob
    const method = (init?.method || 'GET').toUpperCase(); // ronald james morgan III 09212001 dob
    const headers: Record<string, string> = {}; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (init?.headers) { // ronald james morgan III 09212001 dob
      if (init.headers instanceof Headers) { // ronald james morgan III 09212001 dob
        init.headers.forEach((v, k) => { headers[k.toLowerCase()] = v; }); // ronald james morgan III 09212001 dob
      } else if (Array.isArray(init.headers)) { // ronald james morgan III 09212001 dob
        init.headers.forEach(([k, v]) => { headers[k.toLowerCase()] = v; }); // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        Object.entries(init.headers).forEach(([k, v]) => { headers[k.toLowerCase()] = String(v); }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    let bodyData: any = null; // ronald james morgan III 09212001 dob
    if (init?.body && typeof init.body === 'string') { // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        bodyData = JSON.parse(init.body); // ronald james morgan III 09212001 dob
      } catch { // ronald james morgan III 09212001 dob
        bodyData = init.body; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    interceptedCalls.push({ url, method, headers, body: bodyData }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Handle Test A: GET https://api.github.com/ | ronald james morgan III 09212001 dob
    if (url === 'https://api.github.com/' && method === 'GET') { // ronald james morgan III 09212001 dob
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
    // Handle rate limit: GET https://api.github.com/rate_limit | ronald james morgan III 09212001 dob
    if (url === 'https://api.github.com/rate_limit' && method === 'GET') { // ronald james morgan III 09212001 dob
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
    // Handle Test B: GET https://api.github.com/user | ronald james morgan III 09212001 dob
    if (url === 'https://api.github.com/user' && method === 'GET') { // ronald james morgan III 09212001 dob
      const auth = headers['authorization']; // ronald james morgan III 09212001 dob
      if (!auth || !auth.includes(validToken)) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
          message: 'Bad credentials', // ronald james morgan III 09212001 dob
          documentation_url: 'https://docs.github.com/rest' // ronald james morgan III 09212001 dob
        }), { // ronald james morgan III 09212001 dob
          status: 401, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
        login: 'ronaldmorgan99-tech', // ronald james morgan III 09212001 dob
        id: 1234567, // ronald james morgan III 09212001 dob
        name: 'Ronald Morgan', // ronald james morgan III 09212001 dob
        type: 'User' // ronald james morgan III 09212001 dob
      }), { // ronald james morgan III 09212001 dob
        status: 200, // ronald james morgan III 09212001 dob
        headers: { // ronald james morgan III 09212001 dob
          'Content-Type': 'application/json', // ronald james morgan III 09212001 dob
          'x-oauth-scopes': 'repo, workflow' // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Handle GET repository (repos/:owner/:repo) | ronald james morgan III 09212001 dob
    if (url.startsWith('https://api.github.com/repos/') && !url.includes('/git/') && !url.includes('/pulls') && method === 'GET') { // ronald james morgan III 09212001 dob
      const auth = headers['authorization']; // ronald james morgan III 09212001 dob
      if (!auth || !auth.includes(validToken)) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ message: 'Not Found' }), { // ronald james morgan III 09212001 dob
          status: 404, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      const match = url.match(/https:\/\/api\.github\.com\/repos\/([^\/]+)\/([^\/]+)$/); // ronald james morgan III 09212001 dob
      const matchedOwner = match ? match[1] : repoOwner; // ronald james morgan III 09212001 dob
      const matchedRepo = match ? match[2] : repoName; // ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
        name: matchedRepo, // ronald james morgan III 09212001 dob
        full_name: `${matchedOwner}/${matchedRepo}`, // ronald james morgan III 09212001 dob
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
    // Ref: main branch | ronald james morgan III 09212001 dob
    if (url.includes('/git/ref/heads/main') && method === 'GET') { // ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
        ref: 'refs/heads/main', // ronald james morgan III 09212001 dob
        object: { sha: defaultBranchSha, type: 'commit' } // ronald james morgan III 09212001 dob
      }), { // ronald james morgan III 09212001 dob
        status: 200, // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Handle Test D: Create branch (POST /repos/:owner/:repo/git/refs) | ronald james morgan III 09212001 dob
    if (url.endsWith('/git/refs') && method === 'POST') { // ronald james morgan III 09212001 dob
      createdBranchRef = bodyData?.ref; // ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
        ref: bodyData?.ref, // ronald james morgan III 09212001 dob
        object: { sha: bodyData?.sha, type: 'commit' } // ronald james morgan III 09212001 dob
      }), { // ronald james morgan III 09212001 dob
        status: 201, // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Ref: check newly created branch | ronald james morgan III 09212001 dob
    if (url.includes('/git/ref/heads/build/') && method === 'GET') { // ronald james morgan III 09212001 dob
      if (createdBranchRef) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
          ref: createdBranchRef, // ronald james morgan III 09212001 dob
          object: { sha: defaultBranchSha, type: 'commit' } // ronald james morgan III 09212001 dob
        }), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Blobs POST | ronald james morgan III 09212001 dob
    if (url.endsWith('/git/blobs') && method === 'POST') { // ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
        sha: 'blob-sha-1234567890' // ronald james morgan III 09212001 dob
      }), { // ronald james morgan III 09212001 dob
        status: 201, // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Git Trees POST | ronald james morgan III 09212001 dob
    if (url.endsWith('/git/trees') && method === 'POST') { // ronald james morgan III 09212001 dob
      createdTreeSha = 'tree-sha-abcdef1234567890'; // ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
        sha: createdTreeSha // ronald james morgan III 09212001 dob
      }), { // ronald james morgan III 09212001 dob
        status: 201, // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Handle Test E: Create commit (POST /repos/:owner/:repo/git/commits) | ronald james morgan III 09212001 dob
    if (url.endsWith('/git/commits') && method === 'POST') { // ronald james morgan III 09212001 dob
      createdCommitSha = 'commit-sha-998877665544332211'; // ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
        sha: createdCommitSha, // ronald james morgan III 09212001 dob
        message: bodyData?.message, // ronald james morgan III 09212001 dob
        tree: { sha: bodyData?.tree } // ronald james morgan III 09212001 dob
      }), { // ronald james morgan III 09212001 dob
        status: 201, // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Branch update PATCH | ronald james morgan III 09212001 dob
    if (url.includes('/git/refs/heads/build/') && method === 'PATCH') { // ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
        ref: createdBranchRef, // ronald james morgan III 09212001 dob
        object: { sha: bodyData?.sha, type: 'commit' } // ronald james morgan III 09212001 dob
      }), { // ronald james morgan III 09212001 dob
        status: 200, // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Existing PRs check | ronald james morgan III 09212001 dob
    if (url.includes('/pulls') && method === 'GET') { // ronald james morgan III 09212001 dob
      return new Response(JSON.stringify([]), { // ronald james morgan III 09212001 dob
        status: 200, // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Handle Test F: Create PR (POST /repos/:owner/:repo/pulls) | ronald james morgan III 09212001 dob
    if (url.endsWith('/pulls') && method === 'POST') { // ronald james morgan III 09212001 dob
      createdPrNumber = 42; // ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
        number: createdPrNumber, // ronald james morgan III 09212001 dob
        html_url: `https://github.com/user-app-org/my-custom-tauri-app/pull/${createdPrNumber}`, // ronald james morgan III 09212001 dob
        title: bodyData?.title, // ronald james morgan III 09212001 dob
        head: { sha: createdCommitSha } // ronald james morgan III 09212001 dob
      }), { // ronald james morgan III 09212001 dob
        status: 201, // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return new Response(JSON.stringify({ message: 'Unhandled mock URL' }), { status: 404 }); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST A: Packaged Tauri -> GET https://api.github.com/ | ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('[TEST A] Packaged Tauri -> GET https://api.github.com/ (Unauthenticated)'); // ronald james morgan III 09212001 dob
  const resA = await gitHubFetch('https://api.github.com/'); // ronald james morgan III 09212001 dob
  assert(resA.ok === true, 'GET https://api.github.com/ succeeds with HTTP 200'); // ronald james morgan III 09212001 dob
  const dataA = await resA.json(); // ronald james morgan III 09212001 dob
  assert(Boolean(dataA.current_user_url), 'Root GitHub API returns expected metadata'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Verify headers sent: Accept, X-GitHub-Api-Version | ronald james morgan III 09212001 dob
  const lastCallA = interceptedCalls[interceptedCalls.length - 1]; // ronald james morgan III 09212001 dob
  assert(lastCallA.headers['accept'] === 'application/vnd.github+json', 'Accept header is application/vnd.github+json'); // ronald james morgan III 09212001 dob
  assert(lastCallA.headers['x-github-api-version'] === '2022-11-28', 'X-GitHub-Api-Version header is 2022-11-28'); // ronald james morgan III 09212001 dob
  assert(!lastCallA.headers['authorization'], 'Unauthenticated request contains NO authorization header'); // ronald james morgan III 09212001 dob
  console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST B: Packaged Tauri -> Authenticated /user | ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('[TEST B] Packaged Tauri -> Authenticated GET /user'); // ronald james morgan III 09212001 dob
  const resB = await gitHubFetch('https://api.github.com/user', { // ronald james morgan III 09212001 dob
    headers: { 'Authorization': `Bearer ${validToken}` } // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
  assert(resB.ok === true, 'GET https://api.github.com/user succeeds with valid token'); // ronald james morgan III 09212001 dob
  const dataB = await resB.json(); // ronald james morgan III 09212001 dob
  assert(dataB.login === 'ronaldmorgan99-tech', 'Authenticated as expected user @ronaldmorgan99-tech'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const lastCallB = interceptedCalls[interceptedCalls.length - 1]; // ronald james morgan III 09212001 dob
  assert(lastCallB.headers['authorization'] === `Bearer ${validToken}`, 'Authorization header contains Bearer token'); // ronald james morgan III 09212001 dob
  console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST C: Packaged Tauri -> Repository GET | ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('[TEST C] Packaged Tauri -> Repository GET'); // ronald james morgan III 09212001 dob
  const resC = await gitHubFetch(`https://api.github.com/repos/${repoOwner}/${repoName}`, { // ronald james morgan III 09212001 dob
    headers: { 'Authorization': `Bearer ${validToken}` } // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
  assert(resC.ok === true, `GET repository /repos/${repoOwner}/${repoName} succeeds`); // ronald james morgan III 09212001 dob
  const dataC = await resC.json(); // ronald james morgan III 09212001 dob
  assert(dataC.full_name === `${repoOwner}/${repoName}`, `Repository name verified: ${dataC.full_name}`); // ronald james morgan III 09212001 dob
  assert(dataC.permissions?.push === true, 'Token has push permissions'); // ronald james morgan III 09212001 dob
  console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Diagnostic Test with clientDiagnoseGitHubConnection | ronald james morgan III 09212001 dob
  console.log('[TEST A-C INTEGRATED] Running clientDiagnoseGitHubConnection...'); // ronald james morgan III 09212001 dob
  const diagSummary = await clientDiagnoseGitHubConnection({ // ronald james morgan III 09212001 dob
    owner: repoOwner, // ronald james morgan III 09212001 dob
    repo: repoName, // ronald james morgan III 09212001 dob
    token: validToken, // ronald james morgan III 09212001 dob
    forcePackaged: true // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
  assert(diagSummary.allPassed === true, 'Comprehensive diagnostic: allPassed=true'); // ronald james morgan III 09212001 dob
  assert(diagSummary.pluginStatus === 'PASS' || diagSummary.pluginStatus === 'N/A', 'Tauri HTTP plugin check PASS'); // ronald james morgan III 09212001 dob
  assert(diagSummary.networkStatus === 'PASS', 'api.github.com network PASS'); // ronald james morgan III 09212001 dob
  assert(diagSummary.tlsStatus === 'PASS', 'TLS/HTTPS PASS'); // ronald james morgan III 09212001 dob
  assert(diagSummary.authStatus === 'PASS', 'GitHub authentication PASS'); // ronald james morgan III 09212001 dob
  assert(diagSummary.repoStatus === 'PASS', 'Repository access PASS'); // ronald james morgan III 09212001 dob
  assert(diagSummary.writePermission === 'PASS', 'Write permission PASS'); // ronald james morgan III 09212001 dob
  assert(diagSummary.report.includes('Tauri HTTP plugin:          PASS'), 'Diagnostic report includes formatted plugin check'); // ronald james morgan III 09212001 dob
  assert(diagSummary.report.includes('Write permission:           PASS'), 'Diagnostic report includes formatted write permission'); // ronald james morgan III 09212001 dob
  console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST D, E, F: Create Branch, Create Commit, PR Isolation / Creation | ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('[TEST D, E, F] Testing write lifecycle & WORKER_MAIN_TARGET_REJECTED...'); // ronald james morgan III 09212001 dob
  // Part 1: Staging to worker repo creates branch & commit, but REJECTS PR to worker main | ronald james morgan III 09212001 dob
  const workerSyncResult = await clientCommitAndSendPR({ // ronald james morgan III 09212001 dob
    owner: repoOwner, // ronald james morgan III 09212001 dob
    repo: repoName, // ronald james morgan III 09212001 dob
    token: validToken, // ronald james morgan III 09212001 dob
    jobId: 'job-test-789', // ronald james morgan III 09212001 dob
    projectName: 'WindowsWorkerApp', // ronald james morgan III 09212001 dob
    buildStrategy: 'tauri', // ronald james morgan III 09212001 dob
    files: { // ronald james morgan III 09212001 dob
      'src/main.rs': 'fn main() { println!("Hello Windows"); }', // ronald james morgan III 09212001 dob
      'src-tauri/Cargo.toml': '[package]\nname = "test"\nversion = "0.1.0"\n' // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    forceDirectClient: true // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  assert(workerSyncResult.success === true, 'clientCommitAndSendPR succeeded completely'); // ronald james morgan III 09212001 dob
  assert(workerSyncResult.branch === 'build/job-test-789', 'Created staging branch build/job-test-789 (Test D)'); // ronald james morgan III 09212001 dob
  assert(workerSyncResult.commitSha === 'commit-sha-998877665544332211', 'Created commit with SHA (Test E)'); // ronald james morgan III 09212001 dob
  assert(workerSyncResult.pullRequestNumber === undefined, 'WORKER_MAIN_TARGET_REJECTED: Staging build does NOT create PR to worker main'); // ronald james morgan III 09212001 dob
  assert(workerSyncResult.pullRequestUrl === undefined, 'WORKER_MAIN_TARGET_REJECTED: No pull request URL for worker main'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Verify individual stages in interceptedCalls for worker staging | ronald james morgan III 09212001 dob
  const branchCreationCall = interceptedCalls.find(c => c.url.endsWith('/git/refs') && c.method === 'POST'); // ronald james morgan III 09212001 dob
  assert(Boolean(branchCreationCall), 'Dispatched POST /git/refs to create branch'); // ronald james morgan III 09212001 dob
  assert(branchCreationCall?.body?.ref === 'refs/heads/build/job-test-789', 'Branch ref is refs/heads/build/job-test-789'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const commitCreationCall = interceptedCalls.find(c => c.url.endsWith('/git/commits') && c.method === 'POST'); // ronald james morgan III 09212001 dob
  assert(Boolean(commitCreationCall), 'Dispatched POST /git/commits to create commit'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Part 2: Legitimate user application repository (non-worker) creates PR normally | ronald james morgan III 09212001 dob
  const userRepoOwner = 'user-app-org'; // ronald james morgan III 09212001 dob
  const userRepoName = 'my-custom-tauri-app'; // ronald james morgan III 09212001 dob
  const userAppResult = await clientCommitAndSendPR({ // ronald james morgan III 09212001 dob
    owner: userRepoOwner, // ronald james morgan III 09212001 dob
    repo: userRepoName, // ronald james morgan III 09212001 dob
    token: validToken, // ronald james morgan III 09212001 dob
    jobId: 'job-test-user-app', // ronald james morgan III 09212001 dob
    projectName: 'MyCustomTauriApp', // ronald james morgan III 09212001 dob
    buildStrategy: 'tauri', // ronald james morgan III 09212001 dob
    files: { // ronald james morgan III 09212001 dob
      'package.json': JSON.stringify({ name: 'my-custom-tauri-app', version: '1.0.0' }), // ronald james morgan III 09212001 dob
      'src/App.tsx': 'export default function App() {}' // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    forceDirectClient: true // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
  assert(userAppResult.success === true, 'User app PR creation succeeded'); // ronald james morgan III 09212001 dob
  assert(userAppResult.pullRequestNumber === 42, 'Created Pull Request #42 on user application repository (Test F)'); // ronald james morgan III 09212001 dob
  assert(Boolean(userAppResult.pullRequestUrl), 'Pull request URL returned for user project'); // ronald james morgan III 09212001 dob
  console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST G: Invalid Token -> Returns 401 (NOT Network Error) | ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('[TEST G] Invalid Token Authentication (Expected: 401 not network error)'); // ronald james morgan III 09212001 dob
  const resG = await clientTestGitHubAuth(invalidToken, { forceDirectClient: true }); // ronald james morgan III 09212001 dob
  assert(resG.authenticated === false, 'Invalid token reports authenticated=false'); // ronald james morgan III 09212001 dob
  assert(Boolean(resG.error?.includes('401') || resG.error?.includes('credentials')), `Reports HTTP 401 error message: "${resG.error}"`); // ronald james morgan III 09212001 dob
  assert(!resG.error?.includes('Network error: Native Tauri HTTP request failed'), 'Error is classified as 401, NOT generic network error'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Also verify through clientDiagnoseGitHubConnection | ronald james morgan III 09212001 dob
  const diagG = await clientDiagnoseGitHubConnection({ // ronald james morgan III 09212001 dob
    owner: repoOwner, // ronald james morgan III 09212001 dob
    repo: repoName, // ronald james morgan III 09212001 dob
    token: invalidToken, // ronald james morgan III 09212001 dob
    forcePackaged: true // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
  assert(diagG.authStatus === 'FAIL', 'Authentication check fails with invalid token'); // ronald james morgan III 09212001 dob
  assert(diagG.failureCode === 'GITHUB_HTTP_401', 'Classified failure code is GITHUB_HTTP_401'); // ronald james morgan III 09212001 dob
  console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST H: Unavailable Network -> Returns GITHUB_NETWORK_UNAVAILABLE | ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('[TEST H] Unavailable Network (Expected: GITHUB_NETWORK_UNAVAILABLE)'); // ronald james morgan III 09212001 dob
  setMockHttpTransport(async () => { // ronald james morgan III 09212001 dob
    const err = new Error('network offline: Host is disconnected from internet'); // ronald james morgan III 09212001 dob
    err.name = 'TypeError'; // ronald james morgan III 09212001 dob
    throw err; // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    await gitHubFetch('https://api.github.com/'); // ronald james morgan III 09212001 dob
    assert(false, 'Expected network error to throw'); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    assert(err instanceof GitHubRequestError, 'Throws structured GitHubRequestError'); // ronald james morgan III 09212001 dob
    assert(err.failureCode === 'GITHUB_NETWORK_UNAVAILABLE', `Failure code is GITHUB_NETWORK_UNAVAILABLE (got: ${err.failureCode})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const diagH = formatSafeNetworkDiagnostic({ // ronald james morgan III 09212001 dob
      operation: 'GET root', // ronald james morgan III 09212001 dob
      url: 'https://api.github.com/', // ronald james morgan III 09212001 dob
      method: 'GET', // ronald james morgan III 09212001 dob
      transport: 'tauri-native-http', // ronald james morgan III 09212001 dob
      error: err // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert(diagH.includes('GITHUB_NETWORK_UNAVAILABLE'), 'Diagnostic includes GITHUB_NETWORK_UNAVAILABLE'); // ronald james morgan III 09212001 dob
    assert(diagH.includes('Network offline'), 'Diagnostic explains network offline'); // ronald james morgan III 09212001 dob
    assert(!diagH.includes(validToken), 'Diagnostic does not leak token'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST I: Timeout -> Returns GITHUB_REQUEST_TIMEOUT | ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('[TEST I] Request Timeout (Expected: GITHUB_REQUEST_TIMEOUT)'); // ronald james morgan III 09212001 dob
  setMockHttpTransport(async (input, init) => { // ronald james morgan III 09212001 dob
    // Simulate delay that exceeds timeoutMs | ronald james morgan III 09212001 dob
    return new Promise((resolve, reject) => { // ronald james morgan III 09212001 dob
      if (init?.signal) { // ronald james morgan III 09212001 dob
        init.signal.addEventListener('abort', () => { // ronald james morgan III 09212001 dob
          const abortErr = new Error('The operation was aborted due to timeout'); // ronald james morgan III 09212001 dob
          abortErr.name = 'AbortError'; // ronald james morgan III 09212001 dob
          reject(abortErr); // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    await gitHubFetch('https://api.github.com/', {}, 50); // 50ms timeout | ronald james morgan III 09212001 dob
    assert(false, 'Expected timeout error to throw'); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    assert(err instanceof GitHubRequestError, 'Throws structured GitHubRequestError'); // ronald james morgan III 09212001 dob
    assert(err.failureCode === 'GITHUB_REQUEST_TIMEOUT', `Failure code is GITHUB_REQUEST_TIMEOUT (got: ${err.failureCode})`); // ronald james morgan III 09212001 dob
    assert(err.message.includes('timed out'), 'Error message clearly indicates timeout'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const diagI = formatSafeNetworkDiagnostic({ // ronald james morgan III 09212001 dob
      operation: 'GET root', // ronald james morgan III 09212001 dob
      url: 'https://api.github.com/', // ronald james morgan III 09212001 dob
      method: 'GET', // ronald james morgan III 09212001 dob
      timeoutMs: 50, // ronald james morgan III 09212001 dob
      transport: 'tauri-native-http', // ronald james morgan III 09212001 dob
      error: err // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert(diagI.includes('GITHUB_REQUEST_TIMEOUT'), 'Diagnostic includes GITHUB_REQUEST_TIMEOUT'); // ronald james morgan III 09212001 dob
    assert(diagI.includes('Connection timeout'), 'Diagnostic explains connection timeout'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST J: Plugin Initialization Failure Diagnostic | ronald james morgan III 09212001 dob
  // -------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('[TEST J] Plugin Initialization Failure (Expected: TAURI_HTTP_PLUGIN_INITIALIZATION_FAILED)'); // ronald james morgan III 09212001 dob
  setMockPluginInitOverride(false); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const pluginResult = await checkTauriHttpPlugin(); // ronald james morgan III 09212001 dob
  assert(pluginResult.status === 'failed', 'Plugin check reports status=failed when uninitialized'); // ronald james morgan III 09212001 dob
  assert(pluginResult.initialized === false, 'Plugin check reports initialized=false'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const pluginStartupDiag = formatPluginStartupDiagnostic(pluginResult); // ronald james morgan III 09212001 dob
  assert(pluginStartupDiag.includes('TAURI HTTP PLUGIN:\nFAILED'), 'Plugin startup diagnostic displays FAILED'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const diagJ = await clientDiagnoseGitHubConnection({ // ronald james morgan III 09212001 dob
    owner: repoOwner, // ronald james morgan III 09212001 dob
    repo: repoName, // ronald james morgan III 09212001 dob
    token: validToken, // ronald james morgan III 09212001 dob
    forcePackaged: true // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
  assert(diagJ.pluginStatus === 'FAIL', 'Diagnostic summary reports pluginStatus=FAIL'); // ronald james morgan III 09212001 dob
  assert(diagJ.failureCode === 'TAURI_HTTP_PLUGIN_INITIALIZATION_FAILED', 'Classification is TAURI_HTTP_PLUGIN_INITIALIZATION_FAILED'); // ronald james morgan III 09212001 dob
  console.log(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Cleanup | ronald james morgan III 09212001 dob
  setMockHttpTransport(null); // ronald james morgan III 09212001 dob
  setMockPluginInitOverride(null); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.log('================================================================'); // ronald james morgan III 09212001 dob
  console.log('ALL TESTS (A - J) PASSED SUCCESSFULLY! ✓'); // ronald james morgan III 09212001 dob
  console.log('================================================================'); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
runTests().catch(err => { // ronald james morgan III 09212001 dob
  console.error('Test suite failed:', err); // ronald james morgan III 09212001 dob
  process.exit(1); // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob

/** ronald james morgan III 09212001 dob
 * Test Suite: Workflow Dispatch Ref Resolution & Build Ref Separation ronald james morgan III 09212001 dob
 *  ronald james morgan III 09212001 dob
 * Verifies: ronald james morgan III 09212001 dob
 * 1. Distinction between WORKFLOW DISPATCH REF and TARGET BUILD REF. ronald james morgan III 09212001 dob
 * 2. Repository default branch resolution (no hardcoded 'master'). ronald james morgan III 09212001 dob
 * 3. Pre-dispatch verification of target build ref (BUILD_REF_VALID / BUILD_REF_NOT_FOUND). ronald james morgan III 09212001 dob
 * 4. Pre-dispatch verification of workflow file existence (WORKFLOW FILE: FOUND / MISSING). ronald james morgan III 09212001 dob
 * 5. Explicit dispatch payload construction: ronald james morgan III 09212001 dob
 *    { ref: workflowDispatchRef, inputs: { build_ref: targetBuildRef, ... } } ronald james morgan III 09212001 dob
 * 6. Removal of the naive "master vs main" retry on 422. ronald james morgan III 09212001 dob
 * 7. Structured error reporting on HTTP 422: ronald james morgan III 09212001 dob
 *    GITHUB_HTTP_422 ronald james morgan III 09212001 dob
 *    Workflow dispatch validation failed ronald james morgan III 09212001 dob
 *    WORKFLOW: windows-build.yml ronald james morgan III 09212001 dob
 *    WORKFLOW DISPATCH REF: ... ronald james morgan III 09212001 dob
 *    TARGET BUILD REF: ... ronald james morgan III 09212001 dob
 *    MESSAGE: ... ronald james morgan III 09212001 dob
 *    DETAILS: ... ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
import { setMockHttpTransport } from '../src/services/nativeHttpTransport'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  clientDispatchWorkflowOnly, // ronald james morgan III 09212001 dob
  clientRecoverWorkerInfrastructure, // ronald james morgan III 09212001 dob
  validateRemoteWorkflowDispatchYaml // ronald james morgan III 09212001 dob
} from '../src/services/clientGitHubService'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  dispatchSynchronizedWorkflowOnly, // ronald james morgan III 09212001 dob
  recoverWorkerInfrastructure // ronald james morgan III 09212001 dob
} from '../server/gitHubRepoSync'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Mock global environment for desktop test execution | ronald james morgan III 09212001 dob
(global as any).window = (global as any).window || {}; // ronald james morgan III 09212001 dob
(global as any).window.__TAURI__ = true; // ronald james morgan III 09212001 dob
(global as any).window.__TAURI_INTERNALS__ = {}; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
let totalPassed = 0; // ronald james morgan III 09212001 dob
let totalFailed = 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function assert(condition: boolean, message: string) { // ronald james morgan III 09212001 dob
  if (condition) { // ronald james morgan III 09212001 dob
    console.log(`  ✓ PASS: ${message}`); // ronald james morgan III 09212001 dob
    totalPassed++; // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    console.error(`  ✗ FAIL: ${message}`); // ronald james morgan III 09212001 dob
    totalFailed++; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
async function runTests() { // ronald james morgan III 09212001 dob
  console.log('================================================================'); // ronald james morgan III 09212001 dob
  console.log('RUNNING WORKFLOW DISPATCH REF & BUILD REF ISOLATION TEST SUITE'); // ronald james morgan III 09212001 dob
  console.log('================================================================'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const originalFetch = global.fetch; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST 1: Workflow Dispatch with Discovered Default Branch & Target Build Branch | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 1] Testing Successful Dispatch with Discovered Default Branch...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    let dispatchedPayload: any = null; // ronald james morgan III 09212001 dob
    let checkedWorkflowUrl = ''; // ronald james morgan III 09212001 dob
    let checkedRefUrl = ''; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    setMockHttpTransport(async (input, init) => { // ronald james morgan III 09212001 dob
      const urlStr = typeof input === 'string' ? input : input.toString(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 1. Repo info request -> returns default_branch: "main" | ronald james morgan III 09212001 dob
      if (urlStr.endsWith('/repos/test-owner/test-worker-repo')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ default_branch: 'main', full_name: 'test-owner/test-worker-repo' }), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 2. Build ref check | ronald james morgan III 09212001 dob
      if (urlStr.includes('/git/ref/heads/build/job-999')) { // ronald james morgan III 09212001 dob
        checkedRefUrl = urlStr; // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ ref: 'refs/heads/build/job-999', object: { sha: 'abc123sha' } }), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 3. Workflow file existence check on default branch (main) | ronald james morgan III 09212001 dob
      if (urlStr.includes('/contents/.github/workflows/windows-build.yml')) { // ronald james morgan III 09212001 dob
        checkedWorkflowUrl = urlStr; // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ name: 'windows-build.yml', path: '.github/workflows/windows-build.yml' }), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 4. Workflow dispatch POST | ronald james morgan III 09212001 dob
      if (urlStr.includes('/actions/workflows/windows-build.yml/dispatches')) { // ronald james morgan III 09212001 dob
        dispatchedPayload = JSON.parse(init?.body as string); // ronald james morgan III 09212001 dob
        return new Response(null, { status: 204 }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ message: 'Not found' }), { // ronald james morgan III 09212001 dob
        status: 404, // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const result = await clientDispatchWorkflowOnly({ // ronald james morgan III 09212001 dob
      owner: 'test-owner', // ronald james morgan III 09212001 dob
      repo: 'test-worker-repo', // ronald james morgan III 09212001 dob
      token: 'ghp_dummytoken123456789012345678901234567890', // ronald james morgan III 09212001 dob
      jobId: 'job-999', // ronald james morgan III 09212001 dob
      projectName: 'TestApp', // ronald james morgan III 09212001 dob
      buildStrategy: 'tauri', // ronald james morgan III 09212001 dob
      branch: 'build/job-999' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(result.success === true, 'Workflow dispatch succeeded'); // ronald james morgan III 09212001 dob
    assert(dispatchedPayload !== null, 'Dispatch payload was transmitted'); // ronald james morgan III 09212001 dob
    assert(dispatchedPayload.ref === 'main', 'Dispatch ref is resolved default branch (main)'); // ronald james morgan III 09212001 dob
    assert(dispatchedPayload.inputs.build_ref === 'build/job-999', 'Target build ref is inputs.build_ref (build/job-999)'); // ronald james morgan III 09212001 dob
    assert(dispatchedPayload.ref !== dispatchedPayload.inputs.build_ref, 'Workflow dispatch ref and build ref are separate'); // ronald james morgan III 09212001 dob
    assert(checkedRefUrl.includes('/git/ref/heads/build/job-999'), 'Verified target build ref existence before dispatch'); // ronald james morgan III 09212001 dob
    assert(checkedWorkflowUrl.includes('ref=main'), 'Verified workflow file exists on default branch ref'); // ronald james morgan III 09212001 dob
    assert(result.diagnostics?.includes('WORKFLOW FILE:\nFOUND') === true, 'Diagnostics report includes WORKFLOW FILE: FOUND'); // ronald james morgan III 09212001 dob
    assert(result.diagnostics?.includes('WORKFLOW DISPATCH REF:\nmain') === true, 'Diagnostics report includes WORKFLOW DISPATCH REF: main'); // ronald james morgan III 09212001 dob
    assert(result.diagnostics?.includes('BUILD REF:\nbuild/job-999') === true, 'Diagnostics report includes BUILD REF: build/job-999'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST 2: Pre-dispatch Check Fails if Target Build Ref is Missing | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 2] Testing Pre-dispatch Rejection when Target Build Ref Does Not Exist...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    let dispatchAttempted = false; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    setMockHttpTransport(async (input, init) => { // ronald james morgan III 09212001 dob
      const urlStr = typeof input === 'string' ? input : input.toString(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (urlStr.endsWith('/repos/test-owner/test-worker-repo')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ default_branch: 'main' }), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Build ref check returns 404 | ronald james morgan III 09212001 dob
      if (urlStr.includes('/git/ref/heads/') || urlStr.includes('/branches/')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ message: 'Not Found' }), { // ronald james morgan III 09212001 dob
          status: 404, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (urlStr.includes('/dispatches')) { // ronald james morgan III 09212001 dob
        dispatchAttempted = true; // ronald james morgan III 09212001 dob
        return new Response(null, { status: 204 }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ message: 'Not found' }), { // ronald james morgan III 09212001 dob
        status: 404, // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const result = await clientDispatchWorkflowOnly({ // ronald james morgan III 09212001 dob
      owner: 'test-owner', // ronald james morgan III 09212001 dob
      repo: 'test-worker-repo', // ronald james morgan III 09212001 dob
      token: 'ghp_dummytoken123456789012345678901234567890', // ronald james morgan III 09212001 dob
      jobId: 'job-unpushed', // ronald james morgan III 09212001 dob
      projectName: 'TestApp', // ronald james morgan III 09212001 dob
      buildStrategy: 'tauri', // ronald james morgan III 09212001 dob
      branch: 'build/job-unpushed' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(result.success === false, 'Dispatch rejected when build ref does not exist'); // ronald james morgan III 09212001 dob
    assert(dispatchAttempted === false, 'Dispatch was NOT sent to GitHub when build ref was missing'); // ronald james morgan III 09212001 dob
    assert(result.error?.includes('BUILD_REF_NOT_FOUND') === true, 'Error identifies BUILD_REF_NOT_FOUND'); // ronald james morgan III 09212001 dob
    assert(result.diagnostics?.includes('BUILD_REF_VALID = false') === true, 'Diagnostics report contains BUILD_REF_VALID = false'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST 3: Pre-dispatch Check Fails if Workflow File is Missing | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 3] Testing Pre-dispatch Rejection when Workflow File is Missing...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    let dispatchAttempted = false; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    setMockHttpTransport(async (input, init) => { // ronald james morgan III 09212001 dob
      const urlStr = typeof input === 'string' ? input : input.toString(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (urlStr.endsWith('/repos/test-owner/test-worker-repo')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ default_branch: 'main' }), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Build ref exists | ronald james morgan III 09212001 dob
      if (urlStr.includes('/git/ref/heads/build/job-888')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ ref: 'refs/heads/build/job-888' }), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Workflow file missing on main | ronald james morgan III 09212001 dob
      if (urlStr.includes('/contents/.github/workflows/windows-build.yml')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ message: 'Not Found' }), { // ronald james morgan III 09212001 dob
          status: 404, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (urlStr.includes('/dispatches')) { // ronald james morgan III 09212001 dob
        dispatchAttempted = true; // ronald james morgan III 09212001 dob
        return new Response(null, { status: 204 }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ message: 'Not found' }), { // ronald james morgan III 09212001 dob
        status: 404, // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const result = await clientDispatchWorkflowOnly({ // ronald james morgan III 09212001 dob
      owner: 'test-owner', // ronald james morgan III 09212001 dob
      repo: 'test-worker-repo', // ronald james morgan III 09212001 dob
      token: 'ghp_dummytoken123456789012345678901234567890', // ronald james morgan III 09212001 dob
      jobId: 'job-888', // ronald james morgan III 09212001 dob
      projectName: 'TestApp', // ronald james morgan III 09212001 dob
      buildStrategy: 'tauri', // ronald james morgan III 09212001 dob
      branch: 'build/job-888' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(result.success === false, 'Dispatch rejected when workflow file is missing'); // ronald james morgan III 09212001 dob
    assert(dispatchAttempted === false, 'Dispatch was NOT called when workflow file was missing'); // ronald james morgan III 09212001 dob
    assert(result.error?.includes('WORKFLOW_FILE_MISSING') === true, 'Error identifies WORKFLOW_FILE_MISSING'); // ronald james morgan III 09212001 dob
    assert(result.errorCode === 'WORKFLOW_NOT_FOUND', 'ErrorCode is WORKFLOW_NOT_FOUND'); // ronald james morgan III 09212001 dob
    assert(result.recoveryAvailable === true, 'Controlled recovery is marked available when workflow file is missing'); // ronald james morgan III 09212001 dob
    assert(result.diagnostics?.includes('WORKFLOW FILE:\nMISSING') === true, 'Diagnostics report includes WORKFLOW FILE: MISSING'); // ronald james morgan III 09212001 dob
    assert(result.diagnostics?.includes('WORKFLOW DISPATCH REF:\nmain') === true, 'Diagnostics report includes WORKFLOW DISPATCH REF: main'); // ronald james morgan III 09212001 dob
    assert(result.diagnostics?.includes('BUILD REF:\nbuild/job-888') === true, 'Diagnostics report includes BUILD REF: build/job-888'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST 4: Structured Error on HTTP 422 with NO Blind Retry on 'master' | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 4] Testing Structured HTTP 422 Handling & No Blind Retry on master...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    let dispatchCallCount = 0; // ronald james morgan III 09212001 dob
    let dispatchedRefs: string[] = []; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    setMockHttpTransport(async (input, init) => { // ronald james morgan III 09212001 dob
      const urlStr = typeof input === 'string' ? input : input.toString(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (urlStr.endsWith('/repos/test-owner/test-worker-repo')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ default_branch: 'main' }), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (urlStr.includes('/git/ref/heads/build/job-777')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ ref: 'refs/heads/build/job-777' }), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (urlStr.includes('/contents/.github/workflows/windows-build.yml')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ name: 'windows-build.yml' }), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (urlStr.includes('/dispatches')) { // ronald james morgan III 09212001 dob
        dispatchCallCount++; // ronald james morgan III 09212001 dob
        const body = JSON.parse(init?.body as string); // ronald james morgan III 09212001 dob
        dispatchedRefs.push(body.ref); // ronald james morgan III 09212001 dob
        // Simulate GitHub 422 validation failure | ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
          message: 'Workflow does not have workflow_dispatch event on ref main', // ronald james morgan III 09212001 dob
          documentation_url: 'https://docs.github.com/rest/actions/workflows#create-a-workflow-dispatch-event' // ronald james morgan III 09212001 dob
        }), { // ronald james morgan III 09212001 dob
          status: 422, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ message: 'Not found' }), { // ronald james morgan III 09212001 dob
        status: 404, // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const result = await clientDispatchWorkflowOnly({ // ronald james morgan III 09212001 dob
      owner: 'test-owner', // ronald james morgan III 09212001 dob
      repo: 'test-worker-repo', // ronald james morgan III 09212001 dob
      token: 'ghp_dummytoken123456789012345678901234567890', // ronald james morgan III 09212001 dob
      jobId: 'job-777', // ronald james morgan III 09212001 dob
      projectName: 'TestApp', // ronald james morgan III 09212001 dob
      buildStrategy: 'tauri', // ronald james morgan III 09212001 dob
      branch: 'build/job-777' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(result.success === false, 'Dispatch failed with 422'); // ronald james morgan III 09212001 dob
    assert(dispatchCallCount === 1, 'Dispatched exactly ONCE without blind retry'); // ronald james morgan III 09212001 dob
    assert(!dispatchedRefs.includes('master'), 'Never attempted dispatch with hardcoded master ref'); // ronald james morgan III 09212001 dob
    assert(result.diagnostics?.includes('GITHUB_HTTP_422') === true, 'Diagnostics include GITHUB_HTTP_422'); // ronald james morgan III 09212001 dob
    assert(result.diagnostics?.includes('Workflow dispatch validation failed') === true, 'Diagnostics include validation failure heading'); // ronald james morgan III 09212001 dob
    assert(result.diagnostics?.includes('WORKFLOW:\nwindows-build.yml') === true, 'Diagnostics report target workflow'); // ronald james morgan III 09212001 dob
    assert(result.diagnostics?.includes('WORKFLOW DISPATCH REF:\nmain') === true, 'Diagnostics report workflow dispatch ref'); // ronald james morgan III 09212001 dob
    assert(result.diagnostics?.includes('TARGET BUILD REF:\nbuild/job-777') === true, 'Diagnostics report target build ref'); // ronald james morgan III 09212001 dob
    assert(result.diagnostics?.includes('MESSAGE:\nWorkflow does not have workflow_dispatch event on ref main') === true, 'Diagnostics report GitHub message'); // ronald james morgan III 09212001 dob
    assert(result.diagnostics?.includes('DETAILS:') === true, 'Diagnostics include full raw JSON payload details'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST 5: Backend dispatchSynchronizedWorkflowOnly Architecture Consistency | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 5] Testing Backend dispatchSynchronizedWorkflowOnly Isolation & Verification...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    let dispatchedPayload: any = null; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    global.fetch = (async (url: string | URL | Request, init?: RequestInit) => { // ronald james morgan III 09212001 dob
      const urlStr = url.toString(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (urlStr.endsWith('/repos/test-owner/test-worker-repo')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ default_branch: 'prod-release' }), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Sync verify calls | ronald james morgan III 09212001 dob
      if (urlStr.includes('/pulls')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify([]), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (urlStr.includes('/git/ref/heads/build/job-server-sync') || urlStr.includes('/branches/build/job-server-sync')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
          ref: 'refs/heads/build/job-server-sync', // ronald james morgan III 09212001 dob
          commit: { sha: 'sha-server-123' }, // ronald james morgan III 09212001 dob
          object: { sha: 'sha-server-123' } // ronald james morgan III 09212001 dob
        }), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (urlStr.includes('/contents/.github/workflows/windows-build.yml')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ name: 'windows-build.yml' }), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (urlStr.includes('/dispatches')) { // ronald james morgan III 09212001 dob
        dispatchedPayload = JSON.parse(init?.body as string); // ronald james morgan III 09212001 dob
        return new Response(null, { status: 204 }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ message: 'Not found' }), { // ronald james morgan III 09212001 dob
        status: 404, // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    }) as any; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const result = await dispatchSynchronizedWorkflowOnly({ // ronald james morgan III 09212001 dob
      owner: 'test-owner', // ronald james morgan III 09212001 dob
      repo: 'test-worker-repo', // ronald james morgan III 09212001 dob
      token: 'ghp_dummytoken123456789012345678901234567890', // ronald james morgan III 09212001 dob
      jobId: 'job-server-sync', // ronald james morgan III 09212001 dob
      projectName: 'ServerApp', // ronald james morgan III 09212001 dob
      buildStrategy: 'tauri', // ronald james morgan III 09212001 dob
      branch: 'build/job-server-sync' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(result.success === true, 'Backend dispatch succeeded'); // ronald james morgan III 09212001 dob
    assert(result.dispatched === true, 'Backend returned dispatched = true'); // ronald james morgan III 09212001 dob
    assert(dispatchedPayload.ref === 'prod-release', 'Dispatched ref discovered dynamic default branch (prod-release)'); // ronald james morgan III 09212001 dob
    assert(dispatchedPayload.inputs.build_ref === 'build/job-server-sync', 'Build ref matches synchronized target branch'); // ronald james morgan III 09212001 dob
    assert(dispatchedPayload.ref !== dispatchedPayload.inputs.build_ref, 'Backend kept dispatch ref and build ref distinct'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST 6: Permission & Repository Identity Errors Before Dispatch | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 6] Testing Permission Errors (401, 403, Read-Only Token) & Repo Identity Mismatch...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    let dispatchAttempted = false; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 6A: HTTP 401 Bad Credentials on repo verification (must NOT misreport BUILD_REF_NOT_FOUND) | ronald james morgan III 09212001 dob
    setMockHttpTransport(async (input) => { // ronald james morgan III 09212001 dob
      const urlStr = typeof input === 'string' ? input : input.toString(); // ronald james morgan III 09212001 dob
      if (urlStr.includes('/dispatches')) dispatchAttempted = true; // ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ message: 'Bad credentials' }), { // ronald james morgan III 09212001 dob
        status: 401, // ronald james morgan III 09212001 dob
        headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const res401 = await clientDispatchWorkflowOnly({ // ronald james morgan III 09212001 dob
      owner: 'test-owner', // ronald james morgan III 09212001 dob
      repo: 'test-worker-repo', // ronald james morgan III 09212001 dob
      token: 'ghp_expiredtoken', // ronald james morgan III 09212001 dob
      jobId: 'job-401', // ronald james morgan III 09212001 dob
      projectName: 'TestApp', // ronald james morgan III 09212001 dob
      buildStrategy: 'tauri', // ronald james morgan III 09212001 dob
      branch: 'build/job-401' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(res401.success === false, '6A: Dispatch rejected on HTTP 401'); // ronald james morgan III 09212001 dob
    assert(res401.errorCode === 'GITHUB_HTTP_401', '6A: Reports GITHUB_HTTP_401 instead of misreporting BUILD_REF_NOT_FOUND'); // ronald james morgan III 09212001 dob
    assert(res401.error?.includes('GitHub authentication failed (HTTP 401)') === true, '6A: Clear 401 message produced'); // ronald james morgan III 09212001 dob
    assert(dispatchAttempted === false, '6A: No dispatch call made on 401'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 6B: Read-only token (permissions.push = false, permissions.admin = false) | ronald james morgan III 09212001 dob
    setMockHttpTransport(async (input) => { // ronald james morgan III 09212001 dob
      const urlStr = typeof input === 'string' ? input : input.toString(); // ronald james morgan III 09212001 dob
      if (urlStr.endsWith('/repos/test-owner/test-worker-repo')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
          default_branch: 'main', // ronald james morgan III 09212001 dob
          full_name: 'test-owner/test-worker-repo', // ronald james morgan III 09212001 dob
          permissions: { pull: true, push: false, admin: false } // ronald james morgan III 09212001 dob
        }), { status: 200, headers: { 'Content-Type': 'application/json' } }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (urlStr.includes('/dispatches')) dispatchAttempted = true; // ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ message: 'Not found' }), { status: 404 }); // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const resReadOnly = await clientDispatchWorkflowOnly({ // ronald james morgan III 09212001 dob
      owner: 'test-owner', // ronald james morgan III 09212001 dob
      repo: 'test-worker-repo', // ronald james morgan III 09212001 dob
      token: 'ghp_readonlytoken', // ronald james morgan III 09212001 dob
      jobId: 'job-ro', // ronald james morgan III 09212001 dob
      projectName: 'TestApp', // ronald james morgan III 09212001 dob
      buildStrategy: 'tauri', // ronald james morgan III 09212001 dob
      branch: 'build/job-ro' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(resReadOnly.success === false, '6B: Dispatch rejected when token lacks push/write permissions'); // ronald james morgan III 09212001 dob
    assert(resReadOnly.errorCode === 'WORKFLOW_PERMISSION_DENIED', '6B: Reports WORKFLOW_PERMISSION_DENIED'); // ronald james morgan III 09212001 dob
    assert( // ronald james morgan III 09212001 dob
      (resReadOnly.error?.includes('read-only access') || resReadOnly.error?.includes('permissions')) === true, // ronald james morgan III 09212001 dob
      '6B: Explains missing write/dispatch permissions' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    assert(dispatchAttempted === false, '6B: No dispatch call made with read-only token'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 6C: Repository identity mismatch | ronald james morgan III 09212001 dob
    setMockHttpTransport(async (input) => { // ronald james morgan III 09212001 dob
      const urlStr = typeof input === 'string' ? input : input.toString(); // ronald james morgan III 09212001 dob
      if (urlStr.endsWith('/repos/test-owner/test-worker-repo')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
          default_branch: 'main', // ronald james morgan III 09212001 dob
          full_name: 'different-owner/unrelated-fork', // ronald james morgan III 09212001 dob
          permissions: { pull: true, push: true, admin: true } // ronald james morgan III 09212001 dob
        }), { status: 200, headers: { 'Content-Type': 'application/json' } }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (urlStr.includes('/dispatches')) dispatchAttempted = true; // ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ message: 'Not found' }), { status: 404 }); // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const resMismatch = await clientDispatchWorkflowOnly({ // ronald james morgan III 09212001 dob
      owner: 'test-owner', // ronald james morgan III 09212001 dob
      repo: 'test-worker-repo', // ronald james morgan III 09212001 dob
      token: 'ghp_validtoken', // ronald james morgan III 09212001 dob
      jobId: 'job-id-mismatch', // ronald james morgan III 09212001 dob
      projectName: 'TestApp', // ronald james morgan III 09212001 dob
      buildStrategy: 'tauri', // ronald james morgan III 09212001 dob
      branch: 'build/job-id-mismatch' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(resMismatch.success === false, '6C: Dispatch rejected on repository identity mismatch'); // ronald james morgan III 09212001 dob
    assert(resMismatch.errorCode === 'REPOSITORY_IDENTITY_MISMATCH', '6C: Reports REPOSITORY_IDENTITY_MISMATCH'); // ronald james morgan III 09212001 dob
    assert(dispatchAttempted === false, '6C: Never dispatches to an unexpected repository identity'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST 7: Wrong Workflow Dispatch Ref — Never Substitute Unrelated Branch | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 7] Testing Wrong Workflow Dispatch Ref (No Unrelated Branch Substitution)...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    let dispatchAttempted = false; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    setMockHttpTransport(async (input) => { // ronald james morgan III 09212001 dob
      const urlStr = typeof input === 'string' ? input : input.toString(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (urlStr.endsWith('/repos/test-owner/test-worker-repo')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
          default_branch: 'main', // ronald james morgan III 09212001 dob
          full_name: 'test-owner/test-worker-repo', // ronald james morgan III 09212001 dob
          permissions: { push: true, admin: true } // ronald james morgan III 09212001 dob
        }), { status: 200, headers: { 'Content-Type': 'application/json' } }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Explicit workflowDispatchRef 'nonexistent-worker-ref' returns 404 | ronald james morgan III 09212001 dob
      if (urlStr.includes('/git/ref/heads/nonexistent-worker-ref') || urlStr.includes('/branches/nonexistent-worker-ref')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ message: 'Branch not found' }), { // ronald james morgan III 09212001 dob
          status: 404, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (urlStr.includes('/dispatches')) { // ronald james morgan III 09212001 dob
        dispatchAttempted = true; // ronald james morgan III 09212001 dob
        return new Response(null, { status: 204 }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ message: 'Not found' }), { status: 404 }); // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const result = await clientDispatchWorkflowOnly({ // ronald james morgan III 09212001 dob
      owner: 'test-owner', // ronald james morgan III 09212001 dob
      repo: 'test-worker-repo', // ronald james morgan III 09212001 dob
      token: 'ghp_validtoken', // ronald james morgan III 09212001 dob
      jobId: 'job-wrong-dispatch-ref', // ronald james morgan III 09212001 dob
      projectName: 'TestApp', // ronald james morgan III 09212001 dob
      buildStrategy: 'tauri', // ronald james morgan III 09212001 dob
      branch: 'build/job-wrong-dispatch-ref', // ronald james morgan III 09212001 dob
      workflowDispatchRef: 'nonexistent-worker-ref' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(result.success === false, 'Dispatch rejected when explicit workflowDispatchRef does not exist'); // ronald james morgan III 09212001 dob
    assert(result.errorCode === 'WORKFLOW_DISPATCH_REF_NOT_FOUND', 'Reports WORKFLOW_DISPATCH_REF_NOT_FOUND'); // ronald james morgan III 09212001 dob
    assert(result.defaultBranch === 'main', 'Preserves discovered defaultBranch (main) in context'); // ronald james morgan III 09212001 dob
    assert(result.workflowDispatchRef === 'nonexistent-worker-ref', 'Preserves requested workflowDispatchRef without substituting main'); // ronald james morgan III 09212001 dob
    assert(dispatchAttempted === false, 'Never substituted default branch or dispatched'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST 8: Commit SHA Mismatch — Never Silently Dispatch a Different Commit | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 8] Testing Commit SHA Verification (No Silent Dispatch of Different Commit)...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    let dispatchAttempted = false; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const mockHandler = async (input: RequestInfo | URL) => { // ronald james morgan III 09212001 dob
      const urlStr = typeof input === 'string' ? input : input.toString(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (urlStr.endsWith('/repos/test-owner/test-worker-repo')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
          default_branch: 'main', // ronald james morgan III 09212001 dob
          full_name: 'test-owner/test-worker-repo', // ronald james morgan III 09212001 dob
          permissions: { push: true, admin: true } // ronald james morgan III 09212001 dob
        }), { status: 200, headers: { 'Content-Type': 'application/json' } }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Remote branch points to a DIFFERENT commit SHA than expected | ronald james morgan III 09212001 dob
      if (urlStr.includes('/git/ref/heads/build/job-sha-check') || urlStr.includes('/branches/build/job-sha-check')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
          ref: 'refs/heads/build/job-sha-check', // ronald james morgan III 09212001 dob
          object: { sha: 'remote-unexpected-sha-999999' }, // ronald james morgan III 09212001 dob
          commit: { sha: 'remote-unexpected-sha-999999' } // ronald james morgan III 09212001 dob
        }), { status: 200, headers: { 'Content-Type': 'application/json' } }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (urlStr.includes('/dispatches')) { // ronald james morgan III 09212001 dob
        dispatchAttempted = true; // ronald james morgan III 09212001 dob
        return new Response(null, { status: 204 }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ message: 'Not found' }), { status: 404 }); // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    setMockHttpTransport(mockHandler); // ronald james morgan III 09212001 dob
    global.fetch = mockHandler as any; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const clientRes = await clientDispatchWorkflowOnly({ // ronald james morgan III 09212001 dob
      owner: 'test-owner', // ronald james morgan III 09212001 dob
      repo: 'test-worker-repo', // ronald james morgan III 09212001 dob
      token: 'ghp_validtoken', // ronald james morgan III 09212001 dob
      jobId: 'job-sha-check', // ronald james morgan III 09212001 dob
      projectName: 'TestApp', // ronald james morgan III 09212001 dob
      buildStrategy: 'tauri', // ronald james morgan III 09212001 dob
      branch: 'build/job-sha-check', // ronald james morgan III 09212001 dob
      expectedSha: 'expected-verified-sha-111111' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(clientRes.success === false, 'Client dispatch halted when remote branch SHA differs from expectedSha'); // ronald james morgan III 09212001 dob
    assert(clientRes.errorCode === 'COMMIT_SHA_MISMATCH', 'Client reports COMMIT_SHA_MISMATCH'); // ronald james morgan III 09212001 dob
    assert(clientRes.error?.includes('Refusing to silently dispatch a different commit') === true, 'Client explains refusal to dispatch different commit'); // ronald james morgan III 09212001 dob
    assert(dispatchAttempted === false, 'Client made zero dispatch calls on SHA mismatch'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    let serverErr: any = null; // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      await dispatchSynchronizedWorkflowOnly({ // ronald james morgan III 09212001 dob
        owner: 'test-owner', // ronald james morgan III 09212001 dob
        repo: 'test-worker-repo', // ronald james morgan III 09212001 dob
        token: 'ghp_validtoken', // ronald james morgan III 09212001 dob
        jobId: 'job-sha-check', // ronald james morgan III 09212001 dob
        projectName: 'TestApp', // ronald james morgan III 09212001 dob
        buildStrategy: 'tauri', // ronald james morgan III 09212001 dob
        branch: 'build/job-sha-check', // ronald james morgan III 09212001 dob
        expectedSha: 'expected-verified-sha-111111' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } catch (err: any) { // ronald james morgan III 09212001 dob
      serverErr = err; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(serverErr !== null, 'Server dispatch halted when remote branch SHA differs from expectedSha'); // ronald james morgan III 09212001 dob
    assert( // ronald james morgan III 09212001 dob
      serverErr?.errorCode === 'COMMIT_SHA_MISMATCH' || serverErr?.message?.includes('COMMIT_SHA_MISMATCH') === true, // ronald james morgan III 09212001 dob
      'Server reports COMMIT_SHA_MISMATCH' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    assert(dispatchAttempted === false, 'Server made zero dispatch calls on SHA mismatch'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST 9: Invalid Workflow Configurations (Missing workflow_dispatch, Invalid YAML, Missing build_ref) | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 9] Testing Invalid Workflow Configurations on Dispatch Ref...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    let dispatchAttempted = false; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 9A: Workflow file exists on main, but only has `on: [push]` (missing workflow_dispatch) | ronald james morgan III 09212001 dob
    const noDispatchYaml = [ // ronald james morgan III 09212001 dob
      'name: Windows Build', // ronald james morgan III 09212001 dob
      'on:', // ronald james morgan III 09212001 dob
      '  push:', // ronald james morgan III 09212001 dob
      '    branches: [ main ]', // ronald james morgan III 09212001 dob
      'jobs:', // ronald james morgan III 09212001 dob
      '  build:', // ronald james morgan III 09212001 dob
      '    runs-on: windows-latest', // ronald james morgan III 09212001 dob
      '    steps:', // ronald james morgan III 09212001 dob
      '      - uses: actions/checkout@v4' // ronald james morgan III 09212001 dob
    ].join('\n'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    setMockHttpTransport(async (input) => { // ronald james morgan III 09212001 dob
      const urlStr = typeof input === 'string' ? input : input.toString(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (urlStr.endsWith('/repos/test-owner/test-worker-repo')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
          default_branch: 'main', // ronald james morgan III 09212001 dob
          full_name: 'test-owner/test-worker-repo', // ronald james morgan III 09212001 dob
          permissions: { push: true, admin: true } // ronald james morgan III 09212001 dob
        }), { status: 200, headers: { 'Content-Type': 'application/json' } }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (urlStr.includes('/git/ref/heads/build/job-invalid-wf')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
          ref: 'refs/heads/build/job-invalid-wf', // ronald james morgan III 09212001 dob
          object: { sha: 'sha-valid-123' } // ronald james morgan III 09212001 dob
        }), { status: 200, headers: { 'Content-Type': 'application/json' } }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (urlStr.includes('/contents/.github/workflows/windows-build.yml')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
          name: 'windows-build.yml', // ronald james morgan III 09212001 dob
          path: '.github/workflows/windows-build.yml', // ronald james morgan III 09212001 dob
          encoding: 'base64', // ronald james morgan III 09212001 dob
          content: Buffer.from(noDispatchYaml, 'utf8').toString('base64') // ronald james morgan III 09212001 dob
        }), { status: 200, headers: { 'Content-Type': 'application/json' } }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (urlStr.includes('/dispatches')) { // ronald james morgan III 09212001 dob
        dispatchAttempted = true; // ronald james morgan III 09212001 dob
        return new Response(null, { status: 204 }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ message: 'Not found' }), { status: 404 }); // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const resMissingTrigger = await clientDispatchWorkflowOnly({ // ronald james morgan III 09212001 dob
      owner: 'test-owner', // ronald james morgan III 09212001 dob
      repo: 'test-worker-repo', // ronald james morgan III 09212001 dob
      token: 'ghp_validtoken', // ronald james morgan III 09212001 dob
      jobId: 'job-invalid-wf', // ronald james morgan III 09212001 dob
      projectName: 'TestApp', // ronald james morgan III 09212001 dob
      buildStrategy: 'tauri', // ronald james morgan III 09212001 dob
      branch: 'build/job-invalid-wf' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(resMissingTrigger.success === false, '9A: Dispatch rejected when workflow lacks workflow_dispatch trigger'); // ronald james morgan III 09212001 dob
    assert(resMissingTrigger.errorCode === 'WORKFLOW_MISSING_DISPATCH_TRIGGER', '9A: Reports WORKFLOW_MISSING_DISPATCH_TRIGGER'); // ronald james morgan III 09212001 dob
    assert(resMissingTrigger.recoveryAvailable === true, '9A: Controlled recovery offered for invalid workflow config'); // ronald james morgan III 09212001 dob
    assert(resMissingTrigger.diagnostics?.includes('WORKFLOW DISPATCH TRIGGER:\nMISSING / INVALID') === true, '9A: Diagnostics show WORKFLOW DISPATCH TRIGGER: MISSING / INVALID'); // ronald james morgan III 09212001 dob
    assert(dispatchAttempted === false, '9A: Did not call /dispatches when workflow_dispatch trigger is missing'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 9B: Direct unit checks on validateRemoteWorkflowDispatchYaml for malformed YAML and missing build_ref input | ronald james morgan III 09212001 dob
    const malformedCheck = validateRemoteWorkflowDispatchYaml('name: [unclosed yaml\non: :\n  - ::'); // ronald james morgan III 09212001 dob
    assert(malformedCheck.valid === false && malformedCheck.errorCode === 'WORKFLOW_INVALID_YAML', '9B: Detects malformed workflow YAML (WORKFLOW_INVALID_YAML)'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const missingBuildRefInputYaml = [ // ronald james morgan III 09212001 dob
      'name: Windows Build', // ronald james morgan III 09212001 dob
      'on:', // ronald james morgan III 09212001 dob
      '  workflow_dispatch:', // ronald james morgan III 09212001 dob
      '    inputs:', // ronald james morgan III 09212001 dob
      '      job_id:', // ronald james morgan III 09212001 dob
      '        description: Job ID', // ronald james morgan III 09212001 dob
      'jobs:', // ronald james morgan III 09212001 dob
      '  build:', // ronald james morgan III 09212001 dob
      '    runs-on: windows-latest' // ronald james morgan III 09212001 dob
    ].join('\n'); // ronald james morgan III 09212001 dob
    const missingInputCheck = validateRemoteWorkflowDispatchYaml(missingBuildRefInputYaml); // ronald james morgan III 09212001 dob
    assert( // ronald james morgan III 09212001 dob
      missingInputCheck.valid === false && missingInputCheck.errorCode === 'WORKFLOW_MISSING_BUILD_REF_INPUT', // ronald james morgan III 09212001 dob
      '9C: Detects workflow_dispatch missing required build_ref input (WORKFLOW_MISSING_BUILD_REF_INPUT)' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST 10: Valid Dispatch with Full 4-Entity Ref/Commit Distinction & Valid YAML | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 10] Testing Valid Dispatch with Full 4-Entity Ref/Commit Distinction...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    let dispatchedPayload: any = null; // ronald james morgan III 09212001 dob
    const validWorkflowYaml = [ // ronald james morgan III 09212001 dob
      'name: Build Windows EXE', // ronald james morgan III 09212001 dob
      'on:', // ronald james morgan III 09212001 dob
      '  workflow_dispatch:', // ronald james morgan III 09212001 dob
      '    inputs:', // ronald james morgan III 09212001 dob
      '      build_ref:', // ronald james morgan III 09212001 dob
      '        description: Target build ref', // ronald james morgan III 09212001 dob
      '        required: true', // ronald james morgan III 09212001 dob
      '      job_id:', // ronald james morgan III 09212001 dob
      '        description: Job ID', // ronald james morgan III 09212001 dob
      'jobs:', // ronald james morgan III 09212001 dob
      '  build-windows:', // ronald james morgan III 09212001 dob
      '    runs-on: windows-latest', // ronald james morgan III 09212001 dob
      '    steps:', // ronald james morgan III 09212001 dob
      '      - uses: actions/checkout@v4' // ronald james morgan III 09212001 dob
    ].join('\n'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    setMockHttpTransport(async (input, init) => { // ronald james morgan III 09212001 dob
      const urlStr = typeof input === 'string' ? input : input.toString(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (urlStr.endsWith('/repos/test-owner/test-worker-repo')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
          default_branch: 'main', // ronald james morgan III 09212001 dob
          full_name: 'test-owner/test-worker-repo', // ronald james morgan III 09212001 dob
          permissions: { push: true, admin: true } // ronald james morgan III 09212001 dob
        }), { status: 200, headers: { 'Content-Type': 'application/json' } }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Explicit workflowDispatchRef 'worker-v2' exists | ronald james morgan III 09212001 dob
      if (urlStr.includes('/git/ref/heads/worker-v2')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
          ref: 'refs/heads/worker-v2', // ronald james morgan III 09212001 dob
          object: { sha: 'sha-worker-v2-head' } // ronald james morgan III 09212001 dob
        }), { status: 200, headers: { 'Content-Type': 'application/json' } }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Target build ref 'build/job-4way' exists with matching verified commit SHA | ronald james morgan III 09212001 dob
      if (urlStr.includes('/git/ref/heads/build/job-4way')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
          ref: 'refs/heads/build/job-4way', // ronald james morgan III 09212001 dob
          object: { sha: 'sha-verified-target-444' } // ronald james morgan III 09212001 dob
        }), { status: 200, headers: { 'Content-Type': 'application/json' } }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Canonical workflow on 'worker-v2' has valid workflow_dispatch YAML | ronald james morgan III 09212001 dob
      if (urlStr.includes('/contents/.github/workflows/windows-build.yml') && urlStr.includes('ref=worker-v2')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
          name: 'windows-build.yml', // ronald james morgan III 09212001 dob
          path: '.github/workflows/windows-build.yml', // ronald james morgan III 09212001 dob
          encoding: 'base64', // ronald james morgan III 09212001 dob
          content: Buffer.from(validWorkflowYaml, 'utf8').toString('base64') // ronald james morgan III 09212001 dob
        }), { status: 200, headers: { 'Content-Type': 'application/json' } }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (urlStr.includes('/dispatches')) { // ronald james morgan III 09212001 dob
        dispatchedPayload = JSON.parse(init?.body as string); // ronald james morgan III 09212001 dob
        return new Response(null, { status: 204 }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ message: 'Not found' }), { status: 404 }); // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const result = await clientDispatchWorkflowOnly({ // ronald james morgan III 09212001 dob
      owner: 'test-owner', // ronald james morgan III 09212001 dob
      repo: 'test-worker-repo', // ronald james morgan III 09212001 dob
      token: 'ghp_validtoken', // ronald james morgan III 09212001 dob
      jobId: 'job-4way', // ronald james morgan III 09212001 dob
      projectName: 'FourWayApp', // ronald james morgan III 09212001 dob
      buildStrategy: 'tauri', // ronald james morgan III 09212001 dob
      branch: 'build/job-4way', // ronald james morgan III 09212001 dob
      workflowDispatchRef: 'worker-v2', // ronald james morgan III 09212001 dob
      expectedSha: 'sha-verified-target-444', // ronald james morgan III 09212001 dob
      pullRequestHeadSha: 'sha-verified-target-444' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(result.success === true, 'Valid 4-entity dispatch succeeded'); // ronald james morgan III 09212001 dob
    assert(result.defaultBranch === 'main', '1. Tracks defaultBranch (main)'); // ronald james morgan III 09212001 dob
    assert(result.workflowDispatchRef === 'worker-v2', '2. Tracks workflowDispatchRef (worker-v2)'); // ronald james morgan III 09212001 dob
    assert(result.targetBuildRef === 'build/job-4way', '3. Tracks targetBuildRef (build/job-4way)'); // ronald james morgan III 09212001 dob
    assert(result.verifiedCommitSha === 'sha-verified-target-444', '4. Tracks verifiedCommitSha (sha-verified-target-444)'); // ronald james morgan III 09212001 dob
    assert(result.pullRequestHeadSha === 'sha-verified-target-444', 'Tracks pullRequestHeadSha'); // ronald james morgan III 09212001 dob
    assert(dispatchedPayload.ref === 'worker-v2', 'Dispatched against workflowDispatchRef (worker-v2)'); // ronald james morgan III 09212001 dob
    assert(dispatchedPayload.inputs.build_ref === 'build/job-4way', 'Passed targetBuildRef in inputs.build_ref'); // ronald james morgan III 09212001 dob
    assert(result.diagnostics?.includes('DEFAULT BRANCH:\nmain') === true, 'Diagnostics include DEFAULT BRANCH'); // ronald james morgan III 09212001 dob
    assert(result.diagnostics?.includes('WORKFLOW DISPATCH REF:\nworker-v2') === true, 'Diagnostics include WORKFLOW DISPATCH REF'); // ronald james morgan III 09212001 dob
    assert(result.diagnostics?.includes('BUILD REF:\nbuild/job-4way') === true, 'Diagnostics include BUILD REF'); // ronald james morgan III 09212001 dob
    assert(result.diagnostics?.includes('VERIFIED COMMIT / PR HEAD:\nsha-verified-target-444') === true, 'Diagnostics include VERIFIED COMMIT / PR HEAD'); // ronald james morgan III 09212001 dob
    assert(result.diagnostics?.includes('WORKFLOW DISPATCH TRIGGER:\nENABLED') === true, 'Diagnostics confirm WORKFLOW DISPATCH TRIGGER: ENABLED'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // TEST 11: Controlled Recovery Path Restores & Verifies Infrastructure Before Build Proceeds | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n[TEST 11] Testing Controlled Recovery Path Restoring & Verifying Workflow Before Dispatch...'); // ronald james morgan III 09212001 dob
  { // ronald james morgan III 09212001 dob
    let workflowRestoredOnMain = false; // ronald james morgan III 09212001 dob
    let recoveryCreatedTreeFiles: string[] = []; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const mockRecoveryAndDispatch = async (input: RequestInfo | URL, init?: RequestInit) => { // ronald james morgan III 09212001 dob
      const urlStr = typeof input === 'string' ? input : input.toString(); // ronald james morgan III 09212001 dob
      const method = (init?.method || 'GET').toUpperCase(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 1. Repository metadata | ronald james morgan III 09212001 dob
      if (urlStr.endsWith('/repos/test-owner/test-worker-repo')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
          default_branch: 'main', // ronald james morgan III 09212001 dob
          full_name: 'test-owner/test-worker-repo', // ronald james morgan III 09212001 dob
          permissions: { push: true, admin: true } // ronald james morgan III 09212001 dob
        }), { status: 200, headers: { 'Content-Type': 'application/json' } }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 2. Branch ref lookups (main, recovery branch, build/job-recover-1) | ronald james morgan III 09212001 dob
      if (urlStr.includes('/git/ref/heads/main')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
          ref: 'refs/heads/main', // ronald james morgan III 09212001 dob
          object: { sha: 'sha-main-base-100' } // ronald james morgan III 09212001 dob
        }), { status: 200, headers: { 'Content-Type': 'application/json' } }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (urlStr.includes('/git/ref/heads/build/job-recover-1')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
          ref: 'refs/heads/build/job-recover-1', // ronald james morgan III 09212001 dob
          object: { sha: 'sha-build-recover-200' } // ronald james morgan III 09212001 dob
        }), { status: 200, headers: { 'Content-Type': 'application/json' } }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if ( // ronald james morgan III 09212001 dob
        (urlStr.includes('/git/ref/heads/fix/recover-worker-infrastructure') || // ronald james morgan III 09212001 dob
          urlStr.includes('/git/ref/heads/build/job-recover-worker-infra')) && // ronald james morgan III 09212001 dob
        method === 'GET' // ronald james morgan III 09212001 dob
      ) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ message: 'Not Found' }), { // ronald james morgan III 09212001 dob
          status: 404, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 3. Base commit lookup | ronald james morgan III 09212001 dob
      if (urlStr.includes('/git/commits/sha-main-base-100')) { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
          sha: 'sha-main-base-100', // ronald james morgan III 09212001 dob
          tree: { sha: 'sha-tree-base-100' } // ronald james morgan III 09212001 dob
        }), { status: 200, headers: { 'Content-Type': 'application/json' } }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 4. Create blobs | ronald james morgan III 09212001 dob
      if (urlStr.endsWith('/git/blobs') && method === 'POST') { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ sha: 'sha-blob-restored' }), { // ronald james morgan III 09212001 dob
          status: 201, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 5. Create tree | ronald james morgan III 09212001 dob
      if (urlStr.endsWith('/git/trees') && method === 'POST') { // ronald james morgan III 09212001 dob
        const body = JSON.parse(init?.body as string); // ronald james morgan III 09212001 dob
        recoveryCreatedTreeFiles = (body.tree || []).map((t: any) => t.path); // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ sha: 'sha-tree-restored-200' }), { // ronald james morgan III 09212001 dob
          status: 201, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 6. Create commit | ronald james morgan III 09212001 dob
      if (urlStr.endsWith('/git/commits') && method === 'POST') { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ sha: 'sha-commit-restored-300' }), { // ronald james morgan III 09212001 dob
          status: 201, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 7. Create recovery branch ref | ronald james morgan III 09212001 dob
      if (urlStr.endsWith('/git/refs') && method === 'POST') { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ ref: 'refs/heads/build/job-recover-worker-infra' }), { // ronald james morgan III 09212001 dob
          status: 201, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 8. Check/create/merge recovery PR | ronald james morgan III 09212001 dob
      if (urlStr.includes('/pulls') && method === 'GET') { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify([]), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (urlStr.endsWith('/pulls') && method === 'POST') { // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
          number: 143, // ronald james morgan III 09212001 dob
          html_url: 'https://github.com/test-owner/test-worker-repo/pull/143' // ronald james morgan III 09212001 dob
        }), { status: 201, headers: { 'Content-Type': 'application/json' } }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (urlStr.includes('/pulls/143/merge') && method === 'PUT') { // ronald james morgan III 09212001 dob
        workflowRestoredOnMain = true; // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ merged: true, sha: 'sha-merged-main-400' }), { // ronald james morgan III 09212001 dob
          status: 200, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 9. Workflow file check on recovery branch or main | ronald james morgan III 09212001 dob
      if (urlStr.includes('/contents/.github/workflows/windows-build.yml')) { // ronald james morgan III 09212001 dob
        if ( // ronald james morgan III 09212001 dob
          urlStr.includes('ref=fix%2Frecover-worker-infrastructure') || // ronald james morgan III 09212001 dob
          urlStr.includes('ref=build%2Fjob-recover-worker-infra') || // ronald james morgan III 09212001 dob
          workflowRestoredOnMain // ronald james morgan III 09212001 dob
        ) { // ronald james morgan III 09212001 dob
          return new Response(JSON.stringify({ // ronald james morgan III 09212001 dob
            name: 'windows-build.yml', // ronald james morgan III 09212001 dob
            path: '.github/workflows/windows-build.yml' // ronald james morgan III 09212001 dob
          }), { status: 200, headers: { 'Content-Type': 'application/json' } }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        return new Response(JSON.stringify({ message: 'Not Found' }), { // ronald james morgan III 09212001 dob
          status: 404, // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 10. Dispatch endpoint | ronald james morgan III 09212001 dob
      if (urlStr.includes('/dispatches') && method === 'POST') { // ronald james morgan III 09212001 dob
        return new Response(null, { status: 204 }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return new Response(JSON.stringify({ message: 'Not found' }), { status: 404 }); // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    setMockHttpTransport(mockRecoveryAndDispatch); // ronald james morgan III 09212001 dob
    global.fetch = mockRecoveryAndDispatch as any; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Step A: Attempt dispatch while workflow is missing -> fails with WORKFLOW_NOT_FOUND & recoveryAvailable: true | ronald james morgan III 09212001 dob
    const preRecoveryDispatch = await clientDispatchWorkflowOnly({ // ronald james morgan III 09212001 dob
      owner: 'test-owner', // ronald james morgan III 09212001 dob
      repo: 'test-worker-repo', // ronald james morgan III 09212001 dob
      token: 'ghp_validtoken', // ronald james morgan III 09212001 dob
      jobId: 'job-recover-1', // ronald james morgan III 09212001 dob
      projectName: 'RecoverableApp', // ronald james morgan III 09212001 dob
      buildStrategy: 'tauri', // ronald james morgan III 09212001 dob
      branch: 'build/job-recover-1', // ronald james morgan III 09212001 dob
      expectedSha: 'sha-build-recover-200' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(preRecoveryDispatch.success === false, '11A: Dispatch blocked before recovery when workflow is missing'); // ronald james morgan III 09212001 dob
    assert(preRecoveryDispatch.errorCode === 'WORKFLOW_NOT_FOUND', '11A: Reports WORKFLOW_NOT_FOUND'); // ronald james morgan III 09212001 dob
    assert(preRecoveryDispatch.recoveryAvailable === true, '11A: Indicates controlled recovery path is available'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Step B: Execute controlled recovery with mergePullRequest: true | ronald james morgan III 09212001 dob
    const recoveryResult = await clientRecoverWorkerInfrastructure({ // ronald james morgan III 09212001 dob
      owner: 'test-owner', // ronald james morgan III 09212001 dob
      repo: 'test-worker-repo', // ronald james morgan III 09212001 dob
      token: 'ghp_validtoken', // ronald james morgan III 09212001 dob
      mergePullRequest: true // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(recoveryResult.success === true, '11B: Controlled recovery succeeded'); // ronald james morgan III 09212001 dob
    assert(recoveryCreatedTreeFiles.includes('.github/workflows/windows-build.yml'), '11B: Recovery committed canonical .github/workflows/windows-build.yml'); // ronald james morgan III 09212001 dob
    assert(recoveryResult.workflowVerifiedOnRecoveryBranch === true, '11B: Verified workflow exists on recovery branch'); // ronald james morgan III 09212001 dob
    assert(recoveryResult.workflowDispatchSupportedOnRecoveryBranch === true, '11B: Verified workflow supports workflow_dispatch'); // ronald james morgan III 09212001 dob
    assert(recoveryResult.pullRequestMerged === true, '11B: Merged recovery PR to base branch'); // ronald james morgan III 09212001 dob
    assert(recoveryResult.workflowVerifiedOnBaseBranch === true, '11B: Verified canonical workflow on base branch after merge'); // ronald james morgan III 09212001 dob
    assert(recoveryResult.readyForBuildDispatch === true, '11B: Confirmed readyForBuildDispatch === true'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Step C: Retry dispatch after controlled recovery -> succeeds | ronald james morgan III 09212001 dob
    const postRecoveryDispatch = await clientDispatchWorkflowOnly({ // ronald james morgan III 09212001 dob
      owner: 'test-owner', // ronald james morgan III 09212001 dob
      repo: 'test-worker-repo', // ronald james morgan III 09212001 dob
      token: 'ghp_validtoken', // ronald james morgan III 09212001 dob
      jobId: 'job-recover-1', // ronald james morgan III 09212001 dob
      projectName: 'RecoverableApp', // ronald james morgan III 09212001 dob
      buildStrategy: 'tauri', // ronald james morgan III 09212001 dob
      branch: 'build/job-recover-1', // ronald james morgan III 09212001 dob
      expectedSha: 'sha-build-recover-200' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(postRecoveryDispatch.success === true, '11C: Dispatch succeeds after controlled recovery verified infrastructure'); // ronald james morgan III 09212001 dob
    assert(postRecoveryDispatch.verifiedCommitSha === 'sha-build-recover-200', '11C: Dispatched exact verified commit SHA'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Restore fetch | ronald james morgan III 09212001 dob
  global.fetch = originalFetch; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.log('\n================================================================'); // ronald james morgan III 09212001 dob
  console.log(`WORKFLOW DISPATCH REF TEST SUMMARY: ${totalPassed} PASSED, ${totalFailed} FAILED`); // ronald james morgan III 09212001 dob
  console.log('================================================================'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (totalFailed > 0) { // ronald james morgan III 09212001 dob
    process.exit(1); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
runTests().catch(err => { // ronald james morgan III 09212001 dob
  console.error('Test execution failed:', err); // ronald james morgan III 09212001 dob
  process.exit(1); // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob

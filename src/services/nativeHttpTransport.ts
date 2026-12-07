/** ronald james morgan III 09212001 dob
 * Native HTTP Transport Layer for Packaged Tauri Desktop Applications ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * Provides a unified network client that dynamically switches between: ronald james morgan III 09212001 dob
 * 1. Packaged Tauri Desktop -> Tauri v2 Native HTTP Plugin (@tauri-apps/plugin-http) ronald james morgan III 09212001 dob
 *    which executes via Rust reqwest in OS space, bypassing WebView CORS/preflight limitations. ronald james morgan III 09212001 dob
 * 2. Browser / Development Mode -> Standard web fetch / Express backend ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * Implements robust error classification, timing instrumentation, token scrubbing, ronald james morgan III 09212001 dob
 * and plugin initialization diagnostics according to Tauri v2 specifications. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
import { fetch as tauriFetch } from '@tauri-apps/plugin-http'; // ronald james morgan III 09212001 dob
import { isPackagedDesktop } from '../utils/runtimeEnv'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export type HttpTransportType = 'tauri-native-http' | 'browser-fetch' | 'local-backend-proxy'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export type GitHubFailureCode = // ronald james morgan III 09212001 dob
  | 'TAURI_HTTP_PLUGIN_INIT_FAILED' // ronald james morgan III 09212001 dob
  | 'TAURI_HTTP_PLUGIN_INITIALIZATION_FAILED' // ronald james morgan III 09212001 dob
  | 'GITHUB_DNS_FAILED' // ronald james morgan III 09212001 dob
  | 'GITHUB_TLS_FAILED' // ronald james morgan III 09212001 dob
  | 'GITHUB_CERTIFICATE_VALIDATION_FAILED' // ronald james morgan III 09212001 dob
  | 'GITHUB_CONNECT_FAILED' // ronald james morgan III 09212001 dob
  | 'GITHUB_CONNECTION_REFUSED' // ronald james morgan III 09212001 dob
  | 'GITHUB_NETWORK_UNAVAILABLE' // ronald james morgan III 09212001 dob
  | 'GITHUB_TIMEOUT' // ronald james morgan III 09212001 dob
  | 'GITHUB_REQUEST_TIMEOUT' // ronald james morgan III 09212001 dob
  | 'GITHUB_HTTP_401' // ronald james morgan III 09212001 dob
  | 'GITHUB_HTTP_403' // ronald james morgan III 09212001 dob
  | 'GITHUB_HTTP_404' // ronald james morgan III 09212001 dob
  | 'GITHUB_HTTP_409' // ronald james morgan III 09212001 dob
  | 'GITHUB_HTTP_422' // ronald james morgan III 09212001 dob
  | 'GITHUB_HTTP_429' // ronald james morgan III 09212001 dob
  | 'GITHUB_HTTP_5XX' // ronald james morgan III 09212001 dob
  | 'GITHUB_REQUEST_ABORTED' // ronald james morgan III 09212001 dob
  | 'GITHUB_CORS_ERROR' // ronald james morgan III 09212001 dob
  | 'GITHUB_UNKNOWN_NATIVE_ERROR' // ronald james morgan III 09212001 dob
  | 'GITHUB_UNKNOWN_NETWORK_ERROR'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export class GitHubRequestError extends Error { // ronald james morgan III 09212001 dob
  public url: string; // ronald james morgan III 09212001 dob
  public method: string; // ronald james morgan III 09212001 dob
  public timeoutMs: number; // ronald james morgan III 09212001 dob
  public elapsedMs: number; // ronald james morgan III 09212001 dob
  public status?: number; // ronald james morgan III 09212001 dob
  public contentType?: string; // ronald james morgan III 09212001 dob
  public errorName: string; // ronald james morgan III 09212001 dob
  public underlyingNativeError: string; // ronald james morgan III 09212001 dob
  public failureCode: GitHubFailureCode; // ronald james morgan III 09212001 dob
  public transport: HttpTransportType; // ronald james morgan III 09212001 dob
  public stage?: string; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  constructor(params: { // ronald james morgan III 09212001 dob
    message: string; // ronald james morgan III 09212001 dob
    url: string; // ronald james morgan III 09212001 dob
    method: string; // ronald james morgan III 09212001 dob
    timeoutMs: number; // ronald james morgan III 09212001 dob
    elapsedMs: number; // ronald james morgan III 09212001 dob
    status?: number; // ronald james morgan III 09212001 dob
    contentType?: string; // ronald james morgan III 09212001 dob
    errorName?: string; // ronald james morgan III 09212001 dob
    underlyingNativeError?: string; // ronald james morgan III 09212001 dob
    failureCode: GitHubFailureCode; // ronald james morgan III 09212001 dob
    transport: HttpTransportType; // ronald james morgan III 09212001 dob
    stage?: string; // ronald james morgan III 09212001 dob
  }) { // ronald james morgan III 09212001 dob
    super(params.message); // ronald james morgan III 09212001 dob
    this.name = 'GitHubRequestError'; // ronald james morgan III 09212001 dob
    this.url = params.url; // ronald james morgan III 09212001 dob
    this.method = params.method; // ronald james morgan III 09212001 dob
    this.timeoutMs = params.timeoutMs; // ronald james morgan III 09212001 dob
    this.elapsedMs = params.elapsedMs; // ronald james morgan III 09212001 dob
    this.status = params.status; // ronald james morgan III 09212001 dob
    this.contentType = params.contentType; // ronald james morgan III 09212001 dob
    this.errorName = params.errorName || 'Error'; // ronald james morgan III 09212001 dob
    this.underlyingNativeError = params.underlyingNativeError || params.message; // ronald james morgan III 09212001 dob
    this.failureCode = params.failureCode; // ronald james morgan III 09212001 dob
    this.transport = params.transport; // ronald james morgan III 09212001 dob
    this.stage = params.stage; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Sanitizes any raw string or error to ensure GitHub tokens, worker callback tokens, ronald james morgan III 09212001 dob
 * upload session tokens, OIDC JWTs, and signed URL parameters are never exposed. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function sanitizeTokenString(raw: any): string { // ronald james morgan III 09212001 dob
  if (!raw) return ''; // ronald james morgan III 09212001 dob
  let str = typeof raw === 'string' ? raw : (raw.message || raw.stack || String(raw)); // ronald james morgan III 09212001 dob
  str = str.replace( // ronald james morgan III 09212001 dob
    /([?&](?:token|access_token|auth_token|worker_token|session_token|sig|signature|X-Goog-Signature|X-Goog-Credential|X-Amz-Signature)=)[^&\s"'#]+/gi, // ronald james morgan III 09212001 dob
    '$1[REDACTED]' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
  // Authorization headers with Bearer tokens -> Bearer *** (case-insensitive, preserving header name) | ronald james morgan III 09212001 dob
  str = str.replace( // ronald james morgan III 09212001 dob
    /(Authorization["']?\s*:\s*["']?)(?:Bearer|bearer)\s+[^\s"',}]+/gi, // ronald james morgan III 09212001 dob
    '$1Bearer ***' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
  // Other Authorization headers (token / Basic) | ronald james morgan III 09212001 dob
  str = str.replace( // ronald james morgan III 09212001 dob
    /(Authorization["']?\s*:\s*["']?(?:token|Basic)\s+)[^\s"',}]+/gi, // ronald james morgan III 09212001 dob
    '$1[REDACTED]' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
  str = str.replace( // ronald james morgan III 09212001 dob
    /((?:X-Worker-Token|X-Upload-Session-Token|X-Upload-Session-Id|X-Worker-Shared-Secret)["']?\s*:\s*["']?)[^\s"',}]+/gi, // ronald james morgan III 09212001 dob
    '$1[REDACTED]' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
  str = str.replace( // ronald james morgan III 09212001 dob
    /(["'](?:sessionToken|uploadSessionToken|workerToken|uploadToken|oidcToken|idToken|callbackToken)["']\s*:\s*["'])[^"']+(["'])/gi, // ronald james morgan III 09212001 dob
    '$1[REDACTED]$2' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
  str = str.replace(/gh[pousr]_[a-zA-Z0-9_]{16,}/g, 'ghp_***'); // ronald james morgan III 09212001 dob
  str = str.replace(/github_pat_[a-zA-Z0-9_]{16,}/g, 'github_pat_***'); // ronald james morgan III 09212001 dob
  str = str.replace(/\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{16,}\b/g, '[REDACTED_JWT]'); // ronald james morgan III 09212001 dob
  str = str.replace(/\bv2\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{12,}\b/gi, '[REDACTED_WORKER_TOKEN]'); // ronald james morgan III 09212001 dob
  str = str.replace(/\b\d{12,15}\.[a-f0-9]{64}\b/gi, '[REDACTED_WORKER_TOKEN]'); // ronald james morgan III 09212001 dob
  // Standalone or pre-redacted Bearer tokens -> Bearer *** | ronald james morgan III 09212001 dob
  str = str.replace(/\bBearer\s+(?:\[REDACTED\]|[a-zA-Z0-9._~+/=\-]+|\*{3})/gi, 'Bearer ***'); // ronald james morgan III 09212001 dob
  return str.trim(); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Classifies an HTTP or network error into a stable, well-defined GitHub failure code. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function classifyNetworkError(err: any, status?: number): GitHubFailureCode { // ronald james morgan III 09212001 dob
  if (status !== undefined && status !== null && status > 0) { // ronald james morgan III 09212001 dob
    if (status === 401) return 'GITHUB_HTTP_401'; // ronald james morgan III 09212001 dob
    if (status === 403) return 'GITHUB_HTTP_403'; // ronald james morgan III 09212001 dob
    if (status === 404) return 'GITHUB_HTTP_404'; // ronald james morgan III 09212001 dob
    if (status === 409) return 'GITHUB_HTTP_409'; // ronald james morgan III 09212001 dob
    if (status === 422) return 'GITHUB_HTTP_422'; // ronald james morgan III 09212001 dob
    if (status === 429) return 'GITHUB_HTTP_429'; // ronald james morgan III 09212001 dob
    if (status >= 500 && status < 600) return 'GITHUB_HTTP_5XX'; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const rawMsg = sanitizeTokenString(err?.message || String(err || '')).toLowerCase(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Plugin initialization / command invocation failure | ronald james morgan III 09212001 dob
  if ( // ronald james morgan III 09212001 dob
    rawMsg.includes('plugin http not found') || // ronald james morgan III 09212001 dob
    rawMsg.includes('plugin:http|fetch not found') || // ronald james morgan III 09212001 dob
    rawMsg.includes('command plugin:http|fetch not found') || // ronald james morgan III 09212001 dob
    rawMsg.includes('tauri_http_plugin') || // ronald james morgan III 09212001 dob
    rawMsg.includes('__tauri_internals__') || // ronald james morgan III 09212001 dob
    rawMsg.includes('tauri plugin error') // ronald james morgan III 09212001 dob
  ) { // ronald james morgan III 09212001 dob
    return 'TAURI_HTTP_PLUGIN_INITIALIZATION_FAILED'; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Timeout | ronald james morgan III 09212001 dob
  if ( // ronald james morgan III 09212001 dob
    rawMsg.includes('timed out') || // ronald james morgan III 09212001 dob
    rawMsg.includes('timeout') || // ronald james morgan III 09212001 dob
    rawMsg.includes('etimedout') || // ronald james morgan III 09212001 dob
    (err?.name === 'AbortError' && rawMsg.includes('timed out')) // ronald james morgan III 09212001 dob
  ) { // ronald james morgan III 09212001 dob
    return 'GITHUB_REQUEST_TIMEOUT'; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // User-aborted request | ronald james morgan III 09212001 dob
  if (err?.name === 'AbortError' || rawMsg.includes('request cancelled') || rawMsg.includes('aborted')) { // ronald james morgan III 09212001 dob
    return 'GITHUB_REQUEST_ABORTED'; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // DNS resolution failure | ronald james morgan III 09212001 dob
  if ( // ronald james morgan III 09212001 dob
    rawMsg.includes('dns') || // ronald james morgan III 09212001 dob
    rawMsg.includes('failed to resolve') || // ronald james morgan III 09212001 dob
    rawMsg.includes('getaddrinfo') || // ronald james morgan III 09212001 dob
    rawMsg.includes('name resolution') || // ronald james morgan III 09212001 dob
    rawMsg.includes('enotfound') || // ronald james morgan III 09212001 dob
    rawMsg.includes('unknown host') // ronald james morgan III 09212001 dob
  ) { // ronald james morgan III 09212001 dob
    return 'GITHUB_DNS_FAILED'; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Certificate validation failure | ronald james morgan III 09212001 dob
  if ( // ronald james morgan III 09212001 dob
    rawMsg.includes('certificate validation') || // ronald james morgan III 09212001 dob
    rawMsg.includes('x509') || // ronald james morgan III 09212001 dob
    rawMsg.includes('cert_') || // ronald james morgan III 09212001 dob
    rawMsg.includes('sec_error') || // ronald james morgan III 09212001 dob
    rawMsg.includes('certificate verify failed') // ronald james morgan III 09212001 dob
  ) { // ronald james morgan III 09212001 dob
    return 'GITHUB_CERTIFICATE_VALIDATION_FAILED'; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // TLS handshake failure | ronald james morgan III 09212001 dob
  if ( // ronald james morgan III 09212001 dob
    rawMsg.includes('tls') || // ronald james morgan III 09212001 dob
    rawMsg.includes('handshake') || // ronald james morgan III 09212001 dob
    rawMsg.includes('ssl') // ronald james morgan III 09212001 dob
  ) { // ronald james morgan III 09212001 dob
    return 'GITHUB_TLS_FAILED'; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Connection refused | ronald james morgan III 09212001 dob
  if ( // ronald james morgan III 09212001 dob
    rawMsg.includes('connection refused') || // ronald james morgan III 09212001 dob
    rawMsg.includes('econnrefused') // ronald james morgan III 09212001 dob
  ) { // ronald james morgan III 09212001 dob
    return 'GITHUB_CONNECTION_REFUSED'; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Network offline / unavailable | ronald james morgan III 09212001 dob
  if ( // ronald james morgan III 09212001 dob
    rawMsg.includes('network offline') || // ronald james morgan III 09212001 dob
    rawMsg.includes('network unavailable') || // ronald james morgan III 09212001 dob
    rawMsg.includes('internet disconnected') || // ronald james morgan III 09212001 dob
    rawMsg.includes('network is down') // ronald james morgan III 09212001 dob
  ) { // ronald james morgan III 09212001 dob
    return 'GITHUB_NETWORK_UNAVAILABLE'; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Connection reset / unreachable / host unreachable | ronald james morgan III 09212001 dob
  if ( // ronald james morgan III 09212001 dob
    rawMsg.includes('host unreachable') || // ronald james morgan III 09212001 dob
    rawMsg.includes('network unreachable') || // ronald james morgan III 09212001 dob
    rawMsg.includes('econnreset') || // ronald james morgan III 09212001 dob
    rawMsg.includes('connection closed') || // ronald james morgan III 09212001 dob
    rawMsg.includes('connection reset') || // ronald james morgan III 09212001 dob
    rawMsg.includes('not allowed on the configured scope') || // ronald james morgan III 09212001 dob
    rawMsg.includes('denied access') // ronald james morgan III 09212001 dob
  ) { // ronald james morgan III 09212001 dob
    return 'GITHUB_CONNECT_FAILED'; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // CORS / WebView issue | ronald james morgan III 09212001 dob
  if ( // ronald james morgan III 09212001 dob
    rawMsg.includes('cors') || // ronald james morgan III 09212001 dob
    rawMsg.includes('preflight') // ronald james morgan III 09212001 dob
  ) { // ronald james morgan III 09212001 dob
    return 'GITHUB_CORS_ERROR'; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return 'GITHUB_UNKNOWN_NETWORK_ERROR'; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
let mockHttpTransport: ((input: string | URL, init?: RequestInit) => Promise<Response>) | null = null; // ronald james morgan III 09212001 dob
let mockPluginInitOverride: boolean | null = null; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Sets a mock transport for unit and integration testing. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function setMockHttpTransport( // ronald james morgan III 09212001 dob
  mockFn: ((input: string | URL, init?: RequestInit) => Promise<Response>) | null // ronald james morgan III 09212001 dob
): void { // ronald james morgan III 09212001 dob
  mockHttpTransport = mockFn; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Sets a mock plugin initialization override for testing plugin failure scenarios. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function setMockPluginInitOverride(override: boolean | null): void { // ronald james morgan III 09212001 dob
  mockPluginInitOverride = override; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Checks whether the Tauri v2 HTTP plugin is initialized and ready in the current environment. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function checkTauriHttpPlugin(): Promise<{ // ronald james morgan III 09212001 dob
  status: 'ready' | 'failed' | 'not-applicable'; // ronald james morgan III 09212001 dob
  initialized: boolean; // ronald james morgan III 09212001 dob
  error?: string; // ronald james morgan III 09212001 dob
}> { // ronald james morgan III 09212001 dob
  if (mockPluginInitOverride !== null) { // ronald james morgan III 09212001 dob
    if (mockPluginInitOverride) { // ronald james morgan III 09212001 dob
      return { status: 'ready', initialized: true }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      status: 'failed', // ronald james morgan III 09212001 dob
      initialized: false, // ronald james morgan III 09212001 dob
      error: 'Tauri HTTP plugin initialization failed (mocked failure).' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!isPackagedDesktop()) { // ronald james morgan III 09212001 dob
    return { status: 'not-applicable', initialized: true }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    if (typeof window !== 'undefined' && !(window as any).__TAURI_INTERNALS__ && !(window as any).__TAURI__) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        status: 'failed', // ronald james morgan III 09212001 dob
        initialized: false, // ronald james morgan III 09212001 dob
        error: 'Tauri global IPC bridge (__TAURI_INTERNALS__) is missing from window runtime.' // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // In a packaged Tauri environment, verify that tauriFetch is functional | ronald james morgan III 09212001 dob
    if (typeof tauriFetch !== 'function') { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        status: 'failed', // ronald james morgan III 09212001 dob
        initialized: false, // ronald james morgan III 09212001 dob
        error: 'Tauri v2 native HTTP fetch function is not available in @tauri-apps/plugin-http.' // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return { status: 'ready', initialized: true }; // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      status: 'failed', // ronald james morgan III 09212001 dob
      initialized: false, // ronald james morgan III 09212001 dob
      error: sanitizeTokenString(err?.message || String(err)) // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Formats a startup diagnostic string for the Tauri HTTP plugin. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function formatPluginStartupDiagnostic(result: { initialized: boolean; error?: string; status: string }): string { // ronald james morgan III 09212001 dob
  return `TAURI HTTP PLUGIN:\n${result.initialized ? 'INITIALIZED' : 'FAILED'}${result.error ? `\nDetails: ${result.error}` : ''}`; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Determines the effective HTTP transport for the current execution context. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function getActiveHttpTransport(): HttpTransportType { // ronald james morgan III 09212001 dob
  return isPackagedDesktop() ? 'tauri-native-http' : 'browser-fetch'; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Unified fetch implementation that routes requests through Tauri native HTTP ronald james morgan III 09212001 dob
 * in packaged desktop mode, or standard fetch in browser environments, ronald james morgan III 09212001 dob
 * with resilient timeout protection and structured error classification. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function gitHubFetch( // ronald james morgan III 09212001 dob
  input: string | URL, // ronald james morgan III 09212001 dob
  init?: RequestInit, // ronald james morgan III 09212001 dob
  timeoutMs: number = 30000 // ronald james morgan III 09212001 dob
): Promise<Response> { // ronald james morgan III 09212001 dob
  const urlStr = typeof input === 'string' ? input : input.toString(); // ronald james morgan III 09212001 dob
  const method = (init?.method || 'GET').toUpperCase(); // ronald james morgan III 09212001 dob
  const requestStart = Date.now(); // ronald james morgan III 09212001 dob
  const transport = getActiveHttpTransport(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const controller = new AbortController(); // ronald james morgan III 09212001 dob
  let timedOut = false; // ronald james morgan III 09212001 dob
  const timeoutId = setTimeout(() => { // ronald james morgan III 09212001 dob
    timedOut = true; // ronald james morgan III 09212001 dob
    controller.abort(); // ronald james morgan III 09212001 dob
  }, timeoutMs); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Link caller signal if provided | ronald james morgan III 09212001 dob
  if (init?.signal) { // ronald james morgan III 09212001 dob
    if (init.signal.aborted) { // ronald james morgan III 09212001 dob
      clearTimeout(timeoutId); // ronald james morgan III 09212001 dob
      controller.abort(); // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      init.signal.addEventListener('abort', () => controller.abort()); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Ensure mandatory GitHub headers are present where appropriate | ronald james morgan III 09212001 dob
  const effectiveHeaders: Record<string, string> = { // ronald james morgan III 09212001 dob
    'Accept': 'application/vnd.github+json', // ronald james morgan III 09212001 dob
    'X-GitHub-Api-Version': '2022-11-28' // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
  if (init?.headers) { // ronald james morgan III 09212001 dob
    if (init.headers instanceof Headers) { // ronald james morgan III 09212001 dob
      init.headers.forEach((v, k) => { // ronald james morgan III 09212001 dob
        effectiveHeaders[k] = v; // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } else if (Array.isArray(init.headers)) { // ronald james morgan III 09212001 dob
      init.headers.forEach(([k, v]) => { // ronald james morgan III 09212001 dob
        effectiveHeaders[k] = v; // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      Object.assign(effectiveHeaders, init.headers); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const effectiveInit: RequestInit = { // ronald james morgan III 09212001 dob
    ...init, // ronald james morgan III 09212001 dob
    headers: effectiveHeaders, // ronald james morgan III 09212001 dob
    signal: controller.signal // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    if (mockPluginInitOverride === false) { // ronald james morgan III 09212001 dob
      throw new GitHubRequestError({ // ronald james morgan III 09212001 dob
        message: 'Tauri HTTP plugin initialization failed (mocked failure).', // ronald james morgan III 09212001 dob
        url: urlStr, // ronald james morgan III 09212001 dob
        method, // ronald james morgan III 09212001 dob
        timeoutMs, // ronald james morgan III 09212001 dob
        elapsedMs: Date.now() - requestStart, // ronald james morgan III 09212001 dob
        errorName: 'TauriPluginInitError', // ronald james morgan III 09212001 dob
        underlyingNativeError: 'Tauri HTTP plugin initialization failed (mocked failure).', // ronald james morgan III 09212001 dob
        failureCode: 'TAURI_HTTP_PLUGIN_INITIALIZATION_FAILED', // ronald james morgan III 09212001 dob
        transport: 'tauri-native-http' // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (mockHttpTransport) { // ronald james morgan III 09212001 dob
      const response = await mockHttpTransport(input, effectiveInit); // ronald james morgan III 09212001 dob
      if (timedOut || controller.signal.aborted) { // ronald james morgan III 09212001 dob
        const abortErr = new Error('The operation was aborted due to timeout'); // ronald james morgan III 09212001 dob
        abortErr.name = 'AbortError'; // ronald james morgan III 09212001 dob
        throw abortErr; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return response; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (isPackagedDesktop()) { // ronald james morgan III 09212001 dob
      // Check plugin initialization before calling native transport | ronald james morgan III 09212001 dob
      const pluginCheck = await checkTauriHttpPlugin(); // ronald james morgan III 09212001 dob
      if (!pluginCheck.initialized) { // ronald james morgan III 09212001 dob
        throw new GitHubRequestError({ // ronald james morgan III 09212001 dob
          message: pluginCheck.error || 'Tauri HTTP plugin is not initialized.', // ronald james morgan III 09212001 dob
          url: urlStr, // ronald james morgan III 09212001 dob
          method, // ronald james morgan III 09212001 dob
          timeoutMs, // ronald james morgan III 09212001 dob
          elapsedMs: Date.now() - requestStart, // ronald james morgan III 09212001 dob
          errorName: 'TauriPluginInitError', // ronald james morgan III 09212001 dob
          underlyingNativeError: pluginCheck.error || 'TAURI_HTTP_PLUGIN_INITIALIZATION_FAILED', // ronald james morgan III 09212001 dob
          failureCode: 'TAURI_HTTP_PLUGIN_INITIALIZATION_FAILED', // ronald james morgan III 09212001 dob
          transport: 'tauri-native-http' // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        // Execute via Tauri v2 native HTTP plugin | ronald james morgan III 09212001 dob
        const res = await tauriFetch(input, effectiveInit); // ronald james morgan III 09212001 dob
        return res; // ronald james morgan III 09212001 dob
      } catch (tauriErr: any) { // ronald james morgan III 09212001 dob
        const elapsedMs = Date.now() - requestStart; // ronald james morgan III 09212001 dob
        const sanitizedErr = sanitizeTokenString(tauriErr?.message || String(tauriErr)); // ronald james morgan III 09212001 dob
        const failureCode = timedOut ? 'GITHUB_REQUEST_TIMEOUT' : classifyNetworkError(tauriErr); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // If running in a development / test browser where Tauri internals are absent, fall back to global fetch | ronald james morgan III 09212001 dob
        if (typeof window !== 'undefined' && !(window as any).__TAURI_INTERNALS__ && !(window as any).__TAURI__) { // ronald james morgan III 09212001 dob
          try { // ronald james morgan III 09212001 dob
            return await fetch(input, effectiveInit); // ronald james morgan III 09212001 dob
          } catch (browserErr: any) { // ronald james morgan III 09212001 dob
            throw new GitHubRequestError({ // ronald james morgan III 09212001 dob
              message: sanitizeTokenString(browserErr?.message || 'Network request failed'), // ronald james morgan III 09212001 dob
              url: urlStr, // ronald james morgan III 09212001 dob
              method, // ronald james morgan III 09212001 dob
              timeoutMs, // ronald james morgan III 09212001 dob
              elapsedMs: Date.now() - requestStart, // ronald james morgan III 09212001 dob
              errorName: browserErr?.name || 'FetchError', // ronald james morgan III 09212001 dob
              underlyingNativeError: sanitizeTokenString(browserErr?.message || String(browserErr)), // ronald james morgan III 09212001 dob
              failureCode: timedOut ? 'GITHUB_REQUEST_TIMEOUT' : classifyNetworkError(browserErr), // ronald james morgan III 09212001 dob
              transport: 'browser-fetch' // ronald james morgan III 09212001 dob
            }); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        throw new GitHubRequestError({ // ronald james morgan III 09212001 dob
          message: sanitizedErr, // ronald james morgan III 09212001 dob
          url: urlStr, // ronald james morgan III 09212001 dob
          method, // ronald james morgan III 09212001 dob
          timeoutMs, // ronald james morgan III 09212001 dob
          elapsedMs, // ronald james morgan III 09212001 dob
          errorName: timedOut ? 'TimeoutError' : (tauriErr?.name || 'TauriNativeHttpError'), // ronald james morgan III 09212001 dob
          underlyingNativeError: sanitizedErr, // ronald james morgan III 09212001 dob
          failureCode, // ronald james morgan III 09212001 dob
          transport: 'tauri-native-http' // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Browser environment | ronald james morgan III 09212001 dob
    return await fetch(input, effectiveInit); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    const elapsedMs = Date.now() - requestStart; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (err instanceof GitHubRequestError) { // ronald james morgan III 09212001 dob
      throw err; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (timedOut || (err?.name === 'AbortError' && timedOut)) { // ronald james morgan III 09212001 dob
      throw new GitHubRequestError({ // ronald james morgan III 09212001 dob
        message: `GitHub API request timed out after ${Math.round(timeoutMs / 1000)} seconds.`, // ronald james morgan III 09212001 dob
        url: urlStr, // ronald james morgan III 09212001 dob
        method, // ronald james morgan III 09212001 dob
        timeoutMs, // ronald james morgan III 09212001 dob
        elapsedMs, // ronald james morgan III 09212001 dob
        errorName: 'TimeoutError', // ronald james morgan III 09212001 dob
        underlyingNativeError: `Connection timed out after ${elapsedMs}ms (limit: ${timeoutMs}ms)`, // ronald james morgan III 09212001 dob
        failureCode: 'GITHUB_REQUEST_TIMEOUT', // ronald james morgan III 09212001 dob
        transport // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (err?.name === 'AbortError' || controller.signal.aborted) { // ronald james morgan III 09212001 dob
      throw new GitHubRequestError({ // ronald james morgan III 09212001 dob
        message: 'GitHub API request was aborted by caller.', // ronald james morgan III 09212001 dob
        url: urlStr, // ronald james morgan III 09212001 dob
        method, // ronald james morgan III 09212001 dob
        timeoutMs, // ronald james morgan III 09212001 dob
        elapsedMs, // ronald james morgan III 09212001 dob
        errorName: 'AbortError', // ronald james morgan III 09212001 dob
        underlyingNativeError: 'Request aborted via AbortController signal', // ronald james morgan III 09212001 dob
        failureCode: 'GITHUB_REQUEST_ABORTED', // ronald james morgan III 09212001 dob
        transport // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const sanitizedMsg = sanitizeTokenString(err?.message || String(err)); // ronald james morgan III 09212001 dob
    throw new GitHubRequestError({ // ronald james morgan III 09212001 dob
      message: sanitizedMsg, // ronald james morgan III 09212001 dob
      url: urlStr, // ronald james morgan III 09212001 dob
      method, // ronald james morgan III 09212001 dob
      timeoutMs, // ronald james morgan III 09212001 dob
      elapsedMs, // ronald james morgan III 09212001 dob
      errorName: err?.name || 'Error', // ronald james morgan III 09212001 dob
      underlyingNativeError: sanitizedMsg, // ronald james morgan III 09212001 dob
      failureCode: classifyNetworkError(err), // ronald james morgan III 09212001 dob
      transport // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } finally { // ronald james morgan III 09212001 dob
    clearTimeout(timeoutId); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob

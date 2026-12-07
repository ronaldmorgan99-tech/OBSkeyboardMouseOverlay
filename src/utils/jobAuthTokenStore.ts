/** ronald james morgan III 09212001 dob
 * In-Memory Job-Scoped Source-Download Token Store & Authenticated Client Helpers ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * Security invariants: ronald james morgan III 09212001 dob
 * - Stores short-lived, job-bound `source-download` tokens strictly in volatile JS memory. ronald james morgan III 09212001 dob
 * - Never writes tokens to localStorage, sessionStorage, cookies, URLs, query strings, or console logs. ronald james morgan III 09212001 dob
 * - Supplies credentials exclusively via `Authorization: Bearer <token>` and `X-Worker-Token: <token>` headers. ronald james morgan III 09212001 dob
 * - Surfaces explicit, user-facing errors when tokens are missing, expired, wrong-scope, or wrong-job. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface StoredJobTokenEntry { // ronald james morgan III 09212001 dob
  jobId: string; // ronald james morgan III 09212001 dob
  token: string; // ronald james morgan III 09212001 dob
  expiresAt?: number; // ronald james morgan III 09212001 dob
  updatedAt: number; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
const inMemoryJobTokens = new Map<string, StoredJobTokenEntry>(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function normalizeClientJobId(jobId?: string): string { // ronald james morgan III 09212001 dob
  return String(jobId || '') // ronald james morgan III 09212001 dob
    .trim() // ronald james morgan III 09212001 dob
    .replace(/^build\//, ''); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Stores a job-bound `source-download` token in volatile memory only. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function setJobSourceDownloadToken( // ronald james morgan III 09212001 dob
  jobId: string, // ronald james morgan III 09212001 dob
  token: string, // ronald james morgan III 09212001 dob
  expiresAt?: number // ronald james morgan III 09212001 dob
): void { // ronald james morgan III 09212001 dob
  const cleanJobId = normalizeClientJobId(jobId); // ronald james morgan III 09212001 dob
  const cleanToken = String(token || '').trim(); // ronald james morgan III 09212001 dob
  if (!cleanJobId || !cleanToken) { // ronald james morgan III 09212001 dob
    return; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  inMemoryJobTokens.set(cleanJobId, { // ronald james morgan III 09212001 dob
    jobId: cleanJobId, // ronald james morgan III 09212001 dob
    token: cleanToken, // ronald james morgan III 09212001 dob
    expiresAt: typeof expiresAt === 'number' && Number.isFinite(expiresAt) ? expiresAt : undefined, // ronald james morgan III 09212001 dob
    updatedAt: Date.now() // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Returns the full token entry for a job (if stored in memory). ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function getJobSourceDownloadTokenEntry(jobId?: string): StoredJobTokenEntry | undefined { // ronald james morgan III 09212001 dob
  const cleanJobId = normalizeClientJobId(jobId); // ronald james morgan III 09212001 dob
  if (!cleanJobId) return undefined; // ronald james morgan III 09212001 dob
  return inMemoryJobTokens.get(cleanJobId); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Checks whether the stored token for `jobId` is known to be expired according to its client-known `expiresAt` timestamp ronald james morgan III 09212001 dob
 * or embedded `v2.<payload>.<sig>` `exp` claim. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function isTokenKnownExpired(token?: string, expiresAt?: number, nowMs: number = Date.now()): boolean { // ronald james morgan III 09212001 dob
  if (typeof expiresAt === 'number' && Number.isFinite(expiresAt) && nowMs > expiresAt) { // ronald james morgan III 09212001 dob
    return true; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const cleanToken = String(token || '').trim(); // ronald james morgan III 09212001 dob
  if (cleanToken.startsWith('v2.')) { // ronald james morgan III 09212001 dob
    const parts = cleanToken.split('.'); // ronald james morgan III 09212001 dob
    if (parts.length === 3) { // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/'); // ronald james morgan III 09212001 dob
        const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4); // ronald james morgan III 09212001 dob
        const jsonStr = // ronald james morgan III 09212001 dob
          typeof Buffer !== 'undefined' // ronald james morgan III 09212001 dob
            ? Buffer.from(padded, 'base64').toString('utf-8') // ronald james morgan III 09212001 dob
            : typeof atob === 'function' // ronald james morgan III 09212001 dob
              ? atob(padded) // ronald james morgan III 09212001 dob
              : ''; // ronald james morgan III 09212001 dob
        if (jsonStr) { // ronald james morgan III 09212001 dob
          const claims = JSON.parse(jsonStr); // ronald james morgan III 09212001 dob
          if (typeof claims?.exp === 'number' && nowMs > claims.exp) { // ronald james morgan III 09212001 dob
            return true; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } catch { // ronald james morgan III 09212001 dob
        // Ignore client decode error; server remains authoritative // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return false; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Resolves the job-bound `source-download` token from explicit argument, in-memory store, or fallback. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function getJobSourceDownloadToken(jobId?: string, fallbackToken?: string): string | undefined { // ronald james morgan III 09212001 dob
  const explicit = String(fallbackToken || '').trim(); // ronald james morgan III 09212001 dob
  if (explicit) { // ronald james morgan III 09212001 dob
    return explicit; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const entry = getJobSourceDownloadTokenEntry(jobId); // ronald james morgan III 09212001 dob
  return entry?.token; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Clears one or all job-bound tokens from volatile memory. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function clearJobSourceDownloadToken(jobId?: string): void { // ronald james morgan III 09212001 dob
  if (!jobId) { // ronald james morgan III 09212001 dob
    inMemoryJobTokens.clear(); // ronald james morgan III 09212001 dob
    return; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  inMemoryJobTokens.delete(normalizeClientJobId(jobId)); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Verifies that a URL string does not contain query-string credentials (`?token=`, `&token=`, etc.). ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function assertUrlHasNoQueryCredentials(urlStr: string): void { // ronald james morgan III 09212001 dob
  const raw = String(urlStr || ''); // ronald james morgan III 09212001 dob
  if (/[?&](token|auth_token|worker_token|access_token)=/i.test(raw)) { // ronald james morgan III 09212001 dob
    throw new Error( // ronald james morgan III 09212001 dob
      'QUERY_TOKEN_PROHIBITED: Credentials must never be placed in URL query strings. Use Authorization: Bearer or X-Worker-Token headers.' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Builds standard header-only authentication headers for `source-download` requests. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function buildSourceDownloadAuthHeaders( // ronald james morgan III 09212001 dob
  token?: string, // ronald james morgan III 09212001 dob
  extraHeaders?: Record<string, string> // ronald james morgan III 09212001 dob
): Record<string, string> { // ronald james morgan III 09212001 dob
  const cleanToken = String(token || '').trim(); // ronald james morgan III 09212001 dob
  const headers: Record<string, string> = { // ronald james morgan III 09212001 dob
    ...(extraHeaders || {}) // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
  if (cleanToken) { // ronald james morgan III 09212001 dob
    headers['Authorization'] = `Bearer ${cleanToken}`; // ronald james morgan III 09212001 dob
    headers['X-Worker-Token'] = cleanToken; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return headers; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface AuthenticatedSourceFilesResult { // ronald james morgan III 09212001 dob
  ok: boolean; // ronald james morgan III 09212001 dob
  status: number; // ronald james morgan III 09212001 dob
  sourceFiles?: Record<string, string>; // ronald james morgan III 09212001 dob
  count?: number; // ronald james morgan III 09212001 dob
  error?: string; // ronald james morgan III 09212001 dob
  errorCode?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Retrieves `/api/worker/jobs/:jobId/source` with mandatory header-only `source-download` authentication. ronald james morgan III 09212001 dob
 * Never silently succeeds on missing, expired, or unauthorized tokens. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function fetchJobSourceFilesAuthenticated( // ronald james morgan III 09212001 dob
  jobId: string, // ronald james morgan III 09212001 dob
  options?: { // ronald james morgan III 09212001 dob
    token?: string; // ronald james morgan III 09212001 dob
    fallbackToken?: string; // ronald james morgan III 09212001 dob
    baseUrl?: string; // ronald james morgan III 09212001 dob
    fetchImpl?: typeof fetch; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
): Promise<AuthenticatedSourceFilesResult> { // ronald james morgan III 09212001 dob
  const cleanJobId = normalizeClientJobId(jobId); // ronald james morgan III 09212001 dob
  if (!cleanJobId) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      ok: false, // ronald james morgan III 09212001 dob
      status: 400, // ronald james morgan III 09212001 dob
      errorCode: 'MISSING_JOB_ID', // ronald james morgan III 09212001 dob
      error: 'Cannot retrieve project source files: missing build job ID.' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const storedEntry = getJobSourceDownloadTokenEntry(cleanJobId); // ronald james morgan III 09212001 dob
  const resolvedToken = String( // ronald james morgan III 09212001 dob
    options?.token !== undefined ? options.token : getJobSourceDownloadToken(cleanJobId, options?.fallbackToken) || '' // ronald james morgan III 09212001 dob
  ).trim(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!resolvedToken) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      ok: false, // ronald james morgan III 09212001 dob
      status: 401, // ronald james morgan III 09212001 dob
      errorCode: 'SOURCE_AUTH_REQUIRED', // ronald james morgan III 09212001 dob
      error: // ronald james morgan III 09212001 dob
        'Missing source-download authorization token for this job. Please re-upload or re-sync the project workspace to issue a fresh token.' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (isTokenKnownExpired(resolvedToken, options?.token ? undefined : storedEntry?.expiresAt)) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      ok: false, // ronald james morgan III 09212001 dob
      status: 401, // ronald james morgan III 09212001 dob
      errorCode: 'INVALID_OR_EXPIRED_TOKEN', // ronald james morgan III 09212001 dob
      error: // ronald james morgan III 09212001 dob
        'Your job-bound source-download authorization token has expired. Please re-sync or re-upload the project workspace to issue a fresh token.' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const prefix = options?.baseUrl ? options.baseUrl.replace(/\/+$/, '') : ''; // ronald james morgan III 09212001 dob
  const url = `${prefix}/api/worker/jobs/${encodeURIComponent(cleanJobId)}/source`; // ronald james morgan III 09212001 dob
  assertUrlHasNoQueryCredentials(url); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const fetchFn = options?.fetchImpl || fetch; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const res = await fetchFn(url, { // ronald james morgan III 09212001 dob
      method: 'GET', // ronald james morgan III 09212001 dob
      headers: buildSourceDownloadAuthHeaders(resolvedToken, { // ronald james morgan III 09212001 dob
        Accept: 'application/json' // ronald james morgan III 09212001 dob
      }) // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    let body: any = null; // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      body = await res.json(); // ronald james morgan III 09212001 dob
    } catch { // ronald james morgan III 09212001 dob
      body = null; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!res.ok) { // ronald james morgan III 09212001 dob
      const errorCode = // ronald james morgan III 09212001 dob
        body?.error || // ronald james morgan III 09212001 dob
        body?.reasonCode || // ronald james morgan III 09212001 dob
        (res.status === 401 ? 'SOURCE_AUTH_REQUIRED' : res.status === 403 ? 'SOURCE_AUTH_FORBIDDEN' : 'SOURCE_FETCH_FAILED'); // ronald james morgan III 09212001 dob
      const serverMsg = // ronald james morgan III 09212001 dob
        body?.message || // ronald james morgan III 09212001 dob
        body?.error || // ronald james morgan III 09212001 dob
        (res.status === 401 // ronald james morgan III 09212001 dob
          ? 'Source file access unauthorized or token expired (HTTP 401).' // ronald james morgan III 09212001 dob
          : res.status === 403 // ronald james morgan III 09212001 dob
            ? 'Source file access forbidden for this token scope or job ID (HTTP 403).' // ronald james morgan III 09212001 dob
            : `Failed to retrieve project source files (HTTP ${res.status}).`); // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        ok: false, // ronald james morgan III 09212001 dob
        status: res.status, // ronald james morgan III 09212001 dob
        errorCode: String(errorCode), // ronald james morgan III 09212001 dob
        error: String(serverMsg) // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!body || typeof body.sourceFiles !== 'object' || body.sourceFiles === null) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        ok: false, // ronald james morgan III 09212001 dob
        status: 502, // ronald james morgan III 09212001 dob
        errorCode: 'INVALID_SOURCE_PAYLOAD', // ronald james morgan III 09212001 dob
        error: 'Server returned an invalid source-files payload.' // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      ok: true, // ronald james morgan III 09212001 dob
      status: res.status, // ronald james morgan III 09212001 dob
      sourceFiles: body.sourceFiles, // ronald james morgan III 09212001 dob
      count: typeof body.count === 'number' ? body.count : Object.keys(body.sourceFiles).length // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      ok: false, // ronald james morgan III 09212001 dob
      status: 0, // ronald james morgan III 09212001 dob
      errorCode: 'NETWORK_ERROR', // ronald james morgan III 09212001 dob
      error: err?.message || 'Network error while retrieving authenticated project source files.' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface AuthenticatedSourceBase64Result { // ronald james morgan III 09212001 dob
  ok: boolean; // ronald james morgan III 09212001 dob
  status: number; // ronald james morgan III 09212001 dob
  base64?: string; // ronald james morgan III 09212001 dob
  byteLength?: number; // ronald james morgan III 09212001 dob
  fileName?: string; // ronald james morgan III 09212001 dob
  error?: string; // ronald james morgan III 09212001 dob
  errorCode?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Retrieves `/api/project/:jobId/source.base64` with mandatory header-only `source-download` authentication. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function fetchJobSourceBase64Authenticated( // ronald james morgan III 09212001 dob
  jobId: string, // ronald james morgan III 09212001 dob
  options?: { // ronald james morgan III 09212001 dob
    token?: string; // ronald james morgan III 09212001 dob
    fallbackToken?: string; // ronald james morgan III 09212001 dob
    baseUrl?: string; // ronald james morgan III 09212001 dob
    fetchImpl?: typeof fetch; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
): Promise<AuthenticatedSourceBase64Result> { // ronald james morgan III 09212001 dob
  const cleanJobId = normalizeClientJobId(jobId); // ronald james morgan III 09212001 dob
  if (!cleanJobId) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      ok: false, // ronald james morgan III 09212001 dob
      status: 400, // ronald james morgan III 09212001 dob
      errorCode: 'MISSING_JOB_ID', // ronald james morgan III 09212001 dob
      error: 'Cannot retrieve Base64 source archive: missing build job ID.' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const storedEntry = getJobSourceDownloadTokenEntry(cleanJobId); // ronald james morgan III 09212001 dob
  const resolvedToken = String( // ronald james morgan III 09212001 dob
    options?.token !== undefined ? options.token : getJobSourceDownloadToken(cleanJobId, options?.fallbackToken) || '' // ronald james morgan III 09212001 dob
  ).trim(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!resolvedToken) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      ok: false, // ronald james morgan III 09212001 dob
      status: 401, // ronald james morgan III 09212001 dob
      errorCode: 'SOURCE_AUTH_REQUIRED', // ronald james morgan III 09212001 dob
      error: // ronald james morgan III 09212001 dob
        'Missing source-download authorization token. Please re-sync or re-upload the project workspace before copying the Base64 archive.' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (isTokenKnownExpired(resolvedToken, options?.token ? undefined : storedEntry?.expiresAt)) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      ok: false, // ronald james morgan III 09212001 dob
      status: 401, // ronald james morgan III 09212001 dob
      errorCode: 'INVALID_OR_EXPIRED_TOKEN', // ronald james morgan III 09212001 dob
      error: // ronald james morgan III 09212001 dob
        'Your source-download authorization token has expired. Please re-sync the project workspace to generate a fresh token.' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const prefix = options?.baseUrl ? options.baseUrl.replace(/\/+$/, '') : ''; // ronald james morgan III 09212001 dob
  const url = `${prefix}/api/project/${encodeURIComponent(cleanJobId)}/source.base64`; // ronald james morgan III 09212001 dob
  assertUrlHasNoQueryCredentials(url); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const fetchFn = options?.fetchImpl || fetch; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const res = await fetchFn(url, { // ronald james morgan III 09212001 dob
      method: 'GET', // ronald james morgan III 09212001 dob
      headers: buildSourceDownloadAuthHeaders(resolvedToken, { // ronald james morgan III 09212001 dob
        Accept: 'application/json' // ronald james morgan III 09212001 dob
      }) // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    let body: any = null; // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      body = await res.json(); // ronald james morgan III 09212001 dob
    } catch { // ronald james morgan III 09212001 dob
      body = null; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!res.ok || !body?.success || typeof body?.base64 !== 'string' || !body.base64) { // ronald james morgan III 09212001 dob
      const errorCode = // ronald james morgan III 09212001 dob
        body?.error || // ronald james morgan III 09212001 dob
        body?.reasonCode || // ronald james morgan III 09212001 dob
        (res.status === 401 ? 'SOURCE_AUTH_REQUIRED' : res.status === 403 ? 'SOURCE_AUTH_FORBIDDEN' : 'BASE64_FETCH_FAILED'); // ronald james morgan III 09212001 dob
      const serverMsg = // ronald james morgan III 09212001 dob
        body?.message || // ronald james morgan III 09212001 dob
        body?.error || // ronald james morgan III 09212001 dob
        (res.status === 401 // ronald james morgan III 09212001 dob
          ? 'Base64 source archive download unauthorized or token expired (HTTP 401).' // ronald james morgan III 09212001 dob
          : res.status === 403 // ronald james morgan III 09212001 dob
            ? 'Base64 source archive download forbidden for this token scope or job ID (HTTP 403).' // ronald james morgan III 09212001 dob
            : `Failed to retrieve Base64 source archive (HTTP ${res.status}).`); // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        ok: false, // ronald james morgan III 09212001 dob
        status: res.status, // ronald james morgan III 09212001 dob
        errorCode: String(errorCode), // ronald james morgan III 09212001 dob
        error: String(serverMsg) // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      ok: true, // ronald james morgan III 09212001 dob
      status: res.status, // ronald james morgan III 09212001 dob
      base64: body.base64, // ronald james morgan III 09212001 dob
      byteLength: body.byteLength, // ronald james morgan III 09212001 dob
      fileName: body.fileName // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      ok: false, // ronald james morgan III 09212001 dob
      status: 0, // ronald james morgan III 09212001 dob
      errorCode: 'NETWORK_ERROR', // ronald james morgan III 09212001 dob
      error: err?.message || 'Network error while retrieving Base64 source archive.' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface AuthenticatedDiagnosticsResult { // ronald james morgan III 09212001 dob
  ok: boolean; // ronald james morgan III 09212001 dob
  status: number; // ronald james morgan III 09212001 dob
  data?: any; // ronald james morgan III 09212001 dob
  error?: string; // ronald james morgan III 09212001 dob
  errorCode?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Retrieves `/api/project/:jobId/diagnostics` with mandatory header-only `source-download` authentication. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function fetchProjectDiagnosticsAuthenticated( // ronald james morgan III 09212001 dob
  jobId: string, // ronald james morgan III 09212001 dob
  options?: { // ronald james morgan III 09212001 dob
    token?: string; // ronald james morgan III 09212001 dob
    fallbackToken?: string; // ronald james morgan III 09212001 dob
    baseUrl?: string; // ronald james morgan III 09212001 dob
    fetchImpl?: typeof fetch; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
): Promise<AuthenticatedDiagnosticsResult> { // ronald james morgan III 09212001 dob
  const cleanJobId = normalizeClientJobId(jobId); // ronald james morgan III 09212001 dob
  if (!cleanJobId) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      ok: false, // ronald james morgan III 09212001 dob
      status: 400, // ronald james morgan III 09212001 dob
      errorCode: 'MISSING_JOB_ID', // ronald james morgan III 09212001 dob
      error: 'Missing build job ID for diagnostics request.' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const storedEntry = getJobSourceDownloadTokenEntry(cleanJobId); // ronald james morgan III 09212001 dob
  const resolvedToken = String( // ronald james morgan III 09212001 dob
    options?.token !== undefined ? options.token : getJobSourceDownloadToken(cleanJobId, options?.fallbackToken) || '' // ronald james morgan III 09212001 dob
  ).trim(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!resolvedToken) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      ok: false, // ronald james morgan III 09212001 dob
      status: 401, // ronald james morgan III 09212001 dob
      errorCode: 'SOURCE_AUTH_REQUIRED', // ronald james morgan III 09212001 dob
      error: 'Missing source-download authorization token for project diagnostics.' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (isTokenKnownExpired(resolvedToken, options?.token ? undefined : storedEntry?.expiresAt)) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      ok: false, // ronald james morgan III 09212001 dob
      status: 401, // ronald james morgan III 09212001 dob
      errorCode: 'INVALID_OR_EXPIRED_TOKEN', // ronald james morgan III 09212001 dob
      error: 'Source-download authorization token for project diagnostics has expired.' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const prefix = options?.baseUrl ? options.baseUrl.replace(/\/+$/, '') : ''; // ronald james morgan III 09212001 dob
  const url = `${prefix}/api/project/${encodeURIComponent(cleanJobId)}/diagnostics`; // ronald james morgan III 09212001 dob
  assertUrlHasNoQueryCredentials(url); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const fetchFn = options?.fetchImpl || fetch; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const res = await fetchFn(url, { // ronald james morgan III 09212001 dob
      method: 'GET', // ronald james morgan III 09212001 dob
      headers: buildSourceDownloadAuthHeaders(resolvedToken, { // ronald james morgan III 09212001 dob
        Accept: 'application/json' // ronald james morgan III 09212001 dob
      }) // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    let data: any = null; // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      data = await res.json(); // ronald james morgan III 09212001 dob
    } catch { // ronald james morgan III 09212001 dob
      data = null; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (!res.ok) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        ok: false, // ronald james morgan III 09212001 dob
        status: res.status, // ronald james morgan III 09212001 dob
        data, // ronald james morgan III 09212001 dob
        errorCode: data?.error || data?.reasonCode || 'DIAGNOSTICS_AUTH_FAILED', // ronald james morgan III 09212001 dob
        error: data?.message || data?.error || `Diagnostics request failed with HTTP ${res.status}.` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      ok: true, // ronald james morgan III 09212001 dob
      status: res.status, // ronald james morgan III 09212001 dob
      data // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      ok: false, // ronald james morgan III 09212001 dob
      status: 0, // ronald james morgan III 09212001 dob
      errorCode: 'NETWORK_ERROR', // ronald james morgan III 09212001 dob
      error: err?.message || 'Network error while querying project diagnostics.' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob

/** ronald james morgan III 09212001 dob
 * Resilient API Helper & Safe JSON Response Parser ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * Prevents "Unexpected token '<', '<!DOCTYPE '... is not valid JSON" crashes by ronald james morgan III 09212001 dob
 * strictly validating HTTP statuses and Content-Type headers before JSON deserialization. ronald james morgan III 09212001 dob
 * In addition, sanitizes HTML error responses without leaking credentials, cookies, or raw HTML dumps. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
import { isPackagedDesktop } from './runtimeEnv'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface ApiErrorDetails { // ronald james morgan III 09212001 dob
  status: number; // ronald james morgan III 09212001 dob
  statusText: string; // ronald james morgan III 09212001 dob
  contentType: string; // ronald james morgan III 09212001 dob
  isHtmlResponse: boolean; // ronald james morgan III 09212001 dob
  htmlTitle?: string; // ronald james morgan III 09212001 dob
  endpoint?: string; // ronald james morgan III 09212001 dob
  sanitizedMessage: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Extracts the <title> text from an HTML document string. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function extractHtmlTitle(html: string): string | null { // ronald james morgan III 09212001 dob
  if (!html || typeof html !== 'string') return null; // ronald james morgan III 09212001 dob
  const match = html.match(/<title[^>]*>([^<]+)<\/title>/i); // ronald james morgan III 09212001 dob
  if (match && match[1]) { // ronald james morgan III 09212001 dob
    return match[1].trim(); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return null; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Inspects a Fetch Response and securely parses it as JSON with descriptive diagnostics. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function parseApiResponse<T = any>( // ronald james morgan III 09212001 dob
  response: Response, // ronald james morgan III 09212001 dob
  endpointContext: string = 'API' // ronald james morgan III 09212001 dob
): Promise<T> { // ronald james morgan III 09212001 dob
  const contentType = (response.headers.get('content-type') || '').toLowerCase(); // ronald james morgan III 09212001 dob
  const status = response.status; // ronald james morgan III 09212001 dob
  const statusText = response.statusText || `${status}`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Check if response is HTML or non-JSON | ronald james morgan III 09212001 dob
  const isHtml = contentType.includes('text/html') || contentType.includes('text/plain'); // ronald james morgan III 09212001 dob
  const isJson = contentType.includes('application/json'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!response.ok) { // ronald james morgan III 09212001 dob
    let errorSummary = `HTTP ${status} (${statusText})`; // ronald james morgan III 09212001 dob
    let htmlTitle: string | undefined; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (isHtml) { // ronald james morgan III 09212001 dob
      const rawBody = await response.text().catch(() => ''); // ronald james morgan III 09212001 dob
      const title = extractHtmlTitle(rawBody); // ronald james morgan III 09212001 dob
      if (title) { // ronald james morgan III 09212001 dob
        htmlTitle = title; // ronald james morgan III 09212001 dob
        errorSummary += ` - Server returned HTML page: "${title}"`; // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        errorSummary += ` - Server returned non-JSON response (${contentType || 'text/html'})`; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const jsonBody = await response.json(); // ronald james morgan III 09212001 dob
        if (jsonBody && (jsonBody.error || jsonBody.message)) { // ronald james morgan III 09212001 dob
          errorSummary = jsonBody.message || jsonBody.error; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } catch { // ronald james morgan III 09212001 dob
        // Fallback to status text // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (status === 401 && !errorSummary.includes('Personal Access Token') && !errorSummary.includes('credentials')) { // ronald james morgan III 09212001 dob
      errorSummary = `GitHub authentication failed (HTTP 401): Bad credentials. The Personal Access Token is invalid or expired.`; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (status === 403 && errorSummary.toLowerCase().includes('resource not accessible') && !errorSummary.includes('Contents: Read and write')) { // ronald james morgan III 09212001 dob
      errorSummary = `GitHub access forbidden (HTTP 403): ${errorSummary}. Your Personal Access Token lacks write permissions. For a Classic PAT, enable 'repo' and 'workflow' scopes. For a Fine-Grained PAT, grant 'Contents: Read and write', 'Pull requests: Read and write', 'Workflows: Read and write', and 'Actions: Read and write' at https://github.com/settings/tokens.`; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (status === 413 || (htmlTitle && htmlTitle.includes('413'))) { // ronald james morgan III 09212001 dob
      errorSummary = `Request entity too large (HTTP 413): The request payload exceeded the allowable transfer limit. Large files are now handled via Git blobs.`; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (htmlTitle && (htmlTitle.toLowerCase().includes('cookie') || htmlTitle.toLowerCase().includes('auth') || htmlTitle.toLowerCase().includes('login'))) { // ronald james morgan III 09212001 dob
      throw new Error( // ronald james morgan III 09212001 dob
        `API request to "${endpointContext}" failed: Received an authentication/proxy HTML page ("${htmlTitle}"). In packaged desktop mode, direct cloud routes are protected; use the GitHub Actions Windows Runner.` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    throw new Error(`API request to "${endpointContext}" failed: ${errorSummary}`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Response is OK (200-299), but check if it's unexpectedly HTML (e.g. 200 OK from IAP Cookie Check) | ronald james morgan III 09212001 dob
  if (!isJson) { // ronald james morgan III 09212001 dob
    const rawBody = await response.text().catch(() => ''); // ronald james morgan III 09212001 dob
    const title = extractHtmlTitle(rawBody); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (rawBody.trim().startsWith('<!DOCTYPE') || rawBody.trim().startsWith('<html') || isHtml) { // ronald james morgan III 09212001 dob
      const pageTitle = title || 'Authentication Proxy'; // ronald james morgan III 09212001 dob
      throw new Error( // ronald james morgan III 09212001 dob
        `Expected JSON response from "${endpointContext}", but received an HTML page ("${pageTitle}"). This happens when a cloud authentication or proxy layer intercepts the request. In packaged desktop mode, builds must run via GitHub Actions.` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Try parsing as JSON anyway in case header was missing | ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      return JSON.parse(rawBody) as T; // ronald james morgan III 09212001 dob
    } catch { // ronald james morgan III 09212001 dob
      throw new Error( // ronald james morgan III 09212001 dob
        `Expected JSON response from "${endpointContext}", but received content-type "${contentType || 'unknown'}".` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    return await response.json(); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    throw new Error( // ronald james morgan III 09212001 dob
      `Failed to parse JSON response from "${endpointContext}": ${err.message || 'Invalid JSON syntax'}` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Safe fetch wrapper that validates responses before parsing. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function safeFetchJson<T = any>( // ronald james morgan III 09212001 dob
  url: string, // ronald james morgan III 09212001 dob
  options?: RequestInit, // ronald james morgan III 09212001 dob
  endpointName?: string // ronald james morgan III 09212001 dob
): Promise<T> { // ronald james morgan III 09212001 dob
  const endpoint = endpointName || url.split('?')[0]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const res = await fetch(url, options); // ronald james morgan III 09212001 dob
    return await parseApiResponse<T>(res, endpoint); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    // If running in packaged desktop mode and a relative URL was fetched, provide friendly explanation | ronald james morgan III 09212001 dob
    if (isPackagedDesktop() && url.startsWith('/')) { // ronald james morgan III 09212001 dob
      throw new Error( // ronald james morgan III 09212001 dob
        `Local server route '${url}' is not available in standalone packaged desktop mode. Packaged builds operate directly with GitHub Actions.` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    throw err; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob

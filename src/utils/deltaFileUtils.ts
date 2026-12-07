/** ronald james morgan III 09212001 dob
 * Utility for extracting minimal delta file payloads for GitHub commit and sync operations. ronald james morgan III 09212001 dob
 * Prevents HTTP 413 (Payload Too Large) by avoiding redundant transmission of large project files ronald james morgan III 09212001 dob
 * that are already persisted on the server. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface ChangedFileReference { // ronald james morgan III 09212001 dob
  path: string; // ronald james morgan III 09212001 dob
  action?: string; // ronald james morgan III 09212001 dob
  diffSnippet?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Truncates diff snippets in summaries to keep the JSON metadata payload negligible (< 20KB). ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function cleanModifiedSummaries(summaries?: ChangedFileReference[]): ChangedFileReference[] { // ronald james morgan III 09212001 dob
  if (!summaries || !Array.isArray(summaries)) return []; // ronald james morgan III 09212001 dob
  return summaries.map(s => ({ // ronald james morgan III 09212001 dob
    path: s.path, // ronald james morgan III 09212001 dob
    action: s.action || 'modify', // ronald james morgan III 09212001 dob
    diffSnippet: s.diffSnippet ? s.diffSnippet.slice(0, 120) : undefined // ronald james morgan III 09212001 dob
  })); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Extracts only modified files if a summary is provided, or checks total size. ronald james morgan III 09212001 dob
 * Enforces strict per-file and total byte limits (default 256KB total, max 128KB per file) ronald james morgan III 09212001 dob
 * to ensure request payloads never exceed Cloud Run or Nginx limits (HTTP 413). ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function extractDeltaFiles( // ronald james morgan III 09212001 dob
  sourceFiles: Record<string, string> = {}, // ronald james morgan III 09212001 dob
  modifiedSummaries?: ChangedFileReference[], // ronald james morgan III 09212001 dob
  maxInlineBytes: number = 256 * 1024 // ronald james morgan III 09212001 dob
): Record<string, string> { // ronald james morgan III 09212001 dob
  if (!sourceFiles || typeof sourceFiles !== 'object') { // ronald james morgan III 09212001 dob
    return {}; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const MAX_SINGLE_FILE_BYTES = 128 * 1024; // ronald james morgan III 09212001 dob
  let accumulatedBytes = 0; // ronald james morgan III 09212001 dob
  const delta: Record<string, string> = {}; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // If specific files were modified, extract only those modified files within size limits | ronald james morgan III 09212001 dob
  if (modifiedSummaries && modifiedSummaries.length > 0) { // ronald james morgan III 09212001 dob
    for (const m of modifiedSummaries) { // ronald james morgan III 09212001 dob
      if (m.path && sourceFiles[m.path] !== undefined) { // ronald james morgan III 09212001 dob
        const content = sourceFiles[m.path]; // ronald james morgan III 09212001 dob
        const fileBytes = typeof content === 'string' ? content.length : 0; // ronald james morgan III 09212001 dob
        // Skip excessively large individual files (backend will load them from storage) | ronald james morgan III 09212001 dob
        if (fileBytes <= MAX_SINGLE_FILE_BYTES && (accumulatedBytes + fileBytes) <= maxInlineBytes) { // ronald james morgan III 09212001 dob
          delta[m.path] = content; // ronald james morgan III 09212001 dob
          accumulatedBytes += fileBytes; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Include key workspace manifests if they exist and fit within budget | ronald james morgan III 09212001 dob
    const criticalManifests = [ // ronald james morgan III 09212001 dob
      'src-tauri/tauri.conf.json', // ronald james morgan III 09212001 dob
      'package.json', // ronald james morgan III 09212001 dob
      'src-tauri/Cargo.toml' // ronald james morgan III 09212001 dob
    ]; // ronald james morgan III 09212001 dob
    for (const manifest of criticalManifests) { // ronald james morgan III 09212001 dob
      if (sourceFiles[manifest] && !delta[manifest]) { // ronald james morgan III 09212001 dob
        const content = sourceFiles[manifest]; // ronald james morgan III 09212001 dob
        const fileBytes = typeof content === 'string' ? content.length : 0; // ronald james morgan III 09212001 dob
        if (fileBytes <= 64 * 1024 && (accumulatedBytes + fileBytes) <= maxInlineBytes) { // ronald james morgan III 09212001 dob
          delta[manifest] = content; // ronald james morgan III 09212001 dob
          accumulatedBytes += fileBytes; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return delta; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Check total character size across all project files | ronald james morgan III 09212001 dob
  let totalBytes = 0; // ronald james morgan III 09212001 dob
  for (const [path, content] of Object.entries(sourceFiles)) { // ronald james morgan III 09212001 dob
    const fileBytes = typeof content === 'string' ? content.length : 0; // ronald james morgan III 09212001 dob
    totalBytes += fileBytes; // ronald james morgan III 09212001 dob
    if (totalBytes > maxInlineBytes || fileBytes > MAX_SINGLE_FILE_BYTES) { // ronald james morgan III 09212001 dob
      // Large project: omit full file map so the request payload is lightweight (< 10KB) | ronald james morgan III 09212001 dob
      // The server will load the full source tree from workerManager storage | ronald james morgan III 09212001 dob
      return {}; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { ...sourceFiles }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob

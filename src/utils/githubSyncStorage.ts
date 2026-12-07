/** ronald james morgan III 09212001 dob
 * Persistent storage manager for GitHub repository synchronization state. ronald james morgan III 09212001 dob
 * Maintains the association between projects, repositories, pull requests, ronald james morgan III 09212001 dob
 * branches, and commit SHAs across browser reloads and build job attempts. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface PersistedSyncRecord { // ronald james morgan III 09212001 dob
  owner: string; // ronald james morgan III 09212001 dob
  repo: string; // ronald james morgan III 09212001 dob
  projectName: string; // ronald james morgan III 09212001 dob
  jobId: string; // ronald james morgan III 09212001 dob
  branch: string; // ronald james morgan III 09212001 dob
  commitSha: string; // ronald james morgan III 09212001 dob
  pullRequestNumber?: number; // ronald james morgan III 09212001 dob
  pullRequestUrl?: string; // ronald james morgan III 09212001 dob
  pullRequestHeadSha?: string; // ronald james morgan III 09212001 dob
  pullRequestTitle?: string; // ronald james morgan III 09212001 dob
  baseBranch?: string; // ronald james morgan III 09212001 dob
  lastSyncTimestamp: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
const STORAGE_PREFIX = 'ueb_github_sync_'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function getStorageKey(owner: string, repo: string, projectName: string): string { // ronald james morgan III 09212001 dob
  const cleanOwner = (owner || '').trim().toLowerCase(); // ronald james morgan III 09212001 dob
  const cleanRepo = (repo || '').trim().toLowerCase(); // ronald james morgan III 09212001 dob
  const cleanProject = (projectName || '').trim().toLowerCase().replace(/\s+/g, '-'); // ronald james morgan III 09212001 dob
  return `${STORAGE_PREFIX}${cleanOwner}_${cleanRepo}_${cleanProject}`; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function getJobStorageKey(owner: string, repo: string, jobId: string): string { // ronald james morgan III 09212001 dob
  const cleanOwner = (owner || '').trim().toLowerCase(); // ronald james morgan III 09212001 dob
  const cleanRepo = (repo || '').trim().toLowerCase(); // ronald james morgan III 09212001 dob
  const cleanJobId = (jobId || '').trim().toLowerCase(); // ronald james morgan III 09212001 dob
  return `${STORAGE_PREFIX}${cleanOwner}_${cleanRepo}_job_${cleanJobId}`; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function savePersistedSyncRecord(record: PersistedSyncRecord): void { // ronald james morgan III 09212001 dob
  if (typeof window === 'undefined' || !window.localStorage) return; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    // 1. Primary key by owner + repo + projectName | ronald james morgan III 09212001 dob
    const key = getStorageKey(record.owner, record.repo, record.projectName); // ronald james morgan III 09212001 dob
    const serialized = JSON.stringify(record); // ronald james morgan III 09212001 dob
    localStorage.setItem(key, serialized); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 2. Specific key by owner + repo + jobId | ronald james morgan III 09212001 dob
    if (record.jobId) { // ronald james morgan III 09212001 dob
      const jobKey = getJobStorageKey(record.owner, record.repo, record.jobId); // ronald james morgan III 09212001 dob
      localStorage.setItem(jobKey, serialized); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 3. Project name specific index | ronald james morgan III 09212001 dob
    const projKey = `${STORAGE_PREFIX}proj_${record.projectName.trim().toLowerCase().replace(/\s+/g, '-')}`; // ronald james morgan III 09212001 dob
    localStorage.setItem(projKey, serialized); // ronald james morgan III 09212001 dob
  } catch (err) { // ronald james morgan III 09212001 dob
    console.warn('[SyncStorage] Failed to save sync record to localStorage:', err); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function loadPersistedSyncRecord( // ronald james morgan III 09212001 dob
  owner: string, // ronald james morgan III 09212001 dob
  repo: string, // ronald james morgan III 09212001 dob
  projectName?: string, // ronald james morgan III 09212001 dob
  jobId?: string // ronald james morgan III 09212001 dob
): PersistedSyncRecord | null { // ronald james morgan III 09212001 dob
  if (typeof window === 'undefined' || !window.localStorage) return null; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const targetProjectClean = projectName ? projectName.trim().toLowerCase().replace(/\s+/g, '-') : ''; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 1. If jobId is provided, ONLY match and return a record that matches this exact jobId! | ronald james morgan III 09212001 dob
    // Never fall back to another job's record when querying for a specific job. | ronald james morgan III 09212001 dob
    if (owner && repo && jobId) { // ronald james morgan III 09212001 dob
      const jobKey = getJobStorageKey(owner, repo, jobId); // ronald james morgan III 09212001 dob
      const data = localStorage.getItem(jobKey); // ronald james morgan III 09212001 dob
      if (data) { // ronald james morgan III 09212001 dob
        const record: PersistedSyncRecord = JSON.parse(data); // ronald james morgan III 09212001 dob
        if (record.jobId === jobId) { // ronald james morgan III 09212001 dob
          if (!targetProjectClean || record.projectName.trim().toLowerCase().replace(/\s+/g, '-') === targetProjectClean) { // ronald james morgan III 09212001 dob
            return record; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      // Specific jobId was requested and not found for that job -> return null | ronald james morgan III 09212001 dob
      return null; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 2. If jobId is NOT provided, look up by exact owner + repo + projectName | ronald james morgan III 09212001 dob
    if (owner && repo && projectName) { // ronald james morgan III 09212001 dob
      const key = getStorageKey(owner, repo, projectName); // ronald james morgan III 09212001 dob
      const data = localStorage.getItem(key); // ronald james morgan III 09212001 dob
      if (data) { // ronald james morgan III 09212001 dob
        const record: PersistedSyncRecord = JSON.parse(data); // ronald james morgan III 09212001 dob
        if (record.projectName.trim().toLowerCase().replace(/\s+/g, '-') === targetProjectClean) { // ronald james morgan III 09212001 dob
          return record; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // IMPORTANT: NEVER return an unrelated project's or job's sync record! | ronald james morgan III 09212001 dob
    return null; // ronald james morgan III 09212001 dob
  } catch (err) { // ronald james morgan III 09212001 dob
    console.warn('[SyncStorage] Failed to load sync record from localStorage:', err); // ronald james morgan III 09212001 dob
    return null; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function clearPersistedSyncRecord(owner: string, repo: string, projectName?: string, jobId?: string): void { // ronald james morgan III 09212001 dob
  if (typeof window === 'undefined' || !window.localStorage) return; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    if (owner && repo && projectName) { // ronald james morgan III 09212001 dob
      localStorage.removeItem(getStorageKey(owner, repo, projectName)); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (owner && repo && jobId) { // ronald james morgan III 09212001 dob
      localStorage.removeItem(getJobStorageKey(owner, repo, jobId)); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (projectName) { // ronald james morgan III 09212001 dob
      localStorage.removeItem(`${STORAGE_PREFIX}proj_${projectName.trim().toLowerCase().replace(/\s+/g, '-')}`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } catch (err) { // ronald james morgan III 09212001 dob
    console.warn('[SyncStorage] Failed to clear sync record:', err); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob

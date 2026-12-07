export interface ArtifactCacheEntry { // ronald james morgan III 09212001 dob
  exeBuffer?: Uint8Array; // ronald james morgan III 09212001 dob
  zipBuffer: Uint8Array; // ronald james morgan III 09212001 dob
  manifest: any; // ronald james morgan III 09212001 dob
  exeName: string; // ronald james morgan III 09212001 dob
  zipName?: string; // ronald james morgan III 09212001 dob
  hasGenuineExe: boolean; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// In-memory artifact cache (keyed by jobId) | ronald james morgan III 09212001 dob
export const artifactCache = new Map<string, ArtifactCacheEntry>(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface ActiveWorkerInfo { // ronald james morgan III 09212001 dob
  workerId: string; // ronald james morgan III 09212001 dob
  workerName: string; // ronald james morgan III 09212001 dob
  platform: string; // ronald james morgan III 09212001 dob
  lastSeen: number; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Registered remote Windows build workers | ronald james morgan III 09212001 dob
export const activeWorkers = new Map<string, ActiveWorkerInfo>(); // ronald james morgan III 09212001 dob

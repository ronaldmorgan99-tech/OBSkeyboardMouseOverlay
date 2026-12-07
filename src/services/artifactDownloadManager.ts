/** ronald james morgan III 09212001 dob
 * Artifact Download State Machine & Concurrency Manager ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * Provides thread-safe, decoupled state management for artifact downloads: ronald james morgan III 09212001 dob
 * 1. Independent download state machine ('idle' | 'preparing' | 'downloading' | 'completed' | 'failed' | 'cancelled') ronald james morgan III 09212001 dob
 * 2. Immutable request snapshotting to guarantee background polling/auto-refresh ronald james morgan III 09212001 dob
 *    cannot overwrite, cancel, switch, or invalidate active download sessions. ronald james morgan III 09212001 dob
 * 3. Polling Concurrency Guards to prevent stale or out-of-order refresh responses. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
import { useSyncExternalStore, useCallback } from 'react'; // ronald james morgan III 09212001 dob
import { BuildJob } from '../types/build'; // ronald james morgan III 09212001 dob
import {  // ronald james morgan III 09212001 dob
  ArtifactType,  // ronald james morgan III 09212001 dob
  DownloadArtifactOptions,  // ronald james morgan III 09212001 dob
  ArtifactDownloadResult,  // ronald james morgan III 09212001 dob
  downloadBuildArtifact  // ronald james morgan III 09212001 dob
} from './desktopArtifactDownloader'; // ronald james morgan III 09212001 dob
import { isPackagedDesktop } from '../utils/runtimeEnv'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export type DownloadStatus =  // ronald james morgan III 09212001 dob
  | 'idle'  // ronald james morgan III 09212001 dob
  | 'preparing'  // ronald james morgan III 09212001 dob
  | 'downloading'  // ronald james morgan III 09212001 dob
  | 'completed'  // ronald james morgan III 09212001 dob
  | 'failed'  // ronald james morgan III 09212001 dob
  | 'cancelled'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface DownloadArtifactRequest { // ronald james morgan III 09212001 dob
  job?: BuildJob; // ronald james morgan III 09212001 dob
  jobId: string; // ronald james morgan III 09212001 dob
  projectName: string; // ronald james morgan III 09212001 dob
  artifactType: ArtifactType; // ronald james morgan III 09212001 dob
  customDownloadUrl?: string; // ronald james morgan III 09212001 dob
  customFilename?: string; // ronald james morgan III 09212001 dob
  customArtifactId?: number | string; // ronald james morgan III 09212001 dob
  workflowRunId?: number | string; // ronald james morgan III 09212001 dob
  owner?: string; // ronald james morgan III 09212001 dob
  repo?: string; // ronald james morgan III 09212001 dob
  token?: string; // ronald james morgan III 09212001 dob
  existingBuffer?: ArrayBuffer | Uint8Array; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface DownloadSessionSnapshot { // ronald james morgan III 09212001 dob
  sessionId: string; // ronald james morgan III 09212001 dob
  jobId: string; // ronald james morgan III 09212001 dob
  projectName: string; // ronald james morgan III 09212001 dob
  artifactType: ArtifactType; // ronald james morgan III 09212001 dob
  status: DownloadStatus; // ronald james morgan III 09212001 dob
  filename: string; // ronald james morgan III 09212001 dob
  customDownloadUrl?: string; // ronald james morgan III 09212001 dob
  customArtifactId?: number | string; // ronald james morgan III 09212001 dob
  workflowRunId?: number | string; // ronald james morgan III 09212001 dob
  owner?: string; // ronald james morgan III 09212001 dob
  repo?: string; // ronald james morgan III 09212001 dob
  hasBuffer: boolean; // ronald james morgan III 09212001 dob
  startedAt: number; // ronald james morgan III 09212001 dob
  completedAt?: number; // ronald james morgan III 09212001 dob
  progressMessage?: string; // ronald james morgan III 09212001 dob
  progress?: number; // ronald james morgan III 09212001 dob
  savePath?: string; // ronald james morgan III 09212001 dob
  bytesDownloaded?: number; // ronald james morgan III 09212001 dob
  sha256?: string; // ronald james morgan III 09212001 dob
  outerZipSha256?: string; // ronald james morgan III 09212001 dob
  innerZipSha256?: string; // ronald james morgan III 09212001 dob
  exeSha256?: string; // ronald james morgan III 09212001 dob
  containedExeName?: string; // ronald james morgan III 09212001 dob
  innerZipName?: string; // ronald james morgan III 09212001 dob
  peValid?: boolean; // ronald james morgan III 09212001 dob
  isDoubleZip?: boolean; // ronald james morgan III 09212001 dob
  error?: string; // ronald james morgan III 09212001 dob
  diagnostics?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
type DownloadListener = (session: DownloadSessionSnapshot | null) => void; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Global Thread-Safe Download Coordinator ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export class ArtifactDownloadManager { // ronald james morgan III 09212001 dob
  private activeSessions: Map<string, DownloadSessionSnapshot> = new Map(); // ronald james morgan III 09212001 dob
  private listeners: Set<DownloadListener> = new Set(); // ronald james morgan III 09212001 dob
  private inFlightPromises: Map<string, Promise<ArtifactDownloadResult>> = new Map(); // ronald james morgan III 09212001 dob
  private abortControllers: Map<string, AbortController> = new Map(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  /** ronald james morgan III 09212001 dob
   * Generates a unique session identifier ronald james morgan III 09212001 dob
   */ // ronald james morgan III 09212001 dob
  private generateSessionId(): string { // ronald james morgan III 09212001 dob
    return `dl-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  /** ronald james morgan III 09212001 dob
   * Subscribes a listener to download session changes (globally or filtered by jobId) ronald james morgan III 09212001 dob
   */ // ronald james morgan III 09212001 dob
  public subscribe( // ronald james morgan III 09212001 dob
    jobIdOrListener: string | DownloadListener, // ronald james morgan III 09212001 dob
    maybeListener?: DownloadListener // ronald james morgan III 09212001 dob
  ): () => void { // ronald james morgan III 09212001 dob
    let targetJobId: string | undefined; // ronald james morgan III 09212001 dob
    let actualListener: DownloadListener; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (typeof jobIdOrListener === 'string') { // ronald james morgan III 09212001 dob
      targetJobId = jobIdOrListener; // ronald james morgan III 09212001 dob
      actualListener = maybeListener!; // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      actualListener = jobIdOrListener; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (typeof actualListener !== 'function') { // ronald james morgan III 09212001 dob
      return () => {}; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const filterWrapper: DownloadListener = (session) => { // ronald james morgan III 09212001 dob
      if (targetJobId && session && session.jobId !== targetJobId) { // ronald james morgan III 09212001 dob
        return; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      actualListener(session); // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    this.listeners.add(filterWrapper); // ronald james morgan III 09212001 dob
    return () => { // ronald james morgan III 09212001 dob
      this.listeners.delete(filterWrapper); // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  /** ronald james morgan III 09212001 dob
   * Emits state update to all subscribers ronald james morgan III 09212001 dob
   */ // ronald james morgan III 09212001 dob
  private notify(session: DownloadSessionSnapshot | null): void { // ronald james morgan III 09212001 dob
    this.listeners.forEach((listener) => { // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        listener(session); // ronald james morgan III 09212001 dob
      } catch (err) { // ronald james morgan III 09212001 dob
        console.error('[ArtifactDownloadManager] Listener notification error:', err); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  /** ronald james morgan III 09212001 dob
   * Checks if an active download is in progress for a given jobId and optionally artifactType ronald james morgan III 09212001 dob
   */ // ronald james morgan III 09212001 dob
  public isDownloadActive(jobId?: string, artifactType?: ArtifactType): boolean { // ronald james morgan III 09212001 dob
    if (!jobId) { // ronald james morgan III 09212001 dob
      return Array.from(this.activeSessions.values()).some( // ronald james morgan III 09212001 dob
        (s) => s.status === 'preparing' || s.status === 'downloading' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    const session = this.activeSessions.get(jobId); // ronald james morgan III 09212001 dob
    if (!session) return false; // ronald james morgan III 09212001 dob
    const isRunning = session.status === 'preparing' || session.status === 'downloading'; // ronald james morgan III 09212001 dob
    if (artifactType) { // ronald james morgan III 09212001 dob
      return isRunning && session.artifactType === artifactType; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return isRunning; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  /** ronald james morgan III 09212001 dob
   * Alias for isDownloadActive ronald james morgan III 09212001 dob
   */ // ronald james morgan III 09212001 dob
  public isDownloading(jobId?: string, artifactType?: ArtifactType): boolean { // ronald james morgan III 09212001 dob
    return this.isDownloadActive(jobId, artifactType); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  /** ronald james morgan III 09212001 dob
   * Retrieves active session snapshot for a jobId ronald james morgan III 09212001 dob
   */ // ronald james morgan III 09212001 dob
  public getActiveSession(jobId?: string): DownloadSessionSnapshot | null { // ronald james morgan III 09212001 dob
    if (!jobId) { // ronald james morgan III 09212001 dob
      const all = Array.from(this.activeSessions.values()); // ronald james morgan III 09212001 dob
      return all[all.length - 1] || null; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return this.activeSessions.get(jobId) || null; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  /** ronald james morgan III 09212001 dob
   * Alias for getActiveSession ronald james morgan III 09212001 dob
   */ // ronald james morgan III 09212001 dob
  public getSession(jobId?: string): DownloadSessionSnapshot | null { // ronald james morgan III 09212001 dob
    return this.getActiveSession(jobId); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  /** ronald james morgan III 09212001 dob
   * Updates progress message for active download ronald james morgan III 09212001 dob
   */ // ronald james morgan III 09212001 dob
  public updateProgress(jobId: string, message: string, progress?: number): void { // ronald james morgan III 09212001 dob
    const session = this.activeSessions.get(jobId); // ronald james morgan III 09212001 dob
    if (!session) return; // ronald james morgan III 09212001 dob
    const updated: DownloadSessionSnapshot = { // ronald james morgan III 09212001 dob
      ...session, // ronald james morgan III 09212001 dob
      progressMessage: message, // ronald james morgan III 09212001 dob
      progress: progress !== undefined ? progress : session.progress // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
    this.activeSessions.set(jobId, updated); // ronald james morgan III 09212001 dob
    this.notify(updated); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  /** ronald james morgan III 09212001 dob
   * Cancels active download for a jobId ronald james morgan III 09212001 dob
   */ // ronald james morgan III 09212001 dob
  public cancelDownload(jobId: string): void { // ronald james morgan III 09212001 dob
    const controller = this.abortControllers.get(jobId); // ronald james morgan III 09212001 dob
    if (controller) { // ronald james morgan III 09212001 dob
      controller.abort(); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    const session = this.activeSessions.get(jobId); // ronald james morgan III 09212001 dob
    if (session && (session.status === 'preparing' || session.status === 'downloading')) { // ronald james morgan III 09212001 dob
      const cancelled: DownloadSessionSnapshot = { // ronald james morgan III 09212001 dob
        ...session, // ronald james morgan III 09212001 dob
        status: 'cancelled', // ronald james morgan III 09212001 dob
        completedAt: Date.now(), // ronald james morgan III 09212001 dob
        progressMessage: 'Download cancelled.' // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
      this.activeSessions.set(jobId, cancelled); // ronald james morgan III 09212001 dob
      this.notify(cancelled); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  /** ronald james morgan III 09212001 dob
   * Initiates a verified download operation with an immutable frozen snapshot. ronald james morgan III 09212001 dob
   * Background polling or automatic refresh cannot cancel, switch, or mutate this session. ronald james morgan III 09212001 dob
   */ // ronald james morgan III 09212001 dob
  public async startDownload( // ronald james morgan III 09212001 dob
    request: DownloadArtifactRequest, // ronald james morgan III 09212001 dob
    customRunner?: ( // ronald james morgan III 09212001 dob
      options: DownloadArtifactOptions, // ronald james morgan III 09212001 dob
      signal: AbortSignal // ronald james morgan III 09212001 dob
    ) => Promise<ArtifactDownloadResult> // ronald james morgan III 09212001 dob
  ): Promise<ArtifactDownloadResult> { // ronald james morgan III 09212001 dob
    const { jobId, artifactType, projectName } = request; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // If an identical download is already actively executing, return existing promise | ronald james morgan III 09212001 dob
    const inFlightKey = `${jobId}:${artifactType}`; // ronald james morgan III 09212001 dob
    if (this.inFlightPromises.has(inFlightKey)) { // ronald james morgan III 09212001 dob
      console.log(`[ArtifactDownloadManager] Reusing active in-flight download promise for ${inFlightKey}`); // ronald james morgan III 09212001 dob
      return this.inFlightPromises.get(inFlightKey)!; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const sessionId = this.generateSessionId(); // ronald james morgan III 09212001 dob
    const startedAt = Date.now(); // ronald james morgan III 09212001 dob
    const abortController = new AbortController(); // ronald james morgan III 09212001 dob
    this.abortControllers.set(jobId, abortController); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Deep clone buffer if provided to freeze binary snapshot | ronald james morgan III 09212001 dob
    let frozenBuffer: ArrayBuffer | Uint8Array | undefined; // ronald james morgan III 09212001 dob
    if (request.existingBuffer) { // ronald james morgan III 09212001 dob
      if (request.existingBuffer instanceof ArrayBuffer) { // ronald james morgan III 09212001 dob
        frozenBuffer = request.existingBuffer.slice(0); // ronald james morgan III 09212001 dob
      } else if (ArrayBuffer.isView(request.existingBuffer)) { // ronald james morgan III 09212001 dob
        frozenBuffer = new Uint8Array( // ronald james morgan III 09212001 dob
          request.existingBuffer.buffer.slice( // ronald james morgan III 09212001 dob
            request.existingBuffer.byteOffset, // ronald james morgan III 09212001 dob
            request.existingBuffer.byteOffset + request.existingBuffer.byteLength // ronald james morgan III 09212001 dob
          ) // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Freeze complete options snapshot | ronald james morgan III 09212001 dob
    const frozenOptions: DownloadArtifactOptions = { // ronald james morgan III 09212001 dob
      job: request.job, // ronald james morgan III 09212001 dob
      jobId: request.jobId, // ronald james morgan III 09212001 dob
      projectName: request.projectName, // ronald james morgan III 09212001 dob
      artifactType: request.artifactType, // ronald james morgan III 09212001 dob
      customDownloadUrl: request.customDownloadUrl, // ronald james morgan III 09212001 dob
      customFilename: request.customFilename, // ronald james morgan III 09212001 dob
      customArtifactId: request.customArtifactId, // ronald james morgan III 09212001 dob
      workflowRunId: request.workflowRunId, // ronald james morgan III 09212001 dob
      owner: request.owner, // ronald james morgan III 09212001 dob
      repo: request.repo, // ronald james morgan III 09212001 dob
      token: request.token, // ronald james morgan III 09212001 dob
      existingBuffer: frozenBuffer // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const initialSession: DownloadSessionSnapshot = { // ronald james morgan III 09212001 dob
      sessionId, // ronald james morgan III 09212001 dob
      jobId, // ronald james morgan III 09212001 dob
      projectName, // ronald james morgan III 09212001 dob
      artifactType, // ronald james morgan III 09212001 dob
      status: 'preparing', // ronald james morgan III 09212001 dob
      filename: request.customFilename || `${projectName}-${artifactType}`, // ronald james morgan III 09212001 dob
      customDownloadUrl: request.customDownloadUrl, // ronald james morgan III 09212001 dob
      customArtifactId: request.customArtifactId, // ronald james morgan III 09212001 dob
      workflowRunId: request.workflowRunId, // ronald james morgan III 09212001 dob
      owner: request.owner, // ronald james morgan III 09212001 dob
      repo: request.repo, // ronald james morgan III 09212001 dob
      hasBuffer: Boolean(frozenBuffer), // ronald james morgan III 09212001 dob
      startedAt, // ronald james morgan III 09212001 dob
      progressMessage: 'Preparing download request...' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    this.activeSessions.set(jobId, initialSession); // ronald james morgan III 09212001 dob
    this.notify(initialSession); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const downloadPromise = (async (): Promise<ArtifactDownloadResult> => { // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        // Transition to downloading | ronald james morgan III 09212001 dob
        const downloadingSession: DownloadSessionSnapshot = { // ronald james morgan III 09212001 dob
          ...initialSession, // ronald james morgan III 09212001 dob
          status: 'downloading', // ronald james morgan III 09212001 dob
          progressMessage:  // ronald james morgan III 09212001 dob
            artifactType === 'exe' // ronald james morgan III 09212001 dob
              ? 'Downloading and verifying Windows executable...' // ronald james morgan III 09212001 dob
              : artifactType === 'release-zip' // ronald james morgan III 09212001 dob
              ? 'Downloading and verifying release ZIP package...' // ronald james morgan III 09212001 dob
              : 'Downloading project build package...' // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
        this.activeSessions.set(jobId, downloadingSession); // ronald james morgan III 09212001 dob
        this.notify(downloadingSession); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // Execute download using immutable snapshot | ronald james morgan III 09212001 dob
        const result = customRunner // ronald james morgan III 09212001 dob
          ? await customRunner(frozenOptions, abortController.signal) // ronald james morgan III 09212001 dob
          : await downloadBuildArtifact(frozenOptions); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const completedAt = Date.now(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        if (result.cancelled || abortController.signal.aborted) { // ronald james morgan III 09212001 dob
          const cancelledSession: DownloadSessionSnapshot = { // ronald james morgan III 09212001 dob
            ...downloadingSession, // ronald james morgan III 09212001 dob
            status: 'cancelled', // ronald james morgan III 09212001 dob
            completedAt, // ronald james morgan III 09212001 dob
            progressMessage: 'Download cancelled by user.' // ronald james morgan III 09212001 dob
          }; // ronald james morgan III 09212001 dob
          this.activeSessions.set(jobId, cancelledSession); // ronald james morgan III 09212001 dob
          this.notify(cancelledSession); // ronald james morgan III 09212001 dob
          return { ...result, cancelled: true }; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        if (!result.success) { // ronald james morgan III 09212001 dob
          const failedSession: DownloadSessionSnapshot = { // ronald james morgan III 09212001 dob
            ...downloadingSession, // ronald james morgan III 09212001 dob
            status: 'failed', // ronald james morgan III 09212001 dob
            completedAt, // ronald james morgan III 09212001 dob
            error: result.error || 'Failed to download artifact.', // ronald james morgan III 09212001 dob
            diagnostics: result.diagnostics, // ronald james morgan III 09212001 dob
            progressMessage: undefined // ronald james morgan III 09212001 dob
          }; // ronald james morgan III 09212001 dob
          this.activeSessions.set(jobId, failedSession); // ronald james morgan III 09212001 dob
          this.notify(failedSession); // ronald james morgan III 09212001 dob
          return result; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const successMessage = result.savePath // ronald james morgan III 09212001 dob
          ? `Successfully saved to: ${result.savePath}` // ronald james morgan III 09212001 dob
          : `Downloaded successfully (${result.filename})`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const completedSession: DownloadSessionSnapshot = { // ronald james morgan III 09212001 dob
          ...downloadingSession, // ronald james morgan III 09212001 dob
          status: 'completed', // ronald james morgan III 09212001 dob
          completedAt, // ronald james morgan III 09212001 dob
          filename: result.filename, // ronald james morgan III 09212001 dob
          savePath: result.savePath, // ronald james morgan III 09212001 dob
          bytesDownloaded: result.bytesDownloaded, // ronald james morgan III 09212001 dob
          sha256: result.sha256, // ronald james morgan III 09212001 dob
          outerZipSha256: result.outerZipSha256 || result.sha256, // ronald james morgan III 09212001 dob
          innerZipSha256: result.innerZipSha256, // ronald james morgan III 09212001 dob
          exeSha256: result.exeSha256, // ronald james morgan III 09212001 dob
          containedExeName: result.containedExeName, // ronald james morgan III 09212001 dob
          innerZipName: result.innerZipName, // ronald james morgan III 09212001 dob
          peValid: result.peValid, // ronald james morgan III 09212001 dob
          isDoubleZip: result.isDoubleZip, // ronald james morgan III 09212001 dob
          progressMessage: successMessage, // ronald james morgan III 09212001 dob
          error: undefined, // ronald james morgan III 09212001 dob
          diagnostics: undefined // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        this.activeSessions.set(jobId, completedSession); // ronald james morgan III 09212001 dob
        this.notify(completedSession); // ronald james morgan III 09212001 dob
        return result; // ronald james morgan III 09212001 dob
      } catch (err: any) { // ronald james morgan III 09212001 dob
        console.error('[ArtifactDownloadManager] Error during download execution:', err); // ronald james morgan III 09212001 dob
        const completedAt = Date.now(); // ronald james morgan III 09212001 dob
        const failedSession: DownloadSessionSnapshot = { // ronald james morgan III 09212001 dob
          ...initialSession, // ronald james morgan III 09212001 dob
          status: 'failed', // ronald james morgan III 09212001 dob
          completedAt, // ronald james morgan III 09212001 dob
          error: err.message || 'Unexpected download failure.', // ronald james morgan III 09212001 dob
          progressMessage: undefined // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
        this.activeSessions.set(jobId, failedSession); // ronald james morgan III 09212001 dob
        this.notify(failedSession); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          success: false, // ronald james morgan III 09212001 dob
          runtime: isPackagedDesktop() ? 'packaged-tauri' : 'browser-web', // ronald james morgan III 09212001 dob
          transport: 'browser-fetch', // ronald james morgan III 09212001 dob
          filename: request.customFilename || `${projectName}-${artifactType}`, // ronald james morgan III 09212001 dob
          error: err.message || 'Unexpected download failure.' // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } finally { // ronald james morgan III 09212001 dob
        this.abortControllers.delete(jobId); // ronald james morgan III 09212001 dob
        this.inFlightPromises.delete(inFlightKey); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    })(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    this.inFlightPromises.set(inFlightKey, downloadPromise); // ronald james morgan III 09212001 dob
    return downloadPromise; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  /** ronald james morgan III 09212001 dob
   * Resets or clears a session state ronald james morgan III 09212001 dob
   */ // ronald james morgan III 09212001 dob
  public clearSession(jobId?: string): void { // ronald james morgan III 09212001 dob
    if (jobId) { // ronald james morgan III 09212001 dob
      this.activeSessions.delete(jobId); // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      this.activeSessions.clear(); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    this.notify(null); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Global Singleton Instance | ronald james morgan III 09212001 dob
export const artifactDownloadManager = new ArtifactDownloadManager(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Concurrency guard for background polling and manual refresh requests. ronald james morgan III 09212001 dob
 * Discards outdated or stale network responses. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export class PollingConcurrencyGuard { // ronald james morgan III 09212001 dob
  private latestSeqId: number = 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  /** ronald james morgan III 09212001 dob
   * Starts a new poll request and returns its unique sequence ID ronald james morgan III 09212001 dob
   */ // ronald james morgan III 09212001 dob
  public startRequest(): number { // ronald james morgan III 09212001 dob
    this.latestSeqId += 1; // ronald james morgan III 09212001 dob
    return this.latestSeqId; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  /** ronald james morgan III 09212001 dob
   * Validates whether a response corresponds to the latest issued request ronald james morgan III 09212001 dob
   */ // ronald james morgan III 09212001 dob
  public isLatest(seqId: number): boolean { // ronald james morgan III 09212001 dob
    return seqId === this.latestSeqId; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  /** ronald james morgan III 09212001 dob
   * Retrieves the current sequence ID ronald james morgan III 09212001 dob
   */ // ronald james morgan III 09212001 dob
  public getCurrentSeq(): number { // ronald james morgan III 09212001 dob
    return this.latestSeqId; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  /** ronald james morgan III 09212001 dob
   * Resets sequence counter ronald james morgan III 09212001 dob
   */ // ronald james morgan III 09212001 dob
  public reset(): void { // ronald james morgan III 09212001 dob
    this.latestSeqId = 0; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * React Hook: Binds component lifecycle to decoupled download state machine ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function useArtifactDownload(jobId?: string) { // ronald james morgan III 09212001 dob
  const subscribe = useCallback( // ronald james morgan III 09212001 dob
    (onStoreChange: () => void) => // ronald james morgan III 09212001 dob
      artifactDownloadManager.subscribe((updatedSession) => { // ronald james morgan III 09212001 dob
        if (!jobId || !updatedSession || updatedSession.jobId === jobId) { // ronald james morgan III 09212001 dob
          onStoreChange(); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }), // ronald james morgan III 09212001 dob
    [jobId] // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const getSnapshot = useCallback( // ronald james morgan III 09212001 dob
    () => artifactDownloadManager.getActiveSession(jobId), // ronald james morgan III 09212001 dob
    [jobId] // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const session = useSyncExternalStore(subscribe, getSnapshot, getSnapshot); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const isDownloading = Boolean( // ronald james morgan III 09212001 dob
    session && (session.status === 'preparing' || session.status === 'downloading') // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const startDownload = useCallback( // ronald james morgan III 09212001 dob
    async (request: DownloadArtifactRequest): Promise<ArtifactDownloadResult> => { // ronald james morgan III 09212001 dob
      return artifactDownloadManager.startDownload(request); // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    [] // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const clearSession = useCallback(() => { // ronald james morgan III 09212001 dob
    artifactDownloadManager.clearSession(jobId); // ronald james morgan III 09212001 dob
  }, [jobId]); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    session, // ronald james morgan III 09212001 dob
    status: session?.status || 'idle', // ronald james morgan III 09212001 dob
    isDownloading, // ronald james morgan III 09212001 dob
    progressMessage: session?.progressMessage || null, // ronald james morgan III 09212001 dob
    error: session?.error || null, // ronald james morgan III 09212001 dob
    diagnostics: session?.diagnostics || null, // ronald james morgan III 09212001 dob
    savePath: session?.savePath || null, // ronald james morgan III 09212001 dob
    sha256: session?.sha256 || null, // ronald james morgan III 09212001 dob
    startDownload, // ronald james morgan III 09212001 dob
    clearSession // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob

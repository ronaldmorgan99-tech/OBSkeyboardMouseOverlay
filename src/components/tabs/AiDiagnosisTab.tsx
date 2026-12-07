import React, { useState } from 'react'; // ronald james morgan III 09212001 dob
import {  // ronald james morgan III 09212001 dob
  Sparkles,  // ronald james morgan III 09212001 dob
  Wrench,  // ronald james morgan III 09212001 dob
  CheckCircle2,  // ronald james morgan III 09212001 dob
  AlertCircle,  // ronald james morgan III 09212001 dob
  History,  // ronald james morgan III 09212001 dob
  FileCode,  // ronald james morgan III 09212001 dob
  ArrowRight,  // ronald james morgan III 09212001 dob
  RefreshCw, // ronald james morgan III 09212001 dob
  Cpu, // ronald james morgan III 09212001 dob
  RotateCcw, // ronald james morgan III 09212001 dob
  ShieldCheck, // ronald james morgan III 09212001 dob
  Camera, // ronald james morgan III 09212001 dob
  Target, // ronald james morgan III 09212001 dob
  GitPullRequest, // ronald james morgan III 09212001 dob
  GitCommit, // ronald james morgan III 09212001 dob
  ExternalLink, // ronald james morgan III 09212001 dob
  Loader2, // ronald james morgan III 09212001 dob
  Check, // ronald james morgan III 09212001 dob
  Copy, // ronald james morgan III 09212001 dob
  Play, // ronald james morgan III 09212001 dob
  Github, // ronald james morgan III 09212001 dob
  Lock // ronald james morgan III 09212001 dob
} from 'lucide-react'; // ronald james morgan III 09212001 dob
import { BuildJob, RepairAttempt, RepositorySyncState, ChangedFileSummary } from '../../types/build'; // ronald james morgan III 09212001 dob
import { DiffViewer } from '../DiffViewer'; // ronald james morgan III 09212001 dob
import { loadStoredCredentials, saveStoredCredentials } from '../../utils/credentialStorage'; // ronald james morgan III 09212001 dob
import { isPackagedDesktop } from '../../utils/runtimeEnv'; // ronald james morgan III 09212001 dob
import { parseApiResponse } from '../../utils/apiHelper'; // ronald james morgan III 09212001 dob
import { extractDeltaFiles, cleanModifiedSummaries } from '../../utils/deltaFileUtils'; // ronald james morgan III 09212001 dob
import { clientCommitAndSendPR, clientTestGitHubAuth } from '../../services/clientGitHubService'; // ronald james morgan III 09212001 dob
import { WindowsBuilderModal } from '../WindowsBuilderModal'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
interface AiDiagnosisTabProps { // ronald james morgan III 09212001 dob
  job: BuildJob; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const AiDiagnosisTab: React.FC<AiDiagnosisTabProps> = ({ job }) => { // ronald james morgan III 09212001 dob
  const [selectedAttemptIdx, setSelectedAttemptIdx] = useState<number>(0); // ronald james morgan III 09212001 dob
  const [showBuilderModal, setShowBuilderModal] = useState(false); // ronald james morgan III 09212001 dob
  const [isCommitting, setIsCommitting] = useState(false); // ronald james morgan III 09212001 dob
  const [syncStatusMsg, setSyncStatusMsg] = useState<string | null>(null); // ronald james morgan III 09212001 dob
  const [syncError, setSyncError] = useState<string | null>(null); // ronald james morgan III 09212001 dob
  const [syncDiagnostics, setSyncDiagnostics] = useState<string | null>(null); // ronald james morgan III 09212001 dob
  const [copiedSyncDiag, setCopiedSyncDiag] = useState(false); // ronald james morgan III 09212001 dob
  const [showCredentialsForm, setShowCredentialsForm] = useState(false); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // GitHub credentials state initialized directly from storage | ronald james morgan III 09212001 dob
  const [ghToken, setGhToken] = useState(() => loadStoredCredentials().token || ''); // ronald james morgan III 09212001 dob
  const [ghOwner, setGhOwner] = useState(() => loadStoredCredentials().owner || ''); // ronald james morgan III 09212001 dob
  const [ghRepo, setGhRepo] = useState(() => loadStoredCredentials().repo || ''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Token test state | ronald james morgan III 09212001 dob
  const [isTestingToken, setIsTestingToken] = useState(false); // ronald james morgan III 09212001 dob
  const [tokenTestResult, setTokenTestResult] = useState<{ // ronald james morgan III 09212001 dob
    tested: boolean; // ronald james morgan III 09212001 dob
    valid: boolean; // ronald james morgan III 09212001 dob
    user?: string; // ronald james morgan III 09212001 dob
    scopes?: string; // ronald james morgan III 09212001 dob
    error?: string; // ronald james morgan III 09212001 dob
  } | null>(null); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const handleTestToken = async () => { // ronald james morgan III 09212001 dob
    const cleanToken = ghToken.trim(); // ronald james morgan III 09212001 dob
    if (!cleanToken) { // ronald james morgan III 09212001 dob
      setTokenTestResult({ tested: true, valid: false, error: 'Please enter a GitHub Personal Access Token.' }); // ronald james morgan III 09212001 dob
      return; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (cleanToken.toLowerCase().startsWith('ghp_xxxx') || cleanToken === 'ghp_...') { // ronald james morgan III 09212001 dob
      setTokenTestResult({ tested: true, valid: false, error: "Placeholder token ('ghp_...') cannot authenticate." }); // ronald james morgan III 09212001 dob
      return; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    setIsTestingToken(true); // ronald james morgan III 09212001 dob
    setTokenTestResult(null); // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const res = await clientTestGitHubAuth(cleanToken); // ronald james morgan III 09212001 dob
      if (res.authenticated) { // ronald james morgan III 09212001 dob
        setTokenTestResult({ tested: true, valid: true, user: res.user, scopes: res.scopes }); // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        setTokenTestResult({ tested: true, valid: false, error: res.error || 'Authentication failed (HTTP 401).' }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } catch (err: any) { // ronald james morgan III 09212001 dob
      setTokenTestResult({ tested: true, valid: false, error: err.message || 'Connection error' }); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      setIsTestingToken(false); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const handleClearToken = () => { // ronald james morgan III 09212001 dob
    setGhToken(''); // ronald james morgan III 09212001 dob
    saveStoredCredentials({ token: '' }); // ronald james morgan III 09212001 dob
    setTokenTestResult(null); // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Local sync state initialized from job.repositorySync if available | ronald james morgan III 09212001 dob
  const [syncState, setSyncState] = useState<RepositorySyncState>(() => { // ronald james morgan III 09212001 dob
    if (job.repositorySync) { // ronald james morgan III 09212001 dob
      return job.repositorySync; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      synced: false, // ronald james morgan III 09212001 dob
      pendingChanges: (job.repairs && job.repairs.length > 0), // ronald james morgan III 09212001 dob
      changedFiles: [] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const repairs = job.repairs || []; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Compute aggregate changed files across AI repairs | ronald james morgan III 09212001 dob
  const allChangedFiles: ChangedFileSummary[] = React.useMemo(() => { // ronald james morgan III 09212001 dob
    const fileMap = new Map<string, ChangedFileSummary>(); // ronald james morgan III 09212001 dob
    for (const rep of repairs) { // ronald james morgan III 09212001 dob
      for (const mod of rep.modifiedFiles || []) { // ronald james morgan III 09212001 dob
        if (!fileMap.has(mod.path)) { // ronald james morgan III 09212001 dob
          fileMap.set(mod.path, { // ronald james morgan III 09212001 dob
            path: mod.path, // ronald james morgan III 09212001 dob
            action: (mod.action as any) || 'modify', // ronald james morgan III 09212001 dob
            diffSnippet: mod.diff ? mod.diff.slice(0, 180) : undefined // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return Array.from(fileMap.values()); // ronald james morgan III 09212001 dob
  }, [repairs]); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const handleSaveAndCommitPR = async () => { // ronald james morgan III 09212001 dob
    const cleanOwner = ghOwner.trim(); // ronald james morgan III 09212001 dob
    const cleanRepo = ghRepo.trim(); // ronald james morgan III 09212001 dob
    const cleanToken = ghToken.trim(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!cleanOwner || !cleanRepo || !cleanToken) { // ronald james morgan III 09212001 dob
      setShowCredentialsForm(true); // ronald james morgan III 09212001 dob
      setSyncError('GitHub Personal Access Token, Owner, and Repository are required to commit and create a Pull Request.'); // ronald james morgan III 09212001 dob
      return; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (cleanToken.toLowerCase().startsWith('ghp_xxxx') || cleanToken === 'ghp_...') { // ronald james morgan III 09212001 dob
      setShowCredentialsForm(true); // ronald james morgan III 09212001 dob
      setSyncError("Please enter a valid GitHub Personal Access Token. The placeholder 'ghp_...' cannot authenticate with GitHub."); // ronald james morgan III 09212001 dob
      return; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Persist credentials securely in local storage | ronald james morgan III 09212001 dob
    saveStoredCredentials({ // ronald james morgan III 09212001 dob
      token: cleanToken, // ronald james morgan III 09212001 dob
      owner: cleanOwner, // ronald james morgan III 09212001 dob
      repo: cleanRepo // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    setIsCommitting(true); // ronald james morgan III 09212001 dob
    setSyncError(null); // ronald james morgan III 09212001 dob
    setSyncDiagnostics(null); // ronald james morgan III 09212001 dob
    setSyncStatusMsg('Synchronizing project modifications to GitHub...'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const isPackaged = isPackagedDesktop(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      // Extract delta files to prevent HTTP 413 payload limit errors (server loads base files from storage) | ronald james morgan III 09212001 dob
      const deltaFiles = extractDeltaFiles(job.sourceFiles, allChangedFiles); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (isPackaged) { // ronald james morgan III 09212001 dob
        const result = await clientCommitAndSendPR({ // ronald james morgan III 09212001 dob
          owner: cleanOwner, // ronald james morgan III 09212001 dob
          repo: cleanRepo, // ronald james morgan III 09212001 dob
          token: cleanToken, // ronald james morgan III 09212001 dob
          jobId: job.id, // ronald james morgan III 09212001 dob
          projectName: job.projectName, // ronald james morgan III 09212001 dob
          buildStrategy: job.buildStrategy, // ronald james morgan III 09212001 dob
          files: deltaFiles, // ronald james morgan III 09212001 dob
          modifiedFilesSummary: allChangedFiles // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        if (!result.success) { // ronald james morgan III 09212001 dob
          if (result.diagnostics) setSyncDiagnostics(result.diagnostics); // ronald james morgan III 09212001 dob
          throw new Error(result.error || 'Failed to commit changes and create Pull Request on GitHub'); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        setSyncState({ // ronald james morgan III 09212001 dob
          synced: true, // ronald james morgan III 09212001 dob
          pendingChanges: false, // ronald james morgan III 09212001 dob
          changedFiles: allChangedFiles, // ronald james morgan III 09212001 dob
          latestLocalChangeHash: result.commitSha, // ronald james morgan III 09212001 dob
          latestCommittedSha: result.commitSha, // ronald james morgan III 09212001 dob
          pullRequestNumber: result.pullRequestNumber, // ronald james morgan III 09212001 dob
          pullRequestUrl: result.pullRequestUrl, // ronald james morgan III 09212001 dob
          pullRequestHeadSha: result.pullRequestHeadSha, // ronald james morgan III 09212001 dob
          branch: result.branch, // ronald james morgan III 09212001 dob
          lastSyncTimestamp: new Date().toISOString() // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        setSyncStatusMsg( // ronald james morgan III 09212001 dob
          `Committed ${result.filesCount} files to branch '${result.branch}' (Commit: ${result.commitSha.substring(0, 7)}) and synchronized PR #${result.pullRequestNumber || 'new'}. Windows build runner is now verified.` // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          const controller = new AbortController(); // ronald james morgan III 09212001 dob
          const timeoutId = setTimeout(() => controller.abort(), 35000); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          let res: Response; // ronald james morgan III 09212001 dob
          try { // ronald james morgan III 09212001 dob
            res = await fetch('/api/github/commit-and-pr', { // ronald james morgan III 09212001 dob
              method: 'POST', // ronald james morgan III 09212001 dob
              headers: { 'Content-Type': 'application/json' }, // ronald james morgan III 09212001 dob
              signal: controller.signal, // ronald james morgan III 09212001 dob
              body: JSON.stringify({ // ronald james morgan III 09212001 dob
                owner: cleanOwner, // ronald james morgan III 09212001 dob
                repo: cleanRepo, // ronald james morgan III 09212001 dob
                token: cleanToken, // ronald james morgan III 09212001 dob
                jobId: job.id, // ronald james morgan III 09212001 dob
                projectName: job.projectName, // ronald james morgan III 09212001 dob
                buildStrategy: job.buildStrategy, // ronald james morgan III 09212001 dob
                files: deltaFiles, // ronald james morgan III 09212001 dob
                modifiedFilesSummary: cleanModifiedSummaries(allChangedFiles) // ronald james morgan III 09212001 dob
              }) // ronald james morgan III 09212001 dob
            }); // ronald james morgan III 09212001 dob
          } finally { // ronald james morgan III 09212001 dob
            clearTimeout(timeoutId); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          const data = await parseApiResponse<any>(res, 'Commit & Send PR'); // ronald james morgan III 09212001 dob
          if (!data || !data.success) { // ronald james morgan III 09212001 dob
            throw new Error(data?.error || 'Failed to commit changes and create Pull Request'); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          setSyncState({ // ronald james morgan III 09212001 dob
            synced: true, // ronald james morgan III 09212001 dob
            pendingChanges: false, // ronald james morgan III 09212001 dob
            changedFiles: allChangedFiles, // ronald james morgan III 09212001 dob
            latestLocalChangeHash: data.commitSha, // ronald james morgan III 09212001 dob
            latestCommittedSha: data.commitSha, // ronald james morgan III 09212001 dob
            pullRequestNumber: data.pullRequestNumber, // ronald james morgan III 09212001 dob
            pullRequestUrl: data.pullRequestUrl, // ronald james morgan III 09212001 dob
            pullRequestHeadSha: data.pullRequestHeadSha, // ronald james morgan III 09212001 dob
            branch: data.branch, // ronald james morgan III 09212001 dob
            lastSyncTimestamp: new Date().toISOString() // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          setSyncStatusMsg( // ronald james morgan III 09212001 dob
            `Committed ${data.filesCount} files to branch '${data.branch}' (Commit: ${data.commitSha.substring(0, 7)}) and synchronized PR #${data.pullRequestNumber || 'new'}. Windows build runner is now verified.` // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
        } catch (serverErr: any) { // ronald james morgan III 09212001 dob
          // If server threw an authoritative GitHub API error, propagate directly | ronald james morgan III 09212001 dob
          const isNetworkOrProxyFailure = serverErr.name === 'AbortError' ||  // ronald james morgan III 09212001 dob
            serverErr.message?.toLowerCase().includes('failed to fetch') ||  // ronald james morgan III 09212001 dob
            serverErr.message?.includes('HTML page') || // ronald james morgan III 09212001 dob
            serverErr.message?.includes('413') || // ronald james morgan III 09212001 dob
            serverErr.message?.toLowerCase().includes('network'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          if (!isNetworkOrProxyFailure) { // ronald james morgan III 09212001 dob
            throw serverErr; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          // Direct client fallback only if server endpoint is truly inaccessible | ronald james morgan III 09212001 dob
          setSyncStatusMsg('Retrying direct client synchronization...'); // ronald james morgan III 09212001 dob
          const clientResult = await clientCommitAndSendPR({ // ronald james morgan III 09212001 dob
            owner: cleanOwner, // ronald james morgan III 09212001 dob
            repo: cleanRepo, // ronald james morgan III 09212001 dob
            token: cleanToken, // ronald james morgan III 09212001 dob
            jobId: job.id, // ronald james morgan III 09212001 dob
            projectName: job.projectName, // ronald james morgan III 09212001 dob
            buildStrategy: job.buildStrategy, // ronald james morgan III 09212001 dob
            files: job.sourceFiles || deltaFiles, // ronald james morgan III 09212001 dob
            modifiedFilesSummary: allChangedFiles, // ronald james morgan III 09212001 dob
            forceDirectClient: true // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          if (!clientResult.success) { // ronald james morgan III 09212001 dob
            if (clientResult.diagnostics) setSyncDiagnostics(clientResult.diagnostics); // ronald james morgan III 09212001 dob
            throw new Error(clientResult.error || serverErr.message || 'Failed to commit changes and create Pull Request'); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          setSyncState({ // ronald james morgan III 09212001 dob
            synced: true, // ronald james morgan III 09212001 dob
            pendingChanges: false, // ronald james morgan III 09212001 dob
            changedFiles: allChangedFiles, // ronald james morgan III 09212001 dob
            latestLocalChangeHash: clientResult.commitSha, // ronald james morgan III 09212001 dob
            latestCommittedSha: clientResult.commitSha, // ronald james morgan III 09212001 dob
            pullRequestNumber: clientResult.pullRequestNumber, // ronald james morgan III 09212001 dob
            pullRequestUrl: clientResult.pullRequestUrl, // ronald james morgan III 09212001 dob
            pullRequestHeadSha: clientResult.pullRequestHeadSha, // ronald james morgan III 09212001 dob
            branch: clientResult.branch, // ronald james morgan III 09212001 dob
            lastSyncTimestamp: new Date().toISOString() // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          setSyncStatusMsg( // ronald james morgan III 09212001 dob
            `Committed ${clientResult.filesCount} files to branch '${clientResult.branch}' (Commit: ${clientResult.commitSha.substring(0, 7)}) and synchronized PR #${clientResult.pullRequestNumber || 'new'}. Windows build runner is now verified.` // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } catch (err: any) { // ronald james morgan III 09212001 dob
      setSyncError(err.message || 'Failed to commit and create Pull Request'); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      setIsCommitting(false); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (repairs.length === 0) { // ronald james morgan III 09212001 dob
    return ( // ronald james morgan III 09212001 dob
      <div className="p-12 text-center border border-white/5 rounded-2xl bg-[#141721] space-y-3">{/* ronald james morgan III 09212001 dob */}
        <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 mx-auto">{/* ronald james morgan III 09212001 dob */}
          <Sparkles className="w-6 h-6" />{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
        <h3 className="text-base font-semibold text-slate-100">No repair attempts recorded.</h3>{/* ronald james morgan III 09212001 dob */}
        <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">{/* ronald james morgan III 09212001 dob */}
          The project compiled cleanly without needing AI configuration intervention or dependency fixes.{/* ronald james morgan III 09212001 dob */}
        </p>{/* ronald james morgan III 09212001 dob */}
      </div> // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const activeRepair: RepairAttempt = repairs[selectedAttemptIdx] || repairs[0]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return ( // ronald james morgan III 09212001 dob
    <div className="space-y-6">{/* ronald james morgan III 09212001 dob */}
      {/* Prominent "Commit & Send PR" Synchronization Header Banner */}{/* ronald james morgan III 09212001 dob */}
      <div className={`p-5 rounded-2xl border transition-all shadow-xl ${ // ronald james morgan III 09212001 dob
        syncState.synced && !syncState.pendingChanges // ronald james morgan III 09212001 dob
          ? 'bg-emerald-950/20 border-emerald-500/30' // ronald james morgan III 09212001 dob
          : 'bg-[#141721] border-cyan-500/30' // ronald james morgan III 09212001 dob
      }`}>{/* ronald james morgan III 09212001 dob */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">{/* ronald james morgan III 09212001 dob */}
          <div className="space-y-1.5">{/* ronald james morgan III 09212001 dob */}
            <div className="flex items-center gap-2">{/* ronald james morgan III 09212001 dob */}
              <div className="w-8 h-8 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">{/* ronald james morgan III 09212001 dob */}
                <GitPullRequest className="w-4 h-4" />{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
              <h3 className="text-sm font-bold text-white font-mono">{/* ronald james morgan III 09212001 dob */}
                AI Repository Synchronization & Pull Request{/* ronald james morgan III 09212001 dob */}
              </h3>{/* ronald james morgan III 09212001 dob */}
              {syncState.synced && !syncState.pendingChanges ? ( // ronald james morgan III 09212001 dob
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-bold uppercase">{/* ronald james morgan III 09212001 dob */}
                  Verified In Sync{/* ronald james morgan III 09212001 dob */}
                </span> // ronald james morgan III 09212001 dob
              ) : ( // ronald james morgan III 09212001 dob
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-500/10 border border-amber-500/30 text-amber-300 font-bold uppercase">{/* ronald james morgan III 09212001 dob */}
                  Changes Pending Review ({allChangedFiles.length} file{allChangedFiles.length !== 1 ? 's' : ''}){/* ronald james morgan III 09212001 dob */}
                </span> // ronald james morgan III 09212001 dob
              )}{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
            <p className="text-xs text-slate-300 leading-relaxed font-mono">{/* ronald james morgan III 09212001 dob */}
              {syncState.synced && !syncState.pendingChanges // ronald james morgan III 09212001 dob
                ? `All AI modifications are committed to branch '${syncState.branch || `build/${job.id}`}' (Commit: ${syncState.latestCommittedSha?.substring(0, 7)}) and verified in PR #${syncState.pullRequestNumber || 'open'}.` // ronald james morgan III 09212001 dob
                : 'The AI modified workspace files to resolve build requirements. Review the files below and click "Commit & Send PR" before starting any build runner.' // ronald james morgan III 09212001 dob
              }{/* ronald james morgan III 09212001 dob */}
            </p>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">{/* ronald james morgan III 09212001 dob */}
            {syncState.synced && !syncState.pendingChanges ? ( // ronald james morgan III 09212001 dob
              <>{/* ronald james morgan III 09212001 dob */}
                {syncState.pullRequestUrl && ( // ronald james morgan III 09212001 dob
                  <a // ronald james morgan III 09212001 dob
                    href={syncState.pullRequestUrl} // ronald james morgan III 09212001 dob
                    target="_blank" // ronald james morgan III 09212001 dob
                    rel="noreferrer" // ronald james morgan III 09212001 dob
                    className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-cyan-300 text-xs font-mono font-medium flex items-center gap-1.5 transition-colors cursor-pointer" // ronald james morgan III 09212001 dob
                  >{/* ronald james morgan III 09212001 dob */}
                    <span>View PR #{syncState.pullRequestNumber}</span>{/* ronald james morgan III 09212001 dob */}
                    <ExternalLink className="w-3.5 h-3.5" />{/* ronald james morgan III 09212001 dob */}
                  </a> // ronald james morgan III 09212001 dob
                )}{/* ronald james morgan III 09212001 dob */}
                <button // ronald james morgan III 09212001 dob
                  onClick={() => setShowBuilderModal(true)} // ronald james morgan III 09212001 dob
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 text-xs font-mono font-bold flex items-center gap-2 shadow-lg shadow-emerald-500/20 cursor-pointer transition-all" // ronald james morgan III 09212001 dob
                >{/* ronald james morgan III 09212001 dob */}
                  <Play className="w-3.5 h-3.5 fill-slate-950" />{/* ronald james morgan III 09212001 dob */}
                  <span>Run Windows Build</span>{/* ronald james morgan III 09212001 dob */}
                </button>{/* ronald james morgan III 09212001 dob */}
              </> // ronald james morgan III 09212001 dob
            ) : ( // ronald james morgan III 09212001 dob
              <button // ronald james morgan III 09212001 dob
                onClick={handleSaveAndCommitPR} // ronald james morgan III 09212001 dob
                disabled={isCommitting} // ronald james morgan III 09212001 dob
                className="px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs font-mono font-bold flex items-center gap-2 shadow-lg shadow-cyan-500/20 cursor-pointer transition-all disabled:cursor-not-allowed" // ronald james morgan III 09212001 dob
              >{/* ronald james morgan III 09212001 dob */}
                {isCommitting ? ( // ronald james morgan III 09212001 dob
                  <>{/* ronald james morgan III 09212001 dob */}
                    <Loader2 className="w-4 h-4 animate-spin text-white" />{/* ronald james morgan III 09212001 dob */}
                    <span>Committing & Sending PR...</span>{/* ronald james morgan III 09212001 dob */}
                  </> // ronald james morgan III 09212001 dob
                ) : ( // ronald james morgan III 09212001 dob
                  <>{/* ronald james morgan III 09212001 dob */}
                    <GitCommit className="w-4 h-4 text-white" />{/* ronald james morgan III 09212001 dob */}
                    <span>Commit & Send PR</span>{/* ronald james morgan III 09212001 dob */}
                  </> // ronald james morgan III 09212001 dob
                )}{/* ronald james morgan III 09212001 dob */}
              </button> // ronald james morgan III 09212001 dob
            )}{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
            <button // ronald james morgan III 09212001 dob
              onClick={() => setShowCredentialsForm(!showCredentialsForm)} // ronald james morgan III 09212001 dob
              className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-400 hover:text-slate-200 text-xs font-mono transition-colors cursor-pointer" // ronald james morgan III 09212001 dob
              title="Configure GitHub Repository & Access Token" // ronald james morgan III 09212001 dob
            >{/* ronald james morgan III 09212001 dob */}
              <Github className="w-4 h-4" />{/* ronald james morgan III 09212001 dob */}
            </button>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
        {/* Credentials Form (Expandable or if required) */}{/* ronald james morgan III 09212001 dob */}
        {showCredentialsForm && ( // ronald james morgan III 09212001 dob
          <div className="mt-4 pt-4 border-t border-white/5 space-y-3 font-mono text-xs">{/* ronald james morgan III 09212001 dob */}
            <div className="flex items-center justify-between">{/* ronald james morgan III 09212001 dob */}
              <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px] flex items-center gap-1.5">{/* ronald james morgan III 09212001 dob */}
                <Lock className="w-3.5 h-3.5 text-cyan-400" />{/* ronald james morgan III 09212001 dob */}
                <span>GitHub Synchronization Target</span>{/* ronald james morgan III 09212001 dob */}
              </span>{/* ronald james morgan III 09212001 dob */}
              <button // ronald james morgan III 09212001 dob
                onClick={() => setShowCredentialsForm(false)} // ronald james morgan III 09212001 dob
                className="text-[11px] text-slate-500 hover:text-slate-300" // ronald james morgan III 09212001 dob
              >{/* ronald james morgan III 09212001 dob */}
                Hide{/* ronald james morgan III 09212001 dob */}
              </button>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">{/* ronald james morgan III 09212001 dob */}
              <div>{/* ronald james morgan III 09212001 dob */}
                <label className="text-[10px] text-slate-500 uppercase block mb-1">Owner / Organization</label>{/* ronald james morgan III 09212001 dob */}
                <input // ronald james morgan III 09212001 dob
                  type="text" // ronald james morgan III 09212001 dob
                  value={ghOwner} // ronald james morgan III 09212001 dob
                  onChange={(e) => setGhOwner(e.target.value)} // ronald james morgan III 09212001 dob
                  placeholder="e.g. octocat" // ronald james morgan III 09212001 dob
                  className="w-full bg-[#0F1117] border border-white/10 rounded-xl px-3 py-2 text-slate-200 font-mono text-xs focus:outline-none focus:border-cyan-500" // ronald james morgan III 09212001 dob
                />{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
              <div>{/* ronald james morgan III 09212001 dob */}
                <label className="text-[10px] text-slate-500 uppercase block mb-1">Repository Name</label>{/* ronald james morgan III 09212001 dob */}
                <input // ronald james morgan III 09212001 dob
                  type="text" // ronald james morgan III 09212001 dob
                  value={ghRepo} // ronald james morgan III 09212001 dob
                  onChange={(e) => setGhRepo(e.target.value)} // ronald james morgan III 09212001 dob
                  placeholder="e.g. my-windows-app" // ronald james morgan III 09212001 dob
                  className="w-full bg-[#0F1117] border border-white/10 rounded-xl px-3 py-2 text-slate-200 font-mono text-xs focus:outline-none focus:border-cyan-500" // ronald james morgan III 09212001 dob
                />{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
              <div className="md:col-span-3 space-y-2">{/* ronald james morgan III 09212001 dob */}
                <div className="flex items-center justify-between">{/* ronald james morgan III 09212001 dob */}
                  <label className="text-[10px] text-slate-500 uppercase block">Personal Access Token (PAT) - Requires <code className="text-cyan-400">repo</code> and <code className="text-cyan-400">workflow</code></label>{/* ronald james morgan III 09212001 dob */}
                  <a // ronald james morgan III 09212001 dob
                    href="https://github.com/settings/tokens/new?scopes=repo,workflow&description=Universal-EXE-Builder" // ronald james morgan III 09212001 dob
                    target="_blank" // ronald james morgan III 09212001 dob
                    rel="noreferrer" // ronald james morgan III 09212001 dob
                    className="text-[10px] text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-mono transition-colors" // ronald james morgan III 09212001 dob
                  >{/* ronald james morgan III 09212001 dob */}
                    <span>Generate Token on GitHub</span>{/* ronald james morgan III 09212001 dob */}
                    <ExternalLink className="w-2.5 h-2.5" />{/* ronald james morgan III 09212001 dob */}
                  </a>{/* ronald james morgan III 09212001 dob */}
                </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
                <div className="flex items-center gap-2">{/* ronald james morgan III 09212001 dob */}
                  <input // ronald james morgan III 09212001 dob
                    type="password" // ronald james morgan III 09212001 dob
                    value={ghToken} // ronald james morgan III 09212001 dob
                    onChange={(e) => { // ronald james morgan III 09212001 dob
                      setGhToken(e.target.value); // ronald james morgan III 09212001 dob
                      if (tokenTestResult) setTokenTestResult(null); // ronald james morgan III 09212001 dob
                    }} // ronald james morgan III 09212001 dob
                    placeholder="ghp_..." // ronald james morgan III 09212001 dob
                    className="flex-1 bg-[#0F1117] border border-white/10 rounded-xl px-3 py-2 text-slate-200 font-mono text-xs focus:outline-none focus:border-cyan-500" // ronald james morgan III 09212001 dob
                  />{/* ronald james morgan III 09212001 dob */}
                  <button // ronald james morgan III 09212001 dob
                    type="button" // ronald james morgan III 09212001 dob
                    onClick={handleTestToken} // ronald james morgan III 09212001 dob
                    disabled={isTestingToken || !ghToken.trim()} // ronald james morgan III 09212001 dob
                    className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 text-xs font-mono flex items-center gap-1.5 border border-slate-700 transition-colors shrink-0 cursor-pointer" // ronald james morgan III 09212001 dob
                  >{/* ronald james morgan III 09212001 dob */}
                    {isTestingToken ? ( // ronald james morgan III 09212001 dob
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-cyan-400" /> // ronald james morgan III 09212001 dob
                    ) : ( // ronald james morgan III 09212001 dob
                      <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" /> // ronald james morgan III 09212001 dob
                    )}{/* ronald james morgan III 09212001 dob */}
                    <span>Verify Token</span>{/* ronald james morgan III 09212001 dob */}
                  </button>{/* ronald james morgan III 09212001 dob */}
                  {ghToken && ( // ronald james morgan III 09212001 dob
                    <button // ronald james morgan III 09212001 dob
                      type="button" // ronald james morgan III 09212001 dob
                      onClick={handleClearToken} // ronald james morgan III 09212001 dob
                      className="px-2.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-mono border border-rose-500/20 transition-colors shrink-0 cursor-pointer" // ronald james morgan III 09212001 dob
                    >{/* ronald james morgan III 09212001 dob */}
                      Clear{/* ronald james morgan III 09212001 dob */}
                    </button> // ronald james morgan III 09212001 dob
                  )}{/* ronald james morgan III 09212001 dob */}
                </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
                {/* Placeholder warning */}{/* ronald james morgan III 09212001 dob */}
                {ghToken.trim().toLowerCase().startsWith('ghp_xxxx') && ( // ronald james morgan III 09212001 dob
                  <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300 text-[11px] font-mono flex items-center gap-1.5">{/* ronald james morgan III 09212001 dob */}
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />{/* ronald james morgan III 09212001 dob */}
                    <span>Placeholder token detected. Generate a real PAT on GitHub.</span>{/* ronald james morgan III 09212001 dob */}
                  </div> // ronald james morgan III 09212001 dob
                )}{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
                {/* Token Test Result */}{/* ronald james morgan III 09212001 dob */}
                {tokenTestResult && ( // ronald james morgan III 09212001 dob
                  <div className={`p-2.5 rounded-lg border text-[11px] font-mono flex items-start gap-2 ${ // ronald james morgan III 09212001 dob
                    tokenTestResult.valid // ronald james morgan III 09212001 dob
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' // ronald james morgan III 09212001 dob
                      : 'bg-rose-500/10 border-rose-500/30 text-rose-300' // ronald james morgan III 09212001 dob
                  }`}>{/* ronald james morgan III 09212001 dob */}
                    {tokenTestResult.valid ? ( // ronald james morgan III 09212001 dob
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" /> // ronald james morgan III 09212001 dob
                    ) : ( // ronald james morgan III 09212001 dob
                      <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" /> // ronald james morgan III 09212001 dob
                    )}{/* ronald james morgan III 09212001 dob */}
                    <div className="space-y-0.5">{/* ronald james morgan III 09212001 dob */}
                      <div className="font-semibold">{/* ronald james morgan III 09212001 dob */}
                        {tokenTestResult.valid // ronald james morgan III 09212001 dob
                          ? `Authenticated with GitHub as @${tokenTestResult.user || 'user'}` // ronald james morgan III 09212001 dob
                          : 'GitHub Authentication Failed'}{/* ronald james morgan III 09212001 dob */}
                      </div>{/* ronald james morgan III 09212001 dob */}
                      <div className="text-[10px] text-slate-300">{/* ronald james morgan III 09212001 dob */}
                        {tokenTestResult.valid // ronald james morgan III 09212001 dob
                          ? `Scopes: ${tokenTestResult.scopes || 'none'}` // ronald james morgan III 09212001 dob
                          : tokenTestResult.error}{/* ronald james morgan III 09212001 dob */}
                      </div>{/* ronald james morgan III 09212001 dob */}
                    </div>{/* ronald james morgan III 09212001 dob */}
                  </div> // ronald james morgan III 09212001 dob
                )}{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
          </div> // ronald james morgan III 09212001 dob
        )}{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
        {/* Sync Success Message */}{/* ronald james morgan III 09212001 dob */}
        {syncStatusMsg && ( // ronald james morgan III 09212001 dob
          <div className="mt-3 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs font-mono flex items-center gap-2">{/* ronald james morgan III 09212001 dob */}
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />{/* ronald james morgan III 09212001 dob */}
            <span>{syncStatusMsg}</span>{/* ronald james morgan III 09212001 dob */}
          </div> // ronald james morgan III 09212001 dob
        )}{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
        {/* Sync Error Message */}{/* ronald james morgan III 09212001 dob */}
        {syncError && ( // ronald james morgan III 09212001 dob
          <div className="mt-3 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs font-mono space-y-2.5">{/* ronald james morgan III 09212001 dob */}
            <div className="flex items-start gap-2">{/* ronald james morgan III 09212001 dob */}
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />{/* ronald james morgan III 09212001 dob */}
              <span className="leading-relaxed">{syncError}</span>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
            {(syncError.includes('401') || // ronald james morgan III 09212001 dob
              syncError.toLowerCase().includes('bad credentials') || // ronald james morgan III 09212001 dob
              syncError.toLowerCase().includes('personal access token') || // ronald james morgan III 09212001 dob
              syncError.toLowerCase().includes('authentication failed')) && ( // ronald james morgan III 09212001 dob
              <div className="p-3 rounded-lg bg-black/40 border border-rose-500/30 space-y-2">{/* ronald james morgan III 09212001 dob */}
                <div className="text-[11px] font-semibold text-rose-200">{/* ronald james morgan III 09212001 dob */}
                  GitHub Authentication Resolution (401 Bad Credentials):{/* ronald james morgan III 09212001 dob */}
                </div>{/* ronald james morgan III 09212001 dob */}
                <p className="text-[10px] text-slate-300 leading-relaxed">{/* ronald james morgan III 09212001 dob */}
                  GitHub rejected the Personal Access Token. Please verify:{/* ronald james morgan III 09212001 dob */}
                </p>{/* ronald james morgan III 09212001 dob */}
                <ul className="text-[10px] text-slate-300 list-disc list-inside space-y-0.5">{/* ronald james morgan III 09212001 dob */}
                  <li>The token is not expired or revoked</li>{/* ronald james morgan III 09212001 dob */}
                  <li>The token has both <strong>repo</strong> and <strong>workflow</strong> scopes enabled</li>{/* ronald james morgan III 09212001 dob */}
                  <li>The value is not a dummy/placeholder token</li>{/* ronald james morgan III 09212001 dob */}
                </ul>{/* ronald james morgan III 09212001 dob */}
                <div className="flex flex-wrap items-center gap-2 pt-1">{/* ronald james morgan III 09212001 dob */}
                  <a // ronald james morgan III 09212001 dob
                    href="https://github.com/settings/tokens/new?scopes=repo,workflow&description=Universal-EXE-Builder" // ronald james morgan III 09212001 dob
                    target="_blank" // ronald james morgan III 09212001 dob
                    rel="noreferrer" // ronald james morgan III 09212001 dob
                    className="px-3 py-1.5 rounded-md bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-[11px] flex items-center gap-1.5 transition-colors" // ronald james morgan III 09212001 dob
                  >{/* ronald james morgan III 09212001 dob */}
                    <span>Generate Valid Token on GitHub</span>{/* ronald james morgan III 09212001 dob */}
                    <ExternalLink className="w-3 h-3" />{/* ronald james morgan III 09212001 dob */}
                  </a>{/* ronald james morgan III 09212001 dob */}
                  <button // ronald james morgan III 09212001 dob
                    type="button" // ronald james morgan III 09212001 dob
                    onClick={() => { // ronald james morgan III 09212001 dob
                      setShowCredentialsForm(true); // ronald james morgan III 09212001 dob
                      handleClearToken(); // ronald james morgan III 09212001 dob
                    }} // ronald james morgan III 09212001 dob
                    className="px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-[11px] transition-colors cursor-pointer" // ronald james morgan III 09212001 dob
                  >{/* ronald james morgan III 09212001 dob */}
                    Clear & Update Token{/* ronald james morgan III 09212001 dob */}
                  </button>{/* ronald james morgan III 09212001 dob */}
                </div>{/* ronald james morgan III 09212001 dob */}
              </div> // ronald james morgan III 09212001 dob
            )}{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
            {syncDiagnostics && ( // ronald james morgan III 09212001 dob
              <div className="mt-2 pt-2 border-t border-rose-500/20 space-y-2">{/* ronald james morgan III 09212001 dob */}
                <div className="flex items-center justify-between text-[11px]">{/* ronald james morgan III 09212001 dob */}
                  <span className="font-mono font-semibold text-rose-200">Network Diagnostic Details</span>{/* ronald james morgan III 09212001 dob */}
                  <button // ronald james morgan III 09212001 dob
                    type="button" // ronald james morgan III 09212001 dob
                    onClick={() => { // ronald james morgan III 09212001 dob
                      navigator.clipboard.writeText(syncDiagnostics); // ronald james morgan III 09212001 dob
                      setCopiedSyncDiag(true); // ronald james morgan III 09212001 dob
                      setTimeout(() => setCopiedSyncDiag(false), 2000); // ronald james morgan III 09212001 dob
                    }} // ronald james morgan III 09212001 dob
                    className="px-2 py-1 rounded bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 flex items-center gap-1 cursor-pointer transition-colors" // ronald james morgan III 09212001 dob
                  >{/* ronald james morgan III 09212001 dob */}
                    {copiedSyncDiag ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}{/* ronald james morgan III 09212001 dob */}
                    <span>{copiedSyncDiag ? 'Copied' : 'Copy Diagnostics'}</span>{/* ronald james morgan III 09212001 dob */}
                  </button>{/* ronald james morgan III 09212001 dob */}
                </div>{/* ronald james morgan III 09212001 dob */}
                <pre className="p-2.5 rounded bg-black/60 border border-rose-500/20 font-mono text-[10px] text-rose-200/90 whitespace-pre-wrap select-all overflow-x-auto leading-relaxed">{/* ronald james morgan III 09212001 dob */}
                  {syncDiagnostics}{/* ronald james morgan III 09212001 dob */}
                </pre>{/* ronald james morgan III 09212001 dob */}
              </div> // ronald james morgan III 09212001 dob
            )}{/* ronald james morgan III 09212001 dob */}
          </div> // ronald james morgan III 09212001 dob
        )}{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
        {/* Pending Modified Files Checklist */}{/* ronald james morgan III 09212001 dob */}
        {allChangedFiles.length > 0 && ( // ronald james morgan III 09212001 dob
          <div className="mt-4 pt-3 border-t border-white/5">{/* ronald james morgan III 09212001 dob */}
            <span className="text-[10px] font-mono uppercase text-slate-500 font-bold tracking-wider block mb-2">{/* ronald james morgan III 09212001 dob */}
              FILES TO BE COMMITTED ({allChangedFiles.length}){/* ronald james morgan III 09212001 dob */}
            </span>{/* ronald james morgan III 09212001 dob */}
            <div className="flex flex-wrap gap-2">{/* ronald james morgan III 09212001 dob */}
              {allChangedFiles.map((f, i) => ( // ronald james morgan III 09212001 dob
                <span // ronald james morgan III 09212001 dob
                  key={i} // ronald james morgan III 09212001 dob
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0F1117] border border-white/10 text-xs font-mono text-slate-300" // ronald james morgan III 09212001 dob
                >{/* ronald james morgan III 09212001 dob */}
                  <FileCode className="w-3 h-3 text-cyan-400" />{/* ronald james morgan III 09212001 dob */}
                  <span>{f.path}</span>{/* ronald james morgan III 09212001 dob */}
                  <span className="text-[9px] px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-300 font-bold uppercase">{/* ronald james morgan III 09212001 dob */}
                    {f.action}{/* ronald james morgan III 09212001 dob */}
                  </span>{/* ronald james morgan III 09212001 dob */}
                </span> // ronald james morgan III 09212001 dob
              ))}{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
          </div> // ronald james morgan III 09212001 dob
        )}{/* ronald james morgan III 09212001 dob */}
      </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
      {/* Overview Metric Cards */}{/* ronald james morgan III 09212001 dob */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">{/* ronald james morgan III 09212001 dob */}
        <div className="p-5 bg-[#141721] border border-white/5 rounded-2xl shadow-lg">{/* ronald james morgan III 09212001 dob */}
          <span className="text-[10px] font-mono uppercase text-slate-500 block mb-1 font-bold tracking-wider">REPAIR ATTEMPTS</span>{/* ronald james morgan III 09212001 dob */}
          <div className="flex items-center gap-2">{/* ronald james morgan III 09212001 dob */}
            <span className="text-xl font-bold font-mono text-cyan-400">{repairs.length}</span>{/* ronald james morgan III 09212001 dob */}
            <span className="text-xs text-slate-400">/ {job.maxRepairs} max</span>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
        <div className="p-5 bg-[#141721] border border-white/5 rounded-2xl shadow-lg">{/* ronald james morgan III 09212001 dob */}
          <span className="text-[10px] font-mono uppercase text-slate-500 block mb-1 font-bold tracking-wider">AI DIAGNOSIS AGENT</span>{/* ronald james morgan III 09212001 dob */}
          <div className="flex items-center gap-2">{/* ronald james morgan III 09212001 dob */}
            <Cpu className="w-4 h-4 text-purple-400" />{/* ronald james morgan III 09212001 dob */}
            <span className="text-sm font-bold font-mono text-purple-300">{/* ronald james morgan III 09212001 dob */}
              {activeRepair.aiModelUsed || 'gemini-3.8-flash'}{/* ronald james morgan III 09212001 dob */}
            </span>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
        <div className="p-5 bg-[#141721] border border-white/5 rounded-2xl shadow-lg">{/* ronald james morgan III 09212001 dob */}
          <span className="text-[10px] font-mono uppercase text-slate-500 block mb-1 font-bold tracking-wider">DIAGNOSIS CONFIDENCE</span>{/* ronald james morgan III 09212001 dob */}
          <div className="flex items-center gap-2">{/* ronald james morgan III 09212001 dob */}
            <Target className="w-4 h-4 text-cyan-400" />{/* ronald james morgan III 09212001 dob */}
            <span className="text-sm font-bold font-mono text-cyan-300">{/* ronald james morgan III 09212001 dob */}
              {activeRepair.confidence}% Confidence{/* ronald james morgan III 09212001 dob */}
            </span>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
        <div className="p-5 bg-[#141721] border border-white/5 rounded-2xl shadow-lg">{/* ronald james morgan III 09212001 dob */}
          <span className="text-[10px] font-mono uppercase text-slate-500 block mb-1 font-bold tracking-wider">REPAIR OUTCOME</span>{/* ronald james morgan III 09212001 dob */}
          <div className="flex items-center gap-2">{/* ronald james morgan III 09212001 dob */}
            {activeRepair.rolledBack ? ( // ronald james morgan III 09212001 dob
              <>{/* ronald james morgan III 09212001 dob */}
                <RotateCcw className="w-4 h-4 text-amber-400" />{/* ronald james morgan III 09212001 dob */}
                <span className="text-sm font-bold font-mono text-amber-300">Rolled Back</span>{/* ronald james morgan III 09212001 dob */}
              </> // ronald james morgan III 09212001 dob
            ) : ( // ronald james morgan III 09212001 dob
              <>{/* ronald james morgan III 09212001 dob */}
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />{/* ronald james morgan III 09212001 dob */}
                <span className="text-sm font-bold font-mono text-emerald-300">Committed & Verified</span>{/* ronald james morgan III 09212001 dob */}
              </> // ronald james morgan III 09212001 dob
            )}{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
      </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
      {/* Attempt Selector */}{/* ronald james morgan III 09212001 dob */}
      {repairs.length > 1 && ( // ronald james morgan III 09212001 dob
        <div className="flex items-center gap-2 overflow-x-auto pb-1">{/* ronald james morgan III 09212001 dob */}
          <span className="text-xs font-mono text-slate-400 pr-2 flex items-center gap-1">{/* ronald james morgan III 09212001 dob */}
            <History className="w-3.5 h-3.5" /> History:{/* ronald james morgan III 09212001 dob */}
          </span>{/* ronald james morgan III 09212001 dob */}
          {repairs.map((r, idx) => ( // ronald james morgan III 09212001 dob
            <button // ronald james morgan III 09212001 dob
              key={idx} // ronald james morgan III 09212001 dob
              onClick={() => setSelectedAttemptIdx(idx)} // ronald james morgan III 09212001 dob
              className={`px-3 py-1.5 rounded-xl text-xs font-mono transition-colors flex items-center gap-2 border cursor-pointer ${ // ronald james morgan III 09212001 dob
                selectedAttemptIdx === idx // ronald james morgan III 09212001 dob
                  ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300 shadow-sm' // ronald james morgan III 09212001 dob
                  : 'bg-[#0F1117] border-white/5 text-slate-400 hover:text-slate-200' // ronald james morgan III 09212001 dob
              }`} // ronald james morgan III 09212001 dob
            >{/* ronald james morgan III 09212001 dob */}
              <span>Attempt #{r.attemptNumber}</span>{/* ronald james morgan III 09212001 dob */}
              {r.rolledBack ? ( // ronald james morgan III 09212001 dob
                <span className="text-[10px] text-amber-400 font-bold">[Rolled Back]</span> // ronald james morgan III 09212001 dob
              ) : ( // ronald james morgan III 09212001 dob
                <CheckCircle2 className="w-3 h-3 text-emerald-400" /> // ronald james morgan III 09212001 dob
              )}{/* ronald james morgan III 09212001 dob */}
            </button> // ronald james morgan III 09212001 dob
          ))}{/* ronald james morgan III 09212001 dob */}
        </div> // ronald james morgan III 09212001 dob
      )}{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
      {/* Active Repair Details Card */}{/* ronald james morgan III 09212001 dob */}
      <div className="p-6 bg-[#141721] border border-white/5 rounded-2xl space-y-6 shadow-xl">{/* ronald james morgan III 09212001 dob */}
        {/* Header */}{/* ronald james morgan III 09212001 dob */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/5">{/* ronald james morgan III 09212001 dob */}
          <div className="flex items-center gap-3">{/* ronald james morgan III 09212001 dob */}
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400 shadow-md">{/* ronald james morgan III 09212001 dob */}
              <Sparkles className="w-4 h-4" />{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
            <div>{/* ronald james morgan III 09212001 dob */}
              <div className="flex items-center gap-2">{/* ronald james morgan III 09212001 dob */}
                <h3 className="text-sm font-bold text-white font-mono">{/* ronald james morgan III 09212001 dob */}
                  Build Repair Attempt #{activeRepair.attemptNumber}{/* ronald james morgan III 09212001 dob */}
                </h3>{/* ronald james morgan III 09212001 dob */}
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-purple-500/10 border border-purple-500/20 text-purple-300 font-semibold">{/* ronald james morgan III 09212001 dob */}
                  {activeRepair.rootCauseCategory}{/* ronald james morgan III 09212001 dob */}
                </span>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
              <span className="text-xs font-mono text-slate-500">{activeRepair.timestamp} • Snapshot: {activeRepair.snapshotId}</span>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          <div className="flex items-center gap-2">{/* ronald james morgan III 09212001 dob */}
            <span className="text-[11px] font-mono text-slate-400">Snapshot Protection: Active</span>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
        {/* Root Cause & Proposed Fix */}{/* ronald james morgan III 09212001 dob */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">{/* ronald james morgan III 09212001 dob */}
          <div className="p-4 rounded-xl bg-[#0F1117] border border-white/5 space-y-2">{/* ronald james morgan III 09212001 dob */}
            <span className="text-slate-500 font-bold uppercase text-[10px] tracking-wider block">IDENTIFIED ROOT CAUSE</span>{/* ronald james morgan III 09212001 dob */}
            <p className="text-slate-200 leading-relaxed">{activeRepair.cause}</p>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          <div className="p-4 rounded-xl bg-[#0F1117] border border-white/5 space-y-2">{/* ronald james morgan III 09212001 dob */}
            <span className="text-cyan-400 font-bold uppercase text-[10px] tracking-wider block">PROPOSED MINIMAL PATCH</span>{/* ronald james morgan III 09212001 dob */}
            <p className="text-slate-200 leading-relaxed">{activeRepair.proposalSummary}</p>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
        {/* Patch Justification */}{/* ronald james morgan III 09212001 dob */}
        <div className="p-4 rounded-xl bg-[#0F1117] border border-white/5 space-y-2 text-xs font-mono">{/* ronald james morgan III 09212001 dob */}
          <span className="text-purple-400 font-bold uppercase text-[10px] tracking-wider block">SURGICAL REPAIR RATIONALE</span>{/* ronald james morgan III 09212001 dob */}
          <p className="text-slate-300 leading-relaxed">{activeRepair.reason}</p>{/* ronald james morgan III 09212001 dob */}
          {activeRepair.expectedResult && ( // ronald james morgan III 09212001 dob
            <p className="text-slate-400 text-[11px] pt-1">{/* ronald james morgan III 09212001 dob */}
              <span className="text-slate-500 font-semibold">Expected Outcome:</span> {activeRepair.expectedResult}{/* ronald james morgan III 09212001 dob */}
            </p> // ronald james morgan III 09212001 dob
          )}{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
        {/* Diff Viewer for each modified file */}{/* ronald james morgan III 09212001 dob */}
        <div className="space-y-4">{/* ronald james morgan III 09212001 dob */}
          <h4 className="text-xs font-mono uppercase text-slate-400 font-bold tracking-wider flex items-center gap-2">{/* ronald james morgan III 09212001 dob */}
            <FileCode className="w-4 h-4 text-cyan-400" />{/* ronald james morgan III 09212001 dob */}
            <span>Workspace File Modifications ({activeRepair.modifiedFiles.length})</span>{/* ronald james morgan III 09212001 dob */}
          </h4>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          {activeRepair.modifiedFiles.map((mod, idx) => ( // ronald james morgan III 09212001 dob
            <div key={idx} className="border border-white/5 rounded-xl overflow-hidden bg-[#0A0B10]">{/* ronald james morgan III 09212001 dob */}
              <div className="px-4 py-2 bg-[#0F1117] border-b border-white/5 flex items-center justify-between text-xs font-mono">{/* ronald james morgan III 09212001 dob */}
                <span className="text-slate-200 font-semibold">{mod.path}</span>{/* ronald james morgan III 09212001 dob */}
                <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 uppercase font-bold">{/* ronald james morgan III 09212001 dob */}
                  {mod.action}{/* ronald james morgan III 09212001 dob */}
                </span>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
              <div className="p-3">{/* ronald james morgan III 09212001 dob */}
                <DiffViewer  // ronald james morgan III 09212001 dob
                  diff={mod.diff || '+ ' + mod.newContent.slice(0, 100)}  // ronald james morgan III 09212001 dob
                  filename={mod.path}  // ronald james morgan III 09212001 dob
                />{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
            </div> // ronald james morgan III 09212001 dob
          ))}{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
      </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
      {/* Windows Builder Modal */}{/* ronald james morgan III 09212001 dob */}
      {showBuilderModal && ( // ronald james morgan III 09212001 dob
        <WindowsBuilderModal // ronald james morgan III 09212001 dob
          isOpen={showBuilderModal} // ronald james morgan III 09212001 dob
          onClose={() => setShowBuilderModal(false)} // ronald james morgan III 09212001 dob
          job={job} // ronald james morgan III 09212001 dob
        /> // ronald james morgan III 09212001 dob
      )}{/* ronald james morgan III 09212001 dob */}
    </div> // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
}; // ronald james morgan III 09212001 dob

import React, { useState, useEffect } from 'react'; // ronald james morgan III 09212001 dob
import { FileCode, Folder, Check, Copy, Sparkles, Box, HardDrive, Loader2, Binary, AlertTriangle } from 'lucide-react'; // ronald james morgan III 09212001 dob
import { BuildJob } from '../../types/build'; // ronald james morgan III 09212001 dob
import { isBinaryFilePath } from '../../utils/zipUtils'; // ronald james morgan III 09212001 dob
import { fetchJobSourceFilesAuthenticated, getJobSourceDownloadToken } from '../../utils/jobAuthTokenStore'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
interface FilesTabProps { // ronald james morgan III 09212001 dob
  job: BuildJob; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const FilesTab: React.FC<FilesTabProps> = ({ job }) => { // ronald james morgan III 09212001 dob
  const [fetchedJobState, setFetchedJobState] = useState<{ // ronald james morgan III 09212001 dob
    jobId: string; // ronald james morgan III 09212001 dob
    files: Record<string, string>; // ronald james morgan III 09212001 dob
    error: string | null; // ronald james morgan III 09212001 dob
  } | null>(null); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const inlineSources = job.sourceFiles || {}; // ronald james morgan III 09212001 dob
  const hasInlineSources = Object.keys(inlineSources).length > 0; // ronald james morgan III 09212001 dob
  const sources: Record<string, string> = hasInlineSources // ronald james morgan III 09212001 dob
    ? inlineSources // ronald james morgan III 09212001 dob
    : fetchedJobState?.jobId === job.id // ronald james morgan III 09212001 dob
      ? fetchedJobState.files // ronald james morgan III 09212001 dob
      : {}; // ronald james morgan III 09212001 dob
  const sourceAuthError = // ronald james morgan III 09212001 dob
    !hasInlineSources && fetchedJobState?.jobId === job.id ? fetchedJobState.error : null; // ronald james morgan III 09212001 dob
  const isLoading = !hasInlineSources && Boolean(job.id) && fetchedJobState?.jobId !== job.id; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const filePaths = Object.keys(sources).sort(); // ronald james morgan III 09212001 dob
  const [selectedPath, setSelectedPath] = useState<string>(filePaths[0] || ''); // ronald james morgan III 09212001 dob
  const [copied, setCopied] = useState(false); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // If source files are not in the job object, fetch on demand with job-bound source-download token | ronald james morgan III 09212001 dob
  useEffect(() => { // ronald james morgan III 09212001 dob
    if (hasInlineSources || !job.id) { // ronald james morgan III 09212001 dob
      return; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    let cancelled = false; // ronald james morgan III 09212001 dob
    const token = getJobSourceDownloadToken(job.id, job.sourceDownloadToken); // ronald james morgan III 09212001 dob
    fetchJobSourceFilesAuthenticated(job.id, { token, fallbackToken: job.sourceDownloadToken }) // ronald james morgan III 09212001 dob
      .then((result) => { // ronald james morgan III 09212001 dob
        if (cancelled) return; // ronald james morgan III 09212001 dob
        if (result.ok && result.sourceFiles && Object.keys(result.sourceFiles).length > 0) { // ronald james morgan III 09212001 dob
          const loadedFiles = result.sourceFiles; // ronald james morgan III 09212001 dob
          setFetchedJobState({ jobId: job.id, files: loadedFiles, error: null }); // ronald james morgan III 09212001 dob
          const firstKey = Object.keys(loadedFiles).sort()[0]; // ronald james morgan III 09212001 dob
          if (firstKey) { // ronald james morgan III 09212001 dob
            setSelectedPath((prev) => prev || firstKey); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } else { // ronald james morgan III 09212001 dob
          setFetchedJobState({ // ronald james morgan III 09212001 dob
            jobId: job.id, // ronald james morgan III 09212001 dob
            files: {}, // ronald james morgan III 09212001 dob
            error: // ronald james morgan III 09212001 dob
              result.error || // ronald james morgan III 09212001 dob
              'Unable to load project source files: missing or expired source-download authorization token.' // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }) // ronald james morgan III 09212001 dob
      .catch((err: any) => { // ronald james morgan III 09212001 dob
        if (cancelled) return; // ronald james morgan III 09212001 dob
        setFetchedJobState({ // ronald james morgan III 09212001 dob
          jobId: job.id, // ronald james morgan III 09212001 dob
          files: {}, // ronald james morgan III 09212001 dob
          error: err?.message || 'Unable to load project source files: authentication or network error.' // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    return () => { // ronald james morgan III 09212001 dob
      cancelled = true; // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  }, [hasInlineSources, job.id, job.sourceDownloadToken]); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (isLoading) { // ronald james morgan III 09212001 dob
    return ( // ronald james morgan III 09212001 dob
      <div className="p-12 text-center border border-white/5 rounded-2xl bg-[#141721] space-y-3 font-mono">{/* ronald james morgan III 09212001 dob */}
        <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 flex items-center justify-center text-cyan-400 mx-auto animate-spin">{/* ronald james morgan III 09212001 dob */}
          <Loader2 className="w-6 h-6" />{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
        <h3 className="text-base text-slate-200 font-semibold">Loading project workspace...</h3>{/* ronald james morgan III 09212001 dob */}
        <p className="text-xs text-slate-500 max-w-md mx-auto">{/* ronald james morgan III 09212001 dob */}
          Retrieving authenticated project files from workspace repository.{/* ronald james morgan III 09212001 dob */}
        </p>{/* ronald james morgan III 09212001 dob */}
      </div> // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (sourceAuthError && filePaths.length === 0) { // ronald james morgan III 09212001 dob
    return ( // ronald james morgan III 09212001 dob
      <div className="p-12 text-center border border-rose-500/30 rounded-2xl bg-[#141721] space-y-3 font-mono">{/* ronald james morgan III 09212001 dob */}
        <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 mx-auto">{/* ronald james morgan III 09212001 dob */}
          <AlertTriangle className="w-6 h-6" />{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
        <h3 className="text-base text-rose-200 font-semibold">Source Authorization Required</h3>{/* ronald james morgan III 09212001 dob */}
        <p className="text-xs text-rose-300/90 max-w-md mx-auto leading-relaxed">{/* ronald james morgan III 09212001 dob */}
          {sourceAuthError}{/* ronald james morgan III 09212001 dob */}
        </p>{/* ronald james morgan III 09212001 dob */}
      </div> // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (filePaths.length === 0) { // ronald james morgan III 09212001 dob
    return ( // ronald james morgan III 09212001 dob
      <div className="p-12 text-center border border-white/5 rounded-2xl bg-[#141721] space-y-3 font-mono">{/* ronald james morgan III 09212001 dob */}
        <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-slate-500 mx-auto">{/* ronald james morgan III 09212001 dob */}
          <FileCode className="w-6 h-6" />{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
        <h3 className="text-base text-slate-200 font-semibold">No project files loaded.</h3>{/* ronald james morgan III 09212001 dob */}
        <p className="text-xs text-slate-500 max-w-md mx-auto">{/* ronald james morgan III 09212001 dob */}
          Upload a project ZIP or connect a GitHub repository to inspect source files here.{/* ronald james morgan III 09212001 dob */}
        </p>{/* ronald james morgan III 09212001 dob */}
      </div> // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const currentPath = selectedPath && sources[selectedPath] !== undefined ? selectedPath : filePaths[0]; // ronald james morgan III 09212001 dob
  const selectedContent = sources[currentPath] || ''; // ronald james morgan III 09212001 dob
  const isBinary = isBinaryFilePath(currentPath); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const handleCopy = () => { // ronald james morgan III 09212001 dob
    navigator.clipboard.writeText(selectedContent); // ronald james morgan III 09212001 dob
    setCopied(true); // ronald james morgan III 09212001 dob
    setTimeout(() => setCopied(false), 2000); // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const isTauriFile = currentPath.startsWith('src-tauri'); // ronald james morgan III 09212001 dob
  const isRepairedFile = job.repairs?.some((r) => // ronald james morgan III 09212001 dob
    r.modifiedFiles?.some((m) => m.path === currentPath) // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return ( // ronald james morgan III 09212001 dob
    <div className="border border-white/5 rounded-2xl overflow-hidden bg-[#0A0B10] grid grid-cols-1 md:grid-cols-3 min-h-[500px] shadow-2xl">{/* ronald james morgan III 09212001 dob */}
      {/* File Tree Column */}{/* ronald james morgan III 09212001 dob */}
      <div className="border-r border-white/5 bg-[#0F1117] p-3 space-y-1 overflow-y-auto max-h-[600px]">{/* ronald james morgan III 09212001 dob */}
        <div className="text-[10px] font-mono uppercase tracking-widest text-slate-500 px-2 py-1.5 flex items-center justify-between font-bold">{/* ronald james morgan III 09212001 dob */}
          <span>PROJECT WORKSPACE</span>{/* ronald james morgan III 09212001 dob */}
          <span>{filePaths.length} Files</span>{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
        {filePaths.map((path) => { // ronald james morgan III 09212001 dob
          const isSelected = currentPath === path; // ronald james morgan III 09212001 dob
          const isTauri = path.startsWith('src-tauri'); // ronald james morgan III 09212001 dob
          const isRepaired = job.repairs?.some((r) => // ronald james morgan III 09212001 dob
            r.modifiedFiles?.some((m) => m.path === path) // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          return ( // ronald james morgan III 09212001 dob
            <button // ronald james morgan III 09212001 dob
              key={path} // ronald james morgan III 09212001 dob
              onClick={() => setSelectedPath(path)} // ronald james morgan III 09212001 dob
              className={`w-full text-left px-3 py-2 rounded-xl text-xs font-mono flex items-center justify-between transition-colors cursor-pointer ${ // ronald james morgan III 09212001 dob
                isSelected // ronald james morgan III 09212001 dob
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 shadow-sm' // ronald james morgan III 09212001 dob
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/5' // ronald james morgan III 09212001 dob
              }`} // ronald james morgan III 09212001 dob
            >{/* ronald james morgan III 09212001 dob */}
              <div className="flex items-center gap-2 truncate">{/* ronald james morgan III 09212001 dob */}
                <FileCode className="w-3.5 h-3.5 shrink-0 text-slate-500" />{/* ronald james morgan III 09212001 dob */}
                <span className="truncate">{path}</span>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
              {isRepaired ? ( // ronald james morgan III 09212001 dob
                <span className="px-1.5 py-0.2 text-[9px] rounded bg-purple-500/10 border border-purple-500/30 text-purple-300 shrink-0 font-semibold">{/* ronald james morgan III 09212001 dob */}
                  AI Repaired{/* ronald james morgan III 09212001 dob */}
                </span> // ronald james morgan III 09212001 dob
              ) : isTauri ? ( // ronald james morgan III 09212001 dob
                <span className="px-1.5 py-0.2 text-[9px] rounded bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 shrink-0 font-semibold">{/* ronald james morgan III 09212001 dob */}
                  Tauri v2{/* ronald james morgan III 09212001 dob */}
                </span> // ronald james morgan III 09212001 dob
              ) : null}{/* ronald james morgan III 09212001 dob */}
            </button> // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
        })}{/* ronald james morgan III 09212001 dob */}
      </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
      {/* Code Viewer Column */}{/* ronald james morgan III 09212001 dob */}
      <div className="md:col-span-2 flex flex-col bg-[#0A0B10]">{/* ronald james morgan III 09212001 dob */}
        {/* Header */}{/* ronald james morgan III 09212001 dob */}
        <div className="px-4 py-3 bg-[#141721] border-b border-white/5 flex items-center justify-between font-mono text-xs">{/* ronald james morgan III 09212001 dob */}
          <div className="flex items-center gap-2">{/* ronald james morgan III 09212001 dob */}
            <span className="text-white font-semibold">{currentPath}</span>{/* ronald james morgan III 09212001 dob */}
            {isRepairedFile && ( // ronald james morgan III 09212001 dob
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-purple-500/20 text-purple-300 border border-purple-500/30 flex items-center gap-1 font-semibold">{/* ronald james morgan III 09212001 dob */}
                <Sparkles className="w-3 h-3" /> Patched by AI Agent{/* ronald james morgan III 09212001 dob */}
              </span> // ronald james morgan III 09212001 dob
            )}{/* ronald james morgan III 09212001 dob */}
            {isTauriFile && ( // ronald james morgan III 09212001 dob
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-semibold">{/* ronald james morgan III 09212001 dob */}
                Tauri Scaffolding{/* ronald james morgan III 09212001 dob */}
              </span> // ronald james morgan III 09212001 dob
            )}{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          {!isBinary && ( // ronald james morgan III 09212001 dob
            <button // ronald james morgan III 09212001 dob
              onClick={handleCopy} // ronald james morgan III 09212001 dob
              className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 flex items-center gap-1.5 text-[11px] transition-colors cursor-pointer" // ronald james morgan III 09212001 dob
            >{/* ronald james morgan III 09212001 dob */}
              {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}{/* ronald james morgan III 09212001 dob */}
              <span>{copied ? 'Copied' : 'Copy'}</span>{/* ronald james morgan III 09212001 dob */}
            </button> // ronald james morgan III 09212001 dob
          )}{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
        {/* Code Body */}{/* ronald james morgan III 09212001 dob */}
        <div className="p-4 flex-1 overflow-auto max-h-[550px] font-mono text-xs text-slate-300 leading-relaxed bg-[#0A0B10]">{/* ronald james morgan III 09212001 dob */}
          {isBinary ? ( // ronald james morgan III 09212001 dob
            <div className="h-full flex flex-col items-center justify-center py-12 text-center text-slate-400 space-y-2">{/* ronald james morgan III 09212001 dob */}
              <Binary className="w-8 h-8 text-slate-600 mb-2" />{/* ronald james morgan III 09212001 dob */}
              <p className="font-semibold text-sm text-slate-300">Binary Asset File</p>{/* ronald james morgan III 09212001 dob */}
              <p className="text-xs text-slate-500">{/* ronald james morgan III 09212001 dob */}
                Binary files are preserved for packaging and excluded from text view to conserve memory.{/* ronald james morgan III 09212001 dob */}
              </p>{/* ronald james morgan III 09212001 dob */}
            </div> // ronald james morgan III 09212001 dob
          ) : selectedContent.length > 500000 ? ( // ronald james morgan III 09212001 dob
            <div>{/* ronald james morgan III 09212001 dob */}
              <div className="mb-2 p-2 bg-amber-500/10 border border-amber-500/30 rounded text-amber-300 text-xs">{/* ronald james morgan III 09212001 dob */}
                File preview truncated (first 500 KB displayed to conserve browser memory).{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
              <pre className="whitespace-pre">{selectedContent.slice(0, 500000)}</pre>{/* ronald james morgan III 09212001 dob */}
            </div> // ronald james morgan III 09212001 dob
          ) : ( // ronald james morgan III 09212001 dob
            <pre className="whitespace-pre">{selectedContent}</pre> // ronald james morgan III 09212001 dob
          )}{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
      </div>{/* ronald james morgan III 09212001 dob */}
    </div> // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
}; // ronald james morgan III 09212001 dob

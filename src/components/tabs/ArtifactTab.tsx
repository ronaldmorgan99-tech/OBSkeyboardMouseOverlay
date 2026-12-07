import React, { useState } from 'react'; // ronald james morgan III 09212001 dob
import {  // ronald james morgan III 09212001 dob
  Download,  // ronald james morgan III 09212001 dob
  Binary,  // ronald james morgan III 09212001 dob
  ShieldCheck,  // ronald james morgan III 09212001 dob
  FileArchive,  // ronald james morgan III 09212001 dob
  Copy,  // ronald james morgan III 09212001 dob
  Check,  // ronald james morgan III 09212001 dob
  Hash,  // ronald james morgan III 09212001 dob
  AlertTriangle, // ronald james morgan III 09212001 dob
  FolderArchive, // ronald james morgan III 09212001 dob
  FileText, // ronald james morgan III 09212001 dob
  Laptop, // ronald james morgan III 09212001 dob
  Github, // ronald james morgan III 09212001 dob
  Terminal, // ronald james morgan III 09212001 dob
  ExternalLink, // ronald james morgan III 09212001 dob
  CheckCircle2, // ronald james morgan III 09212001 dob
  ChevronDown, // ronald james morgan III 09212001 dob
  ChevronUp // ronald james morgan III 09212001 dob
} from 'lucide-react'; // ronald james morgan III 09212001 dob
import { BuildJob } from '../../types/build'; // ronald james morgan III 09212001 dob
import { getCleanProjectNames } from '../../utils/peGenerator'; // ronald james morgan III 09212001 dob
import { downloadBuildArtifact } from '../../services/desktopArtifactDownloader'; // ronald james morgan III 09212001 dob
import { useArtifactDownload } from '../../services/artifactDownloadManager'; // ronald james morgan III 09212001 dob
import { getJobSourceDownloadToken } from '../../utils/jobAuthTokenStore'; // ronald james morgan III 09212001 dob
import { PeInspectorModal } from '../PeInspectorModal'; // ronald james morgan III 09212001 dob
import { WindowsBuilderModal } from '../WindowsBuilderModal'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
interface ArtifactTabProps { // ronald james morgan III 09212001 dob
  job: BuildJob; // ronald james morgan III 09212001 dob
  onUpdateJob?: (job: BuildJob) => void; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const ArtifactTab: React.FC<ArtifactTabProps> = ({ job, onUpdateJob }) => { // ronald james morgan III 09212001 dob
  const [copiedSha, setCopiedSha] = useState(false); // ronald james morgan III 09212001 dob
  const [isInspectorOpen, setIsInspectorOpen] = useState(false); // ronald james morgan III 09212001 dob
  const [isBuilderModalOpen, setIsBuilderModalOpen] = useState(false); // ronald james morgan III 09212001 dob
  const [showDiagnostics, setShowDiagnostics] = useState(false); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Independent download state machine | ronald james morgan III 09212001 dob
  const { // ronald james morgan III 09212001 dob
    session: downloadSession, // ronald james morgan III 09212001 dob
    status: downloadStatus, // ronald james morgan III 09212001 dob
    isDownloading, // ronald james morgan III 09212001 dob
    progressMessage: downloadProgressMessage, // ronald james morgan III 09212001 dob
    error: downloadError, // ronald james morgan III 09212001 dob
    diagnostics: downloadDiagnostics, // ronald james morgan III 09212001 dob
    savePath: downloadSavePath, // ronald james morgan III 09212001 dob
    startDownload: executeArtifactDownload, // ronald james morgan III 09212001 dob
    clearSession: clearDownloadSession // ronald james morgan III 09212001 dob
  } = useArtifactDownload(job.id); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const downloadSuccessMessage = (downloadStatus === 'completed' && downloadProgressMessage) ? downloadProgressMessage : null; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const artifact = job.artifact; // ronald james morgan III 09212001 dob
  const manifest = job.buildManifest; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!artifact) { // ronald james morgan III 09212001 dob
    return ( // ronald james morgan III 09212001 dob
      <div className="p-12 text-center border border-white/5 rounded-2xl bg-[#141721] space-y-3 font-mono">{/* ronald james morgan III 09212001 dob */}
        <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-slate-500 mx-auto">{/* ronald james morgan III 09212001 dob */}
          <Binary className="w-6 h-6" />{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
        <h3 className="text-base text-slate-200 font-semibold">No verified artifacts yet.</h3>{/* ronald james morgan III 09212001 dob */}
        <p className="text-xs text-slate-500 max-w-md mx-auto">{/* ronald james morgan III 09212001 dob */}
          Artifact generation and cryptographic verification occur after compilation and runtime verification.{/* ronald james morgan III 09212001 dob */}
        </p>{/* ronald james morgan III 09212001 dob */}
      </div> // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const { cleanName, exeName: defaultExeName, zipName: defaultZipName } = getCleanProjectNames(job.projectName); // ronald james morgan III 09212001 dob
  const exeName = artifact.filename || defaultExeName; // ronald james morgan III 09212001 dob
  const zipArtifact = artifact.zipArtifact; // ronald james morgan III 09212001 dob
  const zipName = zipArtifact?.filename || defaultZipName; // ronald james morgan III 09212001 dob
  const zipSizeFormatted = zipArtifact?.sizeFormatted || artifact.sizeFormatted; // ronald james morgan III 09212001 dob
  const zipSha256 = zipArtifact?.sha256 || ''; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const handleDownloadZip = async () => { // ronald james morgan III 09212001 dob
    setShowDiagnostics(false); // ronald james morgan III 09212001 dob
    await executeArtifactDownload({ // ronald james morgan III 09212001 dob
      job, // ronald james morgan III 09212001 dob
      jobId: job.id, // ronald james morgan III 09212001 dob
      projectName: job.projectName, // ronald james morgan III 09212001 dob
      artifactType: job.hasGenuineExecutable ? 'release-zip' : 'source-zip', // ronald james morgan III 09212001 dob
      customDownloadUrl: job.hasGenuineExecutable ? (artifact.zipDownloadUrl || artifact.downloadUrl) : undefined, // ronald james morgan III 09212001 dob
      customFilename: zipName, // ronald james morgan III 09212001 dob
      sourceDownloadToken: getJobSourceDownloadToken(job.id, job.sourceDownloadToken) // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const handleDownloadExeDirect = async () => { // ronald james morgan III 09212001 dob
    setShowDiagnostics(false); // ronald james morgan III 09212001 dob
    await executeArtifactDownload({ // ronald james morgan III 09212001 dob
      job, // ronald james morgan III 09212001 dob
      jobId: job.id, // ronald james morgan III 09212001 dob
      projectName: job.projectName, // ronald james morgan III 09212001 dob
      artifactType: 'exe', // ronald james morgan III 09212001 dob
      customDownloadUrl: artifact.downloadUrl || artifact.zipDownloadUrl, // ronald james morgan III 09212001 dob
      customFilename: exeName // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const handleCopySha = () => { // ronald james morgan III 09212001 dob
    navigator.clipboard.writeText(artifact.sha256); // ronald james morgan III 09212001 dob
    setCopiedSha(true); // ronald james morgan III 09212001 dob
    setTimeout(() => setCopiedSha(false), 2000); // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return ( // ronald james morgan III 09212001 dob
    <div className="space-y-6">{/* ronald james morgan III 09212001 dob */}
      {/* Download Success Banner if any */}{/* ronald james morgan III 09212001 dob */}
      {downloadSuccessMessage && ( // ronald james morgan III 09212001 dob
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 font-mono text-xs flex items-center justify-between gap-3 shadow-lg shadow-emerald-500/5">{/* ronald james morgan III 09212001 dob */}
          <div className="flex items-center gap-3">{/* ronald james morgan III 09212001 dob */}
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />{/* ronald james morgan III 09212001 dob */}
            <span>{downloadSuccessMessage}</span>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
          <button  // ronald james morgan III 09212001 dob
            onClick={clearDownloadSession} // ronald james morgan III 09212001 dob
            className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 text-[11px]" // ronald james morgan III 09212001 dob
          >{/* ronald james morgan III 09212001 dob */}
            Dismiss{/* ronald james morgan III 09212001 dob */}
          </button>{/* ronald james morgan III 09212001 dob */}
        </div> // ronald james morgan III 09212001 dob
      )}{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
      {/* Download Error Banner if any */}{/* ronald james morgan III 09212001 dob */}
      {downloadError && ( // ronald james morgan III 09212001 dob
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 font-mono text-xs space-y-2">{/* ronald james morgan III 09212001 dob */}
          <div className="flex items-center justify-between gap-3">{/* ronald james morgan III 09212001 dob */}
            <div className="flex items-center gap-3">{/* ronald james morgan III 09212001 dob */}
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />{/* ronald james morgan III 09212001 dob */}
              <span>{downloadError}</span>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
            <div className="flex items-center gap-2">{/* ronald james morgan III 09212001 dob */}
              {downloadDiagnostics && ( // ronald james morgan III 09212001 dob
                <button // ronald james morgan III 09212001 dob
                  type="button" // ronald james morgan III 09212001 dob
                  onClick={() => setShowDiagnostics(!showDiagnostics)} // ronald james morgan III 09212001 dob
                  className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 text-[11px] flex items-center gap-1" // ronald james morgan III 09212001 dob
                >{/* ronald james morgan III 09212001 dob */}
                  <span>{showDiagnostics ? 'Hide Diagnostics' : 'Show Diagnostics'}</span>{/* ronald james morgan III 09212001 dob */}
                  {showDiagnostics ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}{/* ronald james morgan III 09212001 dob */}
                </button> // ronald james morgan III 09212001 dob
              )}{/* ronald james morgan III 09212001 dob */}
              <button  // ronald james morgan III 09212001 dob
                onClick={clearDownloadSession} // ronald james morgan III 09212001 dob
                className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 text-[11px]" // ronald james morgan III 09212001 dob
              >{/* ronald james morgan III 09212001 dob */}
                Dismiss{/* ronald james morgan III 09212001 dob */}
              </button>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
          {showDiagnostics && downloadDiagnostics && ( // ronald james morgan III 09212001 dob
            <div className="mt-2 p-3 rounded-xl bg-black/60 border border-rose-500/20 text-rose-200 text-[11px] font-mono whitespace-pre-wrap select-all">{/* ronald james morgan III 09212001 dob */}
              {downloadDiagnostics}{/* ronald james morgan III 09212001 dob */}
            </div> // ronald james morgan III 09212001 dob
          )}{/* ronald james morgan III 09212001 dob */}
        </div> // ronald james morgan III 09212001 dob
      )}{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
      {/* Historical Size Anomaly Banner if detected */}{/* ronald james morgan III 09212001 dob */}
      {artifact.historicalComparison?.isSizeAnomaly && ( // ronald james morgan III 09212001 dob
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-200 font-mono text-xs flex items-center gap-3">{/* ronald james morgan III 09212001 dob */}
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />{/* ronald james morgan III 09212001 dob */}
          <div>{/* ronald james morgan III 09212001 dob */}
            <span className="font-bold text-amber-300 block">Artifact Size Anomaly Detected:</span>{/* ronald james morgan III 09212001 dob */}
            <span>{artifact.historicalComparison.anomalyWarning}</span>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
        </div> // ronald james morgan III 09212001 dob
      )}{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
      {/* Primary Artifact Hero Card */}{/* ronald james morgan III 09212001 dob */}
      <div className="p-6 bg-[#141721] border border-cyan-500/20 rounded-2xl shadow-2xl relative overflow-hidden">{/* ronald james morgan III 09212001 dob */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/5">{/* ronald james morgan III 09212001 dob */}
          <div className="flex items-center gap-4">{/* ronald james morgan III 09212001 dob */}
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-blue-500/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shadow-xl shadow-cyan-500/10 shrink-0">{/* ronald james morgan III 09212001 dob */}
              <FolderArchive className="w-7 h-7" />{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
            <div>{/* ronald james morgan III 09212001 dob */}
              <div className="flex items-center gap-2">{/* ronald james morgan III 09212001 dob */}
                <h3 className="text-lg font-bold font-mono text-white">{zipName}</h3>{/* ronald james morgan III 09212001 dob */}
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider ${ // ronald james morgan III 09212001 dob
                  job.hasGenuineExecutable  // ronald james morgan III 09212001 dob
                    ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'  // ronald james morgan III 09212001 dob
                    : 'bg-cyan-500/10 border border-cyan-500/30 text-cyan-300' // ronald james morgan III 09212001 dob
                }`}>{/* ronald james morgan III 09212001 dob */}
                  {job.hasGenuineExecutable ? 'VERIFIED NATIVE PE' : 'STANDBY FOR WINDOWS WORKER'}{/* ronald james morgan III 09212001 dob */}
                </span>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
              <p className="text-xs font-mono text-slate-400 mt-1">{/* ronald james morgan III 09212001 dob */}
                Target: {artifact.targetArch} • Packaging: {artifact.packagingStrategy}{/* ronald james morgan III 09212001 dob */}
              </p>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          {/* Actions */}{/* ronald james morgan III 09212001 dob */}
          <div className="flex items-center gap-3 font-mono text-xs">{/* ronald james morgan III 09212001 dob */}
            {job.hasGenuineExecutable ? ( // ronald james morgan III 09212001 dob
              <>{/* ronald james morgan III 09212001 dob */}
                <button // ronald james morgan III 09212001 dob
                  onClick={() => setIsInspectorOpen(true)} // ronald james morgan III 09212001 dob
                  className="px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 flex items-center gap-2 transition-colors cursor-pointer" // ronald james morgan III 09212001 dob
                >{/* ronald james morgan III 09212001 dob */}
                  <Binary className="w-4 h-4 text-cyan-400" />{/* ronald james morgan III 09212001 dob */}
                  <span>Inspect PE</span>{/* ronald james morgan III 09212001 dob */}
                </button>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
                <button // ronald james morgan III 09212001 dob
                  onClick={handleDownloadExeDirect} // ronald james morgan III 09212001 dob
                  disabled={isDownloading} // ronald james morgan III 09212001 dob
                  className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-white font-bold flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50" // ronald james morgan III 09212001 dob
                >{/* ronald james morgan III 09212001 dob */}
                  <Binary className="w-4 h-4 text-emerald-400" />{/* ronald james morgan III 09212001 dob */}
                  <span>{isDownloading ? 'Downloading...' : 'Download .EXE'}</span>{/* ronald james morgan III 09212001 dob */}
                </button>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
                <button // ronald james morgan III 09212001 dob
                  onClick={handleDownloadZip} // ronald james morgan III 09212001 dob
                  disabled={isDownloading} // ronald james morgan III 09212001 dob
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-bold flex items-center gap-2 transition-all shadow-lg shadow-emerald-500/25 cursor-pointer disabled:opacity-50" // ronald james morgan III 09212001 dob
                >{/* ronald james morgan III 09212001 dob */}
                  <Download className="w-4 h-4 text-slate-950 font-bold" />{/* ronald james morgan III 09212001 dob */}
                  <span>{isDownloading ? 'Packaging...' : `Download Release ZIP`}</span>{/* ronald james morgan III 09212001 dob */}
                </button>{/* ronald james morgan III 09212001 dob */}
              </> // ronald james morgan III 09212001 dob
            ) : ( // ronald james morgan III 09212001 dob
              <>{/* ronald james morgan III 09212001 dob */}
                <button // ronald james morgan III 09212001 dob
                  onClick={() => setIsBuilderModalOpen(true)} // ronald james morgan III 09212001 dob
                  className="px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold flex items-center gap-2 transition-all shadow-lg shadow-cyan-600/20 cursor-pointer" // ronald james morgan III 09212001 dob
                >{/* ronald james morgan III 09212001 dob */}
                  <Github className="w-4 h-4" />{/* ronald james morgan III 09212001 dob */}
                  <span>Compile on Windows / CI</span>{/* ronald james morgan III 09212001 dob */}
                </button>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
                <button // ronald james morgan III 09212001 dob
                  onClick={handleDownloadZip} // ronald james morgan III 09212001 dob
                  disabled={isDownloading} // ronald james morgan III 09212001 dob
                  className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-white font-bold flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50" // ronald james morgan III 09212001 dob
                >{/* ronald james morgan III 09212001 dob */}
                  <Download className="w-4 h-4 text-cyan-400" />{/* ronald james morgan III 09212001 dob */}
                  <span>{isDownloading ? 'Packaging...' : `Download Build Package`}</span>{/* ronald james morgan III 09212001 dob */}
                </button>{/* ronald james morgan III 09212001 dob */}
              </> // ronald james morgan III 09212001 dob
            )}{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
        {/* Archive Contents Breakdown */}{/* ronald james morgan III 09212001 dob */}
        <div className="mt-5 p-4 bg-[#0F1117] border border-white/5 rounded-xl space-y-2">{/* ronald james morgan III 09212001 dob */}
          <span className="text-slate-400 text-[10px] font-mono font-bold uppercase tracking-wider block">{/* ronald james morgan III 09212001 dob */}
            {job.hasGenuineExecutable ? `ZIP ARCHIVE CONTENTS (${zipName})` : `WINDOWS BUILD PACKAGE CONTENTS`}{/* ronald james morgan III 09212001 dob */}
          </span>{/* ronald james morgan III 09212001 dob */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">{/* ronald james morgan III 09212001 dob */}
            {job.hasGenuineExecutable ? ( // ronald james morgan III 09212001 dob
              <div className="flex items-center gap-3 p-2.5 rounded-lg bg-white/5 border border-white/5 font-mono text-xs">{/* ronald james morgan III 09212001 dob */}
                <Binary className="w-4 h-4 text-cyan-400 shrink-0" />{/* ronald james morgan III 09212001 dob */}
                <div className="truncate">{/* ronald james morgan III 09212001 dob */}
                  <span className="text-slate-200 font-semibold block truncate">{exeName}</span>{/* ronald james morgan III 09212001 dob */}
                  <span className="text-slate-500 text-[10px]">Windows PE32+ (x64) Executable • {artifact.sizeFormatted}</span>{/* ronald james morgan III 09212001 dob */}
                </div>{/* ronald james morgan III 09212001 dob */}
              </div> // ronald james morgan III 09212001 dob
            ) : ( // ronald james morgan III 09212001 dob
              <div className="flex items-center gap-3 p-2.5 rounded-lg bg-white/5 border border-white/5 font-mono text-xs">{/* ronald james morgan III 09212001 dob */}
                <Binary className="w-4 h-4 text-cyan-400 shrink-0" />{/* ronald james morgan III 09212001 dob */}
                <div className="truncate">{/* ronald james morgan III 09212001 dob */}
                  <span className="text-slate-200 font-semibold block truncate">build-windows.ps1</span>{/* ronald james morgan III 09212001 dob */}
                  <span className="text-slate-500 text-[10px]">1-Click PowerShell Native Windows Compiler</span>{/* ronald james morgan III 09212001 dob */}
                </div>{/* ronald james morgan III 09212001 dob */}
              </div> // ronald james morgan III 09212001 dob
            )}{/* ronald james morgan III 09212001 dob */}
            <div className="flex items-center gap-3 p-2.5 rounded-lg bg-white/5 border border-white/5 font-mono text-xs">{/* ronald james morgan III 09212001 dob */}
              <FileText className="w-4 h-4 text-amber-400 shrink-0" />{/* ronald james morgan III 09212001 dob */}
              <div className="truncate">{/* ronald james morgan III 09212001 dob */}
                <span className="text-slate-200 font-semibold block truncate">README.txt</span>{/* ronald james morgan III 09212001 dob */}
                <span className="text-slate-500 text-[10px]">Architecture, step-by-step Windows build guide, SHA-256</span>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
        {/* Specifications Grid */}{/* ronald james morgan III 09212001 dob */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5 font-mono text-xs">{/* ronald james morgan III 09212001 dob */}
          <div className="p-3.5 bg-[#0F1117] border border-white/5 rounded-xl">{/* ronald james morgan III 09212001 dob */}
            <span className="text-slate-500 text-[10px] block font-bold uppercase tracking-wider">ZIP ARCHIVE SIZE</span>{/* ronald james morgan III 09212001 dob */}
            <span className="text-emerald-400 font-bold text-sm">{zipSizeFormatted}</span>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          <div className="p-3.5 bg-[#0F1117] border border-white/5 rounded-xl">{/* ronald james morgan III 09212001 dob */}
            <span className="text-slate-500 text-[10px] block font-bold uppercase tracking-wider">EXE BINARY SIZE</span>{/* ronald james morgan III 09212001 dob */}
            <span className="text-cyan-400 font-bold text-sm">{artifact.sizeFormatted}</span>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          <div className="p-3.5 bg-[#0F1117] border border-white/5 rounded-xl">{/* ronald james morgan III 09212001 dob */}
            <span className="text-slate-500 text-[10px] block font-bold uppercase tracking-wider">SUBSYSTEM</span>{/* ronald james morgan III 09212001 dob */}
            <span className="text-white font-bold">{artifact.peHeader?.subsystem ? artifact.peHeader.subsystem.split(' ')[0] : 'Windows GUI'}</span>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          <div className="p-3.5 bg-[#0F1117] border border-white/5 rounded-xl">{/* ronald james morgan III 09212001 dob */}
            <span className="text-slate-500 text-[10px] block font-bold uppercase tracking-wider">RUNTIME ENGINE</span>{/* ronald james morgan III 09212001 dob */}
            <span className="text-white font-bold">{/* ronald james morgan III 09212001 dob */}
              {artifact.peHeader?.hasWebView2Support ? 'WebView2 Native' : 'Standalone PE32+'}{/* ronald james morgan III 09212001 dob */}
            </span>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
        {/* Checksum & Hash Section */}{/* ronald james morgan III 09212001 dob */}
        <div className="mt-5 space-y-2">{/* ronald james morgan III 09212001 dob */}
          {zipSha256 && ( // ronald james morgan III 09212001 dob
            <div className="p-3.5 bg-[#0F1117] border border-emerald-500/20 rounded-xl flex flex-wrap items-center justify-between gap-3 font-mono text-xs">{/* ronald james morgan III 09212001 dob */}
              <div className="flex items-center gap-2 text-slate-400 min-w-0">{/* ronald james morgan III 09212001 dob */}
                <Hash className="w-4 h-4 text-emerald-400 shrink-0" />{/* ronald james morgan III 09212001 dob */}
                <span className="text-emerald-400 font-bold uppercase text-[10px] shrink-0">ZIP SHA-256:</span>{/* ronald james morgan III 09212001 dob */}
                <span className="text-slate-200 truncate select-all">{zipSha256}</span>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
              <button // ronald james morgan III 09212001 dob
                onClick={() => { // ronald james morgan III 09212001 dob
                  navigator.clipboard.writeText(zipSha256); // ronald james morgan III 09212001 dob
                  setCopiedSha(true); // ronald james morgan III 09212001 dob
                  setTimeout(() => setCopiedSha(false), 2000); // ronald james morgan III 09212001 dob
                }} // ronald james morgan III 09212001 dob
                className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200 text-[11px] flex items-center gap-1.5 transition-colors cursor-pointer shrink-0" // ronald james morgan III 09212001 dob
              >{/* ronald james morgan III 09212001 dob */}
                {copiedSha ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}{/* ronald james morgan III 09212001 dob */}
                <span>{copiedSha ? 'Copied!' : 'Copy ZIP Hash'}</span>{/* ronald james morgan III 09212001 dob */}
              </button>{/* ronald james morgan III 09212001 dob */}
            </div> // ronald james morgan III 09212001 dob
          )}{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          <div className="p-3.5 bg-[#0F1117] border border-white/5 rounded-xl flex flex-wrap items-center justify-between gap-3 font-mono text-xs">{/* ronald james morgan III 09212001 dob */}
            <div className="flex items-center gap-2 text-slate-400 min-w-0">{/* ronald james morgan III 09212001 dob */}
              <Hash className="w-4 h-4 text-cyan-400 shrink-0" />{/* ronald james morgan III 09212001 dob */}
              <span className="text-cyan-400 font-bold uppercase text-[10px] shrink-0">EXE SHA-256:</span>{/* ronald james morgan III 09212001 dob */}
              <span className="text-slate-300 truncate select-all">{artifact.sha256}</span>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
            <button // ronald james morgan III 09212001 dob
              onClick={handleCopySha} // ronald james morgan III 09212001 dob
              className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200 text-[11px] flex items-center gap-1.5 transition-colors cursor-pointer shrink-0" // ronald james morgan III 09212001 dob
            >{/* ronald james morgan III 09212001 dob */}
              {copiedSha ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}{/* ronald james morgan III 09212001 dob */}
              <span>{copiedSha ? 'Copied!' : 'Copy EXE Hash'}</span>{/* ronald james morgan III 09212001 dob */}
            </button>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
      </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
      {/* Build Manifest */}{/* ronald james morgan III 09212001 dob */}
      {manifest && ( // ronald james morgan III 09212001 dob
        <div className="p-6 bg-[#141721] border border-white/5 rounded-2xl space-y-4 shadow-xl font-mono text-xs">{/* ronald james morgan III 09212001 dob */}
          <div className="flex items-center justify-between border-b border-white/5 pb-3">{/* ronald james morgan III 09212001 dob */}
            <div className="flex items-center gap-2">{/* ronald james morgan III 09212001 dob */}
              <ShieldCheck className="w-4 h-4 text-emerald-400" />{/* ronald james morgan III 09212001 dob */}
              <h3 className="text-xs uppercase tracking-widest text-white font-bold">{/* ronald james morgan III 09212001 dob */}
                Deterministic Build Manifest{/* ronald james morgan III 09212001 dob */}
              </h3>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-bold">{/* ronald james morgan III 09212001 dob */}
              {manifest.reproducibilityVerdict}{/* ronald james morgan III 09212001 dob */}
            </span>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{/* ronald james morgan III 09212001 dob */}
            <div className="space-y-2">{/* ronald james morgan III 09212001 dob */}
              <div className="flex justify-between py-1 border-b border-white/5">{/* ronald james morgan III 09212001 dob */}
                <span className="text-slate-500">Manifest ID</span>{/* ronald james morgan III 09212001 dob */}
                <span className="text-slate-300 font-semibold">{manifest.id}</span>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
              <div className="flex justify-between py-1 border-b border-white/5">{/* ronald james morgan III 09212001 dob */}
                <span className="text-slate-500">Source Tree Hash</span>{/* ronald james morgan III 09212001 dob */}
                <span className="text-slate-300 truncate max-w-[200px]">{manifest.sourceHash}</span>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
              <div className="flex justify-between py-1 border-b border-white/5">{/* ronald james morgan III 09212001 dob */}
                <span className="text-slate-500">Artifact Package Hash</span>{/* ronald james morgan III 09212001 dob */}
                <span className="text-slate-300 truncate max-w-[200px]">{manifest.artifactHash}</span>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
            <div className="space-y-2">{/* ronald james morgan III 09212001 dob */}
              <div className="flex justify-between py-1 border-b border-white/5">{/* ronald james morgan III 09212001 dob */}
                <span className="text-slate-500">Target Architecture</span>{/* ronald james morgan III 09212001 dob */}
                <span className="text-cyan-400 font-semibold">Windows x64 (AMD64)</span>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
              <div className="flex justify-between py-1 border-b border-white/5">{/* ronald james morgan III 09212001 dob */}
                <span className="text-slate-500">Toolchain Engine</span>{/* ronald james morgan III 09212001 dob */}
                <span className="text-slate-300">esbuild 0.25.0 / MSVC Scaffolding</span>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
              <div className="flex justify-between py-1 border-b border-white/5">{/* ronald james morgan III 09212001 dob */}
                <span className="text-slate-500">Build Timestamp</span>{/* ronald james morgan III 09212001 dob */}
                <span className="text-slate-300">{new Date(manifest.buildTimestamp).toUTCString()}</span>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
        </div> // ronald james morgan III 09212001 dob
      )}{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
      {/* PE Structure Modal */}{/* ronald james morgan III 09212001 dob */}
      {isInspectorOpen && ( // ronald james morgan III 09212001 dob
        <PeInspectorModal // ronald james morgan III 09212001 dob
          isOpen={isInspectorOpen} // ronald james morgan III 09212001 dob
          onClose={() => setIsInspectorOpen(false)} // ronald james morgan III 09212001 dob
          peHeader={artifact.peHeader} // ronald james morgan III 09212001 dob
          filename={exeName} // ronald james morgan III 09212001 dob
          sizeFormatted={artifact.sizeFormatted} // ronald james morgan III 09212001 dob
          sha256={artifact.sha256} // ronald james morgan III 09212001 dob
        /> // ronald james morgan III 09212001 dob
      )}{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
      {/* Windows Builder Modal */}{/* ronald james morgan III 09212001 dob */}
      {isBuilderModalOpen && ( // ronald james morgan III 09212001 dob
        <WindowsBuilderModal // ronald james morgan III 09212001 dob
          isOpen={isBuilderModalOpen} // ronald james morgan III 09212001 dob
          onClose={() => setIsBuilderModalOpen(false)} // ronald james morgan III 09212001 dob
          job={job} // ronald james morgan III 09212001 dob
          onArtifactIngested={onUpdateJob} // ronald james morgan III 09212001 dob
        /> // ronald james morgan III 09212001 dob
      )}{/* ronald james morgan III 09212001 dob */}
    </div> // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
}; // ronald james morgan III 09212001 dob

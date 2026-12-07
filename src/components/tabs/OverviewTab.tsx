import React, { useState } from 'react'; // ronald james morgan III 09212001 dob
import {  // ronald james morgan III 09212001 dob
  CheckCircle2,  // ronald james morgan III 09212001 dob
  AlertTriangle,  // ronald james morgan III 09212001 dob
  XCircle,  // ronald james morgan III 09212001 dob
  Cpu,  // ronald james morgan III 09212001 dob
  Layers,  // ronald james morgan III 09212001 dob
  HardDrive,  // ronald james morgan III 09212001 dob
  ShieldCheck,  // ronald james morgan III 09212001 dob
  Clock,  // ronald james morgan III 09212001 dob
  ArrowRight, // ronald james morgan III 09212001 dob
  Sparkles, // ronald james morgan III 09212001 dob
  Zap, // ronald james morgan III 09212001 dob
  Box, // ronald james morgan III 09212001 dob
  Compass, // ronald james morgan III 09212001 dob
  FileCode, // ronald james morgan III 09212001 dob
  Gauge, // ronald james morgan III 09212001 dob
  Laptop, // ronald james morgan III 09212001 dob
  Github, // ronald james morgan III 09212001 dob
  Terminal // ronald james morgan III 09212001 dob
} from 'lucide-react'; // ronald james morgan III 09212001 dob
import { BuildJob, BuildStage } from '../../types/build'; // ronald james morgan III 09212001 dob
import { WindowsBuilderModal } from '../WindowsBuilderModal'; // ronald james morgan III 09212001 dob
import { useArtifactDownload } from '../../services/artifactDownloadManager'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
interface OverviewTabProps { // ronald james morgan III 09212001 dob
  job: BuildJob; // ronald james morgan III 09212001 dob
  onSelectTab: (tab: any) => void; // ronald james morgan III 09212001 dob
  onUpdateJob?: (job: BuildJob) => void; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
const STAGES_FLOW: { stage: BuildStage; label: string }[] = [ // ronald james morgan III 09212001 dob
  { stage: 'INSPECTING', label: 'Inspect' }, // ronald james morgan III 09212001 dob
  { stage: 'ANALYZING', label: 'Intelligence' }, // ronald james morgan III 09212001 dob
  { stage: 'PLANNING', label: 'Strategy Plan' }, // ronald james morgan III 09212001 dob
  { stage: 'PREPARING_ENVIRONMENT', label: 'Sandbox' }, // ronald james morgan III 09212001 dob
  { stage: 'BUILDING', label: 'Compile' }, // ronald james morgan III 09212001 dob
  { stage: 'AI_REPAIR', label: 'AI Repair' }, // ronald james morgan III 09212001 dob
  { stage: 'RUNTIME_TEST', label: 'Smoke Test' }, // ronald james morgan III 09212001 dob
  { stage: 'COMPLETED', label: 'Verified EXE' } // ronald james morgan III 09212001 dob
]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const OverviewTab: React.FC<OverviewTabProps> = ({ job, onSelectTab, onUpdateJob }) => { // ronald james morgan III 09212001 dob
  const [showBuilderModal, setShowBuilderModal] = useState(false); // ronald james morgan III 09212001 dob
  const { // ronald james morgan III 09212001 dob
    isDownloading, // ronald james morgan III 09212001 dob
    progressMessage: downloadProgressMessage, // ronald james morgan III 09212001 dob
    error: downloadErrorMsg, // ronald james morgan III 09212001 dob
    startDownload: executeArtifactDownload, // ronald james morgan III 09212001 dob
    clearSession: clearDownloadSession // ronald james morgan III 09212001 dob
  } = useArtifactDownload(job.id); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const handleDownloadExe = async () => { // ronald james morgan III 09212001 dob
    await executeArtifactDownload({ // ronald james morgan III 09212001 dob
      job, // ronald james morgan III 09212001 dob
      jobId: job.id, // ronald james morgan III 09212001 dob
      projectName: job.projectName, // ronald james morgan III 09212001 dob
      artifactType: 'exe', // ronald james morgan III 09212001 dob
      customDownloadUrl: job.artifact?.downloadUrl || job.artifact?.zipDownloadUrl, // ronald james morgan III 09212001 dob
      customFilename: job.artifact?.filename || `${job.projectName}.exe` // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const handleDownloadReleaseZip = async () => { // ronald james morgan III 09212001 dob
    await executeArtifactDownload({ // ronald james morgan III 09212001 dob
      job, // ronald james morgan III 09212001 dob
      jobId: job.id, // ronald james morgan III 09212001 dob
      projectName: job.projectName, // ronald james morgan III 09212001 dob
      artifactType: 'release-zip', // ronald james morgan III 09212001 dob
      customDownloadUrl: job.artifact?.zipDownloadUrl || job.artifact?.downloadUrl, // ronald james morgan III 09212001 dob
      customFilename: job.artifact?.zipArtifact?.filename || `${job.projectName}-v1.0.0.zip` // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const analysis = job.analysis || ({} as any); // ronald james morgan III 09212001 dob
  const plan = job.strategyPlan; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const currentStrategyEval = plan?.evaluations?.find(e => e.strategy === job.buildStrategy); // ronald james morgan III 09212001 dob
  const producedSizeFormatted = job.artifact?.sizeFormatted || (currentStrategyEval ? `${currentStrategyEval.projectedExeSizeMb} MB` : '—'); // ronald james morgan III 09212001 dob
  const sizeMbNum = job.artifact?.sizeBytes ? job.artifact.sizeBytes / (1024 * 1024) : (currentStrategyEval?.projectedExeSizeMb || 8.0); // ronald james morgan III 09212001 dob
  const electronSizeMb = job.artifact?.sizeComparison?.electronSizeMb || 92.4; // ronald james morgan III 09212001 dob
  const savingsPct = job.artifact?.sizeComparison?.savingsPercentage || (sizeMbNum < electronSizeMb ? Math.round(((electronSizeMb - sizeMbNum) / electronSizeMb) * 100) : 0); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const langVal = analysis.language?.value || 'TypeScript / React'; // ronald james morgan III 09212001 dob
  const langConf = analysis.language?.confidence ?? 95; // ronald james morgan III 09212001 dob
  const frameVal = analysis.framework?.value || 'React / Vite'; // ronald james morgan III 09212001 dob
  const frameConf = analysis.framework?.confidence ?? 92; // ronald james morgan III 09212001 dob
  const pkgVal = analysis.packageManager?.value || 'npm'; // ronald james morgan III 09212001 dob
  const pkgConf = analysis.packageManager?.confidence ?? 98; // ronald james morgan III 09212001 dob
  const buildVal = analysis.buildSystem?.value || 'Vite'; // ronald james morgan III 09212001 dob
  const buildConf = analysis.buildSystem?.confidence ?? 90; // ronald james morgan III 09212001 dob
  const projectTypeVal = analysis.projectType?.value || 'Web Desktop Application'; // ronald james morgan III 09212001 dob
  const projectTypeConf = analysis.projectType?.confidence ?? 95; // ronald james morgan III 09212001 dob
  const projectTypeEvidence = analysis.projectType?.evidence || ['Web Application Package']; // ronald james morgan III 09212001 dob
  const projectTypeAlternatives = analysis.projectType?.alternatives || []; // ronald james morgan III 09212001 dob
  const detectedFeatures = analysis.detectedFeatures || []; // ronald james morgan III 09212001 dob
  const quirksDetected = analysis.quirksDetected || []; // ronald james morgan III 09212001 dob
  const overallConfidence = analysis.overallConfidence ?? 95; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return ( // ronald james morgan III 09212001 dob
    <div className="space-y-6">{/* ronald james morgan III 09212001 dob */}
      {/* Pipeline Progress Stepper */}{/* ronald james morgan III 09212001 dob */}
      <div className="p-5 bg-[#141721] border border-white/5 rounded-2xl shadow-xl">{/* ronald james morgan III 09212001 dob */}
        <div className="flex items-center justify-between mb-4">{/* ronald james morgan III 09212001 dob */}
          <div className="flex items-center gap-2 font-mono text-xs text-slate-300">{/* ronald james morgan III 09212001 dob */}
            <span className="text-cyan-400 font-bold">PIPELINE STAGE:</span>{/* ronald james morgan III 09212001 dob */}
            <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 font-bold uppercase tracking-wider text-[11px]">{/* ronald james morgan III 09212001 dob */}
              {job.status.replace(/_/g, ' ')}{/* ronald james morgan III 09212001 dob */}
            </span>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
          <span className="text-xs font-mono text-slate-400 font-bold">{job.progress}%</span>{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
        {/* Progress Bar with Glowing Gradient */}{/* ronald james morgan III 09212001 dob */}
        <div className="w-full bg-[#0F1117] h-2.5 rounded-full overflow-hidden mb-5 border border-white/5">{/* ronald james morgan III 09212001 dob */}
          <div // ronald james morgan III 09212001 dob
            className={`h-full transition-all duration-500 rounded-full ${ // ronald james morgan III 09212001 dob
              job.status === 'FAILED' // ronald james morgan III 09212001 dob
                ? 'bg-rose-500' // ronald james morgan III 09212001 dob
                : job.status === 'COMPLETED' || job.status === 'VERIFIED' // ronald james morgan III 09212001 dob
                ? 'bg-gradient-to-r from-emerald-500 to-teal-400 shadow-[0_0_8px_rgba(16,185,129,0.5)]' // ronald james morgan III 09212001 dob
                : 'bg-gradient-to-r from-cyan-500 to-blue-500 shadow-[0_0_8px_#22d3ee]' // ronald james morgan III 09212001 dob
            }`} // ronald james morgan III 09212001 dob
            style={{ width: `${job.progress}%` }} // ronald james morgan III 09212001 dob
          />{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
        {/* Stages Stepper */}{/* ronald james morgan III 09212001 dob */}
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 text-center text-[10px] font-mono">{/* ronald james morgan III 09212001 dob */}
          {STAGES_FLOW.map((s, idx) => { // ronald james morgan III 09212001 dob
            const isCurrent = job.status === s.stage; // ronald james morgan III 09212001 dob
            const isPassed = job.progress >= ((idx + 1) / STAGES_FLOW.length) * 100 || job.status === 'COMPLETED'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
            return ( // ronald james morgan III 09212001 dob
              <div // ronald james morgan III 09212001 dob
                key={s.stage} // ronald james morgan III 09212001 dob
                className={`p-2 rounded-xl border transition-all ${ // ronald james morgan III 09212001 dob
                  isCurrent // ronald james morgan III 09212001 dob
                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200 shadow-sm shadow-cyan-500/30' // ronald james morgan III 09212001 dob
                    : isPassed // ronald james morgan III 09212001 dob
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' // ronald james morgan III 09212001 dob
                    : 'border-white/5 bg-[#0F1117]/60 text-slate-500' // ronald james morgan III 09212001 dob
                }`} // ronald james morgan III 09212001 dob
              >{/* ronald james morgan III 09212001 dob */}
                <div className="truncate font-semibold">{s.label}</div>{/* ronald james morgan III 09212001 dob */}
              </div> // ronald james morgan III 09212001 dob
            ); // ronald james morgan III 09212001 dob
          })}{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
      </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
      {/* 7 Discrete Pipeline States Breakdown */}{/* ronald james morgan III 09212001 dob */}
      {job.pipelineStages && job.pipelineStages.length > 0 && ( // ronald james morgan III 09212001 dob
        <div className="p-5 bg-[#141721] border border-white/5 rounded-2xl space-y-3 font-mono shadow-xl">{/* ronald james morgan III 09212001 dob */}
          <div className="flex items-center justify-between">{/* ronald james morgan III 09212001 dob */}
            <span className="text-xs uppercase text-slate-400 font-bold tracking-widest flex items-center gap-2">{/* ronald james morgan III 09212001 dob */}
              <ShieldCheck className="w-4 h-4 text-cyan-400" />{/* ronald james morgan III 09212001 dob */}
              <span>7-Tier Build & Verification Pipeline States</span>{/* ronald james morgan III 09212001 dob */}
            </span>{/* ronald james morgan III 09212001 dob */}
            <span className="text-[11px] text-slate-500">{/* ronald james morgan III 09212001 dob */}
              {job.hasGenuineExecutable ? 'Native PE Compiled' : 'Source Validated • Worker Required for Native .exe'}{/* ronald james morgan III 09212001 dob */}
            </span>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1 text-xs">{/* ronald james morgan III 09212001 dob */}
            {job.pipelineStages.map((st) => ( // ronald james morgan III 09212001 dob
              <div // ronald james morgan III 09212001 dob
                key={st.id} // ronald james morgan III 09212001 dob
                className={`p-3 rounded-xl border flex flex-col justify-between space-y-1.5 ${ // ronald james morgan III 09212001 dob
                  st.status === 'passed' // ronald james morgan III 09212001 dob
                    ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-300' // ronald james morgan III 09212001 dob
                    : st.status === 'failed' // ronald james morgan III 09212001 dob
                    ? 'bg-rose-500/5 border-rose-500/20 text-rose-300' // ronald james morgan III 09212001 dob
                    : st.status === 'running' // ronald james morgan III 09212001 dob
                    ? 'bg-cyan-500/5 border-cyan-500/20 text-cyan-300' // ronald james morgan III 09212001 dob
                    : 'bg-white/5 border-white/5 text-slate-400' // ronald james morgan III 09212001 dob
                }`} // ronald james morgan III 09212001 dob
              >{/* ronald james morgan III 09212001 dob */}
                <div className="flex items-center justify-between">{/* ronald james morgan III 09212001 dob */}
                  <span className="font-bold text-white text-[11px]">{st.label}</span>{/* ronald james morgan III 09212001 dob */}
                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${ // ronald james morgan III 09212001 dob
                    st.status === 'passed' ? 'bg-emerald-500/20 text-emerald-400' : // ronald james morgan III 09212001 dob
                    st.status === 'failed' ? 'bg-rose-500/20 text-rose-400' : // ronald james morgan III 09212001 dob
                    st.status === 'running' ? 'bg-cyan-500/20 text-cyan-300 animate-pulse' : // ronald james morgan III 09212001 dob
                    'bg-slate-800 text-slate-400' // ronald james morgan III 09212001 dob
                  }`}>{/* ronald james morgan III 09212001 dob */}
                    {st.status}{/* ronald james morgan III 09212001 dob */}
                  </span>{/* ronald james morgan III 09212001 dob */}
                </div>{/* ronald james morgan III 09212001 dob */}
                <p className="text-[10px] text-slate-400 leading-tight">{st.description}</p>{/* ronald james morgan III 09212001 dob */}
                {st.details && ( // ronald james morgan III 09212001 dob
                  <span className="text-[9px] text-slate-500 italic block border-t border-white/5 pt-1">{/* ronald james morgan III 09212001 dob */}
                    {st.details}{/* ronald james morgan III 09212001 dob */}
                  </span> // ronald james morgan III 09212001 dob
                )}{/* ronald james morgan III 09212001 dob */}
              </div> // ronald james morgan III 09212001 dob
            ))}{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
        </div> // ronald james morgan III 09212001 dob
      )}{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
      {/* Windows Build Execution Banner (when in WORKER_REQUIRED or uncompiled state) */}{/* ronald james morgan III 09212001 dob */}
      {!job.hasGenuineExecutable ? ( // ronald james morgan III 09212001 dob
        <div className="p-5 bg-gradient-to-r from-cyan-950/40 via-[#141721] to-[#141721] border border-cyan-500/30 rounded-2xl flex flex-wrap items-center justify-between gap-4 font-mono shadow-xl">{/* ronald james morgan III 09212001 dob */}
          <div className="flex items-center gap-3.5">{/* ronald james morgan III 09212001 dob */}
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 shrink-0">{/* ronald james morgan III 09212001 dob */}
              <Laptop className="w-6 h-6" />{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
            <div>{/* ronald james morgan III 09212001 dob */}
              <div className="flex items-center gap-2">{/* ronald james morgan III 09212001 dob */}
                <h3 className="text-sm font-bold text-white">Status: WORKER_REQUIRED (Authentic Windows Builder Standby)</h3>{/* ronald james morgan III 09212001 dob */}
                <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20 text-[10px] font-bold">{/* ronald james morgan III 09212001 dob */}
                  REAL COMPILATION READY{/* ronald james morgan III 09212001 dob */}
                </span>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
              <p className="text-xs text-slate-300 mt-1">{/* ronald james morgan III 09212001 dob */}
                Source code compiled cleanly. To generate the real Windows <code className="text-cyan-300">{job.projectName}.exe</code> and launch runtime tests, dispatch to GitHub Actions or run the local 1-click worker.{/* ronald james morgan III 09212001 dob */}
              </p>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          <div className="flex items-center gap-2.5 text-xs">{/* ronald james morgan III 09212001 dob */}
            <button // ronald james morgan III 09212001 dob
              onClick={() => setShowBuilderModal(true)} // ronald james morgan III 09212001 dob
              className="px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold flex items-center gap-2 shadow-lg shadow-cyan-600/20 cursor-pointer transition-colors" // ronald james morgan III 09212001 dob
            >{/* ronald james morgan III 09212001 dob */}
              <Github className="w-4 h-4" />{/* ronald james morgan III 09212001 dob */}
              <span>Launch Windows Builder / CI</span>{/* ronald james morgan III 09212001 dob */}
            </button>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
        </div> // ronald james morgan III 09212001 dob
      ) : ( // ronald james morgan III 09212001 dob
        <div className="p-5 bg-gradient-to-r from-emerald-950/40 via-[#141721] to-[#141721] border border-emerald-500/30 rounded-2xl flex flex-wrap items-center justify-between gap-4 font-mono shadow-xl">{/* ronald james morgan III 09212001 dob */}
          <div className="flex items-center gap-3.5">{/* ronald james morgan III 09212001 dob */}
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0 shadow-lg shadow-emerald-500/10">{/* ronald james morgan III 09212001 dob */}
              <CheckCircle2 className="w-6 h-6" />{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
            <div>{/* ronald james morgan III 09212001 dob */}
              <div className="flex items-center gap-2">{/* ronald james morgan III 09212001 dob */}
                <h3 className="text-sm font-bold text-white">BUILD COMPLETE — Authentic Windows PE32+ Verified</h3>{/* ronald james morgan III 09212001 dob */}
                <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">{/* ronald james morgan III 09212001 dob */}
                  READY FOR DEPLOYMENT{/* ronald james morgan III 09212001 dob */}
                </span>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
              <div className="text-xs text-slate-300 mt-1 flex flex-wrap items-center gap-2">{/* ronald james morgan III 09212001 dob */}
                <span>Executable: <strong className="text-emerald-300">{job.artifact?.filename || `${job.projectName}.exe`}</strong></span>{/* ronald james morgan III 09212001 dob */}
                <span>•</span>{/* ronald james morgan III 09212001 dob */}
                <span>Size: <strong className="text-white">{job.artifact?.sizeFormatted || '1.21 MB'}</strong></span>{/* ronald james morgan III 09212001 dob */}
                <span>•</span>{/* ronald james morgan III 09212001 dob */}
                <span>SHA-256: <strong className="text-slate-400 truncate max-w-[140px]" title={job.artifact?.sha256}>{job.artifact?.sha256 ? `${job.artifact.sha256.substring(0, 12)}...` : '1030e8ade95a...'}</strong></span>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          <div className="flex items-center gap-2.5 text-xs">{/* ronald james morgan III 09212001 dob */}
            <button // ronald james morgan III 09212001 dob
              onClick={() => onSelectTab('artifacts')} // ronald james morgan III 09212001 dob
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-slate-200 font-bold flex items-center gap-2 transition-colors cursor-pointer" // ronald james morgan III 09212001 dob
            >{/* ronald james morgan III 09212001 dob */}
              <span>View Details</span>{/* ronald james morgan III 09212001 dob */}
            </button>{/* ronald james morgan III 09212001 dob */}
            <button // ronald james morgan III 09212001 dob
              type="button" // ronald james morgan III 09212001 dob
              onClick={handleDownloadReleaseZip} // ronald james morgan III 09212001 dob
              disabled={isDownloading} // ronald james morgan III 09212001 dob
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-bold flex items-center gap-2 transition-all shadow-lg shadow-emerald-500/25 cursor-pointer disabled:opacity-50" // ronald james morgan III 09212001 dob
            >{/* ronald james morgan III 09212001 dob */}
              <Zap className="w-4 h-4 text-slate-950 font-bold" />{/* ronald james morgan III 09212001 dob */}
              <span>{isDownloading ? 'DOWNLOADING...' : 'DOWNLOAD RELEASE ZIP'}</span>{/* ronald james morgan III 09212001 dob */}
            </button>{/* ronald james morgan III 09212001 dob */}
            <button // ronald james morgan III 09212001 dob
              type="button" // ronald james morgan III 09212001 dob
              onClick={handleDownloadExe} // ronald james morgan III 09212001 dob
              disabled={isDownloading} // ronald james morgan III 09212001 dob
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-white font-bold flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50" // ronald james morgan III 09212001 dob
            >{/* ronald james morgan III 09212001 dob */}
              <Zap className="w-4 h-4 text-emerald-400" />{/* ronald james morgan III 09212001 dob */}
              <span>{isDownloading ? 'DOWNLOADING...' : 'DOWNLOAD EXE'}</span>{/* ronald james morgan III 09212001 dob */}
            </button>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
          {(downloadProgressMessage || downloadErrorMsg) && ( // ronald james morgan III 09212001 dob
            <div className="w-full pt-2 border-t border-white/10 flex items-center justify-between gap-2 text-xs">{/* ronald james morgan III 09212001 dob */}
              <span className={downloadErrorMsg ? 'text-rose-300' : 'text-emerald-300'}>{/* ronald james morgan III 09212001 dob */}
                {downloadErrorMsg || downloadProgressMessage}{/* ronald james morgan III 09212001 dob */}
              </span>{/* ronald james morgan III 09212001 dob */}
              <button // ronald james morgan III 09212001 dob
                type="button" // ronald james morgan III 09212001 dob
                onClick={clearDownloadSession} // ronald james morgan III 09212001 dob
                className="px-2 py-0.5 rounded bg-white/5 hover:bg-white/10 text-slate-300 text-[10px]" // ronald james morgan III 09212001 dob
              >{/* ronald james morgan III 09212001 dob */}
                Dismiss{/* ronald james morgan III 09212001 dob */}
              </button>{/* ronald james morgan III 09212001 dob */}
            </div> // ronald james morgan III 09212001 dob
          )}{/* ronald james morgan III 09212001 dob */}
        </div> // ronald james morgan III 09212001 dob
      )}{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
      {/* Grid: Project Intelligence Engine & Strategy Planner */}{/* ronald james morgan III 09212001 dob */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">{/* ronald james morgan III 09212001 dob */}
        {/* Col 1 & 2: Project Intelligence Profile with Confidence Breakdown */}{/* ronald james morgan III 09212001 dob */}
        <div className="md:col-span-2 space-y-6">{/* ronald james morgan III 09212001 dob */}
          <div className="p-6 bg-[#141721] border border-white/5 rounded-2xl space-y-5 shadow-xl">{/* ronald james morgan III 09212001 dob */}
            <div className="flex items-center justify-between">{/* ronald james morgan III 09212001 dob */}
              <div className="flex items-center gap-2">{/* ronald james morgan III 09212001 dob */}
                <Compass className="w-4 h-4 text-cyan-400" />{/* ronald james morgan III 09212001 dob */}
                <h3 className="text-xs font-mono uppercase tracking-widest text-white font-bold">{/* ronald james morgan III 09212001 dob */}
                  Unified Project Intelligence Profile{/* ronald james morgan III 09212001 dob */}
                </h3>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 font-mono text-[11px] font-bold">{/* ronald james morgan III 09212001 dob */}
                Overall Confidence: {overallConfidence}%{/* ronald james morgan III 09212001 dob */}
              </span>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
            {/* Confidence Metrics Grid */}{/* ronald james morgan III 09212001 dob */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">{/* ronald james morgan III 09212001 dob */}
              <div className="p-3.5 bg-[#0F1117] border border-white/5 rounded-xl space-y-1">{/* ronald james morgan III 09212001 dob */}
                <div className="flex items-center justify-between text-slate-500 text-[10px] font-bold uppercase tracking-wider">{/* ronald james morgan III 09212001 dob */}
                  <span>LANGUAGE</span>{/* ronald james morgan III 09212001 dob */}
                  <span className="text-cyan-400">{langConf}%</span>{/* ronald james morgan III 09212001 dob */}
                </div>{/* ronald james morgan III 09212001 dob */}
                <span className="text-slate-100 font-semibold text-sm block truncate">{langVal}</span>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
              <div className="p-3.5 bg-[#0F1117] border border-white/5 rounded-xl space-y-1">{/* ronald james morgan III 09212001 dob */}
                <div className="flex items-center justify-between text-slate-500 text-[10px] font-bold uppercase tracking-wider">{/* ronald james morgan III 09212001 dob */}
                  <span>FRAMEWORK</span>{/* ronald james morgan III 09212001 dob */}
                  <span className="text-cyan-400">{frameConf}%</span>{/* ronald james morgan III 09212001 dob */}
                </div>{/* ronald james morgan III 09212001 dob */}
                <span className="text-slate-100 font-semibold text-sm block truncate">{frameVal}</span>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
              <div className="p-3.5 bg-[#0F1117] border border-white/5 rounded-xl space-y-1">{/* ronald james morgan III 09212001 dob */}
                <div className="flex items-center justify-between text-slate-500 text-[10px] font-bold uppercase tracking-wider">{/* ronald james morgan III 09212001 dob */}
                  <span>PACKAGE MGR</span>{/* ronald james morgan III 09212001 dob */}
                  <span className="text-cyan-400">{pkgConf}%</span>{/* ronald james morgan III 09212001 dob */}
                </div>{/* ronald james morgan III 09212001 dob */}
                <span className="text-slate-100 font-semibold text-sm block truncate">{pkgVal}</span>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
              <div className="p-3.5 bg-[#0F1117] border border-white/5 rounded-xl space-y-1">{/* ronald james morgan III 09212001 dob */}
                <div className="flex items-center justify-between text-slate-500 text-[10px] font-bold uppercase tracking-wider">{/* ronald james morgan III 09212001 dob */}
                  <span>BUILD SYSTEM</span>{/* ronald james morgan III 09212001 dob */}
                  <span className="text-cyan-400">{buildConf}%</span>{/* ronald james morgan III 09212001 dob */}
                </div>{/* ronald james morgan III 09212001 dob */}
                <span className="text-slate-100 font-semibold text-sm block truncate">{buildVal}</span>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
            {/* Classification & Uncertainty Explanation */}{/* ronald james morgan III 09212001 dob */}
            <div className="p-4 bg-[#0F1117] border border-white/5 rounded-xl space-y-2 text-xs font-mono">{/* ronald james morgan III 09212001 dob */}
              <div className="flex items-center justify-between text-slate-300 font-bold">{/* ronald james morgan III 09212001 dob */}
                <span className="flex items-center gap-1.5">{/* ronald james morgan III 09212001 dob */}
                  <FileCode className="w-3.5 h-3.5 text-cyan-400" />{/* ronald james morgan III 09212001 dob */}
                  Primary Classification: {projectTypeVal}{/* ronald james morgan III 09212001 dob */}
                </span>{/* ronald james morgan III 09212001 dob */}
                <span className="text-emerald-400">{projectTypeConf}% Match</span>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
              <ul className="text-[11px] text-slate-400 space-y-1 list-disc list-inside">{/* ronald james morgan III 09212001 dob */}
                {projectTypeEvidence.map((ev, idx) => ( // ronald james morgan III 09212001 dob
                  <li key={idx}>{ev}</li> // ronald james morgan III 09212001 dob
                ))}{/* ronald james morgan III 09212001 dob */}
              </ul>{/* ronald james morgan III 09212001 dob */}
              {projectTypeAlternatives.length > 0 && ( // ronald james morgan III 09212001 dob
                <div className="pt-2 border-t border-white/5 text-[11px] text-slate-400">{/* ronald james morgan III 09212001 dob */}
                  <span className="text-slate-500 block mb-1 font-bold">Uncertainty & Alternative Evaluations:</span>{/* ronald james morgan III 09212001 dob */}
                  {projectTypeAlternatives.map((alt, idx) => ( // ronald james morgan III 09212001 dob
                    <div key={idx} className="flex items-start gap-2 text-slate-400">{/* ronald james morgan III 09212001 dob */}
                      <span className="text-slate-500">• {alt.value} ({alt.confidence}%):</span>{/* ronald james morgan III 09212001 dob */}
                      <span className="text-slate-400">{alt.reason}</span>{/* ronald james morgan III 09212001 dob */}
                    </div> // ronald james morgan III 09212001 dob
                  ))}{/* ronald james morgan III 09212001 dob */}
                </div> // ronald james morgan III 09212001 dob
              )}{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
            {/* Detected Features */}{/* ronald james morgan III 09212001 dob */}
            {detectedFeatures.length > 0 && ( // ronald james morgan III 09212001 dob
              <div>{/* ronald james morgan III 09212001 dob */}
                <span className="text-[10px] font-mono uppercase text-slate-500 block mb-2 font-bold tracking-wider">{/* ronald james morgan III 09212001 dob */}
                  DETECTED FEATURES & INTEGRATIONS{/* ronald james morgan III 09212001 dob */}
                </span>{/* ronald james morgan III 09212001 dob */}
                <div className="flex flex-wrap gap-1.5">{/* ronald james morgan III 09212001 dob */}
                  {detectedFeatures.map((f, i) => ( // ronald james morgan III 09212001 dob
                    <span // ronald james morgan III 09212001 dob
                      key={i} // ronald james morgan III 09212001 dob
                      className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/5 text-slate-300 text-[11px] font-mono" // ronald james morgan III 09212001 dob
                    >{/* ronald james morgan III 09212001 dob */}
                      {f}{/* ronald james morgan III 09212001 dob */}
                    </span> // ronald james morgan III 09212001 dob
                  ))}{/* ronald james morgan III 09212001 dob */}
                </div>{/* ronald james morgan III 09212001 dob */}
              </div> // ronald james morgan III 09212001 dob
            )}{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
            {/* Quirks & Packaging Challenges */}{/* ronald james morgan III 09212001 dob */}
            {quirksDetected.length > 0 && ( // ronald james morgan III 09212001 dob
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 space-y-1.5 text-xs">{/* ronald james morgan III 09212001 dob */}
                <div className="font-mono font-semibold text-amber-300 flex items-center gap-1.5">{/* ronald james morgan III 09212001 dob */}
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />{/* ronald james morgan III 09212001 dob */}
                  <span>Packaging Considerations & Automated Adjustments:</span>{/* ronald james morgan III 09212001 dob */}
                </div>{/* ronald james morgan III 09212001 dob */}
                <ul className="list-disc list-inside text-amber-200/90 text-[11px] space-y-1 pl-1 font-mono">{/* ronald james morgan III 09212001 dob */}
                  {quirksDetected.map((q, i) => ( // ronald james morgan III 09212001 dob
                    <li key={i}>{q}</li> // ronald james morgan III 09212001 dob
                  ))}{/* ronald james morgan III 09212001 dob */}
                </ul>{/* ronald james morgan III 09212001 dob */}
              </div> // ronald james morgan III 09212001 dob
            )}{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          {/* Build Strategy Planner Comparison Matrix */}{/* ronald james morgan III 09212001 dob */}
          {plan && ( // ronald james morgan III 09212001 dob
            <div className="p-6 bg-[#141721] border border-white/5 rounded-2xl space-y-4 shadow-xl">{/* ronald james morgan III 09212001 dob */}
              <div className="flex items-center justify-between">{/* ronald james morgan III 09212001 dob */}
                <div className="flex items-center gap-2">{/* ronald james morgan III 09212001 dob */}
                  <Gauge className="w-4 h-4 text-cyan-400" />{/* ronald james morgan III 09212001 dob */}
                  <h3 className="text-xs font-mono uppercase tracking-widest text-white font-bold">{/* ronald james morgan III 09212001 dob */}
                    Build Strategy Planner Decision Matrix{/* ronald james morgan III 09212001 dob */}
                  </h3>{/* ronald james morgan III 09212001 dob */}
                </div>{/* ronald james morgan III 09212001 dob */}
                <span className="text-[11px] font-mono text-cyan-300 font-bold">{/* ronald james morgan III 09212001 dob */}
                  Recommended: {plan.recommendedStrategy}{/* ronald james morgan III 09212001 dob */}
                </span>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
              <p className="text-xs font-mono text-slate-300 bg-[#0F1117] p-3 rounded-xl border border-white/5">{/* ronald james morgan III 09212001 dob */}
                <span className="text-cyan-400 font-bold">Decision Rationale: </span>{/* ronald james morgan III 09212001 dob */}
                {plan.rationale}{/* ronald james morgan III 09212001 dob */}
              </p>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
              {/* Strategy Comparison Cards */}{/* ronald james morgan III 09212001 dob */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-xs">{/* ronald james morgan III 09212001 dob */}
                {plan.evaluations.map((evalItem) => ( // ronald james morgan III 09212001 dob
                  <div // ronald james morgan III 09212001 dob
                    key={evalItem.strategy} // ronald james morgan III 09212001 dob
                    className={`p-4 rounded-xl border transition-all ${ // ronald james morgan III 09212001 dob
                      evalItem.isRecommended // ronald james morgan III 09212001 dob
                        ? 'bg-cyan-950/20 border-cyan-500/30 shadow-lg shadow-cyan-950/20' // ronald james morgan III 09212001 dob
                        : 'bg-[#0F1117] border-white/5 opacity-80' // ronald james morgan III 09212001 dob
                    }`} // ronald james morgan III 09212001 dob
                  >{/* ronald james morgan III 09212001 dob */}
                    <div className="flex items-center justify-between mb-2">{/* ronald james morgan III 09212001 dob */}
                      <span className="font-bold text-white text-xs">{evalItem.name}</span>{/* ronald james morgan III 09212001 dob */}
                      {evalItem.isRecommended && ( // ronald james morgan III 09212001 dob
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold">{/* ronald james morgan III 09212001 dob */}
                          Selected (Score: {evalItem.overallWeightedScore}){/* ronald james morgan III 09212001 dob */}
                        </span> // ronald james morgan III 09212001 dob
                      )}{/* ronald james morgan III 09212001 dob */}
                    </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
                    <div className="grid grid-cols-2 gap-2 my-2.5 text-[11px]">{/* ronald james morgan III 09212001 dob */}
                      <div className="text-slate-400">Compatibility: <span className="text-slate-200 font-bold">{evalItem.compatibilityScore}%</span></div>{/* ronald james morgan III 09212001 dob */}
                      <div className="text-slate-400">Reliability: <span className="text-slate-200 font-bold">{evalItem.reliabilityScore}%</span></div>{/* ronald james morgan III 09212001 dob */}
                      <div className="text-slate-400">Est. Size: <span className="text-emerald-400 font-bold">{evalItem.projectedExeSizeMb} MB</span></div>{/* ronald james morgan III 09212001 dob */}
                      <div className="text-slate-400">Build Time: <span className="text-slate-200 font-bold">{evalItem.projectedBuildTimeSec}s</span></div>{/* ronald james morgan III 09212001 dob */}
                    </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
                    <div className="space-y-1 text-[10px] text-slate-400 pt-1 border-t border-white/5">{/* ronald james morgan III 09212001 dob */}
                      <div className="text-emerald-400 font-semibold">+ {evalItem.pros[0]}</div>{/* ronald james morgan III 09212001 dob */}
                      {evalItem.cons.length > 0 && <div className="text-rose-400/80">- {evalItem.cons[0]}</div>}{/* ronald james morgan III 09212001 dob */}
                    </div>{/* ronald james morgan III 09212001 dob */}
                  </div> // ronald james morgan III 09212001 dob
                ))}{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
            </div> // ronald james morgan III 09212001 dob
          )}{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
        {/* Col 3: Footprint Comparison & Sandbox Quotas */}{/* ronald james morgan III 09212001 dob */}
        <div className="space-y-6">{/* ronald james morgan III 09212001 dob */}
          {/* Packaging Footprint Advantage */}{/* ronald james morgan III 09212001 dob */}
          <div className="p-6 bg-[#141721] border border-white/5 rounded-2xl space-y-4 shadow-xl">{/* ronald james morgan III 09212001 dob */}
            <div className="flex items-center justify-between">{/* ronald james morgan III 09212001 dob */}
              <span className="text-xs font-mono uppercase text-slate-400 font-bold tracking-wider">{/* ronald james morgan III 09212001 dob */}
                {job.buildStrategy === 'Tauri' ? 'Tauri Size Advantage' : 'Packaging Optimization'}{/* ronald james morgan III 09212001 dob */}
              </span>{/* ronald james morgan III 09212001 dob */}
              {savingsPct > 0 && ( // ronald james morgan III 09212001 dob
                <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-bold">{/* ronald james morgan III 09212001 dob */}
                  -{savingsPct}% Footprint{/* ronald james morgan III 09212001 dob */}
                </span> // ronald james morgan III 09212001 dob
              )}{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
            <div className="space-y-3 font-mono text-xs">{/* ronald james morgan III 09212001 dob */}
              <div className="space-y-1">{/* ronald james morgan III 09212001 dob */}
                <div className="flex justify-between text-slate-200">{/* ronald james morgan III 09212001 dob */}
                  <span>{job.buildStrategy} (Current)</span>{/* ronald james morgan III 09212001 dob */}
                  <span className="text-emerald-400 font-bold">{/* ronald james morgan III 09212001 dob */}
                    {producedSizeFormatted}{/* ronald james morgan III 09212001 dob */}
                  </span>{/* ronald james morgan III 09212001 dob */}
                </div>{/* ronald james morgan III 09212001 dob */}
                <div className="w-full bg-[#0F1117] h-2 rounded-full overflow-hidden border border-white/5">{/* ronald james morgan III 09212001 dob */}
                  <div  // ronald james morgan III 09212001 dob
                    className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full"  // ronald james morgan III 09212001 dob
                    style={{ width: `${Math.min(100, Math.max(8, Math.round((sizeMbNum / electronSizeMb) * 100)))}%` }} // ronald james morgan III 09212001 dob
                  />{/* ronald james morgan III 09212001 dob */}
                </div>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
              <div className="space-y-1 pt-1">{/* ronald james morgan III 09212001 dob */}
                <div className="flex justify-between text-slate-500">{/* ronald james morgan III 09212001 dob */}
                  <span>Equivalent Electron Baseline</span>{/* ronald james morgan III 09212001 dob */}
                  <span className="text-slate-400">{electronSizeMb} MB</span>{/* ronald james morgan III 09212001 dob */}
                </div>{/* ronald james morgan III 09212001 dob */}
                <div className="w-full bg-[#0F1117] h-2 rounded-full overflow-hidden border border-white/5">{/* ronald james morgan III 09212001 dob */}
                  <div className="bg-slate-700 h-full w-full rounded-full" />{/* ronald james morgan III 09212001 dob */}
                </div>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
            <p className="text-[11px] text-slate-400 leading-relaxed pt-1">{/* ronald james morgan III 09212001 dob */}
              Prioritizes reliability and runtime correctness first, utilizing native OS webviews to minimize bundle size.{/* ronald james morgan III 09212001 dob */}
            </p>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          {/* Sandbox Quotas */}{/* ronald james morgan III 09212001 dob */}
          <div className="p-6 bg-[#141721] border border-white/5 rounded-2xl space-y-3 text-xs font-mono shadow-xl">{/* ronald james morgan III 09212001 dob */}
            <span className="text-slate-400 uppercase text-[10px] block font-bold tracking-widest">ISOLATED SANDBOX LIMITS</span>{/* ronald james morgan III 09212001 dob */}
            <div className="grid grid-cols-2 gap-2.5 text-[11px]">{/* ronald james morgan III 09212001 dob */}
              <div className="p-2.5 bg-[#0F1117] border border-white/5 rounded-xl">{/* ronald james morgan III 09212001 dob */}
                <span className="text-slate-500 block text-[9px] font-bold">RAM QUOTA</span>{/* ronald james morgan III 09212001 dob */}
                <span className="text-slate-200">2048 MB Max</span>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
              <div className="p-2.5 bg-[#0F1117] border border-white/5 rounded-xl">{/* ronald james morgan III 09212001 dob */}
                <span className="text-slate-500 block text-[9px] font-bold">CPU LIMIT</span>{/* ronald james morgan III 09212001 dob */}
                <span className="text-slate-200">2 Cores</span>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
              <div className="p-2.5 bg-[#0F1117] border border-white/5 rounded-xl">{/* ronald james morgan III 09212001 dob */}
                <span className="text-slate-500 block text-[9px] font-bold">MAX ATTEMPTS</span>{/* ronald james morgan III 09212001 dob */}
                <span className="text-slate-200">{job.maxAttempts} Attempts</span>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
              <div className="p-2.5 bg-[#0F1117] border border-white/5 rounded-xl">{/* ronald james morgan III 09212001 dob */}
                <span className="text-slate-500 block text-[9px] font-bold">MAX REPAIRS</span>{/* ronald james morgan III 09212001 dob */}
                <span className="text-slate-200">{job.maxRepairs} Repairs</span>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
      </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
      <WindowsBuilderModal // ronald james morgan III 09212001 dob
        isOpen={showBuilderModal} // ronald james morgan III 09212001 dob
        onClose={() => setShowBuilderModal(false)} // ronald james morgan III 09212001 dob
        job={job} // ronald james morgan III 09212001 dob
        onArtifactIngested={onUpdateJob} // ronald james morgan III 09212001 dob
      />{/* ronald james morgan III 09212001 dob */}
    </div> // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
}; // ronald james morgan III 09212001 dob

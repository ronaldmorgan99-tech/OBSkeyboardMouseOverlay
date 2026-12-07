import React, { useState } from 'react'; // ronald james morgan III 09212001 dob
import {  // ronald james morgan III 09212001 dob
  ArrowLeft,  // ronald james morgan III 09212001 dob
  RefreshCw,  // ronald james morgan III 09212001 dob
  StopCircle,  // ronald james morgan III 09212001 dob
  Download,  // ronald james morgan III 09212001 dob
  Terminal,  // ronald james morgan III 09212001 dob
  Sparkles,  // ronald james morgan III 09212001 dob
  ShieldCheck,  // ronald james morgan III 09212001 dob
  FileCode,  // ronald james morgan III 09212001 dob
  Binary,  // ronald james morgan III 09212001 dob
  Settings,  // ronald james morgan III 09212001 dob
  LayoutDashboard, // ronald james morgan III 09212001 dob
  CheckCircle2, // ronald james morgan III 09212001 dob
  Clock, // ronald james morgan III 09212001 dob
  HardDrive, // ronald james morgan III 09212001 dob
  Github // ronald james morgan III 09212001 dob
} from 'lucide-react'; // ronald james morgan III 09212001 dob
import { BuildJob } from '../types/build'; // ronald james morgan III 09212001 dob
import { downloadBuildArtifact } from '../services/desktopArtifactDownloader'; // ronald james morgan III 09212001 dob
import { useArtifactDownload } from '../services/artifactDownloadManager'; // ronald james morgan III 09212001 dob
import { WindowsBuilderModal } from './WindowsBuilderModal'; // ronald james morgan III 09212001 dob
import { OverviewTab } from './tabs/OverviewTab'; // ronald james morgan III 09212001 dob
import { BuildLogTab } from './tabs/BuildLogTab'; // ronald james morgan III 09212001 dob
import { AiDiagnosisTab } from './tabs/AiDiagnosisTab'; // ronald james morgan III 09212001 dob
import { RuntimeTestsTab } from './tabs/RuntimeTestsTab'; // ronald james morgan III 09212001 dob
import { FilesTab } from './tabs/FilesTab'; // ronald james morgan III 09212001 dob
import { ArtifactTab } from './tabs/ArtifactTab'; // ronald james morgan III 09212001 dob
import { ConfigTab } from './tabs/ConfigTab'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
interface BuildViewProps { // ronald james morgan III 09212001 dob
  job: BuildJob; // ronald james morgan III 09212001 dob
  onBack: () => void; // ronald james morgan III 09212001 dob
  onCancel: () => void; // ronald james morgan III 09212001 dob
  onRebuild: () => void; // ronald james morgan III 09212001 dob
  onRebuildWithOptions: (options: any) => void; // ronald james morgan III 09212001 dob
  onUpdateJob?: (job: BuildJob) => void; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
type TabType = 'overview' | 'logs' | 'ai-diagnosis' | 'tests' | 'files' | 'artifacts' | 'config'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const BuildView: React.FC<BuildViewProps> = ({ // ronald james morgan III 09212001 dob
  job, // ronald james morgan III 09212001 dob
  onBack, // ronald james morgan III 09212001 dob
  onCancel, // ronald james morgan III 09212001 dob
  onRebuild, // ronald james morgan III 09212001 dob
  onRebuildWithOptions, // ronald james morgan III 09212001 dob
  onUpdateJob // ronald james morgan III 09212001 dob
}) => { // ronald james morgan III 09212001 dob
  const [activeTab, setActiveTab] = useState<TabType>('overview'); // ronald james morgan III 09212001 dob
  const [showBuilderModal, setShowBuilderModal] = useState(false); // ronald james morgan III 09212001 dob
  const { // ronald james morgan III 09212001 dob
    isDownloading: isDownloadingTopExe, // ronald james morgan III 09212001 dob
    startDownload: executeArtifactDownload // ronald james morgan III 09212001 dob
  } = useArtifactDownload(job.id); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const handleDownloadTopExe = async () => { // ronald james morgan III 09212001 dob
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
  const handleDownloadTopZip = async () => { // ronald james morgan III 09212001 dob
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
  const isCompleted = job.status === 'COMPLETED' || job.status === 'VERIFIED'; // ronald james morgan III 09212001 dob
  const isWorkerRequired = job.status === 'WORKER_REQUIRED'; // ronald james morgan III 09212001 dob
  const isRunning = !['COMPLETED', 'VERIFIED', 'WORKER_REQUIRED', 'FAILED', 'CANCELLED', 'UNSUPPORTED'].includes(job.status); // ronald james morgan III 09212001 dob
  const hasRepairs = job.repairs.length > 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const tabs: { id: TabType; label: string; icon: any; count?: number }[] = [ // ronald james morgan III 09212001 dob
    { id: 'overview', label: 'Overview', icon: LayoutDashboard }, // ronald james morgan III 09212001 dob
    { id: 'logs', label: 'Build Log', icon: Terminal, count: job.logs.length }, // ronald james morgan III 09212001 dob
    { id: 'ai-diagnosis', label: 'AI Diagnosis & Repairs', icon: Sparkles, count: job.repairs.length }, // ronald james morgan III 09212001 dob
    { id: 'tests', label: 'Runtime Tests', icon: ShieldCheck, count: job.smokeTests.length }, // ronald james morgan III 09212001 dob
    { id: 'files', label: 'Files', icon: FileCode, count: Object.keys(job.sourceFiles).length }, // ronald james morgan III 09212001 dob
    { id: 'artifacts', label: 'Artifacts', icon: Binary }, // ronald james morgan III 09212001 dob
    { id: 'config', label: 'Settings', icon: Settings } // ronald james morgan III 09212001 dob
  ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return ( // ronald james morgan III 09212001 dob
    <div className="space-y-6">{/* ronald james morgan III 09212001 dob */}
      {/* Top Navigation & Status Bar */}{/* ronald james morgan III 09212001 dob */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/5">{/* ronald james morgan III 09212001 dob */}
        <div className="flex items-center gap-3">{/* ronald james morgan III 09212001 dob */}
          <button // ronald james morgan III 09212001 dob
            onClick={onBack} // ronald james morgan III 09212001 dob
            className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-400 hover:text-slate-200 transition-colors" // ronald james morgan III 09212001 dob
          >{/* ronald james morgan III 09212001 dob */}
            <ArrowLeft className="w-4 h-4" />{/* ronald james morgan III 09212001 dob */}
          </button>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          <div>{/* ronald james morgan III 09212001 dob */}
            <div className="flex items-center gap-2.5">{/* ronald james morgan III 09212001 dob */}
              <h1 className="text-xl font-bold font-mono text-white tracking-tight">{/* ronald james morgan III 09212001 dob */}
                {job.projectName}{/* ronald james morgan III 09212001 dob */}
              </h1>{/* ronald james morgan III 09212001 dob */}
              <span // ronald james morgan III 09212001 dob
                className={`px-2.5 py-0.5 rounded-full text-xs font-mono font-bold uppercase border ${ // ronald james morgan III 09212001 dob
                  isCompleted // ronald james morgan III 09212001 dob
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' // ronald james morgan III 09212001 dob
                    : isWorkerRequired // ronald james morgan III 09212001 dob
                    ? 'bg-amber-500/10 text-amber-300 border-amber-500/30' // ronald james morgan III 09212001 dob
                    : isRunning // ronald james morgan III 09212001 dob
                    ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30 animate-pulse' // ronald james morgan III 09212001 dob
                    : 'bg-rose-500/10 text-rose-400 border-rose-500/30' // ronald james morgan III 09212001 dob
                }`} // ronald james morgan III 09212001 dob
              >{/* ronald james morgan III 09212001 dob */}
                {job.status.replace(/_/g, ' ')}{/* ronald james morgan III 09212001 dob */}
              </span>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
            <div className="flex items-center gap-3 text-xs font-mono text-slate-400 mt-1">{/* ronald james morgan III 09212001 dob */}
              <span>Type: <strong className="text-slate-200">{job.analysis.framework?.value || 'Unknown'} ({job.analysis.language?.value || 'Unknown'})</strong></span>{/* ronald james morgan III 09212001 dob */}
              <span>•</span>{/* ronald james morgan III 09212001 dob */}
              <span>Target: <strong className="text-slate-200">{job.targetArch}</strong></span>{/* ronald james morgan III 09212001 dob */}
              <span>•</span>{/* ronald james morgan III 09212001 dob */}
              <span>Packaging: <strong className="text-cyan-400">{job.buildStrategy}</strong></span>{/* ronald james morgan III 09212001 dob */}
              {job.artifact && ( // ronald james morgan III 09212001 dob
                <>{/* ronald james morgan III 09212001 dob */}
                  <span>•</span>{/* ronald james morgan III 09212001 dob */}
                  <span>EXE Size: <strong className="text-emerald-400">{job.artifact.sizeFormatted}</strong></span>{/* ronald james morgan III 09212001 dob */}
                </> // ronald james morgan III 09212001 dob
              )}{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
        {/* Action Buttons */}{/* ronald james morgan III 09212001 dob */}
        <div className="flex items-center gap-2.5 font-mono text-xs">{/* ronald james morgan III 09212001 dob */}
          {isRunning ? ( // ronald james morgan III 09212001 dob
            <button // ronald james morgan III 09212001 dob
              onClick={onCancel} // ronald james morgan III 09212001 dob
              className="px-4 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 flex items-center gap-2 transition-colors font-semibold" // ronald james morgan III 09212001 dob
            >{/* ronald james morgan III 09212001 dob */}
              <StopCircle className="w-4 h-4" />{/* ronald james morgan III 09212001 dob */}
              <span>Cancel Build</span>{/* ronald james morgan III 09212001 dob */}
            </button> // ronald james morgan III 09212001 dob
          ) : ( // ronald james morgan III 09212001 dob
            <>{/* ronald james morgan III 09212001 dob */}
              <button // ronald james morgan III 09212001 dob
                onClick={onRebuild} // ronald james morgan III 09212001 dob
                className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 flex items-center gap-2 transition-colors font-medium" // ronald james morgan III 09212001 dob
              >{/* ronald james morgan III 09212001 dob */}
                <RefreshCw className="w-4 h-4 text-cyan-400" />{/* ronald james morgan III 09212001 dob */}
                <span>Rebuild Project</span>{/* ronald james morgan III 09212001 dob */}
              </button>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
              {!isCompleted && ( // ronald james morgan III 09212001 dob
                <button // ronald james morgan III 09212001 dob
                  onClick={() => setShowBuilderModal(true)} // ronald james morgan III 09212001 dob
                  className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold flex items-center gap-2 shadow-lg shadow-cyan-600/20 cursor-pointer transition-colors" // ronald james morgan III 09212001 dob
                >{/* ronald james morgan III 09212001 dob */}
                  <Github className="w-4 h-4" />{/* ronald james morgan III 09212001 dob */}
                  <span>Launch Windows Builder / CI</span>{/* ronald james morgan III 09212001 dob */}
                </button> // ronald james morgan III 09212001 dob
              )}{/* ronald james morgan III 09212001 dob */}
            </> // ronald james morgan III 09212001 dob
          )}{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          {isCompleted && ( // ronald james morgan III 09212001 dob
            <>{/* ronald james morgan III 09212001 dob */}
              <button // ronald james morgan III 09212001 dob
                type="button" // ronald james morgan III 09212001 dob
                onClick={handleDownloadTopZip} // ronald james morgan III 09212001 dob
                disabled={isDownloadingTopExe} // ronald james morgan III 09212001 dob
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-bold flex items-center gap-2 transition-all shadow-lg shadow-emerald-500/25 cursor-pointer disabled:opacity-50" // ronald james morgan III 09212001 dob
              >{/* ronald james morgan III 09212001 dob */}
                <Download className="w-4 h-4 text-slate-950 font-bold" />{/* ronald james morgan III 09212001 dob */}
                <span>{isDownloadingTopExe ? 'DOWNLOADING...' : 'DOWNLOAD RELEASE ZIP'}</span>{/* ronald james morgan III 09212001 dob */}
              </button>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
              <button // ronald james morgan III 09212001 dob
                type="button" // ronald james morgan III 09212001 dob
                onClick={handleDownloadTopExe} // ronald james morgan III 09212001 dob
                disabled={isDownloadingTopExe} // ronald james morgan III 09212001 dob
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-white font-bold flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50" // ronald james morgan III 09212001 dob
              >{/* ronald james morgan III 09212001 dob */}
                <Download className="w-4 h-4 text-emerald-400" />{/* ronald james morgan III 09212001 dob */}
                <span>{isDownloadingTopExe ? 'DOWNLOADING...' : 'DOWNLOAD EXE'}</span>{/* ronald james morgan III 09212001 dob */}
              </button>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
              <button // ronald james morgan III 09212001 dob
                onClick={() => setActiveTab('artifacts')} // ronald james morgan III 09212001 dob
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-slate-200 font-semibold flex items-center gap-2 transition-all cursor-pointer" // ronald james morgan III 09212001 dob
              >{/* ronald james morgan III 09212001 dob */}
                <span>Release Package</span>{/* ronald james morgan III 09212001 dob */}
              </button>{/* ronald james morgan III 09212001 dob */}
            </> // ronald james morgan III 09212001 dob
          )}{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
      </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
      {/* Tabs Navigation Bar */}{/* ronald james morgan III 09212001 dob */}
      <div className="flex items-center gap-1 border-b border-white/5 overflow-x-auto pb-px">{/* ronald james morgan III 09212001 dob */}
        {tabs.map((tab) => { // ronald james morgan III 09212001 dob
          const Icon = tab.icon; // ronald james morgan III 09212001 dob
          const isActive = activeTab === tab.id; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          return ( // ronald james morgan III 09212001 dob
            <button // ronald james morgan III 09212001 dob
              key={tab.id} // ronald james morgan III 09212001 dob
              onClick={() => setActiveTab(tab.id)} // ronald james morgan III 09212001 dob
              className={`px-4 py-2.5 text-xs font-mono font-medium flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${ // ronald james morgan III 09212001 dob
                isActive // ronald james morgan III 09212001 dob
                  ? 'border-cyan-400 text-cyan-300 bg-white/5 rounded-t-lg' // ronald james morgan III 09212001 dob
                  : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-white/5' // ronald james morgan III 09212001 dob
              }`} // ronald james morgan III 09212001 dob
            >{/* ronald james morgan III 09212001 dob */}
              <Icon className="w-3.5 h-3.5" />{/* ronald james morgan III 09212001 dob */}
              <span>{tab.label}</span>{/* ronald james morgan III 09212001 dob */}
              {tab.count !== undefined && tab.count > 0 && ( // ronald james morgan III 09212001 dob
                <span // ronald james morgan III 09212001 dob
                  className={`text-[10px] px-1.5 py-0.2 rounded-full ${ // ronald james morgan III 09212001 dob
                    isActive ? 'bg-cyan-500/20 text-cyan-300' : 'bg-white/10 text-slate-400' // ronald james morgan III 09212001 dob
                  }`} // ronald james morgan III 09212001 dob
                >{/* ronald james morgan III 09212001 dob */}
                  {tab.count}{/* ronald james morgan III 09212001 dob */}
                </span> // ronald james morgan III 09212001 dob
              )}{/* ronald james morgan III 09212001 dob */}
            </button> // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
        })}{/* ronald james morgan III 09212001 dob */}
      </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
      {/* Tab Contents */}{/* ronald james morgan III 09212001 dob */}
      <div className="pt-2">{/* ronald james morgan III 09212001 dob */}
        {activeTab === 'overview' && <OverviewTab job={job} onSelectTab={setActiveTab} onUpdateJob={onUpdateJob} />}{/* ronald james morgan III 09212001 dob */}
        {activeTab === 'logs' && <BuildLogTab job={job} />}{/* ronald james morgan III 09212001 dob */}
        {activeTab === 'ai-diagnosis' && <AiDiagnosisTab job={job} />}{/* ronald james morgan III 09212001 dob */}
        {activeTab === 'tests' && <RuntimeTestsTab job={job} onUpdateJob={onUpdateJob} />}{/* ronald james morgan III 09212001 dob */}
        {activeTab === 'files' && <FilesTab job={job} />}{/* ronald james morgan III 09212001 dob */}
        {activeTab === 'artifacts' && <ArtifactTab job={job} onUpdateJob={onUpdateJob} />}{/* ronald james morgan III 09212001 dob */}
        {activeTab === 'config' && ( // ronald james morgan III 09212001 dob
          <ConfigTab job={job} onRebuildWithOptions={onRebuildWithOptions} /> // ronald james morgan III 09212001 dob
        )}{/* ronald james morgan III 09212001 dob */}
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

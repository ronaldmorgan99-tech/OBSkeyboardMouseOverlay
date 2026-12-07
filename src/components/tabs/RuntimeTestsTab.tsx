import React, { useState } from 'react'; // ronald james morgan III 09212001 dob
import {  // ronald james morgan III 09212001 dob
  ShieldCheck,  // ronald james morgan III 09212001 dob
  CheckCircle2,  // ronald james morgan III 09212001 dob
  AlertTriangle,  // ronald james morgan III 09212001 dob
  XCircle,  // ronald james morgan III 09212001 dob
  Clock,  // ronald james morgan III 09212001 dob
  Cpu,  // ronald james morgan III 09212001 dob
  Terminal,  // ronald james morgan III 09212001 dob
  Activity,  // ronald james morgan III 09212001 dob
  HardDrive, // ronald james morgan III 09212001 dob
  ExternalLink, // ronald james morgan III 09212001 dob
  Laptop, // ronald james morgan III 09212001 dob
  Check, // ronald james morgan III 09212001 dob
  Github // ronald james morgan III 09212001 dob
} from 'lucide-react'; // ronald james morgan III 09212001 dob
import { BuildJob, RuntimeSmokeTest } from '../../types/build'; // ronald james morgan III 09212001 dob
import { WindowsBuilderModal } from '../WindowsBuilderModal'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
interface RuntimeTestsTabProps { // ronald james morgan III 09212001 dob
  job: BuildJob; // ronald james morgan III 09212001 dob
  onUpdateJob?: (job: BuildJob) => void; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const RuntimeTestsTab: React.FC<RuntimeTestsTabProps> = ({ job, onUpdateJob }) => { // ronald james morgan III 09212001 dob
  const tests = job.smokeTests || []; // ronald james morgan III 09212001 dob
  const [isBuilderModalOpen, setIsBuilderModalOpen] = useState(false); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (tests.length === 0) { // ronald james morgan III 09212001 dob
    return ( // ronald james morgan III 09212001 dob
      <div className="p-12 text-center border border-white/5 rounded-2xl bg-[#141721] space-y-3 font-mono">{/* ronald james morgan III 09212001 dob */}
        <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-slate-500 mx-auto border border-white/5">{/* ronald james morgan III 09212001 dob */}
          <ShieldCheck className="w-6 h-6" />{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
        <h3 className="text-base text-slate-200 font-semibold">No runtime tests queued.</h3>{/* ronald james morgan III 09212001 dob */}
        <p className="text-xs text-slate-500 max-w-md mx-auto">{/* ronald james morgan III 09212001 dob */}
          Start a build to launch AST syntax analysis, config verification, and Windows smoke test pipelines.{/* ronald james morgan III 09212001 dob */}
        </p>{/* ronald james morgan III 09212001 dob */}
      </div> // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const passedCount = tests.filter((t) => t.status === 'passed').length; // ronald james morgan III 09212001 dob
  const unavailableCount = tests.filter((t) => t.status === 'unavailable' || t.status === 'pending').length; // ronald james morgan III 09212001 dob
  const totalTestTime = tests.reduce((acc, t) => acc + (t.durationMs || 0), 0); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return ( // ronald james morgan III 09212001 dob
    <div className="space-y-6">{/* ronald james morgan III 09212001 dob */}
      {/* Top Banner Verification Status */}{/* ronald james morgan III 09212001 dob */}
      <div className="p-6 bg-[#141721] border border-white/5 rounded-2xl flex flex-wrap items-center justify-between gap-4 shadow-xl font-mono">{/* ronald james morgan III 09212001 dob */}
        <div className="flex items-center gap-3.5">{/* ronald james morgan III 09212001 dob */}
          <div // ronald james morgan III 09212001 dob
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg ${ // ronald james morgan III 09212001 dob
              job.hasGenuineExecutable // ronald james morgan III 09212001 dob
                ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 shadow-emerald-500/10' // ronald james morgan III 09212001 dob
                : 'bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 shadow-cyan-500/10' // ronald james morgan III 09212001 dob
            }`} // ronald james morgan III 09212001 dob
          >{/* ronald james morgan III 09212001 dob */}
            <ShieldCheck className="w-6 h-6" />{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
          <div>{/* ronald james morgan III 09212001 dob */}
            <div className="flex items-center gap-2">{/* ronald james morgan III 09212001 dob */}
              <h3 className="text-base font-bold text-white">{/* ronald james morgan III 09212001 dob */}
                Project Verification & Runtime Status{/* ronald james morgan III 09212001 dob */}
              </h3>{/* ronald james morgan III 09212001 dob */}
              <span // ronald james morgan III 09212001 dob
                className={`px-2.5 py-0.5 rounded-full text-[10px] uppercase font-bold tracking-wider ${ // ronald james morgan III 09212001 dob
                  job.hasGenuineExecutable // ronald james morgan III 09212001 dob
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' // ronald james morgan III 09212001 dob
                    : 'bg-amber-500/10 text-amber-300 border border-amber-500/20' // ronald james morgan III 09212001 dob
                }`} // ronald james morgan III 09212001 dob
              >{/* ronald james morgan III 09212001 dob */}
                {job.hasGenuineExecutable ? 'VERIFIED ON WINDOWS HOST' : 'STATUS: WORKER REQUIRED'}{/* ronald james morgan III 09212001 dob */}
              </span>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
            <p className="text-xs text-slate-400 mt-0.5">{/* ronald james morgan III 09212001 dob */}
              {passedCount} module check(s) passed • {unavailableCount > 0 ? 'Live Windows process launch requires Windows runner / worker' : 'All tests cleared'}{/* ronald james morgan III 09212001 dob */}
            </p>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
        <div className="flex items-center gap-4 text-xs">{/* ronald james morgan III 09212001 dob */}
          <button // ronald james morgan III 09212001 dob
            onClick={() => setIsBuilderModalOpen(true)} // ronald james morgan III 09212001 dob
            className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold flex items-center gap-2 cursor-pointer transition-colors shadow-lg shadow-cyan-600/20" // ronald james morgan III 09212001 dob
          >{/* ronald james morgan III 09212001 dob */}
            <Laptop className="w-4 h-4" />{/* ronald james morgan III 09212001 dob */}
            <span>Launch Windows Runner</span>{/* ronald james morgan III 09212001 dob */}
          </button>{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
      </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
      {/* Grid: Tests List & Windows Worker Runner Info */}{/* ronald james morgan III 09212001 dob */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">{/* ronald james morgan III 09212001 dob */}
        {/* Test Matrix */}{/* ronald james morgan III 09212001 dob */}
        <div className="space-y-3 font-mono">{/* ronald james morgan III 09212001 dob */}
          <h4 className="text-xs uppercase text-slate-400 flex items-center justify-between font-bold tracking-wider">{/* ronald james morgan III 09212001 dob */}
            <span>Validation Checks Suite</span>{/* ronald james morgan III 09212001 dob */}
            <span className="text-slate-500">Target: Windows 10/11 x64</span>{/* ronald james morgan III 09212001 dob */}
          </h4>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          <div className="space-y-3">{/* ronald james morgan III 09212001 dob */}
            {tests.map((test) => ( // ronald james morgan III 09212001 dob
              <div // ronald james morgan III 09212001 dob
                key={test.id} // ronald james morgan III 09212001 dob
                className="p-4 bg-[#141721] border border-white/5 hover:border-white/10 rounded-2xl transition-colors space-y-2 shadow-lg text-xs" // ronald james morgan III 09212001 dob
              >{/* ronald james morgan III 09212001 dob */}
                <div className="flex items-center justify-between">{/* ronald james morgan III 09212001 dob */}
                  <div className="flex items-center gap-2">{/* ronald james morgan III 09212001 dob */}
                    {test.status === 'passed' ? ( // ronald james morgan III 09212001 dob
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> // ronald james morgan III 09212001 dob
                    ) : test.status === 'failed' ? ( // ronald james morgan III 09212001 dob
                      <XCircle className="w-4 h-4 text-rose-400 shrink-0" /> // ronald james morgan III 09212001 dob
                    ) : ( // ronald james morgan III 09212001 dob
                      <Activity className="w-4 h-4 text-amber-400 shrink-0" /> // ronald james morgan III 09212001 dob
                    )}{/* ronald james morgan III 09212001 dob */}
                    <span className="font-semibold text-slate-100">{test.name}</span>{/* ronald james morgan III 09212001 dob */}
                  </div>{/* ronald james morgan III 09212001 dob */}
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${ // ronald james morgan III 09212001 dob
                    test.status === 'passed' ? 'bg-emerald-500/10 text-emerald-400' : // ronald james morgan III 09212001 dob
                    test.status === 'failed' ? 'bg-rose-500/10 text-rose-400' : // ronald james morgan III 09212001 dob
                    'bg-amber-500/10 text-amber-300' // ronald james morgan III 09212001 dob
                  }`}>{/* ronald james morgan III 09212001 dob */}
                    {test.status}{/* ronald james morgan III 09212001 dob */}
                  </span>{/* ronald james morgan III 09212001 dob */}
                </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
                <p className="text-[11px] text-slate-400 pl-6 leading-relaxed">{test.description}</p>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
                {test.details && ( // ronald james morgan III 09212001 dob
                  <div className="pl-6 pt-1 text-[11px] text-slate-300 bg-[#0F1117] p-2.5 rounded-xl border border-white/5">{/* ronald james morgan III 09212001 dob */}
                    <span className="text-cyan-400 font-bold">Details:</span> {test.details}{/* ronald james morgan III 09212001 dob */}
                  </div> // ronald james morgan III 09212001 dob
                )}{/* ronald james morgan III 09212001 dob */}
              </div> // ronald james morgan III 09212001 dob
            ))}{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
        {/* Real Windows Build Worker & CI/CD Runner Panel */}{/* ronald james morgan III 09212001 dob */}
        <div className="space-y-3 font-mono">{/* ronald james morgan III 09212001 dob */}
          <div className="flex items-center justify-between text-xs text-slate-400 font-bold tracking-wider">{/* ronald james morgan III 09212001 dob */}
            <span>REAL WINDOWS BUILD & TEST PIPELINE</span>{/* ronald james morgan III 09212001 dob */}
            <span className="text-[10px] text-cyan-400">Zero-Fake Architecture</span>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          <div className="p-5 bg-[#141721] border border-cyan-500/20 rounded-2xl space-y-4 shadow-xl text-xs">{/* ronald james morgan III 09212001 dob */}
            <div className="flex items-center gap-3">{/* ronald james morgan III 09212001 dob */}
              <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 shrink-0">{/* ronald james morgan III 09212001 dob */}
                <Laptop className="w-5 h-5" />{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
              <div>{/* ronald james morgan III 09212001 dob */}
                <h4 className="font-bold text-white text-sm">Authentic Windows Execution Layer</h4>{/* ronald james morgan III 09212001 dob */}
                <p className="text-[11px] text-slate-400">Compile & launch natively on Windows using real toolchains</p>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
            <p className="text-slate-300 text-[11px] leading-relaxed bg-[#0F1117] p-3 rounded-xl border border-white/5">{/* ronald james morgan III 09212001 dob */}
              The server validates AST syntax and packages desktop scaffolding. To compile the native <code className="text-cyan-300">.exe</code> PE32+ binary and run live process launch tests, choose an execution option:{/* ronald james morgan III 09212001 dob */}
            </p>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
            <div className="space-y-2.5 text-[11px]">{/* ronald james morgan III 09212001 dob */}
              <div className="p-3 bg-[#0F1117] border border-white/5 rounded-xl space-y-1.5">{/* ronald james morgan III 09212001 dob */}
                <div className="flex items-center justify-between font-bold text-slate-200">{/* ronald james morgan III 09212001 dob */}
                  <span className="text-cyan-300 flex items-center gap-1.5">{/* ronald james morgan III 09212001 dob */}
                    <Github className="w-3.5 h-3.5" />{/* ronald james morgan III 09212001 dob */}
                    <span>1. GitHub Actions Cloud Runner (windows-latest)</span>{/* ronald james morgan III 09212001 dob */}
                  </span>{/* ronald james morgan III 09212001 dob */}
                  <span className="text-emerald-400">Automated</span>{/* ronald james morgan III 09212001 dob */}
                </div>{/* ronald james morgan III 09212001 dob */}
                <p className="text-slate-400 text-[10px]">{/* ronald james morgan III 09212001 dob */}
                  Uses GitHub Actions <code className="text-amber-300">windows-latest</code> runner with pre-configured Rust and MSVC compilers.{/* ronald james morgan III 09212001 dob */}
                </p>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
              <div className="p-3 bg-[#0F1117] border border-white/5 rounded-xl space-y-1.5">{/* ronald james morgan III 09212001 dob */}
                <div className="flex items-center justify-between font-bold text-slate-200">{/* ronald james morgan III 09212001 dob */}
                  <span className="text-cyan-300 flex items-center gap-1.5">{/* ronald james morgan III 09212001 dob */}
                    <Terminal className="w-3.5 h-3.5" />{/* ronald james morgan III 09212001 dob */}
                    <span>2. Local Windows PowerShell Worker</span>{/* ronald james morgan III 09212001 dob */}
                  </span>{/* ronald james morgan III 09212001 dob */}
                  <span className="text-emerald-400">1-Click</span>{/* ronald james morgan III 09212001 dob */}
                </div>{/* ronald james morgan III 09212001 dob */}
                <p className="text-slate-400 text-[10px]">{/* ronald james morgan III 09212001 dob */}
                  Run the 1-click agent in Windows PowerShell. It compiles the project locally and syncs the verified executable back to this dashboard.{/* ronald james morgan III 09212001 dob */}
                </p>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
            <button // ronald james morgan III 09212001 dob
              onClick={() => setIsBuilderModalOpen(true)} // ronald james morgan III 09212001 dob
              className="w-full py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-lg shadow-cyan-600/20" // ronald james morgan III 09212001 dob
            >{/* ronald james morgan III 09212001 dob */}
              <Laptop className="w-4 h-4" />{/* ronald james morgan III 09212001 dob */}
              <span>Open Windows Runner & Dispatch Menu</span>{/* ronald james morgan III 09212001 dob */}
            </button>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
      </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
      <WindowsBuilderModal // ronald james morgan III 09212001 dob
        isOpen={isBuilderModalOpen} // ronald james morgan III 09212001 dob
        onClose={() => setIsBuilderModalOpen(false)} // ronald james morgan III 09212001 dob
        job={job} // ronald james morgan III 09212001 dob
        onArtifactIngested={onUpdateJob} // ronald james morgan III 09212001 dob
      />{/* ronald james morgan III 09212001 dob */}
    </div> // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
}; // ronald james morgan III 09212001 dob

import React, { useState } from 'react'; // ronald james morgan III 09212001 dob
import { Settings, Sliders, Shield, RefreshCw, Cpu, Layers } from 'lucide-react'; // ronald james morgan III 09212001 dob
import { BuildJob } from '../../types/build'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
interface ConfigTabProps { // ronald james morgan III 09212001 dob
  job: BuildJob; // ronald james morgan III 09212001 dob
  onRebuildWithOptions: (options: any) => void; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const ConfigTab: React.FC<ConfigTabProps> = ({ job, onRebuildWithOptions }) => { // ronald james morgan III 09212001 dob
  const [windowTitle, setWindowTitle] = useState( // ronald james morgan III 09212001 dob
    job.analysis?.tauriCompatibility?.recommendedConfigs?.windowTitle || job.projectName // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
  const [width, setWidth] = useState(1200); // ronald james morgan III 09212001 dob
  const [height, setHeight] = useState(800); // ronald james morgan III 09212001 dob
  const [resizable, setResizable] = useState(true); // ronald james morgan III 09212001 dob
  const [optLevel, setOptLevel] = useState<'z' | '3' | 's'>('z'); // ronald james morgan III 09212001 dob
  const [stripSymbols, setStripSymbols] = useState(true); // ronald james morgan III 09212001 dob
  const [enableLto, setEnableLto] = useState(true); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const handleApplyRebuild = () => { // ronald james morgan III 09212001 dob
    onRebuildWithOptions({ // ronald james morgan III 09212001 dob
      windowTitle, // ronald james morgan III 09212001 dob
      width, // ronald james morgan III 09212001 dob
      height, // ronald james morgan III 09212001 dob
      resizable, // ronald james morgan III 09212001 dob
      optLevel, // ronald james morgan III 09212001 dob
      stripSymbols, // ronald james morgan III 09212001 dob
      enableLto // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return ( // ronald james morgan III 09212001 dob
    <div className="space-y-6 max-w-3xl">{/* ronald james morgan III 09212001 dob */}
      <div className="p-6 bg-[#141721] border border-white/5 rounded-2xl space-y-5 font-mono text-xs shadow-xl">{/* ronald james morgan III 09212001 dob */}
        <h3 className="text-sm font-bold text-white uppercase tracking-widest flex items-center gap-2">{/* ronald james morgan III 09212001 dob */}
          <Settings className="w-4 h-4 text-cyan-400" />{/* ronald james morgan III 09212001 dob */}
          <span>Windows Desktop Packaging Preferences</span>{/* ronald james morgan III 09212001 dob */}
        </h3>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">{/* ronald james morgan III 09212001 dob */}
          <div>{/* ronald james morgan III 09212001 dob */}
            <label className="text-slate-400 block mb-1.5 font-bold uppercase tracking-wider text-[10px]">WINDOW TITLE</label>{/* ronald james morgan III 09212001 dob */}
            <input // ronald james morgan III 09212001 dob
              type="text" // ronald james morgan III 09212001 dob
              value={windowTitle} // ronald james morgan III 09212001 dob
              onChange={(e) => setWindowTitle(e.target.value)} // ronald james morgan III 09212001 dob
              className="w-full bg-[#0F1117] border border-white/5 rounded-xl px-3.5 py-2.5 text-slate-100 focus:outline-none focus:border-cyan-500/50" // ronald james morgan III 09212001 dob
            />{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          <div>{/* ronald james morgan III 09212001 dob */}
            <label className="text-slate-400 block mb-1.5 font-bold uppercase tracking-wider text-[10px]">TARGET ARCHITECTURE</label>{/* ronald james morgan III 09212001 dob */}
            <select // ronald james morgan III 09212001 dob
              value={job.targetArch} // ronald james morgan III 09212001 dob
              disabled // ronald james morgan III 09212001 dob
              className="w-full bg-[#0F1117] border border-white/5 rounded-xl px-3.5 py-2.5 text-slate-300 focus:outline-none cursor-not-allowed opacity-80" // ronald james morgan III 09212001 dob
            >{/* ronald james morgan III 09212001 dob */}
              <option value="win-x64">Windows x64 (AMD64 / MSVC) [Active]</option>{/* ronald james morgan III 09212001 dob */}
              <option value="win-arm64">Windows ARM64 (Preview)</option>{/* ronald james morgan III 09212001 dob */}
              <option value="linux-x64">Linux x64 AppImage (Preview)</option>{/* ronald james morgan III 09212001 dob */}
            </select>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          <div>{/* ronald james morgan III 09212001 dob */}
            <label className="text-slate-400 block mb-1.5 font-bold uppercase tracking-wider text-[10px]">DEFAULT WIDTH (PX)</label>{/* ronald james morgan III 09212001 dob */}
            <input // ronald james morgan III 09212001 dob
              type="number" // ronald james morgan III 09212001 dob
              value={width} // ronald james morgan III 09212001 dob
              onChange={(e) => setWidth(Number(e.target.value))} // ronald james morgan III 09212001 dob
              className="w-full bg-[#0F1117] border border-white/5 rounded-xl px-3.5 py-2.5 text-slate-100 focus:outline-none focus:border-cyan-500/50" // ronald james morgan III 09212001 dob
            />{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          <div>{/* ronald james morgan III 09212001 dob */}
            <label className="text-slate-400 block mb-1.5 font-bold uppercase tracking-wider text-[10px]">DEFAULT HEIGHT (PX)</label>{/* ronald james morgan III 09212001 dob */}
            <input // ronald james morgan III 09212001 dob
              type="number" // ronald james morgan III 09212001 dob
              value={height} // ronald james morgan III 09212001 dob
              onChange={(e) => setHeight(Number(e.target.value))} // ronald james morgan III 09212001 dob
              className="w-full bg-[#0F1117] border border-white/5 rounded-xl px-3.5 py-2.5 text-slate-100 focus:outline-none focus:border-cyan-500/50" // ronald james morgan III 09212001 dob
            />{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
        <div className="pt-3 border-t border-white/5 space-y-2.5">{/* ronald james morgan III 09212001 dob */}
          <label className="flex items-center gap-2.5 cursor-pointer text-slate-300">{/* ronald james morgan III 09212001 dob */}
            <input // ronald james morgan III 09212001 dob
              type="checkbox" // ronald james morgan III 09212001 dob
              checked={resizable} // ronald james morgan III 09212001 dob
              onChange={(e) => setResizable(e.target.checked)} // ronald james morgan III 09212001 dob
              className="rounded bg-[#0F1117] border-white/10 text-cyan-500 focus:ring-0" // ronald james morgan III 09212001 dob
            />{/* ronald james morgan III 09212001 dob */}
            <span>Allow user to resize window</span>{/* ronald james morgan III 09212001 dob */}
          </label>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          <label className="flex items-center gap-2.5 cursor-pointer text-slate-300">{/* ronald james morgan III 09212001 dob */}
            <input // ronald james morgan III 09212001 dob
              type="checkbox" // ronald james morgan III 09212001 dob
              checked={stripSymbols} // ronald james morgan III 09212001 dob
              onChange={(e) => setStripSymbols(e.target.checked)} // ronald james morgan III 09212001 dob
              className="rounded bg-[#0F1117] border-white/10 text-cyan-500 focus:ring-0" // ronald james morgan III 09212001 dob
            />{/* ronald james morgan III 09212001 dob */}
            <span>Strip debug symbols (Reduces executable size by ~40%)</span>{/* ronald james morgan III 09212001 dob */}
          </label>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          <label className="flex items-center gap-2.5 cursor-pointer text-slate-300">{/* ronald james morgan III 09212001 dob */}
            <input // ronald james morgan III 09212001 dob
              type="checkbox" // ronald james morgan III 09212001 dob
              checked={enableLto} // ronald james morgan III 09212001 dob
              onChange={(e) => setEnableLto(e.target.checked)} // ronald james morgan III 09212001 dob
              className="rounded bg-[#0F1117] border-white/10 text-cyan-500 focus:ring-0" // ronald james morgan III 09212001 dob
            />{/* ronald james morgan III 09212001 dob */}
            <span>Enable Link-Time Optimization (LTO=true)</span>{/* ronald james morgan III 09212001 dob */}
          </label>{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
        <div className="pt-4 flex justify-end">{/* ronald james morgan III 09212001 dob */}
          <button // ronald james morgan III 09212001 dob
            onClick={handleApplyRebuild} // ronald james morgan III 09212001 dob
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-mono font-bold flex items-center gap-2 transition-all shadow-lg shadow-cyan-500/25 hover:shadow-cyan-500/40 cursor-pointer text-xs" // ronald james morgan III 09212001 dob
          >{/* ronald james morgan III 09212001 dob */}
            <RefreshCw className="w-3.5 h-3.5" />{/* ronald james morgan III 09212001 dob */}
            <span>Apply & Rebuild EXE</span>{/* ronald james morgan III 09212001 dob */}
          </button>{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
      </div>{/* ronald james morgan III 09212001 dob */}
    </div> // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
}; // ronald james morgan III 09212001 dob

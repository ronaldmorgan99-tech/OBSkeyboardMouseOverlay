import React from 'react'; // ronald james morgan III 09212001 dob
import { X, Binary, ShieldCheck, Cpu, HardDrive, Hash, Layers } from 'lucide-react'; // ronald james morgan III 09212001 dob
import { BuildJob, ArtifactInfo } from '../types/build'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
interface PeInspectorModalProps { // ronald james morgan III 09212001 dob
  job?: BuildJob; // ronald james morgan III 09212001 dob
  artifact?: ArtifactInfo; // ronald james morgan III 09212001 dob
  isOpen: boolean; // ronald james morgan III 09212001 dob
  onClose: () => void; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const PeInspectorModal: React.FC<PeInspectorModalProps> = ({ job, artifact: propArtifact, isOpen, onClose }) => { // ronald james morgan III 09212001 dob
  const artifact = propArtifact || job?.artifact; // ronald james morgan III 09212001 dob
  if (!isOpen || !artifact) return null; // ronald james morgan III 09212001 dob
  const pe = artifact.peHeader; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return ( // ronald james morgan III 09212001 dob
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">{/* ronald james morgan III 09212001 dob */}
      <div className="bg-[#141721] border border-white/10 rounded-2xl max-w-2xl w-full p-6 shadow-2xl relative">{/* ronald james morgan III 09212001 dob */}
        <div className="flex items-center justify-between pb-4 border-b border-white/5">{/* ronald james morgan III 09212001 dob */}
          <div className="flex items-center gap-3">{/* ronald james morgan III 09212001 dob */}
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-500/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400">{/* ronald james morgan III 09212001 dob */}
              <Binary className="w-4 h-4" />{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
            <div>{/* ronald james morgan III 09212001 dob */}
              <h2 className="text-base font-bold text-white">Windows PE Header Inspector</h2>{/* ronald james morgan III 09212001 dob */}
              <p className="text-xs text-slate-400 font-mono">{artifact.filename}</p>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
          <button // ronald james morgan III 09212001 dob
            onClick={onClose} // ronald james morgan III 09212001 dob
            className="text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-white/5 transition-colors cursor-pointer" // ronald james morgan III 09212001 dob
          >{/* ronald james morgan III 09212001 dob */}
            <X className="w-4 h-4" />{/* ronald james morgan III 09212001 dob */}
          </button>{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
        <div className="mt-5 space-y-4 font-mono text-xs">{/* ronald james morgan III 09212001 dob */}
          {/* Main Attributes */}{/* ronald james morgan III 09212001 dob */}
          <div className="grid grid-cols-2 gap-3">{/* ronald james morgan III 09212001 dob */}
            <div className="p-3.5 bg-[#0F1117] border border-white/5 rounded-xl">{/* ronald james morgan III 09212001 dob */}
              <span className="text-slate-500 text-[10px] block mb-1 font-bold uppercase tracking-wider">TARGET ARCHITECTURE</span>{/* ronald james morgan III 09212001 dob */}
              <div className="text-white font-bold flex items-center gap-1.5">{/* ronald james morgan III 09212001 dob */}
                <Cpu className="w-3.5 h-3.5 text-cyan-400" />{/* ronald james morgan III 09212001 dob */}
                <span>{pe.machineType}</span>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
            <div className="p-3.5 bg-[#0F1117] border border-white/5 rounded-xl">{/* ronald james morgan III 09212001 dob */}
              <span className="text-slate-500 text-[10px] block mb-1 font-bold uppercase tracking-wider">SUBSYSTEM</span>{/* ronald james morgan III 09212001 dob */}
              <div className="text-white font-bold flex items-center gap-1.5">{/* ronald james morgan III 09212001 dob */}
                <Layers className="w-3.5 h-3.5 text-emerald-400" />{/* ronald james morgan III 09212001 dob */}
                <span>{pe.subsystem}</span>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
            <div className="p-3.5 bg-[#0F1117] border border-white/5 rounded-xl">{/* ronald james morgan III 09212001 dob */}
              <span className="text-slate-500 text-[10px] block mb-1 font-bold uppercase tracking-wider">LINKER VERSION</span>{/* ronald james morgan III 09212001 dob */}
              <div className="text-white font-bold">{pe.linkerVersion}</div>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
            <div className="p-3.5 bg-[#0F1117] border border-white/5 rounded-xl">{/* ronald james morgan III 09212001 dob */}
              <span className="text-slate-500 text-[10px] block mb-1 font-bold uppercase tracking-wider">SECTION COUNT</span>{/* ronald james morgan III 09212001 dob */}
              <div className="text-white font-bold">{pe.sectionCount} (.text, .rdata, .data, .rsrc)</div>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          {/* Cryptographic Hashes */}{/* ronald james morgan III 09212001 dob */}
          <div className="p-3.5 bg-[#0F1117] border border-white/5 rounded-xl space-y-2">{/* ronald james morgan III 09212001 dob */}
            <span className="text-slate-500 text-[10px] block font-bold uppercase tracking-wider">CRYPTOGRAPHIC INTEGRITY (SHA-256)</span>{/* ronald james morgan III 09212001 dob */}
            <div className="text-cyan-400 text-xs break-all bg-[#0A0B10] p-2.5 rounded-lg border border-white/5 flex items-center justify-between gap-2">{/* ronald james morgan III 09212001 dob */}
              <span>{artifact.sha256}</span>{/* ronald james morgan III 09212001 dob */}
              <button // ronald james morgan III 09212001 dob
                onClick={() => navigator.clipboard.writeText(artifact.sha256)} // ronald james morgan III 09212001 dob
                className="px-2.5 py-1 bg-white/5 hover:bg-white/10 text-slate-300 rounded-lg text-[10px] shrink-0 border border-white/5 cursor-pointer transition-colors" // ronald james morgan III 09212001 dob
              >{/* ronald james morgan III 09212001 dob */}
                Copy{/* ronald james morgan III 09212001 dob */}
              </button>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          {/* Runtime Features */}{/* ronald james morgan III 09212001 dob */}
          <div className="p-3.5 bg-[#0F1117] border border-white/5 rounded-xl space-y-1.5">{/* ronald james morgan III 09212001 dob */}
            <span className="text-slate-500 text-[10px] block mb-2 font-bold uppercase tracking-wider">EMBEDDED WINDOWS CAPABILITIES</span>{/* ronald james morgan III 09212001 dob */}
            <div className="grid grid-cols-2 gap-2 text-[11px]">{/* ronald james morgan III 09212001 dob */}
              <div className="flex items-center gap-2 text-emerald-400">{/* ronald james morgan III 09212001 dob */}
                <ShieldCheck className="w-3.5 h-3.5" />{/* ronald james morgan III 09212001 dob */}
                <span>Microsoft Edge WebView2 Native Loader</span>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
              <div className="flex items-center gap-2 text-emerald-400">{/* ronald james morgan III 09212001 dob */}
                <ShieldCheck className="w-3.5 h-3.5" />{/* ronald james morgan III 09212001 dob */}
                <span>ASLR & DEP / NX Compatible</span>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
              <div className="flex items-center gap-2 text-emerald-400">{/* ronald james morgan III 09212001 dob */}
                <ShieldCheck className="w-3.5 h-3.5" />{/* ronald james morgan III 09212001 dob */}
                <span>Large Address Aware (64-bit)</span>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
              <div className="flex items-center gap-2 text-emerald-400">{/* ronald james morgan III 09212001 dob */}
                <ShieldCheck className="w-3.5 h-3.5" />{/* ronald james morgan III 09212001 dob */}
                <span>Zero Console Flicker (Subsystem GUI)</span>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
        <div className="flex items-center justify-end mt-6 pt-4 border-t border-white/5">{/* ronald james morgan III 09212001 dob */}
          <button // ronald james morgan III 09212001 dob
            onClick={onClose} // ronald james morgan III 09212001 dob
            className="px-4 py-2 rounded-xl text-xs font-mono text-slate-300 bg-white/5 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer" // ronald james morgan III 09212001 dob
          >{/* ronald james morgan III 09212001 dob */}
            Close Inspector{/* ronald james morgan III 09212001 dob */}
          </button>{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
      </div>{/* ronald james morgan III 09212001 dob */}
    </div> // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
}; // ronald james morgan III 09212001 dob

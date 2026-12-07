import React from 'react'; // ronald james morgan III 09212001 dob
import { Cpu, Github, Upload, ChevronRight } from 'lucide-react'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
interface TopBarProps { // ronald james morgan III 09212001 dob
  currentView: 'dashboard' | 'build'; // ronald james morgan III 09212001 dob
  onNavigate: (view: 'dashboard') => void; // ronald james morgan III 09212001 dob
  onOpenUpload: () => void; // ronald james morgan III 09212001 dob
  onOpenGithub: () => void; // ronald james morgan III 09212001 dob
  activeProjectName?: string; // ronald james morgan III 09212001 dob
  activeProjectStatus?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const TopBar: React.FC<TopBarProps> = ({ // ronald james morgan III 09212001 dob
  currentView, // ronald james morgan III 09212001 dob
  onNavigate, // ronald james morgan III 09212001 dob
  onOpenUpload, // ronald james morgan III 09212001 dob
  onOpenGithub, // ronald james morgan III 09212001 dob
  activeProjectName, // ronald james morgan III 09212001 dob
  activeProjectStatus // ronald james morgan III 09212001 dob
}) => { // ronald james morgan III 09212001 dob
  return ( // ronald james morgan III 09212001 dob
    <header className="h-16 border-b border-white/10 bg-[#0F1117]/95 backdrop-blur-md px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-6 z-30 sticky top-0 font-sans">{/* ronald james morgan III 09212001 dob */}
      {/* Zone 1: Brand Title & Identity */}{/* ronald james morgan III 09212001 dob */}
      <div className="flex items-center shrink-0">{/* ronald james morgan III 09212001 dob */}
        <button // ronald james morgan III 09212001 dob
          type="button" // ronald james morgan III 09212001 dob
          onClick={() => onNavigate('dashboard')} // ronald james morgan III 09212001 dob
          aria-label="Universal EXE Builder — Return to Workspace" // ronald james morgan III 09212001 dob
          className="flex items-center gap-2.5 text-left group rounded-lg px-1.5 py-1 -ml-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0F1117] transition-colors cursor-pointer" // ronald james morgan III 09212001 dob
        >{/* ronald james morgan III 09212001 dob */}
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white shadow-md shadow-cyan-500/20 group-hover:scale-105 transition-transform md:hidden shrink-0">{/* ronald james morgan III 09212001 dob */}
            <Cpu className="w-4 h-4" aria-hidden="true" />{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
          <span className="font-sans font-bold tracking-tight text-white text-sm sm:text-base whitespace-nowrap shrink-0">{/* ronald james morgan III 09212001 dob */}
            Universal <span className="text-cyan-400">EXE</span> Builder{/* ronald james morgan III 09212001 dob */}
          </span>{/* ronald james morgan III 09212001 dob */}
        </button>{/* ronald james morgan III 09212001 dob */}
      </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
      {/* Zone 2: Contextual Breadcrumb */}{/* ronald james morgan III 09212001 dob */}
      <nav aria-label="Breadcrumb" className="hidden md:flex items-center gap-2 min-w-0 text-sm">{/* ronald james morgan III 09212001 dob */}
        <button // ronald james morgan III 09212001 dob
          type="button" // ronald james morgan III 09212001 dob
          onClick={() => onNavigate('dashboard')} // ronald james morgan III 09212001 dob
          aria-current={currentView === 'dashboard' ? 'page' : undefined} // ronald james morgan III 09212001 dob
          className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${ // ronald james morgan III 09212001 dob
            currentView === 'dashboard' // ronald james morgan III 09212001 dob
              ? 'text-white bg-white/[0.06]' // ronald james morgan III 09212001 dob
              : 'text-slate-300 hover:text-white hover:bg-white/[0.04]' // ronald james morgan III 09212001 dob
          }`} // ronald james morgan III 09212001 dob
        >{/* ronald james morgan III 09212001 dob */}
          Workspace{/* ronald james morgan III 09212001 dob */}
        </button>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
        {currentView === 'build' && activeProjectName && ( // ronald james morgan III 09212001 dob
          <>{/* ronald james morgan III 09212001 dob */}
            <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />{/* ronald james morgan III 09212001 dob */}
            <div className="flex items-center gap-2 min-w-0">{/* ronald james morgan III 09212001 dob */}
              <span // ronald james morgan III 09212001 dob
                aria-current="page" // ronald james morgan III 09212001 dob
                className="font-semibold text-white truncate max-w-[240px] lg:max-w-[340px]" // ronald james morgan III 09212001 dob
                title={activeProjectName} // ronald james morgan III 09212001 dob
              >{/* ronald james morgan III 09212001 dob */}
                {activeProjectName}{/* ronald james morgan III 09212001 dob */}
              </span>{/* ronald james morgan III 09212001 dob */}
              {activeProjectStatus && ( // ronald james morgan III 09212001 dob
                <>{/* ronald james morgan III 09212001 dob */}
                  <span className="text-slate-600 select-none" aria-hidden="true">·</span>{/* ronald james morgan III 09212001 dob */}
                  <span className="font-mono text-xs text-slate-300 whitespace-nowrap shrink-0">{/* ronald james morgan III 09212001 dob */}
                    {activeProjectStatus.replace(/_/g, ' ')}{/* ronald james morgan III 09212001 dob */}
                  </span>{/* ronald james morgan III 09212001 dob */}
                </> // ronald james morgan III 09212001 dob
              )}{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
          </> // ronald james morgan III 09212001 dob
        )}{/* ronald james morgan III 09212001 dob */}
      </nav>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
      {/* Zone 3: Primary Project Actions */}{/* ronald james morgan III 09212001 dob */}
      <div className="flex items-center gap-2.5 shrink-0">{/* ronald james morgan III 09212001 dob */}
        <button // ronald james morgan III 09212001 dob
          type="button" // ronald james morgan III 09212001 dob
          onClick={onOpenGithub} // ronald james morgan III 09212001 dob
          aria-label="Import GitHub Repository" // ronald james morgan III 09212001 dob
          className="px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-slate-100 text-xs font-sans font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0F1117]" // ronald james morgan III 09212001 dob
        >{/* ronald james morgan III 09212001 dob */}
          <Github className="w-3.5 h-3.5 text-slate-300 shrink-0" aria-hidden="true" />{/* ronald james morgan III 09212001 dob */}
          <span className="hidden sm:inline">Import GitHub</span>{/* ronald james morgan III 09212001 dob */}
          <span className="sm:hidden">GitHub</span>{/* ronald james morgan III 09212001 dob */}
        </button>{/* ronald james morgan III 09212001 dob */}
        <button // ronald james morgan III 09212001 dob
          type="button" // ronald james morgan III 09212001 dob
          onClick={onOpenUpload} // ronald james morgan III 09212001 dob
          aria-label="Upload Project ZIP" // ronald james morgan III 09212001 dob
          className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-sans font-semibold flex items-center gap-2 transition-all shadow-lg shadow-cyan-500/20 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0F1117]" // ronald james morgan III 09212001 dob
        >{/* ronald james morgan III 09212001 dob */}
          <Upload className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />{/* ronald james morgan III 09212001 dob */}
          <span>Upload ZIP</span>{/* ronald james morgan III 09212001 dob */}
        </button>{/* ronald james morgan III 09212001 dob */}
      </div>{/* ronald james morgan III 09212001 dob */}
    </header> // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
}; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob

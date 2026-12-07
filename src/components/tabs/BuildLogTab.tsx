import React, { useState, useEffect, useRef } from 'react'; // ronald james morgan III 09212001 dob
import { Terminal, Download, Search, RefreshCw, Filter, CheckCircle, AlertCircle, Sparkles } from 'lucide-react'; // ronald james morgan III 09212001 dob
import { BuildJob, LogEntry } from '../../types/build'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
interface BuildLogTabProps { // ronald james morgan III 09212001 dob
  job: BuildJob; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const BuildLogTab: React.FC<BuildLogTabProps> = ({ job }) => { // ronald james morgan III 09212001 dob
  const [filterLevel, setFilterLevel] = useState<string>('all'); // ronald james morgan III 09212001 dob
  const [searchQuery, setSearchQuery] = useState(''); // ronald james morgan III 09212001 dob
  const [autoScroll, setAutoScroll] = useState(true); // ronald james morgan III 09212001 dob
  const terminalEndRef = useRef<HTMLDivElement>(null); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  useEffect(() => { // ronald james morgan III 09212001 dob
    if (autoScroll) { // ronald james morgan III 09212001 dob
      terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }, [job.logs, autoScroll]); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const filteredLogs = job.logs.filter((log) => { // ronald james morgan III 09212001 dob
    if (filterLevel !== 'all' && log.level !== filterLevel) return false; // ronald james morgan III 09212001 dob
    if (searchQuery) { // ronald james morgan III 09212001 dob
      const q = searchQuery.toLowerCase(); // ronald james morgan III 09212001 dob
      return ( // ronald james morgan III 09212001 dob
        log.message.toLowerCase().includes(q) || // ronald james morgan III 09212001 dob
        log.level.toLowerCase().includes(q) || // ronald james morgan III 09212001 dob
        log.timestamp.toLowerCase().includes(q) // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return true; // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const displayedLogs = filteredLogs.length > 1000 ? filteredLogs.slice(-1000) : filteredLogs; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const handleDownloadLogs = () => { // ronald james morgan III 09212001 dob
    // Avoid monolithic join('\n') on potentially massive log arrays | ronald james morgan III 09212001 dob
    const chunks: string[] = []; // ronald james morgan III 09212001 dob
    for (let i = 0; i < job.logs.length; i++) { // ronald james morgan III 09212001 dob
      const l = job.logs[i]; // ronald james morgan III 09212001 dob
      chunks.push(`[${l.timestamp}] [${l.level.toUpperCase()}] ${l.message}\n`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    const blob = new Blob(chunks, { type: 'text/plain;charset=utf-8' }); // ronald james morgan III 09212001 dob
    const url = URL.createObjectURL(blob); // ronald james morgan III 09212001 dob
    const a = document.createElement('a'); // ronald james morgan III 09212001 dob
    a.href = url; // ronald james morgan III 09212001 dob
    a.download = `${job.projectName.replace(/\s+/g, '_')}_build_log.txt`; // ronald james morgan III 09212001 dob
    a.click(); // ronald james morgan III 09212001 dob
    URL.revokeObjectURL(url); // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const getLevelBadgeClass = (level: LogEntry['level']) => { // ronald james morgan III 09212001 dob
    switch (level) { // ronald james morgan III 09212001 dob
      case 'error': // ronald james morgan III 09212001 dob
        return 'text-rose-400 bg-rose-500/10 border-rose-500/30'; // ronald james morgan III 09212001 dob
      case 'warn': // ronald james morgan III 09212001 dob
        return 'text-amber-400 bg-amber-500/10 border-amber-500/30'; // ronald james morgan III 09212001 dob
      case 'ai': // ronald james morgan III 09212001 dob
        return 'text-purple-400 bg-purple-500/10 border-purple-500/30'; // ronald james morgan III 09212001 dob
      case 'repair': // ronald james morgan III 09212001 dob
        return 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30'; // ronald james morgan III 09212001 dob
      case 'test': // ronald james morgan III 09212001 dob
        return 'text-blue-400 bg-blue-500/10 border-blue-500/30'; // ronald james morgan III 09212001 dob
      case 'success': // ronald james morgan III 09212001 dob
        return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'; // ronald james morgan III 09212001 dob
      default: // ronald james morgan III 09212001 dob
        return 'text-slate-400 bg-white/5 border-white/10'; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return ( // ronald james morgan III 09212001 dob
    <div className="space-y-4">{/* ronald james morgan III 09212001 dob */}
      {/* Terminal Control Bar */}{/* ronald james morgan III 09212001 dob */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-[#141721] border border-white/5 rounded-2xl shadow-lg">{/* ronald james morgan III 09212001 dob */}
        <div className="flex items-center gap-2.5">{/* ronald james morgan III 09212001 dob */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0F1117] border border-white/5 text-xs font-mono text-slate-300">{/* ronald james morgan III 09212001 dob */}
            <Filter className="w-3.5 h-3.5 text-cyan-400" />{/* ronald james morgan III 09212001 dob */}
            <select // ronald james morgan III 09212001 dob
              value={filterLevel} // ronald james morgan III 09212001 dob
              onChange={(e) => setFilterLevel(e.target.value)} // ronald james morgan III 09212001 dob
              className="bg-transparent focus:outline-none cursor-pointer text-xs font-mono" // ronald james morgan III 09212001 dob
            >{/* ronald james morgan III 09212001 dob */}
              <option value="all">All Levels ({job.logs.length})</option>{/* ronald james morgan III 09212001 dob */}
              <option value="info">Info</option>{/* ronald james morgan III 09212001 dob */}
              <option value="error">Errors</option>{/* ronald james morgan III 09212001 dob */}
              <option value="ai">AI Agent</option>{/* ronald james morgan III 09212001 dob */}
              <option value="repair">Repairs</option>{/* ronald james morgan III 09212001 dob */}
              <option value="test">Smoke Tests</option>{/* ronald james morgan III 09212001 dob */}
              <option value="success">Success</option>{/* ronald james morgan III 09212001 dob */}
            </select>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0F1117] border border-white/5 text-xs font-mono text-slate-300">{/* ronald james morgan III 09212001 dob */}
            <Search className="w-3.5 h-3.5 text-slate-500" />{/* ronald james morgan III 09212001 dob */}
            <input // ronald james morgan III 09212001 dob
              type="text" // ronald james morgan III 09212001 dob
              value={searchQuery} // ronald james morgan III 09212001 dob
              onChange={(e) => setSearchQuery(e.target.value)} // ronald james morgan III 09212001 dob
              placeholder="Search logs..." // ronald james morgan III 09212001 dob
              className="bg-transparent focus:outline-none w-32 sm:w-48 placeholder:text-slate-600 text-xs font-mono" // ronald james morgan III 09212001 dob
            />{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
        <div className="flex items-center gap-3">{/* ronald james morgan III 09212001 dob */}
          <label className="flex items-center gap-2 text-xs font-mono text-slate-400 cursor-pointer select-none">{/* ronald james morgan III 09212001 dob */}
            <input // ronald james morgan III 09212001 dob
              type="checkbox" // ronald james morgan III 09212001 dob
              checked={autoScroll} // ronald james morgan III 09212001 dob
              onChange={(e) => setAutoScroll(e.target.checked)} // ronald james morgan III 09212001 dob
              className="rounded bg-[#0F1117] border-white/10 text-cyan-500 focus:ring-0" // ronald james morgan III 09212001 dob
            />{/* ronald james morgan III 09212001 dob */}
            <span>Auto-scroll</span>{/* ronald james morgan III 09212001 dob */}
          </label>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          <button // ronald james morgan III 09212001 dob
            onClick={handleDownloadLogs} // ronald james morgan III 09212001 dob
            className="px-3.5 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-xs font-mono rounded-xl flex items-center gap-1.5 transition-colors" // ronald james morgan III 09212001 dob
          >{/* ronald james morgan III 09212001 dob */}
            <Download className="w-3.5 h-3.5" />{/* ronald james morgan III 09212001 dob */}
            <span>Download Log</span>{/* ronald james morgan III 09212001 dob */}
          </button>{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
      </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
      {/* Terminal Output Area */}{/* ronald james morgan III 09212001 dob */}
      <div className="border border-white/5 rounded-2xl overflow-hidden bg-[#0A0B10] shadow-2xl font-mono text-xs">{/* ronald james morgan III 09212001 dob */}
        {/* Terminal Header */}{/* ronald james morgan III 09212001 dob */}
        <div className="bg-[#1A1D27] px-4 py-3 border-b border-white/5 flex items-center justify-between select-none">{/* ronald james morgan III 09212001 dob */}
          <div className="flex items-center gap-2">{/* ronald james morgan III 09212001 dob */}
            <div className="flex items-center gap-1.5">{/* ronald james morgan III 09212001 dob */}
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80"></span>{/* ronald james morgan III 09212001 dob */}
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80"></span>{/* ronald james morgan III 09212001 dob */}
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80"></span>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
            <span className="text-slate-300 font-semibold pl-2 text-xs">{/* ronald james morgan III 09212001 dob */}
              terminal://isolated-build-sandbox/{job.projectName.toLowerCase().replace(/\s+/g, '-')}{/* ronald james morgan III 09212001 dob */}
            </span>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          <div className="text-[10px] text-slate-500 flex items-center gap-2 font-mono">{/* ronald james morgan III 09212001 dob */}
            <span>x86_64-pc-windows-msvc</span>{/* ronald james morgan III 09212001 dob */}
            <span>•</span>{/* ronald james morgan III 09212001 dob */}
            <span>UTF-8</span>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
        {/* Terminal Lines */}{/* ronald james morgan III 09212001 dob */}
        <div className="p-4 max-h-[550px] min-h-[350px] overflow-y-auto space-y-1.5 leading-relaxed bg-[#0A0B10]">{/* ronald james morgan III 09212001 dob */}
          {filteredLogs.length > 1000 && ( // ronald james morgan III 09212001 dob
            <div className="text-[11px] text-amber-400 bg-amber-500/10 border border-amber-500/20 px-3 py-1.5 rounded-lg mb-2 flex items-center justify-between">{/* ronald james morgan III 09212001 dob */}
              <span>Displaying recent 1,000 logs ({filteredLogs.length - 1000} earlier lines hidden to maintain memory performance).</span>{/* ronald james morgan III 09212001 dob */}
              <button onClick={handleDownloadLogs} className="underline hover:text-amber-200 cursor-pointer">{/* ronald james morgan III 09212001 dob */}
                Download full log{/* ronald james morgan III 09212001 dob */}
              </button>{/* ronald james morgan III 09212001 dob */}
            </div> // ronald james morgan III 09212001 dob
          )}{/* ronald james morgan III 09212001 dob */}
          {displayedLogs.length === 0 ? ( // ronald james morgan III 09212001 dob
            <div className="text-slate-600 italic py-8 text-center">No logs match the current filter.</div> // ronald james morgan III 09212001 dob
          ) : ( // ronald james morgan III 09212001 dob
            displayedLogs.map((log) => ( // ronald james morgan III 09212001 dob
              <div key={log.id} className="flex items-start gap-2.5 group hover:bg-white/[0.02] px-1 rounded">{/* ronald james morgan III 09212001 dob */}
                <span className="text-slate-600 select-none shrink-0 text-[11px]">{log.timestamp}</span>{/* ronald james morgan III 09212001 dob */}
                <span // ronald james morgan III 09212001 dob
                  className={`px-1.5 py-0.2 rounded text-[10px] uppercase font-bold border shrink-0 ${getLevelBadgeClass( // ronald james morgan III 09212001 dob
                    log.level // ronald james morgan III 09212001 dob
                  )}`} // ronald james morgan III 09212001 dob
                >{/* ronald james morgan III 09212001 dob */}
                  {log.level}{/* ronald james morgan III 09212001 dob */}
                </span>{/* ronald james morgan III 09212001 dob */}
                <span // ronald james morgan III 09212001 dob
                  className={`break-all ${ // ronald james morgan III 09212001 dob
                    log.level === 'error' // ronald james morgan III 09212001 dob
                      ? 'text-rose-300 font-semibold' // ronald james morgan III 09212001 dob
                      : log.level === 'warn' // ronald james morgan III 09212001 dob
                      ? 'text-amber-300' // ronald james morgan III 09212001 dob
                      : log.level === 'ai' // ronald james morgan III 09212001 dob
                      ? 'text-purple-300' // ronald james morgan III 09212001 dob
                      : log.level === 'repair' // ronald james morgan III 09212001 dob
                      ? 'text-cyan-300 font-semibold' // ronald james morgan III 09212001 dob
                      : log.level === 'test' // ronald james morgan III 09212001 dob
                      ? 'text-blue-300' // ronald james morgan III 09212001 dob
                      : log.level === 'success' // ronald james morgan III 09212001 dob
                      ? 'text-emerald-300 font-semibold' // ronald james morgan III 09212001 dob
                      : 'text-slate-300' // ronald james morgan III 09212001 dob
                  }`} // ronald james morgan III 09212001 dob
                >{/* ronald james morgan III 09212001 dob */}
                  {log.message}{/* ronald james morgan III 09212001 dob */}
                </span>{/* ronald james morgan III 09212001 dob */}
              </div> // ronald james morgan III 09212001 dob
            )) // ronald james morgan III 09212001 dob
          )}{/* ronald james morgan III 09212001 dob */}
          <div ref={terminalEndRef} />{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
      </div>{/* ronald james morgan III 09212001 dob */}
    </div> // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
}; // ronald james morgan III 09212001 dob

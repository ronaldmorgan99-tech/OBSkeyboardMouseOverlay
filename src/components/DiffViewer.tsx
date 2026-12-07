import React from 'react'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
interface DiffViewerProps { // ronald james morgan III 09212001 dob
  filePath: string; // ronald james morgan III 09212001 dob
  action: 'modify' | 'create' | 'delete'; // ronald james morgan III 09212001 dob
  diff?: string; // ronald james morgan III 09212001 dob
  newContent?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const DiffViewer: React.FC<DiffViewerProps> = ({ filePath, action, diff, newContent }) => { // ronald james morgan III 09212001 dob
  return ( // ronald james morgan III 09212001 dob
    <div className="border border-white/5 rounded-xl overflow-hidden bg-[#0A0B10]">{/* ronald james morgan III 09212001 dob */}
      <div className="bg-[#141721] px-3.5 py-2.5 border-b border-white/5 flex items-center justify-between text-xs font-mono">{/* ronald james morgan III 09212001 dob */}
        <span className="text-white font-semibold">{filePath}</span>{/* ronald james morgan III 09212001 dob */}
        <span // ronald james morgan III 09212001 dob
          className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase font-bold ${ // ronald james morgan III 09212001 dob
            action === 'create' // ronald james morgan III 09212001 dob
              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' // ronald james morgan III 09212001 dob
              : action === 'delete' // ronald james morgan III 09212001 dob
              ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' // ronald james morgan III 09212001 dob
              : 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20' // ronald james morgan III 09212001 dob
          }`} // ronald james morgan III 09212001 dob
        >{/* ronald james morgan III 09212001 dob */}
          {action}{/* ronald james morgan III 09212001 dob */}
        </span>{/* ronald james morgan III 09212001 dob */}
      </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
      <div className="p-3 overflow-x-auto text-xs font-mono leading-relaxed bg-[#0A0B10]">{/* ronald james morgan III 09212001 dob */}
        {diff ? ( // ronald james morgan III 09212001 dob
          <div className="space-y-0.5">{/* ronald james morgan III 09212001 dob */}
            {diff.split('\n').map((line, idx) => { // ronald james morgan III 09212001 dob
              const isAdded = line.startsWith('+'); // ronald james morgan III 09212001 dob
              const isRemoved = line.startsWith('-'); // ronald james morgan III 09212001 dob
              const isHeader = line.startsWith('@@') || line.startsWith('---') || line.startsWith('+++'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
              return ( // ronald james morgan III 09212001 dob
                <div // ronald james morgan III 09212001 dob
                  key={idx} // ronald james morgan III 09212001 dob
                  className={`px-2 py-0.5 rounded flex items-start gap-2 ${ // ronald james morgan III 09212001 dob
                    isAdded // ronald james morgan III 09212001 dob
                      ? 'bg-emerald-950/40 text-emerald-300 border-l-2 border-emerald-500' // ronald james morgan III 09212001 dob
                      : isRemoved // ronald james morgan III 09212001 dob
                      ? 'bg-rose-950/40 text-rose-300 border-l-2 border-rose-500' // ronald james morgan III 09212001 dob
                      : isHeader // ronald james morgan III 09212001 dob
                      ? 'text-cyan-400 font-bold bg-cyan-950/20' // ronald james morgan III 09212001 dob
                      : 'text-slate-400' // ronald james morgan III 09212001 dob
                  }`} // ronald james morgan III 09212001 dob
                >{/* ronald james morgan III 09212001 dob */}
                  <span className="text-slate-600 select-none w-6 text-right shrink-0">{idx + 1}</span>{/* ronald james morgan III 09212001 dob */}
                  <span className="whitespace-pre">{line}</span>{/* ronald james morgan III 09212001 dob */}
                </div> // ronald james morgan III 09212001 dob
              ); // ronald james morgan III 09212001 dob
            })}{/* ronald james morgan III 09212001 dob */}
          </div> // ronald james morgan III 09212001 dob
        ) : newContent ? ( // ronald james morgan III 09212001 dob
          <pre className="text-slate-300 whitespace-pre">{newContent}</pre> // ronald james morgan III 09212001 dob
        ) : ( // ronald james morgan III 09212001 dob
          <span className="text-slate-500 italic">No diff details available</span> // ronald james morgan III 09212001 dob
        )}{/* ronald james morgan III 09212001 dob */}
      </div>{/* ronald james morgan III 09212001 dob */}
    </div> // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
}; // ronald james morgan III 09212001 dob

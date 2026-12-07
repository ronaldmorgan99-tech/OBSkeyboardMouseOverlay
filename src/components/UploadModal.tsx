import React, { useState, useRef, useEffect, useMemo } from 'react'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  X, // ronald james morgan III 09212001 dob
  Upload, // ronald james morgan III 09212001 dob
  FileArchive, // ronald james morgan III 09212001 dob
  AlertCircle, // ronald james morgan III 09212001 dob
  ArrowRight, // ronald james morgan III 09212001 dob
  Loader2, // ronald james morgan III 09212001 dob
  ShieldCheck, // ronald james morgan III 09212001 dob
  FolderTree, // ronald james morgan III 09212001 dob
  FileCode, // ronald james morgan III 09212001 dob
  Folder, // ronald james morgan III 09212001 dob
  Cpu, // ronald james morgan III 09212001 dob
  CheckCircle2, // ronald james morgan III 09212001 dob
  HelpCircle // ronald james morgan III 09212001 dob
} from 'lucide-react'; // ronald james morgan III 09212001 dob
import JSZip from 'jszip'; // ronald james morgan III 09212001 dob
import { normalizeZipEntryPaths, isSourceFileCandidate, isBinaryFilePath } from '../utils/zipUtils'; // ronald james morgan III 09212001 dob
import { ProjectAnalysis, SourceZipMetadata } from '../types/build'; // ronald james morgan III 09212001 dob
import { inspectProject } from '../engine/intelligence/projectIntelligence'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
interface UploadModalProps { // ronald james morgan III 09212001 dob
  isOpen: boolean; // ronald james morgan III 09212001 dob
  onClose: () => void; // ronald james morgan III 09212001 dob
  onSubmit: (projectName: string, files: Record<string, string>, zipMeta?: SourceZipMetadata) => void; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
interface TopLevelEntry { // ronald james morgan III 09212001 dob
  name: string; // ronald james morgan III 09212001 dob
  kind: 'directory' | 'file'; // ronald james morgan III 09212001 dob
  fileCount: number; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function summarizeTopLevelStructure(files: Record<string, string>): { // ronald james morgan III 09212001 dob
  entries: TopLevelEntry[]; // ronald james morgan III 09212001 dob
  totalTopLevelCount: number; // ronald james morgan III 09212001 dob
} { // ronald james morgan III 09212001 dob
  const dirCounts = new Map<string, number>(); // ronald james morgan III 09212001 dob
  const rootFiles: string[] = []; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  for (const rawPath of Object.keys(files)) { // ronald james morgan III 09212001 dob
    const clean = rawPath.replace(/^\/+/, ''); // ronald james morgan III 09212001 dob
    if (!clean) continue; // ronald james morgan III 09212001 dob
    const slashIdx = clean.indexOf('/'); // ronald james morgan III 09212001 dob
    if (slashIdx === -1) { // ronald james morgan III 09212001 dob
      rootFiles.push(clean); // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      const topDir = clean.slice(0, slashIdx); // ronald james morgan III 09212001 dob
      dirCounts.set(topDir, (dirCounts.get(topDir) || 0) + 1); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const dirEntries: TopLevelEntry[] = Array.from(dirCounts.entries()) // ronald james morgan III 09212001 dob
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])) // ronald james morgan III 09212001 dob
    .map(([name, fileCount]) => ({ // ronald james morgan III 09212001 dob
      name: `${name}/`, // ronald james morgan III 09212001 dob
      kind: 'directory', // ronald james morgan III 09212001 dob
      fileCount // ronald james morgan III 09212001 dob
    })); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const fileEntries: TopLevelEntry[] = rootFiles // ronald james morgan III 09212001 dob
    .sort((a, b) => a.localeCompare(b)) // ronald james morgan III 09212001 dob
    .map((name) => ({ // ronald james morgan III 09212001 dob
      name, // ronald james morgan III 09212001 dob
      kind: 'file', // ronald james morgan III 09212001 dob
      fileCount: 1 // ronald james morgan III 09212001 dob
    })); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const combined = [...dirEntries, ...fileEntries]; // ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    entries: combined.slice(0, 8), // ronald james morgan III 09212001 dob
    totalTopLevelCount: combined.length // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function resolveDetectedEntryFile( // ronald james morgan III 09212001 dob
  analysis: ProjectAnalysis, // ronald james morgan III 09212001 dob
  files: Record<string, string> // ronald james morgan III 09212001 dob
): string | null { // ronald james morgan III 09212001 dob
  if (analysis.sourceStructureSummary.entryPoints.length > 0) { // ronald james morgan III 09212001 dob
    return analysis.sourceStructureSummary.entryPoints[0]; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (analysis.architectureReport?.frontendEntry) { // ronald james morgan III 09212001 dob
    return analysis.architectureReport.frontendEntry; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (analysis.architectureReport?.backendEntry) { // ronald james morgan III 09212001 dob
    return analysis.architectureReport.backendEntry; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const pyCandidate = analysis.pyInstallerCompatibility?.entryPoint; // ronald james morgan III 09212001 dob
  if (pyCandidate && Object.prototype.hasOwnProperty.call(files, pyCandidate)) { // ronald james morgan III 09212001 dob
    return pyCandidate; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return null; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const UploadModal: React.FC<UploadModalProps> = ({ isOpen, onClose, onSubmit }) => { // ronald james morgan III 09212001 dob
  const [dragActive, setDragActive] = useState(false); // ronald james morgan III 09212001 dob
  const [selectedFile, setSelectedFile] = useState<File | null>(null); // ronald james morgan III 09212001 dob
  const [projectName, setProjectName] = useState(''); // ronald james morgan III 09212001 dob
  const [processingStage, setProcessingStage] = useState<'idle' | 'extracting' | 'inspecting'>('idle'); // ronald james morgan III 09212001 dob
  const [extractedFiles, setExtractedFiles] = useState<Record<string, string> | null>(null); // ronald james morgan III 09212001 dob
  const [projectAnalysis, setProjectAnalysis] = useState<ProjectAnalysis | null>(null); // ronald james morgan III 09212001 dob
  const [sourceZipMeta, setSourceZipMeta] = useState<SourceZipMetadata | null>(null); // ronald james morgan III 09212001 dob
  const [error, setError] = useState<string | null>(null); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const fileInputRef = useRef<HTMLInputElement>(null); // ronald james morgan III 09212001 dob
  const lastProcessedSignatureRef = useRef<string | null>(null); // ronald james morgan III 09212001 dob
  const lastProcessedSha256Ref = useRef<string | null>(null); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const isBusy = processingStage !== 'idle'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  useEffect(() => { // ronald james morgan III 09212001 dob
    if (!isOpen) return; // ronald james morgan III 09212001 dob
    const handleKeyDown = (e: KeyboardEvent) => { // ronald james morgan III 09212001 dob
      if (e.key === 'Escape' && !isBusy) { // ronald james morgan III 09212001 dob
        onClose(); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
    window.addEventListener('keydown', handleKeyDown); // ronald james morgan III 09212001 dob
    return () => window.removeEventListener('keydown', handleKeyDown); // ronald james morgan III 09212001 dob
  }, [isOpen, isBusy, onClose]); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const topLevelStructure = useMemo(() => { // ronald james morgan III 09212001 dob
    if (!extractedFiles) return null; // ronald james morgan III 09212001 dob
    return summarizeTopLevelStructure(extractedFiles); // ronald james morgan III 09212001 dob
  }, [extractedFiles]); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const detectedEntryFile = useMemo(() => { // ronald james morgan III 09212001 dob
    if (!projectAnalysis || !extractedFiles) return null; // ronald james morgan III 09212001 dob
    return resolveDetectedEntryFile(projectAnalysis, extractedFiles); // ronald james morgan III 09212001 dob
  }, [projectAnalysis, extractedFiles]); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!isOpen) return null; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const handleDrag = (e: React.DragEvent) => { // ronald james morgan III 09212001 dob
    e.preventDefault(); // ronald james morgan III 09212001 dob
    e.stopPropagation(); // ronald james morgan III 09212001 dob
    if (e.type === 'dragenter' || e.type === 'dragover') { // ronald james morgan III 09212001 dob
      setDragActive(true); // ronald james morgan III 09212001 dob
    } else if (e.type === 'dragleave') { // ronald james morgan III 09212001 dob
      setDragActive(false); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const processZipFile = async (file: File) => { // ronald james morgan III 09212001 dob
    const fileSignature = `${file.name}:${file.size}:${file.lastModified}`; // ronald james morgan III 09212001 dob
    if ( // ronald james morgan III 09212001 dob
      lastProcessedSignatureRef.current === fileSignature && // ronald james morgan III 09212001 dob
      extractedFiles && // ronald james morgan III 09212001 dob
      projectAnalysis && // ronald james morgan III 09212001 dob
      sourceZipMeta // ronald james morgan III 09212001 dob
    ) { // ronald james morgan III 09212001 dob
      setError(null); // ronald james morgan III 09212001 dob
      return; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      setProcessingStage('extracting'); // ronald james morgan III 09212001 dob
      setError(null); // ronald james morgan III 09212001 dob
      setSelectedFile(file); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const inferredName = file.name // ronald james morgan III 09212001 dob
        .replace(/\.zip$/i, '') // ronald james morgan III 09212001 dob
        .replace(/\s*\(\d+\)\s*$/i, '') // ronald james morgan III 09212001 dob
        .replace(/\s*-\s*copy\s*$/i, '') // ronald james morgan III 09212001 dob
        .replace(/[-_]/g, ' ') // ronald james morgan III 09212001 dob
        .trim(); // ronald james morgan III 09212001 dob
      setProjectName(inferredName.replace(/\b\w/g, (c) => c.toUpperCase())); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 1. Calculate Immutable Raw ZIP SHA-256 Digest | ronald james morgan III 09212001 dob
      const rawBuffer = await file.arrayBuffer(); // ronald james morgan III 09212001 dob
      const hashBuffer = await crypto.subtle.digest('SHA-256', rawBuffer); // ronald james morgan III 09212001 dob
      const hashArray = Array.from(new Uint8Array(hashBuffer)); // ronald james morgan III 09212001 dob
      const zipSha256 = hashArray.map((b) => b.toString(16).padStart(2, '0')).join(''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Avoid redundant extraction/inspection if identical archive content is already loaded | ronald james morgan III 09212001 dob
      if ( // ronald james morgan III 09212001 dob
        lastProcessedSha256Ref.current === zipSha256 && // ronald james morgan III 09212001 dob
        extractedFiles && // ronald james morgan III 09212001 dob
        projectAnalysis && // ronald james morgan III 09212001 dob
        sourceZipMeta // ronald james morgan III 09212001 dob
      ) { // ronald james morgan III 09212001 dob
        const updatedMeta: SourceZipMetadata = { // ronald james morgan III 09212001 dob
          ...sourceZipMeta, // ronald james morgan III 09212001 dob
          fileName: file.name, // ronald james morgan III 09212001 dob
          sizeBytes: file.size // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
        setSourceZipMeta(updatedMeta); // ronald james morgan III 09212001 dob
        lastProcessedSignatureRef.current = fileSignature; // ronald james morgan III 09212001 dob
        setProcessingStage('idle'); // ronald james morgan III 09212001 dob
        return; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 2. Isolated ZIP Extraction | ronald james morgan III 09212001 dob
      const zip = new JSZip(); // ronald james morgan III 09212001 dob
      const contents = await zip.loadAsync(file); // ronald james morgan III 09212001 dob
      const filesMap: Record<string, string> = {}; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const fileEntries = Object.keys(contents.files).filter((p) => !contents.files[p].dir); // ronald james morgan III 09212001 dob
      const pathMap = normalizeZipEntryPaths(fileEntries); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      for (const [originalPath, cleanPath] of pathMap.entries()) { // ronald james morgan III 09212001 dob
        if (!cleanPath || !isSourceFileCandidate(cleanPath)) { // ronald james morgan III 09212001 dob
          continue; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        // Strict Path Traversal Guard (Requirement 4) | ronald james morgan III 09212001 dob
        if ( // ronald james morgan III 09212001 dob
          cleanPath.startsWith('/') || // ronald james morgan III 09212001 dob
          cleanPath.startsWith('\\') || // ronald james morgan III 09212001 dob
          cleanPath.includes('..') || // ronald james morgan III 09212001 dob
          /^[a-zA-Z]:/.test(cleanPath) // ronald james morgan III 09212001 dob
        ) { // ronald james morgan III 09212001 dob
          console.warn(`[UploadModal] Rejected dangerous zip entry path traversal: ${cleanPath}`); // ronald james morgan III 09212001 dob
          continue; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          const zipEntry = contents.files[originalPath]; // ronald james morgan III 09212001 dob
          if (zipEntry) { // ronald james morgan III 09212001 dob
            if (isBinaryFilePath(cleanPath)) { // ronald james morgan III 09212001 dob
              const b64 = await zipEntry.async('base64'); // ronald james morgan III 09212001 dob
              filesMap[cleanPath] = b64; // ronald james morgan III 09212001 dob
            } else { // ronald james morgan III 09212001 dob
              const text = await zipEntry.async('text'); // ronald james morgan III 09212001 dob
              filesMap[cleanPath] = text; // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } catch { // ronald james morgan III 09212001 dob
          // Ignore binary or unreadable file // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (Object.keys(filesMap).length === 0) { // ronald james morgan III 09212001 dob
        throw new Error('No readable source code files found in the ZIP archive.'); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 3. Pre-Build Stack Inspection | ronald james morgan III 09212001 dob
      setProcessingStage('inspecting'); // ronald james morgan III 09212001 dob
      let analysis: ProjectAnalysis; // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        analysis = inspectProject(filesMap); // ronald james morgan III 09212001 dob
      } catch (inspectErr: any) { // ronald james morgan III 09212001 dob
        throw new Error( // ronald james morgan III 09212001 dob
          `Project inspection failed: ${inspectErr?.message || 'Unable to analyze extracted source files.'}` // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const meta: SourceZipMetadata = { // ronald james morgan III 09212001 dob
        fileName: file.name, // ronald james morgan III 09212001 dob
        sha256: zipSha256, // ronald james morgan III 09212001 dob
        sizeBytes: file.size, // ronald james morgan III 09212001 dob
        uploadedAt: new Date().toISOString(), // ronald james morgan III 09212001 dob
        fileCount: Object.keys(filesMap).length // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      console.log(`[UploadModal] SOURCE PACKAGE IDENTIFIED:`); // ronald james morgan III 09212001 dob
      console.log(`  Name: ${meta.fileName}`); // ronald james morgan III 09212001 dob
      console.log(`  SHA256: ${meta.sha256}`); // ronald james morgan III 09212001 dob
      console.log(`  Size: ${meta.sizeBytes} bytes`); // ronald james morgan III 09212001 dob
      console.log(`  Files: ${meta.fileCount}`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      lastProcessedSignatureRef.current = fileSignature; // ronald james morgan III 09212001 dob
      lastProcessedSha256Ref.current = zipSha256; // ronald james morgan III 09212001 dob
      setSourceZipMeta(meta); // ronald james morgan III 09212001 dob
      setExtractedFiles(filesMap); // ronald james morgan III 09212001 dob
      setProjectAnalysis(analysis); // ronald james morgan III 09212001 dob
      setProcessingStage('idle'); // ronald james morgan III 09212001 dob
    } catch (err: any) { // ronald james morgan III 09212001 dob
      setError(`Failed to process ZIP: ${err.message || 'Invalid ZIP format'}`); // ronald james morgan III 09212001 dob
      setProcessingStage('idle'); // ronald james morgan III 09212001 dob
      setExtractedFiles(null); // ronald james morgan III 09212001 dob
      setProjectAnalysis(null); // ronald james morgan III 09212001 dob
      setSourceZipMeta(null); // ronald james morgan III 09212001 dob
      lastProcessedSignatureRef.current = null; // ronald james morgan III 09212001 dob
      lastProcessedSha256Ref.current = null; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const handleDrop = (e: React.DragEvent) => { // ronald james morgan III 09212001 dob
    e.preventDefault(); // ronald james morgan III 09212001 dob
    e.stopPropagation(); // ronald james morgan III 09212001 dob
    setDragActive(false); // ronald james morgan III 09212001 dob
    if (e.dataTransfer.files && e.dataTransfer.files[0]) { // ronald james morgan III 09212001 dob
      const file = e.dataTransfer.files[0]; // ronald james morgan III 09212001 dob
      if (file.name.toLowerCase().endsWith('.zip')) { // ronald james morgan III 09212001 dob
        processZipFile(file); // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        setError('Please upload a valid .zip project archive.'); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => { // ronald james morgan III 09212001 dob
    if (e.target.files && e.target.files[0]) { // ronald james morgan III 09212001 dob
      processZipFile(e.target.files[0]); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const handleSubmit = () => { // ronald james morgan III 09212001 dob
    if (!extractedFiles || Object.keys(extractedFiles).length === 0) { // ronald james morgan III 09212001 dob
      setError('Please upload a project ZIP with valid source files.'); // ronald james morgan III 09212001 dob
      return; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    const finalName = projectName.trim() || 'Windows Application'; // ronald james morgan III 09212001 dob
    onSubmit(finalName, extractedFiles, sourceZipMeta || undefined); // ronald james morgan III 09212001 dob
    onClose(); // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const isFrameworkDetected = // ronald james morgan III 09212001 dob
    projectAnalysis && projectAnalysis.framework.value !== 'Unknown'; // ronald james morgan III 09212001 dob
  const isLanguageDetected = // ronald james morgan III 09212001 dob
    projectAnalysis && projectAnalysis.language.value !== 'Unknown'; // ronald james morgan III 09212001 dob
  const isBuildSystemDetected = // ronald james morgan III 09212001 dob
    projectAnalysis && projectAnalysis.buildSystem.value !== 'None'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return ( // ronald james morgan III 09212001 dob
    <div // ronald james morgan III 09212001 dob
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto font-sans" // ronald james morgan III 09212001 dob
      role="dialog" // ronald james morgan III 09212001 dob
      aria-modal="true" // ronald james morgan III 09212001 dob
      aria-labelledby="upload-modal-title" // ronald james morgan III 09212001 dob
      aria-describedby="upload-modal-desc" // ronald james morgan III 09212001 dob
    >{/* ronald james morgan III 09212001 dob */}
      <div className="bg-[#141721] border border-white/10 rounded-2xl max-w-2xl w-full p-6 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto">{/* ronald james morgan III 09212001 dob */}
        {/* Modal Header */}{/* ronald james morgan III 09212001 dob */}
        <div className="flex items-center justify-between pb-4 border-b border-white/5">{/* ronald james morgan III 09212001 dob */}
          <div className="flex items-center gap-3">{/* ronald james morgan III 09212001 dob */}
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-500/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">{/* ronald james morgan III 09212001 dob */}
              <FileArchive className="w-4 h-4" aria-hidden="true" />{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
            <div>{/* ronald james morgan III 09212001 dob */}
              <h2 id="upload-modal-title" className="text-base font-bold text-white font-sans">{/* ronald james morgan III 09212001 dob */}
                Upload Project ZIP{/* ronald james morgan III 09212001 dob */}
              </h2>{/* ronald james morgan III 09212001 dob */}
              <p id="upload-modal-desc" className="text-xs text-slate-400 font-sans">{/* ronald james morgan III 09212001 dob */}
                Google AI Studio export, GitHub archive, or local project folder{/* ronald james morgan III 09212001 dob */}
              </p>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
          <button // ronald james morgan III 09212001 dob
            type="button" // ronald james morgan III 09212001 dob
            onClick={onClose} // ronald james morgan III 09212001 dob
            disabled={isBusy} // ronald james morgan III 09212001 dob
            aria-label="Close upload modal" // ronald james morgan III 09212001 dob
            title="Close" // ronald james morgan III 09212001 dob
            className="text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-white/5 transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400" // ronald james morgan III 09212001 dob
          >{/* ronald james morgan III 09212001 dob */}
            <X className="w-4 h-4" aria-hidden="true" />{/* ronald james morgan III 09212001 dob */}
          </button>{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
        <div className="mt-5 space-y-4">{/* ronald james morgan III 09212001 dob */}
          {/* Accessible Dropzone */}{/* ronald james morgan III 09212001 dob */}
          <div // ronald james morgan III 09212001 dob
            role="button" // ronald james morgan III 09212001 dob
            tabIndex={0} // ronald james morgan III 09212001 dob
            aria-label="Select or drag and drop a project ZIP archive" // ronald james morgan III 09212001 dob
            onDragEnter={handleDrag} // ronald james morgan III 09212001 dob
            onDragLeave={handleDrag} // ronald james morgan III 09212001 dob
            onDragOver={handleDrag} // ronald james morgan III 09212001 dob
            onDrop={handleDrop} // ronald james morgan III 09212001 dob
            onClick={() => fileInputRef.current?.click()} // ronald james morgan III 09212001 dob
            onKeyDown={(e) => { // ronald james morgan III 09212001 dob
              if (e.key === 'Enter' || e.key === ' ') { // ronald james morgan III 09212001 dob
                e.preventDefault(); // ronald james morgan III 09212001 dob
                fileInputRef.current?.click(); // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            }} // ronald james morgan III 09212001 dob
            className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${ // ronald james morgan III 09212001 dob
              dragActive // ronald james morgan III 09212001 dob
                ? 'border-cyan-400 bg-cyan-500/10' // ronald james morgan III 09212001 dob
                : selectedFile && !error // ronald james morgan III 09212001 dob
                ? 'border-emerald-500/40 bg-emerald-500/5' // ronald james morgan III 09212001 dob
                : 'border-white/10 hover:border-cyan-500/40 bg-[#0F1117]' // ronald james morgan III 09212001 dob
            }`} // ronald james morgan III 09212001 dob
          >{/* ronald james morgan III 09212001 dob */}
            <input // ronald james morgan III 09212001 dob
              ref={fileInputRef} // ronald james morgan III 09212001 dob
              type="file" // ronald james morgan III 09212001 dob
              accept=".zip" // ronald james morgan III 09212001 dob
              onChange={handleFileInputChange} // ronald james morgan III 09212001 dob
              className="hidden" // ronald james morgan III 09212001 dob
            />{/* ronald james morgan III 09212001 dob */}
            <div className="flex flex-col items-center gap-2">{/* ronald james morgan III 09212001 dob */}
              <div className="w-11 h-11 rounded-2xl bg-[#141721] border border-white/10 flex items-center justify-center text-cyan-400 shadow-md">{/* ronald james morgan III 09212001 dob */}
                {isBusy ? ( // ronald james morgan III 09212001 dob
                  <Loader2 className="w-5 h-5 animate-spin text-cyan-400" aria-hidden="true" /> // ronald james morgan III 09212001 dob
                ) : ( // ronald james morgan III 09212001 dob
                  <Upload className="w-5 h-5" aria-hidden="true" /> // ronald james morgan III 09212001 dob
                )}{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
              {isBusy ? ( // ronald james morgan III 09212001 dob
                <div role="status" aria-live="polite">{/* ronald james morgan III 09212001 dob */}
                  <p className="text-sm font-medium text-cyan-300 font-sans">{/* ronald james morgan III 09212001 dob */}
                    {processingStage === 'extracting' // ronald james morgan III 09212001 dob
                      ? 'Extracting ZIP archive and verifying paths...' // ronald james morgan III 09212001 dob
                      : 'Running pre-build stack inspection...'}{/* ronald james morgan III 09212001 dob */}
                  </p>{/* ronald james morgan III 09212001 dob */}
                  <p className="text-xs text-slate-400 font-mono mt-0.5">{/* ronald james morgan III 09212001 dob */}
                    {selectedFile?.name}{/* ronald james morgan III 09212001 dob */}
                  </p>{/* ronald james morgan III 09212001 dob */}
                </div> // ronald james morgan III 09212001 dob
              ) : selectedFile && extractedFiles ? ( // ronald james morgan III 09212001 dob
                <div>{/* ronald james morgan III 09212001 dob */}
                  <p className="text-sm font-semibold text-emerald-400 font-mono">{/* ronald james morgan III 09212001 dob */}
                    {selectedFile.name}{/* ronald james morgan III 09212001 dob */}
                  </p>{/* ronald james morgan III 09212001 dob */}
                  <p className="text-xs text-slate-300 font-sans mt-0.5">{/* ronald james morgan III 09212001 dob */}
                    <span className="font-mono tabular-nums">{/* ronald james morgan III 09212001 dob */}
                      {(selectedFile.size / 1024).toFixed(1)} KB{/* ronald james morgan III 09212001 dob */}
                    </span>{' '}{/* ronald james morgan III 09212001 dob */}
                    •{' '}{/* ronald james morgan III 09212001 dob */}
                    <span className="font-mono tabular-nums">{/* ronald james morgan III 09212001 dob */}
                      {Object.keys(extractedFiles).length}{/* ronald james morgan III 09212001 dob */}
                    </span>{' '}{/* ronald james morgan III 09212001 dob */}
                    source files extracted (click to replace archive){/* ronald james morgan III 09212001 dob */}
                  </p>{/* ronald james morgan III 09212001 dob */}
                </div> // ronald james morgan III 09212001 dob
              ) : ( // ronald james morgan III 09212001 dob
                <div>{/* ronald james morgan III 09212001 dob */}
                  <p className="text-sm font-medium text-slate-200 font-sans">{/* ronald james morgan III 09212001 dob */}
                    Drag and drop your project{' '}{/* ronald james morgan III 09212001 dob */}
                    <span className="text-cyan-400 font-mono font-semibold">.zip</span> file here{/* ronald james morgan III 09212001 dob */}
                  </p>{/* ronald james morgan III 09212001 dob */}
                  <p className="text-xs text-slate-400 mt-1 font-sans">{/* ronald james morgan III 09212001 dob */}
                    or click to browse local files from your computer{/* ronald james morgan III 09212001 dob */}
                  </p>{/* ronald james morgan III 09212001 dob */}
                </div> // ronald james morgan III 09212001 dob
              )}{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          {/* Application Name Input */}{/* ronald james morgan III 09212001 dob */}
          <div>{/* ronald james morgan III 09212001 dob */}
            <label // ronald james morgan III 09212001 dob
              htmlFor="upload-project-name" // ronald james morgan III 09212001 dob
              className="text-[11px] font-sans text-slate-300 block mb-1.5 font-semibold uppercase tracking-wider" // ronald james morgan III 09212001 dob
            >{/* ronald james morgan III 09212001 dob */}
              Application Name{/* ronald james morgan III 09212001 dob */}
            </label>{/* ronald james morgan III 09212001 dob */}
            <input // ronald james morgan III 09212001 dob
              id="upload-project-name" // ronald james morgan III 09212001 dob
              type="text" // ronald james morgan III 09212001 dob
              value={projectName} // ronald james morgan III 09212001 dob
              onChange={(e) => setProjectName(e.target.value)} // ronald james morgan III 09212001 dob
              placeholder="e.g. My Windows Application" // ronald james morgan III 09212001 dob
              className="w-full bg-[#0F1117] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-cyan-500/60 focus:ring-2 focus:ring-cyan-500/20 font-sans" // ronald james morgan III 09212001 dob
            />{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          {/* Pre-Build Stack Inspection Summary */}{/* ronald james morgan III 09212001 dob */}
          {projectAnalysis && extractedFiles && !isBusy && ( // ronald james morgan III 09212001 dob
            <div // ronald james morgan III 09212001 dob
              aria-label="Pre-build project inspection summary" // ronald james morgan III 09212001 dob
              className="p-4 rounded-xl bg-[#0F1117] border border-white/10 space-y-3.5" // ronald james morgan III 09212001 dob
            >{/* ronald james morgan III 09212001 dob */}
              <div className="flex items-center justify-between flex-wrap gap-2 pb-2.5 border-b border-white/5">{/* ronald james morgan III 09212001 dob */}
                <div className="flex items-center gap-2">{/* ronald james morgan III 09212001 dob */}
                  <Cpu className="w-4 h-4 text-cyan-400 shrink-0" aria-hidden="true" />{/* ronald james morgan III 09212001 dob */}
                  <h3 className="text-xs font-sans font-bold uppercase tracking-wider text-white">{/* ronald james morgan III 09212001 dob */}
                    Pre-Build Stack Inspection{/* ronald james morgan III 09212001 dob */}
                  </h3>{/* ronald james morgan III 09212001 dob */}
                </div>{/* ronald james morgan III 09212001 dob */}
                <span className="text-[11px] font-mono tabular-nums text-slate-400">{/* ronald james morgan III 09212001 dob */}
                  Confidence: {projectAnalysis.overallConfidence}%{/* ronald james morgan III 09212001 dob */}
                </span>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
              {/* 5 Key Inspection Metrics */}{/* ronald james morgan III 09212001 dob */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">{/* ronald james morgan III 09212001 dob */}
                {/* 1. Detected Framework */}{/* ronald james morgan III 09212001 dob */}
                <div className="p-2.5 rounded-lg bg-[#141721] border border-white/5 flex items-start justify-between gap-2">{/* ronald james morgan III 09212001 dob */}
                  <div>{/* ronald james morgan III 09212001 dob */}
                    <span className="text-[10px] font-sans uppercase tracking-wider text-slate-400 block">{/* ronald james morgan III 09212001 dob */}
                      Detected Framework{/* ronald james morgan III 09212001 dob */}
                    </span>{/* ronald james morgan III 09212001 dob */}
                    {isFrameworkDetected ? ( // ronald james morgan III 09212001 dob
                      <span className="font-mono font-semibold text-white mt-0.5 block">{/* ronald james morgan III 09212001 dob */}
                        {projectAnalysis.framework.value}{/* ronald james morgan III 09212001 dob */}
                      </span> // ronald james morgan III 09212001 dob
                    ) : ( // ronald james morgan III 09212001 dob
                      <span className="font-sans italic text-amber-300/90 mt-0.5 block">{/* ronald james morgan III 09212001 dob */}
                        Could not be determined{/* ronald james morgan III 09212001 dob */}
                      </span> // ronald james morgan III 09212001 dob
                    )}{/* ronald james morgan III 09212001 dob */}
                  </div>{/* ronald james morgan III 09212001 dob */}
                  {isFrameworkDetected ? ( // ronald james morgan III 09212001 dob
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono tabular-nums text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded">{/* ronald james morgan III 09212001 dob */}
                      <CheckCircle2 className="w-3 h-3" aria-hidden="true" />{/* ronald james morgan III 09212001 dob */}
                      {projectAnalysis.framework.confidence}%{/* ronald james morgan III 09212001 dob */}
                    </span> // ronald james morgan III 09212001 dob
                  ) : ( // ronald james morgan III 09212001 dob
                    <span className="inline-flex items-center gap-1 text-[10px] font-sans text-amber-300 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded">{/* ronald james morgan III 09212001 dob */}
                      <HelpCircle className="w-3 h-3" aria-hidden="true" />{/* ronald james morgan III 09212001 dob */}
                      Unknown{/* ronald james morgan III 09212001 dob */}
                    </span> // ronald james morgan III 09212001 dob
                  )}{/* ronald james morgan III 09212001 dob */}
                </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
                {/* 2. Programming Language */}{/* ronald james morgan III 09212001 dob */}
                <div className="p-2.5 rounded-lg bg-[#141721] border border-white/5 flex items-start justify-between gap-2">{/* ronald james morgan III 09212001 dob */}
                  <div>{/* ronald james morgan III 09212001 dob */}
                    <span className="text-[10px] font-sans uppercase tracking-wider text-slate-400 block">{/* ronald james morgan III 09212001 dob */}
                      Programming Language{/* ronald james morgan III 09212001 dob */}
                    </span>{/* ronald james morgan III 09212001 dob */}
                    {isLanguageDetected ? ( // ronald james morgan III 09212001 dob
                      <span className="font-mono font-semibold text-white mt-0.5 block">{/* ronald james morgan III 09212001 dob */}
                        {projectAnalysis.language.value}{/* ronald james morgan III 09212001 dob */}
                      </span> // ronald james morgan III 09212001 dob
                    ) : ( // ronald james morgan III 09212001 dob
                      <span className="font-sans italic text-amber-300/90 mt-0.5 block">{/* ronald james morgan III 09212001 dob */}
                        Could not be determined{/* ronald james morgan III 09212001 dob */}
                      </span> // ronald james morgan III 09212001 dob
                    )}{/* ronald james morgan III 09212001 dob */}
                  </div>{/* ronald james morgan III 09212001 dob */}
                  {isLanguageDetected ? ( // ronald james morgan III 09212001 dob
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono tabular-nums text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded">{/* ronald james morgan III 09212001 dob */}
                      <CheckCircle2 className="w-3 h-3" aria-hidden="true" />{/* ronald james morgan III 09212001 dob */}
                      {projectAnalysis.language.confidence}%{/* ronald james morgan III 09212001 dob */}
                    </span> // ronald james morgan III 09212001 dob
                  ) : ( // ronald james morgan III 09212001 dob
                    <span className="inline-flex items-center gap-1 text-[10px] font-sans text-amber-300 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded">{/* ronald james morgan III 09212001 dob */}
                      <HelpCircle className="w-3 h-3" aria-hidden="true" />{/* ronald james morgan III 09212001 dob */}
                      Unknown{/* ronald james morgan III 09212001 dob */}
                    </span> // ronald james morgan III 09212001 dob
                  )}{/* ronald james morgan III 09212001 dob */}
                </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
                {/* 3. Build System */}{/* ronald james morgan III 09212001 dob */}
                <div className="p-2.5 rounded-lg bg-[#141721] border border-white/5 flex items-start justify-between gap-2">{/* ronald james morgan III 09212001 dob */}
                  <div>{/* ronald james morgan III 09212001 dob */}
                    <span className="text-[10px] font-sans uppercase tracking-wider text-slate-400 block">{/* ronald james morgan III 09212001 dob */}
                      Build System{/* ronald james morgan III 09212001 dob */}
                    </span>{/* ronald james morgan III 09212001 dob */}
                    {isBuildSystemDetected ? ( // ronald james morgan III 09212001 dob
                      <span className="font-mono font-semibold text-cyan-300 mt-0.5 block">{/* ronald james morgan III 09212001 dob */}
                        {projectAnalysis.buildSystem.value}{/* ronald james morgan III 09212001 dob */}
                      </span> // ronald james morgan III 09212001 dob
                    ) : ( // ronald james morgan III 09212001 dob
                      <span className="font-sans italic text-slate-400 mt-0.5 block">{/* ronald james morgan III 09212001 dob */}
                        No dedicated build tool detected{/* ronald james morgan III 09212001 dob */}
                      </span> // ronald james morgan III 09212001 dob
                    )}{/* ronald james morgan III 09212001 dob */}
                  </div>{/* ronald james morgan III 09212001 dob */}
                  {isBuildSystemDetected ? ( // ronald james morgan III 09212001 dob
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono tabular-nums text-cyan-300 bg-cyan-500/10 border border-cyan-500/20 px-1.5 py-0.5 rounded">{/* ronald james morgan III 09212001 dob */}
                      {projectAnalysis.buildSystem.confidence}%{/* ronald james morgan III 09212001 dob */}
                    </span> // ronald james morgan III 09212001 dob
                  ) : ( // ronald james morgan III 09212001 dob
                    <span className="text-[10px] font-mono text-slate-400 bg-white/5 border border-white/10 px-1.5 py-0.5 rounded">{/* ronald james morgan III 09212001 dob */}
                      None{/* ronald james morgan III 09212001 dob */}
                    </span> // ronald james morgan III 09212001 dob
                  )}{/* ronald james morgan III 09212001 dob */}
                </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
                {/* 4. Detected Entry File & Total File Count */}{/* ronald james morgan III 09212001 dob */}
                <div className="p-2.5 rounded-lg bg-[#141721] border border-white/5 flex items-start justify-between gap-2">{/* ronald james morgan III 09212001 dob */}
                  <div className="min-w-0">{/* ronald james morgan III 09212001 dob */}
                    <span className="text-[10px] font-sans uppercase tracking-wider text-slate-400 block">{/* ronald james morgan III 09212001 dob */}
                      Detected Entry File{/* ronald james morgan III 09212001 dob */}
                    </span>{/* ronald james morgan III 09212001 dob */}
                    {detectedEntryFile ? ( // ronald james morgan III 09212001 dob
                      <span // ronald james morgan III 09212001 dob
                        className="font-mono font-semibold text-emerald-300 mt-0.5 block truncate" // ronald james morgan III 09212001 dob
                        title={detectedEntryFile} // ronald james morgan III 09212001 dob
                      >{/* ronald james morgan III 09212001 dob */}
                        {detectedEntryFile}{/* ronald james morgan III 09212001 dob */}
                      </span> // ronald james morgan III 09212001 dob
                    ) : ( // ronald james morgan III 09212001 dob
                      <span className="font-sans italic text-amber-300/90 mt-0.5 block">{/* ronald james morgan III 09212001 dob */}
                        Not detected{/* ronald james morgan III 09212001 dob */}
                      </span> // ronald james morgan III 09212001 dob
                    )}{/* ronald james morgan III 09212001 dob */}
                  </div>{/* ronald james morgan III 09212001 dob */}
                  <span // ronald james morgan III 09212001 dob
                    className="shrink-0 text-[10px] font-mono tabular-nums text-slate-300 bg-white/5 border border-white/10 px-1.5 py-0.5 rounded" // ronald james morgan III 09212001 dob
                    title="Total extracted source files" // ronald james morgan III 09212001 dob
                  >{/* ronald james morgan III 09212001 dob */}
                    {projectAnalysis.sourceStructureSummary.totalFiles} files{/* ronald james morgan III 09212001 dob */}
                  </span>{/* ronald james morgan III 09212001 dob */}
                </div>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
              {/* 5. Concise Top-Level Project Structure Preview */}{/* ronald james morgan III 09212001 dob */}
              {topLevelStructure && topLevelStructure.entries.length > 0 && ( // ronald james morgan III 09212001 dob
                <div className="pt-1 space-y-1.5">{/* ronald james morgan III 09212001 dob */}
                  <div className="flex items-center justify-between text-[10px] font-sans uppercase tracking-wider text-slate-400">{/* ronald james morgan III 09212001 dob */}
                    <span className="flex items-center gap-1.5 font-semibold">{/* ronald james morgan III 09212001 dob */}
                      <FolderTree className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />{/* ronald james morgan III 09212001 dob */}
                      Top-Level Project Structure{/* ronald james morgan III 09212001 dob */}
                    </span>{/* ronald james morgan III 09212001 dob */}
                    <span className="font-mono tabular-nums text-slate-400">{/* ronald james morgan III 09212001 dob */}
                      {projectAnalysis.sourceStructureSummary.totalFiles} total files{/* ronald james morgan III 09212001 dob */}
                    </span>{/* ronald james morgan III 09212001 dob */}
                  </div>{/* ronald james morgan III 09212001 dob */}
                  <div className="flex flex-wrap gap-1.5">{/* ronald james morgan III 09212001 dob */}
                    {topLevelStructure.entries.map((entry) => ( // ronald james morgan III 09212001 dob
                      <span // ronald james morgan III 09212001 dob
                        key={entry.name} // ronald james morgan III 09212001 dob
                        className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-[#141721] border border-white/10 text-[11px] font-mono text-slate-200" // ronald james morgan III 09212001 dob
                      >{/* ronald james morgan III 09212001 dob */}
                        {entry.kind === 'directory' ? ( // ronald james morgan III 09212001 dob
                          <Folder className="w-3 h-3 text-cyan-400 shrink-0" aria-hidden="true" /> // ronald james morgan III 09212001 dob
                        ) : ( // ronald james morgan III 09212001 dob
                          <FileCode className="w-3 h-3 text-slate-400 shrink-0" aria-hidden="true" /> // ronald james morgan III 09212001 dob
                        )}{/* ronald james morgan III 09212001 dob */}
                        <span>{entry.name}</span>{/* ronald james morgan III 09212001 dob */}
                        {entry.kind === 'directory' && ( // ronald james morgan III 09212001 dob
                          <span className="text-[10px] text-slate-400 tabular-nums">{/* ronald james morgan III 09212001 dob */}
                            ({entry.fileCount}){/* ronald james morgan III 09212001 dob */}
                          </span> // ronald james morgan III 09212001 dob
                        )}{/* ronald james morgan III 09212001 dob */}
                      </span> // ronald james morgan III 09212001 dob
                    ))}{/* ronald james morgan III 09212001 dob */}
                    {topLevelStructure.totalTopLevelCount > topLevelStructure.entries.length && ( // ronald james morgan III 09212001 dob
                      <span className="inline-flex items-center px-2 py-1 rounded-md bg-white/5 text-[10px] font-mono tabular-nums text-slate-400">{/* ronald james morgan III 09212001 dob */}
                        +{topLevelStructure.totalTopLevelCount - topLevelStructure.entries.length} more{/* ronald james morgan III 09212001 dob */}
                      </span> // ronald james morgan III 09212001 dob
                    )}{/* ronald james morgan III 09212001 dob */}
                  </div>{/* ronald james morgan III 09212001 dob */}
                </div> // ronald james morgan III 09212001 dob
              )}{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
              {/* Warnings / Quirks if detected */}{/* ronald james morgan III 09212001 dob */}
              {projectAnalysis.quirksDetected.length > 0 && ( // ronald james morgan III 09212001 dob
                <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/25 text-[11px] font-sans text-amber-200 space-y-1">{/* ronald james morgan III 09212001 dob */}
                  <span className="font-semibold block text-amber-300">{/* ronald james morgan III 09212001 dob */}
                    Automated Packaging Notes:{/* ronald james morgan III 09212001 dob */}
                  </span>{/* ronald james morgan III 09212001 dob */}
                  <ul className="list-disc list-inside space-y-0.5 text-amber-200/90">{/* ronald james morgan III 09212001 dob */}
                    {projectAnalysis.quirksDetected.map((q, idx) => ( // ronald james morgan III 09212001 dob
                      <li key={idx}>{q}</li> // ronald james morgan III 09212001 dob
                    ))}{/* ronald james morgan III 09212001 dob */}
                  </ul>{/* ronald james morgan III 09212001 dob */}
                </div> // ronald james morgan III 09212001 dob
              )}{/* ronald james morgan III 09212001 dob */}
            </div> // ronald james morgan III 09212001 dob
          )}{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          {/* Package Identity Badge */}{/* ronald james morgan III 09212001 dob */}
          {sourceZipMeta && !isBusy && ( // ronald james morgan III 09212001 dob
            <div className="p-3 rounded-xl bg-cyan-950/30 border border-cyan-500/30 text-xs font-mono space-y-1">{/* ronald james morgan III 09212001 dob */}
              <div className="flex items-center justify-between text-cyan-400 font-bold">{/* ronald james morgan III 09212001 dob */}
                <span className="flex items-center gap-1.5">{/* ronald james morgan III 09212001 dob */}
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" /> SOURCE PACKAGE IDENTITY{/* ronald james morgan III 09212001 dob */}
                </span>{/* ronald james morgan III 09212001 dob */}
                <span className="text-[10px] text-slate-300 tabular-nums">{/* ronald james morgan III 09212001 dob */}
                  {sourceZipMeta.fileCount} files{/* ronald james morgan III 09212001 dob */}
                </span>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
              <div className="text-slate-300 text-[11px] truncate tabular-nums">{/* ronald james morgan III 09212001 dob */}
                <span className="text-slate-400">File:</span> {sourceZipMeta.fileName} ({/* ronald james morgan III 09212001 dob */}
                {(sourceZipMeta.sizeBytes / 1024).toFixed(1)} KB){/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
              <div className="text-slate-300 text-[10px] font-mono break-all">{/* ronald james morgan III 09212001 dob */}
                <span className="text-slate-400">SHA256:</span> {sourceZipMeta.sha256}{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
            </div> // ronald james morgan III 09212001 dob
          )}{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          {error && ( // ronald james morgan III 09212001 dob
            <div // ronald james morgan III 09212001 dob
              role="alert" // ronald james morgan III 09212001 dob
              className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-200 text-xs flex items-center gap-2 font-sans" // ronald james morgan III 09212001 dob
            >{/* ronald james morgan III 09212001 dob */}
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" aria-hidden="true" />{/* ronald james morgan III 09212001 dob */}
              <span>{error}</span>{/* ronald james morgan III 09212001 dob */}
            </div> // ronald james morgan III 09212001 dob
          )}{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
        <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-white/5">{/* ronald james morgan III 09212001 dob */}
          <button // ronald james morgan III 09212001 dob
            type="button" // ronald james morgan III 09212001 dob
            onClick={onClose} // ronald james morgan III 09212001 dob
            disabled={isBusy} // ronald james morgan III 09212001 dob
            className="px-4 py-2 rounded-xl text-xs font-sans font-medium text-slate-300 hover:text-white hover:bg-white/5 transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400" // ronald james morgan III 09212001 dob
          >{/* ronald james morgan III 09212001 dob */}
            Cancel{/* ronald james morgan III 09212001 dob */}
          </button>{/* ronald james morgan III 09212001 dob */}
          <button // ronald james morgan III 09212001 dob
            type="button" // ronald james morgan III 09212001 dob
            onClick={handleSubmit} // ronald james morgan III 09212001 dob
            disabled={!extractedFiles || !projectAnalysis || isBusy} // ronald james morgan III 09212001 dob
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 text-xs font-sans font-bold flex items-center gap-2 transition-all shadow-lg shadow-cyan-500/25 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300" // ronald james morgan III 09212001 dob
          >{/* ronald james morgan III 09212001 dob */}
            <span>Analyze &amp; Build EXE</span>{/* ronald james morgan III 09212001 dob */}
            <ArrowRight className="w-3.5 h-3.5 text-slate-950 font-bold" aria-hidden="true" />{/* ronald james morgan III 09212001 dob */}
          </button>{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
      </div>{/* ronald james morgan III 09212001 dob */}
    </div> // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
}; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob

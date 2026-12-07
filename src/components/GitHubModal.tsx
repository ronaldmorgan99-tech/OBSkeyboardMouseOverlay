import React, { useState, useEffect, useMemo } from 'react'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  X, // ronald james morgan III 09212001 dob
  Github, // ronald james morgan III 09212001 dob
  AlertCircle, // ronald james morgan III 09212001 dob
  ArrowRight, // ronald james morgan III 09212001 dob
  GitBranch, // ronald james morgan III 09212001 dob
  Loader2, // ronald james morgan III 09212001 dob
  ShieldCheck, // ronald james morgan III 09212001 dob
  Info, // ronald james morgan III 09212001 dob
  FolderGit2 // ronald james morgan III 09212001 dob
} from 'lucide-react'; // ronald james morgan III 09212001 dob
import JSZip from 'jszip'; // ronald james morgan III 09212001 dob
import { normalizeZipEntryPaths, isSourceFileCandidate, isBinaryFilePath } from '../utils/zipUtils'; // ronald james morgan III 09212001 dob
import { loadStoredCredentials } from '../utils/credentialStorage'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
interface GitHubModalProps { // ronald james morgan III 09212001 dob
  isOpen: boolean; // ronald james morgan III 09212001 dob
  onClose: () => void; // ronald james morgan III 09212001 dob
  onSubmit: (projectName: string, files: Record<string, string>) => void; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface ParsedGitHubUrl { // ronald james morgan III 09212001 dob
  owner: string; // ronald james morgan III 09212001 dob
  repo: string; // ronald james morgan III 09212001 dob
  normalizedRepoUrl: string; // ronald james morgan III 09212001 dob
  extractedBranch?: string; // ronald james morgan III 09212001 dob
  ignoredSubdirectory?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function safeDecodeURIComponent(segment: string): string { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    return decodeURIComponent(segment); // ronald james morgan III 09212001 dob
  } catch { // ronald james morgan III 09212001 dob
    return segment; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Parses a GitHub repository URL in forms such as: ronald james morgan III 09212001 dob
 * - https://github.com/owner/repo ronald james morgan III 09212001 dob
 * - https://github.com/owner/repo/tree/main ronald james morgan III 09212001 dob
 * - https://github.com/owner/repo/tree/develop ronald james morgan III 09212001 dob
 * - https://github.com/owner/repo/tree/feature%2Fbranch-name ronald james morgan III 09212001 dob
 * - https://github.com/owner/repo/tree/main/src/components (extracts branch 'main' and flags 'src/components' as subdirectory) ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function parseGitHubRepositoryUrl(rawInput: string): ParsedGitHubUrl | null { // ronald james morgan III 09212001 dob
  const trimmed = rawInput.trim(); // ronald james morgan III 09212001 dob
  if (!trimmed) return null; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let pathname = ''; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const withProtocol = /^https?:\/\//i.test(trimmed) // ronald james morgan III 09212001 dob
      ? trimmed // ronald james morgan III 09212001 dob
      : trimmed.startsWith('github.com/') || trimmed.startsWith('www.github.com/') // ronald james morgan III 09212001 dob
      ? `https://${trimmed}` // ronald james morgan III 09212001 dob
      : ''; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!withProtocol) return null; // ronald james morgan III 09212001 dob
    const parsedUrl = new URL(withProtocol); // ronald james morgan III 09212001 dob
    const host = parsedUrl.hostname.toLowerCase(); // ronald james morgan III 09212001 dob
    if (host !== 'github.com' && host !== 'www.github.com') { // ronald james morgan III 09212001 dob
      return null; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    pathname = parsedUrl.pathname; // ronald james morgan III 09212001 dob
  } catch { // ronald james morgan III 09212001 dob
    return null; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Split raw pathname on '/' BEFORE decoding so URL-encoded slashes (%2F) in a single branch segment stay intact | ronald james morgan III 09212001 dob
  const rawSegments = pathname.split('/').filter(Boolean); // ronald james morgan III 09212001 dob
  if (rawSegments.length < 2) { // ronald james morgan III 09212001 dob
    return null; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const owner = safeDecodeURIComponent(rawSegments[0]).trim(); // ronald james morgan III 09212001 dob
  const repo = safeDecodeURIComponent(rawSegments[1]).replace(/\.git$/i, '').trim(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!owner || !repo) { // ronald james morgan III 09212001 dob
    return null; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const normalizedRepoUrl = `https://github.com/${owner}/${repo}`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Handle /tree/<branch>[/<subdirectory...>] | ronald james morgan III 09212001 dob
  if (rawSegments.length >= 4 && rawSegments[2].toLowerCase() === 'tree') { // ronald james morgan III 09212001 dob
    const extractedBranch = safeDecodeURIComponent(rawSegments[3]).trim(); // ronald james morgan III 09212001 dob
    const ignoredSubdirectory = // ronald james morgan III 09212001 dob
      rawSegments.length > 4 // ronald james morgan III 09212001 dob
        ? rawSegments // ronald james morgan III 09212001 dob
            .slice(4) // ronald james morgan III 09212001 dob
            .map((seg) => safeDecodeURIComponent(seg)) // ronald james morgan III 09212001 dob
            .join('/') // ronald james morgan III 09212001 dob
        : undefined; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      owner, // ronald james morgan III 09212001 dob
      repo, // ronald james morgan III 09212001 dob
      normalizedRepoUrl, // ronald james morgan III 09212001 dob
      extractedBranch: extractedBranch || undefined, // ronald james morgan III 09212001 dob
      ignoredSubdirectory // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Handle non-tree subpaths (e.g., /blob/<branch>/<path>) without mistaking file paths for branches | ronald james morgan III 09212001 dob
  if (rawSegments.length >= 4 && rawSegments[2].toLowerCase() === 'blob') { // ronald james morgan III 09212001 dob
    const extractedBranch = safeDecodeURIComponent(rawSegments[3]).trim(); // ronald james morgan III 09212001 dob
    const ignoredSubdirectory = // ronald james morgan III 09212001 dob
      rawSegments.length > 4 // ronald james morgan III 09212001 dob
        ? rawSegments // ronald james morgan III 09212001 dob
            .slice(4) // ronald james morgan III 09212001 dob
            .map((seg) => safeDecodeURIComponent(seg)) // ronald james morgan III 09212001 dob
            .join('/') // ronald james morgan III 09212001 dob
        : undefined; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      owner, // ronald james morgan III 09212001 dob
      repo, // ronald james morgan III 09212001 dob
      normalizedRepoUrl, // ronald james morgan III 09212001 dob
      extractedBranch: extractedBranch || undefined, // ronald james morgan III 09212001 dob
      ignoredSubdirectory // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    owner, // ronald james morgan III 09212001 dob
    repo, // ronald james morgan III 09212001 dob
    normalizedRepoUrl // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const GitHubModal: React.FC<GitHubModalProps> = ({ isOpen, onClose, onSubmit }) => { // ronald james morgan III 09212001 dob
  const [repoUrl, setRepoUrl] = useState(''); // ronald james morgan III 09212001 dob
  const [branch, setBranch] = useState('main'); // ronald james morgan III 09212001 dob
  const [ignoredSubpathNotice, setIgnoredSubpathNotice] = useState<string | null>(null); // ronald james morgan III 09212001 dob
  const [isLoading, setIsLoading] = useState(false); // ronald james morgan III 09212001 dob
  const [statusMessage, setStatusMessage] = useState(''); // ronald james morgan III 09212001 dob
  const [error, setError] = useState<string | null>(null); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  useEffect(() => { // ronald james morgan III 09212001 dob
    if (!isOpen) return; // ronald james morgan III 09212001 dob
    const handleKeyDown = (e: KeyboardEvent) => { // ronald james morgan III 09212001 dob
      if (e.key === 'Escape' && !isLoading) { // ronald james morgan III 09212001 dob
        onClose(); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
    window.addEventListener('keydown', handleKeyDown); // ronald james morgan III 09212001 dob
    return () => window.removeEventListener('keydown', handleKeyDown); // ronald james morgan III 09212001 dob
  }, [isOpen, isLoading, onClose]); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const parsedRepo = useMemo(() => parseGitHubRepositoryUrl(repoUrl), [repoUrl]); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const credentialStatus = useMemo(() => { // ronald james morgan III 09212001 dob
    if (!isOpen) return { hasToken: false, configuredOwner: '', configuredRepo: '', isConfigured: false }; // ronald james morgan III 09212001 dob
    const creds = loadStoredCredentials(); // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      hasToken: Boolean(creds.token && creds.token.trim().length > 0), // ronald james morgan III 09212001 dob
      configuredOwner: creds.owner, // ronald james morgan III 09212001 dob
      configuredRepo: creds.repo, // ronald james morgan III 09212001 dob
      isConfigured: creds.isConfigured // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  }, [isOpen]); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!isOpen) return null; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const handleRepoUrlChange = (rawValue: string) => { // ronald james morgan III 09212001 dob
    setRepoUrl(rawValue); // ronald james morgan III 09212001 dob
    setError(null); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const parsed = parseGitHubRepositoryUrl(rawValue); // ronald james morgan III 09212001 dob
    if (parsed) { // ronald james morgan III 09212001 dob
      if (parsed.extractedBranch) { // ronald james morgan III 09212001 dob
        setBranch(parsed.extractedBranch); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (parsed.ignoredSubdirectory) { // ronald james morgan III 09212001 dob
        setIgnoredSubpathNotice(parsed.ignoredSubdirectory); // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        setIgnoredSubpathNotice(null); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      setIgnoredSubpathNotice(null); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const handleImport = async () => { // ronald james morgan III 09212001 dob
    if (!repoUrl.trim()) { // ronald james morgan III 09212001 dob
      setError('Please enter a valid GitHub repository URL.'); // ronald james morgan III 09212001 dob
      return; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const parsed = parseGitHubRepositoryUrl(repoUrl); // ronald james morgan III 09212001 dob
    if (!parsed) { // ronald james morgan III 09212001 dob
      setError('Invalid GitHub URL format. Expected: https://github.com/owner/repository'); // ronald james morgan III 09212001 dob
      return; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const targetOwner = parsed.owner; // ronald james morgan III 09212001 dob
    const targetRepo = parsed.repo; // ronald james morgan III 09212001 dob
    const targetBranch = branch.trim() || parsed.extractedBranch || 'main'; // ronald james morgan III 09212001 dob
    const cleanProjectName = targetRepo // ronald james morgan III 09212001 dob
      .replace(/[-_]/g, ' ') // ronald james morgan III 09212001 dob
      .replace(/\b\w/g, (c) => c.toUpperCase()); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      setIsLoading(true); // ronald james morgan III 09212001 dob
      setError(null); // ronald james morgan III 09212001 dob
      setStatusMessage(`Connecting to ${targetOwner}/${targetRepo} (${targetBranch})...`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const creds = loadStoredCredentials(); // ronald james morgan III 09212001 dob
      const storedToken = creds.token || undefined; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // 1. First attempt server-side proxy import using normalized repository URL | ronald james morgan III 09212001 dob
      let importSuccess = false; // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const res = await fetch('/api/github/import', { // ronald james morgan III 09212001 dob
          method: 'POST', // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' }, // ronald james morgan III 09212001 dob
          body: JSON.stringify({ // ronald james morgan III 09212001 dob
            repoUrl: parsed.normalizedRepoUrl, // ronald james morgan III 09212001 dob
            branch: targetBranch, // ronald james morgan III 09212001 dob
            token: storedToken // ronald james morgan III 09212001 dob
          }) // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        if (res.ok) { // ronald james morgan III 09212001 dob
          const data = await res.json(); // ronald james morgan III 09212001 dob
          if (data.success && data.files && Object.keys(data.files).length > 0) { // ronald james morgan III 09212001 dob
            onSubmit(data.projectName || cleanProjectName, data.files); // ronald james morgan III 09212001 dob
            importSuccess = true; // ronald james morgan III 09212001 dob
            setIsLoading(false); // ronald james morgan III 09212001 dob
            onClose(); // ronald james morgan III 09212001 dob
            return; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } catch { // ronald james morgan III 09212001 dob
        // Fall back to client-side direct archive download // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (!importSuccess) { // ronald james morgan III 09212001 dob
        setStatusMessage(`Downloading ${targetOwner}/${targetRepo} archive (${targetBranch})...`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const zipUrl = `https://codeload.github.com/${encodeURIComponent( // ronald james morgan III 09212001 dob
          targetOwner // ronald james morgan III 09212001 dob
        )}/${encodeURIComponent(targetRepo)}/zip/refs/heads/${encodeURIComponent(targetBranch)}`; // ronald james morgan III 09212001 dob
        const zipResponse = await fetch(zipUrl); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        if (!zipResponse.ok) { // ronald james morgan III 09212001 dob
          throw new Error( // ronald james morgan III 09212001 dob
            `Could not access repository ${targetOwner}/${targetRepo} at branch '${targetBranch}'. Verify the branch name and ensure the repository is accessible.` // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        setStatusMessage('Unpacking repository source tree...'); // ronald james morgan III 09212001 dob
        const blob = await zipResponse.blob(); // ronald james morgan III 09212001 dob
        const zip = new JSZip(); // ronald james morgan III 09212001 dob
        const contents = await zip.loadAsync(blob); // ronald james morgan III 09212001 dob
        const files: Record<string, string> = {}; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const fileEntries = Object.keys(contents.files).filter((p) => !contents.files[p].dir); // ronald james morgan III 09212001 dob
        const pathMap = normalizeZipEntryPaths(fileEntries); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        for (const [originalPath, cleanPath] of pathMap.entries()) { // ronald james morgan III 09212001 dob
          if (!cleanPath || !isSourceFileCandidate(cleanPath)) { // ronald james morgan III 09212001 dob
            continue; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          if ( // ronald james morgan III 09212001 dob
            cleanPath.startsWith('/') || // ronald james morgan III 09212001 dob
            cleanPath.startsWith('\\') || // ronald james morgan III 09212001 dob
            cleanPath.includes('..') || // ronald james morgan III 09212001 dob
            /^[a-zA-Z]:/.test(cleanPath) // ronald james morgan III 09212001 dob
          ) { // ronald james morgan III 09212001 dob
            continue; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          try { // ronald james morgan III 09212001 dob
            const zipEntry = contents.files[originalPath]; // ronald james morgan III 09212001 dob
            if (zipEntry) { // ronald james morgan III 09212001 dob
              if (isBinaryFilePath(cleanPath)) { // ronald james morgan III 09212001 dob
                const b64 = await zipEntry.async('base64'); // ronald james morgan III 09212001 dob
                files[cleanPath] = b64; // ronald james morgan III 09212001 dob
              } else { // ronald james morgan III 09212001 dob
                const text = await zipEntry.async('text'); // ronald james morgan III 09212001 dob
                files[cleanPath] = text; // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } catch { // ronald james morgan III 09212001 dob
            // Ignore unreadable binary files // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        if (Object.keys(files).length === 0) { // ronald james morgan III 09212001 dob
          throw new Error('No readable source code files found in repository.'); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        onSubmit(cleanProjectName, files); // ronald james morgan III 09212001 dob
        setIsLoading(false); // ronald james morgan III 09212001 dob
        onClose(); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } catch (err: any) { // ronald james morgan III 09212001 dob
      setError( // ronald james morgan III 09212001 dob
        err.message || // ronald james morgan III 09212001 dob
          'Failed to clone repository. You can also download the ZIP from GitHub and upload directly.' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      setIsLoading(false); // ronald james morgan III 09212001 dob
      setStatusMessage(''); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return ( // ronald james morgan III 09212001 dob
    <div // ronald james morgan III 09212001 dob
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto font-sans" // ronald james morgan III 09212001 dob
      role="dialog" // ronald james morgan III 09212001 dob
      aria-modal="true" // ronald james morgan III 09212001 dob
      aria-labelledby="github-modal-title" // ronald james morgan III 09212001 dob
      aria-describedby="github-modal-desc" // ronald james morgan III 09212001 dob
    >{/* ronald james morgan III 09212001 dob */}
      <div className="bg-[#141721] border border-white/10 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative my-auto">{/* ronald james morgan III 09212001 dob */}
        <div className="flex items-center justify-between pb-4 border-b border-white/5">{/* ronald james morgan III 09212001 dob */}
          <div className="flex items-center gap-3">{/* ronald james morgan III 09212001 dob */}
            <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-200 shrink-0">{/* ronald james morgan III 09212001 dob */}
              <Github className="w-4 h-4" aria-hidden="true" />{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
            <div>{/* ronald james morgan III 09212001 dob */}
              <h2 id="github-modal-title" className="text-base font-bold text-white font-sans">{/* ronald james morgan III 09212001 dob */}
                Import GitHub Repository{/* ronald james morgan III 09212001 dob */}
              </h2>{/* ronald james morgan III 09212001 dob */}
              <p id="github-modal-desc" className="text-xs text-slate-400 font-sans">{/* ronald james morgan III 09212001 dob */}
                Paste a repository URL or branch link to clone and package{/* ronald james morgan III 09212001 dob */}
              </p>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
          <button // ronald james morgan III 09212001 dob
            type="button" // ronald james morgan III 09212001 dob
            onClick={onClose} // ronald james morgan III 09212001 dob
            disabled={isLoading} // ronald james morgan III 09212001 dob
            aria-label="Close GitHub import modal" // ronald james morgan III 09212001 dob
            title="Close" // ronald james morgan III 09212001 dob
            className="text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-white/5 transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400" // ronald james morgan III 09212001 dob
          >{/* ronald james morgan III 09212001 dob */}
            <X className="w-4 h-4" aria-hidden="true" />{/* ronald james morgan III 09212001 dob */}
          </button>{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
        <div className="mt-5 space-y-4">{/* ronald james morgan III 09212001 dob */}
          {/* Repository URL Input */}{/* ronald james morgan III 09212001 dob */}
          <div>{/* ronald james morgan III 09212001 dob */}
            <label // ronald james morgan III 09212001 dob
              htmlFor="github-repo-url-input" // ronald james morgan III 09212001 dob
              className="text-[11px] font-sans text-slate-300 block mb-1.5 font-semibold uppercase tracking-wider" // ronald james morgan III 09212001 dob
            >{/* ronald james morgan III 09212001 dob */}
              Repository URL{/* ronald james morgan III 09212001 dob */}
            </label>{/* ronald james morgan III 09212001 dob */}
            <input // ronald james morgan III 09212001 dob
              id="github-repo-url-input" // ronald james morgan III 09212001 dob
              type="url" // ronald james morgan III 09212001 dob
              value={repoUrl} // ronald james morgan III 09212001 dob
              onChange={(e) => handleRepoUrlChange(e.target.value)} // ronald james morgan III 09212001 dob
              placeholder="https://github.com/owner/repo or .../tree/branch" // ronald james morgan III 09212001 dob
              className="w-full bg-[#0F1117] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-cyan-500/60 focus:ring-2 focus:ring-cyan-500/20 font-mono" // ronald james morgan III 09212001 dob
            />{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          {/* Identified Owner & Repository Preview */}{/* ronald james morgan III 09212001 dob */}
          {parsedRepo && ( // ronald james morgan III 09212001 dob
            <div // ronald james morgan III 09212001 dob
              aria-label="Detected GitHub repository identity" // ronald james morgan III 09212001 dob
              className="p-3 rounded-xl bg-[#0F1117] border border-cyan-500/25 flex items-center justify-between gap-3 text-xs" // ronald james morgan III 09212001 dob
            >{/* ronald james morgan III 09212001 dob */}
              <div className="flex items-center gap-2 min-w-0">{/* ronald james morgan III 09212001 dob */}
                <FolderGit2 className="w-4 h-4 text-cyan-400 shrink-0" aria-hidden="true" />{/* ronald james morgan III 09212001 dob */}
                <div className="truncate font-mono">{/* ronald james morgan III 09212001 dob */}
                  <span className="text-slate-400">Owner:</span>{' '}{/* ronald james morgan III 09212001 dob */}
                  <span className="text-white font-semibold">{parsedRepo.owner}</span>{/* ronald james morgan III 09212001 dob */}
                  <span className="text-slate-500 mx-1.5">/</span>{/* ronald james morgan III 09212001 dob */}
                  <span className="text-slate-400">Repo:</span>{' '}{/* ronald james morgan III 09212001 dob */}
                  <span className="text-cyan-300 font-semibold">{parsedRepo.repo}</span>{/* ronald james morgan III 09212001 dob */}
                </div>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
              {parsedRepo.extractedBranch && ( // ronald james morgan III 09212001 dob
                <span className="shrink-0 px-2 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/25 text-[10px] font-mono text-cyan-300">{/* ronald james morgan III 09212001 dob */}
                  /tree/{parsedRepo.extractedBranch}{/* ronald james morgan III 09212001 dob */}
                </span> // ronald james morgan III 09212001 dob
              )}{/* ronald james morgan III 09212001 dob */}
            </div> // ronald james morgan III 09212001 dob
          )}{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          {/* Subdirectory Disambiguation Notice */}{/* ronald james morgan III 09212001 dob */}
          {ignoredSubpathNotice && parsedRepo && ( // ronald james morgan III 09212001 dob
            <div // ronald james morgan III 09212001 dob
              role="status" // ronald james morgan III 09212001 dob
              className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-200 text-xs flex items-start gap-2 font-sans" // ronald james morgan III 09212001 dob
            >{/* ronald james morgan III 09212001 dob */}
              <Info className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" aria-hidden="true" />{/* ronald james morgan III 09212001 dob */}
              <span>{/* ronald james morgan III 09212001 dob */}
                Subdirectory path <code className="font-mono text-amber-300">/{ignoredSubpathNotice}</code> was not treated as part of the branch name. Importing repository root on branch <code className="font-mono text-white">{branch}</code> (you can edit the branch below if needed).{/* ronald james morgan III 09212001 dob */}
              </span>{/* ronald james morgan III 09212001 dob */}
            </div> // ronald james morgan III 09212001 dob
          )}{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          {/* Branch / Ref Input (Always manually editable) */}{/* ronald james morgan III 09212001 dob */}
          <div>{/* ronald james morgan III 09212001 dob */}
            <div className="flex items-center justify-between mb-1.5">{/* ronald james morgan III 09212001 dob */}
              <label // ronald james morgan III 09212001 dob
                htmlFor="github-branch-input" // ronald james morgan III 09212001 dob
                className="text-[11px] font-sans text-slate-300 font-semibold uppercase tracking-wider" // ronald james morgan III 09212001 dob
              >{/* ronald james morgan III 09212001 dob */}
                Branch / Ref{/* ronald james morgan III 09212001 dob */}
              </label>{/* ronald james morgan III 09212001 dob */}
              <span className="text-[11px] font-sans text-slate-400">{/* ronald james morgan III 09212001 dob */}
                Auto-filled from <code className="font-mono text-slate-300">/tree/</code> URLs or editable manually{/* ronald james morgan III 09212001 dob */}
              </span>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
            <div className="flex items-center gap-2 bg-[#0F1117] border border-white/10 rounded-xl px-3.5 py-2 focus-within:border-cyan-500/60 focus-within:ring-2 focus-within:ring-cyan-500/20">{/* ronald james morgan III 09212001 dob */}
              <GitBranch className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />{/* ronald james morgan III 09212001 dob */}
              <input // ronald james morgan III 09212001 dob
                id="github-branch-input" // ronald james morgan III 09212001 dob
                type="text" // ronald james morgan III 09212001 dob
                value={branch} // ronald james morgan III 09212001 dob
                onChange={(e) => setBranch(e.target.value)} // ronald james morgan III 09212001 dob
                placeholder="main" // ronald james morgan III 09212001 dob
                className="w-full bg-transparent text-sm text-slate-100 focus:outline-none font-mono" // ronald james morgan III 09212001 dob
              />{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          {/* Credential Storage Status */}{/* ronald james morgan III 09212001 dob */}
          <div className="p-3 bg-[#0F1117] border border-white/5 rounded-xl text-xs text-slate-300 leading-relaxed font-sans flex items-start gap-2.5">{/* ronald james morgan III 09212001 dob */}
            <ShieldCheck // ronald james morgan III 09212001 dob
              className={`w-4 h-4 shrink-0 mt-0.5 ${ // ronald james morgan III 09212001 dob
                credentialStatus.hasToken ? 'text-emerald-400' : 'text-cyan-400' // ronald james morgan III 09212001 dob
              }`} // ronald james morgan III 09212001 dob
              aria-hidden="true" // ronald james morgan III 09212001 dob
            />{/* ronald james morgan III 09212001 dob */}
            <div>{/* ronald james morgan III 09212001 dob */}
              {credentialStatus.hasToken ? ( // ronald james morgan III 09212001 dob
                <span>{/* ronald james morgan III 09212001 dob */}
                  <strong className="text-emerald-300 font-semibold">Authenticated GitHub Vault Active:</strong>{' '}{/* ronald james morgan III 09212001 dob */}
                  Stored token in memory vault will be used for repository access.{/* ronald james morgan III 09212001 dob */}
                </span> // ronald james morgan III 09212001 dob
              ) : ( // ronald james morgan III 09212001 dob
                <span>{/* ronald james morgan III 09212001 dob */}
                  <strong className="text-cyan-300 font-semibold">Public Archive Mode:</strong>{' '}{/* ronald james morgan III 09212001 dob */}
                  Repository source tree is downloaded and analyzed in memory.{/* ronald james morgan III 09212001 dob */}
                </span> // ronald james morgan III 09212001 dob
              )}{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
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
            disabled={isLoading} // ronald james morgan III 09212001 dob
            className="px-4 py-2 rounded-xl text-xs font-sans font-medium text-slate-300 hover:text-white hover:bg-white/5 transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400" // ronald james morgan III 09212001 dob
          >{/* ronald james morgan III 09212001 dob */}
            Cancel{/* ronald james morgan III 09212001 dob */}
          </button>{/* ronald james morgan III 09212001 dob */}
          <button // ronald james morgan III 09212001 dob
            type="button" // ronald james morgan III 09212001 dob
            onClick={handleImport} // ronald james morgan III 09212001 dob
            disabled={isLoading || !repoUrl.trim()} // ronald james morgan III 09212001 dob
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 text-xs font-sans font-bold flex items-center gap-2 transition-all shadow-lg shadow-cyan-500/20 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300" // ronald james morgan III 09212001 dob
          >{/* ronald james morgan III 09212001 dob */}
            {isLoading ? ( // ronald james morgan III 09212001 dob
              <>{/* ronald james morgan III 09212001 dob */}
                <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-950" aria-hidden="true" />{/* ronald james morgan III 09212001 dob */}
                <span>{statusMessage || 'Fetching Repository...'}</span>{/* ronald james morgan III 09212001 dob */}
              </> // ronald james morgan III 09212001 dob
            ) : ( // ronald james morgan III 09212001 dob
              <>{/* ronald james morgan III 09212001 dob */}
                <span>Import &amp; Build</span>{/* ronald james morgan III 09212001 dob */}
                <ArrowRight className="w-3.5 h-3.5 text-slate-950 font-bold" aria-hidden="true" />{/* ronald james morgan III 09212001 dob */}
              </> // ronald james morgan III 09212001 dob
            )}{/* ronald james morgan III 09212001 dob */}
          </button>{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
      </div>{/* ronald james morgan III 09212001 dob */}
    </div> // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
}; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob

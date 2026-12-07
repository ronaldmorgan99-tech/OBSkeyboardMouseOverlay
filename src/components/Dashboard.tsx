import React, { useMemo, useState } from 'react'; // ronald james morgan III 09212001 dob
import { // ronald james morgan III 09212001 dob
  Upload, // ronald james morgan III 09212001 dob
  Github, // ronald james morgan III 09212001 dob
  Layers, // ronald james morgan III 09212001 dob
  Zap, // ronald james morgan III 09212001 dob
  FolderOpen, // ronald james morgan III 09212001 dob
  RefreshCw, // ronald james morgan III 09212001 dob
  Download, // ronald james morgan III 09212001 dob
  Trash2, // ronald james morgan III 09212001 dob
  Clock, // ronald james morgan III 09212001 dob
  Search, // ronald james morgan III 09212001 dob
  X, // ronald james morgan III 09212001 dob
  AlertTriangle, // ronald james morgan III 09212001 dob
  Copy, // ronald james morgan III 09212001 dob
  Check, // ronald james morgan III 09212001 dob
  Archive, // ronald james morgan III 09212001 dob
  FileArchive, // ronald james morgan III 09212001 dob
  ShieldCheck, // ronald james morgan III 09212001 dob
  PauseCircle, // ronald james morgan III 09212001 dob
  XCircle, // ronald james morgan III 09212001 dob
  Loader2, // ronald james morgan III 09212001 dob
  ArrowRight // ronald james morgan III 09212001 dob
} from 'lucide-react'; // ronald james morgan III 09212001 dob
import { BuildJob, BuildStage } from '../types/build'; // ronald james morgan III 09212001 dob
import { downloadBuildArtifact } from '../services/desktopArtifactDownloader'; // ronald james morgan III 09212001 dob
import { getJobSourceDownloadToken } from '../utils/jobAuthTokenStore'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
interface DashboardProps { // ronald james morgan III 09212001 dob
  builds: BuildJob[]; // ronald james morgan III 09212001 dob
  onOpenUpload: () => void; // ronald james morgan III 09212001 dob
  onOpenGithub: () => void; // ronald james morgan III 09212001 dob
  onSelectBuild: (job: BuildJob) => void; // ronald james morgan III 09212001 dob
  onRefreshBuilds?: () => void; // ronald james morgan III 09212001 dob
  isRefreshing?: boolean; // ronald james morgan III 09212001 dob
  onDeleteBuild?: (jobId: string) => void; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
type StatusFilter = 'ALL' | 'VERIFIED_EXE' | 'STANDBY' | 'FAILED'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
const HEX_SHA256_REGEX = /^[a-f0-9]{64}$/i; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function formatRelativeTime(isoString?: string): string { // ronald james morgan III 09212001 dob
  if (!isoString) return '—'; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const time = new Date(isoString).getTime(); // ronald james morgan III 09212001 dob
    if (isNaN(time)) return '—'; // ronald james morgan III 09212001 dob
    const now = Date.now(); // ronald james morgan III 09212001 dob
    const diffSec = Math.floor((now - time) / 1000); // ronald james morgan III 09212001 dob
    if (diffSec < 10) return 'Just now'; // ronald james morgan III 09212001 dob
    if (diffSec < 60) return `${diffSec}s ago`; // ronald james morgan III 09212001 dob
    const diffMin = Math.floor(diffSec / 60); // ronald james morgan III 09212001 dob
    if (diffMin < 60) return `${diffMin}m ago`; // ronald james morgan III 09212001 dob
    const diffHours = Math.floor(diffMin / 60); // ronald james morgan III 09212001 dob
    if (diffHours < 24) return `${diffHours}h ago`; // ronald james morgan III 09212001 dob
    return new Date(time).toLocaleDateString(undefined, { // ronald james morgan III 09212001 dob
      month: 'short', // ronald james morgan III 09212001 dob
      day: 'numeric', // ronald james morgan III 09212001 dob
      hour: '2-digit', // ronald james morgan III 09212001 dob
      minute: '2-digit' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } catch { // ronald james morgan III 09212001 dob
    return '—'; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function formatByteSize(bytes?: number): string | null { // ronald james morgan III 09212001 dob
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes <= 0) { // ronald james morgan III 09212001 dob
    return null; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (bytes >= 1024 * 1024) { // ronald james morgan III 09212001 dob
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (bytes >= 1024) { // ronald james morgan III 09212001 dob
    return `${(bytes / 1024).toFixed(1)} KB`; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return `${bytes} B`; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
const STANDBY_STATUSES: ReadonlySet<BuildStage> = new Set<BuildStage>([ // ronald james morgan III 09212001 dob
  'WORKER_REQUIRED', // ronald james morgan III 09212001 dob
  'WORKER_DISPATCHED' // ronald james morgan III 09212001 dob
]); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
const FAILED_STATUSES: ReadonlySet<BuildStage> = new Set<BuildStage>([ // ronald james morgan III 09212001 dob
  'FAILED', // ronald james morgan III 09212001 dob
  'BUILD_FAILED', // ronald james morgan III 09212001 dob
  'UNSUPPORTED' // ronald james morgan III 09212001 dob
]); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
const TERMINAL_OR_STANDBY_STATUSES: ReadonlySet<BuildStage> = new Set<BuildStage>([ // ronald james morgan III 09212001 dob
  'COMPLETED', // ronald james morgan III 09212001 dob
  'VERIFIED', // ronald james morgan III 09212001 dob
  'WORKER_REQUIRED', // ronald james morgan III 09212001 dob
  'WORKER_DISPATCHED', // ronald james morgan III 09212001 dob
  'FAILED', // ronald james morgan III 09212001 dob
  'BUILD_FAILED', // ronald james morgan III 09212001 dob
  'UNSUPPORTED', // ronald james morgan III 09212001 dob
  'CANCELLED' // ronald james morgan III 09212001 dob
]); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function isVerifiedExeJob(job: BuildJob): boolean { // ronald james morgan III 09212001 dob
  return Boolean(job.hasGenuineExecutable); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function isFailedJob(job: BuildJob): boolean { // ronald james morgan III 09212001 dob
  return FAILED_STATUSES.has(job.status); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function isStandbyJob(job: BuildJob): boolean { // ronald james morgan III 09212001 dob
  if (isVerifiedExeJob(job)) { // ronald james morgan III 09212001 dob
    return false; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return STANDBY_STATUSES.has(job.status); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function isRunningJob(job: BuildJob): boolean { // ronald james morgan III 09212001 dob
  return !TERMINAL_OR_STANDBY_STATUSES.has(job.status); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function getAuthenticSha256(job: BuildJob): { digest: string; scope: 'EXE' | 'RELEASE ZIP' | 'SOURCE ZIP' } | null { // ronald james morgan III 09212001 dob
  if (isVerifiedExeJob(job)) { // ronald james morgan III 09212001 dob
    const exeDigest = job.artifact?.sha256?.trim(); // ronald james morgan III 09212001 dob
    if (exeDigest && HEX_SHA256_REGEX.test(exeDigest)) { // ronald james morgan III 09212001 dob
      return { digest: exeDigest.toLowerCase(), scope: 'EXE' }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    const releaseZipDigest = job.artifact?.zipArtifact?.sha256?.trim(); // ronald james morgan III 09212001 dob
    if (releaseZipDigest && HEX_SHA256_REGEX.test(releaseZipDigest)) { // ronald james morgan III 09212001 dob
      return { digest: releaseZipDigest.toLowerCase(), scope: 'RELEASE ZIP' }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const sourceZipDigest = (job.sourceZipMeta?.sha256 || job.jobManifest?.sourceZipSha256)?.trim(); // ronald james morgan III 09212001 dob
  if (sourceZipDigest && HEX_SHA256_REGEX.test(sourceZipDigest)) { // ronald james morgan III 09212001 dob
    return { digest: sourceZipDigest.toLowerCase(), scope: 'SOURCE ZIP' }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return null; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function getAuthenticSizeDisplay(job: BuildJob): { // ronald james morgan III 09212001 dob
  primary: string; // ronald james morgan III 09212001 dob
  secondary?: string; // ronald james morgan III 09212001 dob
  isExeSize: boolean; // ronald james morgan III 09212001 dob
} { // ronald james morgan III 09212001 dob
  if (isVerifiedExeJob(job)) { // ronald james morgan III 09212001 dob
    const realExeSize = formatByteSize(job.artifact?.sizeBytes); // ronald james morgan III 09212001 dob
    const realReleaseZipSize = formatByteSize(job.artifact?.zipArtifact?.sizeBytes); // ronald james morgan III 09212001 dob
    if (realExeSize) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        primary: realExeSize, // ronald james morgan III 09212001 dob
        secondary: realReleaseZipSize ? `ZIP: ${realReleaseZipSize}` : 'Verified .exe', // ronald james morgan III 09212001 dob
        isExeSize: true // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      primary: 'Verified binary', // ronald james morgan III 09212001 dob
      secondary: realReleaseZipSize ? `ZIP: ${realReleaseZipSize}` : 'Size unreported', // ronald james morgan III 09212001 dob
      isExeSize: true // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const sourceSize = formatByteSize(job.sourceZipMeta?.sizeBytes || job.jobManifest?.sourceZipSize); // ronald james morgan III 09212001 dob
  if (sourceSize) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      primary: 'No .EXE yet', // ronald james morgan III 09212001 dob
      secondary: `Source ZIP: ${sourceSize}`, // ronald james morgan III 09212001 dob
      isExeSize: false // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const secondaryStatusLabel = isFailedJob(job) // ronald james morgan III 09212001 dob
    ? 'Build did not complete' // ronald james morgan III 09212001 dob
    : job.status === 'CANCELLED' // ronald james morgan III 09212001 dob
    ? 'Build cancelled' // ronald james morgan III 09212001 dob
    : isStandbyJob(job) // ronald james morgan III 09212001 dob
    ? 'Awaiting Windows worker' // ronald james morgan III 09212001 dob
    : isRunningJob(job) // ronald james morgan III 09212001 dob
    ? 'Build in progress' // ronald james morgan III 09212001 dob
    : 'No verified .EXE'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    primary: 'Unavailable', // ronald james morgan III 09212001 dob
    secondary: secondaryStatusLabel, // ronald james morgan III 09212001 dob
    isExeSize: false // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const Dashboard: React.FC<DashboardProps> = ({ // ronald james morgan III 09212001 dob
  builds, // ronald james morgan III 09212001 dob
  onOpenUpload, // ronald james morgan III 09212001 dob
  onOpenGithub, // ronald james morgan III 09212001 dob
  onSelectBuild, // ronald james morgan III 09212001 dob
  onRefreshBuilds, // ronald james morgan III 09212001 dob
  isRefreshing = false, // ronald james morgan III 09212001 dob
  onDeleteBuild // ronald james morgan III 09212001 dob
}) => { // ronald james morgan III 09212001 dob
  const [searchQuery, setSearchQuery] = useState(''); // ronald james morgan III 09212001 dob
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL'); // ronald james morgan III 09212001 dob
  const [activeDownloadKey, setActiveDownloadKey] = useState<string | null>(null); // ronald james morgan III 09212001 dob
  const [downloadError, setDownloadError] = useState<{ // ronald james morgan III 09212001 dob
    jobId: string; // ronald james morgan III 09212001 dob
    projectName: string; // ronald james morgan III 09212001 dob
    message: string; // ronald james morgan III 09212001 dob
  } | null>(null); // ronald james morgan III 09212001 dob
  const [copiedShaKey, setCopiedShaKey] = useState<string | null>(null); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const normalizedQuery = searchQuery.trim().toLowerCase(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Step 1: Filter by search query across Project Name, Job ID, and Framework | ronald james morgan III 09212001 dob
  const searchMatchedBuilds = useMemo(() => { // ronald james morgan III 09212001 dob
    if (!normalizedQuery) return builds; // ronald james morgan III 09212001 dob
    return builds.filter((b) => { // ronald james morgan III 09212001 dob
      const projectName = (b.projectName || '').toLowerCase(); // ronald james morgan III 09212001 dob
      const jobId = (b.id || '').toLowerCase(); // ronald james morgan III 09212001 dob
      const framework = (b.analysis?.framework?.value || '').toLowerCase(); // ronald james morgan III 09212001 dob
      const language = (b.analysis?.language?.value || '').toLowerCase(); // ronald james morgan III 09212001 dob
      return ( // ronald james morgan III 09212001 dob
        projectName.includes(normalizedQuery) || // ronald james morgan III 09212001 dob
        jobId.includes(normalizedQuery) || // ronald james morgan III 09212001 dob
        framework.includes(normalizedQuery) || // ronald james morgan III 09212001 dob
        language.includes(normalizedQuery) // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  }, [builds, normalizedQuery]); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Compute filter counts reflecting the active search scope | ronald james morgan III 09212001 dob
  const filterCounts = useMemo(() => { // ronald james morgan III 09212001 dob
    let verifiedExe = 0; // ronald james morgan III 09212001 dob
    let standby = 0; // ronald james morgan III 09212001 dob
    let failed = 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    for (const b of searchMatchedBuilds) { // ronald james morgan III 09212001 dob
      if (isVerifiedExeJob(b)) { // ronald james morgan III 09212001 dob
        verifiedExe += 1; // ronald james morgan III 09212001 dob
      } else if (isFailedJob(b)) { // ronald james morgan III 09212001 dob
        failed += 1; // ronald james morgan III 09212001 dob
      } else if (isStandbyJob(b)) { // ronald james morgan III 09212001 dob
        standby += 1; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      ALL: searchMatchedBuilds.length, // ronald james morgan III 09212001 dob
      VERIFIED_EXE: verifiedExe, // ronald james morgan III 09212001 dob
      STANDBY: standby, // ronald james morgan III 09212001 dob
      FAILED: failed // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  }, [searchMatchedBuilds]); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Overall workspace summary metrics (independent of search input) | ronald james morgan III 09212001 dob
  const overallMetrics = useMemo(() => { // ronald james morgan III 09212001 dob
    let verified = 0; // ronald james morgan III 09212001 dob
    let standby = 0; // ronald james morgan III 09212001 dob
    let failed = 0; // ronald james morgan III 09212001 dob
    for (const b of builds) { // ronald james morgan III 09212001 dob
      if (isVerifiedExeJob(b)) verified += 1; // ronald james morgan III 09212001 dob
      else if (isFailedJob(b)) failed += 1; // ronald james morgan III 09212001 dob
      else if (isStandbyJob(b)) standby += 1; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return { total: builds.length, verified, standby, failed }; // ronald james morgan III 09212001 dob
  }, [builds]); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Step 2: Apply segmented status filter on top of search matches | ronald james morgan III 09212001 dob
  const visibleBuilds = useMemo(() => { // ronald james morgan III 09212001 dob
    return searchMatchedBuilds.filter((b) => { // ronald james morgan III 09212001 dob
      if (statusFilter === 'ALL') return true; // ronald james morgan III 09212001 dob
      if (statusFilter === 'VERIFIED_EXE') return isVerifiedExeJob(b); // ronald james morgan III 09212001 dob
      if (statusFilter === 'STANDBY') return isStandbyJob(b); // ronald james morgan III 09212001 dob
      if (statusFilter === 'FAILED') return isFailedJob(b); // ronald james morgan III 09212001 dob
      return true; // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  }, [searchMatchedBuilds, statusFilter]); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const handleCopySha256 = async (e: React.MouseEvent, jobId: string, digest: string) => { // ronald james morgan III 09212001 dob
    e.stopPropagation(); // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      await navigator.clipboard.writeText(digest); // ronald james morgan III 09212001 dob
      setCopiedShaKey(jobId); // ronald james morgan III 09212001 dob
      window.setTimeout(() => { // ronald james morgan III 09212001 dob
        setCopiedShaKey((prev) => (prev === jobId ? null : prev)); // ronald james morgan III 09212001 dob
      }, 2000); // ronald james morgan III 09212001 dob
    } catch (err) { // ronald james morgan III 09212001 dob
      console.error('[Dashboard] Clipboard copy failed:', err); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const handleArtifactDownload = async ( // ronald james morgan III 09212001 dob
    e: React.MouseEvent, // ronald james morgan III 09212001 dob
    job: BuildJob, // ronald james morgan III 09212001 dob
    artifactType: 'exe' | 'release-zip' | 'source-zip' // ronald james morgan III 09212001 dob
  ) => { // ronald james morgan III 09212001 dob
    e.stopPropagation(); // ronald james morgan III 09212001 dob
    const downloadKey = `${job.id}:${artifactType}`; // ronald james morgan III 09212001 dob
    setActiveDownloadKey(downloadKey); // ronald james morgan III 09212001 dob
    setDownloadError(null); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const safeProject = (job.projectName || 'project').replace(/[^a-zA-Z0-9_-]/g, '_'); // ronald james morgan III 09212001 dob
      const customFilename = // ronald james morgan III 09212001 dob
        artifactType === 'exe' // ronald james morgan III 09212001 dob
          ? job.artifact?.filename || `${safeProject}.exe` // ronald james morgan III 09212001 dob
          : artifactType === 'release-zip' // ronald james morgan III 09212001 dob
          ? job.artifact?.zipArtifact?.filename || `${safeProject}-Windows-Release.zip` // ronald james morgan III 09212001 dob
          : job.sourceZipMeta?.fileName || `${safeProject}-source-package.zip`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const sourceToken = // ronald james morgan III 09212001 dob
        artifactType === 'source-zip' // ronald james morgan III 09212001 dob
          ? getJobSourceDownloadToken(job.id, job.sourceDownloadToken) // ronald james morgan III 09212001 dob
          : undefined; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      await downloadBuildArtifact({ // ronald james morgan III 09212001 dob
        job, // ronald james morgan III 09212001 dob
        jobId: job.id, // ronald james morgan III 09212001 dob
        projectName: job.projectName, // ronald james morgan III 09212001 dob
        artifactType, // ronald james morgan III 09212001 dob
        customFilename, // ronald james morgan III 09212001 dob
        sourceDownloadToken: sourceToken // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } catch (err: any) { // ronald james morgan III 09212001 dob
      const message = // ronald james morgan III 09212001 dob
        err instanceof Error ? err.message : 'Artifact download failed due to an unexpected error.'; // ronald james morgan III 09212001 dob
      console.error('[Dashboard] Download error:', err); // ronald james morgan III 09212001 dob
      setDownloadError({ // ronald james morgan III 09212001 dob
        jobId: job.id, // ronald james morgan III 09212001 dob
        projectName: job.projectName, // ronald james morgan III 09212001 dob
        message // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      setActiveDownloadKey(null); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const filterTabs: Array<{ // ronald james morgan III 09212001 dob
    id: StatusFilter; // ronald james morgan III 09212001 dob
    label: string; // ronald james morgan III 09212001 dob
    count: number; // ronald james morgan III 09212001 dob
    activeClass: string; // ronald james morgan III 09212001 dob
  }> = [ // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      id: 'ALL', // ronald james morgan III 09212001 dob
      label: 'All', // ronald james morgan III 09212001 dob
      count: filterCounts.ALL, // ronald james morgan III 09212001 dob
      activeClass: 'bg-white/10 text-white border-white/20 shadow-sm' // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      id: 'VERIFIED_EXE', // ronald james morgan III 09212001 dob
      label: 'Verified EXE', // ronald james morgan III 09212001 dob
      count: filterCounts.VERIFIED_EXE, // ronald james morgan III 09212001 dob
      activeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30 shadow-sm' // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      id: 'STANDBY', // ronald james morgan III 09212001 dob
      label: 'Standby', // ronald james morgan III 09212001 dob
      count: filterCounts.STANDBY, // ronald james morgan III 09212001 dob
      activeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30 shadow-sm' // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      id: 'FAILED', // ronald james morgan III 09212001 dob
      label: 'Failed', // ronald james morgan III 09212001 dob
      count: filterCounts.FAILED, // ronald james morgan III 09212001 dob
      activeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30 shadow-sm' // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return ( // ronald james morgan III 09212001 dob
    <div className="space-y-8 max-w-6xl mx-auto font-sans">{/* ronald james morgan III 09212001 dob */}
      {/* Hero Operations Banner */}{/* ronald james morgan III 09212001 dob */}
      <div className="relative p-6 sm:p-8 bg-[#141721] border border-white/5 rounded-2xl overflow-hidden shadow-2xl">{/* ronald james morgan III 09212001 dob */}
        <div className="max-w-xl space-y-4 relative z-10">{/* ronald james morgan III 09212001 dob */}
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-[11px] font-mono tracking-wide">{/* ronald james morgan III 09212001 dob */}
            <Zap className="w-3.5 h-3.5 text-cyan-400 shrink-0" aria-hidden="true" />{/* ronald james morgan III 09212001 dob */}
            <span>TAURI-FIRST WINDOWS PACKAGING PIPELINE</span>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          <h1 className="text-2xl sm:text-3xl font-bold font-sans text-white tracking-tight leading-tight">{/* ronald james morgan III 09212001 dob */}
            Universal Windows <span className="font-mono text-cyan-400">.EXE</span> Builder{/* ronald james morgan III 09212001 dob */}
          </h1>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-sans">{/* ronald james morgan III 09212001 dob */}
            Package Google AI Studio ZIP archives, web projects, Python scripts, and native code into Windows desktop executables. Inspect build telemetry, verify cryptographic SHA-256 digests, and manage release artifacts from one workspace.{/* ronald james morgan III 09212001 dob */}
          </p>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          <div className="flex flex-wrap items-center gap-3 pt-1">{/* ronald james morgan III 09212001 dob */}
            <button // ronald james morgan III 09212001 dob
              type="button" // ronald james morgan III 09212001 dob
              onClick={onOpenUpload} // ronald james morgan III 09212001 dob
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-sans text-xs font-semibold flex items-center gap-2 transition-all shadow-lg shadow-cyan-500/20 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#141721]" // ronald james morgan III 09212001 dob
            >{/* ronald james morgan III 09212001 dob */}
              <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />{/* ronald james morgan III 09212001 dob */}
              <span>Upload Project ZIP</span>{/* ronald james morgan III 09212001 dob */}
            </button>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
            <button // ronald james morgan III 09212001 dob
              type="button" // ronald james morgan III 09212001 dob
              onClick={onOpenGithub} // ronald james morgan III 09212001 dob
              className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 font-sans text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#141721]" // ronald james morgan III 09212001 dob
            >{/* ronald james morgan III 09212001 dob */}
              <Github className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />{/* ronald james morgan III 09212001 dob */}
              <span>Import GitHub Repo</span>{/* ronald james morgan III 09212001 dob */}
            </button>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
        {/* Workspace Live Summary Cards */}{/* ronald james morgan III 09212001 dob */}
        <div className="hidden lg:grid grid-cols-2 gap-3 absolute right-8 top-8 bottom-8 w-80">{/* ronald james morgan III 09212001 dob */}
          <div className="p-3.5 bg-[#0F1117]/90 border border-white/5 rounded-xl flex flex-col justify-between">{/* ronald james morgan III 09212001 dob */}
            <span className="text-[10px] text-slate-400 font-semibold tracking-wider uppercase font-sans">{/* ronald james morgan III 09212001 dob */}
              Total Sessions{/* ronald james morgan III 09212001 dob */}
            </span>{/* ronald james morgan III 09212001 dob */}
            <div>{/* ronald james morgan III 09212001 dob */}
              <span className="text-xl font-bold text-white font-mono tabular-nums">{/* ronald james morgan III 09212001 dob */}
                {overallMetrics.total}{/* ronald james morgan III 09212001 dob */}
              </span>{/* ronald james morgan III 09212001 dob */}
              <span className="text-[11px] text-slate-400 block mt-0.5 font-sans">{/* ronald james morgan III 09212001 dob */}
                Recorded build jobs{/* ronald james morgan III 09212001 dob */}
              </span>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          <div className="p-3.5 bg-[#0F1117]/90 border border-white/5 rounded-xl flex flex-col justify-between">{/* ronald james morgan III 09212001 dob */}
            <span className="text-[10px] text-slate-400 font-semibold tracking-wider uppercase font-sans">{/* ronald james morgan III 09212001 dob */}
              Verified .EXE{/* ronald james morgan III 09212001 dob */}
            </span>{/* ronald james morgan III 09212001 dob */}
            <div>{/* ronald james morgan III 09212001 dob */}
              <span className="text-xl font-bold text-emerald-400 font-mono tabular-nums">{/* ronald james morgan III 09212001 dob */}
                {overallMetrics.verified}{/* ronald james morgan III 09212001 dob */}
              </span>{/* ronald james morgan III 09212001 dob */}
              <span className="text-[11px] text-slate-400 block mt-0.5 font-sans">{/* ronald james morgan III 09212001 dob */}
                PE32+ hardware-compiled{/* ronald james morgan III 09212001 dob */}
              </span>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          <div className="p-3.5 bg-[#0F1117]/90 border border-white/5 rounded-xl flex flex-col justify-between">{/* ronald james morgan III 09212001 dob */}
            <span className="text-[10px] text-slate-400 font-semibold tracking-wider uppercase font-sans">{/* ronald james morgan III 09212001 dob */}
              Worker Standby{/* ronald james morgan III 09212001 dob */}
            </span>{/* ronald james morgan III 09212001 dob */}
            <div>{/* ronald james morgan III 09212001 dob */}
              <span className="text-xl font-bold text-amber-300 font-mono tabular-nums">{/* ronald james morgan III 09212001 dob */}
                {overallMetrics.standby}{/* ronald james morgan III 09212001 dob */}
              </span>{/* ronald james morgan III 09212001 dob */}
              <span className="text-[11px] text-slate-400 block mt-0.5 font-sans">{/* ronald james morgan III 09212001 dob */}
                Awaiting Windows runner{/* ronald james morgan III 09212001 dob */}
              </span>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          <div className="p-3.5 bg-[#0F1117]/90 border border-white/5 rounded-xl flex flex-col justify-between">{/* ronald james morgan III 09212001 dob */}
            <span className="text-[10px] text-slate-400 font-semibold tracking-wider uppercase font-sans">{/* ronald james morgan III 09212001 dob */}
              Target Toolchain{/* ronald james morgan III 09212001 dob */}
            </span>{/* ronald james morgan III 09212001 dob */}
            <div>{/* ronald james morgan III 09212001 dob */}
              <span className="text-base font-bold text-cyan-400 font-mono">{/* ronald james morgan III 09212001 dob */}
                Win x64 MSVC{/* ronald james morgan III 09212001 dob */}
              </span>{/* ronald james morgan III 09212001 dob */}
              <span className="text-[11px] text-slate-400 block mt-0.5 font-sans">{/* ronald james morgan III 09212001 dob */}
                Tauri v2 / PyInstaller{/* ronald james morgan III 09212001 dob */}
              </span>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
      </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
      {/* Build History, Search, Status Filters & Artifact Quick-Actions */}{/* ronald james morgan III 09212001 dob */}
      <section aria-label="Build history and artifact management" className="space-y-4">{/* ronald james morgan III 09212001 dob */}
        <div className="flex items-center justify-between flex-wrap gap-3">{/* ronald james morgan III 09212001 dob */}
          <div className="flex items-center gap-3">{/* ronald james morgan III 09212001 dob */}
            <h2 className="text-sm font-sans font-semibold text-white flex items-center gap-2">{/* ronald james morgan III 09212001 dob */}
              <Layers className="w-4 h-4 text-cyan-400 shrink-0" aria-hidden="true" />{/* ronald james morgan III 09212001 dob */}
              <span>Build History &amp; Artifacts</span>{/* ronald james morgan III 09212001 dob */}
            </h2>{/* ronald james morgan III 09212001 dob */}
            <span className="text-xs font-mono text-slate-400 tabular-nums">{/* ronald james morgan III 09212001 dob */}
              ({builds.length} total){/* ronald james morgan III 09212001 dob */}
            </span>{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
          <div className="flex items-center gap-2.5">{/* ronald james morgan III 09212001 dob */}
            {onRefreshBuilds && ( // ronald james morgan III 09212001 dob
              <button // ronald james morgan III 09212001 dob
                type="button" // ronald james morgan III 09212001 dob
                onClick={onRefreshBuilds} // ronald james morgan III 09212001 dob
                title="Refresh builds list" // ronald james morgan III 09212001 dob
                aria-label="Refresh builds list" // ronald james morgan III 09212001 dob
                disabled={isRefreshing} // ronald james morgan III 09212001 dob
                className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-cyan-300 transition-colors flex items-center gap-1.5 text-xs font-sans font-medium cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400" // ronald james morgan III 09212001 dob
              >{/* ronald james morgan III 09212001 dob */}
                <RefreshCw // ronald james morgan III 09212001 dob
                  className={`w-3.5 h-3.5 shrink-0 ${isRefreshing ? 'animate-spin text-cyan-400' : ''}`} // ronald james morgan III 09212001 dob
                  aria-hidden="true" // ronald james morgan III 09212001 dob
                />{/* ronald james morgan III 09212001 dob */}
                <span>Refresh</span>{/* ronald james morgan III 09212001 dob */}
              </button> // ronald james morgan III 09212001 dob
            )}{/* ronald james morgan III 09212001 dob */}
          </div>{/* ronald james morgan III 09212001 dob */}
        </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
        {/* Search & Segmented Status Filter Bar */}{/* ronald james morgan III 09212001 dob */}
        {builds.length > 0 && ( // ronald james morgan III 09212001 dob
          <div className="p-3 bg-[#141721] border border-white/5 rounded-xl flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">{/* ronald james morgan III 09212001 dob */}
            {/* Search input */}{/* ronald james morgan III 09212001 dob */}
            <div className="relative flex-1 min-w-[240px]">{/* ronald james morgan III 09212001 dob */}
              <label htmlFor="dashboard-build-search" className="sr-only">{/* ronald james morgan III 09212001 dob */}
                Search builds by project name, job ID, or framework{/* ronald james morgan III 09212001 dob */}
              </label>{/* ronald james morgan III 09212001 dob */}
              <Search // ronald james morgan III 09212001 dob
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" // ronald james morgan III 09212001 dob
                aria-hidden="true" // ronald james morgan III 09212001 dob
              />{/* ronald james morgan III 09212001 dob */}
              <input // ronald james morgan III 09212001 dob
                id="dashboard-build-search" // ronald james morgan III 09212001 dob
                type="search" // ronald james morgan III 09212001 dob
                value={searchQuery} // ronald james morgan III 09212001 dob
                onChange={(e) => setSearchQuery(e.target.value)} // ronald james morgan III 09212001 dob
                placeholder="Search by project name, job ID, or framework..." // ronald james morgan III 09212001 dob
                className="w-full pl-9 pr-9 py-2 rounded-lg bg-[#0F1117] border border-white/10 text-xs font-sans text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/60 focus:ring-2 focus:ring-cyan-500/20 transition-all" // ronald james morgan III 09212001 dob
              />{/* ronald james morgan III 09212001 dob */}
              {searchQuery.length > 0 && ( // ronald james morgan III 09212001 dob
                <button // ronald james morgan III 09212001 dob
                  type="button" // ronald james morgan III 09212001 dob
                  onClick={() => setSearchQuery('')} // ronald james morgan III 09212001 dob
                  title="Clear search query" // ronald james morgan III 09212001 dob
                  aria-label="Clear search query" // ronald james morgan III 09212001 dob
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400" // ronald james morgan III 09212001 dob
                >{/* ronald james morgan III 09212001 dob */}
                  <X className="w-3.5 h-3.5" aria-hidden="true" />{/* ronald james morgan III 09212001 dob */}
                </button> // ronald james morgan III 09212001 dob
              )}{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
            {/* Accessible Segmented Filter Controls */}{/* ronald james morgan III 09212001 dob */}
            <div // ronald james morgan III 09212001 dob
              role="group" // ronald james morgan III 09212001 dob
              aria-label="Filter builds by status" // ronald james morgan III 09212001 dob
              className="flex items-center gap-1.5 flex-wrap bg-[#0F1117] p-1 rounded-lg border border-white/5" // ronald james morgan III 09212001 dob
            >{/* ronald james morgan III 09212001 dob */}
              {filterTabs.map((tab) => { // ronald james morgan III 09212001 dob
                const isActive = statusFilter === tab.id; // ronald james morgan III 09212001 dob
                return ( // ronald james morgan III 09212001 dob
                  <button // ronald james morgan III 09212001 dob
                    key={tab.id} // ronald james morgan III 09212001 dob
                    type="button" // ronald james morgan III 09212001 dob
                    aria-pressed={isActive} // ronald james morgan III 09212001 dob
                    onClick={() => setStatusFilter(tab.id)} // ronald james morgan III 09212001 dob
                    className={`px-2.5 py-1.5 rounded-md text-xs font-sans font-medium border transition-all flex items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${ // ronald james morgan III 09212001 dob
                      isActive // ronald james morgan III 09212001 dob
                        ? tab.activeClass // ronald james morgan III 09212001 dob
                        : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-white/5' // ronald james morgan III 09212001 dob
                    }`} // ronald james morgan III 09212001 dob
                  >{/* ronald james morgan III 09212001 dob */}
                    <span>{tab.label}</span>{/* ronald james morgan III 09212001 dob */}
                    <span // ronald james morgan III 09212001 dob
                      className={`px-1.5 py-0.2 rounded text-[10px] font-mono tabular-nums ${ // ronald james morgan III 09212001 dob
                        isActive ? 'bg-black/30 text-current' : 'bg-white/5 text-slate-400' // ronald james morgan III 09212001 dob
                      }`} // ronald james morgan III 09212001 dob
                    >{/* ronald james morgan III 09212001 dob */}
                      {tab.count}{/* ronald james morgan III 09212001 dob */}
                    </span>{/* ronald james morgan III 09212001 dob */}
                  </button> // ronald james morgan III 09212001 dob
                ); // ronald james morgan III 09212001 dob
              })}{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
          </div> // ronald james morgan III 09212001 dob
        )}{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
        {/* Download Failure Alert Banner */}{/* ronald james morgan III 09212001 dob */}
        {downloadError && ( // ronald james morgan III 09212001 dob
          <div // ronald james morgan III 09212001 dob
            role="alert" // ronald james morgan III 09212001 dob
            className="p-3.5 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-200 flex items-start justify-between gap-3" // ronald james morgan III 09212001 dob
          >{/* ronald james morgan III 09212001 dob */}
            <div className="flex items-start gap-2.5 text-xs">{/* ronald james morgan III 09212001 dob */}
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />{/* ronald james morgan III 09212001 dob */}
              <div className="space-y-1">{/* ronald james morgan III 09212001 dob */}
                <p className="font-sans font-semibold text-rose-200">{/* ronald james morgan III 09212001 dob */}
                  Artifact download failed for <span className="font-mono">{downloadError.projectName}</span>{/* ronald james morgan III 09212001 dob */}
                </p>{/* ronald james morgan III 09212001 dob */}
                <p className="font-sans text-rose-300/90 leading-relaxed">{/* ronald james morgan III 09212001 dob */}
                  {downloadError.message}{/* ronald james morgan III 09212001 dob */}
                </p>{/* ronald james morgan III 09212001 dob */}
              </div>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
            <button // ronald james morgan III 09212001 dob
              type="button" // ronald james morgan III 09212001 dob
              onClick={() => setDownloadError(null)} // ronald james morgan III 09212001 dob
              title="Dismiss download error" // ronald james morgan III 09212001 dob
              aria-label="Dismiss download error" // ronald james morgan III 09212001 dob
              className="p-1 rounded-lg text-rose-300 hover:text-white hover:bg-rose-500/20 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400" // ronald james morgan III 09212001 dob
            >{/* ronald james morgan III 09212001 dob */}
              <X className="w-4 h-4" aria-hidden="true" />{/* ronald james morgan III 09212001 dob */}
            </button>{/* ronald james morgan III 09212001 dob */}
          </div> // ronald james morgan III 09212001 dob
        )}{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
        {/* State 1: No builds exist at all */}{/* ronald james morgan III 09212001 dob */}
        {builds.length === 0 ? ( // ronald james morgan III 09212001 dob
          <div className="p-12 text-center border border-white/5 rounded-2xl bg-[#141721] space-y-4">{/* ronald james morgan III 09212001 dob */}
            <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center text-slate-400 mx-auto border border-white/10">{/* ronald james morgan III 09212001 dob */}
              <FolderOpen className="w-6 h-6" aria-hidden="true" />{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
            <div className="space-y-1">{/* ronald james morgan III 09212001 dob */}
              <h3 className="text-sm font-sans text-slate-200 font-semibold">{/* ronald james morgan III 09212001 dob */}
                No builds recorded yet{/* ronald james morgan III 09212001 dob */}
              </h3>{/* ronald james morgan III 09212001 dob */}
              <p className="text-xs font-sans text-slate-400 max-w-md mx-auto leading-relaxed">{/* ronald james morgan III 09212001 dob */}
                Upload a project ZIP archive or import a repository from GitHub to analyze your source code and package a Windows desktop executable.{/* ronald james morgan III 09212001 dob */}
              </p>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
            <div className="flex items-center justify-center gap-3 pt-2">{/* ronald james morgan III 09212001 dob */}
              <button // ronald james morgan III 09212001 dob
                type="button" // ronald james morgan III 09212001 dob
                onClick={onOpenUpload} // ronald james morgan III 09212001 dob
                className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-sans font-semibold flex items-center gap-2 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400" // ronald james morgan III 09212001 dob
              >{/* ronald james morgan III 09212001 dob */}
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />{/* ronald james morgan III 09212001 dob */}
                <span>Upload Project ZIP</span>{/* ronald james morgan III 09212001 dob */}
              </button>{/* ronald james morgan III 09212001 dob */}
              <button // ronald james morgan III 09212001 dob
                type="button" // ronald james morgan III 09212001 dob
                onClick={onOpenGithub} // ronald james morgan III 09212001 dob
                className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 text-xs font-sans font-medium flex items-center gap-2 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400" // ronald james morgan III 09212001 dob
              >{/* ronald james morgan III 09212001 dob */}
                <Github className="w-3.5 h-3.5" aria-hidden="true" />{/* ronald james morgan III 09212001 dob */}
                <span>Import GitHub</span>{/* ronald james morgan III 09212001 dob */}
              </button>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
          </div> // ronald james morgan III 09212001 dob
        ) : visibleBuilds.length === 0 ? ( // ronald james morgan III 09212001 dob
          /* State 2 & 3: No builds match current search query or status filter */ // ronald james morgan III 09212001 dob
          <div className="p-10 text-center border border-white/5 rounded-2xl bg-[#141721] space-y-3">{/* ronald james morgan III 09212001 dob */}
            <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-slate-400 mx-auto border border-white/10">{/* ronald james morgan III 09212001 dob */}
              <Search className="w-5 h-5" aria-hidden="true" />{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
            <div className="space-y-1">{/* ronald james morgan III 09212001 dob */}
              <h3 className="text-sm font-sans text-slate-200 font-semibold">{/* ronald james morgan III 09212001 dob */}
                {normalizedQuery && statusFilter !== 'ALL' // ronald james morgan III 09212001 dob
                  ? 'No builds match your search and status filter' // ronald james morgan III 09212001 dob
                  : normalizedQuery // ronald james morgan III 09212001 dob
                  ? `No builds match "${searchQuery.trim()}"` // ronald james morgan III 09212001 dob
                  : 'No builds in this status category'}{/* ronald james morgan III 09212001 dob */}
              </h3>{/* ronald james morgan III 09212001 dob */}
              <p className="text-xs font-sans text-slate-400 max-w-md mx-auto">{/* ronald james morgan III 09212001 dob */}
                {normalizedQuery // ronald james morgan III 09212001 dob
                  ? 'Try searching for a different project name, job ID prefix, or framework.' // ronald james morgan III 09212001 dob
                  : 'Select another status tab above to view your recorded builds.'}{/* ronald james morgan III 09212001 dob */}
              </p>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
            <div className="flex items-center justify-center gap-2.5 pt-1">{/* ronald james morgan III 09212001 dob */}
              {normalizedQuery && ( // ronald james morgan III 09212001 dob
                <button // ronald james morgan III 09212001 dob
                  type="button" // ronald james morgan III 09212001 dob
                  onClick={() => setSearchQuery('')} // ronald james morgan III 09212001 dob
                  className="px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-sans font-medium text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400" // ronald james morgan III 09212001 dob
                >{/* ronald james morgan III 09212001 dob */}
                  Clear Search{/* ronald james morgan III 09212001 dob */}
                </button> // ronald james morgan III 09212001 dob
              )}{/* ronald james morgan III 09212001 dob */}
              {statusFilter !== 'ALL' && ( // ronald james morgan III 09212001 dob
                <button // ronald james morgan III 09212001 dob
                  type="button" // ronald james morgan III 09212001 dob
                  onClick={() => setStatusFilter('ALL')} // ronald james morgan III 09212001 dob
                  className="px-3.5 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-xs font-sans font-medium text-cyan-300 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400" // ronald james morgan III 09212001 dob
                >{/* ronald james morgan III 09212001 dob */}
                  Show All Builds ({overallMetrics.total}){/* ronald james morgan III 09212001 dob */}
                </button> // ronald james morgan III 09212001 dob
              )}{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
          </div> // ronald james morgan III 09212001 dob
        ) : ( // ronald james morgan III 09212001 dob
          /* Build History Table */ // ronald james morgan III 09212001 dob
          <div className="border border-white/5 rounded-2xl overflow-hidden bg-[#141721] text-xs shadow-xl">{/* ronald james morgan III 09212001 dob */}
            <div className="overflow-x-auto">{/* ronald james morgan III 09212001 dob */}
              <table className="w-full text-left border-collapse">{/* ronald james morgan III 09212001 dob */}
                <thead className="bg-[#0F1117] text-[11px] font-sans text-slate-400 uppercase border-b border-white/5 font-semibold tracking-wider">{/* ronald james morgan III 09212001 dob */}
                  <tr>{/* ronald james morgan III 09212001 dob */}
                    <th scope="col" className="py-3.5 px-4">Project &amp; Job ID</th>{/* ronald james morgan III 09212001 dob */}
                    <th scope="col" className="py-3.5 px-4">Framework &amp; Strategy</th>{/* ronald james morgan III 09212001 dob */}
                    <th scope="col" className="py-3.5 px-4">Status</th>{/* ronald james morgan III 09212001 dob */}
                    <th scope="col" className="py-3.5 px-4">Artifact &amp; SHA-256</th>{/* ronald james morgan III 09212001 dob */}
                    <th scope="col" className="py-3.5 px-4">Updated</th>{/* ronald james morgan III 09212001 dob */}
                    <th scope="col" className="py-3.5 px-4 text-right">Artifact Actions</th>{/* ronald james morgan III 09212001 dob */}
                  </tr>{/* ronald james morgan III 09212001 dob */}
                </thead>{/* ronald james morgan III 09212001 dob */}
                <tbody className="divide-y divide-white/5 text-slate-300">{/* ronald james morgan III 09212001 dob */}
                  {visibleBuilds.map((b) => { // ronald james morgan III 09212001 dob
                    const hasGenuineExe = isVerifiedExeJob(b); // ronald james morgan III 09212001 dob
                    const isStandby = isStandbyJob(b); // ronald james morgan III 09212001 dob
                    const isFailed = isFailedJob(b); // ronald james morgan III 09212001 dob
                    const isRunning = isRunningJob(b); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
                    const relativeTime = formatRelativeTime(b.updatedAt || b.createdAt); // ronald james morgan III 09212001 dob
                    const sizeInfo = getAuthenticSizeDisplay(b); // ronald james morgan III 09212001 dob
                    const shaInfo = getAuthenticSha256(b); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
                    // Determine if a source ZIP or release ZIP can be downloaded | ronald james morgan III 09212001 dob
                    const canDownloadReleaseZip = hasGenuineExe; // ronald james morgan III 09212001 dob
                    const canDownloadSourceZip = // ronald james morgan III 09212001 dob
                      !hasGenuineExe && // ronald james morgan III 09212001 dob
                      Boolean( // ronald james morgan III 09212001 dob
                        b.sourceZipMeta || // ronald james morgan III 09212001 dob
                          b.jobManifest || // ronald james morgan III 09212001 dob
                          Object.keys(b.sourceFiles || {}).length > 0 || // ronald james morgan III 09212001 dob
                          b.status === 'WORKER_REQUIRED' || // ronald james morgan III 09212001 dob
                          b.status === 'WORKER_DISPATCHED' // ronald james morgan III 09212001 dob
                      ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
                    const exeDownloadKey = `${b.id}:exe`; // ronald james morgan III 09212001 dob
                    const releaseZipDownloadKey = `${b.id}:release-zip`; // ronald james morgan III 09212001 dob
                    const sourceZipDownloadKey = `${b.id}:source-zip`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
                    return ( // ronald james morgan III 09212001 dob
                      <tr // ronald james morgan III 09212001 dob
                        key={b.id} // ronald james morgan III 09212001 dob
                        onClick={() => onSelectBuild(b)} // ronald james morgan III 09212001 dob
                        className="hover:bg-white/[0.04] transition-colors group cursor-pointer" // ronald james morgan III 09212001 dob
                      >{/* ronald james morgan III 09212001 dob */}
                        {/* Project Name & Job ID */}{/* ronald james morgan III 09212001 dob */}
                        <td className="py-3.5 px-4 align-middle">{/* ronald james morgan III 09212001 dob */}
                          <div className="flex items-center gap-2 flex-wrap">{/* ronald james morgan III 09212001 dob */}
                            <button // ronald james morgan III 09212001 dob
                              type="button" // ronald james morgan III 09212001 dob
                              onClick={(e) => { // ronald james morgan III 09212001 dob
                                e.stopPropagation(); // ronald james morgan III 09212001 dob
                                onSelectBuild(b); // ronald james morgan III 09212001 dob
                              }} // ronald james morgan III 09212001 dob
                              className="text-left font-sans font-semibold text-white hover:text-cyan-300 transition-colors truncate max-w-[200px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded" // ronald james morgan III 09212001 dob
                              title={`Inspect ${b.projectName}`} // ronald james morgan III 09212001 dob
                            >{/* ronald james morgan III 09212001 dob */}
                              {b.projectName}{/* ronald james morgan III 09212001 dob */}
                            </button>{/* ronald james morgan III 09212001 dob */}
                            {b.repairs && b.repairs.length > 0 && ( // ronald james morgan III 09212001 dob
                              <span className="text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded bg-purple-500/10 border border-purple-500/20 text-purple-300">{/* ronald james morgan III 09212001 dob */}
                                {b.repairs.length} repair{b.repairs.length > 1 ? 's' : ''}{/* ronald james morgan III 09212001 dob */}
                              </span> // ronald james morgan III 09212001 dob
                            )}{/* ronald james morgan III 09212001 dob */}
                          </div>{/* ronald james morgan III 09212001 dob */}
                          <div className="text-[11px] text-slate-400 font-mono mt-0.5" title={b.id}>{/* ronald james morgan III 09212001 dob */}
                            ID: {b.id.length > 18 ? `${b.id.substring(0, 18)}…` : b.id}{/* ronald james morgan III 09212001 dob */}
                          </div>{/* ronald james morgan III 09212001 dob */}
                        </td>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
                        {/* Framework & Build Strategy */}{/* ronald james morgan III 09212001 dob */}
                        <td className="py-3.5 px-4 align-middle">{/* ronald james morgan III 09212001 dob */}
                          <div className="font-sans text-slate-200 font-medium">{/* ronald james morgan III 09212001 dob */}
                            {b.analysis?.framework?.value || 'React / Vite'}{' '}{/* ronald james morgan III 09212001 dob */}
                            <span className="text-slate-400 text-[11px]">{/* ronald james morgan III 09212001 dob */}
                              ({b.analysis?.language?.value || 'TS/JS'}){/* ronald james morgan III 09212001 dob */}
                            </span>{/* ronald james morgan III 09212001 dob */}
                          </div>{/* ronald james morgan III 09212001 dob */}
                          <div className="text-[11px] font-mono text-cyan-400 mt-0.5">{/* ronald james morgan III 09212001 dob */}
                            Strategy: {b.buildStrategy || 'Tauri'}{/* ronald james morgan III 09212001 dob */}
                          </div>{/* ronald james morgan III 09212001 dob */}
                        </td>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
                        {/* Status Badge */}{/* ronald james morgan III 09212001 dob */}
                        <td className="py-3.5 px-4 align-middle">{/* ronald james morgan III 09212001 dob */}
                          <span // ronald james morgan III 09212001 dob
                            className={`px-2.5 py-1 rounded-md text-[10px] font-mono uppercase font-semibold border inline-flex items-center gap-1.5 ${ // ronald james morgan III 09212001 dob
                              hasGenuineExe // ronald james morgan III 09212001 dob
                                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25' // ronald james morgan III 09212001 dob
                                : isStandby // ronald james morgan III 09212001 dob
                                ? 'bg-amber-500/10 text-amber-300 border-amber-500/30' // ronald james morgan III 09212001 dob
                                : isRunning // ronald james morgan III 09212001 dob
                                ? 'bg-cyan-500/10 text-cyan-300 border-cyan-500/25' // ronald james morgan III 09212001 dob
                                : isFailed // ronald james morgan III 09212001 dob
                                ? 'bg-rose-500/10 text-rose-300 border-rose-500/25' // ronald james morgan III 09212001 dob
                                : 'bg-white/5 text-slate-300 border-white/15' // ronald james morgan III 09212001 dob
                            }`} // ronald james morgan III 09212001 dob
                          >{/* ronald james morgan III 09212001 dob */}
                            {hasGenuineExe ? ( // ronald james morgan III 09212001 dob
                              <ShieldCheck className="w-3 h-3 text-emerald-400 shrink-0" aria-hidden="true" /> // ronald james morgan III 09212001 dob
                            ) : isStandby ? ( // ronald james morgan III 09212001 dob
                              <PauseCircle className="w-3 h-3 text-amber-400 shrink-0" aria-hidden="true" /> // ronald james morgan III 09212001 dob
                            ) : isRunning ? ( // ronald james morgan III 09212001 dob
                              <Loader2 className="w-3 h-3 text-cyan-400 animate-spin shrink-0" aria-hidden="true" /> // ronald james morgan III 09212001 dob
                            ) : isFailed ? ( // ronald james morgan III 09212001 dob
                              <XCircle className="w-3 h-3 text-rose-400 shrink-0" aria-hidden="true" /> // ronald james morgan III 09212001 dob
                            ) : ( // ronald james morgan III 09212001 dob
                              <Clock className="w-3 h-3 text-slate-400 shrink-0" aria-hidden="true" /> // ronald james morgan III 09212001 dob
                            )}{/* ronald james morgan III 09212001 dob */}
                            <span>{/* ronald james morgan III 09212001 dob */}
                              {hasGenuineExe // ronald james morgan III 09212001 dob
                                ? 'VERIFIED EXE' // ronald james morgan III 09212001 dob
                                : b.status === 'WORKER_REQUIRED' // ronald james morgan III 09212001 dob
                                ? 'STANDBY (WORKER)' // ronald james morgan III 09212001 dob
                                : b.status.replace(/_/g, ' ')}{/* ronald james morgan III 09212001 dob */}
                            </span>{/* ronald james morgan III 09212001 dob */}
                          </span>{/* ronald james morgan III 09212001 dob */}
                        </td>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
                        {/* Authentic Artifact Size & Verified SHA-256 Digest */}{/* ronald james morgan III 09212001 dob */}
                        <td className="py-3.5 px-4 align-middle">{/* ronald james morgan III 09212001 dob */}
                          <div className="space-y-1">{/* ronald james morgan III 09212001 dob */}
                            <div className="flex items-center gap-2">{/* ronald james morgan III 09212001 dob */}
                              <span // ronald james morgan III 09212001 dob
                                className={`font-mono tabular-nums font-semibold ${ // ronald james morgan III 09212001 dob
                                  sizeInfo.isExeSize ? 'text-emerald-400' : 'text-slate-400' // ronald james morgan III 09212001 dob
                                }`} // ronald james morgan III 09212001 dob
                              >{/* ronald james morgan III 09212001 dob */}
                                {sizeInfo.primary}{/* ronald james morgan III 09212001 dob */}
                              </span>{/* ronald james morgan III 09212001 dob */}
                              {sizeInfo.secondary && ( // ronald james morgan III 09212001 dob
                                <span className="text-[10px] font-mono tabular-nums text-slate-400">{/* ronald james morgan III 09212001 dob */}
                                  · {sizeInfo.secondary}{/* ronald james morgan III 09212001 dob */}
                                </span> // ronald james morgan III 09212001 dob
                              )}{/* ronald james morgan III 09212001 dob */}
                            </div>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
                            {shaInfo ? ( // ronald james morgan III 09212001 dob
                              <div className="flex items-center gap-1.5">{/* ronald james morgan III 09212001 dob */}
                                <span // ronald james morgan III 09212001 dob
                                  className="text-[10px] font-mono text-slate-400" // ronald james morgan III 09212001 dob
                                  title={`${shaInfo.scope} SHA-256: ${shaInfo.digest}`} // ronald james morgan III 09212001 dob
                                >{/* ronald james morgan III 09212001 dob */}
                                  SHA-256 ({shaInfo.scope}):{' '}{/* ronald james morgan III 09212001 dob */}
                                  <span className="text-slate-300">{/* ronald james morgan III 09212001 dob */}
                                    {shaInfo.digest.slice(0, 8)}…{shaInfo.digest.slice(-6)}{/* ronald james morgan III 09212001 dob */}
                                  </span>{/* ronald james morgan III 09212001 dob */}
                                </span>{/* ronald james morgan III 09212001 dob */}
                                <button // ronald james morgan III 09212001 dob
                                  type="button" // ronald james morgan III 09212001 dob
                                  onClick={(e) => handleCopySha256(e, b.id, shaInfo.digest)} // ronald james morgan III 09212001 dob
                                  title={`Copy full ${shaInfo.scope} SHA-256 digest`} // ronald james morgan III 09212001 dob
                                  aria-label={`Copy full ${shaInfo.scope} SHA-256 digest for ${b.projectName}`} // ronald james morgan III 09212001 dob
                                  className="p-0.5 rounded text-slate-400 hover:text-cyan-300 hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400" // ronald james morgan III 09212001 dob
                                >{/* ronald james morgan III 09212001 dob */}
                                  {copiedShaKey === b.id ? ( // ronald james morgan III 09212001 dob
                                    <Check className="w-3 h-3 text-emerald-400" aria-hidden="true" /> // ronald james morgan III 09212001 dob
                                  ) : ( // ronald james morgan III 09212001 dob
                                    <Copy className="w-3 h-3" aria-hidden="true" /> // ronald james morgan III 09212001 dob
                                  )}{/* ronald james morgan III 09212001 dob */}
                                </button>{/* ronald james morgan III 09212001 dob */}
                              </div> // ronald james morgan III 09212001 dob
                            ) : ( // ronald james morgan III 09212001 dob
                              <div className="text-[10px] font-sans text-slate-500">{/* ronald james morgan III 09212001 dob */}
                                No SHA-256 digest recorded{/* ronald james morgan III 09212001 dob */}
                              </div> // ronald james morgan III 09212001 dob
                            )}{/* ronald james morgan III 09212001 dob */}
                          </div>{/* ronald james morgan III 09212001 dob */}
                        </td>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
                        {/* Created / Updated Timestamp */}{/* ronald james morgan III 09212001 dob */}
                        <td // ronald james morgan III 09212001 dob
                          className="py-3.5 px-4 align-middle text-slate-300 text-[11px] font-mono tabular-nums whitespace-nowrap" // ronald james morgan III 09212001 dob
                          title={b.updatedAt || b.createdAt} // ronald james morgan III 09212001 dob
                        >{/* ronald james morgan III 09212001 dob */}
                          <div className="flex items-center gap-1.5">{/* ronald james morgan III 09212001 dob */}
                            <Clock className="w-3 h-3 text-slate-500 shrink-0" aria-hidden="true" />{/* ronald james morgan III 09212001 dob */}
                            <span>{relativeTime}</span>{/* ronald james morgan III 09212001 dob */}
                          </div>{/* ronald james morgan III 09212001 dob */}
                        </td>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
                        {/* Row Quick-Actions */}{/* ronald james morgan III 09212001 dob */}
                        <td // ronald james morgan III 09212001 dob
                          className="py-3.5 px-4 align-middle text-right whitespace-nowrap" // ronald james morgan III 09212001 dob
                          onClick={(e) => e.stopPropagation()} // ronald james morgan III 09212001 dob
                        >{/* ronald james morgan III 09212001 dob */}
                          <div className="flex items-center justify-end gap-1.5">{/* ronald james morgan III 09212001 dob */}
                            {/* Genuine Compiled EXE Download */}{/* ronald james morgan III 09212001 dob */}
                            {hasGenuineExe && ( // ronald james morgan III 09212001 dob
                              <button // ronald james morgan III 09212001 dob
                                type="button" // ronald james morgan III 09212001 dob
                                disabled={activeDownloadKey === exeDownloadKey} // ronald james morgan III 09212001 dob
                                onClick={(e) => handleArtifactDownload(e, b, 'exe')} // ronald james morgan III 09212001 dob
                                title={`Download compiled Windows executable (${b.artifact?.filename || `${b.projectName}.exe`})`} // ronald james morgan III 09212001 dob
                                aria-label={`Download EXE for ${b.projectName}`} // ronald james morgan III 09212001 dob
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-mono font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400" // ronald james morgan III 09212001 dob
                              >{/* ronald james morgan III 09212001 dob */}
                                {activeDownloadKey === exeDownloadKey ? ( // ronald james morgan III 09212001 dob
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> // ronald james morgan III 09212001 dob
                                ) : ( // ronald james morgan III 09212001 dob
                                  <Download className="w-3.5 h-3.5" aria-hidden="true" /> // ronald james morgan III 09212001 dob
                                )}{/* ronald james morgan III 09212001 dob */}
                                <span>.EXE</span>{/* ronald james morgan III 09212001 dob */}
                              </button> // ronald james morgan III 09212001 dob
                            )}{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
                            {/* Compiled Release ZIP Download (only when genuine executable exists) */}{/* ronald james morgan III 09212001 dob */}
                            {canDownloadReleaseZip && ( // ronald james morgan III 09212001 dob
                              <button // ronald james morgan III 09212001 dob
                                type="button" // ronald james morgan III 09212001 dob
                                disabled={activeDownloadKey === releaseZipDownloadKey} // ronald james morgan III 09212001 dob
                                onClick={(e) => handleArtifactDownload(e, b, 'release-zip')} // ronald james morgan III 09212001 dob
                                title="Download compiled Windows Release ZIP bundle" // ronald james morgan III 09212001 dob
                                aria-label={`Download Release ZIP for ${b.projectName}`} // ronald james morgan III 09212001 dob
                                className="px-2.5 py-1.5 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 text-xs font-sans font-medium transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400" // ronald james morgan III 09212001 dob
                              >{/* ronald james morgan III 09212001 dob */}
                                {activeDownloadKey === releaseZipDownloadKey ? ( // ronald james morgan III 09212001 dob
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> // ronald james morgan III 09212001 dob
                                ) : ( // ronald james morgan III 09212001 dob
                                  <Archive className="w-3.5 h-3.5" aria-hidden="true" /> // ronald james morgan III 09212001 dob
                                )}{/* ronald james morgan III 09212001 dob */}
                                <span>Release ZIP</span>{/* ronald james morgan III 09212001 dob */}
                              </button> // ronald james morgan III 09212001 dob
                            )}{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
                            {/* Prepared Source Package ZIP (for Standby / Pre-Worker jobs) */}{/* ronald james morgan III 09212001 dob */}
                            {canDownloadSourceZip && ( // ronald james morgan III 09212001 dob
                              <button // ronald james morgan III 09212001 dob
                                type="button" // ronald james morgan III 09212001 dob
                                disabled={activeDownloadKey === sourceZipDownloadKey} // ronald james morgan III 09212001 dob
                                onClick={(e) => handleArtifactDownload(e, b, 'source-zip')} // ronald james morgan III 09212001 dob
                                title="Download prepared source ZIP package (no compiled .EXE included)" // ronald james morgan III 09212001 dob
                                aria-label={`Download Source ZIP for ${b.projectName}`} // ronald james morgan III 09212001 dob
                                className="px-2.5 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-sans font-medium transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400" // ronald james morgan III 09212001 dob
                              >{/* ronald james morgan III 09212001 dob */}
                                {activeDownloadKey === sourceZipDownloadKey ? ( // ronald james morgan III 09212001 dob
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> // ronald james morgan III 09212001 dob
                                ) : ( // ronald james morgan III 09212001 dob
                                  <FileArchive className="w-3.5 h-3.5" aria-hidden="true" /> // ronald james morgan III 09212001 dob
                                )}{/* ronald james morgan III 09212001 dob */}
                                <span>Source ZIP</span>{/* ronald james morgan III 09212001 dob */}
                              </button> // ronald james morgan III 09212001 dob
                            )}{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
                            {/* Inspect Build Details */}{/* ronald james morgan III 09212001 dob */}
                            <button // ronald james morgan III 09212001 dob
                              type="button" // ronald james morgan III 09212001 dob
                              onClick={(e) => { // ronald james morgan III 09212001 dob
                                e.stopPropagation(); // ronald james morgan III 09212001 dob
                                onSelectBuild(b); // ronald james morgan III 09212001 dob
                              }} // ronald james morgan III 09212001 dob
                              title={`Inspect build logs and artifacts for ${b.projectName}`} // ronald james morgan III 09212001 dob
                              aria-label={`Inspect build ${b.projectName}`} // ronald james morgan III 09212001 dob
                              className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 hover:text-white text-xs font-sans font-medium transition-colors inline-flex items-center gap-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400" // ronald james morgan III 09212001 dob
                            >{/* ronald james morgan III 09212001 dob */}
                              <span>Inspect</span>{/* ronald james morgan III 09212001 dob */}
                              <ArrowRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />{/* ronald james morgan III 09212001 dob */}
                            </button>{/* ronald james morgan III 09212001 dob */}
{/* ronald james morgan III 09212001 dob */}
                            {/* Delete Build */}{/* ronald james morgan III 09212001 dob */}
                            {onDeleteBuild && ( // ronald james morgan III 09212001 dob
                              <button // ronald james morgan III 09212001 dob
                                type="button" // ronald james morgan III 09212001 dob
                                onClick={(e) => { // ronald james morgan III 09212001 dob
                                  e.stopPropagation(); // ronald james morgan III 09212001 dob
                                  onDeleteBuild(b.id); // ronald james morgan III 09212001 dob
                                }} // ronald james morgan III 09212001 dob
                                title={`Delete build ${b.projectName}`} // ronald james morgan III 09212001 dob
                                aria-label={`Delete build ${b.projectName}`} // ronald james morgan III 09212001 dob
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/15 border border-transparent hover:border-rose-500/30 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400" // ronald james morgan III 09212001 dob
                              >{/* ronald james morgan III 09212001 dob */}
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />{/* ronald james morgan III 09212001 dob */}
                              </button> // ronald james morgan III 09212001 dob
                            )}{/* ronald james morgan III 09212001 dob */}
                          </div>{/* ronald james morgan III 09212001 dob */}
                        </td>{/* ronald james morgan III 09212001 dob */}
                      </tr> // ronald james morgan III 09212001 dob
                    ); // ronald james morgan III 09212001 dob
                  })}{/* ronald james morgan III 09212001 dob */}
                </tbody>{/* ronald james morgan III 09212001 dob */}
              </table>{/* ronald james morgan III 09212001 dob */}
            </div>{/* ronald james morgan III 09212001 dob */}
          </div> // ronald james morgan III 09212001 dob
        )}{/* ronald james morgan III 09212001 dob */}
      </section>{/* ronald james morgan III 09212001 dob */}
    </div> // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
}; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob

export type ProjectLanguage =  // ronald james morgan III 09212001 dob
  | 'TypeScript'  // ronald james morgan III 09212001 dob
  | 'JavaScript'  // ronald james morgan III 09212001 dob
  | 'Python'  // ronald james morgan III 09212001 dob
  | 'Rust'  // ronald james morgan III 09212001 dob
  | 'C#'  // ronald james morgan III 09212001 dob
  | 'C++'  // ronald james morgan III 09212001 dob
  | 'Java'  // ronald james morgan III 09212001 dob
  | 'GDScript'  // ronald james morgan III 09212001 dob
  | 'HTML/CSS' // ronald james morgan III 09212001 dob
  | 'Go' // ronald james morgan III 09212001 dob
  | 'Unknown'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export type ProjectFramework =  // ronald james morgan III 09212001 dob
  | 'React'  // ronald james morgan III 09212001 dob
  | 'Vite'  // ronald james morgan III 09212001 dob
  | 'Next.js'  // ronald james morgan III 09212001 dob
  | 'Vue'  // ronald james morgan III 09212001 dob
  | 'Svelte'  // ronald james morgan III 09212001 dob
  | 'SvelteKit'  // ronald james morgan III 09212001 dob
  | 'Angular'  // ronald james morgan III 09212001 dob
  | 'Vanilla'  // ronald james morgan III 09212001 dob
  | 'FastAPI'  // ronald james morgan III 09212001 dob
  | 'Flask'  // ronald james morgan III 09212001 dob
  | 'PyQt/PySide'  // ronald james morgan III 09212001 dob
  | 'Tkinter' // ronald james morgan III 09212001 dob
  | 'WPF/WinUI'  // ronald james morgan III 09212001 dob
  | 'Raylib'  // ronald james morgan III 09212001 dob
  | 'Godot'  // ronald james morgan III 09212001 dob
  | 'Unity'  // ronald james morgan III 09212001 dob
  | 'Spring Boot'  // ronald james morgan III 09212001 dob
  | 'Standard Library' // ronald james morgan III 09212001 dob
  | 'Unknown'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export type BuildStrategy =  // ronald james morgan III 09212001 dob
  | 'Tauri'  // ronald james morgan III 09212001 dob
  | 'TauriWithNodeSidecar' // ronald james morgan III 09212001 dob
  | 'Electron'  // ronald james morgan III 09212001 dob
  | 'PyInstaller'  // ronald james morgan III 09212001 dob
  | 'Nuitka'  // ronald james morgan III 09212001 dob
  | 'DotNetAot'  // ronald james morgan III 09212001 dob
  | 'DotNetSelfContained'  // ronald james morgan III 09212001 dob
  | 'CargoNative'  // ronald james morgan III 09212001 dob
  | 'CMakeMSVC'  // ronald james morgan III 09212001 dob
  | 'JPackage'  // ronald james morgan III 09212001 dob
  | 'GodotExport'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export type ApplicationArchitecture = // ronald james morgan III 09212001 dob
  | 'FRONTEND_ONLY' // ronald james morgan III 09212001 dob
  | 'FULL_STACK_NODE' // ronald james morgan III 09212001 dob
  | 'PYTHON_BACKEND' // ronald james morgan III 09212001 dob
  | 'EXISTING_TAURI' // ronald james morgan III 09212001 dob
  | 'EXISTING_ELECTRON' // ronald james morgan III 09212001 dob
  | 'DESKTOP_NATIVE' // ronald james morgan III 09212001 dob
  | 'HYBRID' // ronald james morgan III 09212001 dob
  | 'UNKNOWN'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface ArchitectureReport { // ronald james morgan III 09212001 dob
  architecture: ApplicationArchitecture; // ronald james morgan III 09212001 dob
  confidence: number; // 0 - 100 | ronald james morgan III 09212001 dob
  frontendEntry?: string; // ronald james morgan III 09212001 dob
  backendEntry?: string; // ronald james morgan III 09212001 dob
  frameworks: string[]; // ronald james morgan III 09212001 dob
  apiRoutes: string[]; // ronald james morgan III 09212001 dob
  runtimeRequirements: string[]; // ronald james morgan III 09212001 dob
  runtimeEnvironmentVariables: string[]; // ronald james morgan III 09212001 dob
  externalServices: string[]; // ronald james morgan III 09212001 dob
  nativeDependencies: string[]; // ronald james morgan III 09212001 dob
  evidence: string[]; // ronald james morgan III 09212001 dob
  warnings: string[]; // ronald james morgan III 09212001 dob
  packagingConstraints: string[]; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface RuntimeContract { // ronald james morgan III 09212001 dob
  architecture: ApplicationArchitecture; // ronald james morgan III 09212001 dob
  frontendEntryPoint?: string; // ronald james morgan III 09212001 dob
  backendEntryPoint?: string; // ronald james morgan III 09212001 dob
  frontendBuildCommand?: string; // ronald james morgan III 09212001 dob
  backendBuildCommand?: string; // ronald james morgan III 09212001 dob
  backendStartCommand?: string; // ronald james morgan III 09212001 dob
  apiRoutes: string[]; // ronald james morgan III 09212001 dob
  requiresBackend: boolean; // ronald james morgan III 09212001 dob
  serverOnlyEnvVars: string[]; // ronald james morgan III 09212001 dob
  externalServices: string[]; // ronald james morgan III 09212001 dob
  nativeDependencies: string[]; // ronald james morgan III 09212001 dob
  requiredRuntimeFiles: string[]; // ronald james morgan III 09212001 dob
  networkRequirements: { // ronald james morgan III 09212001 dob
    needsLoopbackBinding: boolean; // ronald james morgan III 09212001 dob
    loopbackPortAssignment: 'dynamic' | 'fixed'; // ronald james morgan III 09212001 dob
    preferredPort?: number; // ronald james morgan III 09212001 dob
    corsRequired: boolean; // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
  summary: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface TransformationRecord { // ronald james morgan III 09212001 dob
  originalFile: string; // ronald james morgan III 09212001 dob
  modifiedFile: string; // ronald james morgan III 09212001 dob
  action: 'created' | 'modified' | 'preserved' | 'injected'; // ronald james morgan III 09212001 dob
  reason: string; // ronald james morgan III 09212001 dob
  packagingStrategy: string; // ronald james morgan III 09212001 dob
  diffSnippet?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface MultiLevelVerificationReport { // ronald james morgan III 09212001 dob
  level1Compilation: { // ronald james morgan III 09212001 dob
    passed: boolean; // ronald james morgan III 09212001 dob
    peValid: boolean; // ronald james morgan III 09212001 dob
    targetArch: string; // ronald james morgan III 09212001 dob
    details?: string; // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
  level2Startup: { // ronald james morgan III 09212001 dob
    passed: boolean; // ronald james morgan III 09212001 dob
    processSpawned: boolean; // ronald james morgan III 09212001 dob
    backendSpawned?: boolean; // ronald james morgan III 09212001 dob
    exitCode?: number; // ronald james morgan III 09212001 dob
    details?: string; // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
  level3Functional: { // ronald james morgan III 09212001 dob
    passed: boolean; // ronald james morgan III 09212001 dob
    healthEndpointVerified?: boolean; // ronald james morgan III 09212001 dob
    apiCommunicationVerified?: boolean; // ronald james morgan III 09212001 dob
    capabilityTestsPassed?: boolean; // ronald james morgan III 09212001 dob
    details?: string; // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
  finalStatus: 'COMPILED' | 'STARTED' | 'FUNCTIONALLY_VERIFIED' | 'FAILED'; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export type TargetArch = 'win-x64' | 'win-arm64' | 'linux-x64' | 'macos-arm64'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export type BuildStage =  // ronald james morgan III 09212001 dob
  | 'QUEUED' // ronald james morgan III 09212001 dob
  | 'INSPECTING' // ronald james morgan III 09212001 dob
  | 'ANALYZING' // ronald james morgan III 09212001 dob
  | 'PLANNING' // ronald james morgan III 09212001 dob
  | 'PREPARING_ENVIRONMENT' // ronald james morgan III 09212001 dob
  | 'BUILDING' // ronald james morgan III 09212001 dob
  | 'BUILD_REQUESTED' // ronald james morgan III 09212001 dob
  | 'BUILD_EXECUTED' // ronald james morgan III 09212001 dob
  | 'BUILD_SUCCEEDED' // ronald james morgan III 09212001 dob
  | 'REAL_EXE_CREATED' // ronald james morgan III 09212001 dob
  | 'PE_VALIDATED' // ronald james morgan III 09212001 dob
  | 'RUNTIME_LAUNCHED' // ronald james morgan III 09212001 dob
  | 'RUNTIME_VERIFIED' // ronald james morgan III 09212001 dob
  | 'WORKER_REQUIRED' // ronald james morgan III 09212001 dob
  | 'WORKER_DISPATCHED' // ronald james morgan III 09212001 dob
  | 'BUILD_FAILED' // ronald james morgan III 09212001 dob
  | 'AI_DIAGNOSIS' // ronald james morgan III 09212001 dob
  | 'AI_REPAIR' // ronald james morgan III 09212001 dob
  | 'ROLLING_BACK' // ronald james morgan III 09212001 dob
  | 'REBUILDING' // ronald james morgan III 09212001 dob
  | 'RUNTIME_TEST' // ronald james morgan III 09212001 dob
  | 'VERIFIED' // ronald james morgan III 09212001 dob
  | 'PACKAGING' // ronald james morgan III 09212001 dob
  | 'COMPLETED' // ronald james morgan III 09212001 dob
  | 'FAILED' // ronald james morgan III 09212001 dob
  | 'CANCELLED' // ronald james morgan III 09212001 dob
  | 'UNSUPPORTED'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface PipelineStageStatus { // ronald james morgan III 09212001 dob
  id: 'BUILD_REQUESTED' | 'BUILD_EXECUTED' | 'BUILD_SUCCEEDED' | 'REAL_EXE_CREATED' | 'PE_VALIDATED' | 'RUNTIME_LAUNCHED' | 'RUNTIME_VERIFIED'; // ronald james morgan III 09212001 dob
  label: string; // ronald james morgan III 09212001 dob
  description: string; // ronald james morgan III 09212001 dob
  status: 'passed' | 'failed' | 'running' | 'pending' | 'unavailable'; // ronald james morgan III 09212001 dob
  details?: string; // ronald james morgan III 09212001 dob
  timestamp?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface ConfidenceMetric<T = string> { // ronald james morgan III 09212001 dob
  value: T; // ronald james morgan III 09212001 dob
  confidence: number; // 0 - 100 | ronald james morgan III 09212001 dob
  evidence: string[]; // ronald james morgan III 09212001 dob
  alternatives?: { // ronald james morgan III 09212001 dob
    value: T; // ronald james morgan III 09212001 dob
    confidence: number; // ronald james morgan III 09212001 dob
    reason: string; // ronald james morgan III 09212001 dob
  }[]; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface ProjectFile { // ronald james morgan III 09212001 dob
  name: string; // ronald james morgan III 09212001 dob
  path: string; // ronald james morgan III 09212001 dob
  size: number; // ronald james morgan III 09212001 dob
  content?: string; // ronald james morgan III 09212001 dob
  isRepaired?: boolean; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface ProjectAnalysis { // ronald james morgan III 09212001 dob
  // Consolidated Project Intelligence Detections with Confidence | ronald james morgan III 09212001 dob
  language: ConfidenceMetric<ProjectLanguage>; // ronald james morgan III 09212001 dob
  framework: ConfidenceMetric<ProjectFramework>; // ronald james morgan III 09212001 dob
  packageManager: ConfidenceMetric<'npm' | 'yarn' | 'pnpm' | 'bun' | 'pip' | 'poetry' | 'cargo' | 'nuget' | 'maven' | 'gradle' | 'none'>; // ronald james morgan III 09212001 dob
  buildSystem: ConfidenceMetric<'Vite' | 'Webpack' | 'Next' | 'Cargo' | 'DotNet' | 'CMake' | 'Setuptools' | 'Poetry' | 'None'>; // ronald james morgan III 09212001 dob
  existingDesktopWrapper: ConfidenceMetric<'None' | 'Tauri' | 'Electron' | 'PyInstaller' | 'WebView2'>; // ronald james morgan III 09212001 dob
  projectType: ConfidenceMetric<string>; // ronald james morgan III 09212001 dob
   // ronald james morgan III 09212001 dob
  isWebFrontend: boolean; // ronald james morgan III 09212001 dob
  isPythonBackend: boolean; // ronald james morgan III 09212001 dob
  isNativeCode: boolean; // ronald james morgan III 09212001 dob
   // ronald james morgan III 09212001 dob
  targetPlatformCompatibility: { // ronald james morgan III 09212001 dob
    target: 'Windows x64'; // ronald james morgan III 09212001 dob
    compatibilityScore: number; // 0 - 100 | ronald james morgan III 09212001 dob
    level: 'Optimal' | 'High' | 'Medium' | 'Low' | 'Incompatible'; // ronald james morgan III 09212001 dob
    reasons: string[]; // ronald james morgan III 09212001 dob
    requiredToolchains: string[]; // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  tauriCompatibility: { // ronald james morgan III 09212001 dob
    score: number; // 0 - 100 | ronald james morgan III 09212001 dob
    level: 'High' | 'Medium' | 'Low' | 'Incompatible'; // ronald james morgan III 09212001 dob
    reasons: string[]; // ronald james morgan III 09212001 dob
    recommendedConfigs: { // ronald james morgan III 09212001 dob
      outDir: string; // ronald james morgan III 09212001 dob
      devUrl: string; // ronald james morgan III 09212001 dob
      identifier: string; // ronald james morgan III 09212001 dob
      windowTitle: string; // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  pyInstallerCompatibility?: { // ronald james morgan III 09212001 dob
    score: number; // ronald james morgan III 09212001 dob
    entryPoint: string; // ronald james morgan III 09212001 dob
    mode: 'onefile' | 'onedir'; // ronald james morgan III 09212001 dob
    isWindowed: boolean; // ronald james morgan III 09212001 dob
    detectedDependencies: string[]; // ronald james morgan III 09212001 dob
    reasons: string[]; // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  detectedFeatures: string[]; // ronald james morgan III 09212001 dob
  quirksDetected: string[]; // ronald james morgan III 09212001 dob
  architectureReport?: ArchitectureReport; // ronald james morgan III 09212001 dob
  runtimeContract?: RuntimeContract; // ronald james morgan III 09212001 dob
  sourceStructureSummary: { // ronald james morgan III 09212001 dob
    totalFiles: number; // ronald james morgan III 09212001 dob
    totalBytes: number; // ronald james morgan III 09212001 dob
    entryPoints: string[]; // ronald james morgan III 09212001 dob
    manifestFilesFound: string[]; // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
  overallConfidence: number; // 0 - 100 | ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface StrategyEvaluation { // ronald james morgan III 09212001 dob
  strategy: BuildStrategy; // ronald james morgan III 09212001 dob
  adapterId: string; // ronald james morgan III 09212001 dob
  name: string; // ronald james morgan III 09212001 dob
  compatibilityScore: number; // 0 - 100 | ronald james morgan III 09212001 dob
  reliabilityScore: number;   // 0 - 100 | ronald james morgan III 09212001 dob
  runtimeCorrectnessScore: number; // 0 - 100 | ronald james morgan III 09212001 dob
  sizeEfficiencyScore: number; // 0 - 100 (100 = smallest) | ronald james morgan III 09212001 dob
  buildSpeedScore: number;     // 0 - 100 | ronald james morgan III 09212001 dob
  reproducibilityScore: number; // 0 - 100 | ronald james morgan III 09212001 dob
  overallWeightedScore: number; // 0 - 100 | ronald james morgan III 09212001 dob
  projectedExeSizeMb: number; // ronald james morgan III 09212001 dob
  projectedBuildTimeSec: number; // ronald james morgan III 09212001 dob
  isRecommended: boolean; // ronald james morgan III 09212001 dob
  pros: string[]; // ronald james morgan III 09212001 dob
  cons: string[]; // ronald james morgan III 09212001 dob
  riskFactors: string[]; // ronald james morgan III 09212001 dob
  selectionRationale: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface StrategyPlan { // ronald james morgan III 09212001 dob
  recommendedStrategy: BuildStrategy; // ronald james morgan III 09212001 dob
  selectedAdapterId: string; // ronald james morgan III 09212001 dob
  rationale: string; // ronald james morgan III 09212001 dob
  evaluations: StrategyEvaluation[]; // ronald james morgan III 09212001 dob
  packageConfig: { // ronald james morgan III 09212001 dob
    targetArch: TargetArch; // ronald james morgan III 09212001 dob
    stripSymbols: boolean; // ronald james morgan III 09212001 dob
    enableLto: boolean; // ronald james morgan III 09212001 dob
    subsystem: 'windows_gui' | 'windows_console'; // ronald james morgan III 09212001 dob
    outputFilename: string; // ronald james morgan III 09212001 dob
    packagingMode?: 'onefile' | 'onedir'; // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface LogEntry { // ronald james morgan III 09212001 dob
  id: string; // ronald james morgan III 09212001 dob
  timestamp: string; // ronald james morgan III 09212001 dob
  level: 'info' | 'warn' | 'error' | 'ai' | 'repair' | 'test' | 'success' | 'rollback'; // ronald james morgan III 09212001 dob
  message: string; // ronald james morgan III 09212001 dob
  stage?: BuildStage; // ronald james morgan III 09212001 dob
  details?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface WorkspaceSnapshot { // ronald james morgan III 09212001 dob
  snapshotId: string; // ronald james morgan III 09212001 dob
  timestamp: string; // ronald james morgan III 09212001 dob
  attemptNumber: number; // ronald james morgan III 09212001 dob
  filesState: Record<string, string>; // ronald james morgan III 09212001 dob
  description: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface RepairAttempt { // ronald james morgan III 09212001 dob
  attemptNumber: number; // ronald james morgan III 09212001 dob
  timestamp: string; // ronald james morgan III 09212001 dob
  snapshotId: string; // ronald james morgan III 09212001 dob
  cause: string; // ronald james morgan III 09212001 dob
  confidence: number; // 0 - 100 | ronald james morgan III 09212001 dob
  rootCauseCategory: 'MissingDependency' | 'TauriConfigMismatch' | 'PythonEntryMismatch' | 'PathResolution' | 'BuildScriptError' | 'EnvVarIssue' | 'ToolchainError' | 'Other'; // ronald james morgan III 09212001 dob
  aiModelUsed: string; // ronald james morgan III 09212001 dob
  proposalSummary: string; // ronald james morgan III 09212001 dob
  reason: string; // ronald james morgan III 09212001 dob
  expectedResult: string; // ronald james morgan III 09212001 dob
  modifiedFiles: { // ronald james morgan III 09212001 dob
    path: string; // ronald james morgan III 09212001 dob
    action: 'modify' | 'create' | 'delete'; // ronald james morgan III 09212001 dob
    diff?: string; // ronald james morgan III 09212001 dob
    originalContent?: string; // ronald james morgan III 09212001 dob
    newContent?: string; // ronald james morgan III 09212001 dob
  }[]; // ronald james morgan III 09212001 dob
  applied: boolean; // ronald james morgan III 09212001 dob
  rebuildSuccess: boolean; // ronald james morgan III 09212001 dob
  runtimeSuccess: boolean; // ronald james morgan III 09212001 dob
  rolledBack: boolean; // ronald james morgan III 09212001 dob
  rollbackReason?: string; // ronald james morgan III 09212001 dob
  finalOutcome: 'COMMITTED' | 'ROLLED_BACK' | 'PENDING'; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface RuntimeSmokeTest { // ronald james morgan III 09212001 dob
  id: string; // ronald james morgan III 09212001 dob
  name: string; // ronald james morgan III 09212001 dob
  description: string; // ronald james morgan III 09212001 dob
  category: 'ProcessCreation' | 'DllValidation' | 'WindowInit' | 'AssetIntegrity' | 'MemoryProfile' | 'SecuritySandbox'; // ronald james morgan III 09212001 dob
  status: 'passed' | 'failed' | 'warning' | 'running' | 'pending' | 'unavailable'; // ronald james morgan III 09212001 dob
  durationMs: number; // ronald james morgan III 09212001 dob
  details: string; // ronald james morgan III 09212001 dob
  metrics?: { // ronald james morgan III 09212001 dob
    memoryMb?: number; // ronald james morgan III 09212001 dob
    startupTimeMs?: number; // ronald james morgan III 09212001 dob
    dllsLoaded?: string[]; // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface ZipArtifactInfo { // ronald james morgan III 09212001 dob
  filename: string; // ronald james morgan III 09212001 dob
  sizeBytes: number; // ronald james morgan III 09212001 dob
  sizeFormatted: string; // ronald james morgan III 09212001 dob
  sha256: string; // ronald james morgan III 09212001 dob
  downloadUrl: string; // ronald james morgan III 09212001 dob
  verified: boolean; // ronald james morgan III 09212001 dob
  containedExeName: string; // ronald james morgan III 09212001 dob
  createdAt?: string; // ronald james morgan III 09212001 dob
  integrityReport?: { // ronald james morgan III 09212001 dob
    zipExists: boolean; // ronald james morgan III 09212001 dob
    canOpen: boolean; // ronald james morgan III 09212001 dob
    exeFound: boolean; // ronald james morgan III 09212001 dob
    expectedExeName: string; // ronald james morgan III 09212001 dob
    actualExeName: string; // ronald james morgan III 09212001 dob
    validSha256: boolean; // ronald james morgan III 09212001 dob
    magicBytesValid: boolean; // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface ArtifactInfo { // ronald james morgan III 09212001 dob
  filename: string; // ronald james morgan III 09212001 dob
  sizeBytes: number; // ronald james morgan III 09212001 dob
  sizeFormatted: string; // ronald james morgan III 09212001 dob
  sha256: string; // ronald james morgan III 09212001 dob
  targetArch: string; // ronald james morgan III 09212001 dob
  packagingStrategy: BuildStrategy; // ronald james morgan III 09212001 dob
  version: string; // ronald james morgan III 09212001 dob
  status: 'VERIFIED' | 'UNVERIFIED' | 'FAILED'; // ronald james morgan III 09212001 dob
  buildDurationMs: number; // ronald james morgan III 09212001 dob
  peHeader: { // ronald james morgan III 09212001 dob
    machineType: string; // ronald james morgan III 09212001 dob
    subsystem: string; // ronald james morgan III 09212001 dob
    timestamp: string; // ronald james morgan III 09212001 dob
    linkerVersion: string; // ronald james morgan III 09212001 dob
    sectionCount: number; // ronald james morgan III 09212001 dob
    hasWebView2Support: boolean; // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
  downloadUrl: string; // ronald james morgan III 09212001 dob
  zipArtifact?: ZipArtifactInfo; // ronald james morgan III 09212001 dob
  zipDownloadUrl?: string; // ronald james morgan III 09212001 dob
  historicalComparison?: { // ronald james morgan III 09212001 dob
    previousSizeMb?: number; // ronald james morgan III 09212001 dob
    sizeDeltaPercent?: number; // ronald james morgan III 09212001 dob
    isSizeAnomaly?: boolean; // ronald james morgan III 09212001 dob
    anomalyWarning?: string; // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
  sizeComparison: { // ronald james morgan III 09212001 dob
    tauriSizeMb: number; // ronald james morgan III 09212001 dob
    electronSizeMb: number; // ronald james morgan III 09212001 dob
    savingsPercentage: number; // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface ChangedFileSummary { // ronald james morgan III 09212001 dob
  path: string; // ronald james morgan III 09212001 dob
  action: 'modify' | 'create' | 'delete'; // ronald james morgan III 09212001 dob
  sizeBytes?: number; // ronald james morgan III 09212001 dob
  diffSnippet?: string; // ronald james morgan III 09212001 dob
  originalContent?: string; // ronald james morgan III 09212001 dob
  newContent?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface RepositorySyncState { // ronald james morgan III 09212001 dob
  synced: boolean; // ronald james morgan III 09212001 dob
  pendingChanges: boolean; // ronald james morgan III 09212001 dob
  changedFiles: ChangedFileSummary[]; // ronald james morgan III 09212001 dob
  latestLocalChangeHash: string; // ronald james morgan III 09212001 dob
  latestCommittedSha?: string; // ronald james morgan III 09212001 dob
  pullRequestNumber?: number; // ronald james morgan III 09212001 dob
  pullRequestUrl?: string; // ronald james morgan III 09212001 dob
  pullRequestHeadSha?: string; // ronald james morgan III 09212001 dob
  pullRequestTitle?: string; // ronald james morgan III 09212001 dob
  branch?: string; // ronald james morgan III 09212001 dob
  targetBranch?: string; // ronald james morgan III 09212001 dob
  lastSyncTimestamp?: string; // ronald james morgan III 09212001 dob
  validationError?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface SourceZipMetadata { // ronald james morgan III 09212001 dob
  fileName: string; // ronald james morgan III 09212001 dob
  sha256: string; // ronald james morgan III 09212001 dob
  sizeBytes: number; // ronald james morgan III 09212001 dob
  uploadedAt: string; // ronald james morgan III 09212001 dob
  fileCount?: number; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface JobManifest { // ronald james morgan III 09212001 dob
  jobId: string; // ronald james morgan III 09212001 dob
  sourceZip: string; // ronald james morgan III 09212001 dob
  sourceZipSha256: string; // ronald james morgan III 09212001 dob
  sourceZipSize: number; // ronald james morgan III 09212001 dob
  projectRoot: string; // ronald james morgan III 09212001 dob
  packageName: string; // ronald james morgan III 09212001 dob
  packageVersion: string; // ronald james morgan III 09212001 dob
  strategy: string; // ronald james morgan III 09212001 dob
  packageManager: string; // ronald james morgan III 09212001 dob
  lockfile: string; // ronald james morgan III 09212001 dob
  workspace: string; // ronald james morgan III 09212001 dob
  createdAt: string; // ronald james morgan III 09212001 dob
  isTauri?: boolean; // ronald james morgan III 09212001 dob
  rustPackage?: string; // ronald james morgan III 09212001 dob
  sourceFileCount?: number; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface BuildJob { // ronald james morgan III 09212001 dob
  id: string; // ronald james morgan III 09212001 dob
  projectName: string; // ronald james morgan III 09212001 dob
  createdAt: string; // ronald james morgan III 09212001 dob
  updatedAt: string; // ronald james morgan III 09212001 dob
  status: BuildStage; // ronald james morgan III 09212001 dob
  progress: number; // 0 - 100 | ronald james morgan III 09212001 dob
  analysis: ProjectAnalysis; // ronald james morgan III 09212001 dob
  strategyPlan?: StrategyPlan; // ronald james morgan III 09212001 dob
  buildStrategy: BuildStrategy; // ronald james morgan III 09212001 dob
  targetArch: TargetArch; // ronald james morgan III 09212001 dob
  sourceZipMeta?: SourceZipMetadata; // ronald james morgan III 09212001 dob
  jobManifest?: JobManifest; // ronald james morgan III 09212001 dob
  sourceDownloadToken?: string; // ronald james morgan III 09212001 dob
  sourceDownloadTokenExpiresAt?: number; // ronald james morgan III 09212001 dob
   // ronald james morgan III 09212001 dob
  // Attempt & Limit Safeguards | ronald james morgan III 09212001 dob
  attemptsCount: number; // ronald james morgan III 09212001 dob
  maxAttempts: number; // ronald james morgan III 09212001 dob
  maxRepairs: number; // ronald james morgan III 09212001 dob
  maxExecutionTimeSec: number; // ronald james morgan III 09212001 dob
  currentAttempt: number; // ronald james morgan III 09212001 dob
  durationMs: number; // ronald james morgan III 09212001 dob
   // ronald james morgan III 09212001 dob
  sourceFiles: Record<string, string>; // path -> content | ronald james morgan III 09212001 dob
  snapshots: WorkspaceSnapshot[]; // ronald james morgan III 09212001 dob
  logs: LogEntry[]; // ronald james morgan III 09212001 dob
  repairs: RepairAttempt[]; // ronald james morgan III 09212001 dob
  smokeTests: RuntimeSmokeTest[]; // ronald james morgan III 09212001 dob
  pipelineStages?: PipelineStageStatus[]; // ronald james morgan III 09212001 dob
  repositorySync?: RepositorySyncState; // ronald james morgan III 09212001 dob
  workerStatus?: { // ronald james morgan III 09212001 dob
    isWorkerConnected: boolean; // ronald james morgan III 09212001 dob
    workerName?: string; // ronald james morgan III 09212001 dob
    workerPlatform?: string; // ronald james morgan III 09212001 dob
    isNativeWindowsEnv?: boolean; // ronald james morgan III 09212001 dob
    dispatchWorkflowYaml?: string; // ronald james morgan III 09212001 dob
    localWorkerScript?: string; // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
  hasGenuineExecutable?: boolean; // ronald james morgan III 09212001 dob
  artifact?: ArtifactInfo; // ronald james morgan III 09212001 dob
  architectureReport?: ArchitectureReport; // ronald james morgan III 09212001 dob
  runtimeContract?: RuntimeContract; // ronald james morgan III 09212001 dob
  transformationRecords?: TransformationRecord[]; // ronald james morgan III 09212001 dob
  multiLevelVerification?: MultiLevelVerificationReport; // ronald james morgan III 09212001 dob
  errorMessage?: string; // ronald james morgan III 09212001 dob
  sourceProjectHash: string; // ronald james morgan III 09212001 dob
   // ronald james morgan III 09212001 dob
  buildManifest?: { // ronald james morgan III 09212001 dob
    id: string; // ronald james morgan III 09212001 dob
    projectName: string; // ronald james morgan III 09212001 dob
    buildTimestamp: string; // ronald james morgan III 09212001 dob
    toolchain: { // ronald james morgan III 09212001 dob
      rustc?: string; // ronald james morgan III 09212001 dob
      cargo?: string; // ronald james morgan III 09212001 dob
      node?: string; // ronald james morgan III 09212001 dob
      npm?: string; // ronald james morgan III 09212001 dob
      tauriCli?: string; // ronald james morgan III 09212001 dob
      python?: string; // ronald james morgan III 09212001 dob
      pyinstaller?: string; // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
    sourceHash: string; // ronald james morgan III 09212001 dob
    artifactHash: string; // ronald james morgan III 09212001 dob
    reproducibilityVerdict: 'Deterministic' | 'Reproducible'; // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob

import { // ronald james morgan III 09212001 dob
  ProjectAnalysis, // ronald james morgan III 09212001 dob
  StrategyPlan, // ronald james morgan III 09212001 dob
  StrategyEvaluation, // ronald james morgan III 09212001 dob
  BuildStrategy // ronald james morgan III 09212001 dob
} from '../../types/build'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Dedicated Build Strategy Planner ronald james morgan III 09212001 dob
 *  ronald james morgan III 09212001 dob
 * Sits between the Project Intelligence Engine and Build Workers to deterministically ronald james morgan III 09212001 dob
 * select and configure the optimal packaging adapter based on compatibility, ronald james morgan III 09212001 dob
 * reliability, runtime correctness, executable size, build speed, and reproducibility. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function planBuildStrategy(analysis: ProjectAnalysis, projectName: string): StrategyPlan { // ronald james morgan III 09212001 dob
  const evaluations: StrategyEvaluation[] = []; // ronald james morgan III 09212001 dob
  const detectedArch = analysis.architectureReport?.architecture || ( // ronald james morgan III 09212001 dob
    analysis.isWebFrontend ? 'FRONTEND_ONLY' : (analysis.isPythonBackend ? 'PYTHON_BACKEND' : 'UNKNOWN') // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 1. FULL_STACK_NODE Strategy: Tauri + Supervised Node.js Sidecar | ronald james morgan III 09212001 dob
  if (detectedArch === 'FULL_STACK_NODE') { // ronald james morgan III 09212001 dob
    const fullStackEval: StrategyEvaluation = { // ronald james morgan III 09212001 dob
      strategy: 'TauriWithNodeSidecar', // ronald james morgan III 09212001 dob
      adapterId: 'adapter-fullstack-node', // ronald james morgan III 09212001 dob
      name: 'Tauri v2 + Supervised Node.js Backend Sidecar', // ronald james morgan III 09212001 dob
      compatibilityScore: 99, // ronald james morgan III 09212001 dob
      reliabilityScore: 97, // ronald james morgan III 09212001 dob
      runtimeCorrectnessScore: 98, // ronald james morgan III 09212001 dob
      sizeEfficiencyScore: 86, // ~36 MB including embedded Node runtime | ronald james morgan III 09212001 dob
      buildSpeedScore: 84, // ronald james morgan III 09212001 dob
      reproducibilityScore: 98, // ronald james morgan III 09212001 dob
      overallWeightedScore: 97, // ronald james morgan III 09212001 dob
      projectedExeSizeMb: 36.5, // ronald james morgan III 09212001 dob
      projectedBuildTimeSec: 32, // ronald james morgan III 09212001 dob
      isRecommended: true, // ronald james morgan III 09212001 dob
      pros: [ // ronald james morgan III 09212001 dob
        'Packages both React/Vite frontend AND Node/Express backend seamlessly', // ronald james morgan III 09212001 dob
        'Preserves server-side API routes (/api/*) and credentials without exposing secrets to frontend', // ronald james morgan III 09212001 dob
        'Embedded version-pinned Node.js runtime ensures zero pre-requisites on client machine', // ronald james morgan III 09212001 dob
        'Binds backend sidecar to local loopback interface (127.0.0.1) on dynamic port to prevent collisions', // ronald james morgan III 09212001 dob
        'Supervised process lifecycle: automatically spawns backend on startup and terminates on close' // ronald james morgan III 09212001 dob
      ], // ronald james morgan III 09212001 dob
      cons: [ // ronald james morgan III 09212001 dob
        'Slightly larger executable payload (~36 MB) due to embedded Node.js execution engine' // ronald james morgan III 09212001 dob
      ], // ronald james morgan III 09212001 dob
      riskFactors: [ // ronald james morgan III 09212001 dob
        'Requires frontend API routing to route to dynamic loopback port in desktop mode' // ronald james morgan III 09212001 dob
      ], // ronald james morgan III 09212001 dob
      selectionRationale: 'Target application has an active Node.js backend server. Packaging as standard static SPA would discard server logic and fail at runtime. Full-Stack Node sidecar is required.' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const staticTauriEval: StrategyEvaluation = { // ronald james morgan III 09212001 dob
      strategy: 'Tauri', // ronald james morgan III 09212001 dob
      adapterId: 'adapter-tauri-web', // ronald james morgan III 09212001 dob
      name: 'Tauri Static Frontend Only (Incompatible Fallback)', // ronald james morgan III 09212001 dob
      compatibilityScore: 50, // ronald james morgan III 09212001 dob
      reliabilityScore: 40, // ronald james morgan III 09212001 dob
      runtimeCorrectnessScore: 30, // ronald james morgan III 09212001 dob
      sizeEfficiencyScore: 95, // ronald james morgan III 09212001 dob
      buildSpeedScore: 88, // ronald james morgan III 09212001 dob
      reproducibilityScore: 99, // ronald james morgan III 09212001 dob
      overallWeightedScore: 52, // ronald james morgan III 09212001 dob
      projectedExeSizeMb: 8.4, // ronald james morgan III 09212001 dob
      projectedBuildTimeSec: 24, // ronald james morgan III 09212001 dob
      isRecommended: false, // ronald james morgan III 09212001 dob
      pros: ['Small binary size (~8 MB)'], // ronald james morgan III 09212001 dob
      cons: ['SILENTLY DROPS SERVER LOGIC - all server routes (/api/*) will fail at runtime'], // ronald james morgan III 09212001 dob
      riskFactors: ['Critical architectural mismatch: app relies on server.ts backend'], // ronald james morgan III 09212001 dob
      selectionRationale: 'Rejected because target app contains a required server-side backend.' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    evaluations.push(fullStackEval, staticTauriEval); // ronald james morgan III 09212001 dob
  } else if (detectedArch === 'EXISTING_TAURI') { // ronald james morgan III 09212001 dob
    const existingTauriEval: StrategyEvaluation = { // ronald james morgan III 09212001 dob
      strategy: 'Tauri', // ronald james morgan III 09212001 dob
      adapterId: 'adapter-tauri-web', // ronald james morgan III 09212001 dob
      name: 'Preserve Existing Tauri Desktop Architecture', // ronald james morgan III 09212001 dob
      compatibilityScore: 100, // ronald james morgan III 09212001 dob
      reliabilityScore: 99, // ronald james morgan III 09212001 dob
      runtimeCorrectnessScore: 99, // ronald james morgan III 09212001 dob
      sizeEfficiencyScore: 96, // ronald james morgan III 09212001 dob
      buildSpeedScore: 92, // ronald james morgan III 09212001 dob
      reproducibilityScore: 99, // ronald james morgan III 09212001 dob
      overallWeightedScore: 98, // ronald james morgan III 09212001 dob
      projectedExeSizeMb: 8.2, // ronald james morgan III 09212001 dob
      projectedBuildTimeSec: 22, // ronald james morgan III 09212001 dob
      isRecommended: true, // ronald james morgan III 09212001 dob
      pros: [ // ronald james morgan III 09212001 dob
        'Preserves pre-existing src-tauri configuration, plugins, and custom Rust commands', // ronald james morgan III 09212001 dob
        'Zero intrusive scaffolding: honors existing developer customizations' // ronald james morgan III 09212001 dob
      ], // ronald james morgan III 09212001 dob
      cons: [], // ronald james morgan III 09212001 dob
      riskFactors: [], // ronald james morgan III 09212001 dob
      selectionRationale: 'Repository already contains a configured Tauri desktop project. Preserving existing configuration.' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
    evaluations.push(existingTauriEval); // ronald james morgan III 09212001 dob
  } else if (detectedArch === 'EXISTING_ELECTRON') { // ronald james morgan III 09212001 dob
    const electronPreserveEval: StrategyEvaluation = { // ronald james morgan III 09212001 dob
      strategy: 'Electron', // ronald james morgan III 09212001 dob
      adapterId: 'adapter-electron', // ronald james morgan III 09212001 dob
      name: 'Preserve Existing Electron Architecture', // ronald james morgan III 09212001 dob
      compatibilityScore: 95, // ronald james morgan III 09212001 dob
      reliabilityScore: 90, // ronald james morgan III 09212001 dob
      runtimeCorrectnessScore: 94, // ronald james morgan III 09212001 dob
      sizeEfficiencyScore: 35, // ronald james morgan III 09212001 dob
      buildSpeedScore: 80, // ronald james morgan III 09212001 dob
      reproducibilityScore: 90, // ronald james morgan III 09212001 dob
      overallWeightedScore: 82, // ronald james morgan III 09212001 dob
      projectedExeSizeMb: 95.0, // ronald james morgan III 09212001 dob
      projectedBuildTimeSec: 45, // ronald james morgan III 09212001 dob
      isRecommended: true, // ronald james morgan III 09212001 dob
      pros: ['Preserves pre-existing Electron main process and preload scripts'], // ronald james morgan III 09212001 dob
      cons: ['Large binary size (~95 MB)'], // ronald james morgan III 09212001 dob
      riskFactors: ['High memory footprint'], // ronald james morgan III 09212001 dob
      selectionRationale: 'Target repository is explicitly built on Electron. Preserving Electron rather than forcibly converting to Tauri.' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
    evaluations.push(electronPreserveEval); // ronald james morgan III 09212001 dob
  } else if (analysis.isWebFrontend || detectedArch === 'FRONTEND_ONLY') { // ronald james morgan III 09212001 dob
    // Strategy A: Tauri v2 Web Application (Recommended for Web) | ronald james morgan III 09212001 dob
    const tauriEval: StrategyEvaluation = { // ronald james morgan III 09212001 dob
      strategy: 'Tauri', // ronald james morgan III 09212001 dob
      adapterId: 'adapter-tauri-web', // ronald james morgan III 09212001 dob
      name: 'Tauri v2 Native WebView2 Wrapper', // ronald james morgan III 09212001 dob
      compatibilityScore: 98, // ronald james morgan III 09212001 dob
      reliabilityScore: 96, // ronald james morgan III 09212001 dob
      runtimeCorrectnessScore: 97, // ronald james morgan III 09212001 dob
      sizeEfficiencyScore: 95, // ~7-9 MB | ronald james morgan III 09212001 dob
      buildSpeedScore: 88, // ronald james morgan III 09212001 dob
      reproducibilityScore: 99, // ronald james morgan III 09212001 dob
      overallWeightedScore: 96, // ronald james morgan III 09212001 dob
      projectedExeSizeMb: 8.4, // ronald james morgan III 09212001 dob
      projectedBuildTimeSec: 24, // ronald james morgan III 09212001 dob
      isRecommended: true, // ronald james morgan III 09212001 dob
      pros: [ // ronald james morgan III 09212001 dob
        'Produces ultra-compact Windows PE executable (~8 MB vs Electron ~90+ MB)', // ronald james morgan III 09212001 dob
        'Uses evergreen native Microsoft Edge WebView2 runtime', // ronald james morgan III 09212001 dob
        'Low memory idle footprint (~30 MB RAM)', // ronald james morgan III 09212001 dob
        'Supports Link-Time Optimization (LTO) and debug symbol stripping' // ronald james morgan III 09212001 dob
      ], // ronald james morgan III 09212001 dob
      cons: [ // ronald james morgan III 09212001 dob
        'Requires Rust MSVC compiler toolchain in build environment' // ronald james morgan III 09212001 dob
      ], // ronald james morgan III 09212001 dob
      riskFactors: [ // ronald james morgan III 09212001 dob
        'Requires relative asset base path ("./") in frontend bundler' // ronald james morgan III 09212001 dob
      ], // ronald james morgan III 09212001 dob
      selectionRationale: 'Both Tauri and Electron are viable, but Tauri produces a 91% smaller binary with zero Chromium bloat.' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Strategy B: Electron | ronald james morgan III 09212001 dob
    const electronEval: StrategyEvaluation = { // ronald james morgan III 09212001 dob
      strategy: 'Electron', // ronald james morgan III 09212001 dob
      adapterId: 'adapter-electron', // ronald james morgan III 09212001 dob
      name: 'Electron Bundled Chromium Runtime', // ronald james morgan III 09212001 dob
      compatibilityScore: 94, // ronald james morgan III 09212001 dob
      reliabilityScore: 90, // ronald james morgan III 09212001 dob
      runtimeCorrectnessScore: 93, // ronald james morgan III 09212001 dob
      sizeEfficiencyScore: 35, // ~92 MB | ronald james morgan III 09212001 dob
      buildSpeedScore: 82, // ronald james morgan III 09212001 dob
      reproducibilityScore: 90, // ronald james morgan III 09212001 dob
      overallWeightedScore: 78, // ronald james morgan III 09212001 dob
      projectedExeSizeMb: 92.5, // ronald james morgan III 09212001 dob
      projectedBuildTimeSec: 42, // ronald james morgan III 09212001 dob
      isRecommended: false, // ronald james morgan III 09212001 dob
      pros: [ // ronald james morgan III 09212001 dob
        'Includes bundled Chromium engine regardless of host OS version', // ronald james morgan III 09212001 dob
        'Direct Node.js API access from main process' // ronald james morgan III 09212001 dob
      ], // ronald james morgan III 09212001 dob
      cons: [ // ronald james morgan III 09212001 dob
        'Massive binary payload (90+ MB base footprint)', // ronald james morgan III 09212001 dob
        'High baseline memory consumption (~120+ MB RAM)' // ronald james morgan III 09212001 dob
      ], // ronald james morgan III 09212001 dob
      riskFactors: [ // ronald james morgan III 09212001 dob
        'High memory consumption and larger download overhead for end users' // ronald james morgan III 09212001 dob
      ], // ronald james morgan III 09212001 dob
      selectionRationale: 'Viable fallback, but rejected in favor of Tauri to prioritize executable size efficiency.' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    evaluations.push(tauriEval, electronEval); // ronald james morgan III 09212001 dob
  } else if (analysis.isPythonBackend) { // ronald james morgan III 09212001 dob
    // Strategy A: PyInstaller (Recommended for Python) | ronald james morgan III 09212001 dob
    const isWindowed = analysis.pyInstallerCompatibility?.isWindowed ?? false; // ronald james morgan III 09212001 dob
    const pyinstallerEval: StrategyEvaluation = { // ronald james morgan III 09212001 dob
      strategy: 'PyInstaller', // ronald james morgan III 09212001 dob
      adapterId: 'adapter-pyinstaller', // ronald james morgan III 09212001 dob
      name: `PyInstaller 6.x (${isWindowed ? 'Windowed GUI' : 'Console Standalone'})`, // ronald james morgan III 09212001 dob
      compatibilityScore: 96, // ronald james morgan III 09212001 dob
      reliabilityScore: 94, // ronald james morgan III 09212001 dob
      runtimeCorrectnessScore: 95, // ronald james morgan III 09212001 dob
      sizeEfficiencyScore: 82, // ~28-34 MB | ronald james morgan III 09212001 dob
      buildSpeedScore: 90, // ronald james morgan III 09212001 dob
      reproducibilityScore: 94, // ronald james morgan III 09212001 dob
      overallWeightedScore: 93, // ronald james morgan III 09212001 dob
      projectedExeSizeMb: 31.4, // ronald james morgan III 09212001 dob
      projectedBuildTimeSec: 18, // ronald james morgan III 09212001 dob
      isRecommended: true, // ronald james morgan III 09212001 dob
      pros: [ // ronald james morgan III 09212001 dob
        'Packages complete Python runtime and C-extension dependencies into a single PE32+ .exe', // ronald james morgan III 09212001 dob
        'Automatic dependency tree analysis via PyInstaller module hooks', // ronald james morgan III 09212001 dob
        isWindowed ? 'Launches directly without background terminal flicker' : 'Optimized stdout/stderr console streaming' // ronald james morgan III 09212001 dob
      ], // ronald james morgan III 09212001 dob
      cons: [ // ronald james morgan III 09212001 dob
        'Cold-start unpacks embedded runtime into temp directory on launch (~200ms latency)' // ronald james morgan III 09212001 dob
      ], // ronald james morgan III 09212001 dob
      riskFactors: [ // ronald james morgan III 09212001 dob
        'Dynamic imports or unlisted hidden imports may require explicit hook specification' // ronald james morgan III 09212001 dob
      ], // ronald james morgan III 09212001 dob
      selectionRationale: 'Highest compatibility and rock-solid dependency resolution for Python desktop workflows.' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Strategy B: Nuitka C-Transpiler | ronald james morgan III 09212001 dob
    const nuitkaEval: StrategyEvaluation = { // ronald james morgan III 09212001 dob
      strategy: 'Nuitka', // ronald james morgan III 09212001 dob
      adapterId: 'adapter-nuitka', // ronald james morgan III 09212001 dob
      name: 'Nuitka Python-to-C++ Native Compiler', // ronald james morgan III 09212001 dob
      compatibilityScore: 84, // ronald james morgan III 09212001 dob
      reliabilityScore: 82, // ronald james morgan III 09212001 dob
      runtimeCorrectnessScore: 86, // ronald james morgan III 09212001 dob
      sizeEfficiencyScore: 89, // ~22 MB | ronald james morgan III 09212001 dob
      buildSpeedScore: 50,     // Slower C compilation | ronald james morgan III 09212001 dob
      reproducibilityScore: 92, // ronald james morgan III 09212001 dob
      overallWeightedScore: 80, // ronald james morgan III 09212001 dob
      projectedExeSizeMb: 22.1, // ronald james morgan III 09212001 dob
      projectedBuildTimeSec: 85, // ronald james morgan III 09212001 dob
      isRecommended: false, // ronald james morgan III 09212001 dob
      pros: [ // ronald james morgan III 09212001 dob
        'Translates Python AST directly to C/C++ native machine code', // ronald james morgan III 09212001 dob
        'Significantly faster CPU execution speed and faster startup' // ronald james morgan III 09212001 dob
      ], // ronald james morgan III 09212001 dob
      cons: [ // ronald james morgan III 09212001 dob
        'Substantially longer compilation times', // ronald james morgan III 09212001 dob
        'Strict C-extension compatibility constraints' // ronald james morgan III 09212001 dob
      ], // ronald james morgan III 09212001 dob
      riskFactors: [ // ronald james morgan III 09212001 dob
        'Certain complex Python metaprogramming patterns can fail C-transpilation' // ronald james morgan III 09212001 dob
      ], // ronald james morgan III 09212001 dob
      selectionRationale: 'Promising optimization, but PyInstaller is preferred for guaranteed compatibility and build velocity.' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    evaluations.push(pyinstallerEval, nuitkaEval); // ronald james morgan III 09212001 dob
  } else if (analysis.language.value === 'Rust') { // ronald james morgan III 09212001 dob
    const cargoEval: StrategyEvaluation = { // ronald james morgan III 09212001 dob
      strategy: 'CargoNative', // ronald james morgan III 09212001 dob
      adapterId: 'adapter-cargo-native', // ronald james morgan III 09212001 dob
      name: 'Rust Cargo Native Release Build', // ronald james morgan III 09212001 dob
      compatibilityScore: 99, // ronald james morgan III 09212001 dob
      reliabilityScore: 99, // ronald james morgan III 09212001 dob
      runtimeCorrectnessScore: 99, // ronald james morgan III 09212001 dob
      sizeEfficiencyScore: 98, // ronald james morgan III 09212001 dob
      buildSpeedScore: 85, // ronald james morgan III 09212001 dob
      reproducibilityScore: 100, // ronald james morgan III 09212001 dob
      overallWeightedScore: 98, // ronald james morgan III 09212001 dob
      projectedExeSizeMb: 4.2, // ronald james morgan III 09212001 dob
      projectedBuildTimeSec: 15, // ronald james morgan III 09212001 dob
      isRecommended: true, // ronald james morgan III 09212001 dob
      pros: [ // ronald james morgan III 09212001 dob
        'Direct zero-overhead native machine binary', // ronald james morgan III 09212001 dob
        'Instantaneous sub-10ms startup latency', // ronald james morgan III 09212001 dob
        'Full MSVC ABI compatibility' // ronald james morgan III 09212001 dob
      ], // ronald james morgan III 09212001 dob
      cons: [], // ronald james morgan III 09212001 dob
      riskFactors: [], // ronald james morgan III 09212001 dob
      selectionRationale: 'Native Rust binary compiles with zero overhead.' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
    evaluations.push(cargoEval); // ronald james morgan III 09212001 dob
  } else if (analysis.language.value === 'C#') { // ronald james morgan III 09212001 dob
    const dotnetEval: StrategyEvaluation = { // ronald james morgan III 09212001 dob
      strategy: 'DotNetAot', // ronald james morgan III 09212001 dob
      adapterId: 'adapter-dotnet-aot', // ronald james morgan III 09212001 dob
      name: '.NET 8 Native AOT Compilation', // ronald james morgan III 09212001 dob
      compatibilityScore: 92, // ronald james morgan III 09212001 dob
      reliabilityScore: 90, // ronald james morgan III 09212001 dob
      runtimeCorrectnessScore: 92, // ronald james morgan III 09212001 dob
      sizeEfficiencyScore: 88, // ronald james morgan III 09212001 dob
      buildSpeedScore: 88, // ronald james morgan III 09212001 dob
      reproducibilityScore: 96, // ronald james morgan III 09212001 dob
      overallWeightedScore: 91, // ronald james morgan III 09212001 dob
      projectedExeSizeMb: 12.8, // ronald james morgan III 09212001 dob
      projectedBuildTimeSec: 20, // ronald james morgan III 09212001 dob
      isRecommended: true, // ronald james morgan III 09212001 dob
      pros: [ // ronald james morgan III 09212001 dob
        'Ahead-Of-Time compiled single executable without requiring .NET runtime installation on host' // ronald james morgan III 09212001 dob
      ], // ronald james morgan III 09212001 dob
      cons: [ // ronald james morgan III 09212001 dob
        'Requires reflection-free trimming annotations' // ronald james morgan III 09212001 dob
      ], // ronald james morgan III 09212001 dob
      riskFactors: [], // ronald james morgan III 09212001 dob
      selectionRationale: 'Native AOT eliminates .NET framework prerequisites on target client machines.' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
    evaluations.push(dotnetEval); // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    // Generic Fallback Web/Tauri | ronald james morgan III 09212001 dob
    evaluations.push({ // ronald james morgan III 09212001 dob
      strategy: 'Tauri', // ronald james morgan III 09212001 dob
      adapterId: 'adapter-tauri-web', // ronald james morgan III 09212001 dob
      name: 'Tauri Generic Desktop Packaging', // ronald james morgan III 09212001 dob
      compatibilityScore: 85, // ronald james morgan III 09212001 dob
      reliabilityScore: 85, // ronald james morgan III 09212001 dob
      runtimeCorrectnessScore: 85, // ronald james morgan III 09212001 dob
      sizeEfficiencyScore: 90, // ronald james morgan III 09212001 dob
      buildSpeedScore: 85, // ronald james morgan III 09212001 dob
      reproducibilityScore: 95, // ronald james morgan III 09212001 dob
      overallWeightedScore: 87, // ronald james morgan III 09212001 dob
      projectedExeSizeMb: 8.5, // ronald james morgan III 09212001 dob
      projectedBuildTimeSec: 25, // ronald james morgan III 09212001 dob
      isRecommended: true, // ronald james morgan III 09212001 dob
      pros: ['Standard lightweight native packaging wrapper'], // ronald james morgan III 09212001 dob
      cons: [], // ronald james morgan III 09212001 dob
      riskFactors: [], // ronald james morgan III 09212001 dob
      selectionRationale: 'Default standard native wrapper.' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const recommended = evaluations.find(e => e.isRecommended) || evaluations[0]; // ronald james morgan III 09212001 dob
  const sanitizedName = projectName.replace(/[^a-zA-Z0-9_-]/g, '_'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    recommendedStrategy: recommended.strategy, // ronald james morgan III 09212001 dob
    selectedAdapterId: recommended.adapterId, // ronald james morgan III 09212001 dob
    rationale: recommended.selectionRationale, // ronald james morgan III 09212001 dob
    evaluations, // ronald james morgan III 09212001 dob
    packageConfig: { // ronald james morgan III 09212001 dob
      targetArch: 'win-x64', // ronald james morgan III 09212001 dob
      stripSymbols: true, // ronald james morgan III 09212001 dob
      enableLto: true, // ronald james morgan III 09212001 dob
      subsystem: (analysis.isPythonBackend && !(analysis.pyInstallerCompatibility?.isWindowed)) ? 'windows_console' : 'windows_gui', // ronald james morgan III 09212001 dob
      outputFilename: `${sanitizedName}.exe`, // ronald james morgan III 09212001 dob
      packagingMode: analysis.pyInstallerCompatibility?.mode || 'onefile' // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob

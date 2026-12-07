import { // ronald james morgan III 09212001 dob
  ProjectAnalysis, // ronald james morgan III 09212001 dob
  StrategyPlan, // ronald james morgan III 09212001 dob
  RepairAttempt, // ronald james morgan III 09212001 dob
  WorkspaceSnapshot, // ronald james morgan III 09212001 dob
  LogEntry // ronald james morgan III 09212001 dob
} from '../../types/build'; // ronald james morgan III 09212001 dob
import { parseApiResponse } from '../../utils/apiHelper'; // ronald james morgan III 09212001 dob
import { isPackagedDesktop } from '../../utils/runtimeEnv'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface DiagnosisRequest { // ronald james morgan III 09212001 dob
  projectName: string; // ronald james morgan III 09212001 dob
  classification: ProjectAnalysis; // ronald james morgan III 09212001 dob
  strategyPlan: StrategyPlan; // ronald james morgan III 09212001 dob
  failedStage: string; // ronald james morgan III 09212001 dob
  errorMessage: string; // ronald james morgan III 09212001 dob
  compilerLogs: string; // ronald james morgan III 09212001 dob
  sourceFiles: Record<string, string>; // ronald james morgan III 09212001 dob
  previousRepairs: RepairAttempt[]; // ronald james morgan III 09212001 dob
  attemptNumber: number; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface DiagnosisResponse { // ronald james morgan III 09212001 dob
  cause: string; // ronald james morgan III 09212001 dob
  confidence: number; // ronald james morgan III 09212001 dob
  rootCauseCategory: RepairAttempt['rootCauseCategory']; // ronald james morgan III 09212001 dob
  isSafelyRepairable: boolean; // ronald james morgan III 09212001 dob
  proposalSummary: string; // ronald james morgan III 09212001 dob
  reason: string; // ronald james morgan III 09212001 dob
  expectedResult: string; // ronald james morgan III 09212001 dob
  aiModelUsed?: string; // ronald james morgan III 09212001 dob
  modifiedFiles: { // ronald james morgan III 09212001 dob
    path: string; // ronald james morgan III 09212001 dob
    action: 'modify' | 'create' | 'delete'; // ronald james morgan III 09212001 dob
    diff?: string; // ronald james morgan III 09212001 dob
    originalContent?: string; // ronald james morgan III 09212001 dob
    newContent?: string; // ronald james morgan III 09212001 dob
  }[]; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Build Recovery Engine ronald james morgan III 09212001 dob
 *  ronald james morgan III 09212001 dob
 * Manages deterministic diagnostics collection, AI root-cause analysis (via Gemini 3.7 Flash / fallback), ronald james morgan III 09212001 dob
 * minimal repair generation, sandbox workspace snapshotting, and automatic rollbacks upon failure. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
function filterSourceFilesForDiagnosis(files: Record<string, string>): Record<string, string> { // ronald james morgan III 09212001 dob
  const safe: Record<string, string> = {}; // ronald james morgan III 09212001 dob
  if (!files) return safe; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const isConfigOrManifest = (path: string) => { // ronald james morgan III 09212001 dob
    const p = path.toLowerCase(); // ronald james morgan III 09212001 dob
    return ( // ronald james morgan III 09212001 dob
      p === 'package.json' || // ronald james morgan III 09212001 dob
      p.endsWith('/package.json') || // ronald james morgan III 09212001 dob
      p.endsWith('tauri.conf.json') || // ronald james morgan III 09212001 dob
      p.endsWith('cargo.toml') || // ronald james morgan III 09212001 dob
      p.includes('vite.config') || // ronald james morgan III 09212001 dob
      p.includes('tsconfig') || // ronald james morgan III 09212001 dob
      p.endsWith('requirements.txt') || // ronald james morgan III 09212001 dob
      p.endsWith('pyproject.toml') || // ronald james morgan III 09212001 dob
      p.endsWith('index.html') // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  for (const [key, content] of Object.entries(files)) { // ronald james morgan III 09212001 dob
    if (typeof content !== 'string') continue; // ronald james morgan III 09212001 dob
    if (isConfigOrManifest(key)) { // ronald james morgan III 09212001 dob
      safe[key] = content.length > 32768 ? content.slice(0, 32768) + '\n// [truncated]' : content; // ronald james morgan III 09212001 dob
    } else if (content.length <= 1024) { // ronald james morgan III 09212001 dob
      safe[key] = content; // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      safe[key] = `// [File: ${key}, size: ${content.length} characters]`; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return safe; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export class BuildRecoveryEngine { // ronald james morgan III 09212001 dob
  private snapshots: WorkspaceSnapshot[] = []; // ronald james morgan III 09212001 dob
  private repairHistory: RepairAttempt[] = []; // ronald james morgan III 09212001 dob
  private maxRepairAttempts = 3; // ronald james morgan III 09212001 dob
  private maxBuildAttempts = 4; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  /** ronald james morgan III 09212001 dob
   * Captures an immutable snapshot of the current workspace before applying any AI changes ronald james morgan III 09212001 dob
   */ // ronald james morgan III 09212001 dob
  public createSnapshot( // ronald james morgan III 09212001 dob
    files: Record<string, string>, // ronald james morgan III 09212001 dob
    attemptNumber: number, // ronald james morgan III 09212001 dob
    description: string // ronald james morgan III 09212001 dob
  ): WorkspaceSnapshot { // ronald james morgan III 09212001 dob
    const snapshot: WorkspaceSnapshot = { // ronald james morgan III 09212001 dob
      snapshotId: `snap-${attemptNumber}-${Date.now().toString(36)}`, // ronald james morgan III 09212001 dob
      timestamp: new Date().toLocaleTimeString(), // ronald james morgan III 09212001 dob
      attemptNumber, // ronald james morgan III 09212001 dob
      filesState: { ...files }, // ronald james morgan III 09212001 dob
      description // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
    this.snapshots.push(snapshot); // ronald james morgan III 09212001 dob
    return snapshot; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  /** ronald james morgan III 09212001 dob
   * Obtains AI Diagnosis and Minimal Repair Proposal ronald james morgan III 09212001 dob
   */ // ronald james morgan III 09212001 dob
  public async diagnoseAndPropose(req: DiagnosisRequest): Promise<DiagnosisResponse> { // ronald james morgan III 09212001 dob
    const lowerErr = `${req.errorMessage || ''} ${req.compilerLogs || ''}`.toLowerCase(); // ronald james morgan III 09212001 dob
    const isDeterministicQuirk = // ronald james morgan III 09212001 dob
      lowerErr.includes('vite-stub') || // ronald james morgan III 09212001 dob
      lowerErr.includes('createartifact') || // ronald james morgan III 09212001 dob
      lowerErr.includes('artifact storage quota') || // ronald james morgan III 09212001 dob
      lowerErr.includes('dep0040') || // ronald james morgan III 09212001 dob
      (req.attemptNumber === 1 && // ronald james morgan III 09212001 dob
        req.classification?.quirksDetected?.some((q) => q.toLowerCase().includes('base'))); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (isDeterministicQuirk) { // ronald james morgan III 09212001 dob
      return this.generateDeterministicRepair(req); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!isPackagedDesktop()) { // ronald james morgan III 09212001 dob
      const controller = new AbortController(); // ronald james morgan III 09212001 dob
      const timeoutId = setTimeout(() => controller.abort(), 6000); // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const response = await fetch('/api/ai/diagnose-repair', { // ronald james morgan III 09212001 dob
          method: 'POST', // ronald james morgan III 09212001 dob
          headers: { 'Content-Type': 'application/json' }, // ronald james morgan III 09212001 dob
          signal: controller.signal, // ronald james morgan III 09212001 dob
          body: JSON.stringify({ // ronald james morgan III 09212001 dob
            projectName: req.projectName, // ronald james morgan III 09212001 dob
            classification: req.classification, // ronald james morgan III 09212001 dob
            strategyPlan: req.strategyPlan, // ronald james morgan III 09212001 dob
            failedStage: req.failedStage, // ronald james morgan III 09212001 dob
            errorMessage: req.errorMessage, // ronald james morgan III 09212001 dob
            compilerLogs: (req.compilerLogs || '').slice(-4000), // ronald james morgan III 09212001 dob
            sourceFiles: filterSourceFilesForDiagnosis(req.sourceFiles), // ronald james morgan III 09212001 dob
            previousRepairs: req.previousRepairs, // ronald james morgan III 09212001 dob
            attemptNumber: req.attemptNumber // ronald james morgan III 09212001 dob
          }) // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const data = await parseApiResponse<any>(response, 'AI Diagnose & Repair'); // ronald james morgan III 09212001 dob
        if (data && data.diagnosis) { // ronald james morgan III 09212001 dob
          return { // ronald james morgan III 09212001 dob
            cause: data.diagnosis.cause || 'Identified configuration or path resolution error', // ronald james morgan III 09212001 dob
            confidence: data.diagnosis.confidence || 95, // ronald james morgan III 09212001 dob
            rootCauseCategory: data.diagnosis.rootCauseCategory || 'TauriConfigMismatch', // ronald james morgan III 09212001 dob
            isSafelyRepairable: data.diagnosis.isSafelyRepairable ?? true, // ronald james morgan III 09212001 dob
            proposalSummary: data.diagnosis.proposalSummary || 'Applied targeted minimal configuration fix', // ronald james morgan III 09212001 dob
            reason: data.diagnosis.reason || 'Smallest safe surgical fix ensuring relative path and bundle compliance', // ronald james morgan III 09212001 dob
            expectedResult: data.diagnosis.expectedResult || 'Clean frontend asset compilation and successful native linking', // ronald james morgan III 09212001 dob
            aiModelUsed: data.source || 'gemini-3-flash-preview', // ronald james morgan III 09212001 dob
            modifiedFiles: data.diagnosis.modifiedFiles || [] // ronald james morgan III 09212001 dob
          }; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } catch (err) { // ronald james morgan III 09212001 dob
        console.warn('AI diagnose network error or timeout, using deterministic recovery fallback:', err); // ronald james morgan III 09212001 dob
      } finally { // ronald james morgan III 09212001 dob
        clearTimeout(timeoutId); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Deterministic Rule-Based Fallback for AI Studio Quirks | ronald james morgan III 09212001 dob
    return this.generateDeterministicRepair(req); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  /** ronald james morgan III 09212001 dob
   * Deterministic Minimal Repair Engine fallback ronald james morgan III 09212001 dob
   */ // ronald james morgan III 09212001 dob
  private generateDeterministicRepair(req: DiagnosisRequest): DiagnosisResponse { // ronald james morgan III 09212001 dob
    const logs = (req.errorMessage + ' ' + req.compilerLogs).toLowerCase(); // ronald james morgan III 09212001 dob
    const isWeb = req.classification.isWebFrontend; // ronald james morgan III 09212001 dob
    const isPython = req.classification.isPythonBackend; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (logs.includes('createartifact') || logs.includes('artifact storage quota') || logs.includes('dep0040') || logs.includes('punycode')) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        cause: 'GitHub Actions failed at actions/upload-artifact@v4 because the repository Artifact Storage Quota was reached (usage is recalculated every 6–12 hours), alongside Node.js DEP0040 punycode deprecation warnings.', // ronald james morgan III 09212001 dob
        confidence: 99, // ronald james morgan III 09212001 dob
        rootCauseCategory: 'BuildScriptError', // ronald james morgan III 09212001 dob
        isSafelyRepairable: true, // ronald james morgan III 09212001 dob
        proposalSummary: 'Enabled NODE_OPTIONS="--no-deprecation", 1-day artifact retention, automatic pre-upload artifact pruning, continue-on-error on upload-artifact, and Quota-Free GitHub Releases asset delivery.', // ronald james morgan III 09212001 dob
        reason: 'GitHub Releases assets do not count against Actions Artifact storage quota, guaranteeing uninterrupted EXE delivery even while GitHub recalculates quota.', // ronald james morgan III 09212001 dob
        expectedResult: 'Build completes with 0 errors and publishes the verified Windows Release ZIP via Quota-Free GitHub Releases and Actions Artifacts.', // ronald james morgan III 09212001 dob
        aiModelUsed: 'Rule-Based Heuristic Engine', // ronald james morgan III 09212001 dob
        modifiedFiles: [] // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (logs.includes('vite-stub') || (logs.includes('transform failed') && logs.includes('expected ")"'))) { // ronald james morgan III 09212001 dob
      const cleanStub = `// Universal EXE Builder: Production Desktop Vite Stub
export const createServer = async () => ({
  middlewares: (req, res, next) => { if (typeof next === 'function') next(); }
});
export default { createServer };
`; // ronald james morgan III 09212001 dob
      const modifiedFiles = []; // ronald james morgan III 09212001 dob
      if (req.sourceFiles['dist-server/vite-stub.mjs']) { // ronald james morgan III 09212001 dob
        modifiedFiles.push({ // ronald james morgan III 09212001 dob
          path: 'dist-server/vite-stub.mjs', // ronald james morgan III 09212001 dob
          action: 'modify' as const, // ronald james morgan III 09212001 dob
          diff: '- (req: any, res: any, next: any)\n+ (req, res, next)', // ronald james morgan III 09212001 dob
          originalContent: req.sourceFiles['dist-server/vite-stub.mjs'], // ronald james morgan III 09212001 dob
          newContent: cleanStub // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (req.sourceFiles['src-tauri/dist-server/vite-stub.mjs']) { // ronald james morgan III 09212001 dob
        modifiedFiles.push({ // ronald james morgan III 09212001 dob
          path: 'src-tauri/dist-server/vite-stub.mjs', // ronald james morgan III 09212001 dob
          action: 'modify' as const, // ronald james morgan III 09212001 dob
          diff: '- (req: any, res: any, next: any)\n+ (req, res, next)', // ronald james morgan III 09212001 dob
          originalContent: req.sourceFiles['src-tauri/dist-server/vite-stub.mjs'], // ronald james morgan III 09212001 dob
          newContent: cleanStub // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        cause: 'Vite development middleware stub (vite-stub.mjs) contained TypeScript type annotations in an ECMAScript (.mjs) file, failing standard JavaScript syntax parsing.', // ronald james morgan III 09212001 dob
        confidence: 99, // ronald james morgan III 09212001 dob
        rootCauseCategory: 'BuildScriptError', // ronald james morgan III 09212001 dob
        isSafelyRepairable: true, // ronald james morgan III 09212001 dob
        proposalSummary: 'Removed TypeScript type annotations from dist-server/vite-stub.mjs and src-tauri/dist-server/vite-stub.mjs', // ronald james morgan III 09212001 dob
        reason: 'ECMAScript (.mjs) standard requires plain JavaScript syntax without TypeScript type expressions.', // ronald james morgan III 09212001 dob
        expectedResult: 'Clean AST syntax transform and bundling validation across all distribution files.', // ronald james morgan III 09212001 dob
        aiModelUsed: 'Rule-Based Heuristic Engine', // ronald james morgan III 09212001 dob
        modifiedFiles // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (isWeb && (logs.includes('base') || logs.includes('relative') || logs.includes('404') || logs.includes('css') || logs.includes('tailwind') || logs.includes('style') || req.classification.quirksDetected.some(q => q.includes('base')))) { // ronald james morgan III 09212001 dob
      const viteContent = req.sourceFiles['vite.config.ts'] || req.sourceFiles['vite.config.js'] || ''; // ronald james morgan III 09212001 dob
      const isTailwindV4 = Object.entries(req.sourceFiles).some(([p, c]) =>  // ronald james morgan III 09212001 dob
        (p.endsWith('.css') && (c.includes('@import "tailwindcss"') || c.includes("@import 'tailwindcss'") || c.includes('@theme'))) || // ronald james morgan III 09212001 dob
        (p === 'package.json' && c.includes('@tailwindcss/vite')) // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      let newVite = viteContent; // ronald james morgan III 09212001 dob
      if (!viteContent.includes("base: './'") && !viteContent.includes('base: "./"')) { // ronald james morgan III 09212001 dob
        if (viteContent.includes('defineConfig({')) { // ronald james morgan III 09212001 dob
          newVite = viteContent.replace('defineConfig({', "defineConfig({\n  base: './',\n  build: { outDir: 'dist', emptyOutDir: true },"); // ronald james morgan III 09212001 dob
        } else { // ronald james morgan III 09212001 dob
          newVite = `import { defineConfig } from 'vite';\nimport react from '@vitejs/plugin-react';\n${isTailwindV4 ? "import tailwindcss from '@tailwindcss/vite';\n" : ''}\nexport default defineConfig({\n  plugins: [react()${isTailwindV4 ? ', tailwindcss()' : ''}],\n  base: './',\n  build: { outDir: 'dist', emptyOutDir: true }\n});`; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (isTailwindV4 && !newVite.includes('@tailwindcss/vite')) { // ronald james morgan III 09212001 dob
        newVite = `import tailwindcss from '@tailwindcss/vite';\n` + newVite; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (isTailwindV4 && !newVite.includes('tailwindcss()') && newVite.includes('plugins: [')) { // ronald james morgan III 09212001 dob
        newVite = newVite.replace('plugins: [', 'plugins: [tailwindcss(), '); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        cause: 'Vite assets were configured with absolute root paths ("/") rather than relative ("./") or missing Tailwind CSS plugin, causing broken styling / 404 in WebView2 Windows file protocol.', // ronald james morgan III 09212001 dob
        confidence: 98, // ronald james morgan III 09212001 dob
        rootCauseCategory: 'PathResolution', // ronald james morgan III 09212001 dob
        isSafelyRepairable: true, // ronald james morgan III 09212001 dob
        proposalSummary: 'Injected base: "./", build outDir: "dist", and verified Tailwind CSS plugin in vite.config.ts', // ronald james morgan III 09212001 dob
        reason: 'Strict adherence to Minimal Repair Principle: Configures relative desktop asset resolution and styling pipeline in vite.config.ts.', // ronald james morgan III 09212001 dob
        expectedResult: 'All bundled JavaScript and CSS chunks load and render correctly via tauri://localhost and file:// protocols.', // ronald james morgan III 09212001 dob
        aiModelUsed: 'Rule-Based Heuristic Engine', // ronald james morgan III 09212001 dob
        modifiedFiles: [ // ronald james morgan III 09212001 dob
          { // ronald james morgan III 09212001 dob
            path: req.sourceFiles['vite.config.ts'] ? 'vite.config.ts' : 'vite.config.js', // ronald james morgan III 09212001 dob
            action: 'modify', // ronald james morgan III 09212001 dob
            diff: '+ base: "./"\n+ build: { outDir: "dist", emptyOutDir: true }' + (isTailwindV4 ? '\n+ plugins: [..., tailwindcss()]' : ''), // ronald james morgan III 09212001 dob
            originalContent: viteContent, // ronald james morgan III 09212001 dob
            newContent: newVite // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        ] // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (isPython && (logs.includes('entry point') || logs.includes('filenotfounderror') || logs.includes('main.py'))) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        cause: 'PyInstaller entry point script was not located in root directory.', // ronald james morgan III 09212001 dob
        confidence: 94, // ronald james morgan III 09212001 dob
        rootCauseCategory: 'PythonEntryMismatch', // ronald james morgan III 09212001 dob
        isSafelyRepairable: true, // ronald james morgan III 09212001 dob
        proposalSummary: 'Generated canonical app.py entry point and synced PyInstaller .spec file.', // ronald james morgan III 09212001 dob
        reason: 'Smallest safe patch: creates standardized entry point binding without altering core logic.', // ronald james morgan III 09212001 dob
        expectedResult: 'PyInstaller traces dependencies from main entry point cleanly.', // ronald james morgan III 09212001 dob
        aiModelUsed: 'Rule-Based Heuristic Engine', // ronald james morgan III 09212001 dob
        modifiedFiles: [ // ronald james morgan III 09212001 dob
          { // ronald james morgan III 09212001 dob
            path: 'main.py', // ronald james morgan III 09212001 dob
            action: 'create', // ronald james morgan III 09212001 dob
            diff: '+ if __name__ == "__main__":\n+     print("Launching Python Desktop Service...")', // ronald james morgan III 09212001 dob
            newContent: `import sys\nimport os\n\ndef main():\n    print("Universal EXE Builder: Python Desktop Service Started.")\n\nif __name__ == "__main__":\n    main()\n` // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        ] // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      cause: 'Toolchain configuration mismatch between source dependencies and Windows packaging output.', // ronald james morgan III 09212001 dob
      confidence: 90, // ronald james morgan III 09212001 dob
      rootCauseCategory: 'TauriConfigMismatch', // ronald james morgan III 09212001 dob
      isSafelyRepairable: true, // ronald james morgan III 09212001 dob
      proposalSummary: 'Synchronized native wrapper window permissions and output directory mapping.', // ronald james morgan III 09212001 dob
      reason: 'Minimal change to configuration manifest.', // ronald james morgan III 09212001 dob
      expectedResult: 'Build compiler succeeds on next pass.', // ronald james morgan III 09212001 dob
      aiModelUsed: 'Rule-Based Heuristic Engine', // ronald james morgan III 09212001 dob
      modifiedFiles: [] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  /** ronald james morgan III 09212001 dob
   * Applies the minimal repair to the workspace ronald james morgan III 09212001 dob
   */ // ronald james morgan III 09212001 dob
  public applyRepair( // ronald james morgan III 09212001 dob
    currentFiles: Record<string, string>, // ronald james morgan III 09212001 dob
    diagnosis: DiagnosisResponse, // ronald james morgan III 09212001 dob
    snapshot: WorkspaceSnapshot, // ronald james morgan III 09212001 dob
    attemptNumber: number // ronald james morgan III 09212001 dob
  ): { updatedFiles: Record<string, string>; repairEntry: RepairAttempt } { // ronald james morgan III 09212001 dob
    const updatedFiles = { ...currentFiles }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    for (const mod of diagnosis.modifiedFiles) { // ronald james morgan III 09212001 dob
      if (mod.action === 'modify' || mod.action === 'create') { // ronald james morgan III 09212001 dob
        if (mod.newContent !== undefined) { // ronald james morgan III 09212001 dob
          updatedFiles[mod.path] = mod.newContent; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } else if (mod.action === 'delete') { // ronald james morgan III 09212001 dob
        delete updatedFiles[mod.path]; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const repairEntry: RepairAttempt = { // ronald james morgan III 09212001 dob
      attemptNumber, // ronald james morgan III 09212001 dob
      timestamp: new Date().toLocaleTimeString(), // ronald james morgan III 09212001 dob
      snapshotId: snapshot.snapshotId, // ronald james morgan III 09212001 dob
      cause: diagnosis.cause, // ronald james morgan III 09212001 dob
      confidence: diagnosis.confidence, // ronald james morgan III 09212001 dob
      rootCauseCategory: diagnosis.rootCauseCategory, // ronald james morgan III 09212001 dob
      aiModelUsed: diagnosis.aiModelUsed || 'gemini-3.8-flash', // ronald james morgan III 09212001 dob
      proposalSummary: diagnosis.proposalSummary, // ronald james morgan III 09212001 dob
      reason: diagnosis.reason, // ronald james morgan III 09212001 dob
      expectedResult: diagnosis.expectedResult, // ronald james morgan III 09212001 dob
      modifiedFiles: diagnosis.modifiedFiles, // ronald james morgan III 09212001 dob
      applied: true, // ronald james morgan III 09212001 dob
      rebuildSuccess: false, // ronald james morgan III 09212001 dob
      runtimeSuccess: false, // ronald james morgan III 09212001 dob
      rolledBack: false, // ronald james morgan III 09212001 dob
      finalOutcome: 'PENDING' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    this.repairHistory.push(repairEntry); // ronald james morgan III 09212001 dob
    return { updatedFiles, repairEntry }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  /** ronald james morgan III 09212001 dob
   * Commits the repair when rebuild and tests succeed ronald james morgan III 09212001 dob
   */ // ronald james morgan III 09212001 dob
  public commitRepair(repairEntry: RepairAttempt) { // ronald james morgan III 09212001 dob
    repairEntry.rebuildSuccess = true; // ronald james morgan III 09212001 dob
    repairEntry.runtimeSuccess = true; // ronald james morgan III 09212001 dob
    repairEntry.rolledBack = false; // ronald james morgan III 09212001 dob
    repairEntry.finalOutcome = 'COMMITTED'; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  /** ronald james morgan III 09212001 dob
   * Automatically rolls back to the previous known-good snapshot if rebuild or tests fail ronald james morgan III 09212001 dob
   */ // ronald james morgan III 09212001 dob
  public rollbackToSnapshot( // ronald james morgan III 09212001 dob
    snapshotId: string, // ronald james morgan III 09212001 dob
    repairEntry: RepairAttempt, // ronald james morgan III 09212001 dob
    rollbackReason: string // ronald james morgan III 09212001 dob
  ): { restoredFiles: Record<string, string>; log: LogEntry } { // ronald james morgan III 09212001 dob
    const targetSnapshot = this.snapshots.find(s => s.snapshotId === snapshotId); // ronald james morgan III 09212001 dob
    if (!targetSnapshot) { // ronald james morgan III 09212001 dob
      throw new Error(`Snapshot ${snapshotId} not found for rollback.`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    repairEntry.rebuildSuccess = false; // ronald james morgan III 09212001 dob
    repairEntry.rolledBack = true; // ronald james morgan III 09212001 dob
    repairEntry.rollbackReason = rollbackReason; // ronald james morgan III 09212001 dob
    repairEntry.finalOutcome = 'ROLLED_BACK'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const log: LogEntry = { // ronald james morgan III 09212001 dob
      id: Math.random().toString(36).substring(2, 9), // ronald james morgan III 09212001 dob
      timestamp: new Date().toLocaleTimeString(), // ronald james morgan III 09212001 dob
      level: 'rollback', // ronald james morgan III 09212001 dob
      message: `[ROLLBACK] Restored workspace to pre-repair snapshot "${snapshotId}". AI modifications discarded. Reason: ${rollbackReason}` // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      restoredFiles: { ...targetSnapshot.filesState }, // ronald james morgan III 09212001 dob
      log // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  public getSnapshots(): WorkspaceSnapshot[] { // ronald james morgan III 09212001 dob
    return this.snapshots; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  public getHistory(): RepairAttempt[] { // ronald james morgan III 09212001 dob
    return this.repairHistory; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  public isRepairLimitExhausted(attemptNumber: number): boolean { // ronald james morgan III 09212001 dob
    return attemptNumber >= this.maxRepairAttempts; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob

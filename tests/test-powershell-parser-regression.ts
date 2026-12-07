/** ronald james morgan III 09212001 dob
 * PowerShell Syntax, Quoting, Argument-Handling & Workflow Regression Test Suite ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * Verifies all 12 Phase 3 reliability requirements: ronald james morgan III 09212001 dob
 * 1. Application names containing quotation marks ronald james morgan III 09212001 dob
 * 2. Spaces and apostrophes in paths ronald james morgan III 09212001 dob
 * 3. Parentheses, Unicode, and other valid filename characters ronald james morgan III 09212001 dob
 * 4. Arguments that contain spaces or embedded quotation marks ronald james morgan III 09212001 dob
 * 5. Empty argument arrays and optional arguments ronald james morgan III 09212001 dob
 * 6. Custom-command versus PyInstaller execution paths (and Tauri default vs custom) ronald james morgan III 09212001 dob
 * 7. Paths containing unusual but valid characters (-LiteralPath protection) ronald james morgan III 09212001 dob
 * 8. Native command failures and nonzero exit codes ($global:LASTEXITCODE resets & STAGE_FAILED diagnostics) ronald james morgan III 09212001 dob
 * 9. Missing output executables & PE MZ header validation ronald james morgan III 09212001 dob
 * 10. Malformed or invalid inputs (unterminated quotes, Invoke-Expression, raw templates, empty pipes, source ZIP script generation) ronald james morgan III 09212001 dob
 * 11. Generated workflow consistency (workflowGenerator.ts === .github/workflows/windows-build.yml & scripts/*.ps1) ronald james morgan III 09212001 dob
 * 12. Failure propagation through the workflow and 4-state build-status reporting ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
import { generateWindowsBuildWorkflow, validatePowerShellScript } from '../src/utils/workflowGenerator'; // ronald james morgan III 09212001 dob
import { validatePowerShellScript as validateServerPowerShellScript, validateWorkflowYaml } from '../server/workflowValidator'; // ronald james morgan III 09212001 dob
import { createSourceBuildPackageZip } from '../src/utils/peGenerator'; // ronald james morgan III 09212001 dob
import JSZip from 'jszip'; // ronald james morgan III 09212001 dob
import * as yaml from 'yaml'; // ronald james morgan III 09212001 dob
import { spawnSync } from 'child_process'; // ronald james morgan III 09212001 dob
import * as fs from 'fs'; // ronald james morgan III 09212001 dob
import * as os from 'os'; // ronald james morgan III 09212001 dob
import * as path from 'path'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
let passed = 0; // ronald james morgan III 09212001 dob
let total = 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function assert(condition: boolean, message: string) { // ronald james morgan III 09212001 dob
  total++; // ronald james morgan III 09212001 dob
  if (condition) { // ronald james morgan III 09212001 dob
    console.log(`  ✓ PASS: ${message}`); // ronald james morgan III 09212001 dob
    passed++; // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    console.error(`  ✗ FAIL: ${message}`); // ronald james morgan III 09212001 dob
    throw new Error(`Assertion failed: ${message}`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
async function runSuite() { // ronald james morgan III 09212001 dob
  console.log('====================================================='); // ronald james morgan III 09212001 dob
  console.log('POWERSHELL SYNTAX & PARSER REGRESSION TEST SUITE'); // ronald james morgan III 09212001 dob
  console.log('====================================================='); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 1. Generate workflow and parse YAML | ronald james morgan III 09212001 dob
  const workflowYaml = generateWindowsBuildWorkflow({ projectName: 'Windows-Ai-Computer-Use-Harness' }); // ronald james morgan III 09212001 dob
  const parsed = yaml.parse(workflowYaml); // ronald james morgan III 09212001 dob
  const buildJob = parsed?.jobs?.['build-windows']; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  assert(!!buildJob, 'Workflow contains build-windows job'); // ronald james morgan III 09212001 dob
  assert(!!buildJob.env, 'Job defines top-level environment variables for inputs'); // ronald james morgan III 09212001 dob
  assert(buildJob.env.INPUT_PROJECT_NAME === '${{ inputs.project_name }}', 'INPUT_PROJECT_NAME is bound in job env'); // ronald james morgan III 09212001 dob
  assert(buildJob.env.INPUT_BUILD_COMMAND === '${{ inputs.build_command }}', 'INPUT_BUILD_COMMAND is bound in job env'); // ronald james morgan III 09212001 dob
  assert(buildJob.env.INPUT_BUILD_STRATEGY === '${{ inputs.build_strategy }}', 'INPUT_BUILD_STRATEGY is bound in job env'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 2. Extract all PowerShell run steps | ronald james morgan III 09212001 dob
  const steps = buildJob.steps || []; // ronald james morgan III 09212001 dob
  const pwshSteps = steps.filter((s: any) => s.shell === 'pwsh' && s.run); // ronald james morgan III 09212001 dob
  console.log(`\nFound ${pwshSteps.length} PowerShell steps in build-windows job.`); // ronald james morgan III 09212001 dob
  assert(pwshSteps.length >= 10, 'Workflow has expected number of PowerShell steps'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 3. Security Audit: No Invoke-Expression or iex | ronald james morgan III 09212001 dob
  console.log('\n--- Test Suite 1: Dynamic Execution Security Audit ---'); // ronald james morgan III 09212001 dob
  pwshSteps.forEach((step: any, index: number) => { // ronald james morgan III 09212001 dob
    const stepName = step.name || `Step #${index + 1}`; // ronald james morgan III 09212001 dob
    const code = step.run; // ronald james morgan III 09212001 dob
    const hasIex = /\b(Invoke-Expression|iex)\b/i.test(code); // ronald james morgan III 09212001 dob
    assert(!hasIex, `${stepName}: Does not use Invoke-Expression or iex`); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 4. Security & AST Audit: No raw GitHub Actions ${{ ... }} expressions inside PowerShell run: scripts | ronald james morgan III 09212001 dob
  console.log('\n--- Test Suite 2: Template Injection & GitHub Expression AST Prevention ---'); // ronald james morgan III 09212001 dob
  pwshSteps.forEach((step: any, index: number) => { // ronald james morgan III 09212001 dob
    const stepName = step.name || `Step #${index + 1}`; // ronald james morgan III 09212001 dob
    const code = step.run; // ronald james morgan III 09212001 dob
    const hasRawInputs = /\$\{\{\s*inputs\./.test(code); // ronald james morgan III 09212001 dob
    const hasAnyRawGitHubExpression = /\$\{\{[\s\S]*?\}\}/.test(code); // ronald james morgan III 09212001 dob
    assert(!hasRawInputs, `${stepName}: Does not interpolate \${{ inputs.* }} directly in script`); // ronald james morgan III 09212001 dob
    assert(!hasAnyRawGitHubExpression, `${stepName}: Does not contain any raw \${{ ... }} GitHub Actions expression in PowerShell run block`); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Also audit all repository workflow files (.github/workflows/*.yml) to ensure no PowerShell run: step contains ${{ ... }} | ronald james morgan III 09212001 dob
  const workflowsDir = path.join(process.cwd(), '.github', 'workflows'); // ronald james morgan III 09212001 dob
  if (fs.existsSync(workflowsDir)) { // ronald james morgan III 09212001 dob
    const workflowFiles = fs.readdirSync(workflowsDir).filter(f => f.endsWith('.yml') || f.endsWith('.yaml')); // ronald james morgan III 09212001 dob
    for (const wfFile of workflowFiles) { // ronald james morgan III 09212001 dob
      const wfRaw = fs.readFileSync(path.join(workflowsDir, wfFile), 'utf8'); // ronald james morgan III 09212001 dob
      const wfParsed = yaml.parse(wfRaw); // ronald james morgan III 09212001 dob
      const wfJobs = wfParsed?.jobs || {}; // ronald james morgan III 09212001 dob
      for (const [jobKey, jobObj] of Object.entries<any>(wfJobs)) { // ronald james morgan III 09212001 dob
        const jobSteps: any[] = jobObj?.steps || []; // ronald james morgan III 09212001 dob
        jobSteps.forEach((st: any, idx: number) => { // ronald james morgan III 09212001 dob
          const isPwsh = st.shell === 'pwsh' || st.shell === 'powershell' || (!st.shell && String(jobObj?.['runs-on'] || '').includes('windows') && typeof st.run === 'string'); // ronald james morgan III 09212001 dob
          if (isPwsh && typeof st.run === 'string') { // ronald james morgan III 09212001 dob
            const label = `${wfFile} -> ${jobKey} -> ${st.name || `Step #${idx + 1}`}`; // ronald james morgan III 09212001 dob
            assert(!/\$\{\{[\s\S]*?\}\}/.test(st.run), `${label}: Zero raw \${{ ... }} expressions inside PowerShell run script body`); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 5. Argument Array Check for PyInstaller & Sanitization/Branching Contract | ronald james morgan III 09212001 dob
  console.log('\n--- Test Suite 3: Structured Argument Array & Command Branching for PyInstaller & Tauri ---'); // ronald james morgan III 09212001 dob
  const compileStep = steps.find((s: any) => s.name === 'Execute Native Windows Compilation & Bundling'); // ronald james morgan III 09212001 dob
  assert(!!compileStep, 'Execute Native Windows Compilation & Bundling step exists'); // ronald james morgan III 09212001 dob
  const compileScript = compileStep.run; // ronald james morgan III 09212001 dob
  assert(compileScript.includes('$pyinstallerArgs = @('), 'PyInstaller uses argument array declaration'); // ronald james morgan III 09212001 dob
  assert(compileScript.includes('& pyinstaller @pyinstallerArgs'), 'PyInstaller executed via call operator with splatted argument array'); // ronald james morgan III 09212001 dob
  assert(compileScript.includes('--name'), 'PyInstaller argument array includes --name argument'); // ronald james morgan III 09212001 dob
  assert(compileScript.includes('$safeProjectName = ($projectName -replace \'\\s+\', \'-\' -replace \'[^a-zA-Z0-9_-]\', \'\')'), 'Compile step sanitizes project name into $safeProjectName'); // ronald james morgan III 09212001 dob
  assert(compileScript.includes('$isCustomNonPyInstaller = ($buildCommand -and'), 'Compile step explicitly branches on $isCustomNonPyInstaller'); // ronald james morgan III 09212001 dob
  assert(compileScript.includes('$buildCommand -notlike "*pyinstaller*"'), 'Compile step routes non-PyInstaller custom commands separately from PyInstaller'); // ronald james morgan III 09212001 dob
  assert(!compileScript.includes('Invoke-Expression'), 'Compile step contains zero Invoke-Expression'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  function sanitizeProjectNameLikeWorkflow(rawName: string): string { // ronald james morgan III 09212001 dob
    const safe = rawName.trim().replace(/\s+/g, '-').replace(/[^a-zA-Z0-9_-]/g, ''); // ronald james morgan III 09212001 dob
    return safe || 'UniversalApp'; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  function isCustomNonPyInstallerCommand(rawCmd: string): boolean { // ronald james morgan III 09212001 dob
    const buildCommand = rawCmd.trim(); // ronald james morgan III 09212001 dob
    return Boolean( // ronald james morgan III 09212001 dob
      buildCommand && // ronald james morgan III 09212001 dob
      buildCommand !== 'npm install && npm run build && npx @tauri-apps/cli build' && // ronald james morgan III 09212001 dob
      !buildCommand.toLowerCase().includes('pyinstaller') // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  function isCustomTauriCommand(rawCmd: string): boolean { // ronald james morgan III 09212001 dob
    const buildCommand = rawCmd.trim(); // ronald james morgan III 09212001 dob
    return Boolean( // ronald james morgan III 09212001 dob
      buildCommand && // ronald james morgan III 09212001 dob
      buildCommand !== 'npm install && npm run build && npx @tauri-apps/cli build' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Tokenize optional PyInstaller arguments identically to the PowerShell tokenizer in workflowGenerator.ts | ronald james morgan III 09212001 dob
  function parseOptionalPyInstallerArgs(rawExtraArgs: string): string[] { // ronald james morgan III 09212001 dob
    const trimmed = (rawExtraArgs || '').trim(); // ronald james morgan III 09212001 dob
    if (!trimmed) return []; // ronald james morgan III 09212001 dob
    const tokens: string[] = []; // ronald james morgan III 09212001 dob
    let current = ''; // ronald james morgan III 09212001 dob
    let inQuotes = false; // ronald james morgan III 09212001 dob
    let quoteChar = ''; // ronald james morgan III 09212001 dob
    for (let i = 0; i < trimmed.length; i++) { // ronald james morgan III 09212001 dob
      const ch = trimmed[i]; // ronald james morgan III 09212001 dob
      if (inQuotes) { // ronald james morgan III 09212001 dob
        if (ch === quoteChar) { // ronald james morgan III 09212001 dob
          inQuotes = false; // ronald james morgan III 09212001 dob
        } else { // ronald james morgan III 09212001 dob
          current += ch; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } else if (ch === '"' || ch === "'") { // ronald james morgan III 09212001 dob
        inQuotes = true; // ronald james morgan III 09212001 dob
        quoteChar = ch; // ronald james morgan III 09212001 dob
      } else if (/\s/.test(ch)) { // ronald james morgan III 09212001 dob
        if (current.length > 0) { // ronald james morgan III 09212001 dob
          tokens.push(current); // ronald james morgan III 09212001 dob
          current = ''; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        current += ch; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (inQuotes) { // ronald james morgan III 09212001 dob
      throw new Error('STAGE_FAILED: PYINSTALLER_ARG_VALIDATION - Unterminated quote in INPUT_PYINSTALLER_ARGS.'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (current.length > 0) { // ronald james morgan III 09212001 dob
      tokens.push(current); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return tokens.filter(t => t.trim().length > 0); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const pyinstallerAdversarialCases = [ // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      name: 'Windows-Ai-Computer-Use-Harness', // ronald james morgan III 09212001 dob
      cmd: 'pyinstaller --onefile --windowed --name Windows-Ai-Computer-Use-Harness main.py', // ronald james morgan III 09212001 dob
      expectedSafeName: 'Windows-Ai-Computer-Use-Harness' // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      name: 'Windows Ai Computer Use Harness', // ronald james morgan III 09212001 dob
      cmd: '', // ronald james morgan III 09212001 dob
      expectedSafeName: 'Windows-Ai-Computer-Use-Harness' // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      name: 'My "Quoted" App', // ronald james morgan III 09212001 dob
      cmd: '', // ronald james morgan III 09212001 dob
      expectedSafeName: 'My-Quoted-App' // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      name: 'App \'Single\' & "Double" Quotes', // ronald james morgan III 09212001 dob
      cmd: '', // ronald james morgan III 09212001 dob
      expectedSafeName: 'App-Single--Double-Quotes' // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      name: 'Test App with spaces & special (chars) [v1]', // ronald james morgan III 09212001 dob
      cmd: '', // ronald james morgan III 09212001 dob
      expectedSafeName: 'Test-App-with-spaces--special-chars-v1' // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      name: 'Universal Exe Builder (1)', // ronald james morgan III 09212001 dob
      cmd: '', // ronald james morgan III 09212001 dob
      expectedSafeName: 'Universal-Exe-Builder-1' // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      name: 'Café-App_2026 🚀', // ronald james morgan III 09212001 dob
      cmd: '', // ronald james morgan III 09212001 dob
      expectedSafeName: 'Caf-App_2026-' // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      name: 'アプリ-Builder', // ronald james morgan III 09212001 dob
      cmd: '', // ronald james morgan III 09212001 dob
      expectedSafeName: '-Builder' // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      name: 'A`B$C\'D"E', // ronald james morgan III 09212001 dob
      cmd: '', // ronald james morgan III 09212001 dob
      expectedSafeName: 'ABCDE' // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      name: '   ""\'\'$$   ', // ronald james morgan III 09212001 dob
      cmd: '', // ronald james morgan III 09212001 dob
      expectedSafeName: 'UniversalApp' // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const customCommandAdversarialCases = [ // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      name: 'My "Quoted" App', // ronald james morgan III 09212001 dob
      cmd: 'echo "hello"', // ronald james morgan III 09212001 dob
      expectedOutput: 'hello' // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      name: 'Test App with spaces & special (chars) [v1]', // ronald james morgan III 09212001 dob
      cmd: 'Write-Output "CUSTOM_BUILD_VERIFIED"', // ronald james morgan III 09212001 dob
      expectedOutput: 'CUSTOM_BUILD_VERIFIED' // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  pyinstallerAdversarialCases.forEach((tc, idx) => { // ronald james morgan III 09212001 dob
    const sanitized = sanitizeProjectNameLikeWorkflow(tc.name); // ronald james morgan III 09212001 dob
    assert( // ronald james morgan III 09212001 dob
      sanitized === tc.expectedSafeName && /^[a-zA-Z0-9_-]+$/.test(sanitized), // ronald james morgan III 09212001 dob
      `PyInstaller Case ${idx + 1} (${tc.name}): Sanitizes to safe token "${tc.expectedSafeName}"` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    assert( // ronald james morgan III 09212001 dob
      !isCustomNonPyInstallerCommand(tc.cmd), // ronald james morgan III 09212001 dob
      `PyInstaller Case ${idx + 1} (${tc.name}): Routes to default PyInstaller argument-array branch` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  customCommandAdversarialCases.forEach((tc, idx) => { // ronald james morgan III 09212001 dob
    assert( // ronald james morgan III 09212001 dob
      isCustomNonPyInstallerCommand(tc.cmd), // ronald james morgan III 09212001 dob
      `Custom Command Case ${idx + 1} (${tc.name} / ${tc.cmd}): Routes to custom-build branch` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Verify Tauri default vs custom command branching | ronald james morgan III 09212001 dob
  assert(!isCustomTauriCommand(''), 'Empty Tauri build command routes to default Tauri CLI build'); // ronald james morgan III 09212001 dob
  assert(!isCustomTauriCommand('npm install && npm run build && npx @tauri-apps/cli build'), 'Canonical default Tauri build command routes to default Tauri CLI build'); // ronald james morgan III 09212001 dob
  assert(isCustomTauriCommand('npm run tauri:custom'), 'Custom Tauri build command routes to custom Tauri build script'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Verify optional/empty/quoted PyInstaller argument array parsing | ronald james morgan III 09212001 dob
  assert(parseOptionalPyInstallerArgs('').length === 0, 'Empty INPUT_PYINSTALLER_ARGS produces empty array (no blank elements)'); // ronald james morgan III 09212001 dob
  assert(parseOptionalPyInstallerArgs('   \t  ').length === 0, 'Whitespace-only INPUT_PYINSTALLER_ARGS produces empty array'); // ronald james morgan III 09212001 dob
  const parsedArgsWithSpaces = parseOptionalPyInstallerArgs('--add-data "assets/my file.txt;assets" --icon \'C:\\Program Files\\My App\\icon (1).ico\' --clean'); // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    parsedArgsWithSpaces.length === 5 && // ronald james morgan III 09212001 dob
      parsedArgsWithSpaces[0] === '--add-data' && // ronald james morgan III 09212001 dob
      parsedArgsWithSpaces[1] === 'assets/my file.txt;assets' && // ronald james morgan III 09212001 dob
      parsedArgsWithSpaces[2] === '--icon' && // ronald james morgan III 09212001 dob
      parsedArgsWithSpaces[3] === 'C:\\Program Files\\My App\\icon (1).ico' && // ronald james morgan III 09212001 dob
      parsedArgsWithSpaces[4] === '--clean', // ronald james morgan III 09212001 dob
    'Optional PyInstaller args tokenizer preserves spaces, parentheses, and paths inside quotes as distinct array elements' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
  let threwOnMalformedArgs = false; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    parseOptionalPyInstallerArgs('--add-data "unterminated quote value'); // ronald james morgan III 09212001 dob
  } catch (e: any) { // ronald james morgan III 09212001 dob
    threwOnMalformedArgs = e.message.includes('STAGE_FAILED: PYINSTALLER_ARG_VALIDATION'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  assert(threwOnMalformedArgs, 'Optional PyInstaller args tokenizer throws STAGE_FAILED: PYINSTALLER_ARG_VALIDATION on unterminated quote'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 6. Project-Root Scoring & Comparison Operator Regression Check | ronald james morgan III 09212001 dob
  console.log('\n--- Test Suite 4: Project-Root Scoring & Comparison Operator Regression ---'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const requiredExpr = 'if (($score -gt $bestScore) -and ($hasPkg -or $hasMainPy -or $hasCargo)) {'; // ronald james morgan III 09212001 dob
  assert(workflowYaml.includes(requiredExpr), 'Generated workflow includes exact expression: if (($score -gt $bestScore) -and ($hasPkg -or $hasMainPy -or $hasCargo)) {'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const diskWorkflowPath = path.join(process.cwd(), '.github', 'workflows', 'windows-build.yml'); // ronald james morgan III 09212001 dob
  if (fs.existsSync(diskWorkflowPath)) { // ronald james morgan III 09212001 dob
    const diskYaml = fs.readFileSync(diskWorkflowPath, 'utf8'); // ronald james morgan III 09212001 dob
    assert(diskYaml.includes(requiredExpr), '.github/workflows/windows-build.yml includes exact expression: if (($score -gt $bestScore) -and ($hasPkg -or $hasMainPy -or $hasCargo)) {'); // ronald james morgan III 09212001 dob
    assert(!diskYaml.includes('if ($score > $bestScore'), '.github/workflows/windows-build.yml does NOT contain invalid "if ($score > $bestScore"'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  assert(!workflowYaml.includes('if ($score > $bestScore'), 'Generated workflow does NOT contain invalid "if ($score > $bestScore"'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const invalidAngleScript = `
    $score = 10
    $bestScore = 5
    if ($score > $bestScore -and ($hasPkg -or $hasMainPy -or $hasCargo)) {
      Write-Host "Better"
    }
  `; // ronald james morgan III 09212001 dob
  const angleResult = validatePowerShellScript(invalidAngleScript, 'Invalid Angle Step'); // ronald james morgan III 09212001 dob
  assert(!angleResult.valid, 'validatePowerShellScript correctly rejects "$score > $bestScore"'); // ronald james morgan III 09212001 dob
  assert(Boolean(angleResult.error?.includes('Invalid comparison operator') || angleResult.error?.includes('output redirection')), 'Validator explains that ">" is redirection and suggests -gt'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const validFixedScript = `
    $score = 10
    $bestScore = 5
    if (($score -gt $bestScore) -and ($hasPkg -or $hasMainPy -or $hasCargo)) {
      Write-Host "Better"
    }
  `; // ronald james morgan III 09212001 dob
  const validResult = validatePowerShellScript(validFixedScript, 'Valid Fixed Step'); // ronald james morgan III 09212001 dob
  assert(validResult.valid, 'validatePowerShellScript accepts "(($score -gt $bestScore) -and ...)"'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const invalidCStyleScript = 'if ($score == $bestScore) { Write-Host "Equal" }'; // ronald james morgan III 09212001 dob
  const cStyleResult = validatePowerShellScript(invalidCStyleScript, 'Invalid C-style == Step'); // ronald james morgan III 09212001 dob
  assert(!cStyleResult.valid, 'validatePowerShellScript rejects C-style "==" operator'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const preflightStep = steps.find((s: any) => s.name === 'Validate PowerShell Scripts Syntax'); // ronald james morgan III 09212001 dob
  assert(!!preflightStep, 'Workflow includes "Validate PowerShell Scripts Syntax" preflight step'); // ronald james morgan III 09212001 dob
  assert(preflightStep.run.includes('$null = [System.Management.Automation.Language.Parser]::ParseFile'), 'Preflight step assigns $null = [Parser]::ParseFile to suppress AST output pollution'); // ronald james morgan III 09212001 dob
  assert(preflightStep.run.includes('throw "Generated PowerShell script failed syntax validation."'), 'Preflight step throws if errors.Count -gt 0'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const downloadStep = steps.find((s: any) => s.name === 'Download & Extract Project Source Archive'); // ronald james morgan III 09212001 dob
  assert(!!downloadStep, 'Download & Extract Project Source Archive step exists'); // ronald james morgan III 09212001 dob
  assert(downloadStep.run.includes('$null = [System.Management.Automation.Language.Parser]::ParseFile'), 'Download & Extract step validates extracted PowerShell scripts without leaking AST objects'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 7. Path Normalization, TrimStart Regression & Unusual Valid Characters | ronald james morgan III 09212001 dob
  console.log('\n--- Test Suite 5: Path Normalization, TrimStart & Unusual Path Characters ---'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const expectedTrimStartCall = "$rel = $dirPath.Substring($SearchBase.Length).TrimStart([char]'\\', [char]'/')"; // ronald james morgan III 09212001 dob
  assert(workflowYaml.includes(expectedTrimStartCall), 'Generated workflow includes explicit form: $rel = $dirPath.Substring($SearchBase.Length).TrimStart([char]\'\\\', [char]\'/\')'); // ronald james morgan III 09212001 dob
  assert(!workflowYaml.includes(".TrimStart('', '/')"), 'Generated workflow does NOT contain corrupted .TrimStart(\'\', \'/\')'); // ronald james morgan III 09212001 dob
  assert(!workflowYaml.includes('.TrimStart("", "/")'), 'Generated workflow does NOT contain corrupted .TrimStart("", "/")'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (fs.existsSync(diskWorkflowPath)) { // ronald james morgan III 09212001 dob
    const diskYaml = fs.readFileSync(diskWorkflowPath, 'utf8'); // ronald james morgan III 09212001 dob
    assert(diskYaml.includes(expectedTrimStartCall), '.github/workflows/windows-build.yml includes explicit form: $rel = $dirPath.Substring($SearchBase.Length).TrimStart([char]\'\\\', [char]\'/\')'); // ronald james morgan III 09212001 dob
    assert(!diskYaml.includes(".TrimStart('', '/')"), '.github/workflows/windows-build.yml does NOT contain corrupted .TrimStart(\'\', \'/\')'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const invalidTrimScript1 = `$rel = $dirPath.Substring($SearchBase.Length).TrimStart('', '/')`; // ronald james morgan III 09212001 dob
  const trimRes1 = validatePowerShellScript(invalidTrimScript1, 'Invalid TrimStart empty string'); // ronald james morgan III 09212001 dob
  assert(!trimRes1.valid, 'validatePowerShellScript correctly rejects .TrimStart(\'\', \'/\')'); // ronald james morgan III 09212001 dob
  assert(Boolean(trimRes1.error?.includes('Cannot convert argument') || trimRes1.error?.includes('Invalid empty string')), 'Validator error message mentions System.Char conversion error or invalid empty string'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const invalidTrimScript2 = `$clean = $val.TrimEnd("")`; // ronald james morgan III 09212001 dob
  const trimRes2 = validatePowerShellScript(invalidTrimScript2, 'Invalid TrimEnd empty string'); // ronald james morgan III 09212001 dob
  assert(!trimRes2.valid, 'validatePowerShellScript correctly rejects .TrimEnd("") with empty string'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const validTrimScript1 = `$rel = $dirPath.Substring($SearchBase.Length).TrimStart([char]'\\', [char]'/')`; // ronald james morgan III 09212001 dob
  const validTrimRes1 = validatePowerShellScript(validTrimScript1, 'Valid explicit [char] TrimStart'); // ronald james morgan III 09212001 dob
  assert(validTrimRes1.valid, 'validatePowerShellScript accepts .TrimStart([char]\'\\\', [char]\'/\')'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const validTrimScript2 = `$rel = $dirPath.Substring($SearchBase.Length).TrimStart('\\', '/')`; // ronald james morgan III 09212001 dob
  const validTrimRes2 = validatePowerShellScript(validTrimScript2, 'Valid string TrimStart'); // ronald james morgan III 09212001 dob
  assert(validTrimRes2.valid, 'validatePowerShellScript accepts .TrimStart(\'\\\', \'/\')'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  function normalizeRelativePath(dirPath: string, searchBase: string): string { // ronald james morgan III 09212001 dob
    if (dirPath.length < searchBase.length) { // ronald james morgan III 09212001 dob
      throw new Error('Invalid path: dirPath is shorter than searchBase'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    let sub = dirPath.substring(searchBase.length); // ronald james morgan III 09212001 dob
    sub = sub.replace(/^[\\/]+/, ''); // ronald james morgan III 09212001 dob
    return sub; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  function calculateRelativeDepth(dirPath: string, searchBase: string): { rel: string; depth: number } { // ronald james morgan III 09212001 dob
    const rel = normalizeRelativePath(dirPath, searchBase); // ronald james morgan III 09212001 dob
    const depth = rel === '' ? 0 : rel.split(/[\\/]+/).filter(Boolean).length; // ronald james morgan III 09212001 dob
    return { rel, depth }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const p1 = calculateRelativeDepth('C:\\workspace\\project', 'C:\\workspace'); // ronald james morgan III 09212001 dob
  assert(p1.rel === 'project' && p1.depth === 1, 'Windows backslash path normalization'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const p2 = calculateRelativeDepth('C:\\workspace\\project', 'C:\\workspace\\'); // ronald james morgan III 09212001 dob
  assert(p2.rel === 'project' && p2.depth === 1, 'Trailing backslash path normalization'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const p3 = calculateRelativeDepth('C:/workspace/project', 'C:/workspace'); // ronald james morgan III 09212001 dob
  assert(p3.rel === 'project' && p3.depth === 1, 'Forward slash path normalization'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const p4 = calculateRelativeDepth('C:/workspace/project', 'C:/workspace/'); // ronald james morgan III 09212001 dob
  assert(p4.rel === 'project' && p4.depth === 1, 'Trailing forward slash path normalization'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const p5 = calculateRelativeDepth('C:\\workspace/project', 'C:\\workspace'); // ronald james morgan III 09212001 dob
  assert(p5.rel === 'project' && p5.depth === 1, 'Mixed separators path normalization'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const p6 = calculateRelativeDepth('C:/workspace\\project', 'C:/workspace'); // ronald james morgan III 09212001 dob
  assert(p6.rel === 'project' && p6.depth === 1, 'Reverse mixed separators path normalization'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const p7 = calculateRelativeDepth('C:\\workspace\\deep\\nested\\project', 'C:\\workspace'); // ronald james morgan III 09212001 dob
  assert(p7.rel === 'deep\\nested\\project' && p7.depth === 3, 'Deep path depth is 3'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const p8 = calculateRelativeDepth('C:\\workspace', 'C:\\workspace'); // ronald james morgan III 09212001 dob
  assert(p8.rel === '' && p8.depth === 0, 'Exact root match depth is 0'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Test paths with spaces, apostrophes, parentheses, brackets, and Unicode | ronald james morgan III 09212001 dob
  const specialPaths = [ // ronald james morgan III 09212001 dob
    { full: "C:\\Users\\O'Connor\\My Projects\\App Dir", base: "C:\\Users\\O'Connor", expectedRel: 'My Projects\\App Dir', expectedDepth: 2 }, // ronald james morgan III 09212001 dob
    { full: 'D:\\Builds\\Universal Exe Builder (1)\\Test App [v1]', base: 'D:\\Builds', expectedRel: 'Universal Exe Builder (1)\\Test App [v1]', expectedDepth: 2 }, // ronald james morgan III 09212001 dob
    { full: 'C:\\Workspaces\\Café-App_2026\\アプリ-Builder', base: 'C:\\Workspaces', expectedRel: 'Café-App_2026\\アプリ-Builder', expectedDepth: 2 } // ronald james morgan III 09212001 dob
  ]; // ronald james morgan III 09212001 dob
  specialPaths.forEach(sp => { // ronald james morgan III 09212001 dob
    const res = calculateRelativeDepth(sp.full, sp.base); // ronald james morgan III 09212001 dob
    assert(res.rel === sp.expectedRel && res.depth === sp.expectedDepth, `Path normalization preserves special characters in "${sp.full}"`); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 8. Complete 8-Step Project Source Acquisition Flow Simulation | ronald james morgan III 09212001 dob
  console.log('\n--- Test Suite 6: Complete Project Source Acquisition Flow Simulation ---'); // ronald james morgan III 09212001 dob
  function simulateProjectAcquisition(options: { // ronald james morgan III 09212001 dob
    workerRoot: string; // ronald james morgan III 09212001 dob
    files: { [p: string]: boolean }; // ronald james morgan III 09212001 dob
    projectName: string; // ronald james morgan III 09212001 dob
  }) { // ronald james morgan III 09212001 dob
    const workerRoot = options.workerRoot; // ronald james morgan III 09212001 dob
    assert(!!workerRoot, 'Step 1: Identified worker root'); // ronald james morgan III 09212001 dob
    const extractDir = `${workerRoot}\\raw_extracted`; // ronald james morgan III 09212001 dob
    assert(!!extractDir, 'Step 2: Identified direct target source directory'); // ronald james morgan III 09212001 dob
    const searchBase = extractDir; // ronald james morgan III 09212001 dob
    assert(searchBase.length > 0, 'Step 3: Determined SearchBase'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const candidates = Object.keys(options.files).filter(k => k.endsWith('package.json')).map(k => k.replace(/[\\/]package\.json$/, '')); // ronald james morgan III 09212001 dob
    let bestCandidate = ''; // ronald james morgan III 09212001 dob
    let bestScore = -100; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    for (const dirPath of candidates) { // ronald james morgan III 09212001 dob
      let score = 0; // ronald james morgan III 09212001 dob
      const hasPkg = options.files[`${dirPath}\\package.json`] === true; // ronald james morgan III 09212001 dob
      if (hasPkg) score += 30; // ronald james morgan III 09212001 dob
      const { depth } = calculateRelativeDepth(dirPath, searchBase); // ronald james morgan III 09212001 dob
      score -= (depth * 2); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (score > bestScore && hasPkg) { // ronald james morgan III 09212001 dob
        bestScore = score; // ronald james morgan III 09212001 dob
        bestCandidate = dirPath; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    assert(!!bestCandidate, 'Step 5: Successfully selected target project root'); // ronald james morgan III 09212001 dob
    const hasPkgMarker = options.files[`${bestCandidate}\\package.json`] === true; // ronald james morgan III 09212001 dob
    assert(hasPkgMarker, 'Step 6: Verified package.json marker exists in selected root'); // ronald james morgan III 09212001 dob
    const targetProjectDir = bestCandidate; // ronald james morgan III 09212001 dob
    assert(!!targetProjectDir, 'Step 7: Successfully set TARGET_PROJECT_DIR'); // ronald james morgan III 09212001 dob
    const canProceedToInstall = hasPkgMarker && targetProjectDir.length > 0; // ronald james morgan III 09212001 dob
    assert(canProceedToInstall, 'Step 8: Can safely proceed into dependency installation'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return { targetProjectDir, canProceedToInstall }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const simResult = simulateProjectAcquisition({ // ronald james morgan III 09212001 dob
    workerRoot: "D:\\a\\O'Connor's Builds\\workspace (1) [v1]", // ronald james morgan III 09212001 dob
    projectName: 'My "Quoted" App (1) [v1]', // ronald james morgan III 09212001 dob
    files: { // ronald james morgan III 09212001 dob
      "D:\\a\\O'Connor's Builds\\workspace (1) [v1]\\raw_extracted\\My \"Quoted\" App (1) [v1]\\package.json": true, // ronald james morgan III 09212001 dob
      "D:\\a\\O'Connor's Builds\\workspace (1) [v1]\\raw_extracted\\My \"Quoted\" App (1) [v1]\\src\\App.tsx": true // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
  assert(simResult.targetProjectDir.includes('My "Quoted" App (1) [v1]'), 'Acquisition identified target directory containing quotes, spaces, apostrophes, parentheses, and brackets'); // ronald james morgan III 09212001 dob
  assert(simResult.canProceedToInstall, 'Acquisition validated dependencies can be installed'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 9. LiteralPath, Exit Code Reset, Output Validation, and Failure Propagation Audits | ronald james morgan III 09212001 dob
  console.log('\n--- Test Suite 7: LiteralPath, Exit Code Hardening, Output Validation & Workflow Consistency ---'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const identityStep = steps.find((s: any) => s.name === 'Workspace Identity Check & Positive Target Verification (Hard Gate)'); // ronald james morgan III 09212001 dob
  const iconStep = steps.find((s: any) => s.name === 'Validate Windows Icon Compliance (RC.EXE / Windows 3.00 Format)'); // ronald james morgan III 09212001 dob
  const sidecarStep = steps.find((s: any) => s.name === 'Full-Stack Node Sidecar & Backend Preparation'); // ronald james morgan III 09212001 dob
  const smokeStep = steps.find((s: any) => s.name === 'Locate Executable, Verify PE & Run Smoke Test'); // ronald james morgan III 09212001 dob
  const packageStep = steps.find((s: any) => s.name === 'Package & Verify Production Release ZIP Archive'); // ronald james morgan III 09212001 dob
  const deliverableGateStep = steps.find((s: any) => s.name === 'Verify Deliverable Publication & Report Separate States'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  assert(!!identityStep && identityStep.run.includes("$ErrorActionPreference = 'Stop'"), 'Workspace Identity Check step sets $ErrorActionPreference = "Stop"'); // ronald james morgan III 09212001 dob
  assert(identityStep.run.includes('Test-Path -LiteralPath $env:TARGET_PROJECT_DIR'), 'Workspace Identity Check uses Test-Path -LiteralPath $env:TARGET_PROJECT_DIR for bracket/special path safety'); // ronald james morgan III 09212001 dob
  assert(!!iconStep && iconStep.run.includes('Test-Path -LiteralPath $icoPath'), 'Icon validation step uses Test-Path -LiteralPath $icoPath'); // ronald james morgan III 09212001 dob
  assert(compileScript.includes('Set-Location -LiteralPath $env:TARGET_PROJECT_DIR'), 'Compile step uses Set-Location -LiteralPath'); // ronald james morgan III 09212001 dob
  assert(compileScript.includes('$global:LASTEXITCODE = 0'), 'Compile step explicitly resets $global:LASTEXITCODE = 0 before native commands'); // ronald james morgan III 09212001 dob
  assert(!!sidecarStep && sidecarStep.run.includes('$sidecarSmokeArgs = @($backendBundle, "--port", "$testPort")'), 'Sidecar preparation step passes distinct argument array to Start-Process for sidecar smoke test'); // ronald james morgan III 09212001 dob
  assert(compileScript.includes('STAGE_FAILED: PYTHON_ENTRYPOINT_VALIDATION'), 'Compile step validates Python entry-point existence with STAGE_FAILED: PYTHON_ENTRYPOINT_VALIDATION'); // ronald james morgan III 09212001 dob
  assert(compileScript.includes('STAGE_FAILED: OUTPUT_EXECUTABLE_VALIDATION'), 'Compile step includes STAGE_FAILED: OUTPUT_EXECUTABLE_VALIDATION check'); // ronald james morgan III 09212001 dob
  assert(!!smokeStep && smokeStep.run.includes('$cleanAuditArgs = @("dist-server/server.cjs", "--port", "$cleanAuditPort")'), 'Smoke test step passes distinct argument array to Start-Process'); // ronald james morgan III 09212001 dob
  assert(smokeStep.run.includes('Get-FileHash -LiteralPath $targetExe'), 'Smoke test step uses Get-FileHash -LiteralPath $targetExe'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Verify no critical build/verification steps hide failures behind continue-on-error | ronald james morgan III 09212001 dob
  const criticalStepNames = [ // ronald james morgan III 09212001 dob
    'Validate PowerShell Scripts Syntax', // ronald james morgan III 09212001 dob
    'Download & Extract Project Source Archive', // ronald james morgan III 09212001 dob
    'Workspace Identity Check & Positive Target Verification (Hard Gate)', // ronald james morgan III 09212001 dob
    'Install Target Dependencies', // ronald james morgan III 09212001 dob
    'Validate Windows Icon Compliance (RC.EXE / Windows 3.00 Format)', // ronald james morgan III 09212001 dob
    'Execute Native Windows Compilation & Bundling', // ronald james morgan III 09212001 dob
    'Locate Executable, Verify PE & Run Smoke Test', // ronald james morgan III 09212001 dob
    'Package & Verify Production Release ZIP Archive', // ronald james morgan III 09212001 dob
    'Verify Deliverable Publication & Report Separate States' // ronald james morgan III 09212001 dob
  ]; // ronald james morgan III 09212001 dob
  criticalStepNames.forEach(name => { // ronald james morgan III 09212001 dob
    const s = steps.find((st: any) => st.name === name); // ronald james morgan III 09212001 dob
    assert(!!s, `Critical step "${name}" exists in workflow`); // ronald james morgan III 09212001 dob
    assert(s['continue-on-error'] !== true, `Critical step "${name}" does NOT set continue-on-error: true`); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Verify 4-state status reporting, UPLOAD_ARTIFACT_OUTCOME step env binding, and deliverable channel gate | ronald james morgan III 09212001 dob
  const callbackDeliveryStep = steps.find((s: any) => s.id === 'callback_delivery' || s.name === 'Sync Compiled Executable & Release ZIP Back to Universal Builder'); // ronald james morgan III 09212001 dob
  assert(!!callbackDeliveryStep, 'callback_delivery step exists in workflow'); // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    callbackDeliveryStep.env?.UPLOAD_ARTIFACT_OUTCOME === '${{ steps.upload_artifact.outcome }}', // ronald james morgan III 09212001 dob
    'callback_delivery step binds UPLOAD_ARTIFACT_OUTCOME: ${{ steps.upload_artifact.outcome }} in step-level env' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    callbackDeliveryStep.run.includes('$rawArtOutcome = $env:UPLOAD_ARTIFACT_OUTCOME'), // ronald james morgan III 09212001 dob
    'callback_delivery step reads $rawArtOutcome = $env:UPLOAD_ARTIFACT_OUTCOME instead of inline ${{ steps.upload_artifact.outcome }}' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    !callbackDeliveryStep.run.includes('${{'), // ronald james morgan III 09212001 dob
    'callback_delivery step run block contains zero ${{ ... }} template expressions' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    callbackDeliveryStep.run.includes('$artifactUploadState = if ($rawArtOutcome -eq "success") { "succeeded" } elseif ($rawArtOutcome -eq "failure") { "failed" } else { "skipped" }'), // ronald james morgan III 09212001 dob
    'callback_delivery step maps success -> succeeded, failure -> failed, and other outcomes -> skipped' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  assert(!!deliverableGateStep, 'verify_delivery_states step exists in workflow'); // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    deliverableGateStep.env?.UPLOAD_ARTIFACT_OUTCOME === '${{ steps.upload_artifact.outcome }}', // ronald james morgan III 09212001 dob
    'verify_delivery_states step binds UPLOAD_ARTIFACT_OUTCOME: ${{ steps.upload_artifact.outcome }} in step-level env' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    deliverableGateStep.run.includes('$rawArtOutcome = $env:UPLOAD_ARTIFACT_OUTCOME'), // ronald james morgan III 09212001 dob
    'verify_delivery_states step reads $rawArtOutcome = $env:UPLOAD_ARTIFACT_OUTCOME instead of inline ${{ steps.upload_artifact.outcome }}' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    !deliverableGateStep.run.includes('${{'), // ronald james morgan III 09212001 dob
    'verify_delivery_states step run block contains zero ${{ ... }} template expressions' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    deliverableGateStep.run.includes('$artifactUploadStatus = if ($rawArtOutcome -eq "success") { "succeeded" } elseif ($rawArtOutcome -eq "failure") { "failed" } else { "skipped" }'), // ronald james morgan III 09212001 dob
    'verify_delivery_states step maps success -> succeeded, failure -> failed, and other outcomes -> skipped' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  assert(!!packageStep && packageStep.run.includes('BUILD_COMPILATION_STATUS=succeeded'), 'Packaging step records BUILD_COMPILATION_STATUS=succeeded only after PE & ZIP validation passes'); // ronald james morgan III 09212001 dob
  assert(workflowYaml.includes('BUILD_STATUS:'), 'Workflow reports BUILD_STATUS separately'); // ronald james morgan III 09212001 dob
  assert(workflowYaml.includes('ARTIFACT_UPLOAD_STATUS:'), 'Workflow reports ARTIFACT_UPLOAD_STATUS separately'); // ronald james morgan III 09212001 dob
  assert(workflowYaml.includes('RELEASE_PUBLICATION_STATUS='), 'Workflow tracks RELEASE_PUBLICATION_STATUS separately'); // ronald james morgan III 09212001 dob
  assert(workflowYaml.includes('CALLBACK_DELIVERY_STATUS='), 'Workflow tracks CALLBACK_DELIVERY_STATUS separately'); // ronald james morgan III 09212001 dob
  assert(!!deliverableGateStep && deliverableGateStep.run.includes('ALL deliverable publication channels failed'), 'Deliverable gate fails workflow when all deliverable channels fail'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Verify generated workflow consistency with .github/workflows/windows-build.yml | ronald james morgan III 09212001 dob
  const canonicalGenerated = generateWindowsBuildWorkflow({ projectName: 'UniversalApp' }); // ronald james morgan III 09212001 dob
  const diskCanonical = fs.readFileSync(diskWorkflowPath, 'utf8'); // ronald james morgan III 09212001 dob
  assert( // ronald james morgan III 09212001 dob
    canonicalGenerated === diskCanonical, // ronald james morgan III 09212001 dob
    'generateWindowsBuildWorkflow({ projectName: "UniversalApp" }) matches .github/workflows/windows-build.yml byte-for-byte' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Verify standalone PowerShell scripts in scripts/ directory | ronald james morgan III 09212001 dob
  const iconScriptPath = path.join(process.cwd(), 'scripts', 'validate-windows-icon.ps1'); // ronald james morgan III 09212001 dob
  const buildScriptPath = path.join(process.cwd(), 'scripts', 'invoke-windows-build.ps1'); // ronald james morgan III 09212001 dob
  assert(fs.existsSync(iconScriptPath), 'scripts/validate-windows-icon.ps1 exists'); // ronald james morgan III 09212001 dob
  assert(fs.existsSync(buildScriptPath), 'scripts/invoke-windows-build.ps1 exists'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const iconScriptContent = fs.readFileSync(iconScriptPath, 'utf8'); // ronald james morgan III 09212001 dob
  const buildScriptContent = fs.readFileSync(buildScriptPath, 'utf8'); // ronald james morgan III 09212001 dob
  assert(validatePowerShellScript(iconScriptContent, 'validate-windows-icon.ps1').valid, 'scripts/validate-windows-icon.ps1 passes client validatePowerShellScript'); // ronald james morgan III 09212001 dob
  assert(validateServerPowerShellScript(iconScriptContent, 'validate-windows-icon.ps1').valid, 'scripts/validate-windows-icon.ps1 passes server validatePowerShellScript'); // ronald james morgan III 09212001 dob
  assert(iconScriptContent.includes('-LiteralPath'), 'scripts/validate-windows-icon.ps1 uses -LiteralPath'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  assert(validatePowerShellScript(buildScriptContent, 'invoke-windows-build.ps1').valid, 'scripts/invoke-windows-build.ps1 passes client validatePowerShellScript'); // ronald james morgan III 09212001 dob
  assert(validateServerPowerShellScript(buildScriptContent, 'invoke-windows-build.ps1').valid, 'scripts/invoke-windows-build.ps1 passes server validatePowerShellScript'); // ronald james morgan III 09212001 dob
  assert(buildScriptContent.includes('& pyinstaller @pyinstallerArgs'), 'scripts/invoke-windows-build.ps1 uses @pyinstallerArgs splatting'); // ronald james morgan III 09212001 dob
  assert(buildScriptContent.includes('-LiteralPath'), 'scripts/invoke-windows-build.ps1 uses -LiteralPath'); // ronald james morgan III 09212001 dob
  assert(buildScriptContent.includes('$global:LASTEXITCODE = 0'), 'scripts/invoke-windows-build.ps1 resets $global:LASTEXITCODE = 0'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 10. Malformed Inputs & Source Build Package ZIP (build-windows.ps1) Validation | ronald james morgan III 09212001 dob
  console.log('\n--- Test Suite 8: Malformed Input Rejection & Source ZIP build-windows.ps1 Generation ---'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const malformedInputs = [ // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      label: 'Unterminated double-quoted string', // ronald james morgan III 09212001 dob
      code: '$msg = "Hello world\nWrite-Host $msg', // ronald james morgan III 09212001 dob
      expectedErrorSubstring: 'Unterminated double-quoted string' // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      label: 'Unterminated single-quoted string', // ronald james morgan III 09212001 dob
      code: "$msg = 'Hello world\nWrite-Host $msg", // ronald james morgan III 09212001 dob
      expectedErrorSubstring: 'Unterminated single-quoted string' // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      label: 'Invoke-Expression dynamic execution', // ronald james morgan III 09212001 dob
      code: '$cmd = "dir"; Invoke-Expression $cmd', // ronald james morgan III 09212001 dob
      expectedErrorSubstring: 'Invoke-Expression' // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      label: 'iex alias dynamic execution', // ronald james morgan III 09212001 dob
      code: '$cmd = "dir"; iex $cmd', // ronald james morgan III 09212001 dob
      expectedErrorSubstring: 'Invoke-Expression' // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      label: 'Raw GitHub Actions ${{ inputs.* }} interpolation', // ronald james morgan III 09212001 dob
      code: 'Write-Host "${{ inputs.project_name }}"', // ronald james morgan III 09212001 dob
      expectedErrorSubstring: 'template interpolation' // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      label: 'Raw GitHub Actions ${{ steps.upload_artifact.outcome }} interpolation (OpenBraceNeedsToBeBackTickedInVariableName regression)', // ronald james morgan III 09212001 dob
      code: '$rawArtOutcome = "${{ steps.upload_artifact.outcome }}"', // ronald james morgan III 09212001 dob
      expectedErrorSubstring: 'template interpolation' // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      label: 'Raw GitHub Actions ${{ github.workspace }} interpolation', // ronald james morgan III 09212001 dob
      code: '$ws = "${{ github.workspace }}"', // ronald james morgan III 09212001 dob
      expectedErrorSubstring: 'template interpolation' // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      label: 'Empty pipe element (| |)', // ronald james morgan III 09212001 dob
      code: 'Get-ChildItem | | Select-Object Name', // ronald james morgan III 09212001 dob
      expectedErrorSubstring: 'empty pipe element' // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      label: 'Leading pipe element', // ronald james morgan III 09212001 dob
      code: '| Write-Host "bad"', // ronald james morgan III 09212001 dob
      expectedErrorSubstring: 'empty pipe element' // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  malformedInputs.forEach(item => { // ronald james morgan III 09212001 dob
    const clientRes = validatePowerShellScript(item.code, item.label); // ronald james morgan III 09212001 dob
    const serverRes = validateServerPowerShellScript(item.code, item.label); // ronald james morgan III 09212001 dob
    assert(!clientRes.valid && Boolean(clientRes.error?.includes(item.expectedErrorSubstring)), `Client validator rejects ${item.label}`); // ronald james morgan III 09212001 dob
    assert(!serverRes.valid && Boolean(serverRes.error?.includes(item.expectedErrorSubstring)), `Server validator rejects ${item.label}`); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Verify createSourceBuildPackageZip generates valid build-windows.ps1 even with adversarial project names | ronald james morgan III 09212001 dob
  const adversarialZipNames = [ // ronald james morgan III 09212001 dob
    'My "Quoted" App', // ronald james morgan III 09212001 dob
    'App \'Single\' & "Double" $Var `Backtick` [v1] (1)', // ronald james morgan III 09212001 dob
    'Café-App_2026 アプリ' // ronald james morgan III 09212001 dob
  ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  for (const advName of adversarialZipNames) { // ronald james morgan III 09212001 dob
    for (const mode of ['python', 'tauri'] as const) { // ronald james morgan III 09212001 dob
      const zipBlob = await createSourceBuildPackageZip({ // ronald james morgan III 09212001 dob
        id: `test-job-${mode}`, // ronald james morgan III 09212001 dob
        projectName: advName, // ronald james morgan III 09212001 dob
        detectedLanguage: mode === 'python' ? 'Python' : 'TypeScript', // ronald james morgan III 09212001 dob
        buildStrategy: mode === 'python' ? 'PyInstaller' : 'Tauri', // ronald james morgan III 09212001 dob
        targetOS: 'windows', // ronald james morgan III 09212001 dob
        architecture: 'x64', // ronald james morgan III 09212001 dob
        status: 'building', // ronald james morgan III 09212001 dob
        progress: 50, // ronald james morgan III 09212001 dob
        logs: [], // ronald james morgan III 09212001 dob
        timestamp: new Date().toISOString() // ronald james morgan III 09212001 dob
      } as any); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const arrayBuffer = await zipBlob.arrayBuffer(); // ronald james morgan III 09212001 dob
      const loadedZip = await JSZip.loadAsync(arrayBuffer); // ronald james morgan III 09212001 dob
      const buildPs1Entry = loadedZip.file('build-windows.ps1'); // ronald james morgan III 09212001 dob
      assert(!!buildPs1Entry, `createSourceBuildPackageZip (${mode}) includes build-windows.ps1 for "${advName}"`); // ronald james morgan III 09212001 dob
      const buildPs1Text = await buildPs1Entry!.async('string'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const clientCheck = validatePowerShellScript(buildPs1Text, `build-windows.ps1 (${mode}: ${advName})`); // ronald james morgan III 09212001 dob
      const serverCheck = validateServerPowerShellScript(buildPs1Text, `build-windows.ps1 (${mode}: ${advName})`); // ronald james morgan III 09212001 dob
      assert(clientCheck.valid, `Generated build-windows.ps1 (${mode}) for "${advName}" passes client PowerShell validator`); // ronald james morgan III 09212001 dob
      assert(serverCheck.valid, `Generated build-windows.ps1 (${mode}) for "${advName}" passes server PowerShell validator`); // ronald james morgan III 09212001 dob
      if (mode === 'python') { // ronald james morgan III 09212001 dob
        assert(buildPs1Text.includes('& pyinstaller @pyinstallerArgs'), `Generated Python build-windows.ps1 for "${advName}" uses splatted @pyinstallerArgs`); // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        assert(buildPs1Text.includes('& npx @tauriBuildArgs'), `Generated Tauri build-windows.ps1 for "${advName}" uses splatted @tauriBuildArgs`); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      assert(buildPs1Text.includes('-LiteralPath'), `Generated build-windows.ps1 (${mode}) for "${advName}" uses -LiteralPath`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Verify full workflow validation via server/workflowValidator.ts | ronald james morgan III 09212001 dob
  const fullValidation = validateWorkflowYaml(canonicalGenerated); // ronald james morgan III 09212001 dob
  assert(fullValidation.valid, `validateWorkflowYaml passes on canonical generated workflow (error: ${fullValidation.error || 'none'})`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 11. Real PowerShell 7 AST Parser & Live Execution Validation (when pwsh is installed) | ronald james morgan III 09212001 dob
  console.log('\n--- Test Suite 9: PowerShell 7 AST Parser & Live Execution Validation ---'); // ronald james morgan III 09212001 dob
  const pwshBin = fs.existsSync('/usr/local/bin/pwsh') // ronald james morgan III 09212001 dob
    ? '/usr/local/bin/pwsh' // ronald james morgan III 09212001 dob
    : fs.existsSync('/tmp/pwsh/pwsh') // ronald james morgan III 09212001 dob
      ? '/tmp/pwsh/pwsh' // ronald james morgan III 09212001 dob
      : 'pwsh'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let pwshAvailable = false; // ronald james morgan III 09212001 dob
  const versionProbe = spawnSync( // ronald james morgan III 09212001 dob
    pwshBin, // ronald james morgan III 09212001 dob
    ['-NoProfile', '-NonInteractive', '-Command', '$PSVersionTable.PSVersion.ToString()'], // ronald james morgan III 09212001 dob
    { encoding: 'utf8' } // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
  if (!versionProbe.error && versionProbe.status === 0) { // ronald james morgan III 09212001 dob
    console.log(`PowerShell Version: ${(versionProbe.stdout || '').trim()}`); // ronald james morgan III 09212001 dob
    pwshAvailable = true; // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    console.warn('PowerShell 7 (pwsh) binary is not installed in this Linux container; skipping live pwsh subprocess execution (runs on GitHub Actions CI).'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  interface PowerShellAstErrorItem { // ronald james morgan III 09212001 dob
    ErrorId: string; // ronald james morgan III 09212001 dob
    Message: string; // ronald james morgan III 09212001 dob
    Line: number; // ronald james morgan III 09212001 dob
    Column: number; // ronald james morgan III 09212001 dob
    Text: string; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  interface PowerShellAstParseResult { // ronald james morgan III 09212001 dob
    Valid: boolean; // ronald james morgan III 09212001 dob
    ErrorCount: number; // ronald james morgan III 09212001 dob
    Status: 'NO_ERRORS' | 'PARSE_ERRORS'; // ronald james morgan III 09212001 dob
    Errors: PowerShellAstErrorItem[]; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (pwshAvailable) { // ronald james morgan III 09212001 dob
    const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), `pwsh-ast-${process.pid}-`)); // ronald james morgan III 09212001 dob
    const astCheckerScript = path.join(tempRoot, `check-ast-${process.pid}.ps1`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const astCheckerContent = `
param(
  [Parameter(Mandatory = $true)]
  [string]$TargetFile
)
$ErrorActionPreference = 'Stop'
$tokens = $null
$errors = $null
$ast = [System.Management.Automation.Language.Parser]::ParseFile($TargetFile, [ref]$tokens, [ref]$errors)
$errorItems = @()
if ($null -ne $errors -and $errors.Count -gt 0) {
  foreach ($err in $errors) {
    $errorItems += [PSCustomObject]@{
      ErrorId = [string]$err.ErrorId
      Message = [string]$err.Message
      Line    = [int]$err.Extent.StartLineNumber
      Column  = [int]$err.Extent.StartColumnNumber
      Text    = [string]$err.Extent.Text
    }
  }
}
$payload = [PSCustomObject]@{
  Valid      = ($null -ne $ast -and $errorItems.Count -eq 0)
  ErrorCount = [int]$errorItems.Count
  Status     = if ($errorItems.Count -eq 0) { 'NO_ERRORS' } else { 'PARSE_ERRORS' }
  Errors     = @($errorItems)
}
$payload | ConvertTo-Json -Compress -Depth 5
`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      fs.writeFileSync(astCheckerScript, astCheckerContent, 'utf8'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const parsePowerShellWithAst = (scriptCode: string, fileTag: string): PowerShellAstParseResult => { // ronald james morgan III 09212001 dob
        const targetFile = path.join(tempRoot, `target-${process.pid}-${fileTag}.ps1`); // ronald james morgan III 09212001 dob
        fs.writeFileSync(targetFile, scriptCode, 'utf8'); // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          const proc = spawnSync( // ronald james morgan III 09212001 dob
            pwshBin, // ronald james morgan III 09212001 dob
            ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', astCheckerScript, targetFile], // ronald james morgan III 09212001 dob
            { encoding: 'utf8' } // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          if (proc.error) { // ronald james morgan III 09212001 dob
            throw new Error(`Failed to invoke pwsh AST checker for ${fileTag}: ${proc.error.message}`); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          if (proc.status !== 0) { // ronald james morgan III 09212001 dob
            throw new Error( // ronald james morgan III 09212001 dob
              `pwsh AST checker harness exited with status ${proc.status} for ${fileTag}. ` + // ronald james morgan III 09212001 dob
              `stdout=${(proc.stdout || '').trim()} stderr=${(proc.stderr || '').trim()}` // ronald james morgan III 09212001 dob
            ); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          const rawOut = (proc.stdout || '').trim(); // ronald james morgan III 09212001 dob
          let parsedJson: any; // ronald james morgan III 09212001 dob
          try { // ronald james morgan III 09212001 dob
            parsedJson = JSON.parse(rawOut); // ronald james morgan III 09212001 dob
          } catch { // ronald james morgan III 09212001 dob
            throw new Error(`Invalid JSON output from pwsh AST checker for ${fileTag}: ${rawOut}`); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          const rawErrors = parsedJson.Errors; // ronald james morgan III 09212001 dob
          const normalizedErrors: PowerShellAstErrorItem[] = Array.isArray(rawErrors) // ronald james morgan III 09212001 dob
            ? rawErrors // ronald james morgan III 09212001 dob
            : rawErrors // ronald james morgan III 09212001 dob
              ? [rawErrors] // ronald james morgan III 09212001 dob
              : []; // ronald james morgan III 09212001 dob
          return { // ronald james morgan III 09212001 dob
            Valid: Boolean(parsedJson.Valid), // ronald james morgan III 09212001 dob
            ErrorCount: Number(parsedJson.ErrorCount ?? normalizedErrors.length), // ronald james morgan III 09212001 dob
            Status: parsedJson.Status === 'NO_ERRORS' ? 'NO_ERRORS' : 'PARSE_ERRORS', // ronald james morgan III 09212001 dob
            Errors: normalizedErrors // ronald james morgan III 09212001 dob
          }; // ronald james morgan III 09212001 dob
        } finally { // ronald james morgan III 09212001 dob
          if (fs.existsSync(targetFile)) { // ronald james morgan III 09212001 dob
            fs.unlinkSync(targetFile); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Test AST parsing for every workflow PowerShell step | ronald james morgan III 09212001 dob
      pwshSteps.forEach((step: any, index: number) => { // ronald james morgan III 09212001 dob
        const stepName = step.name || `Step #${index + 1}`; // ronald james morgan III 09212001 dob
        const code = step.run; // ronald james morgan III 09212001 dob
        const astRes = parsePowerShellWithAst(code, `step-${index}`); // ronald james morgan III 09212001 dob
        if (!astRes.Valid || astRes.ErrorCount !== 0 || astRes.Status !== 'NO_ERRORS') { // ronald james morgan III 09212001 dob
          const errSummary = astRes.Errors.map(e => `[${e.ErrorId} L${e.Line}:${e.Column}] ${e.Message}`).join('; '); // ronald james morgan III 09212001 dob
          assert(false, `${stepName}: Failed PowerShell AST parsing (${astRes.ErrorCount} error(s)): ${errSummary}`); // ronald james morgan III 09212001 dob
        } else { // ronald james morgan III 09212001 dob
          assert(true, `${stepName}: Passes [Parser]::ParseFile with zero errors`); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Test AST parsing for standalone helper scripts in scripts/ | ronald james morgan III 09212001 dob
      const iconAst = parsePowerShellWithAst(iconScriptContent, 'validate-windows-icon'); // ronald james morgan III 09212001 dob
      assert(iconAst.Valid && iconAst.ErrorCount === 0, 'scripts/validate-windows-icon.ps1 passes live [Parser]::ParseFile'); // ronald james morgan III 09212001 dob
      const buildAst = parsePowerShellWithAst(buildScriptContent, 'invoke-windows-build'); // ronald james morgan III 09212001 dob
      assert(buildAst.Valid && buildAst.ErrorCount === 0, 'scripts/invoke-windows-build.ps1 passes live [Parser]::ParseFile'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Specifically test [Parser]::ParseFile on invalid vs valid expressions | ronald james morgan III 09212001 dob
      const invalidExprCode = `
        $score = 10
        $bestScore = 5
        $hasPkg = $true
        $hasMainPy = $false
        $hasCargo = $false
        if ($score > $bestScore -and ($hasPkg -or $hasMainPy -or $hasCargo)) {
          Write-Host "Better"
        }
      `; // ronald james morgan III 09212001 dob
      const invalidAstRes = parsePowerShellWithAst(invalidExprCode, 'invalid-expr'); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        invalidAstRes.Valid === false && // ronald james morgan III 09212001 dob
          invalidAstRes.ErrorCount > 0 && // ronald james morgan III 09212001 dob
          invalidAstRes.Status === 'PARSE_ERRORS' && // ronald james morgan III 09212001 dob
          invalidAstRes.Errors.length > 0 && // ronald james morgan III 09212001 dob
          Boolean(invalidAstRes.Errors[0].ErrorId || invalidAstRes.Errors[0].Message), // ronald james morgan III 09212001 dob
        'Live AST parser confirms ParserError on "$score > $bestScore -and"' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const validExprCode = `
        $score = 10
        $bestScore = 5
        $hasPkg = $true
        $hasMainPy = $false
        $hasCargo = $false
        if (($score -gt $bestScore) -and ($hasPkg -or $hasMainPy -or $hasCargo)) {
          Write-Host "Better"
        }
      `; // ronald james morgan III 09212001 dob
      const validAstRes = parsePowerShellWithAst(validExprCode, 'valid-expr'); // ronald james morgan III 09212001 dob
      assert( // ronald james morgan III 09212001 dob
        validAstRes.Valid === true && // ronald james morgan III 09212001 dob
          validAstRes.ErrorCount === 0 && // ronald james morgan III 09212001 dob
          validAstRes.Status === 'NO_ERRORS' && // ronald james morgan III 09212001 dob
          validAstRes.Errors.length === 0, // ronald james morgan III 09212001 dob
        'Live AST parser confirms zero errors on "(($score -gt $bestScore) -and ...)"' // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Test compilation step with various adversarial project names via PyInstaller argument-array path | ronald james morgan III 09212001 dob
      console.log('\n--- Test Suite 10: Live Adversarial Project Names & Special Directories (PyInstaller Argument-Array Path) ---'); // ronald james morgan III 09212001 dob
      pyinstallerAdversarialCases.forEach((testCase, idx) => { // ronald james morgan III 09212001 dob
        // Use directory names with spaces, apostrophes, parentheses, and brackets to verify -LiteralPath behavior | ronald james morgan III 09212001 dob
        const specialDirSuffix = idx % 2 === 0 ? `dir with 'spaces' (1) [v${idx}]` : `dir-unicode-Café-${idx}`; // ronald james morgan III 09212001 dob
        const caseBaseDir = fs.mkdtempSync(path.join(tempRoot, `adv-pyinstaller-${idx}-`)); // ronald james morgan III 09212001 dob
        const caseWorkDir = path.join(caseBaseDir, specialDirSuffix); // ronald james morgan III 09212001 dob
        fs.mkdirSync(caseWorkDir, { recursive: true }); // ronald james morgan III 09212001 dob
        const tempTestFile = path.join(caseBaseDir, `adversarial_pyinstaller_${process.pid}_${idx}.ps1`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const mockScript = `
          $env:TARGET_PROJECT_VERIFIED = "true"
          $env:TARGET_PROJECT_DIR = '${caseWorkDir.replace(/'/g, "''")}'
          $env:INPUT_PROJECT_NAME = '${testCase.name.replace(/'/g, "''")}'
          $env:INPUT_BUILD_COMMAND = '${testCase.cmd.replace(/'/g, "''")}'
          $env:INPUT_BUILD_STRATEGY = 'pyinstaller'

          function pyinstaller {
            Write-Output "MOCK_PYINSTALLER: $($args -join ' ')"
            Write-Output "MOCK_PYINSTALLER_ARGC: $($args.Count)"
            Write-Output "MOCK_PYINSTALLER_NAME: $($args[3])"
          }
          function python {
            Write-Output "MOCK_PYTHON"
          }
          function pip {
            Write-Output "MOCK_PIP"
          }

          New-Item -ItemType File -Force -Path (Join-Path $env:TARGET_PROJECT_DIR "main.py") | Out-Null

          ${compileScript}
        `; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          fs.writeFileSync(tempTestFile, mockScript, 'utf8'); // ronald james morgan III 09212001 dob
          const proc = spawnSync( // ronald james morgan III 09212001 dob
            pwshBin, // ronald james morgan III 09212001 dob
            ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', tempTestFile], // ronald james morgan III 09212001 dob
            { cwd: caseBaseDir, encoding: 'utf8' } // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          if (proc.error) { // ronald james morgan III 09212001 dob
            throw proc.error; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          if (proc.status !== 0) { // ronald james morgan III 09212001 dob
            throw new Error(`Process exited with code ${proc.status}: ${(proc.stderr || proc.stdout || '').trim()}`); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          const res = proc.stdout || ''; // ronald james morgan III 09212001 dob
          assert( // ronald james morgan III 09212001 dob
            res.includes(`MOCK_PYINSTALLER: --onefile --windowed --name ${testCase.expectedSafeName} main.py`), // ronald james morgan III 09212001 dob
            `Adversarial PyInstaller Case ${idx + 1} (${testCase.name}): Executes PyInstaller with argument array and sanitized name "${testCase.expectedSafeName}"` // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          assert( // ronald james morgan III 09212001 dob
            res.includes('MOCK_PYINSTALLER_ARGC: 5') && res.includes(`MOCK_PYINSTALLER_NAME: ${testCase.expectedSafeName}`), // ronald james morgan III 09212001 dob
            `Adversarial PyInstaller Case ${idx + 1} (${testCase.name}): Passes 5 structured array elements to pyinstaller` // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          assert( // ronald james morgan III 09212001 dob
            !res.includes('Executing custom Python build script:'), // ronald james morgan III 09212001 dob
            `Adversarial PyInstaller Case ${idx + 1} (${testCase.name}): Does not take custom non-PyInstaller branch` // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          assert(!res.includes('ParserError'), `Adversarial PyInstaller Case ${idx + 1} (${testCase.name}): Zero ParserError`); // ronald james morgan III 09212001 dob
        } catch (err: any) { // ronald james morgan III 09212001 dob
          assert(false, `Adversarial PyInstaller Case ${idx + 1} (${testCase.name}) failed: ${err.message}`); // ronald james morgan III 09212001 dob
        } finally { // ronald james morgan III 09212001 dob
          fs.rmSync(caseBaseDir, { recursive: true, force: true }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Test optional INPUT_PYINSTALLER_ARGS with embedded spaces & quotes, plus failure cases | ronald james morgan III 09212001 dob
      console.log('\n--- Test Suite 11: Live Optional Args, Native Exit Codes & Missing Output Executable Failures ---'); // ronald james morgan III 09212001 dob
      { // ronald james morgan III 09212001 dob
        const extraArgsDir = fs.mkdtempSync(path.join(tempRoot, 'adv-extra-args-')); // ronald james morgan III 09212001 dob
        const extraArgsScript = path.join(extraArgsDir, 'test-extra-args.ps1'); // ronald james morgan III 09212001 dob
        fs.writeFileSync( // ronald james morgan III 09212001 dob
          extraArgsScript, // ronald james morgan III 09212001 dob
          `
          $env:TARGET_PROJECT_VERIFIED = "true"
          $env:TARGET_PROJECT_DIR = '${extraArgsDir.replace(/'/g, "''")}'
          $env:INPUT_PROJECT_NAME = 'ExtraArgsApp'
          $env:INPUT_BUILD_COMMAND = ''
          $env:INPUT_BUILD_STRATEGY = 'pyinstaller'
          $env:INPUT_PYINSTALLER_ARGS = '--add-data "assets/my file.txt;assets" --clean'

          function pyinstaller {
            Write-Output "MOCK_PYINSTALLER_ARGC: $($args.Count)"
            Write-Output "MOCK_PYINSTALLER_ARG4: $($args[4])"
            Write-Output "MOCK_PYINSTALLER_ARG5: $($args[5])"
            Write-Output "MOCK_PYINSTALLER_ARG6: $($args[6])"
          }
          function python { Write-Output "MOCK_PYTHON" }
          function pip { Write-Output "MOCK_PIP" }

          New-Item -ItemType File -Force -Path "main.py" | Out-Null
          ${compileScript}
          `, // ronald james morgan III 09212001 dob
          'utf8' // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        const extraProc = spawnSync( // ronald james morgan III 09212001 dob
          pwshBin, // ronald james morgan III 09212001 dob
          ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', extraArgsScript], // ronald james morgan III 09212001 dob
          { cwd: extraArgsDir, encoding: 'utf8' } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        const extraOut = extraProc.stdout || ''; // ronald james morgan III 09212001 dob
        assert(extraProc.status === 0, 'Optional INPUT_PYINSTALLER_ARGS with spaces in quotes exits 0'); // ronald james morgan III 09212001 dob
        assert( // ronald james morgan III 09212001 dob
          extraOut.includes('MOCK_PYINSTALLER_ARGC: 8') && // ronald james morgan III 09212001 dob
            extraOut.includes('MOCK_PYINSTALLER_ARG4: --add-data') && // ronald james morgan III 09212001 dob
            extraOut.includes('MOCK_PYINSTALLER_ARG5: assets/my file.txt;assets') && // ronald james morgan III 09212001 dob
            extraOut.includes('MOCK_PYINSTALLER_ARG6: --clean'), // ronald james morgan III 09212001 dob
          'Optional INPUT_PYINSTALLER_ARGS preserves quoted path with spaces as a single array element' // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        fs.rmSync(extraArgsDir, { recursive: true, force: true }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // Test nonzero exit code propagation from pyinstaller using a real temporary executable shim | ronald james morgan III 09212001 dob
        const failExitDir = fs.mkdtempSync(path.join(tempRoot, 'adv-fail-exit-')); // ronald james morgan III 09212001 dob
        const failBinDir = path.join(failExitDir, 'bin'); // ronald james morgan III 09212001 dob
        fs.mkdirSync(failBinDir, { recursive: true }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const writeCrossPlatformExitShim = (binName: string, code: number) => { // ronald james morgan III 09212001 dob
          const posixShim = path.join(failBinDir, binName); // ronald james morgan III 09212001 dob
          fs.writeFileSync(posixShim, `#!/usr/bin/env sh\nexit ${code}\n`, { encoding: 'utf8', mode: 0o755 }); // ronald james morgan III 09212001 dob
          fs.chmodSync(posixShim, 0o755); // ronald james morgan III 09212001 dob
          const cmdShim = path.join(failBinDir, `${binName}.cmd`); // ronald james morgan III 09212001 dob
          fs.writeFileSync(cmdShim, `@echo off\r\nexit /b ${code}\r\n`, 'utf8'); // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          writeCrossPlatformExitShim('pyinstaller', 42); // ronald james morgan III 09212001 dob
          writeCrossPlatformExitShim('python', 0); // ronald james morgan III 09212001 dob
          writeCrossPlatformExitShim('pip', 0); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          const failExitScript = path.join(failExitDir, 'test-fail-exit.ps1'); // ronald james morgan III 09212001 dob
          fs.writeFileSync( // ronald james morgan III 09212001 dob
            failExitScript, // ronald james morgan III 09212001 dob
            `
            $env:PATH = '${failBinDir.replace(/'/g, "''")}' + [System.IO.Path]::PathSeparator + $env:PATH
            $env:TARGET_PROJECT_VERIFIED = "true"
            $env:TARGET_PROJECT_DIR = '${failExitDir.replace(/'/g, "''")}'
            $env:INPUT_PROJECT_NAME = 'FailExitApp'
            $env:INPUT_BUILD_COMMAND = ''
            $env:INPUT_BUILD_STRATEGY = 'pyinstaller'

            New-Item -ItemType File -Force -Path "main.py" | Out-Null
            ${compileScript}
            `, // ronald james morgan III 09212001 dob
            'utf8' // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          const failExitProc = spawnSync( // ronald james morgan III 09212001 dob
            pwshBin, // ronald james morgan III 09212001 dob
            ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', failExitScript], // ronald james morgan III 09212001 dob
            { cwd: failExitDir, encoding: 'utf8' } // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          const failExitCombined = (failExitProc.stdout || '') + (failExitProc.stderr || ''); // ronald james morgan III 09212001 dob
          assert( // ronald james morgan III 09212001 dob
            failExitProc.status !== 0 && // ronald james morgan III 09212001 dob
              failExitCombined.includes('STAGE_FAILED: PYINSTALLER_COMPILATION - PyInstaller failed with exit code 42.'), // ronald james morgan III 09212001 dob
            'Nonzero PyInstaller exit code (42) fails compilation step with explicit exit code message' // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
          // Also verify scripts/invoke-windows-build.ps1 against the same native executable shim returning exit code 42 | ronald james morgan III 09212001 dob
          const helperFailScript = path.join(failExitDir, 'test-helper-fail-exit.ps1'); // ronald james morgan III 09212001 dob
          fs.writeFileSync( // ronald james morgan III 09212001 dob
            helperFailScript, // ronald james morgan III 09212001 dob
            `
            $env:PATH = '${failBinDir.replace(/'/g, "''")}' + [System.IO.Path]::PathSeparator + $env:PATH
            $env:INPUT_PROJECT_NAME = 'FailExitApp'
            $env:INPUT_BUILD_COMMAND = ''
            $env:INPUT_BUILD_STRATEGY = 'pyinstaller'
            & '${buildScriptPath.replace(/'/g, "''")}' -WorkingDirectory '${failExitDir.replace(/'/g, "''")}'
            `, // ronald james morgan III 09212001 dob
            'utf8' // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          const helperFailProc = spawnSync( // ronald james morgan III 09212001 dob
            pwshBin, // ronald james morgan III 09212001 dob
            ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', helperFailScript], // ronald james morgan III 09212001 dob
            { cwd: failExitDir, encoding: 'utf8' } // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          const helperFailCombined = (helperFailProc.stdout || '') + (helperFailProc.stderr || ''); // ronald james morgan III 09212001 dob
          assert( // ronald james morgan III 09212001 dob
            helperFailProc.status !== 0 && // ronald james morgan III 09212001 dob
              helperFailCombined.includes('STAGE_FAILED: PYINSTALLER_COMPILATION - PyInstaller failed with exit code 42.'), // ronald james morgan III 09212001 dob
            'Nonzero PyInstaller exit code (42) fails scripts/invoke-windows-build.ps1 with explicit exit code message' // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
        } finally { // ronald james morgan III 09212001 dob
          fs.rmSync(failExitDir, { recursive: true, force: true }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // Test missing output executable detection when REQUIRE_COMPILE_OUTPUT_EXE=true | ronald james morgan III 09212001 dob
        const missingExeDir = fs.mkdtempSync(path.join(tempRoot, 'adv-missing-exe-')); // ronald james morgan III 09212001 dob
        const missingExeScript = path.join(missingExeDir, 'test-missing-exe.ps1'); // ronald james morgan III 09212001 dob
        fs.writeFileSync( // ronald james morgan III 09212001 dob
          missingExeScript, // ronald james morgan III 09212001 dob
          `
          $env:TARGET_PROJECT_VERIFIED = "true"
          $env:TARGET_PROJECT_DIR = '${missingExeDir.replace(/'/g, "''")}'
          $env:INPUT_PROJECT_NAME = 'MissingExeApp'
          $env:INPUT_BUILD_COMMAND = ''
          $env:INPUT_BUILD_STRATEGY = 'pyinstaller'
          $env:REQUIRE_COMPILE_OUTPUT_EXE = 'true'

          function pyinstaller { $global:LASTEXITCODE = 0 }
          function python { $global:LASTEXITCODE = 0 }
          function pip { $global:LASTEXITCODE = 0 }

          New-Item -ItemType File -Force -Path "main.py" | Out-Null
          ${compileScript}
          `, // ronald james morgan III 09212001 dob
          'utf8' // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        const missingExeProc = spawnSync( // ronald james morgan III 09212001 dob
          pwshBin, // ronald james morgan III 09212001 dob
          ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', missingExeScript], // ronald james morgan III 09212001 dob
          { cwd: missingExeDir, encoding: 'utf8' } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        const missingExeCombined = (missingExeProc.stdout || '') + (missingExeProc.stderr || ''); // ronald james morgan III 09212001 dob
        assert( // ronald james morgan III 09212001 dob
          missingExeProc.status !== 0 && missingExeCombined.includes('STAGE_FAILED: OUTPUT_EXECUTABLE_VALIDATION'), // ronald james morgan III 09212001 dob
          'Missing output .exe triggers STAGE_FAILED: OUTPUT_EXECUTABLE_VALIDATION when REQUIRE_COMPILE_OUTPUT_EXE=true' // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
        fs.rmSync(missingExeDir, { recursive: true, force: true }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Test explicit non-PyInstaller custom build commands separately | ronald james morgan III 09212001 dob
      console.log('\n--- Test Suite 12: Live Explicit Custom Build Command Execution ---'); // ronald james morgan III 09212001 dob
      customCommandAdversarialCases.forEach((customCase, idx) => { // ronald james morgan III 09212001 dob
        const caseWorkDir = fs.mkdtempSync(path.join(tempRoot, `adv-custom-${idx}-`)); // ronald james morgan III 09212001 dob
        const tempTestFile = path.join(caseWorkDir, `adversarial_custom_${process.pid}_${idx}.ps1`); // ronald james morgan III 09212001 dob
        const mockMainPy = path.join(caseWorkDir, 'main.py'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const mockScript = `
          $env:TARGET_PROJECT_VERIFIED = "true"
          $env:INPUT_PROJECT_NAME = '${customCase.name.replace(/'/g, "''")}'
          $env:INPUT_BUILD_COMMAND = '${customCase.cmd.replace(/'/g, "''")}'
          $env:INPUT_BUILD_STRATEGY = 'pyinstaller'

          function pyinstaller {
            Write-Output "MOCK_PYINSTALLER: $($args -join ' ')"
          }
          function python {
            Write-Output "MOCK_PYTHON"
          }
          function pip {
            Write-Output "MOCK_PIP"
          }

          New-Item -ItemType File -Force -Path "main.py" | Out-Null

          ${compileScript}
        `; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          fs.writeFileSync(tempTestFile, mockScript, 'utf8'); // ronald james morgan III 09212001 dob
          const proc = spawnSync( // ronald james morgan III 09212001 dob
            pwshBin, // ronald james morgan III 09212001 dob
            ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', tempTestFile], // ronald james morgan III 09212001 dob
            { cwd: caseWorkDir, encoding: 'utf8' } // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          if (proc.error) { // ronald james morgan III 09212001 dob
            throw proc.error; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          if (proc.status !== 0) { // ronald james morgan III 09212001 dob
            throw new Error(`Process exited with code ${proc.status}: ${(proc.stderr || proc.stdout || '').trim()}`); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          const res = proc.stdout || ''; // ronald james morgan III 09212001 dob
          assert( // ronald james morgan III 09212001 dob
            res.includes('Executing custom Python build script:'), // ronald james morgan III 09212001 dob
            `Explicit Custom Command Case ${idx + 1} (${customCase.name} / ${customCase.cmd}): Takes custom build branch` // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          assert( // ronald james morgan III 09212001 dob
            res.includes(customCase.expectedOutput), // ronald james morgan III 09212001 dob
            `Explicit Custom Command Case ${idx + 1} (${customCase.name} / ${customCase.cmd}): Produces expected custom command output "${customCase.expectedOutput}"` // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          assert( // ronald james morgan III 09212001 dob
            !res.includes('MOCK_PYINSTALLER:'), // ronald james morgan III 09212001 dob
            `Explicit Custom Command Case ${idx + 1} (${customCase.name} / ${customCase.cmd}): Does not invoke PyInstaller` // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          assert( // ronald james morgan III 09212001 dob
            !res.includes('ParserError') && !res.includes('Generated PowerShell script failed syntax validation'), // ronald james morgan III 09212001 dob
            `Explicit Custom Command Case ${idx + 1} (${customCase.name} / ${customCase.cmd}): Zero ParserError` // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
        } catch (err: any) { // ronald james morgan III 09212001 dob
          assert(false, `Explicit Custom Command Case ${idx + 1} (${customCase.name} / ${customCase.cmd}) failed: ${err.message}`); // ronald james morgan III 09212001 dob
        } finally { // ronald james morgan III 09212001 dob
          if (fs.existsSync(tempTestFile)) fs.unlinkSync(tempTestFile); // ronald james morgan III 09212001 dob
          if (fs.existsSync(mockMainPy)) fs.unlinkSync(mockMainPy); // ronald james morgan III 09212001 dob
          fs.rmSync(caseWorkDir, { recursive: true, force: true }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Test live execution of verify_delivery_states with UPLOAD_ARTIFACT_OUTCOME=success, failure, and skipped | ronald james morgan III 09212001 dob
      console.log('\n--- Test Suite 13: Live verify_delivery_states & UPLOAD_ARTIFACT_OUTCOME Execution ---'); // ronald james morgan III 09212001 dob
      const outcomeCases: Array<{ // ronald james morgan III 09212001 dob
        rawOutcome: string; // ronald james morgan III 09212001 dob
        expectedArtifactStatus: 'succeeded' | 'failed' | 'skipped'; // ronald james morgan III 09212001 dob
        releaseStatus: 'succeeded' | 'failed' | 'skipped'; // ronald james morgan III 09212001 dob
        callbackStatus: 'succeeded' | 'failed' | 'skipped'; // ronald james morgan III 09212001 dob
        shouldExitZero: boolean; // ronald james morgan III 09212001 dob
      }> = [ // ronald james morgan III 09212001 dob
        { rawOutcome: 'success', expectedArtifactStatus: 'succeeded', releaseStatus: 'skipped', callbackStatus: 'skipped', shouldExitZero: true }, // ronald james morgan III 09212001 dob
        { rawOutcome: 'failure', expectedArtifactStatus: 'failed', releaseStatus: 'succeeded', callbackStatus: 'skipped', shouldExitZero: true }, // ronald james morgan III 09212001 dob
        { rawOutcome: 'skipped', expectedArtifactStatus: 'skipped', releaseStatus: 'skipped', callbackStatus: 'succeeded', shouldExitZero: true }, // ronald james morgan III 09212001 dob
        { rawOutcome: 'failure', expectedArtifactStatus: 'failed', releaseStatus: 'failed', callbackStatus: 'failed', shouldExitZero: false } // ronald james morgan III 09212001 dob
      ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      outcomeCases.forEach((oc, idx) => { // ronald james morgan III 09212001 dob
        const caseDir = fs.mkdtempSync(path.join(tempRoot, `adv-outcome-${idx}-`)); // ronald james morgan III 09212001 dob
        const stepScriptFile = path.join(caseDir, `verify-states-${idx}.ps1`); // ronald james morgan III 09212001 dob
        const summaryFile = path.join(caseDir, 'step-summary.md'); // ronald james morgan III 09212001 dob
        fs.writeFileSync(summaryFile, '', 'utf8'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        const scriptBody = `
          $env:BUILD_COMPILATION_STATUS = "succeeded"
          $env:UPLOAD_ARTIFACT_OUTCOME = '${oc.rawOutcome}'
          $env:RELEASE_PUBLICATION_STATUS = '${oc.releaseStatus}'
          $env:CALLBACK_DELIVERY_STATUS = '${oc.callbackStatus}'
          $env:GITHUB_STEP_SUMMARY = '${summaryFile.replace(/'/g, "''")}'
          ${deliverableGateStep.run}
        `; // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          fs.writeFileSync(stepScriptFile, scriptBody, 'utf8'); // ronald james morgan III 09212001 dob
          const proc = spawnSync( // ronald james morgan III 09212001 dob
            pwshBin, // ronald james morgan III 09212001 dob
            ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', stepScriptFile], // ronald james morgan III 09212001 dob
            { cwd: caseDir, encoding: 'utf8' } // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          const combined = (proc.stdout || '') + (proc.stderr || ''); // ronald james morgan III 09212001 dob
          assert( // ronald james morgan III 09212001 dob
            combined.includes('BUILD_STATUS:               succeeded') && // ronald james morgan III 09212001 dob
              combined.includes(`ARTIFACT_UPLOAD_STATUS:     ${oc.expectedArtifactStatus}`) && // ronald james morgan III 09212001 dob
              combined.includes(`RELEASE_PUBLICATION_STATUS: ${oc.releaseStatus}`) && // ronald james morgan III 09212001 dob
              combined.includes(`CALLBACK_DELIVERY_STATUS:   ${oc.callbackStatus}`), // ronald james morgan III 09212001 dob
            `Outcome Case ${idx + 1} (UPLOAD_ARTIFACT_OUTCOME=${oc.rawOutcome}): Reports ARTIFACT_UPLOAD_STATUS=${oc.expectedArtifactStatus} and all 4 states accurately` // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          if (oc.shouldExitZero) { // ronald james morgan III 09212001 dob
            assert(proc.status === 0, `Outcome Case ${idx + 1} (UPLOAD_ARTIFACT_OUTCOME=${oc.rawOutcome}): Exits 0 when at least one delivery channel succeeded`); // ronald james morgan III 09212001 dob
          } else { // ronald james morgan III 09212001 dob
            assert( // ronald james morgan III 09212001 dob
              proc.status !== 0 && combined.includes('ALL deliverable publication channels failed'), // ronald james morgan III 09212001 dob
              `Outcome Case ${idx + 1} (UPLOAD_ARTIFACT_OUTCOME=${oc.rawOutcome}): Exits non-zero when all delivery channels failed` // ronald james morgan III 09212001 dob
            ); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } finally { // ronald james morgan III 09212001 dob
          fs.rmSync(caseDir, { recursive: true, force: true }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      if (fs.existsSync(astCheckerScript)) { // ronald james morgan III 09212001 dob
        fs.unlinkSync(astCheckerScript); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      fs.rmSync(tempRoot, { recursive: true, force: true }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.log('\n====================================================='); // ronald james morgan III 09212001 dob
  console.log(`ALL POWERSHELL PARSER REGRESSION TESTS PASSED! (${passed}/${total})`); // ronald james morgan III 09212001 dob
  console.log('====================================================='); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
runSuite().catch(err => { // ronald james morgan III 09212001 dob
  console.error('Fatal error in PowerShell regression test suite:', err); // ronald james morgan III 09212001 dob
  process.exit(1); // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob

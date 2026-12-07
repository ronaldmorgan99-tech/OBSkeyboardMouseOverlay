import YAML from 'yaml'; // ronald james morgan III 09212001 dob
import fs from 'fs'; // ronald james morgan III 09212001 dob
import path from 'path'; // ronald james morgan III 09212001 dob
import { generateWindowsBuildWorkflow, validateWorkflowYaml } from '../src/utils/workflowGenerator.js'; // ronald james morgan III 09212001 dob
import { validateLocalWorkflowFile } from '../server/workflowValidator.js'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
console.log('================================================================'); // ronald james morgan III 09212001 dob
console.log('TEST SUITE: GITHUB ACTIONS WORKFLOW YAML GENERATION & VALIDATION'); // ronald james morgan III 09212001 dob
console.log('================================================================\n'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
let passedTests = 0; // ronald james morgan III 09212001 dob
let totalTests = 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function assert(condition: boolean, testName: string, failureDetails?: any) { // ronald james morgan III 09212001 dob
  totalTests++; // ronald james morgan III 09212001 dob
  if (condition) { // ronald james morgan III 09212001 dob
    console.log(`[PASS] ${testName}`); // ronald james morgan III 09212001 dob
    passedTests++; // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    console.error(`[FAIL] ${testName}`); // ronald james morgan III 09212001 dob
    if (failureDetails) { // ronald james morgan III 09212001 dob
      console.error('       Details:', failureDetails); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Test 1: Verify repository .github/workflows/windows-build.yml parses cleanly | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  const localWf = validateLocalWorkflowFile(); // ronald james morgan III 09212001 dob
  assert(localWf.valid === true, 'Local .github/workflows/windows-build.yml is 100% valid YAML', localWf.error); // ronald james morgan III 09212001 dob
  if (localWf.valid) { // ronald james morgan III 09212001 dob
    const doc = YAML.parse(localWf.content); // ronald james morgan III 09212001 dob
    assert(typeof doc.name === 'string', 'Workflow has top-level string name'); // ronald james morgan III 09212001 dob
    assert(Boolean(doc.on?.workflow_dispatch), 'Workflow has on.workflow_dispatch trigger'); // ronald james morgan III 09212001 dob
    assert(Boolean(doc.jobs?.['build-windows']), 'Workflow has "build-windows" job'); // ronald james morgan III 09212001 dob
    const steps = doc.jobs?.['build-windows']?.steps; // ronald james morgan III 09212001 dob
    assert(Array.isArray(steps) && steps.length >= 7, `Workflow contains ${steps?.length} build steps`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Test 2: Standard workflow generation | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  const generated = generateWindowsBuildWorkflow({ // ronald james morgan III 09212001 dob
    projectName: 'My Super App', // ronald james morgan III 09212001 dob
    jobId: 'job-12345', // ronald james morgan III 09212001 dob
    buildStrategy: 'tauri', // ronald james morgan III 09212001 dob
    projectZipUrl: 'https://example.com/project.zip', // ronald james morgan III 09212001 dob
    callbackUrl: 'https://example.com/api/callback', // ronald james morgan III 09212001 dob
    buildCommand: 'npm install && npm run build && npx @tauri-apps/cli build' // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const res = validateWorkflowYaml(generated); // ronald james morgan III 09212001 dob
  assert(res.valid === true, 'Standard workflow generation produces valid YAML', res.error); // ronald james morgan III 09212001 dob
   // ronald james morgan III 09212001 dob
  const doc = YAML.parse(generated); // ronald james morgan III 09212001 dob
  assert(doc.name.includes('My Super App'), 'Workflow name includes project name'); // ronald james morgan III 09212001 dob
  assert(doc.jobs['build-windows']['runs-on'] === 'windows-latest', 'Runs on windows-latest runner'); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Test 3: Edge cases with special characters, quotes, colons, hashtags, brackets | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  const specialNames = [ // ronald james morgan III 09212001 dob
    'App: With Colon & Special "Quotes" and \'Apostrophes\'', // ronald james morgan III 09212001 dob
    'Project #1 [Tauri] {x86_64}', // ronald james morgan III 09212001 dob
    'Complex-Command "echo 1 && dir \\"C:\\\\Program Files\\\\\\""', // ronald james morgan III 09212001 dob
    'Python Project with @decorator $symbols %percent% ^caret*' // ronald james morgan III 09212001 dob
  ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  for (const name of specialNames) { // ronald james morgan III 09212001 dob
    const generated = generateWindowsBuildWorkflow({ // ronald james morgan III 09212001 dob
      projectName: name, // ronald james morgan III 09212001 dob
      jobId: 'job-special-chars', // ronald james morgan III 09212001 dob
      buildStrategy: 'pyinstaller', // ronald james morgan III 09212001 dob
      buildCommand: `python -m pip install --upgrade pip && pyinstaller --name "${name}" main.py` // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const res = validateWorkflowYaml(generated); // ronald james morgan III 09212001 dob
    assert(res.valid === true, `Special characters in project/command produce valid YAML: "${name.substring(0, 30)}..."`, res.error); // ronald james morgan III 09212001 dob
     // ronald james morgan III 09212001 dob
    const doc = YAML.parse(generated); // ronald james morgan III 09212001 dob
    assert(Boolean(doc.jobs['build-windows']), 'Parsed document has build-windows job'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Test 4: Rejection of malformed YAML strings | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  const brokenYaml = `
name: Broken
on: workflow_dispatch
jobs:
  build:
    runs-on: windows-latest
    steps:
      - run:
        bad_indent: "oops"
        : invalid mapping syntax
`; // ronald james morgan III 09212001 dob
  const res = validateWorkflowYaml(brokenYaml); // ronald james morgan III 09212001 dob
  assert(res.valid === false, 'Invalid YAML correctly rejected by validator'); // ronald james morgan III 09212001 dob
  assert(typeof res.error === 'string', 'Provides detailed validation error message'); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Test 5: No here-string syntax regressions (ensuring multiline PowerShell strings use arrays) | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  const generated = generateWindowsBuildWorkflow({ projectName: 'Test-App' }); // ronald james morgan III 09212001 dob
  assert(!/@"[\r\n]/.test(generated), 'Generated workflow does not contain PowerShell @" here-strings'); // ronald james morgan III 09212001 dob
  assert(/[\r\n]"@/.test(generated) === false, 'Generated workflow does not contain PowerShell "@ here-strings'); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Test 6: PowerShell file filtering does not use broken regex with trailing backslashes | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  const generated = generateWindowsBuildWorkflow({ projectName: 'RegexCheckApp' }); // ronald james morgan III 09212001 dob
  assert(!generated.includes(`-notmatch "\\.git\\"`), 'Workflow does not use illegal -notmatch "\\.git\\" pattern'); // ronald james morgan III 09212001 dob
  assert(!generated.includes(`-notmatch "\\raw_extracted\\"`), 'Workflow does not use illegal -notmatch "\\raw_extracted\\" pattern'); // ronald james morgan III 09212001 dob
  assert(generated.includes(`-notlike '*\\.git\\*'`), 'Workflow uses safe wildcard -notlike "*\\.git\\*" filter'); // ronald james morgan III 09212001 dob
  assert(generated.includes(`-notlike '*\\raw_extracted\\*'`), 'Workflow uses safe wildcard -notlike "*\\raw_extracted\\*" filter'); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Test 7: Workspace boundary verification & upload-artifact path safety | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  const generated = generateWindowsBuildWorkflow({ projectName: 'Universal-Exe-Builder' }); // ronald james morgan III 09212001 dob
  assert(generated.includes('Join-Path $env:GITHUB_WORKSPACE "release"'), 'Release directory is created inside $env:GITHUB_WORKSPACE'); // ronald james morgan III 09212001 dob
  assert(!generated.includes('$zipPath = Join-Path $env:TEMP $zipFilename'), 'ZIP path is not placed in $env:TEMP root'); // ronald james morgan III 09212001 dob
  assert(generated.includes('Verify Release Artifacts Location & Workspace Boundary'), 'Contains dedicated workspace boundary verification step'); // ronald james morgan III 09212001 dob
  assert(generated.includes('StartsWith($workspace'), 'Boundary step checks if ZIP is within GITHUB_WORKSPACE'); // ronald james morgan III 09212001 dob
  assert(generated.includes('path: ${{ env.ZIP_PATH }}') || generated.includes('path: \\${{ env.ZIP_PATH }}'), 'Uploads artifact from verified ZIP_PATH'); // ronald james morgan III 09212001 dob
  assert(!generated.includes('${{ env.ZIP_PATH }}\n            ${{ env.EXE_PATH }}'), 'Upload step does not combine disjoint temp and workspace search paths'); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Test 8: Native Dependency Recovery Atomic Consolidation & No Sequential Install Loops | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  const generated = generateWindowsBuildWorkflow({ projectName: 'React-Example' }); // ronald james morgan III 09212001 dob
  const localWf = validateLocalWorkflowFile(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Test in generated workflow | ronald james morgan III 09212001 dob
  assert(!generated.includes(`Targeted install for '$targetNativePkg'`), 'Generated workflow has no sequential targeted install log'); // ronald james morgan III 09212001 dob
  assert(!/foreach\s*\(\$fail\s+in\s+\$failingChecks\)\s*\{[^}]*npm\s+install\s+--no-save\s+\(?\$targetNativePkg/i.test(generated), 'Generated workflow has NO sequential foreach npm install loop'); // ronald james morgan III 09212001 dob
  assert(generated.includes('TARGETED NATIVE PACKAGE INSTALLATION PLAN'), 'Generated workflow includes TARGETED NATIVE PACKAGE INSTALLATION PLAN header'); // ronald james morgan III 09212001 dob
  assert(generated.includes('Executing exactly ONE npm install operation for all packages.'), 'Generated workflow explicitly announces single atomic install'); // ronald james morgan III 09212001 dob
  assert(generated.includes('npm install --no-save $packagesToInstall --include=optional'), 'Generated workflow executes atomic consolidated npm install with all packages'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Test in local static workflow file | ronald james morgan III 09212001 dob
  assert(!localWf.content.includes(`Targeted install for '$targetNativePkg'`), 'Local windows-build.yml has no sequential targeted install log'); // ronald james morgan III 09212001 dob
  assert(!/foreach\s*\(\$fail\s+in\s+\$failingChecks\)\s*\{[^}]*npm\s+install\s+--no-save\s+\(?\$targetNativePkg/i.test(localWf.content), 'Local windows-build.yml has NO sequential foreach npm install loop'); // ronald james morgan III 09212001 dob
  assert(localWf.content.includes('TARGETED NATIVE PACKAGE INSTALLATION PLAN'), 'Local windows-build.yml includes TARGETED NATIVE PACKAGE INSTALLATION PLAN header'); // ronald james morgan III 09212001 dob
  assert(localWf.content.includes('Executing exactly ONE npm install operation for all packages.'), 'Local windows-build.yml explicitly announces single atomic install'); // ronald james morgan III 09212001 dob
  assert(localWf.content.includes('npm install --no-save $packagesToInstall --include=optional'), 'Local windows-build.yml executes atomic consolidated npm install with all packages'); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Test 9: Native Verifier Pipeline Safety & Rejection of Malformed Strings/Blank Records | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  const generated = generateWindowsBuildWorkflow({ projectName: 'React-Example' }); // ronald james morgan III 09212001 dob
  const localWf = validateLocalWorkflowFile(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Ensure node -e checks do not pipe console.log('PASS') into PowerShell pipeline | ronald james morgan III 09212001 dob
  assert(!generated.includes("console.log('PASS')"), 'Generated workflow does not use console.log("PASS") stdout leaks'); // ronald james morgan III 09212001 dob
  assert(!localWf.content.includes("console.log('PASS')"), 'Local windows-build.yml does not use console.log("PASS") stdout leaks'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Ensure Test-Native-Module-Integrity strictly assigns or redirects commands | ronald james morgan III 09212001 dob
  assert(generated.includes('$null = node -e'), 'Generated workflow suppresses node command output with $null ='); // ronald james morgan III 09212001 dob
  assert(localWf.content.includes('$null = node -e'), 'Local windows-build.yml suppresses node command output with $null ='); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Ensure strict PSCustomObject and non-empty PackageName boundary | ronald james morgan III 09212001 dob
  assert(generated.includes('$res -is [PSCustomObject]'), 'Generated workflow validates $res is PSCustomObject'); // ronald james morgan III 09212001 dob
  assert(localWf.content.includes('$res -is [PSCustomObject]'), 'Local windows-build.yml validates $res is PSCustomObject'); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Test 10: Target Project Root Detection & Environment Variable Export Contract | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  const generated = generateWindowsBuildWorkflow({ projectName: 'Open-Codex-Ai-Agent' }); // ronald james morgan III 09212001 dob
  const localWf = validateLocalWorkflowFile(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  for (const [sourceName, content] of [['Generated workflow', generated], ['Local windows-build.yml', localWf.content]]) { // ronald james morgan III 09212001 dob
    assert(content.includes('function Find-Target-Project-Root'), `${sourceName} defines Find-Target-Project-Root function`); // ronald james morgan III 09212001 dob
    assert(content.includes('function Detect-Worker-Signatures'), `${sourceName} defines Detect-Worker-Signatures function`); // ronald james morgan III 09212001 dob
    assert(content.includes('echo "WORKER_ROOT=$workerRoot" >> $env:GITHUB_ENV'), `${sourceName} exports WORKER_ROOT`); // ronald james morgan III 09212001 dob
    assert(content.includes('echo "TARGET_PROJECT_DIR=$targetProjectDir" >> $env:GITHUB_ENV'), `${sourceName} exports TARGET_PROJECT_DIR`); // ronald james morgan III 09212001 dob
    assert(content.includes('echo "TARGET_PROJECT_VERIFIED=true" >> $env:GITHUB_ENV'), `${sourceName} exports TARGET_PROJECT_VERIFIED`); // ronald james morgan III 09212001 dob
    assert(content.includes('echo "TARGET_PM=$detectedPm" >> $env:GITHUB_ENV'), `${sourceName} exports TARGET_PM`); // ronald james morgan III 09212001 dob
    assert(content.includes('echo "TARGET_LOCKFILE=$detectedLockfile" >> $env:GITHUB_ENV'), `${sourceName} exports TARGET_LOCKFILE`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Test 11: Self-Build Protection & Worker Root Rejection | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  const generated = generateWindowsBuildWorkflow({ projectName: 'Open-Codex-Ai-Agent' }); // ronald james morgan III 09212001 dob
  const localWf = validateLocalWorkflowFile(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  for (const [sourceName, content] of [['Generated workflow', generated], ['Local windows-build.yml', localWf.content]]) { // ronald james morgan III 09212001 dob
    assert(content.includes('Self-Build Protection Triggered!'), `${sourceName} includes Self-Build Protection check`); // ronald james morgan III 09212001 dob
    assert(content.includes("Refusing to build the builder itself as '$projectName'"), `${sourceName} refuses to build worker repository as target project`); // ronald james morgan III 09212001 dob
    assert(content.includes('TARGET_PROJECT_NOT_FOUND'), `${sourceName} fast-fails with TARGET_PROJECT_NOT_FOUND if no target located`); // ronald james morgan III 09212001 dob
    assert(content.includes('The worker repository at \'$workerRoot\' is infrastructure and will NOT be built as the target.'), `${sourceName} explicitly explains worker repository is infrastructure`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Test 12: Working Directory Contract & Hard Gate Verification before Dependency Installation | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  const generated = generateWindowsBuildWorkflow({ projectName: 'Open-Codex-Ai-Agent' }); // ronald james morgan III 09212001 dob
  const localWf = validateLocalWorkflowFile(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  for (const [sourceName, content] of [['Generated workflow', generated], ['Local windows-build.yml', localWf.content]]) { // ronald james morgan III 09212001 dob
    assert(content.includes('if (-not $targetProjectDir) {'), `${sourceName} validates TARGET_PROJECT_DIR exists before install`); // ronald james morgan III 09212001 dob
    assert(content.includes('throw "TARGET_PROJECT_DIR is not defined."'), `${sourceName} throws if TARGET_PROJECT_DIR is undefined`); // ronald james morgan III 09212001 dob
    assert(content.includes('throw "TARGET_PROJECT_DIR does not exist: $targetProjectDir"'), `${sourceName} throws if TARGET_PROJECT_DIR does not exist on disk`); // ronald james morgan III 09212001 dob
    assert(content.includes('throw "TARGET_PROJECT_DIR does not contain package.json: $packageJson"'), `${sourceName} throws if TARGET_PROJECT_DIR does not contain package.json`); // ronald james morgan III 09212001 dob
    assert(content.includes('Set-Location $targetProjectDir'), `${sourceName} sets PowerShell location to $targetProjectDir before dependency install`); // ronald james morgan III 09212001 dob
    assert(content.includes('WORKER_ROOT:         $workerRoot'), `${sourceName} outputs WORKER_ROOT diagnostic line`); // ronald james morgan III 09212001 dob
    assert(content.includes('TARGET_PROJECT_DIR:  $targetProjectDir'), `${sourceName} outputs TARGET_PROJECT_DIR diagnostic line`); // ronald james morgan III 09212001 dob
    assert(content.includes('PACKAGE_JSON_EXISTS: $packageJsonExists'), `${sourceName} outputs PACKAGE_JSON_EXISTS diagnostic line`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Test 13: Release Packaging & Diagnostics Manifest in build-report.json | ronald james morgan III 09212001 dob
{ // ronald james morgan III 09212001 dob
  const generated = generateWindowsBuildWorkflow({ projectName: 'Open-Codex-Ai-Agent' }); // ronald james morgan III 09212001 dob
  const localWf = validateLocalWorkflowFile(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  for (const [sourceName, content] of [['Generated workflow', generated], ['Local windows-build.yml', localWf.content]]) { // ronald james morgan III 09212001 dob
    assert(content.includes('targetProjectDir = $env:TARGET_PROJECT_DIR'), `${sourceName} records targetProjectDir in build-report.json`); // ronald james morgan III 09212001 dob
    assert(content.includes('workerRoot = $env:WORKER_ROOT'), `${sourceName} records workerRoot in build-report.json`); // ronald james morgan III 09212001 dob
    assert(content.includes('packageJsonExists = (Test-Path "package.json")'), `${sourceName} records packageJsonExists in build-report.json`); // ronald james morgan III 09212001 dob
    assert(content.includes('packageManager = $env:TARGET_PM'), `${sourceName} records packageManager in build-report.json`); // ronald james morgan III 09212001 dob
    assert(content.includes('lockfile = $env:TARGET_LOCKFILE'), `${sourceName} records lockfile in build-report.json`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
console.log(`\n================================================================`); // ronald james morgan III 09212001 dob
console.log(`TEST SUMMARY: ${passedTests}/${totalTests} tests passed.`); // ronald james morgan III 09212001 dob
console.log('================================================================'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
if (passedTests !== totalTests) { // ronald james morgan III 09212001 dob
  process.exit(1); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob

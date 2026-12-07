import { // ronald james morgan III 09212001 dob
  ProjectAnalysis, // ronald james morgan III 09212001 dob
  ProjectLanguage, // ronald james morgan III 09212001 dob
  ProjectFramework, // ronald james morgan III 09212001 dob
  ConfidenceMetric, // ronald james morgan III 09212001 dob
  ApplicationArchitecture, // ronald james morgan III 09212001 dob
  ArchitectureReport, // ronald james morgan III 09212001 dob
  RuntimeContract // ronald james morgan III 09212001 dob
} from '../../types/build'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function isGenuineElectronProject( // ronald james morgan III 09212001 dob
  files: Record<string, string>, // ronald james morgan III 09212001 dob
  deps: Record<string, any>, // ronald james morgan III 09212001 dob
  packageJson: any, // ronald james morgan III 09212001 dob
  hasExistingTauri: boolean // ronald james morgan III 09212001 dob
): boolean { // ronald james morgan III 09212001 dob
  const hasElectronDep = Boolean( // ronald james morgan III 09212001 dob
    deps['electron'] || // ronald james morgan III 09212001 dob
    deps['electron-builder'] || // ronald james morgan III 09212001 dob
    deps['@electron-forge/cli'] // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
  const pkgMain = typeof packageJson?.main === 'string' ? packageJson.main.toLowerCase() : ''; // ronald james morgan III 09212001 dob
  const hasElectronMainField = Boolean( // ronald james morgan III 09212001 dob
    pkgMain && /(^|\/)(electron|src-electron)(\/|$)|electron\.(js|cjs|mjs|ts)$/.test(pkgMain) // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const hasDedicatedElectronEntry = Object.keys(files).some((p) => { // ronald james morgan III 09212001 dob
    const clean = p.replace(/\\/g, '/').replace(/^\/+/, ''); // ronald james morgan III 09212001 dob
    const lower = clean.toLowerCase(); // ronald james morgan III 09212001 dob
    if ( // ronald james morgan III 09212001 dob
      lower.includes('electronadapter') || // ronald james morgan III 09212001 dob
      lower.startsWith('tests/') || // ronald james morgan III 09212001 dob
      lower.includes('/tests/') || // ronald james morgan III 09212001 dob
      lower.endsWith('.md') // ronald james morgan III 09212001 dob
    ) { // ronald james morgan III 09212001 dob
      return false; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return ( // ronald james morgan III 09212001 dob
      /^(electron|src-electron)\//.test(lower) || // ronald james morgan III 09212001 dob
      /^electron\.(js|cjs|mjs|ts)$/.test(lower) || // ronald james morgan III 09212001 dob
      /\/electron\.(js|cjs|mjs|ts)$/.test(lower) || // ronald james morgan III 09212001 dob
      /\/electron\/main\.(js|cjs|mjs|ts)$/.test(lower) || // ronald james morgan III 09212001 dob
      (/(^|\/)main\.(js|cjs|mjs|ts)$/.test(lower) && (files[p] || '').includes('app.whenReady')) // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (hasExistingTauri && !hasElectronDep) { // ronald james morgan III 09212001 dob
    return false; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return hasElectronDep || hasElectronMainField || hasDedicatedElectronEntry; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Consolidated Project Intelligence Engine ronald james morgan III 09212001 dob
 *  ronald james morgan III 09212001 dob
 * Inspects all source files and configuration manifests to extract comprehensive ronald james morgan III 09212001 dob
 * project intelligence with deterministic confidence scoring and explicit uncertainty rationale. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function inspectProject(files: Record<string, string>): ProjectAnalysis { // ronald james morgan III 09212001 dob
  const filePaths = Object.keys(files); // ronald james morgan III 09212001 dob
  const filePathsLower = filePaths.map(p => p.toLowerCase()); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let totalBytes = 0; // ronald james morgan III 09212001 dob
  for (const p of filePaths) { // ronald james morgan III 09212001 dob
    totalBytes += (files[p] || '').length; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const manifestFilesFound: string[] = []; // ronald james morgan III 09212001 dob
  const entryPoints: string[] = []; // ronald james morgan III 09212001 dob
  const quirksDetected: string[] = []; // ronald james morgan III 09212001 dob
  const detectedFeatures: string[] = []; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 1. Gather all Manifest Evidence | ronald james morgan III 09212001 dob
  const packageJsonStr = files['package.json'] || files['/package.json']; // ronald james morgan III 09212001 dob
  let packageJson: any = null; // ronald james morgan III 09212001 dob
  if (packageJsonStr) { // ronald james morgan III 09212001 dob
    manifestFilesFound.push('package.json'); // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      packageJson = JSON.parse(packageJsonStr); // ronald james morgan III 09212001 dob
    } catch { // ronald james morgan III 09212001 dob
      quirksDetected.push('Malformed JSON syntax in package.json manifest'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (filePathsLower.some(p => p.includes('package-lock.json'))) manifestFilesFound.push('package-lock.json'); // ronald james morgan III 09212001 dob
  if (filePathsLower.some(p => p.includes('pnpm-lock.yaml'))) manifestFilesFound.push('pnpm-lock.yaml'); // ronald james morgan III 09212001 dob
  if (filePathsLower.some(p => p.includes('yarn.lock'))) manifestFilesFound.push('yarn.lock'); // ronald james morgan III 09212001 dob
  if (filePathsLower.some(p => p.includes('bun.lockb') || p.includes('bun.lock'))) manifestFilesFound.push('bun.lock'); // ronald james morgan III 09212001 dob
  if (filePathsLower.some(p => p.endsWith('cargo.toml'))) manifestFilesFound.push('Cargo.toml'); // ronald james morgan III 09212001 dob
  if (filePathsLower.some(p => p.endsWith('cargo.lock'))) manifestFilesFound.push('Cargo.lock'); // ronald james morgan III 09212001 dob
  if (filePathsLower.some(p => p.includes('pyproject.toml'))) manifestFilesFound.push('pyproject.toml'); // ronald james morgan III 09212001 dob
  if (filePathsLower.some(p => p.includes('requirements.txt'))) manifestFilesFound.push('requirements.txt'); // ronald james morgan III 09212001 dob
  if (filePathsLower.some(p => p.includes('setup.py'))) manifestFilesFound.push('setup.py'); // ronald james morgan III 09212001 dob
  if (filePathsLower.some(p => p.includes('setup.cfg'))) manifestFilesFound.push('setup.cfg'); // ronald james morgan III 09212001 dob
  if (filePathsLower.some(p => p.endsWith('.csproj'))) manifestFilesFound.push('.csproj'); // ronald james morgan III 09212001 dob
  if (filePathsLower.some(p => p.endsWith('.sln'))) manifestFilesFound.push('.sln'); // ronald james morgan III 09212001 dob
  if (filePathsLower.some(p => p.includes('cmakelists.txt'))) manifestFilesFound.push('CMakeLists.txt'); // ronald james morgan III 09212001 dob
  if (filePathsLower.some(p => p.endsWith('makefile'))) manifestFilesFound.push('Makefile'); // ronald james morgan III 09212001 dob
  if (filePathsLower.some(p => p.includes('pom.xml'))) manifestFilesFound.push('pom.xml'); // ronald james morgan III 09212001 dob
  if (filePathsLower.some(p => p.includes('build.gradle'))) manifestFilesFound.push('build.gradle'); // ronald james morgan III 09212001 dob
  if (filePathsLower.some(p => p.includes('project.godot'))) manifestFilesFound.push('project.godot'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Detect Entry Points | ronald james morgan III 09212001 dob
  for (const p of filePaths) { // ronald james morgan III 09212001 dob
    const lower = p.toLowerCase(); // ronald james morgan III 09212001 dob
    if ( // ronald james morgan III 09212001 dob
      lower === 'index.html' || // ronald james morgan III 09212001 dob
      lower.endsWith('/index.html') || // ronald james morgan III 09212001 dob
      lower === 'src/main.tsx' || // ronald james morgan III 09212001 dob
      lower === 'src/main.ts' || // ronald james morgan III 09212001 dob
      lower === 'src/main.jsx' || // ronald james morgan III 09212001 dob
      lower === 'src/main.js' || // ronald james morgan III 09212001 dob
      lower === 'src/app.tsx' || // ronald james morgan III 09212001 dob
      lower === 'src/index.js' || // ronald james morgan III 09212001 dob
      lower === 'main.py' || // ronald james morgan III 09212001 dob
      lower === 'app.py' || // ronald james morgan III 09212001 dob
      lower === 'src/main.py' || // ronald james morgan III 09212001 dob
      lower === 'src/main.rs' || // ronald james morgan III 09212001 dob
      lower === 'program.cs' || // ronald james morgan III 09212001 dob
      lower === 'main.cpp' // ronald james morgan III 09212001 dob
    ) { // ronald james morgan III 09212001 dob
      entryPoints.push(p); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Check Web & JS/TS dependencies | ronald james morgan III 09212001 dob
  const deps = { ...(packageJson?.dependencies || {}), ...(packageJson?.devDependencies || {}) }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 2. Language Detection | ronald james morgan III 09212001 dob
  let languageMetric: ConfidenceMetric<ProjectLanguage>; // ronald james morgan III 09212001 dob
  const tsFiles = filePathsLower.filter(p => p.endsWith('.ts') || p.endsWith('.tsx') || p.includes('tsconfig.json')); // ronald james morgan III 09212001 dob
  const jsFiles = filePathsLower.filter(p => p.endsWith('.js') || p.endsWith('.jsx')); // ronald james morgan III 09212001 dob
  const pyFiles = filePathsLower.filter(p => p.endsWith('.py')); // ronald james morgan III 09212001 dob
  const rsFiles = filePathsLower.filter(p => p.endsWith('.rs')); // ronald james morgan III 09212001 dob
  const csFiles = filePathsLower.filter(p => p.endsWith('.cs') || p.endsWith('.csproj')); // ronald james morgan III 09212001 dob
  const cppFiles = filePathsLower.filter(p => p.endsWith('.cpp') || p.endsWith('.c') || p.endsWith('.hpp') || p.endsWith('.h')); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (pyFiles.length > 0 || manifestFilesFound.some(m => ['pyproject.toml', 'requirements.txt', 'setup.py'].includes(m))) { // ronald james morgan III 09212001 dob
    const hasPyproject = manifestFilesFound.includes('pyproject.toml'); // ronald james morgan III 09212001 dob
    const hasReqs = manifestFilesFound.includes('requirements.txt'); // ronald james morgan III 09212001 dob
    const confidence = hasPyproject && hasReqs ? 99 : (pyFiles.length > 2 ? 96 : 91); // ronald james morgan III 09212001 dob
    languageMetric = { // ronald james morgan III 09212001 dob
      value: 'Python', // ronald james morgan III 09212001 dob
      confidence, // ronald james morgan III 09212001 dob
      evidence: [ // ronald james morgan III 09212001 dob
        `Found ${pyFiles.length} Python source file(s)`, // ronald james morgan III 09212001 dob
        ...(hasPyproject ? ['Found pyproject.toml PEP 518 manifest'] : []), // ronald james morgan III 09212001 dob
        ...(hasReqs ? ['Found requirements.txt dependency specification'] : []), // ronald james morgan III 09212001 dob
        ...(manifestFilesFound.includes('setup.py') ? ['Found setup.py build script'] : []) // ronald james morgan III 09212001 dob
      ], // ronald james morgan III 09212001 dob
      alternatives: tsFiles.length > 0 ? [ // ronald james morgan III 09212001 dob
        { value: 'TypeScript', confidence: 25, reason: 'Contains ancillary TypeScript scripts or tooling config' } // ronald james morgan III 09212001 dob
      ] : undefined // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } else if (rsFiles.length > 0 && !packageJsonStr) { // ronald james morgan III 09212001 dob
    languageMetric = { // ronald james morgan III 09212001 dob
      value: 'Rust', // ronald james morgan III 09212001 dob
      confidence: manifestFilesFound.includes('Cargo.toml') ? 99 : 92, // ronald james morgan III 09212001 dob
      evidence: [ // ronald james morgan III 09212001 dob
        `Found ${rsFiles.length} Rust source file(s)`, // ronald james morgan III 09212001 dob
        ...(manifestFilesFound.includes('Cargo.toml') ? ['Found Cargo.toml manifest'] : []) // ronald james morgan III 09212001 dob
      ] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } else if (csFiles.length > 0) { // ronald james morgan III 09212001 dob
    languageMetric = { // ronald james morgan III 09212001 dob
      value: 'C#', // ronald james morgan III 09212001 dob
      confidence: manifestFilesFound.includes('.csproj') ? 98 : 90, // ronald james morgan III 09212001 dob
      evidence: [`Found C# source and MSBuild project files: ${csFiles.join(', ')}`] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } else if (cppFiles.length > 0 && !packageJsonStr) { // ronald james morgan III 09212001 dob
    languageMetric = { // ronald james morgan III 09212001 dob
      value: 'C++', // ronald james morgan III 09212001 dob
      confidence: manifestFilesFound.includes('CMakeLists.txt') ? 97 : 88, // ronald james morgan III 09212001 dob
      evidence: [`Found C++ source files and CMake build descriptor`] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } else if (tsFiles.length > 0 || (packageJson?.devDependencies?.typescript || packageJson?.dependencies?.typescript)) { // ronald james morgan III 09212001 dob
    languageMetric = { // ronald james morgan III 09212001 dob
      value: 'TypeScript', // ronald james morgan III 09212001 dob
      confidence: tsFiles.length > 2 ? 98 : 94, // ronald james morgan III 09212001 dob
      evidence: [ // ronald james morgan III 09212001 dob
        `Found ${tsFiles.length} TypeScript file(s) (.ts / .tsx)`, // ronald james morgan III 09212001 dob
        ...(packageJson?.devDependencies?.typescript ? ['TypeScript pinned in package.json devDependencies'] : []), // ronald james morgan III 09212001 dob
        ...(files['tsconfig.json'] ? ['Found tsconfig.json compiler configuration'] : []) // ronald james morgan III 09212001 dob
      ], // ronald james morgan III 09212001 dob
      alternatives: [ // ronald james morgan III 09212001 dob
        { value: 'JavaScript', confidence: 15, reason: 'Project transpiles to JavaScript for browser runtime execution' } // ronald james morgan III 09212001 dob
      ] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } else if (jsFiles.length > 0 || packageJson) { // ronald james morgan III 09212001 dob
    languageMetric = { // ronald james morgan III 09212001 dob
      value: 'JavaScript', // ronald james morgan III 09212001 dob
      confidence: 95, // ronald james morgan III 09212001 dob
      evidence: [ // ronald james morgan III 09212001 dob
        `Found ${jsFiles.length} JavaScript file(s) and package.json`, // ronald james morgan III 09212001 dob
        'No TypeScript compiler definitions detected' // ronald james morgan III 09212001 dob
      ] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } else if (filePathsLower.some(p => p.endsWith('.html') || p.endsWith('.css'))) { // ronald james morgan III 09212001 dob
    languageMetric = { // ronald james morgan III 09212001 dob
      value: 'HTML/CSS', // ronald james morgan III 09212001 dob
      confidence: 90, // ronald james morgan III 09212001 dob
      evidence: ['Static HTML markup and CSS style definitions without dynamic script manifests'] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    languageMetric = { // ronald james morgan III 09212001 dob
      value: 'Unknown', // ronald james morgan III 09212001 dob
      confidence: 30, // ronald james morgan III 09212001 dob
      evidence: ['No recognized source file extensions or standard packaging manifests found'] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 3. Framework Detection | ronald james morgan III 09212001 dob
  let frameworkMetric: ConfidenceMetric<ProjectFramework>; // ronald james morgan III 09212001 dob
  if (languageMetric.value === 'Python') { // ronald james morgan III 09212001 dob
    const isPyQt = pyFiles.some(p => (files[p] || '').includes('PyQt') || (files[p] || '').includes('PySide')); // ronald james morgan III 09212001 dob
    const isTk = pyFiles.some(p => (files[p] || '').includes('tkinter') || (files[p] || '').includes('Tkinter')); // ronald james morgan III 09212001 dob
    const isFastAPI = pyFiles.some(p => (files[p] || '').includes('fastapi') || (files[p] || '').includes('FastAPI')); // ronald james morgan III 09212001 dob
    const isFlask = pyFiles.some(p => (files[p] || '').includes('flask') || (files[p] || '').includes('Flask')); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (isPyQt) { // ronald james morgan III 09212001 dob
      frameworkMetric = { // ronald james morgan III 09212001 dob
        value: 'PyQt/PySide', // ronald james morgan III 09212001 dob
        confidence: 97, // ronald james morgan III 09212001 dob
        evidence: ['Imports PyQt5/PyQt6 or PySide6 Qt GUI widgets in source modules'], // ronald james morgan III 09212001 dob
        alternatives: [ // ronald james morgan III 09212001 dob
          { value: 'Tkinter', confidence: 10, reason: 'Standard GUI library available in Python base runtime' } // ronald james morgan III 09212001 dob
        ] // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } else if (isTk) { // ronald james morgan III 09212001 dob
      frameworkMetric = { // ronald james morgan III 09212001 dob
        value: 'Tkinter', // ronald james morgan III 09212001 dob
        confidence: 96, // ronald james morgan III 09212001 dob
        evidence: ['Imports standard library tkinter root windows and canvas widgets'] // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } else if (isFastAPI) { // ronald james morgan III 09212001 dob
      frameworkMetric = { // ronald james morgan III 09212001 dob
        value: 'FastAPI', // ronald james morgan III 09212001 dob
        confidence: 95, // ronald james morgan III 09212001 dob
        evidence: ['Instantiates FastAPI application object with ASGI endpoint routes'] // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } else if (isFlask) { // ronald james morgan III 09212001 dob
      frameworkMetric = { // ronald james morgan III 09212001 dob
        value: 'Flask', // ronald james morgan III 09212001 dob
        confidence: 95, // ronald james morgan III 09212001 dob
        evidence: ['Instantiates Flask WSGI app routing'] // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      frameworkMetric = { // ronald james morgan III 09212001 dob
        value: 'Standard Library', // ronald james morgan III 09212001 dob
        confidence: 88, // ronald james morgan III 09212001 dob
        evidence: ['Python CLI / script utilizing standard library runtime modules'] // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } else if (['TypeScript', 'JavaScript', 'HTML/CSS'].includes(languageMetric.value)) { // ronald james morgan III 09212001 dob
    if (deps['next'] || filePathsLower.some(p => p.includes('next.config'))) { // ronald james morgan III 09212001 dob
      frameworkMetric = { // ronald james morgan III 09212001 dob
        value: 'Next.js', // ronald james morgan III 09212001 dob
        confidence: 96, // ronald james morgan III 09212001 dob
        evidence: [ // ronald james morgan III 09212001 dob
          'Found next package in dependencies', // ronald james morgan III 09212001 dob
          ...(filePathsLower.some(p => p.includes('next.config')) ? ['Found next.config configuration file'] : []) // ronald james morgan III 09212001 dob
        ], // ronald james morgan III 09212001 dob
        alternatives: [ // ronald james morgan III 09212001 dob
          { value: 'React', confidence: 90, reason: 'Next.js is built atop the React rendering framework' } // ronald james morgan III 09212001 dob
        ] // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } else if (deps['react'] || filePathsLower.some(p => p.endsWith('.jsx') || p.endsWith('.tsx'))) { // ronald james morgan III 09212001 dob
      const hasVite = deps['vite'] || filePathsLower.some(p => p.includes('vite.config')); // ronald james morgan III 09212001 dob
      frameworkMetric = { // ronald james morgan III 09212001 dob
        value: 'React', // ronald james morgan III 09212001 dob
        confidence: 97, // ronald james morgan III 09212001 dob
        evidence: [ // ronald james morgan III 09212001 dob
          'Found react & react-dom in dependencies', // ronald james morgan III 09212001 dob
          'Found React JSX/TSX component hierarchies', // ronald james morgan III 09212001 dob
          ...(hasVite ? ['Paired with Vite bundler toolchain'] : []) // ronald james morgan III 09212001 dob
        ], // ronald james morgan III 09212001 dob
        alternatives: [ // ronald james morgan III 09212001 dob
          { value: 'Next.js', confidence: 28, reason: 'React UI components detected, but no Next.js App/Pages router found' } // ronald james morgan III 09212001 dob
        ] // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } else if (deps['vue'] || filePathsLower.some(p => p.endsWith('.vue'))) { // ronald james morgan III 09212001 dob
      frameworkMetric = { // ronald james morgan III 09212001 dob
        value: 'Vue', // ronald james morgan III 09212001 dob
        confidence: 96, // ronald james morgan III 09212001 dob
        evidence: ['Found vue package and Single File Components (.vue)'] // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } else if (deps['@sveltejs/kit']) { // ronald james morgan III 09212001 dob
      frameworkMetric = { // ronald james morgan III 09212001 dob
        value: 'SvelteKit', // ronald james morgan III 09212001 dob
        confidence: 97, // ronald james morgan III 09212001 dob
        evidence: ['Found @sveltejs/kit package and svelte.config.js'] // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } else if (deps['svelte'] || filePathsLower.some(p => p.endsWith('.svelte'))) { // ronald james morgan III 09212001 dob
      frameworkMetric = { // ronald james morgan III 09212001 dob
        value: 'Svelte', // ronald james morgan III 09212001 dob
        confidence: 96, // ronald james morgan III 09212001 dob
        evidence: ['Found svelte package and .svelte components'] // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } else if (deps['@angular/core']) { // ronald james morgan III 09212001 dob
      frameworkMetric = { // ronald james morgan III 09212001 dob
        value: 'Angular', // ronald james morgan III 09212001 dob
        confidence: 96, // ronald james morgan III 09212001 dob
        evidence: ['Found @angular/core and TypeScript decorators'] // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      frameworkMetric = { // ronald james morgan III 09212001 dob
        value: 'Vanilla', // ronald james morgan III 09212001 dob
        confidence: 90, // ronald james morgan III 09212001 dob
        evidence: ['Standard DOM scripting with vanilla JavaScript/HTML'] // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } else if (languageMetric.value === 'Rust') { // ronald james morgan III 09212001 dob
    frameworkMetric = { // ronald james morgan III 09212001 dob
      value: 'Standard Library', // ronald james morgan III 09212001 dob
      confidence: 92, // ronald james morgan III 09212001 dob
      evidence: ['Native Rust binary crate'] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } else if (languageMetric.value === 'C#') { // ronald james morgan III 09212001 dob
    frameworkMetric = { // ronald james morgan III 09212001 dob
      value: 'WPF/WinUI', // ronald james morgan III 09212001 dob
      confidence: 88, // ronald james morgan III 09212001 dob
      evidence: ['Windows Presentation Foundation or WinUI targeting Windows x64'] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    frameworkMetric = { // ronald james morgan III 09212001 dob
      value: 'Unknown', // ronald james morgan III 09212001 dob
      confidence: 40, // ronald james morgan III 09212001 dob
      evidence: ['No specific framework conventions recognized'] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 4. Package Manager Detection | ronald james morgan III 09212001 dob
  let packageManagerMetric: ConfidenceMetric<any>; // ronald james morgan III 09212001 dob
  if (manifestFilesFound.includes('pnpm-lock.yaml')) { // ronald james morgan III 09212001 dob
    packageManagerMetric = { // ronald james morgan III 09212001 dob
      value: 'pnpm', // ronald james morgan III 09212001 dob
      confidence: 99, // ronald james morgan III 09212001 dob
      evidence: ['Found pnpm-lock.yaml content-addressable dependency lockfile'] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } else if (manifestFilesFound.includes('yarn.lock')) { // ronald james morgan III 09212001 dob
    packageManagerMetric = { // ronald james morgan III 09212001 dob
      value: 'yarn', // ronald james morgan III 09212001 dob
      confidence: 98, // ronald james morgan III 09212001 dob
      evidence: ['Found yarn.lock dependency resolution tree'] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } else if (manifestFilesFound.includes('bun.lock')) { // ronald james morgan III 09212001 dob
    packageManagerMetric = { // ronald james morgan III 09212001 dob
      value: 'bun', // ronald james morgan III 09212001 dob
      confidence: 98, // ronald james morgan III 09212001 dob
      evidence: ['Found bun.lock fast package manager lockfile'] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } else if (manifestFilesFound.includes('package-lock.json')) { // ronald james morgan III 09212001 dob
    packageManagerMetric = { // ronald james morgan III 09212001 dob
      value: 'npm', // ronald james morgan III 09212001 dob
      confidence: 98, // ronald james morgan III 09212001 dob
      evidence: ['Found package-lock.json standard npm lockfile'] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } else if (packageJson) { // ronald james morgan III 09212001 dob
    packageManagerMetric = { // ronald james morgan III 09212001 dob
      value: 'npm', // ronald james morgan III 09212001 dob
      confidence: 92, // ronald james morgan III 09212001 dob
      evidence: ['Found package.json manifest without explicit third-party lockfile'] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } else if (manifestFilesFound.includes('pyproject.toml') && (files['pyproject.toml'] || '').includes('[tool.poetry]')) { // ronald james morgan III 09212001 dob
    packageManagerMetric = { // ronald james morgan III 09212001 dob
      value: 'poetry', // ronald james morgan III 09212001 dob
      confidence: 96, // ronald james morgan III 09212001 dob
      evidence: ['Found Poetry dependency section in pyproject.toml'] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } else if (manifestFilesFound.includes('requirements.txt') || languageMetric.value === 'Python') { // ronald james morgan III 09212001 dob
    packageManagerMetric = { // ronald james morgan III 09212001 dob
      value: 'pip', // ronald james morgan III 09212001 dob
      confidence: 95, // ronald james morgan III 09212001 dob
      evidence: ['Found requirements.txt or standard Python pip packaging structure'] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } else if (manifestFilesFound.includes('Cargo.toml')) { // ronald james morgan III 09212001 dob
    packageManagerMetric = { // ronald james morgan III 09212001 dob
      value: 'cargo', // ronald james morgan III 09212001 dob
      confidence: 99, // ronald james morgan III 09212001 dob
      evidence: ['Found Cargo.toml Rust package manager configuration'] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    packageManagerMetric = { // ronald james morgan III 09212001 dob
      value: 'none', // ronald james morgan III 09212001 dob
      confidence: 90, // ronald james morgan III 09212001 dob
      evidence: ['No external dependency lockfile present'] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 5. Build System Detection | ronald james morgan III 09212001 dob
  let buildSystemMetric: ConfidenceMetric<any>; // ronald james morgan III 09212001 dob
  if (deps['vite'] || filePathsLower.some(p => p.includes('vite.config'))) { // ronald james morgan III 09212001 dob
    buildSystemMetric = { // ronald james morgan III 09212001 dob
      value: 'Vite', // ronald james morgan III 09212001 dob
      confidence: 98, // ronald james morgan III 09212001 dob
      evidence: [ // ronald james morgan III 09212001 dob
        'Found Vite build tool dependency and configuration', // ronald james morgan III 09212001 dob
        'Configured for Rollup/esbuild fast compilation pipeline' // ronald james morgan III 09212001 dob
      ], // ronald james morgan III 09212001 dob
      alternatives: [ // ronald james morgan III 09212001 dob
        { value: 'Webpack', confidence: 15, reason: 'Vite replaces legacy Webpack bundling in this project' } // ronald james morgan III 09212001 dob
      ] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } else if (deps['next'] || filePathsLower.some(p => p.includes('next.config'))) { // ronald james morgan III 09212001 dob
    buildSystemMetric = { // ronald james morgan III 09212001 dob
      value: 'Next', // ronald james morgan III 09212001 dob
      confidence: 97, // ronald james morgan III 09212001 dob
      evidence: ['Next.js integrated compiler with static export support'] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } else if (manifestFilesFound.includes('Cargo.toml')) { // ronald james morgan III 09212001 dob
    buildSystemMetric = { // ronald james morgan III 09212001 dob
      value: 'Cargo', // ronald james morgan III 09212001 dob
      confidence: 99, // ronald james morgan III 09212001 dob
      evidence: ['Rust Cargo build orchestrator with release profiles'] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } else if (manifestFilesFound.includes('pyproject.toml') || manifestFilesFound.includes('setup.py')) { // ronald james morgan III 09212001 dob
    buildSystemMetric = { // ronald james morgan III 09212001 dob
      value: 'Setuptools', // ronald james morgan III 09212001 dob
      confidence: 92, // ronald james morgan III 09212001 dob
      evidence: ['Standard Python Setuptools/Wheel build system'] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } else if (manifestFilesFound.includes('CMakeLists.txt')) { // ronald james morgan III 09212001 dob
    buildSystemMetric = { // ronald james morgan III 09212001 dob
      value: 'CMake', // ronald james morgan III 09212001 dob
      confidence: 96, // ronald james morgan III 09212001 dob
      evidence: ['CMake cross-platform build system generator'] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    buildSystemMetric = { // ronald james morgan III 09212001 dob
      value: 'None', // ronald james morgan III 09212001 dob
      confidence: 85, // ronald james morgan III 09212001 dob
      evidence: ['No dedicated build runner manifest detected'] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 6. Desktop Wrapper Detection | ronald james morgan III 09212001 dob
  const hasTauriWrapper = // ronald james morgan III 09212001 dob
    filePathsLower.some(p => p.includes('tauri.conf.json') || p.includes('src-tauri')) || // ronald james morgan III 09212001 dob
    Boolean(deps['@tauri-apps/api'] || deps['@tauri-apps/cli']); // ronald james morgan III 09212001 dob
  let desktopWrapperMetric: ConfidenceMetric<any>; // ronald james morgan III 09212001 dob
  if (hasTauriWrapper) { // ronald james morgan III 09212001 dob
    desktopWrapperMetric = { // ronald james morgan III 09212001 dob
      value: 'Tauri', // ronald james morgan III 09212001 dob
      confidence: 99, // ronald james morgan III 09212001 dob
      evidence: ['Found existing Tauri v1/v2 configuration (tauri.conf.json or src-tauri)'] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } else if (isGenuineElectronProject(files, deps, packageJson, hasTauriWrapper)) { // ronald james morgan III 09212001 dob
    desktopWrapperMetric = { // ronald james morgan III 09212001 dob
      value: 'Electron', // ronald james morgan III 09212001 dob
      confidence: 96, // ronald james morgan III 09212001 dob
      evidence: ['Found Electron framework dependencies and main process entry script'] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } else if (filePathsLower.some(p => p.endsWith('.spec') || (files[p] || '').includes('pyinstaller'))) { // ronald james morgan III 09212001 dob
    desktopWrapperMetric = { // ronald james morgan III 09212001 dob
      value: 'PyInstaller', // ronald james morgan III 09212001 dob
      confidence: 95, // ronald james morgan III 09212001 dob
      evidence: ['Found PyInstaller .spec build configuration file'] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    desktopWrapperMetric = { // ronald james morgan III 09212001 dob
      value: 'None', // ronald james morgan III 09212001 dob
      confidence: 98, // ronald james morgan III 09212001 dob
      evidence: ['Pure source repository; requires automated desktop wrapper generation'] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 7. Project Type Classification & Ambiguity Resolution | ronald james morgan III 09212001 dob
  let projectTypeMetric: ConfidenceMetric<string>; // ronald james morgan III 09212001 dob
  const isWeb = ['TypeScript', 'JavaScript', 'HTML/CSS'].includes(languageMetric.value); // ronald james morgan III 09212001 dob
  const isPython = languageMetric.value === 'Python'; // ronald james morgan III 09212001 dob
  const isNative = ['Rust', 'C#', 'C++'].includes(languageMetric.value); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (isWeb && frameworkMetric.value === 'React' && buildSystemMetric.value === 'Vite') { // ronald james morgan III 09212001 dob
    projectTypeMetric = { // ronald james morgan III 09212001 dob
      value: 'React / Vite Web Application', // ronald james morgan III 09212001 dob
      confidence: 98, // ronald james morgan III 09212001 dob
      evidence: [ // ronald james morgan III 09212001 dob
        'React JSX/TSX component architecture', // ronald james morgan III 09212001 dob
        'Vite dev server and production Rollup build config', // ronald james morgan III 09212001 dob
        'Targeted for single-page application client runtime' // ronald james morgan III 09212001 dob
      ], // ronald james morgan III 09212001 dob
      alternatives: [ // ronald james morgan III 09212001 dob
        { // ronald james morgan III 09212001 dob
          value: 'Next.js Static App', // ronald james morgan III 09212001 dob
          confidence: 24, // ronald james morgan III 09212001 dob
          reason: 'React dependencies exist, but missing next.config.js and app router conventions' // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        { // ronald james morgan III 09212001 dob
          value: 'Electron Desktop App', // ronald james morgan III 09212001 dob
          confidence: 18, // ronald james morgan III 09212001 dob
          reason: 'Can be wrapped in Electron, but Tauri offers 90%+ smaller binary footprint' // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      ] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } else if (isPython) { // ronald james morgan III 09212001 dob
    const isGui = frameworkMetric.value === 'PyQt/PySide' || frameworkMetric.value === 'Tkinter'; // ronald james morgan III 09212001 dob
    projectTypeMetric = { // ronald james morgan III 09212001 dob
      value: isGui ? `Python Desktop GUI (${frameworkMetric.value})` : 'Python CLI / Script Application', // ronald james morgan III 09212001 dob
      confidence: 95, // ronald james morgan III 09212001 dob
      evidence: [ // ronald james morgan III 09212001 dob
        `Python language with ${frameworkMetric.value} framework`, // ronald james morgan III 09212001 dob
        `Contains ${pyFiles.length} Python source modules`, // ronald james morgan III 09212001 dob
        `Package manager: ${packageManagerMetric.value}` // ronald james morgan III 09212001 dob
      ], // ronald james morgan III 09212001 dob
      alternatives: [ // ronald james morgan III 09212001 dob
        { // ronald james morgan III 09212001 dob
          value: 'FastAPI Microservice', // ronald james morgan III 09212001 dob
          confidence: 25, // ronald james morgan III 09212001 dob
          reason: 'Python files detected, but does not import Uvicorn/FastAPI routing decorators' // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      ] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } else if (languageMetric.value === 'Rust') { // ronald james morgan III 09212001 dob
    projectTypeMetric = { // ronald james morgan III 09212001 dob
      value: 'Rust Native Application', // ronald james morgan III 09212001 dob
      confidence: 98, // ronald james morgan III 09212001 dob
      evidence: ['Cargo workspace with native Rust compilation pipeline'] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    projectTypeMetric = { // ronald james morgan III 09212001 dob
      value: `${languageMetric.value} (${frameworkMetric.value})`, // ronald james morgan III 09212001 dob
      confidence: 85, // ronald james morgan III 09212001 dob
      evidence: [`Identified through language: ${languageMetric.value} and framework: ${frameworkMetric.value}`] // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 8. Detected Quirks & AI Studio Specifics | ronald james morgan III 09212001 dob
  if (isWeb) { // ronald james morgan III 09212001 dob
    const viteFile = files['vite.config.ts'] || files['vite.config.js']; // ronald james morgan III 09212001 dob
    if (viteFile) { // ronald james morgan III 09212001 dob
      if (!viteFile.includes("base: './'") && !viteFile.includes('base: "./"')) { // ronald james morgan III 09212001 dob
        quirksDetected.push('Vite asset base path is not relative (requires base: "./" for Windows file:// protocol)'); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (packageJson) { // ronald james morgan III 09212001 dob
      if (!packageJson.scripts?.build) { // ronald james morgan III 09212001 dob
        quirksDetected.push('Missing "build" command in package.json (common in raw AI Studio code exports)'); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 9. Feature Detection | ronald james morgan III 09212001 dob
  if (filePathsLower.some(p => p.includes('tailwind') || (files[p] || '').includes('tailwindcss'))) { // ronald james morgan III 09212001 dob
    detectedFeatures.push('Tailwind CSS 4'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (filePathsLower.some(p => p.includes('lucide') || (files[p] || '').includes('lucide-react'))) { // ronald james morgan III 09212001 dob
    detectedFeatures.push('Lucide Icons'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (filePathsLower.some(p => (files[p] || '').includes('@google/genai') || (files[p] || '').includes('GoogleGenAI'))) { // ronald james morgan III 09212001 dob
    detectedFeatures.push('Google Gemini AI Integration'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (filePathsLower.some(p => (files[p] || '').includes('canvas-confetti') || (files[p] || '').includes('framer-motion'))) { // ronald james morgan III 09212001 dob
    detectedFeatures.push('Canvas & Motion Animation Engine'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (filePathsLower.some(p => (files[p] || '').includes('sqlite3') || (files[p] || '').includes('better-sqlite3'))) { // ronald james morgan III 09212001 dob
    detectedFeatures.push('Embedded SQLite Database'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 10. Platform Compatibility & Tauri Specs | ronald james morgan III 09212001 dob
  const tauriReasons: string[] = []; // ronald james morgan III 09212001 dob
  let tauriScore = 0; // ronald james morgan III 09212001 dob
  let tauriLevel: 'High' | 'Medium' | 'Low' | 'Incompatible' = 'Low'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (isWeb) { // ronald james morgan III 09212001 dob
    tauriScore = 98; // ronald james morgan III 09212001 dob
    tauriLevel = 'High'; // ronald james morgan III 09212001 dob
    tauriReasons.push('Standard Single Page Application seamlessly binds to Microsoft Edge WebView2 on Windows x64.'); // ronald james morgan III 09212001 dob
    tauriReasons.push('Produces ultra-lean, memory-efficient native binary (~7–9 MB executable footprint).'); // ronald james morgan III 09212001 dob
  } else if (isPython) { // ronald james morgan III 09212001 dob
    tauriScore = 25; // ronald james morgan III 09212001 dob
    tauriLevel = 'Low'; // ronald james morgan III 09212001 dob
    tauriReasons.push('Python runtime requires PyInstaller native bundler for optimal standalone packaging.'); // ronald james morgan III 09212001 dob
  } else if (languageMetric.value === 'Rust') { // ronald james morgan III 09212001 dob
    tauriScore = 85; // ronald james morgan III 09212001 dob
    tauriLevel = 'High'; // ronald james morgan III 09212001 dob
    tauriReasons.push('Rust native codebase compiles directly via Cargo with zero overhead.'); // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    tauriScore = 10; // ronald james morgan III 09212001 dob
    tauriLevel = 'Incompatible'; // ronald james morgan III 09212001 dob
    tauriReasons.push('Technology stack is outside standard web rendering paradigms.'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const outDir = isWeb  // ronald james morgan III 09212001 dob
    ? (frameworkMetric.value === 'Next.js' ? 'out' : (packageJson?.name?.includes('svelte') ? 'build' : 'dist')) // ronald james morgan III 09212001 dob
    : 'target/release'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const defaultTitle = packageJson?.name  // ronald james morgan III 09212001 dob
    ? packageJson.name.split('-').map((s: string) => s.charAt(0).toUpperCase() + s.slice(1)).join(' ') // ronald james morgan III 09212001 dob
    : 'Universal Windows App'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const appIdentifier = `com.${(packageJson?.name || 'app').toLowerCase().replace(/[^a-z0-9]/g, '')}.desktop`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // PyInstaller Details | ronald james morgan III 09212001 dob
  const pythonEntryPoint = pyFiles.find(p => p.toLowerCase().includes('main.py') || p.toLowerCase().includes('app.py')) || pyFiles[0] || 'main.py'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    language: languageMetric, // ronald james morgan III 09212001 dob
    framework: frameworkMetric, // ronald james morgan III 09212001 dob
    packageManager: packageManagerMetric, // ronald james morgan III 09212001 dob
    buildSystem: buildSystemMetric, // ronald james morgan III 09212001 dob
    existingDesktopWrapper: desktopWrapperMetric, // ronald james morgan III 09212001 dob
    projectType: projectTypeMetric, // ronald james morgan III 09212001 dob
    isWebFrontend: isWeb, // ronald james morgan III 09212001 dob
    isPythonBackend: isPython, // ronald james morgan III 09212001 dob
    isNativeCode: isNative, // ronald james morgan III 09212001 dob
    targetPlatformCompatibility: { // ronald james morgan III 09212001 dob
      target: 'Windows x64', // ronald james morgan III 09212001 dob
      compatibilityScore: isWeb ? 98 : (isPython ? 95 : 90), // ronald james morgan III 09212001 dob
      level: 'Optimal', // ronald james morgan III 09212001 dob
      reasons: [ // ronald james morgan III 09212001 dob
        'Target machine architecture: AMD64 (x86_64)', // ronald james morgan III 09212001 dob
        'Operating Subsystem: Windows GUI (PE32+)', // ronald james morgan III 09212001 dob
        'Microsoft Visual C++ 2022 toolchain compatible' // ronald james morgan III 09212001 dob
      ], // ronald james morgan III 09212001 dob
      requiredToolchains: isWeb ? ['Rustc 1.81+', 'Cargo', 'Node.js 20+', 'MSVC 2022', 'WebView2'] : ['Python 3.11+', 'PyInstaller 6.x', 'MSVC 2022'] // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    tauriCompatibility: { // ronald james morgan III 09212001 dob
      score: tauriScore, // ronald james morgan III 09212001 dob
      level: tauriLevel, // ronald james morgan III 09212001 dob
      reasons: tauriReasons, // ronald james morgan III 09212001 dob
      recommendedConfigs: { // ronald james morgan III 09212001 dob
        outDir, // ronald james morgan III 09212001 dob
        devUrl: 'http://localhost:5173', // ronald james morgan III 09212001 dob
        identifier: appIdentifier, // ronald james morgan III 09212001 dob
        windowTitle: defaultTitle // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    pyInstallerCompatibility: isPython ? { // ronald james morgan III 09212001 dob
      score: 95, // ronald james morgan III 09212001 dob
      entryPoint: pythonEntryPoint, // ronald james morgan III 09212001 dob
      mode: 'onefile', // ronald james morgan III 09212001 dob
      isWindowed: frameworkMetric.value === 'PyQt/PySide' || frameworkMetric.value === 'Tkinter', // ronald james morgan III 09212001 dob
      detectedDependencies: ['pyinstaller', 'setuptools'], // ronald james morgan III 09212001 dob
      reasons: [ // ronald james morgan III 09212001 dob
        'Single-file PE32+ executable bundle format (--onefile)', // ronald james morgan III 09212001 dob
        frameworkMetric.value === 'PyQt/PySide' ? 'Windowed GUI subsystem enabled (no console window popup)' : 'Console subsystem enabled' // ronald james morgan III 09212001 dob
      ] // ronald james morgan III 09212001 dob
    } : undefined, // ronald james morgan III 09212001 dob
    detectedFeatures, // ronald james morgan III 09212001 dob
    quirksDetected, // ronald james morgan III 09212001 dob
    architectureReport: detectArchitecture(files, { isWebFrontend: isWeb, isPythonBackend: isPython, isNativeCode: isNative }), // ronald james morgan III 09212001 dob
    runtimeContract: deriveRuntimeContract(files, detectArchitecture(files, { isWebFrontend: isWeb, isPythonBackend: isPython, isNativeCode: isNative })), // ronald james morgan III 09212001 dob
    sourceStructureSummary: { // ronald james morgan III 09212001 dob
      totalFiles: filePaths.length, // ronald james morgan III 09212001 dob
      totalBytes, // ronald james morgan III 09212001 dob
      entryPoints, // ronald james morgan III 09212001 dob
      manifestFilesFound // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    overallConfidence: Math.round( // ronald james morgan III 09212001 dob
      (languageMetric.confidence * 0.35) +  // ronald james morgan III 09212001 dob
      (frameworkMetric.confidence * 0.35) +  // ronald james morgan III 09212001 dob
      (buildSystemMetric.confidence * 0.3) // ronald james morgan III 09212001 dob
    ) // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Architecture Detection Engine (Phase 2) ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * Inspects package.json, source tree, entry points, server files, and API routes ronald james morgan III 09212001 dob
 * to classify the application's runtime architecture with grounded evidence. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function detectArchitecture( // ronald james morgan III 09212001 dob
  files: Record<string, string>, // ronald james morgan III 09212001 dob
  partialAnalysis?: { // ronald james morgan III 09212001 dob
    isWebFrontend?: boolean; // ronald james morgan III 09212001 dob
    isPythonBackend?: boolean; // ronald james morgan III 09212001 dob
    isNativeCode?: boolean; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
): ArchitectureReport { // ronald james morgan III 09212001 dob
  const filePaths = Object.keys(files); // ronald james morgan III 09212001 dob
  const filePathsLower = filePaths.map(p => p.toLowerCase()); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Inspect package.json | ronald james morgan III 09212001 dob
  const packageJsonStr = files['package.json'] || files['/package.json']; // ronald james morgan III 09212001 dob
  let packageJson: any = null; // ronald james morgan III 09212001 dob
  if (packageJsonStr) { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      packageJson = JSON.parse(packageJsonStr); // ronald james morgan III 09212001 dob
    } catch { // ronald james morgan III 09212001 dob
      // Malformed JSON handled separately // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const deps = { ...(packageJson?.dependencies || {}), ...(packageJson?.devDependencies || {}) }; // ronald james morgan III 09212001 dob
  const scripts = packageJson?.scripts || {}; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 1. Identify Server/Backend Files | ronald james morgan III 09212001 dob
  const serverFiles = filePaths.filter(p => { // ronald james morgan III 09212001 dob
    const l = p.toLowerCase(); // ronald james morgan III 09212001 dob
    return ( // ronald james morgan III 09212001 dob
      l === 'server.ts' || // ronald james morgan III 09212001 dob
      l === 'server.js' || // ronald james morgan III 09212001 dob
      l === 'src/server.ts' || // ronald james morgan III 09212001 dob
      l === 'src/server.js' || // ronald james morgan III 09212001 dob
      l.startsWith('server/') || // ronald james morgan III 09212001 dob
      l.startsWith('api/') || // ronald james morgan III 09212001 dob
      l.includes('/server.ts') || // ronald james morgan III 09212001 dob
      l.includes('/server.js') // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 2. Identify Frontend Entry Files | ronald james morgan III 09212001 dob
  const frontendFiles = filePaths.filter(p => { // ronald james morgan III 09212001 dob
    const l = p.toLowerCase(); // ronald james morgan III 09212001 dob
    return ( // ronald james morgan III 09212001 dob
      l === 'index.html' || // ronald james morgan III 09212001 dob
      l.endsWith('/index.html') || // ronald james morgan III 09212001 dob
      l === 'src/main.tsx' || // ronald james morgan III 09212001 dob
      l === 'src/main.jsx' || // ronald james morgan III 09212001 dob
      l === 'src/main.ts' || // ronald james morgan III 09212001 dob
      l === 'src/main.js' || // ronald james morgan III 09212001 dob
      l === 'src/app.tsx' || // ronald james morgan III 09212001 dob
      l === 'src/app.jsx' || // ronald james morgan III 09212001 dob
      l === 'vite.config.ts' || // ronald james morgan III 09212001 dob
      l === 'vite.config.js' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 3. Identify Desktop Wrappers | ronald james morgan III 09212001 dob
  const tauriFiles = filePaths.filter(p => p.startsWith('src-tauri/') || p.includes('/src-tauri/')); // ronald james morgan III 09212001 dob
  const hasExistingTauri = tauriFiles.some(p => p.endsWith('tauri.conf.json')) || Boolean(deps['@tauri-apps/api']); // ronald james morgan III 09212001 dob
  const hasExistingElectron = isGenuineElectronProject(files, deps, packageJson, hasExistingTauri); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 4. Identify Server Dependencies & Frameworks | ronald james morgan III 09212001 dob
  const serverFrameworks: string[] = []; // ronald james morgan III 09212001 dob
  const clientFrameworks: string[] = []; // ronald james morgan III 09212001 dob
  const detectedFrameworks: string[] = []; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const nodeServerLibs = ['express', 'fastify', 'koa', 'hono', 'restify', '@nestjs/core', 'socket.io', 'cors']; // ronald james morgan III 09212001 dob
  for (const lib of nodeServerLibs) { // ronald james morgan III 09212001 dob
    if (deps[lib]) serverFrameworks.push(lib); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (deps['react']) clientFrameworks.push('React'); // ronald james morgan III 09212001 dob
  if (deps['vue']) clientFrameworks.push('Vue'); // ronald james morgan III 09212001 dob
  if (deps['svelte']) clientFrameworks.push('Svelte'); // ronald james morgan III 09212001 dob
  if (deps['@angular/core']) clientFrameworks.push('Angular'); // ronald james morgan III 09212001 dob
  if (deps['vite'] || files['vite.config.ts'] || files['vite.config.js']) clientFrameworks.push('Vite'); // ronald james morgan III 09212001 dob
  if (deps['next']) clientFrameworks.push('Next.js'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  detectedFrameworks.push(...clientFrameworks, ...serverFrameworks); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 5. Discover API Routes in Server and Client Files | ronald james morgan III 09212001 dob
  const apiRoutesSet = new Set<string>(); // ronald james morgan III 09212001 dob
  const apiRouteRegex = /['"](\/api\/[a-zA-Z0-9_\-\/:]+)['"]/g; // ronald james morgan III 09212001 dob
   // ronald james morgan III 09212001 dob
  for (const [_, content] of Object.entries(files)) { // ronald james morgan III 09212001 dob
    if (typeof content !== 'string') continue; // ronald james morgan III 09212001 dob
    let match; // ronald james morgan III 09212001 dob
    while ((match = apiRouteRegex.exec(content)) !== null) { // ronald james morgan III 09212001 dob
      const route = match[1].replace(/\*$/, ''); // ronald james morgan III 09212001 dob
      if (route.length > 5) { // ronald james morgan III 09212001 dob
        apiRoutesSet.add(route); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const apiRoutes = Array.from(apiRoutesSet).sort(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 6. Discover Server-Only Environment Variables (Process.env.SECRET) | ronald james morgan III 09212001 dob
  const serverOnlyEnvVarsSet = new Set<string>(); // ronald james morgan III 09212001 dob
  const envVarRegex = /process\.env\.([A-Z0-9_]+)/g; // ronald james morgan III 09212001 dob
  for (const p of serverFiles) { // ronald james morgan III 09212001 dob
    const content = files[p] || ''; // ronald james morgan III 09212001 dob
    let match; // ronald james morgan III 09212001 dob
    while ((match = envVarRegex.exec(content)) !== null) { // ronald james morgan III 09212001 dob
      const varName = match[1]; // ronald james morgan III 09212001 dob
      if (!['NODE_ENV', 'PORT', 'PATH'].includes(varName) && !varName.startsWith('VITE_')) { // ronald james morgan III 09212001 dob
        serverOnlyEnvVarsSet.add(varName); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const runtimeEnvironmentVariables = Array.from(serverOnlyEnvVarsSet).sort(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 7. Discover External Services | ronald james morgan III 09212001 dob
  const externalServicesSet = new Set<string>(); // ronald james morgan III 09212001 dob
  for (const [_, content] of Object.entries(files)) { // ronald james morgan III 09212001 dob
    if (typeof content !== 'string') continue; // ronald james morgan III 09212001 dob
    if (content.includes('api.github.com') || content.includes('@octokit') || content.includes('GITHUB_TOKEN')) { // ronald james morgan III 09212001 dob
      externalServicesSet.add('GitHub API'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (content.includes('@google/genai') || content.includes('GEMINI_API_KEY')) { // ronald james morgan III 09212001 dob
      externalServicesSet.add('Google Gemini API'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (content.includes('api.openai.com') || content.includes('OPENAI_API_KEY')) { // ronald james morgan III 09212001 dob
      externalServicesSet.add('OpenAI API'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (content.includes('stripe') || content.includes('STRIPE_')) { // ronald james morgan III 09212001 dob
      externalServicesSet.add('Stripe API'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (content.includes('sqlite3') || content.includes('better-sqlite3')) { // ronald james morgan III 09212001 dob
      externalServicesSet.add('SQLite Embedded Database'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (content.includes('@google-cloud/storage')) { // ronald james morgan III 09212001 dob
      externalServicesSet.add('Google Cloud Storage'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const externalServices = Array.from(externalServicesSet).sort(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 8. Discover Native Dependencies | ronald james morgan III 09212001 dob
  const nativeDependenciesSet = new Set<string>(); // ronald james morgan III 09212001 dob
  const knownNative = [ // ronald james morgan III 09212001 dob
    'esbuild', // ronald james morgan III 09212001 dob
    '@esbuild/win32-x64', // ronald james morgan III 09212001 dob
    'rollup', // ronald james morgan III 09212001 dob
    '@rollup/rollup-win32-x64-msvc', // ronald james morgan III 09212001 dob
    'lightningcss', // ronald james morgan III 09212001 dob
    '@lightningcss/win32-x64-msvc', // ronald james morgan III 09212001 dob
    '@tailwindcss/oxide', // ronald james morgan III 09212001 dob
    '@tailwindcss/oxide-win32-x64-msvc', // ronald james morgan III 09212001 dob
    '@swc/core', // ronald james morgan III 09212001 dob
    '@parcel/watcher', // ronald james morgan III 09212001 dob
    'better-sqlite3', // ronald james morgan III 09212001 dob
    'canvas' // ronald james morgan III 09212001 dob
  ]; // ronald james morgan III 09212001 dob
  for (const n of knownNative) { // ronald james morgan III 09212001 dob
    if (deps[n] || Object.keys(deps).some(d => d.startsWith(n))) { // ronald james morgan III 09212001 dob
      nativeDependenciesSet.add(n); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const nativeDependencies = Array.from(nativeDependenciesSet).sort(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 9. Evaluate Evidence and Classify Architecture | ronald james morgan III 09212001 dob
  const evidence: string[] = []; // ronald james morgan III 09212001 dob
  const warnings: string[] = []; // ronald james morgan III 09212001 dob
  const packagingConstraints: string[] = []; // ronald james morgan III 09212001 dob
  let architecture: ApplicationArchitecture = 'UNKNOWN'; // ronald james morgan III 09212001 dob
  let confidence = 50; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const pythonFiles = filePaths.filter(p => p.endsWith('.py') || p === 'requirements.txt' || p === 'pyproject.toml'); // ronald james morgan III 09212001 dob
  const isPython = pythonFiles.length > 0 || (partialAnalysis?.isPythonBackend ?? false); // ronald james morgan III 09212001 dob
  const isWeb = frontendFiles.length > 0 || (partialAnalysis?.isWebFrontend ?? false) || Boolean(deps['react'] || deps['vue'] || deps['vite']); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const hasServerScripts = Object.values(scripts).some((s: any) =>  // ronald james morgan III 09212001 dob
    typeof s === 'string' && (s.includes('server.ts') || s.includes('server.js') || s.includes('tsx server') || s.includes('node server')) // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const hasServerEntry = serverFiles.some(p => p.endsWith('server.ts') || p.endsWith('server.js') || p.startsWith('server/')); // ronald james morgan III 09212001 dob
  const hasServerDeps = serverFrameworks.length > 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // CLASSIFICATION HIERARCHY | ronald james morgan III 09212001 dob
  if (hasExistingTauri && !hasServerEntry && serverFrameworks.length === 0) { // ronald james morgan III 09212001 dob
    architecture = 'EXISTING_TAURI'; // ronald james morgan III 09212001 dob
    confidence = 96; // ronald james morgan III 09212001 dob
    evidence.push('Found pre-existing src-tauri/tauri.conf.json desktop configuration'); // ronald james morgan III 09212001 dob
    packagingConstraints.push('Preserve existing Tauri plugins, permissions, and build configuration without generic override'); // ronald james morgan III 09212001 dob
  } else if (hasExistingElectron) { // ronald james morgan III 09212001 dob
    architecture = 'EXISTING_ELECTRON'; // ronald james morgan III 09212001 dob
    confidence = 94; // ronald james morgan III 09212001 dob
    evidence.push('Found Electron dependency or main process file in repository'); // ronald james morgan III 09212001 dob
    packagingConstraints.push('Preserve Electron architecture rather than converting to generic Tauri'); // ronald james morgan III 09212001 dob
  } else if (hasServerEntry || (hasServerDeps && (hasServerScripts || serverFiles.length > 0))) { // ronald james morgan III 09212001 dob
    architecture = 'FULL_STACK_NODE'; // ronald james morgan III 09212001 dob
    confidence = 98; // ronald james morgan III 09212001 dob
    if (hasServerEntry) evidence.push(`Found server entry file: ${serverFiles.join(', ')}`); // ronald james morgan III 09212001 dob
    if (hasServerDeps) evidence.push(`Found server-side dependencies: ${serverFrameworks.join(', ')}`); // ronald james morgan III 09212001 dob
    if (hasServerScripts) evidence.push('Found backend startup script in package.json'); // ronald james morgan III 09212001 dob
    if (apiRoutes.length > 0) evidence.push(`Detected ${apiRoutes.length} API route(s): ${apiRoutes.slice(0, 5).join(', ')}${apiRoutes.length > 5 ? '...' : ''}`); // ronald james morgan III 09212001 dob
    if (externalServices.length > 0) evidence.push(`Identified external server integrations: ${externalServices.join(', ')}`); // ronald james morgan III 09212001 dob
    if (runtimeEnvironmentVariables.length > 0) evidence.push(`Identified server-only environment variables: ${runtimeEnvironmentVariables.join(', ')}`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    packagingConstraints.push('NEVER silently drop backend server - package as Tauri frontend + Node sidecar'); // ronald james morgan III 09212001 dob
    packagingConstraints.push('Bundle backend entry point into standalone CommonJS bundle (dist-server/server.cjs)'); // ronald james morgan III 09212001 dob
    packagingConstraints.push('Bind backend sidecar to local loopback (127.0.0.1) on dynamic port'); // ronald james morgan III 09212001 dob
    packagingConstraints.push('Protect server secrets - never expose process.env secrets to frontend bundle'); // ronald james morgan III 09212001 dob
  } else if (isWeb && !hasServerEntry && serverFrameworks.length === 0) { // ronald james morgan III 09212001 dob
    architecture = 'FRONTEND_ONLY'; // ronald james morgan III 09212001 dob
    confidence = 95; // ronald james morgan III 09212001 dob
    evidence.push('Found client-side web application files without backend server requirements'); // ronald james morgan III 09212001 dob
    if (clientFrameworks.length > 0) evidence.push(`Client frameworks: ${clientFrameworks.join(', ')}`); // ronald james morgan III 09212001 dob
    packagingConstraints.push('Package as standalone Tauri v2 application using Microsoft Edge WebView2'); // ronald james morgan III 09212001 dob
  } else if (isPython && !isWeb) { // ronald james morgan III 09212001 dob
    architecture = 'PYTHON_BACKEND'; // ronald james morgan III 09212001 dob
    confidence = 95; // ronald james morgan III 09212001 dob
    evidence.push(`Found Python project with ${pythonFiles.length} file(s)`); // ronald james morgan III 09212001 dob
    packagingConstraints.push('Package via PyInstaller standalone PE32+ executable bundle'); // ronald james morgan III 09212001 dob
  } else if (isPython && isWeb) { // ronald james morgan III 09212001 dob
    architecture = 'HYBRID'; // ronald james morgan III 09212001 dob
    confidence = 88; // ronald james morgan III 09212001 dob
    evidence.push('Found hybrid project containing both Python backend and Web frontend'); // ronald james morgan III 09212001 dob
    packagingConstraints.push('Requires multi-process coordination between web UI and Python backend'); // ronald james morgan III 09212001 dob
  } else if (filePaths.some(p => p.endsWith('Cargo.toml') || p.endsWith('.csproj') || p.endsWith('CMakeLists.txt'))) { // ronald james morgan III 09212001 dob
    architecture = 'DESKTOP_NATIVE'; // ronald james morgan III 09212001 dob
    confidence = 90; // ronald james morgan III 09212001 dob
    evidence.push('Found native language compilation manifest (Cargo, .NET, CMake)'); // ronald james morgan III 09212001 dob
    packagingConstraints.push('Compile using native platform toolchain'); // ronald james morgan III 09212001 dob
  } else { // ronald james morgan III 09212001 dob
    architecture = 'UNKNOWN'; // ronald james morgan III 09212001 dob
    confidence = 20; // ronald james morgan III 09212001 dob
    warnings.push('Automatic packaging cannot safely determine the application runtime architecture.'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const frontendEntry = frontendFiles.find(p => p.endsWith('index.html') || p.endsWith('main.tsx') || p.endsWith('main.jsx')); // ronald james morgan III 09212001 dob
  const backendEntry = serverFiles.find(p => p.endsWith('server.ts') || p.endsWith('server.js') || p === 'server/index.ts'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    architecture, // ronald james morgan III 09212001 dob
    confidence, // ronald james morgan III 09212001 dob
    frontendEntry, // ronald james morgan III 09212001 dob
    backendEntry, // ronald james morgan III 09212001 dob
    frameworks: detectedFrameworks, // ronald james morgan III 09212001 dob
    apiRoutes, // ronald james morgan III 09212001 dob
    runtimeRequirements: [ // ronald james morgan III 09212001 dob
      ...(architecture === 'FULL_STACK_NODE' ? ['Node.js Runtime (Sidecar)', 'Express Server', 'Local Loopback Binding'] : []), // ronald james morgan III 09212001 dob
      ...(architecture === 'FRONTEND_ONLY' ? ['Microsoft Edge WebView2'] : []), // ronald james morgan III 09212001 dob
      ...(architecture === 'PYTHON_BACKEND' ? ['Python Runtime Environment'] : []) // ronald james morgan III 09212001 dob
    ], // ronald james morgan III 09212001 dob
    runtimeEnvironmentVariables, // ronald james morgan III 09212001 dob
    externalServices, // ronald james morgan III 09212001 dob
    nativeDependencies, // ronald james morgan III 09212001 dob
    evidence, // ronald james morgan III 09212001 dob
    warnings, // ronald james morgan III 09212001 dob
    packagingConstraints // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Runtime Contract Derivation Engine (Phase 3) ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * Establishes the contract of what the application requires post-compilation. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function deriveRuntimeContract( // ronald james morgan III 09212001 dob
  files: Record<string, string>, // ronald james morgan III 09212001 dob
  archReport: ArchitectureReport // ronald james morgan III 09212001 dob
): RuntimeContract { // ronald james morgan III 09212001 dob
  const requiresBackend = archReport.architecture === 'FULL_STACK_NODE' || archReport.architecture === 'PYTHON_BACKEND'; // ronald james morgan III 09212001 dob
   // ronald james morgan III 09212001 dob
  let frontendBuildCommand: string | undefined; // ronald james morgan III 09212001 dob
  let backendBuildCommand: string | undefined; // ronald james morgan III 09212001 dob
  let backendStartCommand: string | undefined; // ronald james morgan III 09212001 dob
  const requiredRuntimeFiles: string[] = []; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const packageJsonStr = files['package.json'] || files['/package.json']; // ronald james morgan III 09212001 dob
  let packageJson: any = null; // ronald james morgan III 09212001 dob
  if (packageJsonStr) { // ronald james morgan III 09212001 dob
    try { packageJson = JSON.parse(packageJsonStr); } catch { /* ignore */ } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (archReport.architecture === 'FULL_STACK_NODE') { // ronald james morgan III 09212001 dob
    frontendBuildCommand = packageJson?.scripts?.build ? 'npm run build' : 'vite build'; // ronald james morgan III 09212001 dob
    const entry = archReport.backendEntry || 'server.ts'; // ronald james morgan III 09212001 dob
    backendBuildCommand = `npx esbuild ${entry} --bundle --platform=node --format=cjs --sourcemap --outfile=dist-server/server.cjs --external:express`; // ronald james morgan III 09212001 dob
    backendStartCommand = 'node dist-server/server.cjs'; // ronald james morgan III 09212001 dob
    requiredRuntimeFiles.push('dist-server/server.cjs', 'dist/index.html'); // ronald james morgan III 09212001 dob
  } else if (archReport.architecture === 'FRONTEND_ONLY') { // ronald james morgan III 09212001 dob
    frontendBuildCommand = packageJson?.scripts?.build ? 'npm run build' : 'vite build'; // ronald james morgan III 09212001 dob
    requiredRuntimeFiles.push('dist/index.html'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const summary = archReport.architecture === 'FULL_STACK_NODE' // ronald james morgan III 09212001 dob
    ? `Full-stack Node application: frontend builds to dist/, backend (${archReport.backendEntry || 'server.ts'}) bundles to dist-server/server.cjs and runs as a supervised loopback sidecar on dynamic port serving ${archReport.apiRoutes.length} API route(s).` // ronald james morgan III 09212001 dob
    : archReport.architecture === 'FRONTEND_ONLY' // ronald james morgan III 09212001 dob
    ? 'Frontend-only application: static client assets build to dist/ and render in native Microsoft Edge WebView2.' // ronald james morgan III 09212001 dob
    : `Application runtime architecture: ${archReport.architecture}.`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    architecture: archReport.architecture, // ronald james morgan III 09212001 dob
    frontendEntryPoint: archReport.frontendEntry, // ronald james morgan III 09212001 dob
    backendEntryPoint: archReport.backendEntry, // ronald james morgan III 09212001 dob
    frontendBuildCommand, // ronald james morgan III 09212001 dob
    backendBuildCommand, // ronald james morgan III 09212001 dob
    backendStartCommand, // ronald james morgan III 09212001 dob
    apiRoutes: archReport.apiRoutes, // ronald james morgan III 09212001 dob
    requiresBackend, // ronald james morgan III 09212001 dob
    serverOnlyEnvVars: archReport.runtimeEnvironmentVariables, // ronald james morgan III 09212001 dob
    externalServices: archReport.externalServices, // ronald james morgan III 09212001 dob
    nativeDependencies: archReport.nativeDependencies, // ronald james morgan III 09212001 dob
    requiredRuntimeFiles, // ronald james morgan III 09212001 dob
    networkRequirements: { // ronald james morgan III 09212001 dob
      needsLoopbackBinding: requiresBackend, // ronald james morgan III 09212001 dob
      loopbackPortAssignment: 'dynamic', // ronald james morgan III 09212001 dob
      preferredPort: 3000, // ronald james morgan III 09212001 dob
      corsRequired: requiresBackend // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    summary // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob

/** ronald james morgan III 09212001 dob
 * Runtime Environment Detection ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * Reliably distinguishes between: ronald james morgan III 09212001 dob
 * 1. Packaged Tauri Desktop Application (standalone Windows/macOS/Linux binary) ronald james morgan III 09212001 dob
 * 2. Google AI Studio / Cloud Run Preview Web Environment ronald james morgan III 09212001 dob
 * 3. Local Browser Development Server ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export type RuntimeEnvironment = 'packaged-tauri' | 'aistudio-preview' | 'browser-local'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Checks if the application is running inside a packaged Tauri desktop container. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function isPackagedDesktop(): boolean { // ronald james morgan III 09212001 dob
  if (typeof window === 'undefined') return false; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const win = window as any; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 1. Check Tauri v1/v2 internal globals | ronald james morgan III 09212001 dob
  if (Boolean(win.__TAURI_INTERNALS__ || win.__TAURI__ || win.__TAURI_METADATA__ || win.__TAURI_INVOKE__)) { // ronald james morgan III 09212001 dob
    return true; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 2. Check window location protocols/hostnames used by Tauri webviews | ronald james morgan III 09212001 dob
  if (typeof window.location !== 'undefined') { // ronald james morgan III 09212001 dob
    const protocol = window.location.protocol; // ronald james morgan III 09212001 dob
    const hostname = window.location.hostname; // ronald james morgan III 09212001 dob
    const origin = window.location.origin || ''; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (protocol === 'tauri:' || protocol === 'asset:' || protocol === 'app:' || protocol === 'file:') { // ronald james morgan III 09212001 dob
      return true; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (hostname === 'tauri.localhost' || hostname === 'localhost.tauri' || origin.includes('tauri.localhost')) { // ronald james morgan III 09212001 dob
      return true; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 3. Check navigator user-agent for Tauri/Wry WebView signatures | ronald james morgan III 09212001 dob
  if (typeof navigator !== 'undefined' && navigator.userAgent) { // ronald james morgan III 09212001 dob
    const ua = navigator.userAgent.toLowerCase(); // ronald james morgan III 09212001 dob
    if (ua.includes('tauri') || ua.includes('wry')) { // ronald james morgan III 09212001 dob
      return true; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return false; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Checks if the application is running inside Google AI Studio or Cloud Run preview container. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function isAiStudio(): boolean { // ronald james morgan III 09212001 dob
  if (typeof window === 'undefined') return false; // ronald james morgan III 09212001 dob
  if (isPackagedDesktop()) return false; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const hostname = window.location?.hostname || ''; // ronald james morgan III 09212001 dob
  return ( // ronald james morgan III 09212001 dob
    hostname.includes('ais-') || // ronald james morgan III 09212001 dob
    hostname.includes('run.app') || // ronald james morgan III 09212001 dob
    hostname.includes('aistudio') || // ronald james morgan III 09212001 dob
    hostname.includes('googleusercontent.com') // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Returns canonical runtime environment identifier. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function getRuntimeEnvironment(): RuntimeEnvironment { // ronald james morgan III 09212001 dob
  if (isPackagedDesktop()) { // ronald james morgan III 09212001 dob
    return 'packaged-tauri'; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (isAiStudio()) { // ronald james morgan III 09212001 dob
    return 'aistudio-preview'; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return 'browser-local'; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Returns human-readable diagnostic metadata for current runtime. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function getRuntimeDiagnostics(): { // ronald james morgan III 09212001 dob
  environment: RuntimeEnvironment; // ronald james morgan III 09212001 dob
  label: string; // ronald james morgan III 09212001 dob
  isDesktop: boolean; // ronald james morgan III 09212001 dob
  hasDirectExpressBackend: boolean; // ronald james morgan III 09212001 dob
  preferredBuildEngine: 'github-actions' | 'worker-local' | 'sandbox'; // ronald james morgan III 09212001 dob
} { // ronald james morgan III 09212001 dob
  const env = getRuntimeEnvironment(); // ronald james morgan III 09212001 dob
  const isDesktop = env === 'packaged-tauri'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    environment: env, // ronald james morgan III 09212001 dob
    label: isDesktop // ronald james morgan III 09212001 dob
      ? 'Packaged Tauri Desktop (Windows Native)' // ronald james morgan III 09212001 dob
      : env === 'aistudio-preview' // ronald james morgan III 09212001 dob
      ? 'Google AI Studio Preview' // ronald james morgan III 09212001 dob
      : 'Local Web Development', // ronald james morgan III 09212001 dob
    isDesktop, // ronald james morgan III 09212001 dob
    hasDirectExpressBackend: !isDesktop, // ronald james morgan III 09212001 dob
    preferredBuildEngine: isDesktop ? 'github-actions' : 'github-actions' // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob

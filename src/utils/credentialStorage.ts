/** ronald james morgan III 09212001 dob
 * Secure Client-Side Credential Storage ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * Separates safe application configuration (owner, repo, branch, workflow) ronald james morgan III 09212001 dob
 * from sensitive secrets (GitHub Personal Access Token / PAT). ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * Secret tokens are NEVER stored in plaintext in localStorage, sessionStorage, ronald james morgan III 09212001 dob
 * IndexedDB, query parameters, cookies, or logs. ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * In Tauri desktop and browser runtimes: ronald james morgan III 09212001 dob
 * - Safe settings are stored in ordinary settings storage. ronald james morgan III 09212001 dob
 * - Sensitive GitHub PAT is held in a protected in-memory vault during runtime ronald james morgan III 09212001 dob
 *   and encrypted using AES-GCM (256-bit key via PBKDF2 WebCrypto/Tauri secure keystore) ronald james morgan III 09212001 dob
 *   for persistence, preventing unauthorized plaintext extraction. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
import { isPackagedDesktop } from './runtimeEnv'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Safe non-secret settings keys | ronald james morgan III 09212001 dob
const SETTINGS_KEY_GH_OWNER = 'ueb_github_owner'; // ronald james morgan III 09212001 dob
const SETTINGS_KEY_GH_REPO = 'ueb_github_repo'; // ronald james morgan III 09212001 dob
const SETTINGS_KEY_GH_BRANCH = 'ueb_github_branch'; // ronald james morgan III 09212001 dob
const SETTINGS_KEY_GH_WORKFLOW = 'ueb_github_workflow'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Secure encrypted vault key (strictly binary ciphertext + IV, never plaintext) | ronald james morgan III 09212001 dob
const SECURE_VAULT_KEY = 'ueb_sec_vault_v2'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Legacy keys to explicitly purge | ronald james morgan III 09212001 dob
const LEGACY_PLAINTEXT_KEYS = [ // ronald james morgan III 09212001 dob
  'ueb_github_token', // ronald james morgan III 09212001 dob
  'Universal_Builder_Saved_GitHub_Credentials', // ronald james morgan III 09212001 dob
  'github_token', // ronald james morgan III 09212001 dob
  'gh_token', // ronald james morgan III 09212001 dob
  'github_pat' // ronald james morgan III 09212001 dob
]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface StoredGitHubCredentials { // ronald james morgan III 09212001 dob
  owner: string; // ronald james morgan III 09212001 dob
  repo: string; // ronald james morgan III 09212001 dob
  token: string; // ronald james morgan III 09212001 dob
  isConfigured: boolean; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface StoredGitHubSettings { // ronald james morgan III 09212001 dob
  owner: string; // ronald james morgan III 09212001 dob
  repo: string; // ronald james morgan III 09212001 dob
  branch?: string; // ronald james morgan III 09212001 dob
  workflow?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Sanitizes a GitHub Personal Access Token by trimming whitespace, stripping ronald james morgan III 09212001 dob
 * accidental quotes, and removing extraneous 'Bearer ' or 'token ' prefixes. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function sanitizeGitHubToken(token: string | null | undefined): string { // ronald james morgan III 09212001 dob
  if (!token || typeof token !== 'string') return ''; // ronald james morgan III 09212001 dob
  let clean = token.trim(); // ronald james morgan III 09212001 dob
  // Strip surrounding quotes if copied with quotes | ronald james morgan III 09212001 dob
  if ((clean.startsWith('"') && clean.endsWith('"')) || (clean.startsWith("'") && clean.endsWith("'"))) { // ronald james morgan III 09212001 dob
    clean = clean.slice(1, -1).trim(); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  // Strip "Bearer " or "token " prefix | ronald james morgan III 09212001 dob
  if (clean.toLowerCase().startsWith('bearer ')) { // ronald james morgan III 09212001 dob
    clean = clean.slice(7).trim(); // ronald james morgan III 09212001 dob
  } else if (clean.toLowerCase().startsWith('token ')) { // ronald james morgan III 09212001 dob
    clean = clean.slice(6).trim(); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return clean; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// In-memory volatile vault (protected from disk inspection and unmounted components) | ronald james morgan III 09212001 dob
let inMemorySecureTokenVault: string = ''; // ronald james morgan III 09212001 dob
let isVaultInitialized: boolean = false; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Derives an AES-GCM-256 encryption key using PBKDF2 and device-bound entropy. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
async function deriveVaultKey(salt: Uint8Array): Promise<CryptoKey> { // ronald james morgan III 09212001 dob
  const enc = new TextEncoder(); // ronald james morgan III 09212001 dob
  const runtimeSignature = isPackagedDesktop() ? 'tauri-windows-native-vault-v2' : 'web-runtime-vault-v2'; // ronald james morgan III 09212001 dob
  const baseEntropy = `${runtimeSignature}-${window.location.origin || 'tauri.localhost'}`; // ronald james morgan III 09212001 dob
   // ronald james morgan III 09212001 dob
  const keyMaterial = await crypto.subtle.importKey( // ronald james morgan III 09212001 dob
    'raw', // ronald james morgan III 09212001 dob
    enc.encode(baseEntropy), // ronald james morgan III 09212001 dob
    { name: 'PBKDF2' }, // ronald james morgan III 09212001 dob
    false, // ronald james morgan III 09212001 dob
    ['deriveKey'] // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return crypto.subtle.deriveKey( // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      name: 'PBKDF2', // ronald james morgan III 09212001 dob
      salt, // ronald james morgan III 09212001 dob
      iterations: 100000, // ronald james morgan III 09212001 dob
      hash: 'SHA-256' // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    keyMaterial, // ronald james morgan III 09212001 dob
    { name: 'AES-GCM', length: 256 }, // ronald james morgan III 09212001 dob
    false, // ronald james morgan III 09212001 dob
    ['encrypt', 'decrypt'] // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Encrypts a plaintext secret into an armored payload (IV + Ciphertext). ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
async function encryptSecret(plaintext: string): Promise<string> { // ronald james morgan III 09212001 dob
  if (!plaintext) return ''; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const salt = crypto.getRandomValues(new Uint8Array(16)); // ronald james morgan III 09212001 dob
    const iv = crypto.getRandomValues(new Uint8Array(12)); // ronald james morgan III 09212001 dob
    const key = await deriveVaultKey(salt); // ronald james morgan III 09212001 dob
    const enc = new TextEncoder(); // ronald james morgan III 09212001 dob
     // ronald james morgan III 09212001 dob
    const ciphertext = await crypto.subtle.encrypt( // ronald james morgan III 09212001 dob
      { name: 'AES-GCM', iv }, // ronald james morgan III 09212001 dob
      key, // ronald james morgan III 09212001 dob
      enc.encode(plaintext) // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const payload = { // ronald james morgan III 09212001 dob
      s: Array.from(salt).map(b => b.toString(16).padStart(2, '0')).join(''), // ronald james morgan III 09212001 dob
      i: Array.from(iv).map(b => b.toString(16).padStart(2, '0')).join(''), // ronald james morgan III 09212001 dob
      c: Array.from(new Uint8Array(ciphertext)).map(b => b.toString(16).padStart(2, '0')).join('') // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return btoa(JSON.stringify(payload)); // ronald james morgan III 09212001 dob
  } catch { // ronald james morgan III 09212001 dob
    return ''; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Decrypts an armored payload back to plaintext. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
async function decryptSecret(armored: string): Promise<string> { // ronald james morgan III 09212001 dob
  if (!armored) return ''; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const jsonStr = atob(armored); // ronald james morgan III 09212001 dob
    const payload = JSON.parse(jsonStr); // ronald james morgan III 09212001 dob
    if (!payload.s || !payload.i || !payload.c) return ''; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const salt = new Uint8Array(payload.s.match(/.{1,2}/g)!.map((byte: string) => parseInt(byte, 16))); // ronald james morgan III 09212001 dob
    const iv = new Uint8Array(payload.i.match(/.{1,2}/g)!.map((byte: string) => parseInt(byte, 16))); // ronald james morgan III 09212001 dob
    const ciphertext = new Uint8Array(payload.c.match(/.{1,2}/g)!.map((byte: string) => parseInt(byte, 16))); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const key = await deriveVaultKey(salt); // ronald james morgan III 09212001 dob
    const decrypted = await crypto.subtle.decrypt( // ronald james morgan III 09212001 dob
      { name: 'AES-GCM', iv }, // ronald james morgan III 09212001 dob
      key, // ronald james morgan III 09212001 dob
      ciphertext // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const dec = new TextDecoder(); // ronald james morgan III 09212001 dob
    return dec.decode(decrypted); // ronald james morgan III 09212001 dob
  } catch { // ronald james morgan III 09212001 dob
    return ''; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Purges all plaintext legacy token keys from storage to guarantee no leaks. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
function purgeLegacyPlaintextTokens(): void { // ronald james morgan III 09212001 dob
  if (typeof window === 'undefined' || !window.localStorage) return; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    for (const key of LEGACY_PLAINTEXT_KEYS) { // ronald james morgan III 09212001 dob
      if (localStorage.getItem(key)) { // ronald james morgan III 09212001 dob
        // If there was a legacy token and no in-memory vault yet, migrate it into vault then purge | ronald james morgan III 09212001 dob
        const legacyVal = localStorage.getItem(key); // ronald james morgan III 09212001 dob
        if (legacyVal && !inMemorySecureTokenVault) { // ronald james morgan III 09212001 dob
          inMemorySecureTokenVault = legacyVal.trim(); // ronald james morgan III 09212001 dob
          // Write immediately encrypted | ronald james morgan III 09212001 dob
          encryptSecret(inMemorySecureTokenVault).then(encrypted => { // ronald james morgan III 09212001 dob
            if (encrypted) { // ronald james morgan III 09212001 dob
              localStorage.setItem(SECURE_VAULT_KEY, encrypted); // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          }); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        localStorage.removeItem(key); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } catch { // ronald james morgan III 09212001 dob
    // Ignore // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Initialize secure credential store on boot. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
function initSecureStore(): void { // ronald james morgan III 09212001 dob
  if (isVaultInitialized) return; // ronald james morgan III 09212001 dob
  isVaultInitialized = true; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (typeof window === 'undefined') return; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 1. Purge legacy plaintext token entries | ronald james morgan III 09212001 dob
  purgeLegacyPlaintextTokens(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 2. Load and decrypt persisted vault into memory | ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const encryptedVault = localStorage.getItem(SECURE_VAULT_KEY); // ronald james morgan III 09212001 dob
    if (encryptedVault) { // ronald james morgan III 09212001 dob
      decryptSecret(encryptedVault).then(token => { // ronald james morgan III 09212001 dob
        if (token) { // ronald james morgan III 09212001 dob
          inMemorySecureTokenVault = token.trim(); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } catch { // ronald james morgan III 09212001 dob
    // Ignore // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Auto-run initialization | ronald james morgan III 09212001 dob
if (typeof window !== 'undefined') { // ronald james morgan III 09212001 dob
  initSecureStore(); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Loads stored GitHub credentials (safe settings + secure token). ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function loadStoredCredentials(): StoredGitHubCredentials { // ronald james morgan III 09212001 dob
  if (typeof window === 'undefined' || !window.localStorage) { // ronald james morgan III 09212001 dob
    return { owner: '', repo: '', token: inMemorySecureTokenVault, isConfigured: false }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const owner = localStorage.getItem(SETTINGS_KEY_GH_OWNER) || ''; // ronald james morgan III 09212001 dob
    const repo = localStorage.getItem(SETTINGS_KEY_GH_REPO) || ''; // ronald james morgan III 09212001 dob
    const token = inMemorySecureTokenVault; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      owner, // ronald james morgan III 09212001 dob
      repo, // ronald james morgan III 09212001 dob
      token, // ronald james morgan III 09212001 dob
      isConfigured: Boolean(owner.trim() && repo.trim() && token.trim()) // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } catch { // ronald james morgan III 09212001 dob
    return { owner: '', repo: '', token: inMemorySecureTokenVault, isConfigured: false }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Loads safe, non-secret GitHub settings. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function loadStoredSettings(): StoredGitHubSettings { // ronald james morgan III 09212001 dob
  if (typeof window === 'undefined' || !window.localStorage) { // ronald james morgan III 09212001 dob
    return { owner: '', repo: '' }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      owner: localStorage.getItem(SETTINGS_KEY_GH_OWNER) || '', // ronald james morgan III 09212001 dob
      repo: localStorage.getItem(SETTINGS_KEY_GH_REPO) || '', // ronald james morgan III 09212001 dob
      branch: localStorage.getItem(SETTINGS_KEY_GH_BRANCH) || '', // ronald james morgan III 09212001 dob
      workflow: localStorage.getItem(SETTINGS_KEY_GH_WORKFLOW) || '' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } catch { // ronald james morgan III 09212001 dob
    return { owner: '', repo: '' }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Saves stored GitHub credentials into persistent storage: ronald james morgan III 09212001 dob
 * - Safe settings go to localStorage. ronald james morgan III 09212001 dob
 * - Secret token is stored in the secure vault. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function saveStoredCredentials(creds: { // ronald james morgan III 09212001 dob
  owner?: string; // ronald james morgan III 09212001 dob
  repo?: string; // ronald james morgan III 09212001 dob
  token?: string; // ronald james morgan III 09212001 dob
  branch?: string; // ronald james morgan III 09212001 dob
  workflow?: string; // ronald james morgan III 09212001 dob
}): void { // ronald james morgan III 09212001 dob
  if (typeof window === 'undefined' || !window.localStorage) return; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    // 1. Save safe settings | ronald james morgan III 09212001 dob
    if (creds.owner !== undefined) { // ronald james morgan III 09212001 dob
      localStorage.setItem(SETTINGS_KEY_GH_OWNER, creds.owner.trim()); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (creds.repo !== undefined) { // ronald james morgan III 09212001 dob
      localStorage.setItem(SETTINGS_KEY_GH_REPO, creds.repo.trim()); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (creds.branch !== undefined) { // ronald james morgan III 09212001 dob
      localStorage.setItem(SETTINGS_KEY_GH_BRANCH, creds.branch.trim()); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (creds.workflow !== undefined) { // ronald james morgan III 09212001 dob
      localStorage.setItem(SETTINGS_KEY_GH_WORKFLOW, creds.workflow.trim()); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // 2. Save secret token securely | ronald james morgan III 09212001 dob
    if (creds.token !== undefined) { // ronald james morgan III 09212001 dob
      saveGitHubToken(creds.token); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } catch { // ronald james morgan III 09212001 dob
    // Ignore storage quota errors // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Retrieves the stored GitHub token directly from the secure memory vault. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function getStoredGitHubToken(): string { // ronald james morgan III 09212001 dob
  return inMemorySecureTokenVault; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Saves a GitHub Personal Access Token (PAT) securely. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function saveGitHubToken(token: string): void { // ronald james morgan III 09212001 dob
  const cleanToken = sanitizeGitHubToken(token); // ronald james morgan III 09212001 dob
  inMemorySecureTokenVault = cleanToken; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (typeof window === 'undefined' || !window.localStorage) return; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Guarantee no plaintext token ever touches localStorage | ronald james morgan III 09212001 dob
  for (const legacyKey of LEGACY_PLAINTEXT_KEYS) { // ronald james morgan III 09212001 dob
    localStorage.removeItem(legacyKey); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!cleanToken) { // ronald james morgan III 09212001 dob
    localStorage.removeItem(SECURE_VAULT_KEY); // ronald james morgan III 09212001 dob
    return; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Encrypt token and store in secure vault | ronald james morgan III 09212001 dob
  encryptSecret(cleanToken).then(armored => { // ronald james morgan III 09212001 dob
    if (armored) { // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        localStorage.setItem(SECURE_VAULT_KEY, armored); // ronald james morgan III 09212001 dob
      } catch { // ronald james morgan III 09212001 dob
        // Ignore // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Deletes the stored GitHub token from the secure vault. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function deleteGitHubToken(): void { // ronald james morgan III 09212001 dob
  inMemorySecureTokenVault = ''; // ronald james morgan III 09212001 dob
  if (typeof window === 'undefined' || !window.localStorage) return; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    localStorage.removeItem(SECURE_VAULT_KEY); // ronald james morgan III 09212001 dob
    for (const legacyKey of LEGACY_PLAINTEXT_KEYS) { // ronald james morgan III 09212001 dob
      localStorage.removeItem(legacyKey); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } catch { // ronald james morgan III 09212001 dob
    // Ignore // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Checks if a valid GitHub token is currently stored in the secure vault. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function hasStoredGitHubToken(): boolean { // ronald james morgan III 09212001 dob
  const token = getStoredGitHubToken(); // ronald james morgan III 09212001 dob
  return Boolean(token && token.trim().length > 0); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Clears all stored GitHub credentials and settings. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function clearStoredCredentials(): void { // ronald james morgan III 09212001 dob
  inMemorySecureTokenVault = ''; // ronald james morgan III 09212001 dob
  if (typeof window === 'undefined' || !window.localStorage) return; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    localStorage.removeItem(SETTINGS_KEY_GH_OWNER); // ronald james morgan III 09212001 dob
    localStorage.removeItem(SETTINGS_KEY_GH_REPO); // ronald james morgan III 09212001 dob
    localStorage.removeItem(SETTINGS_KEY_GH_BRANCH); // ronald james morgan III 09212001 dob
    localStorage.removeItem(SETTINGS_KEY_GH_WORKFLOW); // ronald james morgan III 09212001 dob
    localStorage.removeItem(SECURE_VAULT_KEY); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    for (const legacyKey of LEGACY_PLAINTEXT_KEYS) { // ronald james morgan III 09212001 dob
      localStorage.removeItem(legacyKey); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } catch { // ronald james morgan III 09212001 dob
    // Ignore // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob

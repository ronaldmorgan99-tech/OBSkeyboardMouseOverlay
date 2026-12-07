import crypto from 'crypto'; // ronald james morgan III 09212001 dob
import fs from 'fs'; // ronald james morgan III 09212001 dob
import net from 'net'; // ronald james morgan III 09212001 dob
import path from 'path'; // ronald james morgan III 09212001 dob
import tls from 'tls'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Known insecure placeholder / fallback secrets that MUST be rejected in all modes. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export const FORBIDDEN_SIGNING_SECRETS = new Set<string>([ // ronald james morgan III 09212001 dob
  'universal-windows-builder-secret-key-2026', // ronald james morgan III 09212001 dob
  'changeme', // ronald james morgan III 09212001 dob
  'secret', // ronald james morgan III 09212001 dob
  'default', // ronald james morgan III 09212001 dob
  'placeholder', // ronald james morgan III 09212001 dob
  'test-secret', // ronald james morgan III 09212001 dob
  'development-secret', // ronald james morgan III 09212001 dob
  'password', // ronald james morgan III 09212001 dob
  '12345678901234567890123456789012', // ronald james morgan III 09212001 dob
]); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const MIN_SIGNING_SECRET_LENGTH = 32; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Incident-revoked job IDs whose pre-Phase-4.1 callback tokens were exposed in public/workflow logs ronald james morgan III 09212001 dob
 * (specifically Run #178: jobId `job-mvzlaxaz-gjsr`, workflow run `41502212386` on 2026-11-02). ronald james morgan III 09212001 dob
 * Any legacy token or any v2 token lacking a post-incident OIDC run binding / fresh rotation timestamp ronald james morgan III 09212001 dob
 * for these jobs is permanently rejected. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export const REVOKED_INCIDENT_JOB_IDS = new Set<string>([ // ronald james morgan III 09212001 dob
  'job-mvzlaxaz-gjsr', // ronald james morgan III 09212001 dob
]); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Minimum issuance timestamp (ms) required for any re-issued v2 token targeting a previously ronald james morgan III 09212001 dob
 * incident-revoked job ID (2026-11-03T00:00:00.000Z = 1793664000000). ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export const INCIDENT_RUN_178_CUTOFF_MS = 1793664000000; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export type WorkerKeyRotationMode = 'compromise' | 'rolling'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
let ephemeralDevSecret: string | null = null; // ronald james morgan III 09212001 dob
let testSigningSecretOverride: string | null = null; // ronald james morgan III 09212001 dob
let testPreviousSigningSecretOverride: string | null = null; // ronald james morgan III 09212001 dob
let testRevokedBeforeMsOverride: number | string | null = null; // ronald james morgan III 09212001 dob
let testPreviousKeyMaxIatMsOverride: number | string | null = null; // ronald james morgan III 09212001 dob
let testRotationModeOverride: WorkerKeyRotationMode | string | null = null; // ronald james morgan III 09212001 dob
let testRevokedKeyIdsOverride: string[] | null = null; // ronald james morgan III 09212001 dob
let testNodeEnvOverride: string | null = null; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface SigningSecretValidationResult { // ronald james morgan III 09212001 dob
  valid: boolean; // ronald james morgan III 09212001 dob
  reasonCode?: string; // ronald james morgan III 09212001 dob
  reason?: string; // ronald james morgan III 09212001 dob
  mode: 'configured' | 'ephemeral-dev' | 'invalid'; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function computeSigningKeyId(secret: string): string { // ronald james morgan III 09212001 dob
  return crypto // ronald james morgan III 09212001 dob
    .createHash('sha256') // ronald james morgan III 09212001 dob
    .update(`worker-signing-key-v2:${secret}`) // ronald james morgan III 09212001 dob
    .digest('hex') // ronald james morgan III 09212001 dob
    .slice(0, 12); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function validateSigningSecretStrength(secret: string | undefined | null): { // ronald james morgan III 09212001 dob
  valid: boolean; // ronald james morgan III 09212001 dob
  reasonCode?: string; // ronald james morgan III 09212001 dob
  reason?: string; // ronald james morgan III 09212001 dob
} { // ronald james morgan III 09212001 dob
  if (!secret || typeof secret !== 'string' || secret.trim().length === 0) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      reasonCode: 'WORKER_SIGNING_SECRET_MISSING', // ronald james morgan III 09212001 dob
      reason: 'WORKER_SIGNING_SECRET is empty or unset.', // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const trimmed = secret.trim(); // ronald james morgan III 09212001 dob
  if (FORBIDDEN_SIGNING_SECRETS.has(trimmed) || FORBIDDEN_SIGNING_SECRETS.has(trimmed.toLowerCase())) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      reasonCode: 'WORKER_SIGNING_SECRET_PLACEHOLDER', // ronald james morgan III 09212001 dob
      reason: 'WORKER_SIGNING_SECRET matches a prohibited placeholder or retired default fallback.', // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (trimmed.length < MIN_SIGNING_SECRET_LENGTH) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      reasonCode: 'WORKER_SIGNING_SECRET_TOO_SHORT', // ronald james morgan III 09212001 dob
      reason: `WORKER_SIGNING_SECRET must be at least ${MIN_SIGNING_SECRET_LENGTH} characters long (got ${trimmed.length}).`, // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return { valid: true }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function getOrCreateLocalDevSecret(): string { // ronald james morgan III 09212001 dob
  if (ephemeralDevSecret) return ephemeralDevSecret; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const storeDir = path.join(process.cwd(), '.project_store'); // ronald james morgan III 09212001 dob
    const secretFile = path.join(storeDir, '.worker_signing_secret'); // ronald james morgan III 09212001 dob
    if (fs.existsSync(secretFile)) { // ronald james morgan III 09212001 dob
      const existing = fs.readFileSync(secretFile, 'utf8').trim(); // ronald james morgan III 09212001 dob
      if (validateSigningSecretStrength(existing).valid) { // ronald james morgan III 09212001 dob
        ephemeralDevSecret = existing; // ronald james morgan III 09212001 dob
        return ephemeralDevSecret; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    fs.mkdirSync(storeDir, { recursive: true }); // ronald james morgan III 09212001 dob
    const generated = crypto.randomBytes(32).toString('hex'); // ronald james morgan III 09212001 dob
    fs.writeFileSync(secretFile, generated, { encoding: 'utf8', mode: 0o600 }); // ronald james morgan III 09212001 dob
    ephemeralDevSecret = generated; // ronald james morgan III 09212001 dob
    return ephemeralDevSecret; // ronald james morgan III 09212001 dob
  } catch { // ronald james morgan III 09212001 dob
    ephemeralDevSecret = crypto.randomBytes(32).toString('hex'); // ronald james morgan III 09212001 dob
    return ephemeralDevSecret; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Returns the active worker signing secret. ronald james morgan III 09212001 dob
 * - Never falls back to 'universal-windows-builder-secret-key-2026'. ronald james morgan III 09212001 dob
 * - In production (NODE_ENV === 'production'), throws an error (fails closed) if WORKER_SIGNING_SECRET ronald james morgan III 09212001 dob
 *   is missing, weak (< 32 chars), or matches a forbidden placeholder. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function getWorkerSigningSecret(): string { // ronald james morgan III 09212001 dob
  if (testSigningSecretOverride !== null) { // ronald james morgan III 09212001 dob
    const check = validateSigningSecretStrength(testSigningSecretOverride); // ronald james morgan III 09212001 dob
    if (!check.valid) { // ronald james morgan III 09212001 dob
      throw new Error(`[WORKER_SIGNING_SECRET_INVALID] Invalid WORKER_SIGNING_SECRET: ${check.reason}`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return testSigningSecretOverride.trim(); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const effectiveEnv = (testNodeEnvOverride ?? process.env.NODE_ENV ?? 'development').trim().toLowerCase(); // ronald james morgan III 09212001 dob
  const configuredSecret = process.env.WORKER_SIGNING_SECRET; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (configuredSecret !== undefined && configuredSecret.trim().length > 0) { // ronald james morgan III 09212001 dob
    const check = validateSigningSecretStrength(configuredSecret); // ronald james morgan III 09212001 dob
    if (!check.valid) { // ronald james morgan III 09212001 dob
      throw new Error(`[WORKER_SIGNING_SECRET_INVALID] Invalid WORKER_SIGNING_SECRET: ${check.reason}`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return configuredSecret.trim(); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (effectiveEnv === 'production') { // ronald james morgan III 09212001 dob
    throw new Error( // ronald james morgan III 09212001 dob
      '[WORKER_SIGNING_SECRET_INVALID] FATAL: WORKER_SIGNING_SECRET is required in production and cannot use a fallback secret.' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return getOrCreateLocalDevSecret(); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function getPreviousWorkerSigningSecret(): string | null { // ronald james morgan III 09212001 dob
  if (testPreviousSigningSecretOverride !== null) { // ronald james morgan III 09212001 dob
    const check = validateSigningSecretStrength(testPreviousSigningSecretOverride); // ronald james morgan III 09212001 dob
    return check.valid ? testPreviousSigningSecretOverride.trim() : null; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const prev = process.env.WORKER_SIGNING_SECRET_PREVIOUS; // ronald james morgan III 09212001 dob
  if (!prev || prev.trim().length === 0) return null; // ronald james morgan III 09212001 dob
  const check = validateSigningSecretStrength(prev); // ronald james morgan III 09212001 dob
  return check.valid ? prev.trim() : null; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Returns the configured key rotation mode: ronald james morgan III 09212001 dob
 * - 'compromise' (default): WORKER_SIGNING_SECRET_PREVIOUS is completely rejected regardless of `iat`. ronald james morgan III 09212001 dob
 * - 'rolling': WORKER_SIGNING_SECRET_PREVIOUS is accepted ONLY within a bounded rolling rotation window ronald james morgan III 09212001 dob
 *   (`revokedBeforeMs <= iat <= previousKeyMaxIatMs`) and only if its `kid` is not revoked. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function getWorkerKeyRotationMode(): WorkerKeyRotationMode { // ronald james morgan III 09212001 dob
  const raw = // ronald james morgan III 09212001 dob
    testRotationModeOverride !== null // ronald james morgan III 09212001 dob
      ? String(testRotationModeOverride).trim().toLowerCase() // ronald james morgan III 09212001 dob
      : (process.env.WORKER_KEY_ROTATION_MODE ?? 'compromise').trim().toLowerCase(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (raw === '' || raw === 'compromise') { // ronald james morgan III 09212001 dob
    return 'compromise'; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (raw === 'rolling') { // ronald james morgan III 09212001 dob
    return 'rolling'; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  throw new Error( // ronald james morgan III 09212001 dob
    `[WORKER_ROTATION_CONFIG_INVALID] WORKER_KEY_ROTATION_MODE must be 'compromise' or 'rolling' (got '${raw}').` // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function getRevokedKeyIds(): Set<string> { // ronald james morgan III 09212001 dob
  if (testRevokedKeyIdsOverride !== null) { // ronald james morgan III 09212001 dob
    return new Set(testRevokedKeyIdsOverride.map((k) => k.trim()).filter(Boolean)); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const raw = process.env.WORKER_REVOKED_KEY_IDS; // ronald james morgan III 09212001 dob
  if (!raw || raw.trim() === '') return new Set(); // ronald james morgan III 09212001 dob
  return new Set( // ronald james morgan III 09212001 dob
    raw // ronald james morgan III 09212001 dob
      .split(',') // ronald james morgan III 09212001 dob
      .map((k) => k.trim()) // ronald james morgan III 09212001 dob
      .filter(Boolean) // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Parses and validates WORKER_TOKEN_REVOKED_BEFORE_MS. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function getRevokedBeforeMs(): number { // ronald james morgan III 09212001 dob
  if (testRevokedBeforeMsOverride !== null) { // ronald james morgan III 09212001 dob
    if (typeof testRevokedBeforeMsOverride === 'number') { // ronald james morgan III 09212001 dob
      if (!Number.isFinite(testRevokedBeforeMsOverride) || testRevokedBeforeMsOverride < 0) { // ronald james morgan III 09212001 dob
        throw new Error('[WORKER_REVOCATION_CONFIG_INVALID] WORKER_TOKEN_REVOKED_BEFORE_MS must be a valid non-negative timestamp.'); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return testRevokedBeforeMsOverride; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    const rawOverride = String(testRevokedBeforeMsOverride).trim(); // ronald james morgan III 09212001 dob
    if (!/^\d+$/.test(rawOverride)) { // ronald james morgan III 09212001 dob
      throw new Error(`[WORKER_REVOCATION_CONFIG_INVALID] Malformed WORKER_TOKEN_REVOKED_BEFORE_MS value: '${rawOverride}'.`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    const parsedOverride = Number(rawOverride); // ronald james morgan III 09212001 dob
    if (!Number.isSafeInteger(parsedOverride) || parsedOverride <= 0) { // ronald james morgan III 09212001 dob
      throw new Error('[WORKER_REVOCATION_CONFIG_INVALID] WORKER_TOKEN_REVOKED_BEFORE_MS must be a positive integer millisecond timestamp.'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return parsedOverride; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const raw = process.env.WORKER_TOKEN_REVOKED_BEFORE_MS; // ronald james morgan III 09212001 dob
  if (raw === undefined || raw.trim() === '') { // ronald james morgan III 09212001 dob
    return 0; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const trimmed = raw.trim(); // ronald james morgan III 09212001 dob
  if (!/^\d+$/.test(trimmed)) { // ronald james morgan III 09212001 dob
    throw new Error( // ronald james morgan III 09212001 dob
      `[WORKER_REVOCATION_CONFIG_INVALID] WORKER_TOKEN_REVOKED_BEFORE_MS must be an integer millisecond timestamp (got '${trimmed}').` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const parsed = Number(trimmed); // ronald james morgan III 09212001 dob
  if (!Number.isSafeInteger(parsed) || parsed <= 0) { // ronald james morgan III 09212001 dob
    throw new Error( // ronald james morgan III 09212001 dob
      '[WORKER_REVOCATION_CONFIG_INVALID] WORKER_TOKEN_REVOKED_BEFORE_MS must be a positive safe integer millisecond timestamp.' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return parsed; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Parses and validates WORKER_PREVIOUS_KEY_MAX_IAT_MS (the timestamp when the previous signing key ronald james morgan III 09212001 dob
 * was decommissioned from minting new tokens during a rolling rotation). ronald james morgan III 09212001 dob
 * Any token verified with WORKER_SIGNING_SECRET_PREVIOUS whose `iat > WORKER_PREVIOUS_KEY_MAX_IAT_MS` ronald james morgan III 09212001 dob
 * is rejected as a post-cutover forgery even in 'rolling' mode. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function getPreviousKeyMaxIatMs(): number { // ronald james morgan III 09212001 dob
  if (testPreviousKeyMaxIatMsOverride !== null) { // ronald james morgan III 09212001 dob
    if (typeof testPreviousKeyMaxIatMsOverride === 'number') { // ronald james morgan III 09212001 dob
      if (!Number.isFinite(testPreviousKeyMaxIatMsOverride) || testPreviousKeyMaxIatMsOverride < 0) { // ronald james morgan III 09212001 dob
        throw new Error('[WORKER_REVOCATION_CONFIG_INVALID] WORKER_PREVIOUS_KEY_MAX_IAT_MS must be a non-negative timestamp.'); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return testPreviousKeyMaxIatMsOverride; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    const rawOverride = String(testPreviousKeyMaxIatMsOverride).trim(); // ronald james morgan III 09212001 dob
    if (!/^\d+$/.test(rawOverride)) { // ronald james morgan III 09212001 dob
      throw new Error(`[WORKER_REVOCATION_CONFIG_INVALID] Malformed WORKER_PREVIOUS_KEY_MAX_IAT_MS value: '${rawOverride}'.`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return Number(rawOverride); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const raw = process.env.WORKER_PREVIOUS_KEY_MAX_IAT_MS; // ronald james morgan III 09212001 dob
  if (raw === undefined || raw.trim() === '') { // ronald james morgan III 09212001 dob
    return 0; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const trimmed = raw.trim(); // ronald james morgan III 09212001 dob
  if (!/^\d+$/.test(trimmed)) { // ronald james morgan III 09212001 dob
    throw new Error( // ronald james morgan III 09212001 dob
      `[WORKER_REVOCATION_CONFIG_INVALID] WORKER_PREVIOUS_KEY_MAX_IAT_MS must be an integer millisecond timestamp (got '${trimmed}').` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return Number(trimmed); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function setWorkerSecurityTestOverrides( // ronald james morgan III 09212001 dob
  overrides: { // ronald james morgan III 09212001 dob
    signingSecret?: string | null; // ronald james morgan III 09212001 dob
    previousSigningSecret?: string | null; // ronald james morgan III 09212001 dob
    revokedBeforeMs?: number | string | null; // ronald james morgan III 09212001 dob
    previousKeyMaxIatMs?: number | string | null; // ronald james morgan III 09212001 dob
    rotationMode?: WorkerKeyRotationMode | string | null; // ronald james morgan III 09212001 dob
    revokedKeyIds?: string[] | null; // ronald james morgan III 09212001 dob
    nodeEnv?: string | null; // ronald james morgan III 09212001 dob
  } | null // ronald james morgan III 09212001 dob
): void { // ronald james morgan III 09212001 dob
  if (overrides === null) { // ronald james morgan III 09212001 dob
    testSigningSecretOverride = null; // ronald james morgan III 09212001 dob
    testPreviousSigningSecretOverride = null; // ronald james morgan III 09212001 dob
    testRevokedBeforeMsOverride = null; // ronald james morgan III 09212001 dob
    testPreviousKeyMaxIatMsOverride = null; // ronald james morgan III 09212001 dob
    testRotationModeOverride = null; // ronald james morgan III 09212001 dob
    testRevokedKeyIdsOverride = null; // ronald james morgan III 09212001 dob
    testNodeEnvOverride = null; // ronald james morgan III 09212001 dob
    return; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if ('signingSecret' in overrides) testSigningSecretOverride = overrides.signingSecret ?? null; // ronald james morgan III 09212001 dob
  if ('previousSigningSecret' in overrides) { // ronald james morgan III 09212001 dob
    testPreviousSigningSecretOverride = overrides.previousSigningSecret ?? null; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if ('revokedBeforeMs' in overrides) testRevokedBeforeMsOverride = overrides.revokedBeforeMs ?? null; // ronald james morgan III 09212001 dob
  if ('previousKeyMaxIatMs' in overrides) testPreviousKeyMaxIatMsOverride = overrides.previousKeyMaxIatMs ?? null; // ronald james morgan III 09212001 dob
  if ('rotationMode' in overrides) testRotationModeOverride = overrides.rotationMode ?? null; // ronald james morgan III 09212001 dob
  if ('revokedKeyIds' in overrides) testRevokedKeyIdsOverride = overrides.revokedKeyIds ?? null; // ronald james morgan III 09212001 dob
  if ('nodeEnv' in overrides) testNodeEnvOverride = overrides.nodeEnv ?? null; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Strictly separated worker token scopes. ronald james morgan III 09212001 dob
 * - 'source-download': authorizes ONLY downloading the job's source archive (`/api/project/:jobId/source.zip`, etc.) ronald james morgan III 09212001 dob
 * - 'worker-upload': authorizes ONLY worker artifact upload endpoints (`/api/worker/jobs/:jobId/upload-session`, etc.) ronald james morgan III 09212001 dob
 * Note: 'any' is prohibited. Every caller must specify its exact scope. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export type WorkerTokenScope = 'source-download' | 'worker-upload'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface WorkerJobTokenClaims { // ronald james morgan III 09212001 dob
  v: number; // ronald james morgan III 09212001 dob
  kid: string; // ronald james morgan III 09212001 dob
  jobId: string; // ronald james morgan III 09212001 dob
  scope: WorkerTokenScope; // ronald james morgan III 09212001 dob
  iat: number; // ronald james morgan III 09212001 dob
  exp: number; // ronald james morgan III 09212001 dob
  jti: string; // ronald james morgan III 09212001 dob
  nonce?: string; // ronald james morgan III 09212001 dob
  runId?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface GenerateWorkerJobTokenOptions { // ronald james morgan III 09212001 dob
  jobId: string; // ronald james morgan III 09212001 dob
  scope: WorkerTokenScope; // ronald james morgan III 09212001 dob
  ttlMs?: number; // ronald james morgan III 09212001 dob
  runId?: string; // ronald james morgan III 09212001 dob
  issuedAtMs?: number; // ronald james morgan III 09212001 dob
  secretOverride?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Default TTLs: ronald james morgan III 09212001 dob
 * - worker-upload tokens (exchanged via OIDC): 15 minutes ronald james morgan III 09212001 dob
 * - source-download tokens (exchanged via OIDC or minted for source bundle acquisition): 15 minutes ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export const DEFAULT_UPLOAD_TOKEN_TTL_MS = 15 * 60 * 1000; // ronald james morgan III 09212001 dob
export const DEFAULT_SOURCE_DOWNLOAD_TOKEN_TTL_MS = 15 * 60 * 1000; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function validateExplicitWorkerScope(scope: unknown): WorkerTokenScope | null { // ronald james morgan III 09212001 dob
  if (scope === 'source-download' || scope === 'worker-upload') { // ronald james morgan III 09212001 dob
    return scope; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return null; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function generateWorkerJobToken( // ronald james morgan III 09212001 dob
  optionsOrJobId: GenerateWorkerJobTokenOptions | string, // ronald james morgan III 09212001 dob
  ttlMsArg?: number, // ronald james morgan III 09212001 dob
  scopeArg?: WorkerTokenScope // ronald james morgan III 09212001 dob
): { token: string; expiresAt: number; kid: string } { // ronald james morgan III 09212001 dob
  const options: GenerateWorkerJobTokenOptions = // ronald james morgan III 09212001 dob
    typeof optionsOrJobId === 'string' // ronald james morgan III 09212001 dob
      ? { jobId: optionsOrJobId, ttlMs: ttlMsArg, scope: scopeArg as WorkerTokenScope } // ronald james morgan III 09212001 dob
      : optionsOrJobId; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!options.jobId || typeof options.jobId !== 'string' || options.jobId.trim().length === 0) { // ronald james morgan III 09212001 dob
    throw new Error('[WORKER_TOKEN_JOB_ID_MISSING] jobId is required to generate a worker token.'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const validatedScope = validateExplicitWorkerScope(options.scope); // ronald james morgan III 09212001 dob
  if (!validatedScope) { // ronald james morgan III 09212001 dob
    throw new Error( // ronald james morgan III 09212001 dob
      `[WORKER_TOKEN_SCOPE_INVALID] Explicit token scope ('source-download' | 'worker-upload') is required (got '${String(options.scope)}').` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const secret = options.secretOverride ?? getWorkerSigningSecret(); // ronald james morgan III 09212001 dob
  const check = validateSigningSecretStrength(secret); // ronald james morgan III 09212001 dob
  if (!check.valid) { // ronald james morgan III 09212001 dob
    throw new Error(`[SecurityConfig] Refusing to sign token: ${check.reason}`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const defaultTtl = // ronald james morgan III 09212001 dob
    validatedScope === 'worker-upload' ? DEFAULT_UPLOAD_TOKEN_TTL_MS : DEFAULT_SOURCE_DOWNLOAD_TOKEN_TTL_MS; // ronald james morgan III 09212001 dob
  const iat = options.issuedAtMs ?? Date.now(); // ronald james morgan III 09212001 dob
  const exp = iat + (options.ttlMs ?? defaultTtl); // ronald james morgan III 09212001 dob
  const jti = crypto.randomBytes(12).toString('hex'); // ronald james morgan III 09212001 dob
  const kid = computeSigningKeyId(secret); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const claims: WorkerJobTokenClaims = { // ronald james morgan III 09212001 dob
    v: 2, // ronald james morgan III 09212001 dob
    kid, // ronald james morgan III 09212001 dob
    jobId: options.jobId, // ronald james morgan III 09212001 dob
    scope: validatedScope, // ronald james morgan III 09212001 dob
    iat, // ronald james morgan III 09212001 dob
    exp, // ronald james morgan III 09212001 dob
    jti, // ronald james morgan III 09212001 dob
    ...(options.runId ? { runId: String(options.runId) } : {}), // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const payloadB64 = Buffer.from(JSON.stringify(claims), 'utf8').toString('base64url'); // ronald james morgan III 09212001 dob
  const sig = crypto.createHmac('sha256', secret).update(`v2.${payloadB64}`).digest('hex'); // ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    token: `v2.${payloadB64}.${sig}`, // ronald james morgan III 09212001 dob
    expiresAt: exp, // ronald james morgan III 09212001 dob
    kid, // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface VerifyWorkerJobTokenResult { // ronald james morgan III 09212001 dob
  valid: boolean; // ronald james morgan III 09212001 dob
  reason?: string; // ronald james morgan III 09212001 dob
  reasonCode?: string; // ronald james morgan III 09212001 dob
  claims?: WorkerJobTokenClaims; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function constantTimeStringEquals(expected: string, actual: string): boolean { // ronald james morgan III 09212001 dob
  if (!expected || !actual) return false; // ronald james morgan III 09212001 dob
  const a = Buffer.from(expected, 'utf8'); // ronald james morgan III 09212001 dob
  const b = Buffer.from(actual, 'utf8'); // ronald james morgan III 09212001 dob
  if (a.length !== b.length) return false; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    return crypto.timingSafeEqual(a, b); // ronald james morgan III 09212001 dob
  } catch { // ronald james morgan III 09212001 dob
    return false; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Verifies a worker job token with strict scope separation and compromise-safe key rotation: ronald james morgan III 09212001 dob
 * 1. Requires caller to pass an explicit `requiredScope` ('source-download' or 'worker-upload'). ronald james morgan III 09212001 dob
 * 2. Unconditionally rejects all legacy `<expiresAtMs>.<hex-hmac>` tokens across all scopes (`LEGACY_TOKEN_FORMAT_REVOKED`). ronald james morgan III 09212001 dob
 * 3. Requires `v2.<base64url-claims>.<hmac>` tokens with a valid `kid` fingerprint: ronald james morgan III 09212001 dob
 *    - Rejects any token whose `kid` is in `WORKER_REVOKED_KEY_IDS` (`KEY_ID_REVOKED`). ronald james morgan III 09212001 dob
 *    - In default `'compromise'` rotation mode, rejects ALL tokens verifiable only with `WORKER_SIGNING_SECRET_PREVIOUS` ronald james morgan III 09212001 dob
 *      (`PREVIOUS_KEY_COMPROMISED_OR_DISABLED`), regardless of `iat`. ronald james morgan III 09212001 dob
 *    - In explicit `'rolling'` rotation mode, accepts `WORKER_SIGNING_SECRET_PREVIOUS` ONLY when `revokedBeforeMs > 0`, ronald james morgan III 09212001 dob
 *      `previousKeyMaxIatMs > 0`, and `revokedBeforeMs <= claims.iat <= previousKeyMaxIatMs`, preventing a previous key ronald james morgan III 09212001 dob
 *      from minting tokens with fresh/future `iat` values after rotation cutover. ronald james morgan III 09212001 dob
 *    - Enforces `claims.jobId === jobId`, `claims.scope === requiredScope`, `now <= claims.exp`, and `runId` binding. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function verifyWorkerJobToken( // ronald james morgan III 09212001 dob
  jobId: string, // ronald james morgan III 09212001 dob
  token: string | undefined | null, // ronald james morgan III 09212001 dob
  optionsOrScope: // ronald james morgan III 09212001 dob
    | { // ronald james morgan III 09212001 dob
        requiredScope: WorkerTokenScope; // ronald james morgan III 09212001 dob
        expectedRunId?: string; // ronald james morgan III 09212001 dob
        nowMs?: number; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    | WorkerTokenScope // ronald james morgan III 09212001 dob
): VerifyWorkerJobTokenResult { // ronald james morgan III 09212001 dob
  if (!token || typeof token !== 'string' || !jobId) { // ronald james morgan III 09212001 dob
    return { valid: false, reasonCode: 'TOKEN_MISSING', reason: 'Missing worker authorization token.' }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const options = // ronald james morgan III 09212001 dob
    typeof optionsOrScope === 'string' // ronald james morgan III 09212001 dob
      ? { requiredScope: optionsOrScope } // ronald james morgan III 09212001 dob
      : optionsOrScope; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const reqScope = validateExplicitWorkerScope(options?.requiredScope); // ronald james morgan III 09212001 dob
  if (!reqScope) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      reasonCode: 'REQUIRED_SCOPE_MISSING', // ronald james morgan III 09212001 dob
      reason: "Token verification requires an explicit requiredScope ('source-download' | 'worker-upload').", // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const trimmed = token.trim(); // ronald james morgan III 09212001 dob
  const now = options?.nowMs ?? Date.now(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let revokedBefore: number; // ronald james morgan III 09212001 dob
  let previousKeyMaxIat: number; // ronald james morgan III 09212001 dob
  let rotationMode: WorkerKeyRotationMode; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    revokedBefore = getRevokedBeforeMs(); // ronald james morgan III 09212001 dob
    previousKeyMaxIat = getPreviousKeyMaxIatMs(); // ronald james morgan III 09212001 dob
    rotationMode = getWorkerKeyRotationMode(); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      reasonCode: 'REVOCATION_CONFIG_INVALID', // ronald james morgan III 09212001 dob
      reason: err?.message || 'Invalid worker token revocation or rotation configuration.', // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let primarySecret: string; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    primarySecret = getWorkerSigningSecret(); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      reasonCode: 'SECRET_INVALID', // ronald james morgan III 09212001 dob
      reason: err?.message || 'Signing secret configuration invalid.', // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const revokedKeyIds = getRevokedKeyIds(); // ronald james morgan III 09212001 dob
  const primaryKid = computeSigningKeyId(primarySecret); // ronald james morgan III 09212001 dob
  if (revokedKeyIds.has(primaryKid)) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      reasonCode: 'KEY_ID_REVOKED', // ronald james morgan III 09212001 dob
      reason: `Active signing key kid '${primaryKid}' is listed in WORKER_REVOKED_KEY_IDS.`, // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const previousSecretRaw = getPreviousWorkerSigningSecret(); // ronald james morgan III 09212001 dob
  const previousSecret = // ronald james morgan III 09212001 dob
    previousSecretRaw && previousSecretRaw !== primarySecret ? previousSecretRaw : null; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Reject all legacy `<expiresAtMs>.<hex-hmac>` or `<jobId>:<expiresAtMs>.<hex-hmac>` tokens across ALL scopes | ronald james morgan III 09212001 dob
  if (!trimmed.startsWith('v2.')) { // ronald james morgan III 09212001 dob
    const parts = trimmed.split('.'); // ronald james morgan III 09212001 dob
    if (parts.length === 2) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        valid: false, // ronald james morgan III 09212001 dob
        reasonCode: 'LEGACY_TOKEN_FORMAT_REVOKED', // ronald james morgan III 09212001 dob
        reason: // ronald james morgan III 09212001 dob
          'Legacy worker tokens lack issuance timestamps (iat), key IDs (kid), and scope binding and are permanently revoked across all endpoints.', // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return { valid: false, reasonCode: 'TOKEN_MALFORMED', reason: 'Malformed worker token format.' }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const parts = trimmed.split('.'); // ronald james morgan III 09212001 dob
  if (parts.length !== 3) { // ronald james morgan III 09212001 dob
    return { valid: false, reasonCode: 'TOKEN_MALFORMED', reason: 'Malformed v2 worker token.' }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const [, payloadB64, providedSig] = parts; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let claims: WorkerJobTokenClaims; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    claims = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')); // ronald james morgan III 09212001 dob
  } catch { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      reasonCode: 'TOKEN_MALFORMED', // ronald james morgan III 09212001 dob
      reason: 'Invalid worker token payload encoding.', // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!claims || typeof claims !== 'object') { // ronald james morgan III 09212001 dob
    return { valid: false, reasonCode: 'TOKEN_MALFORMED', reason: 'Empty worker token claims.' }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Check if token's declared `kid` is explicitly revoked before checking signatures | ronald james morgan III 09212001 dob
  if (claims.kid && typeof claims.kid === 'string' && revokedKeyIds.has(claims.kid.trim())) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      reasonCode: 'KEY_ID_REVOKED', // ronald james morgan III 09212001 dob
      reason: `Worker token key ID '${claims.kid}' has been explicitly revoked.`, // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const matchesSecret = (sec: string): boolean => { // ronald james morgan III 09212001 dob
    const expectedHex = crypto.createHmac('sha256', sec).update(`v2.${payloadB64}`).digest('hex'); // ronald james morgan III 09212001 dob
    const expectedB64Url = crypto.createHmac('sha256', sec).update(`v2.${payloadB64}`).digest('base64url'); // ronald james morgan III 09212001 dob
    return ( // ronald james morgan III 09212001 dob
      constantTimeStringEquals(expectedHex, providedSig) || // ronald james morgan III 09212001 dob
      constantTimeStringEquals(expectedB64Url, providedSig) // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const matchedPrimary = matchesSecret(primarySecret); // ronald james morgan III 09212001 dob
  const matchedPrevious = !matchedPrimary && previousSecret ? matchesSecret(previousSecret) : false; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!matchedPrimary && !matchedPrevious) { // ronald james morgan III 09212001 dob
    return { valid: false, reasonCode: 'INVALID_SIGNATURE', reason: 'Invalid worker token signature.' }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!claims.kid || typeof claims.kid !== 'string' || claims.kid.trim().length === 0) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      reasonCode: 'KEY_ID_MISSING', // ronald james morgan III 09212001 dob
      reason: 'Worker token is missing required key identifier (kid).', // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const verifyingSecret = matchedPrimary ? primarySecret : previousSecret!; // ronald james morgan III 09212001 dob
  const expectedKid = computeSigningKeyId(verifyingSecret); // ronald james morgan III 09212001 dob
  if (revokedKeyIds.has(expectedKid)) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      reasonCode: 'KEY_ID_REVOKED', // ronald james morgan III 09212001 dob
      reason: `Signing key kid '${expectedKid}' has been revoked.`, // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (claims.kid !== expectedKid) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      reasonCode: 'KEY_ID_MISMATCH', // ronald james morgan III 09212001 dob
      reason: 'Worker token key fingerprint (kid) does not match verifying secret.', // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (claims.jobId !== jobId) { // ronald james morgan III 09212001 dob
    return { valid: false, reasonCode: 'JOB_ID_MISMATCH', reason: 'Worker token jobId mismatch.' }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (typeof claims.exp !== 'number' || !Number.isFinite(claims.exp) || now > claims.exp) { // ronald james morgan III 09212001 dob
    return { valid: false, reasonCode: 'TOKEN_EXPIRED', reason: 'Worker token has expired.' }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (typeof claims.iat !== 'number' || !Number.isFinite(claims.iat) || claims.iat <= 0) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      reasonCode: 'TOKEN_MALFORMED', // ronald james morgan III 09212001 dob
      reason: 'Worker token is missing a valid issuance timestamp (iat).', // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  // Reject tokens claiming a future iat (> 5s clock skew) | ronald james morgan III 09212001 dob
  if (claims.iat > now + 5000) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      reasonCode: 'TOKEN_FUTURE_IAT', // ronald james morgan III 09212001 dob
      reason: 'Worker token issuance timestamp (iat) is in the future.', // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Compromise vs. Rolling rotation handling for WORKER_SIGNING_SECRET_PREVIOUS | ronald james morgan III 09212001 dob
  if (matchedPrevious) { // ronald james morgan III 09212001 dob
    if (rotationMode !== 'rolling') { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        valid: false, // ronald james morgan III 09212001 dob
        reasonCode: 'PREVIOUS_KEY_COMPROMISED_OR_DISABLED', // ronald james morgan III 09212001 dob
        reason: // ronald james morgan III 09212001 dob
          'Tokens signed with WORKER_SIGNING_SECRET_PREVIOUS are rejected when rotationMode is compromise (default).', // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (revokedBefore <= 0 || claims.iat < revokedBefore) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        valid: false, // ronald james morgan III 09212001 dob
        reasonCode: 'PREVIOUS_KEY_TOKEN_REVOKED', // ronald james morgan III 09212001 dob
        reason: // ronald james morgan III 09212001 dob
          'Token signed with previous signing secret is rejected (missing active rotation cutoff or issued before cutoff).', // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (previousKeyMaxIat <= 0) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        valid: false, // ronald james morgan III 09212001 dob
        reasonCode: 'PREVIOUS_KEY_MAX_IAT_MISSING', // ronald james morgan III 09212001 dob
        reason: // ronald james morgan III 09212001 dob
          'Rolling key rotation requires WORKER_PREVIOUS_KEY_MAX_IAT_MS to bound the maximum iat accepted for the previous key.', // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (claims.iat > previousKeyMaxIat) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        valid: false, // ronald james morgan III 09212001 dob
        reasonCode: 'PREVIOUS_KEY_MINTED_AFTER_CUTOVER', // ronald james morgan III 09212001 dob
        reason: // ronald james morgan III 09212001 dob
          'Token signed with previous signing secret has iat after WORKER_PREVIOUS_KEY_MAX_IAT_MS cutover (forged fresh iat rejected).', // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (revokedBefore > 0 && claims.iat < revokedBefore) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      reasonCode: 'TOKEN_REVOKED_BY_CUTOFF', // ronald james morgan III 09212001 dob
      reason: 'Worker token was issued prior to security revocation cutoff.', // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Explicit protection for Run #178 (`job-mvzlaxaz-gjsr`) | ronald james morgan III 09212001 dob
  if (REVOKED_INCIDENT_JOB_IDS.has(jobId)) { // ronald james morgan III 09212001 dob
    if (!matchedPrimary || claims.iat < INCIDENT_RUN_178_CUTOFF_MS) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        valid: false, // ronald james morgan III 09212001 dob
        reasonCode: 'REVOKED_INCIDENT_CREDENTIAL', // ronald james morgan III 09212001 dob
        reason: `Pre-Phase-4.1 credentials for incident job '${jobId}' (Run #178) have been permanently revoked.`, // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const claimScope = validateExplicitWorkerScope(claims.scope); // ronald james morgan III 09212001 dob
  if (!claimScope || claimScope !== reqScope) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      reasonCode: 'SCOPE_MISMATCH', // ronald james morgan III 09212001 dob
      reason: `Worker token scope '${String(claims.scope)}' is not permitted for required scope '${reqScope}'.`, // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (options?.expectedRunId) { // ronald james morgan III 09212001 dob
    if (claims.runId && String(claims.runId) !== String(options.expectedRunId)) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        valid: false, // ronald james morgan III 09212001 dob
        reasonCode: 'RUN_ID_MISMATCH', // ronald james morgan III 09212001 dob
        reason: `Worker token runId '${claims.runId}' does not match job runId '${options.expectedRunId}'.`, // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { valid: true, claims }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// ============================================================================ | ronald james morgan III 09212001 dob
// Shared Transactional / Redis OIDC Replay & Job-Run Binding Store | ronald james morgan III 09212001 dob
// ============================================================================ | ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface AtomicOidcExchangeRequest { // ronald james morgan III 09212001 dob
  jti: string; // ronald james morgan III 09212001 dob
  jobId: string; // ronald james morgan III 09212001 dob
  runId: string; // ronald james morgan III 09212001 dob
  ttlSeconds: number; // ronald james morgan III 09212001 dob
  nowMs: number; // ronald james morgan III 09212001 dob
  expectedRunId?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface AtomicOidcExchangeResult { // ronald james morgan III 09212001 dob
  allowed: boolean; // ronald james morgan III 09212001 dob
  code: 'OK' | 'OIDC_TOKEN_REPLAYED' | 'OIDC_RUN_ID_MISMATCH'; // ronald james morgan III 09212001 dob
  boundRunId: string; // ronald james morgan III 09212001 dob
  reason?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface OidcReplayStore { // ronald james morgan III 09212001 dob
  readonly backendType: 'redis'; // ronald james morgan III 09212001 dob
  consumeJtiAndBindRunAtomically(req: AtomicOidcExchangeRequest): Promise<AtomicOidcExchangeResult>; // ronald james morgan III 09212001 dob
  bindJobRunId(jobId: string, runId: string, ttlSeconds?: number): Promise<void>; // ronald james morgan III 09212001 dob
  getBoundRunId(jobId: string): Promise<string | undefined>; // ronald james morgan III 09212001 dob
  resetForTests(): Promise<void>; // ronald james morgan III 09212001 dob
  ping(): Promise<boolean>; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Atomic Redis Lua script executed via `EVAL`: ronald james morgan III 09212001 dob
 * - KEYS[1] = "oidc:jti:<jti>" ronald james morgan III 09212001 dob
 * - KEYS[2] = "oidc:job_run:<jobId>" ronald james morgan III 09212001 dob
 * - ARGV[1] = claims.run_id ronald james morgan III 09212001 dob
 * - ARGV[2] = ttlSeconds ronald james morgan III 09212001 dob
 * - ARGV[3] = expectedRunId (or "") ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * Atomically checks that the job's bound run_id (if already bound) matches `claims.run_id`, ronald james morgan III 09212001 dob
 * then executes `SET KEYS[1] ARGV[1] NX EX ttlSeconds`, and binds `KEYS[2]` to `ARGV[1]`. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export const REDIS_ATOMIC_OIDC_EXCHANGE_LUA = `
local existingRunId = redis.call('GET', KEYS[2])
if ARGV[3] ~= '' and existingRunId and existingRunId ~= ARGV[3] then
  return {0, 'OIDC_RUN_ID_MISMATCH', existingRunId}
end
if existingRunId and existingRunId ~= ARGV[1] then
  return {0, 'OIDC_RUN_ID_MISMATCH', existingRunId}
end
if ARGV[3] ~= '' and ARGV[3] ~= ARGV[1] then
  return {0, 'OIDC_RUN_ID_MISMATCH', ARGV[3]}
end
local setOk = redis.call('SET', KEYS[1], ARGV[1], 'NX', 'EX', tonumber(ARGV[2]))
if not setOk then
  return {0, 'OIDC_TOKEN_REPLAYED', existingRunId or ARGV[1]}
end
if not existingRunId then
  redis.call('SET', KEYS[2], ARGV[1], 'EX', math.max(tonumber(ARGV[2]), 86400))
end
return {1, 'OK', ARGV[1]}
`.trim(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function encodeRespCommand(args: string[]): Buffer { // ronald james morgan III 09212001 dob
  const parts: Buffer[] = [Buffer.from(`*${args.length}\r\n`, 'utf8')]; // ronald james morgan III 09212001 dob
  for (const arg of args) { // ronald james morgan III 09212001 dob
    const buf = Buffer.from(String(arg), 'utf8'); // ronald james morgan III 09212001 dob
    parts.push(Buffer.from(`$${buf.length}\r\n`, 'utf8'), buf, Buffer.from('\r\n', 'utf8')); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return Buffer.concat(parts); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
interface ParsedRespValue { // ronald james morgan III 09212001 dob
  value: any; // ronald james morgan III 09212001 dob
  bytesConsumed: number; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function parseRespReply(buffer: Buffer, offset = 0): ParsedRespValue | null { // ronald james morgan III 09212001 dob
  if (offset >= buffer.length) return null; // ronald james morgan III 09212001 dob
  const prefix = String.fromCharCode(buffer[offset]); // ronald james morgan III 09212001 dob
  const lineEnd = buffer.indexOf('\r\n', offset); // ronald james morgan III 09212001 dob
  if (lineEnd === -1) return null; // ronald james morgan III 09212001 dob
  const headerLine = buffer.subarray(offset + 1, lineEnd).toString('utf8'); // ronald james morgan III 09212001 dob
  const nextOffset = lineEnd + 2; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (prefix === '+') { // ronald james morgan III 09212001 dob
    return { value: headerLine, bytesConsumed: nextOffset - offset }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (prefix === '-') { // ronald james morgan III 09212001 dob
    return { value: new Error(headerLine), bytesConsumed: nextOffset - offset }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (prefix === ':') { // ronald james morgan III 09212001 dob
    return { value: Number(headerLine), bytesConsumed: nextOffset - offset }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (prefix === '$') { // ronald james morgan III 09212001 dob
    const len = Number(headerLine); // ronald james morgan III 09212001 dob
    if (len === -1) { // ronald james morgan III 09212001 dob
      return { value: null, bytesConsumed: nextOffset - offset }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    const endOfBulk = nextOffset + len; // ronald james morgan III 09212001 dob
    if (buffer.length < endOfBulk + 2) return null; // ronald james morgan III 09212001 dob
    const strVal = buffer.subarray(nextOffset, endOfBulk).toString('utf8'); // ronald james morgan III 09212001 dob
    return { value: strVal, bytesConsumed: endOfBulk + 2 - offset }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (prefix === '*') { // ronald james morgan III 09212001 dob
    const count = Number(headerLine); // ronald james morgan III 09212001 dob
    if (count === -1) { // ronald james morgan III 09212001 dob
      return { value: null, bytesConsumed: nextOffset - offset }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    const arr: any[] = []; // ronald james morgan III 09212001 dob
    let cursor = nextOffset; // ronald james morgan III 09212001 dob
    for (let i = 0; i < count; i++) { // ronald james morgan III 09212001 dob
      const item = parseRespReply(buffer, cursor); // ronald james morgan III 09212001 dob
      if (!item) return null; // ronald james morgan III 09212001 dob
      arr.push(item.value); // ronald james morgan III 09212001 dob
      cursor += item.bytesConsumed; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return { value: arr, bytesConsumed: cursor - offset }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  throw new Error(`Unexpected RESP prefix '${prefix}'`); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface RedisTlsConnectionOptions { // ronald james morgan III 09212001 dob
  ca?: string | Buffer | Array<string | Buffer>; // ronald james morgan III 09212001 dob
  cert?: string | Buffer; // ronald james morgan III 09212001 dob
  key?: string | Buffer; // ronald james morgan III 09212001 dob
  servername?: string; // ronald james morgan III 09212001 dob
  rejectUnauthorized?: boolean; // ronald james morgan III 09212001 dob
  checkServerIdentity?: typeof tls.checkServerIdentity; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface RedisOidcReplayStoreOptions { // ronald james morgan III 09212001 dob
  keyPrefix?: string; // ronald james morgan III 09212001 dob
  connectTimeoutMs?: number; // ronald james morgan III 09212001 dob
  tlsOptions?: RedisTlsConnectionOptions; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Production-grade TCP / TLS Redis RESP client for atomic OIDC `jti` anti-replay and `jobId -> run_id` binding. ronald james morgan III 09212001 dob
 * - Uses `tls.connect()` exclusively for `rediss://` URLs with certificate & hostname verification (`rejectUnauthorized: true`). ronald james morgan III 09212001 dob
 * - Uses `net.createConnection()` exclusively for `redis://` URLs. ronald james morgan III 09212001 dob
 * - Never downgrades `rediss://` to plaintext TCP. ronald james morgan III 09212001 dob
 * - Supports both Redis 6+ ACL `AUTH <username> <password>` and legacy `AUTH <password>`. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export class RedisOidcReplayStore implements OidcReplayStore { // ronald james morgan III 09212001 dob
  public readonly backendType = 'redis' as const; // ronald james morgan III 09212001 dob
  public readonly protocol: 'redis:' | 'rediss:'; // ronald james morgan III 09212001 dob
  private readonly host: string; // ronald james morgan III 09212001 dob
  private readonly port: number; // ronald james morgan III 09212001 dob
  private readonly username?: string; // ronald james morgan III 09212001 dob
  private readonly password?: string; // ronald james morgan III 09212001 dob
  private readonly db?: number; // ronald james morgan III 09212001 dob
  private readonly keyPrefix: string; // ronald james morgan III 09212001 dob
  private readonly connectTimeoutMs: number; // ronald james morgan III 09212001 dob
  private readonly tlsOptions?: RedisTlsConnectionOptions; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  constructor( // ronald james morgan III 09212001 dob
    redisUrl: string, // ronald james morgan III 09212001 dob
    keyPrefixOrOptions: string | RedisOidcReplayStoreOptions = 'ueb:oidc:', // ronald james morgan III 09212001 dob
    connectTimeoutMsArg = 2500 // ronald james morgan III 09212001 dob
  ) { // ronald james morgan III 09212001 dob
    const parsed = new URL(redisUrl); // ronald james morgan III 09212001 dob
    if (parsed.protocol !== 'redis:' && parsed.protocol !== 'rediss:') { // ronald james morgan III 09212001 dob
      throw new Error(`Invalid Redis URL protocol '${parsed.protocol}'. Expected redis:// or rediss://`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    this.protocol = parsed.protocol; // ronald james morgan III 09212001 dob
    this.host = parsed.hostname || '127.0.0.1'; // ronald james morgan III 09212001 dob
    this.port = parsed.port ? Number(parsed.port) : 6379; // ronald james morgan III 09212001 dob
    this.username = parsed.username ? decodeURIComponent(parsed.username) : undefined; // ronald james morgan III 09212001 dob
    this.password = parsed.password ? decodeURIComponent(parsed.password) : undefined; // ronald james morgan III 09212001 dob
    const dbPath = parsed.pathname?.replace(/^\//, ''); // ronald james morgan III 09212001 dob
    this.db = dbPath && /^\d+$/.test(dbPath) ? Number(dbPath) : undefined; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (typeof keyPrefixOrOptions === 'string') { // ronald james morgan III 09212001 dob
      this.keyPrefix = keyPrefixOrOptions; // ronald james morgan III 09212001 dob
      this.connectTimeoutMs = connectTimeoutMsArg; // ronald james morgan III 09212001 dob
      this.tlsOptions = undefined; // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      this.keyPrefix = keyPrefixOrOptions.keyPrefix ?? 'ueb:oidc:'; // ronald james morgan III 09212001 dob
      this.connectTimeoutMs = keyPrefixOrOptions.connectTimeoutMs ?? connectTimeoutMsArg; // ronald james morgan III 09212001 dob
      this.tlsOptions = keyPrefixOrOptions.tlsOptions; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  private resolveCaOption(): string | Buffer | Array<string | Buffer> | undefined { // ronald james morgan III 09212001 dob
    if (this.tlsOptions?.ca !== undefined) { // ronald james morgan III 09212001 dob
      return this.tlsOptions.ca; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    const envCaCert = process.env.REDIS_TLS_CA_CERT; // ronald james morgan III 09212001 dob
    if (envCaCert && envCaCert.trim().length > 0) { // ronald james morgan III 09212001 dob
      return envCaCert; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    const envCaPath = process.env.REDIS_TLS_CA_PATH; // ronald james morgan III 09212001 dob
    if (envCaPath && envCaPath.trim().length > 0 && fs.existsSync(envCaPath.trim())) { // ronald james morgan III 09212001 dob
      return fs.readFileSync(envCaPath.trim()); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return undefined; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  private async execCommand(args: string[]): Promise<any> { // ronald james morgan III 09212001 dob
    return new Promise((resolve, reject) => { // ronald james morgan III 09212001 dob
      let settled = false; // ronald james morgan III 09212001 dob
      let acc = Buffer.alloc(0); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const pendingCommands: string[][] = []; // ronald james morgan III 09212001 dob
      if (this.username && this.password !== undefined) { // ronald james morgan III 09212001 dob
        pendingCommands.push(['AUTH', this.username, this.password]); // ronald james morgan III 09212001 dob
      } else if (this.password !== undefined && this.password.length > 0) { // ronald james morgan III 09212001 dob
        pendingCommands.push(['AUTH', this.password]); // ronald james morgan III 09212001 dob
      } else if (this.username) { // ronald james morgan III 09212001 dob
        pendingCommands.push(['AUTH', this.username, '']); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (this.db !== undefined && this.db > 0) { // ronald james morgan III 09212001 dob
        pendingCommands.push(['SELECT', String(this.db)]); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      pendingCommands.push(args); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const expectedReplies = pendingCommands.length; // ronald james morgan III 09212001 dob
      let receivedReplies = 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const isTls = this.protocol === 'rediss:'; // ronald james morgan III 09212001 dob
      const rejectUnauthorized = // ronald james morgan III 09212001 dob
        this.tlsOptions?.rejectUnauthorized !== undefined ? this.tlsOptions.rejectUnauthorized : true; // ronald james morgan III 09212001 dob
      const defaultServername = net.isIP(this.host) === 0 ? this.host : undefined; // ronald james morgan III 09212001 dob
      const effectiveServername = this.tlsOptions?.servername ?? defaultServername; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const socket: net.Socket | tls.TLSSocket = isTls // ronald james morgan III 09212001 dob
        ? tls.connect({ // ronald james morgan III 09212001 dob
            host: this.host, // ronald james morgan III 09212001 dob
            port: this.port, // ronald james morgan III 09212001 dob
            servername: effectiveServername, // ronald james morgan III 09212001 dob
            rejectUnauthorized, // ronald james morgan III 09212001 dob
            ca: this.resolveCaOption(), // ronald james morgan III 09212001 dob
            cert: this.tlsOptions?.cert, // ronald james morgan III 09212001 dob
            key: this.tlsOptions?.key, // ronald james morgan III 09212001 dob
            ...(this.tlsOptions?.checkServerIdentity // ronald james morgan III 09212001 dob
              ? { checkServerIdentity: this.tlsOptions.checkServerIdentity } // ronald james morgan III 09212001 dob
              : {}), // ronald james morgan III 09212001 dob
          }) // ronald james morgan III 09212001 dob
        : net.createConnection({ host: this.host, port: this.port }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const timer = setTimeout(() => { // ronald james morgan III 09212001 dob
        if (!settled) { // ronald james morgan III 09212001 dob
          settled = true; // ronald james morgan III 09212001 dob
          socket.destroy(); // ronald james morgan III 09212001 dob
          reject( // ronald james morgan III 09212001 dob
            new Error( // ronald james morgan III 09212001 dob
              `Redis OIDC replay store (${this.protocol}) timed out after ${this.connectTimeoutMs}ms (${this.host}:${this.port})` // ronald james morgan III 09212001 dob
            ) // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }, this.connectTimeoutMs); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const writePendingCommands = () => { // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          if (isTls) { // ronald james morgan III 09212001 dob
            const tlsSock = socket as tls.TLSSocket; // ronald james morgan III 09212001 dob
            if (rejectUnauthorized && !tlsSock.authorized) { // ronald james morgan III 09212001 dob
              const authErr = tlsSock.authorizationError || new Error('TLS certificate authorization failed'); // ronald james morgan III 09212001 dob
              if (!settled) { // ronald james morgan III 09212001 dob
                settled = true; // ronald james morgan III 09212001 dob
                clearTimeout(timer); // ronald james morgan III 09212001 dob
                socket.destroy(); // ronald james morgan III 09212001 dob
                reject( // ronald james morgan III 09212001 dob
                  new Error( // ronald james morgan III 09212001 dob
                    `Redis OIDC replay store TLS verification failed (${this.host}:${this.port}): ${authErr.message}` // ronald james morgan III 09212001 dob
                  ) // ronald james morgan III 09212001 dob
                ); // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
              return; // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
          const batch = Buffer.concat(pendingCommands.map((cmd) => encodeRespCommand(cmd))); // ronald james morgan III 09212001 dob
          socket.write(batch); // ronald james morgan III 09212001 dob
        } catch (err: any) { // ronald james morgan III 09212001 dob
          if (!settled) { // ronald james morgan III 09212001 dob
            settled = true; // ronald james morgan III 09212001 dob
            clearTimeout(timer); // ronald james morgan III 09212001 dob
            socket.destroy(); // ronald james morgan III 09212001 dob
            reject(err); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      socket.on('error', (err: any) => { // ronald james morgan III 09212001 dob
        if (!settled) { // ronald james morgan III 09212001 dob
          settled = true; // ronald james morgan III 09212001 dob
          clearTimeout(timer); // ronald james morgan III 09212001 dob
          const codeSuffix = err?.code ? ` [${err.code}]` : ''; // ronald james morgan III 09212001 dob
          reject( // ronald james morgan III 09212001 dob
            new Error( // ronald james morgan III 09212001 dob
              `Redis OIDC replay store ${isTls ? 'TLS ' : ''}connection error (${this.host}:${this.port})${codeSuffix}: ${err.message}` // ronald james morgan III 09212001 dob
            ) // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (isTls) { // ronald james morgan III 09212001 dob
        (socket as tls.TLSSocket).on('secureConnect', writePendingCommands); // ronald james morgan III 09212001 dob
      } else { // ronald james morgan III 09212001 dob
        socket.on('connect', writePendingCommands); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      socket.on('data', (chunk: Buffer) => { // ronald james morgan III 09212001 dob
        acc = Buffer.concat([acc, chunk]); // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          while (receivedReplies < expectedReplies) { // ronald james morgan III 09212001 dob
            const parsed = parseRespReply(acc, 0); // ronald james morgan III 09212001 dob
            if (!parsed) break; // ronald james morgan III 09212001 dob
            acc = acc.subarray(parsed.bytesConsumed); // ronald james morgan III 09212001 dob
            receivedReplies++; // ronald james morgan III 09212001 dob
            if (parsed.value instanceof Error) { // ronald james morgan III 09212001 dob
              if (!settled) { // ronald james morgan III 09212001 dob
                settled = true; // ronald james morgan III 09212001 dob
                clearTimeout(timer); // ronald james morgan III 09212001 dob
                socket.end(); // ronald james morgan III 09212001 dob
                reject(parsed.value); // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
              return; // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
            if (receivedReplies === expectedReplies) { // ronald james morgan III 09212001 dob
              if (!settled) { // ronald james morgan III 09212001 dob
                settled = true; // ronald james morgan III 09212001 dob
                clearTimeout(timer); // ronald james morgan III 09212001 dob
                socket.end(); // ronald james morgan III 09212001 dob
                resolve(parsed.value); // ronald james morgan III 09212001 dob
              } // ronald james morgan III 09212001 dob
              return; // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } catch (err: any) { // ronald james morgan III 09212001 dob
          if (!settled) { // ronald james morgan III 09212001 dob
            settled = true; // ronald james morgan III 09212001 dob
            clearTimeout(timer); // ronald james morgan III 09212001 dob
            socket.destroy(); // ronald james morgan III 09212001 dob
            reject(err); // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      socket.on('close', () => { // ronald james morgan III 09212001 dob
        if (!settled) { // ronald james morgan III 09212001 dob
          settled = true; // ronald james morgan III 09212001 dob
          clearTimeout(timer); // ronald james morgan III 09212001 dob
          reject( // ronald james morgan III 09212001 dob
            new Error( // ronald james morgan III 09212001 dob
              `Redis ${isTls ? 'TLS ' : ''}connection closed unexpectedly before reply (${this.host}:${this.port})` // ronald james morgan III 09212001 dob
            ) // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  public async ping(): Promise<boolean> { // ronald james morgan III 09212001 dob
    const reply = await this.execCommand(['PING']); // ronald james morgan III 09212001 dob
    return reply === 'PONG'; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  public async consumeJtiAndBindRunAtomically( // ronald james morgan III 09212001 dob
    req: AtomicOidcExchangeRequest // ronald james morgan III 09212001 dob
  ): Promise<AtomicOidcExchangeResult> { // ronald james morgan III 09212001 dob
    const jtiKey = `${this.keyPrefix}jti:${req.jti}`; // ronald james morgan III 09212001 dob
    const jobRunKey = `${this.keyPrefix}job_run:${req.jobId}`; // ronald james morgan III 09212001 dob
    const ttlSec = Math.max(1, Math.ceil(req.ttlSeconds)); // ronald james morgan III 09212001 dob
    const reply = await this.execCommand([ // ronald james morgan III 09212001 dob
      'EVAL', // ronald james morgan III 09212001 dob
      REDIS_ATOMIC_OIDC_EXCHANGE_LUA, // ronald james morgan III 09212001 dob
      '2', // ronald james morgan III 09212001 dob
      jtiKey, // ronald james morgan III 09212001 dob
      jobRunKey, // ronald james morgan III 09212001 dob
      String(req.runId), // ronald james morgan III 09212001 dob
      String(ttlSec), // ronald james morgan III 09212001 dob
      req.expectedRunId ? String(req.expectedRunId) : '', // ronald james morgan III 09212001 dob
    ]); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!Array.isArray(reply) || reply.length < 3) { // ronald james morgan III 09212001 dob
      throw new Error(`Unexpected EVAL reply from Redis OIDC replay store: ${JSON.stringify(reply)}`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const allowed = Number(reply[0]) === 1; // ronald james morgan III 09212001 dob
    const code = String(reply[1]) as AtomicOidcExchangeResult['code']; // ronald james morgan III 09212001 dob
    const boundRunId = String(reply[2] || req.runId); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!allowed) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        allowed: false, // ronald james morgan III 09212001 dob
        code, // ronald james morgan III 09212001 dob
        boundRunId, // ronald james morgan III 09212001 dob
        reason: // ronald james morgan III 09212001 dob
          code === 'OIDC_TOKEN_REPLAYED' // ronald james morgan III 09212001 dob
            ? 'OIDC token jti has already been exchanged (atomic Redis NX replay protection rejected).' // ronald james morgan III 09212001 dob
            : `OIDC run_id '${req.runId}' does not match job's bound run_id '${boundRunId}'.`, // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      allowed: true, // ronald james morgan III 09212001 dob
      code: 'OK', // ronald james morgan III 09212001 dob
      boundRunId, // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  public async bindJobRunId(jobId: string, runId: string, ttlSeconds = 86400): Promise<void> { // ronald james morgan III 09212001 dob
    if (!jobId || !runId) return; // ronald james morgan III 09212001 dob
    const jobRunKey = `${this.keyPrefix}job_run:${jobId}`; // ronald james morgan III 09212001 dob
    await this.execCommand(['SET', jobRunKey, String(runId), 'EX', String(Math.max(60, Math.ceil(ttlSeconds)))]); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  public async getBoundRunId(jobId: string): Promise<string | undefined> { // ronald james morgan III 09212001 dob
    if (!jobId) return undefined; // ronald james morgan III 09212001 dob
    const jobRunKey = `${this.keyPrefix}job_run:${jobId}`; // ronald james morgan III 09212001 dob
    const val = await this.execCommand(['GET', jobRunKey]); // ronald james morgan III 09212001 dob
    return typeof val === 'string' && val.length > 0 ? val : undefined; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  public async resetForTests(): Promise<void> { // ronald james morgan III 09212001 dob
    await this.execCommand(['FLUSHDB']); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface EmbeddedRedisServerOptions { // ronald james morgan III 09212001 dob
  tls?: { // ronald james morgan III 09212001 dob
    key: string | Buffer; // ronald james morgan III 09212001 dob
    cert: string | Buffer; // ronald james morgan III 09212001 dob
    ca?: string | Buffer; // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
  requireAuth?: { // ronald james morgan III 09212001 dob
    username?: string; // ronald james morgan III 09212001 dob
    password: string; // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
  hostname?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Embedded single-threaded TCP / TLS server speaking the Redis RESP protocol (`PING`, `AUTH`, `SELECT`, `EVAL`, `SET`, `GET`, `DEL`, `FLUSHDB`, `FLUSHALL`). ronald james morgan III 09212001 dob
 * Supports both plaintext `redis://` (`net.Server`) and TLS `rediss://` (`tls.Server`) as well as Redis 6+ ACL `AUTH <username> <password>` ronald james morgan III 09212001 dob
 * and legacy `AUTH <password>` authentication. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export class EmbeddedRedisRespServer { // ronald james morgan III 09212001 dob
  private server: net.Server | tls.Server | null = null; // ronald james morgan III 09212001 dob
  private store = new Map<string, { value: string; expiresAtMs: number | null }>(); // ronald james morgan III 09212001 dob
  private port = 0; // ronald james morgan III 09212001 dob
  private readonly options: EmbeddedRedisServerOptions; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  constructor(options: EmbeddedRedisServerOptions = {}) { // ronald james morgan III 09212001 dob
    this.options = options; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  private getEntry(key: string, nowMs: number): string | null { // ronald james morgan III 09212001 dob
    const entry = this.store.get(key); // ronald james morgan III 09212001 dob
    if (!entry) return null; // ronald james morgan III 09212001 dob
    if (entry.expiresAtMs !== null && nowMs > entry.expiresAtMs) { // ronald james morgan III 09212001 dob
      this.store.delete(key); // ronald james morgan III 09212001 dob
      return null; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return entry.value; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  private handleCommand(args: string[], session: { authenticated: boolean }): Buffer { // ronald james morgan III 09212001 dob
    const nowMs = Date.now(); // ronald james morgan III 09212001 dob
    const cmd = (args[0] || '').toUpperCase(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (cmd === 'AUTH') { // ronald james morgan III 09212001 dob
      const reqAuth = this.options.requireAuth; // ronald james morgan III 09212001 dob
      if (!reqAuth) { // ronald james morgan III 09212001 dob
        session.authenticated = true; // ronald james morgan III 09212001 dob
        return Buffer.from('+OK\r\n', 'utf8'); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (args.length >= 3) { // ronald james morgan III 09212001 dob
        const providedUser = args[1] || ''; // ronald james morgan III 09212001 dob
        const providedPass = args[2] || ''; // ronald james morgan III 09212001 dob
        const expectedUser = reqAuth.username || 'default'; // ronald james morgan III 09212001 dob
        if (providedUser === expectedUser && providedPass === reqAuth.password) { // ronald james morgan III 09212001 dob
          session.authenticated = true; // ronald james morgan III 09212001 dob
          return Buffer.from('+OK\r\n', 'utf8'); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        session.authenticated = false; // ronald james morgan III 09212001 dob
        return Buffer.from('-WRONGPASS invalid username-password pair or user is disabled.\r\n', 'utf8'); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (args.length === 2) { // ronald james morgan III 09212001 dob
        const providedPass = args[1] || ''; // ronald james morgan III 09212001 dob
        const expectedUser = reqAuth.username || 'default'; // ronald james morgan III 09212001 dob
        if (expectedUser === 'default' && providedPass === reqAuth.password) { // ronald james morgan III 09212001 dob
          session.authenticated = true; // ronald james morgan III 09212001 dob
          return Buffer.from('+OK\r\n', 'utf8'); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        session.authenticated = false; // ronald james morgan III 09212001 dob
        return Buffer.from('-WRONGPASS invalid username-password pair or user is disabled.\r\n', 'utf8'); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return Buffer.from('-ERR wrong number of arguments for \'auth\' command\r\n', 'utf8'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (this.options.requireAuth && !session.authenticated) { // ronald james morgan III 09212001 dob
      return Buffer.from('-NOAUTH Authentication required.\r\n', 'utf8'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (cmd === 'PING') { // ronald james morgan III 09212001 dob
      return Buffer.from('+PONG\r\n', 'utf8'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (cmd === 'SELECT') { // ronald james morgan III 09212001 dob
      return Buffer.from('+OK\r\n', 'utf8'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (cmd === 'FLUSHDB' || cmd === 'FLUSHALL') { // ronald james morgan III 09212001 dob
      this.store.clear(); // ronald james morgan III 09212001 dob
      return Buffer.from('+OK\r\n', 'utf8'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (cmd === 'GET') { // ronald james morgan III 09212001 dob
      const key = args[1] || ''; // ronald james morgan III 09212001 dob
      const val = this.getEntry(key, nowMs); // ronald james morgan III 09212001 dob
      if (val === null) return Buffer.from('$-1\r\n', 'utf8'); // ronald james morgan III 09212001 dob
      const buf = Buffer.from(val, 'utf8'); // ronald james morgan III 09212001 dob
      return Buffer.concat([Buffer.from(`$${buf.length}\r\n`, 'utf8'), buf, Buffer.from('\r\n', 'utf8')]); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (cmd === 'DEL') { // ronald james morgan III 09212001 dob
      let deleted = 0; // ronald james morgan III 09212001 dob
      for (let i = 1; i < args.length; i++) { // ronald james morgan III 09212001 dob
        if (this.store.delete(args[i])) deleted++; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      return Buffer.from(`:${deleted}\r\n`, 'utf8'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (cmd === 'SET') { // ronald james morgan III 09212001 dob
      const key = args[1] || ''; // ronald james morgan III 09212001 dob
      const val = args[2] ?? ''; // ronald james morgan III 09212001 dob
      let nx = false; // ronald james morgan III 09212001 dob
      let exSeconds: number | null = null; // ronald james morgan III 09212001 dob
      for (let i = 3; i < args.length; i++) { // ronald james morgan III 09212001 dob
        const opt = (args[i] || '').toUpperCase(); // ronald james morgan III 09212001 dob
        if (opt === 'NX') nx = true; // ronald james morgan III 09212001 dob
        if (opt === 'EX' && i + 1 < args.length) { // ronald james morgan III 09212001 dob
          exSeconds = Number(args[++i]); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      const existing = this.getEntry(key, nowMs); // ronald james morgan III 09212001 dob
      if (nx && existing !== null) { // ronald james morgan III 09212001 dob
        return Buffer.from('$-1\r\n', 'utf8'); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      const expiresAtMs = // ronald james morgan III 09212001 dob
        exSeconds !== null && Number.isFinite(exSeconds) && exSeconds > 0 // ronald james morgan III 09212001 dob
          ? nowMs + exSeconds * 1000 // ronald james morgan III 09212001 dob
          : null; // ronald james morgan III 09212001 dob
      this.store.set(key, { value: val, expiresAtMs }); // ronald james morgan III 09212001 dob
      return Buffer.from('+OK\r\n', 'utf8'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (cmd === 'EVAL') { // ronald james morgan III 09212001 dob
      const numKeys = Number(args[2] || '0'); // ronald james morgan III 09212001 dob
      if (numKeys !== 2) { // ronald james morgan III 09212001 dob
        return Buffer.from('-ERR Expected 2 keys for atomic OIDC EVAL script\r\n', 'utf8'); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      const jtiKey = args[3]; // ronald james morgan III 09212001 dob
      const jobRunKey = args[4]; // ronald james morgan III 09212001 dob
      const runId = args[5] || ''; // ronald james morgan III 09212001 dob
      const ttlSeconds = Number(args[6] || '300'); // ronald james morgan III 09212001 dob
      const expectedRunId = args[7] || ''; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const existingRunId = this.getEntry(jobRunKey, nowMs); // ronald james morgan III 09212001 dob
      if (expectedRunId !== '' && existingRunId !== null && existingRunId !== expectedRunId) { // ronald james morgan III 09212001 dob
        return this.encodeEvalResult(0, 'OIDC_RUN_ID_MISMATCH', existingRunId); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (existingRunId !== null && existingRunId !== runId) { // ronald james morgan III 09212001 dob
        return this.encodeEvalResult(0, 'OIDC_RUN_ID_MISMATCH', existingRunId); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (expectedRunId !== '' && expectedRunId !== runId) { // ronald james morgan III 09212001 dob
        return this.encodeEvalResult(0, 'OIDC_RUN_ID_MISMATCH', expectedRunId); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const existingJti = this.getEntry(jtiKey, nowMs); // ronald james morgan III 09212001 dob
      if (existingJti !== null) { // ronald james morgan III 09212001 dob
        return this.encodeEvalResult(0, 'OIDC_TOKEN_REPLAYED', existingRunId ?? runId); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const jtiExpiresAtMs = nowMs + Math.max(1, ttlSeconds) * 1000; // ronald james morgan III 09212001 dob
      this.store.set(jtiKey, { value: runId, expiresAtMs: jtiExpiresAtMs }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (existingRunId === null) { // ronald james morgan III 09212001 dob
        const runExpiresAtMs = nowMs + Math.max(ttlSeconds, 86400) * 1000; // ronald james morgan III 09212001 dob
        this.store.set(jobRunKey, { value: runId, expiresAtMs: runExpiresAtMs }); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      return this.encodeEvalResult(1, 'OK', runId); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return Buffer.from(`-ERR unknown command '${cmd}'\r\n`, 'utf8'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  private encodeEvalResult(allowed: number, code: string, boundRunId: string): Buffer { // ronald james morgan III 09212001 dob
    const codeBuf = Buffer.from(code, 'utf8'); // ronald james morgan III 09212001 dob
    const runBuf = Buffer.from(boundRunId, 'utf8'); // ronald james morgan III 09212001 dob
    return Buffer.concat([ // ronald james morgan III 09212001 dob
      Buffer.from(`*3\r\n:${allowed}\r\n$${codeBuf.length}\r\n`, 'utf8'), // ronald james morgan III 09212001 dob
      codeBuf, // ronald james morgan III 09212001 dob
      Buffer.from(`\r\n$${runBuf.length}\r\n`, 'utf8'), // ronald james morgan III 09212001 dob
      runBuf, // ronald james morgan III 09212001 dob
      Buffer.from('\r\n', 'utf8'), // ronald james morgan III 09212001 dob
    ]); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  private attachStreamHandler(stream: net.Socket | tls.TLSSocket): void { // ronald james morgan III 09212001 dob
    let buf = Buffer.alloc(0); // ronald james morgan III 09212001 dob
    const session = { authenticated: !this.options.requireAuth }; // ronald james morgan III 09212001 dob
    stream.on('data', (chunk: Buffer) => { // ronald james morgan III 09212001 dob
      buf = Buffer.concat([buf, chunk]); // ronald james morgan III 09212001 dob
      while (buf.length > 0) { // ronald james morgan III 09212001 dob
        let parsed: ParsedRespValue | null = null; // ronald james morgan III 09212001 dob
        try { // ronald james morgan III 09212001 dob
          parsed = parseRespReply(buf, 0); // ronald james morgan III 09212001 dob
        } catch { // ronald james morgan III 09212001 dob
          stream.destroy(); // ronald james morgan III 09212001 dob
          return; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (!parsed) break; // ronald james morgan III 09212001 dob
        buf = buf.subarray(parsed.bytesConsumed); // ronald james morgan III 09212001 dob
        if (Array.isArray(parsed.value)) { // ronald james morgan III 09212001 dob
          const reply = this.handleCommand( // ronald james morgan III 09212001 dob
            parsed.value.map((v: any) => String(v ?? '')), // ronald james morgan III 09212001 dob
            session // ronald james morgan III 09212001 dob
          ); // ronald james morgan III 09212001 dob
          stream.write(reply); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    stream.on('error', () => { // ronald james morgan III 09212001 dob
      // ignore client socket errors // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  public async start(listenPort = 0): Promise<string> { // ronald james morgan III 09212001 dob
    if (this.server) { // ronald james morgan III 09212001 dob
      return this.getUrl(); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (this.options.tls) { // ronald james morgan III 09212001 dob
      this.server = tls.createServer( // ronald james morgan III 09212001 dob
        { // ronald james morgan III 09212001 dob
          key: this.options.tls.key, // ronald james morgan III 09212001 dob
          cert: this.options.tls.cert, // ronald james morgan III 09212001 dob
          ca: this.options.tls.ca, // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        (tlsSocket) => this.attachStreamHandler(tlsSocket) // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      this.server.on('tlsClientError', () => { // ronald james morgan III 09212001 dob
        // Handshake errors are expected in invalid-cert/downgrade tests // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      this.server = net.createServer((socket) => this.attachStreamHandler(socket)); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    await new Promise<void>((resolve, reject) => { // ronald james morgan III 09212001 dob
      this.server!.once('error', reject); // ronald james morgan III 09212001 dob
      this.server!.listen(listenPort, '127.0.0.1', () => resolve()); // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    const addr = this.server.address() as net.AddressInfo; // ronald james morgan III 09212001 dob
    this.port = addr.port; // ronald james morgan III 09212001 dob
    return this.getUrl(); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  public async stop(): Promise<void> { // ronald james morgan III 09212001 dob
    if (!this.server) return; // ronald james morgan III 09212001 dob
    const srv = this.server; // ronald james morgan III 09212001 dob
    this.server = null; // ronald james morgan III 09212001 dob
    this.port = 0; // ronald james morgan III 09212001 dob
    await new Promise<void>((resolve) => srv.close(() => resolve())); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  public getPort(): number { // ronald james morgan III 09212001 dob
    return this.port; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  public getUrl(): string { // ronald james morgan III 09212001 dob
    if (!this.server || !this.port) { // ronald james morgan III 09212001 dob
      throw new Error('EmbeddedRedisRespServer is not running.'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    const scheme = this.options.tls ? 'rediss' : 'redis'; // ronald james morgan III 09212001 dob
    const host = this.options.hostname || (this.options.tls ? 'localhost' : '127.0.0.1'); // ronald james morgan III 09212001 dob
    return `${scheme}://${host}:${this.port}`; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
let activeReplayStoreOverride: OidcReplayStore | null = null; // ronald james morgan III 09212001 dob
let cachedConfiguredRedisUrl: string | null = null; // ronald james morgan III 09212001 dob
let cachedConfiguredRedisStore: RedisOidcReplayStore | null = null; // ronald james morgan III 09212001 dob
let localDevEmbeddedRedisServer: EmbeddedRedisRespServer | null = null; // ronald james morgan III 09212001 dob
let localDevEmbeddedRedisStore: RedisOidcReplayStore | null = null; // ronald james morgan III 09212001 dob
let testForceReplayStoreUnavailable = false; // ronald james morgan III 09212001 dob
let jobBoundRunIdCache = new Map<string, string>(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function setOidcReplayStoreForTests(store: OidcReplayStore | null): void { // ronald james morgan III 09212001 dob
  activeReplayStoreOverride = store; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function setForceOidcReplayStoreUnavailableForTests(unavailable: boolean): void { // ronald james morgan III 09212001 dob
  testForceReplayStoreUnavailable = unavailable; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Resolves the active shared OIDC replay store. ronald james morgan III 09212001 dob
 * - If `testForceReplayStoreUnavailable` is enabled, throws to test fail-closed behavior. ronald james morgan III 09212001 dob
 * - If `OIDC_REPLAY_REDIS_URL` or `REDIS_URL` is configured, returns a `RedisOidcReplayStore` ronald james morgan III 09212001 dob
 *   connected to that Redis endpoint. ronald james morgan III 09212001 dob
 * - In production (`NODE_ENV === 'production'`), if no Redis replay store is configured, throws ronald james morgan III 09212001 dob
 *   `OIDC_REPLAY_STORE_UNAVAILABLE` (fails closed). ronald james morgan III 09212001 dob
 * - In local development/test mode (when no external Redis URL is set), starts a local TCP ronald james morgan III 09212001 dob
 *   `EmbeddedRedisRespServer` and returns a `RedisOidcReplayStore` connected to it over TCP. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function getOidcReplayStore(): Promise<OidcReplayStore> { // ronald james morgan III 09212001 dob
  if (testForceReplayStoreUnavailable) { // ronald james morgan III 09212001 dob
    throw new Error('OIDC replay store is unavailable (forced outage for fail-closed verification).'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (activeReplayStoreOverride) { // ronald james morgan III 09212001 dob
    return activeReplayStoreOverride; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const configuredRedisUrl = (process.env.OIDC_REPLAY_REDIS_URL || process.env.REDIS_URL || '').trim(); // ronald james morgan III 09212001 dob
  if (configuredRedisUrl.length > 0) { // ronald james morgan III 09212001 dob
    if (cachedConfiguredRedisStore && cachedConfiguredRedisUrl === configuredRedisUrl) { // ronald james morgan III 09212001 dob
      return cachedConfiguredRedisStore; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    cachedConfiguredRedisUrl = configuredRedisUrl; // ronald james morgan III 09212001 dob
    cachedConfiguredRedisStore = new RedisOidcReplayStore(configuredRedisUrl); // ronald james morgan III 09212001 dob
    return cachedConfiguredRedisStore; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const effectiveEnv = (testNodeEnvOverride ?? process.env.NODE_ENV ?? 'development').trim().toLowerCase(); // ronald james morgan III 09212001 dob
  if (effectiveEnv === 'production') { // ronald james morgan III 09212001 dob
    throw new Error( // ronald james morgan III 09212001 dob
      'OIDC_REPLAY_REDIS_URL (or REDIS_URL) is required in production for shared atomic OIDC jti replay protection.' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!localDevEmbeddedRedisServer) { // ronald james morgan III 09212001 dob
    localDevEmbeddedRedisServer = new EmbeddedRedisRespServer(); // ronald james morgan III 09212001 dob
    const url = await localDevEmbeddedRedisServer.start(0); // ronald james morgan III 09212001 dob
    localDevEmbeddedRedisStore = new RedisOidcReplayStore(url); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return localDevEmbeddedRedisStore!; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export async function resetOidcReplayStateForTests(): Promise<void> { // ronald james morgan III 09212001 dob
  jobBoundRunIdCache.clear(); // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const store = await getOidcReplayStore(); // ronald james morgan III 09212001 dob
    await store.resetForTests(); // ronald james morgan III 09212001 dob
  } catch { // ronald james morgan III 09212001 dob
    // ignore if unavailable // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function clearInMemoryOidcReplayStateOnlyForTests(): void { // ronald james morgan III 09212001 dob
  jobBoundRunIdCache.clear(); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export async function bindJobToGitHubRunId(jobId: string, runId: string): Promise<void> { // ronald james morgan III 09212001 dob
  if (!jobId || !runId) return; // ronald james morgan III 09212001 dob
  jobBoundRunIdCache.set(jobId, String(runId)); // ronald james morgan III 09212001 dob
  const store = await getOidcReplayStore(); // ronald james morgan III 09212001 dob
  await store.bindJobRunId(jobId, String(runId)); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function getBoundGitHubRunId(jobId: string): string | undefined { // ronald james morgan III 09212001 dob
  return jobBoundRunIdCache.get(jobId); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export async function getBoundGitHubRunIdAsync(jobId: string): Promise<string | undefined> { // ronald james morgan III 09212001 dob
  const store = await getOidcReplayStore(); // ronald james morgan III 09212001 dob
  const fromStore = await store.getBoundRunId(jobId); // ronald james morgan III 09212001 dob
  if (fromStore) { // ronald james morgan III 09212001 dob
    jobBoundRunIdCache.set(jobId, fromStore); // ronald james morgan III 09212001 dob
    return fromStore; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return jobBoundRunIdCache.get(jobId); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// ============================================================================ | ronald james morgan III 09212001 dob
// GitHub Actions OIDC JWT Verification & Exchange | ronald james morgan III 09212001 dob
// ============================================================================ | ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const GITHUB_ACTIONS_OIDC_ISSUER = 'https://token.actions.githubusercontent.com'; // ronald james morgan III 09212001 dob
export const DEFAULT_OIDC_AUDIENCE = 'universal-exe-builder-worker'; // ronald james morgan III 09212001 dob
export const DEFAULT_ALLOWED_REPOSITORY = 'ronaldmorgan99-tech/windows-build-worker'; // ronald james morgan III 09212001 dob
export const DEFAULT_ALLOWED_REPOSITORY_OWNER = 'ronaldmorgan99-tech'; // ronald james morgan III 09212001 dob
export const DEFAULT_ALLOWED_WORKFLOW_FILE = '.github/workflows/windows-build.yml'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface GitHubOidcClaims { // ronald james morgan III 09212001 dob
  iss: string; // ronald james morgan III 09212001 dob
  sub: string; // ronald james morgan III 09212001 dob
  aud: string | string[]; // ronald james morgan III 09212001 dob
  exp: number; // ronald james morgan III 09212001 dob
  nbf?: number; // ronald james morgan III 09212001 dob
  iat: number; // ronald james morgan III 09212001 dob
  jti: string; // ronald james morgan III 09212001 dob
  repository: string; // ronald james morgan III 09212001 dob
  repository_owner: string; // ronald james morgan III 09212001 dob
  repository_id?: string; // ronald james morgan III 09212001 dob
  workflow_ref?: string; // ronald james morgan III 09212001 dob
  job_workflow_ref?: string; // ronald james morgan III 09212001 dob
  event_name: string; // ronald james morgan III 09212001 dob
  ref: string; // ronald james morgan III 09212001 dob
  sha: string; // ronald james morgan III 09212001 dob
  run_id: string; // ronald james morgan III 09212001 dob
  run_attempt?: string; // ronald james morgan III 09212001 dob
  actor?: string; // ronald james morgan III 09212001 dob
  runner_environment?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface JwkKey { // ronald james morgan III 09212001 dob
  kty: string; // ronald james morgan III 09212001 dob
  kid: string; // ronald james morgan III 09212001 dob
  use?: string; // ronald james morgan III 09212001 dob
  alg?: string; // ronald james morgan III 09212001 dob
  n?: string; // ronald james morgan III 09212001 dob
  e?: string; // ronald james morgan III 09212001 dob
  x5c?: string[]; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
interface JwksCache { // ronald james morgan III 09212001 dob
  keys: JwkKey[]; // ronald james morgan III 09212001 dob
  fetchedAtMs: number; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
let cachedGitHubJwks: JwksCache | null = null; // ronald james morgan III 09212001 dob
let testJwksOverride: JwkKey[] | null = null; // ronald james morgan III 09212001 dob
const JWKS_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour | ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function setOidcJwksOverrideForTests(keys: JwkKey[] | null): void { // ronald james morgan III 09212001 dob
  testJwksOverride = keys; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
async function fetchGitHubActionsJwks(forceRefresh = false): Promise<JwkKey[]> { // ronald james morgan III 09212001 dob
  if (testJwksOverride !== null) { // ronald james morgan III 09212001 dob
    return testJwksOverride; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const now = Date.now(); // ronald james morgan III 09212001 dob
  if (!forceRefresh && cachedGitHubJwks && now - cachedGitHubJwks.fetchedAtMs < JWKS_CACHE_TTL_MS) { // ronald james morgan III 09212001 dob
    return cachedGitHubJwks.keys; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const res = await fetch(`${GITHUB_ACTIONS_OIDC_ISSUER}/.well-known/jwks`, { // ronald james morgan III 09212001 dob
    method: 'GET', // ronald james morgan III 09212001 dob
    headers: { Accept: 'application/json' }, // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
  if (!res.ok) { // ronald james morgan III 09212001 dob
    throw new Error(`Failed to fetch GitHub Actions OIDC JWKS: HTTP ${res.status}`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const data = (await res.json()) as { keys?: JwkKey[] }; // ronald james morgan III 09212001 dob
  if (!data || !Array.isArray(data.keys) || data.keys.length === 0) { // ronald james morgan III 09212001 dob
    throw new Error('GitHub Actions OIDC JWKS response contained no keys.'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  cachedGitHubJwks = { // ronald james morgan III 09212001 dob
    keys: data.keys, // ronald james morgan III 09212001 dob
    fetchedAtMs: now, // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
  return data.keys; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface VerifyOidcTokenOptions { // ronald james morgan III 09212001 dob
  expectedJobId: string; // ronald james morgan III 09212001 dob
  expectedAudience?: string | string[]; // ronald james morgan III 09212001 dob
  allowedRepositories?: string[]; // ronald james morgan III 09212001 dob
  expectedRepositoryOwner?: string; // ronald james morgan III 09212001 dob
  expectedRepositoryId?: string; // ronald james morgan III 09212001 dob
  allowedWorkflowPathSubstring?: string; // ronald james morgan III 09212001 dob
  allowedEvents?: string[]; // ronald james morgan III 09212001 dob
  expectedRunId?: string; // ronald james morgan III 09212001 dob
  expectedCommitSha?: string; // ronald james morgan III 09212001 dob
  expectedRef?: string; // ronald james morgan III 09212001 dob
  nowMs?: number; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface VerifyOidcTokenResult { // ronald james morgan III 09212001 dob
  valid: boolean; // ronald james morgan III 09212001 dob
  status: number; // ronald james morgan III 09212001 dob
  code: string; // ronald james morgan III 09212001 dob
  reason?: string; // ronald james morgan III 09212001 dob
  claims?: GitHubOidcClaims; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function normalizeGitRef(ref: string): string { // ronald james morgan III 09212001 dob
  const trimmed = ref.trim().toLowerCase(); // ronald james morgan III 09212001 dob
  if (trimmed.startsWith('refs/heads/')) return trimmed; // ronald james morgan III 09212001 dob
  if (trimmed.startsWith('refs/tags/')) return trimmed; // ronald james morgan III 09212001 dob
  if (trimmed.startsWith('refs/')) return trimmed; // ronald james morgan III 09212001 dob
  return `refs/heads/${trimmed}`; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export async function verifyGitHubActionsOidcToken( // ronald james morgan III 09212001 dob
  jwtToken: string | undefined | null, // ronald james morgan III 09212001 dob
  options: VerifyOidcTokenOptions // ronald james morgan III 09212001 dob
): Promise<VerifyOidcTokenResult> { // ronald james morgan III 09212001 dob
  if (!jwtToken || typeof jwtToken !== 'string' || jwtToken.trim().length === 0) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      status: 401, // ronald james morgan III 09212001 dob
      code: 'OIDC_TOKEN_MISSING', // ronald james morgan III 09212001 dob
      reason: 'Missing GitHub Actions OIDC bearer token.', // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const parts = jwtToken.trim().split('.'); // ronald james morgan III 09212001 dob
  if (parts.length !== 3) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      status: 401, // ronald james morgan III 09212001 dob
      code: 'OIDC_TOKEN_MALFORMED', // ronald james morgan III 09212001 dob
      reason: 'OIDC token is not a valid 3-part JWT.', // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const [headerB64, payloadB64, signatureB64] = parts; // ronald james morgan III 09212001 dob
  let header: { alg?: string; kid?: string; typ?: string }; // ronald james morgan III 09212001 dob
  let claims: Record<string, any>; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8')); // ronald james morgan III 09212001 dob
    claims = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')); // ronald james morgan III 09212001 dob
  } catch { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      status: 401, // ronald james morgan III 09212001 dob
      code: 'OIDC_TOKEN_DECODE_FAILED', // ronald james morgan III 09212001 dob
      reason: 'Failed to decode OIDC JWT header or payload.', // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (header.alg !== 'RS256' || !header.kid) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      status: 401, // ronald james morgan III 09212001 dob
      code: 'OIDC_UNSUPPORTED_ALG', // ronald james morgan III 09212001 dob
      reason: `Unsupported OIDC JWT alg '${header.alg || 'none'}' or missing kid.`, // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 1. Verify cryptographic RS256 signature against GitHub Actions JWKS | ronald james morgan III 09212001 dob
  let keys: JwkKey[]; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    keys = await fetchGitHubActionsJwks(false); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      status: 503, // ronald james morgan III 09212001 dob
      code: 'OIDC_JWKS_UNAVAILABLE', // ronald james morgan III 09212001 dob
      reason: err?.message || 'Unable to retrieve GitHub OIDC JWKS.', // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let matchingKey = keys.find((k) => k.kid === header.kid); // ronald james morgan III 09212001 dob
  if (!matchingKey && testJwksOverride === null) { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      keys = await fetchGitHubActionsJwks(true); // ronald james morgan III 09212001 dob
      matchingKey = keys.find((k) => k.kid === header.kid); // ronald james morgan III 09212001 dob
    } catch { // ronald james morgan III 09212001 dob
      // Ignore refresh error; handled below // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!matchingKey) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      status: 401, // ronald james morgan III 09212001 dob
      code: 'OIDC_UNKNOWN_KID', // ronald james morgan III 09212001 dob
      reason: `No matching JWK found for kid '${header.kid}'.`, // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const publicKey = crypto.createPublicKey({ // ronald james morgan III 09212001 dob
      key: matchingKey as any, // ronald james morgan III 09212001 dob
      format: 'jwk', // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    const signedData = Buffer.from(`${headerB64}.${payloadB64}`, 'utf8'); // ronald james morgan III 09212001 dob
    const signature = Buffer.from(signatureB64, 'base64url'); // ronald james morgan III 09212001 dob
    const sigValid = crypto.verify('RSA-SHA256', signedData, publicKey, signature); // ronald james morgan III 09212001 dob
    if (!sigValid) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        valid: false, // ronald james morgan III 09212001 dob
        status: 401, // ronald james morgan III 09212001 dob
        code: 'OIDC_INVALID_SIGNATURE', // ronald james morgan III 09212001 dob
        reason: 'OIDC JWT cryptographic signature verification failed.', // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      status: 401, // ronald james morgan III 09212001 dob
      code: 'OIDC_SIGNATURE_ERROR', // ronald james morgan III 09212001 dob
      reason: `OIDC signature verification error: ${err?.message || 'invalid key'}`, // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 2. Validate Issuer (MANDATORY) | ronald james morgan III 09212001 dob
  if (claims.iss !== GITHUB_ACTIONS_OIDC_ISSUER) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      status: 401, // ronald james morgan III 09212001 dob
      code: 'OIDC_INVALID_ISSUER', // ronald james morgan III 09212001 dob
      reason: `Invalid OIDC issuer '${String(claims.iss || '')}'. Expected '${GITHUB_ACTIONS_OIDC_ISSUER}'.`, // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 3. Validate Expiration, Issued-At (MANDATORY), and Not-Before | ronald james morgan III 09212001 dob
  const nowSec = Math.floor((options.nowMs ?? Date.now()) / 1000); // ronald james morgan III 09212001 dob
  const clockSkewSec = 30; // ronald james morgan III 09212001 dob
  if (typeof claims.exp !== 'number' || !Number.isFinite(claims.exp) || nowSec > claims.exp + clockSkewSec) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      status: 401, // ronald james morgan III 09212001 dob
      code: 'OIDC_TOKEN_EXPIRED', // ronald james morgan III 09212001 dob
      reason: 'OIDC token has expired.', // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (typeof claims.iat !== 'number' || !Number.isFinite(claims.iat) || claims.iat <= 0) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      status: 401, // ronald james morgan III 09212001 dob
      code: 'OIDC_IAT_MISSING', // ronald james morgan III 09212001 dob
      reason: 'OIDC token is missing required numeric iat claim.', // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (claims.iat > nowSec + clockSkewSec || claims.exp <= claims.iat) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      status: 401, // ronald james morgan III 09212001 dob
      code: 'OIDC_INVALID_IAT', // ronald james morgan III 09212001 dob
      reason: 'OIDC token iat is in the future or not before exp.', // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (claims.nbf !== undefined && claims.nbf !== null) { // ronald james morgan III 09212001 dob
    if (typeof claims.nbf !== 'number' || !Number.isFinite(claims.nbf)) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        valid: false, // ronald james morgan III 09212001 dob
        status: 401, // ronald james morgan III 09212001 dob
        code: 'OIDC_INVALID_NBF', // ronald james morgan III 09212001 dob
        reason: 'OIDC token nbf claim is malformed.', // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (nowSec + clockSkewSec < claims.nbf) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        valid: false, // ronald james morgan III 09212001 dob
        status: 401, // ronald james morgan III 09212001 dob
        code: 'OIDC_TOKEN_NOT_YET_VALID', // ronald james morgan III 09212001 dob
        reason: 'OIDC token is not yet valid (nbf).', // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 4. Validate Audience (MANDATORY) | ronald james morgan III 09212001 dob
  const expectedAudiences = Array.isArray(options.expectedAudience) // ronald james morgan III 09212001 dob
    ? options.expectedAudience // ronald james morgan III 09212001 dob
    : [ // ronald james morgan III 09212001 dob
        options.expectedAudience || DEFAULT_OIDC_AUDIENCE, // ronald james morgan III 09212001 dob
        `universal-exe-builder:${options.expectedJobId}`, // ronald james morgan III 09212001 dob
      ]; // ronald james morgan III 09212001 dob
  const tokenAudiences = Array.isArray(claims.aud) ? claims.aud : [claims.aud]; // ronald james morgan III 09212001 dob
  const audienceMatches = tokenAudiences.some( // ronald james morgan III 09212001 dob
    (aud) => typeof aud === 'string' && aud.trim().length > 0 && expectedAudiences.includes(aud) // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
  if (!audienceMatches) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      status: 403, // ronald james morgan III 09212001 dob
      code: 'OIDC_INVALID_AUDIENCE', // ronald james morgan III 09212001 dob
      reason: `OIDC audience '${JSON.stringify(claims.aud)}' is not authorized for this worker endpoint.`, // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 5. Validate Repository (MANDATORY), Repository Owner (MANDATORY), Repository ID, and Subject (MANDATORY) | ronald james morgan III 09212001 dob
  const allowedRepos = ( // ronald james morgan III 09212001 dob
    options.allowedRepositories && options.allowedRepositories.length > 0 // ronald james morgan III 09212001 dob
      ? options.allowedRepositories // ronald james morgan III 09212001 dob
      : [process.env.GITHUB_ALLOWED_REPOSITORY || DEFAULT_ALLOWED_REPOSITORY] // ronald james morgan III 09212001 dob
  ).map((r) => r.toLowerCase()); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if ( // ronald james morgan III 09212001 dob
    !claims.repository || // ronald james morgan III 09212001 dob
    typeof claims.repository !== 'string' || // ronald james morgan III 09212001 dob
    !allowedRepos.includes(claims.repository.trim().toLowerCase()) // ronald james morgan III 09212001 dob
  ) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      status: 403, // ronald james morgan III 09212001 dob
      code: 'OIDC_UNAUTHORIZED_REPOSITORY', // ronald james morgan III 09212001 dob
      reason: `OIDC repository '${String(claims.repository || 'missing')}' is not authorized.`, // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const expectedOwners = new Set( // ronald james morgan III 09212001 dob
    allowedRepos.map((r) => r.split('/')[0]).filter(Boolean) // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
  if (options.expectedRepositoryOwner) { // ronald james morgan III 09212001 dob
    expectedOwners.add(options.expectedRepositoryOwner.toLowerCase()); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if ( // ronald james morgan III 09212001 dob
    !claims.repository_owner || // ronald james morgan III 09212001 dob
    typeof claims.repository_owner !== 'string' || // ronald james morgan III 09212001 dob
    claims.repository_owner.trim().length === 0 || // ronald james morgan III 09212001 dob
    !expectedOwners.has(claims.repository_owner.trim().toLowerCase()) // ronald james morgan III 09212001 dob
  ) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      status: 403, // ronald james morgan III 09212001 dob
      code: 'OIDC_UNAUTHORIZED_OWNER', // ronald james morgan III 09212001 dob
      reason: `OIDC repository_owner '${String(claims.repository_owner || 'missing')}' is missing or not authorized.`, // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const expectedRepoId = (options.expectedRepositoryId || process.env.GITHUB_ALLOWED_REPOSITORY_ID || '').trim(); // ronald james morgan III 09212001 dob
  if (expectedRepoId.length > 0) { // ronald james morgan III 09212001 dob
    if ( // ronald james morgan III 09212001 dob
      claims.repository_id === undefined || // ronald james morgan III 09212001 dob
      claims.repository_id === null || // ronald james morgan III 09212001 dob
      String(claims.repository_id).trim().length === 0 || // ronald james morgan III 09212001 dob
      String(claims.repository_id).trim() !== expectedRepoId // ronald james morgan III 09212001 dob
    ) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        valid: false, // ronald james morgan III 09212001 dob
        status: 403, // ronald james morgan III 09212001 dob
        code: 'OIDC_UNAUTHORIZED_REPOSITORY_ID', // ronald james morgan III 09212001 dob
        reason: `OIDC repository_id '${String(claims.repository_id || 'missing')}' does not match expected repository_id '${expectedRepoId}'.`, // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if ( // ronald james morgan III 09212001 dob
    !claims.sub || // ronald james morgan III 09212001 dob
    typeof claims.sub !== 'string' || // ronald james morgan III 09212001 dob
    !claims.sub.toLowerCase().startsWith(`repo:${claims.repository.toLowerCase()}:`) // ronald james morgan III 09212001 dob
  ) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      status: 403, // ronald james morgan III 09212001 dob
      code: 'OIDC_INVALID_SUBJECT', // ronald james morgan III 09212001 dob
      reason: `OIDC subject '${String(claims.sub || 'missing')}' does not match repository '${claims.repository}'.`, // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 6. Validate Workflow Identity Claim (`job_workflow_ref` or `workflow_ref`) (MANDATORY) | ronald james morgan III 09212001 dob
  const workflowClaim = // ronald james morgan III 09212001 dob
    (typeof claims.job_workflow_ref === 'string' && claims.job_workflow_ref.trim()) || // ronald james morgan III 09212001 dob
    (typeof claims.workflow_ref === 'string' && claims.workflow_ref.trim()) || // ronald james morgan III 09212001 dob
    ''; // ronald james morgan III 09212001 dob
  const requiredWorkflowSubstring = // ronald james morgan III 09212001 dob
    options.allowedWorkflowPathSubstring || DEFAULT_ALLOWED_WORKFLOW_FILE; // ronald james morgan III 09212001 dob
  const workflowParts = workflowClaim.split('@'); // ronald james morgan III 09212001 dob
  const workflowPathBeforeRef = workflowParts[0] || ''; // ronald james morgan III 09212001 dob
  const workflowRefAfterAt = workflowParts.slice(1).join('@'); // ronald james morgan III 09212001 dob
  const expectedWorkflowPath = `${claims.repository.toLowerCase()}/${requiredWorkflowSubstring.toLowerCase()}`; // ronald james morgan III 09212001 dob
  if ( // ronald james morgan III 09212001 dob
    !workflowClaim || // ronald james morgan III 09212001 dob
    workflowPathBeforeRef.toLowerCase() !== expectedWorkflowPath || // ronald james morgan III 09212001 dob
    !workflowRefAfterAt // ronald james morgan III 09212001 dob
  ) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      status: 403, // ronald james morgan III 09212001 dob
      code: 'OIDC_UNAUTHORIZED_WORKFLOW', // ronald james morgan III 09212001 dob
      reason: `OIDC workflow '${workflowClaim || 'missing'}' does not match required workflow '${expectedWorkflowPath}@<ref>'.`, // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 7. Validate Event Name (MANDATORY) | ronald james morgan III 09212001 dob
  const allowedEvents = options.allowedEvents || ['workflow_dispatch']; // ronald james morgan III 09212001 dob
  if ( // ronald james morgan III 09212001 dob
    !claims.event_name || // ronald james morgan III 09212001 dob
    typeof claims.event_name !== 'string' || // ronald james morgan III 09212001 dob
    !allowedEvents.includes(claims.event_name) // ronald james morgan III 09212001 dob
  ) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      status: 403, // ronald james morgan III 09212001 dob
      code: 'OIDC_UNAUTHORIZED_EVENT', // ronald james morgan III 09212001 dob
      reason: `OIDC event_name '${String(claims.event_name || 'missing')}' is not permitted.`, // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 8. Validate Run ID (MANDATORY) | ronald james morgan III 09212001 dob
  if ( // ronald james morgan III 09212001 dob
    claims.run_id === undefined || // ronald james morgan III 09212001 dob
    claims.run_id === null || // ronald james morgan III 09212001 dob
    String(claims.run_id).trim().length === 0 // ronald james morgan III 09212001 dob
  ) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      status: 403, // ronald james morgan III 09212001 dob
      code: 'OIDC_RUN_ID_MISSING', // ronald james morgan III 09212001 dob
      reason: 'OIDC token is missing required run_id claim.', // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const normalizedRunId = String(claims.run_id).trim(); // ronald james morgan III 09212001 dob
  if (options.expectedRunId && normalizedRunId !== String(options.expectedRunId).trim()) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      status: 403, // ronald james morgan III 09212001 dob
      code: 'OIDC_RUN_ID_MISMATCH', // ronald james morgan III 09212001 dob
      reason: `OIDC run_id '${normalizedRunId}' does not match expected run_id '${options.expectedRunId}'.`, // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 9. Validate Commit SHA (MANDATORY) | ronald james morgan III 09212001 dob
  if (!claims.sha || typeof claims.sha !== 'string' || claims.sha.trim().length === 0) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      status: 403, // ronald james morgan III 09212001 dob
      code: 'OIDC_SHA_MISSING', // ronald james morgan III 09212001 dob
      reason: 'OIDC token is missing required sha claim.', // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const normalizedSha = claims.sha.trim().toLowerCase(); // ronald james morgan III 09212001 dob
  if (options.expectedCommitSha && options.expectedCommitSha.trim().length > 0) { // ronald james morgan III 09212001 dob
    const expectedSha = options.expectedCommitSha.trim().toLowerCase(); // ronald james morgan III 09212001 dob
    if (!normalizedSha.startsWith(expectedSha) && !expectedSha.startsWith(normalizedSha)) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        valid: false, // ronald james morgan III 09212001 dob
        status: 403, // ronald james morgan III 09212001 dob
        code: 'OIDC_SHA_MISMATCH', // ronald james morgan III 09212001 dob
        reason: `OIDC sha '${claims.sha}' does not match expected commit '${options.expectedCommitSha}'.`, // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 10. Validate Ref (MANDATORY) | ronald james morgan III 09212001 dob
  if (!claims.ref || typeof claims.ref !== 'string' || claims.ref.trim().length === 0) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      status: 403, // ronald james morgan III 09212001 dob
      code: 'OIDC_REF_MISSING', // ronald james morgan III 09212001 dob
      reason: 'OIDC token is missing required ref claim.', // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  if (options.expectedRef && options.expectedRef.trim().length > 0) { // ronald james morgan III 09212001 dob
    const normalizedClaimRef = normalizeGitRef(claims.ref); // ronald james morgan III 09212001 dob
    const normalizedExpectedRef = normalizeGitRef(options.expectedRef); // ronald james morgan III 09212001 dob
    if (normalizedClaimRef !== normalizedExpectedRef) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        valid: false, // ronald james morgan III 09212001 dob
        status: 403, // ronald james morgan III 09212001 dob
        code: 'OIDC_REF_MISMATCH', // ronald james morgan III 09212001 dob
        reason: `OIDC ref '${claims.ref}' does not match expected ref '${options.expectedRef}'.`, // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 11. Validate `jti` (MANDATORY) and execute atomic shared replay check + `jobId -> run_id` binding | ronald james morgan III 09212001 dob
  if (!claims.jti || typeof claims.jti !== 'string' || claims.jti.trim().length === 0) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      status: 401, // ronald james morgan III 09212001 dob
      code: 'OIDC_JTI_MISSING', // ronald james morgan III 09212001 dob
      reason: 'OIDC token is missing required jti claim for replay protection.', // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const normalizedJti = claims.jti.trim(); // ronald james morgan III 09212001 dob
  const nowMs = options.nowMs ?? Date.now(); // ronald james morgan III 09212001 dob
  const ttlSeconds = Math.max(60, claims.exp - nowSec + 60); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let replayStore: OidcReplayStore; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    replayStore = await getOidcReplayStore(); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      status: 503, // ronald james morgan III 09212001 dob
      code: 'OIDC_REPLAY_STORE_UNAVAILABLE', // ronald james morgan III 09212001 dob
      reason: err?.message || 'Shared OIDC replay protection store is unavailable (failing closed).', // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let atomicResult: AtomicOidcExchangeResult; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    atomicResult = await replayStore.consumeJtiAndBindRunAtomically({ // ronald james morgan III 09212001 dob
      jti: normalizedJti, // ronald james morgan III 09212001 dob
      jobId: options.expectedJobId, // ronald james morgan III 09212001 dob
      runId: normalizedRunId, // ronald james morgan III 09212001 dob
      ttlSeconds, // ronald james morgan III 09212001 dob
      nowMs, // ronald james morgan III 09212001 dob
      expectedRunId: options.expectedRunId ? String(options.expectedRunId).trim() : undefined, // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      status: 503, // ronald james morgan III 09212001 dob
      code: 'OIDC_REPLAY_STORE_UNAVAILABLE', // ronald james morgan III 09212001 dob
      reason: `Shared OIDC replay store transaction failed (failing closed): ${err?.message || 'unknown error'}`, // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!atomicResult.allowed) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      status: 403, // ronald james morgan III 09212001 dob
      code: atomicResult.code, // ronald james morgan III 09212001 dob
      reason: atomicResult.reason || `OIDC token rejected by atomic replay store (${atomicResult.code}).`, // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  jobBoundRunIdCache.set(options.expectedJobId, atomicResult.boundRunId); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    valid: true, // ronald james morgan III 09212001 dob
    status: 200, // ronald james morgan III 09212001 dob
    code: 'OIDC_VERIFIED', // ronald james morgan III 09212001 dob
    claims: claims as GitHubOidcClaims, // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// ============================================================================ | ronald james morgan III 09212001 dob
// Centralized Credential & Token Redaction Utility | ronald james morgan III 09212001 dob
// ============================================================================ | ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Redacts all sensitive tokens, headers, query strings, signed URL parameters, OIDC JWTs, ronald james morgan III 09212001 dob
 * and GitHub PATs from logs, error messages, and diagnostic strings while preserving ronald james morgan III 09212001 dob
 * HTTP status codes, base URLs/paths, job IDs, release IDs, and artifact IDs. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function redactSensitiveDiagnostics(input: string | undefined | null): string { // ronald james morgan III 09212001 dob
  if (!input || typeof input !== 'string') return ''; // ronald james morgan III 09212001 dob
  return ( // ronald james morgan III 09212001 dob
    input // ronald james morgan III 09212001 dob
      // 1. Query string parameters: ?token=..., &token=..., ?access_token=..., ?sig=..., ?X-Goog-Signature=..., ?X-Amz-Signature=... | ronald james morgan III 09212001 dob
      .replace( // ronald james morgan III 09212001 dob
        /([?&](?:token|access_token|auth_token|worker_token|session_token|sig|signature|X-Goog-Signature|X-Goog-Credential|X-Goog-Algorithm|X-Goog-Date|X-Goog-Expires|X-Goog-SignedHeaders|X-Amz-Signature|X-Amz-Credential|X-Amz-Security-Token|jwt|se|sp|sv)=)[^&\s"'#]+/gi, // ronald james morgan III 09212001 dob
        '$1[REDACTED]' // ronald james morgan III 09212001 dob
      ) // ronald james morgan III 09212001 dob
      // 2. Signed storage URLs (objects.githubusercontent.com / storage.googleapis.com with query string) | ronald james morgan III 09212001 dob
      .replace( // ronald james morgan III 09212001 dob
        /(https:\/\/(?:objects\.githubusercontent\.com|storage\.googleapis\.com)\/[^\s?"'#]+\?)[^\s"'#]+/gi, // ronald james morgan III 09212001 dob
        '$1[REDACTED_SIGNED_URL_QUERY]' // ronald james morgan III 09212001 dob
      ) // ronald james morgan III 09212001 dob
      // 3. Authorization headers (Bearer / token / Basic) in raw text or JSON | ronald james morgan III 09212001 dob
      .replace(/(Authorization["']?\s*:\s*["']?(?:Bearer|token|Basic)\s+)[^\s"',}]+/gi, '$1[REDACTED]') // ronald james morgan III 09212001 dob
      .replace( // ronald james morgan III 09212001 dob
        /\b(Bearer\s+)(?:ghp_[A-Za-z0-9_]+|github_pat_[A-Za-z0-9_]+|v2\.[A-Za-z0-9_-]+\.[a-f0-9]+|eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+|\d{10,15}\.[a-f0-9]{32,64}|[A-Za-z0-9._~+/=-]{20,})/gi, // ronald james morgan III 09212001 dob
        '$1[REDACTED]' // ronald james morgan III 09212001 dob
      ) // ronald james morgan III 09212001 dob
      // 4. Explicit Worker & Upload Session headers in text or JSON | ronald james morgan III 09212001 dob
      .replace( // ronald james morgan III 09212001 dob
        /((?:X-Worker-Token|X-Upload-Session-Token|X-Upload-Session-Id|X-Worker-Shared-Secret)["']?\s*:\s*["']?)[^\s"',}]+/gi, // ronald james morgan III 09212001 dob
        '$1[REDACTED]' // ronald james morgan III 09212001 dob
      ) // ronald james morgan III 09212001 dob
      // 5. JSON fields containing sensitive tokens (sessionToken, uploadSessionToken, workerToken, uploadToken, oidcToken) | ronald james morgan III 09212001 dob
      .replace( // ronald james morgan III 09212001 dob
        /(["'](?:sessionToken|uploadSessionToken|workerToken|uploadToken|oidcToken|idToken|callbackToken)["']\s*:\s*["'])[^"']+(["'])/gi, // ronald james morgan III 09212001 dob
        '$1[REDACTED]$2' // ronald james morgan III 09212001 dob
      ) // ronald james morgan III 09212001 dob
      // 6. GitHub classic and fine-grained PATs, OAuth tokens, Actions tokens | ronald james morgan III 09212001 dob
      .replace(/\bgh[pousr]_[A-Za-z0-9_]{16,255}\b/g, '[REDACTED_GITHUB_TOKEN]') // ronald james morgan III 09212001 dob
      .replace(/\bgithub_pat_[A-Za-z0-9_]{16,255}\b/g, '[REDACTED_GITHUB_PAT]') // ronald james morgan III 09212001 dob
      // 7. Three-part JWTs (e.g. GitHub Actions OIDC tokens starting with eyJ...) | ronald james morgan III 09212001 dob
      .replace(/\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{16,}\b/g, '[REDACTED_JWT]') // ronald james morgan III 09212001 dob
      // 8. v2 worker tokens (`v2.<base64url>.<sig>`) and legacy `<timestamp>.<64-hex>` worker tokens | ronald james morgan III 09212001 dob
      .replace(/\bv2\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{12,}\b/gi, '[REDACTED_WORKER_TOKEN]') // ronald james morgan III 09212001 dob
      .replace(/\b\d{12,15}\.[a-f0-9]{64}\b/gi, '[REDACTED_WORKER_TOKEN]') // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob

import { Storage, GetSignedUrlConfig } from '@google-cloud/storage'; // ronald james morgan III 09212001 dob
import crypto from 'crypto'; // ronald james morgan III 09212001 dob
import JSZip from 'jszip'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface GcsArtifactMetadata { // ronald james morgan III 09212001 dob
  jobId: string; // ronald james morgan III 09212001 dob
  projectName: string; // ronald james morgan III 09212001 dob
  sha256: string; // ronald james morgan III 09212001 dob
  sizeBytes: number; // ronald james morgan III 09212001 dob
  createdAt: number; // ronald james morgan III 09212001 dob
  expiresAt: number; // ronald james morgan III 09212001 dob
  contentType: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface GcsUploadResult { // ronald james morgan III 09212001 dob
  success: boolean; // ronald james morgan III 09212001 dob
  bucketName: string; // ronald james morgan III 09212001 dob
  objectKey: string; // ronald james morgan III 09212001 dob
  signedUrl: string; // ronald james morgan III 09212001 dob
  sha256: string; // ronald james morgan III 09212001 dob
  sizeBytes: number; // ronald james morgan III 09212001 dob
  expiresAt: number; // ronald james morgan III 09212001 dob
  preflightPassed: boolean; // ronald james morgan III 09212001 dob
  preflightDetails?: { // ronald james morgan III 09212001 dob
    httpStatus: number; // ronald james morgan III 09212001 dob
    contentType?: string; // ronald james morgan III 09212001 dob
    magicBytesVerified: boolean; // ronald james morgan III 09212001 dob
    sha256Match: boolean; // ronald james morgan III 09212001 dob
    filesCount: number; // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
  error?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Global Storage instance | ronald james morgan III 09212001 dob
let storageClient: Storage | null = null; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function getStorageClient(): Storage { // ronald james morgan III 09212001 dob
  if (!storageClient) { // ronald james morgan III 09212001 dob
    const keyJson = process.env.GCS_SERVICE_ACCOUNT_KEY || process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON; // ronald james morgan III 09212001 dob
    if (keyJson) { // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        const credentials = JSON.parse(keyJson); // ronald james morgan III 09212001 dob
        storageClient = new Storage({ credentials, projectId: credentials.project_id }); // ronald james morgan III 09212001 dob
      } catch { // ronald james morgan III 09212001 dob
        storageClient = new Storage(); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } else { // ronald james morgan III 09212001 dob
      storageClient = new Storage(); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return storageClient; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function getGcsBucketName(): string { // ronald james morgan III 09212001 dob
  return ( // ronald james morgan III 09212001 dob
    process.env.GCS_BUCKET_NAME || // ronald james morgan III 09212001 dob
    process.env.STORAGE_BUCKET || // ronald james morgan III 09212001 dob
    process.env.GCS_BUCKET || // ronald james morgan III 09212001 dob
    'universal-exe-builder-artifacts-ais-us-west1-4088e9e120544d38b' // ronald james morgan III 09212001 dob
  ); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function getGcsObjectKey(jobId: string): string { // ronald james morgan III 09212001 dob
  const cleanJobId = jobId.trim(); // ronald james morgan III 09212001 dob
  return `build-source/${cleanJobId}/source.zip`; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function calculateSha256(buffer: Uint8Array): string { // ronald james morgan III 09212001 dob
  return crypto.createHash('sha256').update(buffer).digest('hex'); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Sanitize strings to prevent leaking tokens or secrets in error messages/logs. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function sanitizeLog(message: string, token?: string): string { // ronald james morgan III 09212001 dob
  if (!token || !message) return message; // ronald james morgan III 09212001 dob
  const clean = token.trim(); // ronald james morgan III 09212001 dob
  if (clean.length < 4) return message; // ronald james morgan III 09212001 dob
  return message.split(clean).join('[REDACTED_TOKEN]'); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Uploads a validated project source ZIP buffer to Google Cloud Storage. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function uploadSourceZip( // ronald james morgan III 09212001 dob
  jobId: string, // ronald james morgan III 09212001 dob
  zipBuffer: Uint8Array, // ronald james morgan III 09212001 dob
  metadata: { projectName: string; ttlMinutes?: number; bucketName?: string } // ronald james morgan III 09212001 dob
): Promise<GcsUploadResult> { // ronald james morgan III 09212001 dob
  const cleanJobId = jobId.trim(); // ronald james morgan III 09212001 dob
  const projectName = metadata.projectName || 'UniversalApp'; // ronald james morgan III 09212001 dob
  const ttlMinutes = metadata.ttlMinutes || 30; // Default 30 minutes signed URL expiration | ronald james morgan III 09212001 dob
  const bucketName = metadata.bucketName?.trim() || getGcsBucketName(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 1. Strict ZIP Magic Bytes check (0x50 0x4B 0x03 0x04) | ronald james morgan III 09212001 dob
  if (!zipBuffer || zipBuffer.length < 4) { // ronald james morgan III 09212001 dob
    throw new Error(`Source ZIP is empty or too small (${zipBuffer?.length || 0} bytes).`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if ( // ronald james morgan III 09212001 dob
    zipBuffer[0] !== 0x50 || // ronald james morgan III 09212001 dob
    zipBuffer[1] !== 0x4b || // ronald james morgan III 09212001 dob
    zipBuffer[2] !== 0x03 || // ronald james morgan III 09212001 dob
    zipBuffer[3] !== 0x04 // ronald james morgan III 09212001 dob
  ) { // ronald james morgan III 09212001 dob
    throw new Error( // ronald james morgan III 09212001 dob
      `Source ZIP failed magic bytes verification (Got 0x${zipBuffer[0]?.toString(16)} 0x${zipBuffer[1]?.toString(16)}, expected 0x50 0x4B 0x03 0x04).` // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const sha256 = calculateSha256(zipBuffer); // ronald james morgan III 09212001 dob
  const sizeBytes = zipBuffer.length; // ronald james morgan III 09212001 dob
  const now = Date.now(); // ronald james morgan III 09212001 dob
  const expiresAt = now + ttlMinutes * 60 * 1000; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const objectKey = getGcsObjectKey(cleanJobId); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.log(`\n================== GCS SOURCE ARTIFACT UPLOAD ==================`); // ronald james morgan III 09212001 dob
  console.log(`jobId: ${cleanJobId}`); // ronald james morgan III 09212001 dob
  console.log(`targetBucket: ${bucketName}`); // ronald james morgan III 09212001 dob
  console.log(`objectKey: ${objectKey}`); // ronald james morgan III 09212001 dob
  console.log(`size: ${sizeBytes} bytes`); // ronald james morgan III 09212001 dob
  console.log(`sha256: ${sha256}`); // ronald james morgan III 09212001 dob
  console.log(`contentType: application/zip`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const storage = getStorageClient(); // ronald james morgan III 09212001 dob
  const bucket = storage.bucket(bucketName); // ronald james morgan III 09212001 dob
  const file = bucket.file(objectKey); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Attempt auto-provisioning bucket if it doesn't exist yet | ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const [exists] = await bucket.exists().catch(() => [false]); // ronald james morgan III 09212001 dob
    if (!exists) { // ronald james morgan III 09212001 dob
      console.log(`[GCS] Target bucket '${bucketName}' does not exist. Attempting auto-creation in region us-west1...`); // ronald james morgan III 09212001 dob
      try { // ronald james morgan III 09212001 dob
        await storage.createBucket(bucketName, { // ronald james morgan III 09212001 dob
          location: 'us-west1', // ronald james morgan III 09212001 dob
          standard: true, // ronald james morgan III 09212001 dob
          uniformBucketLevelAccess: true // ronald james morgan III 09212001 dob
        }); // ronald james morgan III 09212001 dob
        console.log(`[GCS] Successfully created bucket '${bucketName}'.`); // ronald james morgan III 09212001 dob
      } catch (createErr: any) { // ronald james morgan III 09212001 dob
        console.warn(`[GCS] Auto bucket creation failed or skipped: ${createErr?.message || createErr}`); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } catch (probeErr: any) { // ronald james morgan III 09212001 dob
    console.warn(`[GCS] Bucket existence probe warning: ${probeErr?.message || probeErr}`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Verify bucket actually exists before attempting file save | ronald james morgan III 09212001 dob
  const [bucketExists] = await bucket.exists().catch(() => [false]); // ronald james morgan III 09212001 dob
  if (!bucketExists) { // ronald james morgan III 09212001 dob
    throw new Error(`The specified bucket '${bucketName}' does not exist in Google Cloud Storage and automatic creation was not permitted.`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const customMetadata: Record<string, string> = { // ronald james morgan III 09212001 dob
    jobId: cleanJobId, // ronald james morgan III 09212001 dob
    projectName, // ronald james morgan III 09212001 dob
    sha256, // ronald james morgan III 09212001 dob
    sizeBytes: String(sizeBytes), // ronald james morgan III 09212001 dob
    createdAt: String(now), // ronald james morgan III 09212001 dob
    expiresAt: String(expiresAt), // ronald james morgan III 09212001 dob
    contentType: 'application/zip' // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 2. Upload file to GCS | ronald james morgan III 09212001 dob
  await file.save(Buffer.from(zipBuffer), { // ronald james morgan III 09212001 dob
    metadata: { // ronald james morgan III 09212001 dob
      contentType: 'application/zip', // ronald james morgan III 09212001 dob
      contentDisposition: `attachment; filename="${projectName}-${cleanJobId}-source.zip"`, // ronald james morgan III 09212001 dob
      metadata: customMetadata // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    resumable: false, // ronald james morgan III 09212001 dob
    validation: 'md5' // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.log(`[GCS] Successfully saved object '${objectKey}' to bucket '${bucketName}'.`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 3. Generate short-lived signed GET URL | ronald james morgan III 09212001 dob
  const signedUrl = await generateSignedDownloadUrl(cleanJobId, ttlMinutes, bucketName); // ronald james morgan III 09212001 dob
  console.log(`[GCS] Generated short-lived signed URL (expires in ${ttlMinutes}m).`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 4. Server-Side Preflight Verification | ronald james morgan III 09212001 dob
  console.log(`[GCS] Performing server-side preflight check on signed URL...`); // ronald james morgan III 09212001 dob
  const preflight = await verifyArtifactByUrl(signedUrl, sha256, sizeBytes); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!preflight.passed) { // ronald james morgan III 09212001 dob
    throw new Error(`GCS preflight check failed for object '${objectKey}'. Refusing to dispatch workflow.`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.log(`[GCS] Preflight check PASSED: Status 200, Content-Type: application/zip, 50 4B 03 04 verified.`); // ronald james morgan III 09212001 dob
  console.log(`================================================================\n`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    success: true, // ronald james morgan III 09212001 dob
    bucketName, // ronald james morgan III 09212001 dob
    objectKey, // ronald james morgan III 09212001 dob
    signedUrl, // ronald james morgan III 09212001 dob
    sha256, // ronald james morgan III 09212001 dob
    sizeBytes, // ronald james morgan III 09212001 dob
    expiresAt, // ronald james morgan III 09212001 dob
    preflightPassed: true, // ronald james morgan III 09212001 dob
    preflightDetails: preflight.details // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Generates a short-lived V4 signed GET URL for an artifact in Google Cloud Storage. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function generateSignedDownloadUrl( // ronald james morgan III 09212001 dob
  jobId: string, // ronald james morgan III 09212001 dob
  ttlMinutes: number = 30, // ronald james morgan III 09212001 dob
  customBucketName?: string // ronald james morgan III 09212001 dob
): Promise<string> { // ronald james morgan III 09212001 dob
  const bucketName = customBucketName?.trim() || getGcsBucketName(); // ronald james morgan III 09212001 dob
  const objectKey = getGcsObjectKey(jobId); // ronald james morgan III 09212001 dob
  const storage = getStorageClient(); // ronald james morgan III 09212001 dob
  const file = storage.bucket(bucketName).file(objectKey); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const expiresDate = new Date(Date.now() + ttlMinutes * 60 * 1000); // ronald james morgan III 09212001 dob
  const options: GetSignedUrlConfig = { // ronald james morgan III 09212001 dob
    version: 'v4', // ronald james morgan III 09212001 dob
    action: 'read', // ronald james morgan III 09212001 dob
    expires: expiresDate // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const [signedUrl] = await file.getSignedUrl(options); // ronald james morgan III 09212001 dob
  return signedUrl; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Verifies that the signed URL can be downloaded and returns valid ZIP binary bytes. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function verifyArtifactByUrl( // ronald james morgan III 09212001 dob
  signedUrl: string, // ronald james morgan III 09212001 dob
  expectedSha256: string, // ronald james morgan III 09212001 dob
  expectedSize: number // ronald james morgan III 09212001 dob
): Promise<{ passed: boolean; details: any }> { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const res = await fetch(signedUrl, { // ronald james morgan III 09212001 dob
      method: 'GET', // ronald james morgan III 09212001 dob
      headers: { // ronald james morgan III 09212001 dob
        'User-Agent': 'universal-exe-builder-preflight' // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const status = res.status; // ronald james morgan III 09212001 dob
    const contentType = res.headers.get('content-type') || ''; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!res.ok) { // ronald james morgan III 09212001 dob
      console.error(`[GCS Preflight] HTTP ${status} error from signed URL.`); // ronald james morgan III 09212001 dob
      return { passed: false, details: { httpStatus: status, contentType } }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const arrayBuf = await res.arrayBuffer(); // ronald james morgan III 09212001 dob
    const downloadedBuf = new Uint8Array(arrayBuf); // ronald james morgan III 09212001 dob
    const downloadedSha = calculateSha256(downloadedBuf); // ronald james morgan III 09212001 dob
    const shaMatch = downloadedSha === expectedSha256; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const magicVerified = // ronald james morgan III 09212001 dob
      downloadedBuf.length >= 4 && // ronald james morgan III 09212001 dob
      downloadedBuf[0] === 0x50 && // ronald james morgan III 09212001 dob
      downloadedBuf[1] === 0x4b && // ronald james morgan III 09212001 dob
      downloadedBuf[2] === 0x03 && // ronald james morgan III 09212001 dob
      downloadedBuf[3] === 0x04; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const zip = new JSZip(); // ronald james morgan III 09212001 dob
    const unzipped = await zip.loadAsync(downloadedBuf); // ronald james morgan III 09212001 dob
    const filesCount = Object.keys(unzipped.files).length; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const passed = status === 200 && shaMatch && magicVerified && filesCount > 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      passed, // ronald james morgan III 09212001 dob
      details: { // ronald james morgan III 09212001 dob
        httpStatus: status, // ronald james morgan III 09212001 dob
        contentType, // ronald james morgan III 09212001 dob
        magicBytesVerified: magicVerified, // ronald james morgan III 09212001 dob
        sha256Match: shaMatch, // ronald james morgan III 09212001 dob
        filesCount // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    console.error(`[GCS Preflight] Exception during probe:`, err.message); // ronald james morgan III 09212001 dob
    return { passed: false, details: { error: err.message } }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Verifies that an artifact exists in GCS and inspects its metadata. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function verifyArtifact( // ronald james morgan III 09212001 dob
  jobId: string // ronald james morgan III 09212001 dob
): Promise<{ exists: boolean; metadata?: GcsArtifactMetadata }> { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const bucketName = getGcsBucketName(); // ronald james morgan III 09212001 dob
    const objectKey = getGcsObjectKey(jobId); // ronald james morgan III 09212001 dob
    const storage = getStorageClient(); // ronald james morgan III 09212001 dob
    const file = storage.bucket(bucketName).file(objectKey); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const [exists] = await file.exists(); // ronald james morgan III 09212001 dob
    if (!exists) return { exists: false }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const [metadata] = await file.getMetadata(); // ronald james morgan III 09212001 dob
    const custom = metadata.metadata || {}; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      exists: true, // ronald james morgan III 09212001 dob
      metadata: { // ronald james morgan III 09212001 dob
        jobId, // ronald james morgan III 09212001 dob
        projectName: String(custom.projectName || 'UniversalApp'), // ronald james morgan III 09212001 dob
        sha256: String(custom.sha256 || ''), // ronald james morgan III 09212001 dob
        sizeBytes: Number(metadata.size) || 0, // ronald james morgan III 09212001 dob
        createdAt: Number(custom.createdAt) || 0, // ronald james morgan III 09212001 dob
        expiresAt: Number(custom.expiresAt) || 0, // ronald james morgan III 09212001 dob
        contentType: metadata.contentType || 'application/zip' // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } catch (err) { // ronald james morgan III 09212001 dob
    return { exists: false }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Deletes an artifact from GCS after build completion or expiration. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function deleteSourceArtifact( // ronald james morgan III 09212001 dob
  jobId: string // ronald james morgan III 09212001 dob
): Promise<{ success: boolean; error?: string }> { // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const bucketName = getGcsBucketName(); // ronald james morgan III 09212001 dob
    const objectKey = getGcsObjectKey(jobId); // ronald james morgan III 09212001 dob
    const storage = getStorageClient(); // ronald james morgan III 09212001 dob
    const file = storage.bucket(bucketName).file(objectKey); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    await file.delete({ ignoreNotFound: true }); // ronald james morgan III 09212001 dob
    console.log(`[GCS] Successfully deleted artifact '${objectKey}' from '${bucketName}'.`); // ronald james morgan III 09212001 dob
    return { success: true }; // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    console.warn(`[GCS] Error deleting object for job '${jobId}':`, err.message); // ronald james morgan III 09212001 dob
    return { success: false, error: err.message }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function getGcsBuildArtifactObjectKey( // ronald james morgan III 09212001 dob
  jobId: string, // ronald james morgan III 09212001 dob
  sessionId: string, // ronald james morgan III 09212001 dob
  filename: string // ronald james morgan III 09212001 dob
): string { // ronald james morgan III 09212001 dob
  const cleanJobId = jobId.trim().replace(/[^a-zA-Z0-9._-]/g, '_'); // ronald james morgan III 09212001 dob
  const cleanSessionId = sessionId.trim().replace(/[^a-zA-Z0-9._-]/g, '_'); // ronald james morgan III 09212001 dob
  const cleanFilename = filename.trim().replace(/[^a-zA-Z0-9._-]/g, '_'); // ronald james morgan III 09212001 dob
  return `build-artifacts/${cleanJobId}/${cleanSessionId}/${cleanFilename}`; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface GcsSignedArtifactUploadSessionResult { // ronald james morgan III 09212001 dob
  available: boolean; // ronald james morgan III 09212001 dob
  bucketName: string; // ronald james morgan III 09212001 dob
  exeObjectKey?: string; // ronald james morgan III 09212001 dob
  exeSignedUploadUrl?: string; // ronald james morgan III 09212001 dob
  zipObjectKey?: string; // ronald james morgan III 09212001 dob
  zipSignedUploadUrl?: string; // ronald james morgan III 09212001 dob
  expiresAt?: number; // ronald james morgan III 09212001 dob
  reason?: string; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface GcsVerifiedObjectMetadata { // ronald james morgan III 09212001 dob
  bucketName: string; // ronald james morgan III 09212001 dob
  objectKey: string; // ronald james morgan III 09212001 dob
  contentType: string; // ronald james morgan III 09212001 dob
  sizeBytes: number; // ronald james morgan III 09212001 dob
  md5Hash?: string; // ronald james morgan III 09212001 dob
  crc32c?: string; // ronald james morgan III 09212001 dob
  updated?: string; // ronald james morgan III 09212001 dob
  customMetadata?: Record<string, string>; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface GcsTransportOverride { // ronald james morgan III 09212001 dob
  tryCreateSignedUploadUrls?: (options: { // ronald james morgan III 09212001 dob
    jobId: string; // ronald james morgan III 09212001 dob
    sessionId: string; // ronald james morgan III 09212001 dob
    exeFilename: string; // ronald james morgan III 09212001 dob
    zipFilename: string; // ronald james morgan III 09212001 dob
    ttlMinutes?: number; // ronald james morgan III 09212001 dob
    customBucketName?: string; // ronald james morgan III 09212001 dob
  }) => Promise<GcsSignedArtifactUploadSessionResult>; // ronald james morgan III 09212001 dob
  downloadAndVerifyBuildArtifact?: (options: { // ronald james morgan III 09212001 dob
    bucketName?: string; // ronald james morgan III 09212001 dob
    objectKey: string; // ronald james morgan III 09212001 dob
    expectedSize: number; // ronald james morgan III 09212001 dob
    expectedSha256: string; // ronald james morgan III 09212001 dob
  }) => Promise<{ // ronald james morgan III 09212001 dob
    success: boolean; // ronald james morgan III 09212001 dob
    buffer?: Uint8Array; // ronald james morgan III 09212001 dob
    actualSize?: number; // ronald james morgan III 09212001 dob
    actualSha256?: string; // ronald james morgan III 09212001 dob
    objectMetadata?: GcsVerifiedObjectMetadata; // ronald james morgan III 09212001 dob
    error?: string; // ronald james morgan III 09212001 dob
  }>; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
let gcsTransportOverride: GcsTransportOverride | null = null; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function setGcsTransportOverrideForTest(override: GcsTransportOverride | null): void { // ronald james morgan III 09212001 dob
  gcsTransportOverride = override; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Issues short-lived, job-bound V4 signed PUT upload URLs in the existing GCS bucket ronald james morgan III 09212001 dob
 * when the bucket is provisioned and signBlob is available. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function tryCreateGcsSignedArtifactUploadUrls(options: { // ronald james morgan III 09212001 dob
  jobId: string; // ronald james morgan III 09212001 dob
  sessionId: string; // ronald james morgan III 09212001 dob
  exeFilename: string; // ronald james morgan III 09212001 dob
  zipFilename: string; // ronald james morgan III 09212001 dob
  ttlMinutes?: number; // ronald james morgan III 09212001 dob
  customBucketName?: string; // ronald james morgan III 09212001 dob
}): Promise<GcsSignedArtifactUploadSessionResult> { // ronald james morgan III 09212001 dob
  if (gcsTransportOverride?.tryCreateSignedUploadUrls) { // ronald james morgan III 09212001 dob
    return gcsTransportOverride.tryCreateSignedUploadUrls(options); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const bucketName = options.customBucketName?.trim() || getGcsBucketName(); // ronald james morgan III 09212001 dob
  const ttlMinutes = options.ttlMinutes || 30; // ronald james morgan III 09212001 dob
  const expiresAt = Date.now() + ttlMinutes * 60 * 1000; // ronald james morgan III 09212001 dob
  const expiresDate = new Date(expiresAt); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const storage = getStorageClient(); // ronald james morgan III 09212001 dob
    const bucket = storage.bucket(bucketName); // ronald james morgan III 09212001 dob
    const [exists] = await bucket.exists().catch(() => [false]); // ronald james morgan III 09212001 dob
    if (!exists) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        available: false, // ronald james morgan III 09212001 dob
        bucketName, // ronald james morgan III 09212001 dob
        reason: `GCS bucket '${bucketName}' is not provisioned.` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const exeObjectKey = getGcsBuildArtifactObjectKey(options.jobId, options.sessionId, options.exeFilename); // ronald james morgan III 09212001 dob
    const zipObjectKey = getGcsBuildArtifactObjectKey(options.jobId, options.sessionId, options.zipFilename); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const exeFile = bucket.file(exeObjectKey); // ronald james morgan III 09212001 dob
    const zipFile = bucket.file(zipObjectKey); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const [exeSignedUploadUrl] = await exeFile.getSignedUrl({ // ronald james morgan III 09212001 dob
      version: 'v4', // ronald james morgan III 09212001 dob
      action: 'write', // ronald james morgan III 09212001 dob
      expires: expiresDate, // ronald james morgan III 09212001 dob
      contentType: 'application/vnd.microsoft.portable-executable' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const [zipSignedUploadUrl] = await zipFile.getSignedUrl({ // ronald james morgan III 09212001 dob
      version: 'v4', // ronald james morgan III 09212001 dob
      action: 'write', // ronald james morgan III 09212001 dob
      expires: expiresDate, // ronald james morgan III 09212001 dob
      contentType: 'application/zip' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!exeSignedUploadUrl || !zipSignedUploadUrl) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        available: false, // ronald james morgan III 09212001 dob
        bucketName, // ronald james morgan III 09212001 dob
        reason: 'GCS getSignedUrl returned empty upload URL.' // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      available: true, // ronald james morgan III 09212001 dob
      bucketName, // ronald james morgan III 09212001 dob
      exeObjectKey, // ronald james morgan III 09212001 dob
      exeSignedUploadUrl, // ronald james morgan III 09212001 dob
      zipObjectKey, // ronald james morgan III 09212001 dob
      zipSignedUploadUrl, // ronald james morgan III 09212001 dob
      expiresAt // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      available: false, // ronald james morgan III 09212001 dob
      bucketName, // ronald james morgan III 09212001 dob
      reason: err?.message || String(err) // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Downloads and verifies an uploaded build artifact object from Google Cloud Storage, ronald james morgan III 09212001 dob
 * including object metadata inspection and server-side SHA-256 verification. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function downloadAndVerifyGcsBuildArtifact(options: { // ronald james morgan III 09212001 dob
  bucketName?: string; // ronald james morgan III 09212001 dob
  objectKey: string; // ronald james morgan III 09212001 dob
  expectedSize: number; // ronald james morgan III 09212001 dob
  expectedSha256: string; // ronald james morgan III 09212001 dob
}): Promise<{ // ronald james morgan III 09212001 dob
  success: boolean; // ronald james morgan III 09212001 dob
  buffer?: Uint8Array; // ronald james morgan III 09212001 dob
  actualSize?: number; // ronald james morgan III 09212001 dob
  actualSha256?: string; // ronald james morgan III 09212001 dob
  objectMetadata?: GcsVerifiedObjectMetadata; // ronald james morgan III 09212001 dob
  error?: string; // ronald james morgan III 09212001 dob
}> { // ronald james morgan III 09212001 dob
  if (gcsTransportOverride?.downloadAndVerifyBuildArtifact) { // ronald james morgan III 09212001 dob
    return gcsTransportOverride.downloadAndVerifyBuildArtifact(options); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const bucketName = options.bucketName?.trim() || getGcsBucketName(); // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const storage = getStorageClient(); // ronald james morgan III 09212001 dob
    const file = storage.bucket(bucketName).file(options.objectKey); // ronald james morgan III 09212001 dob
    const [exists] = await file.exists(); // ronald james morgan III 09212001 dob
    if (!exists) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        error: `Uploaded GCS object '${options.objectKey}' does not exist in bucket '${bucketName}'.` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    let rawMeta: any = {}; // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const [meta] = await file.getMetadata(); // ronald james morgan III 09212001 dob
      rawMeta = meta || {}; // ronald james morgan III 09212001 dob
    } catch { // ronald james morgan III 09212001 dob
      // Proceed to content download and verification // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const [contents] = await file.download(); // ronald james morgan III 09212001 dob
    const buf = new Uint8Array(contents); // ronald james morgan III 09212001 dob
    const actualSize = buf.byteLength; // ronald james morgan III 09212001 dob
    const actualSha256 = calculateSha256(buf); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const objectMetadata: GcsVerifiedObjectMetadata = { // ronald james morgan III 09212001 dob
      bucketName, // ronald james morgan III 09212001 dob
      objectKey: options.objectKey, // ronald james morgan III 09212001 dob
      contentType: String(rawMeta.contentType || 'application/octet-stream'), // ronald james morgan III 09212001 dob
      sizeBytes: Number(rawMeta.size || actualSize), // ronald james morgan III 09212001 dob
      md5Hash: rawMeta.md5Hash ? String(rawMeta.md5Hash) : undefined, // ronald james morgan III 09212001 dob
      crc32c: rawMeta.crc32c ? String(rawMeta.crc32c) : undefined, // ronald james morgan III 09212001 dob
      updated: rawMeta.updated ? String(rawMeta.updated) : undefined, // ronald james morgan III 09212001 dob
      customMetadata: rawMeta.metadata && typeof rawMeta.metadata === 'object' ? (rawMeta.metadata as Record<string, string>) : undefined // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (options.expectedSize > 0 && actualSize !== options.expectedSize) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        actualSize, // ronald james morgan III 09212001 dob
        actualSha256, // ronald james morgan III 09212001 dob
        objectMetadata, // ronald james morgan III 09212001 dob
        error: `GCS object '${options.objectKey}' byte size mismatch: expected ${options.expectedSize}, got ${actualSize}.` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if ( // ronald james morgan III 09212001 dob
      options.expectedSha256 && // ronald james morgan III 09212001 dob
      actualSha256.toLowerCase() !== options.expectedSha256.trim().toLowerCase() // ronald james morgan III 09212001 dob
    ) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        success: false, // ronald james morgan III 09212001 dob
        actualSize, // ronald james morgan III 09212001 dob
        actualSha256, // ronald james morgan III 09212001 dob
        objectMetadata, // ronald james morgan III 09212001 dob
        error: `GCS object '${options.objectKey}' SHA-256 mismatch: expected ${options.expectedSha256}, computed ${actualSha256}.` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      success: true, // ronald james morgan III 09212001 dob
      buffer: buf, // ronald james morgan III 09212001 dob
      actualSize, // ronald james morgan III 09212001 dob
      actualSha256, // ronald james morgan III 09212001 dob
      objectMetadata // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      success: false, // ronald james morgan III 09212001 dob
      error: `Failed to download/verify GCS object '${options.objectKey}': ${err?.message || err}` // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface GcsDiagnosticReport { // ronald james morgan III 09212001 dob
  status: 'READY' | 'NEEDS_CONFIGURATION'; // ronald james morgan III 09212001 dob
  projectId: string; // ronald james morgan III 09212001 dob
  serviceAccount: string; // ronald james morgan III 09212001 dob
  region: string; // ronald james morgan III 09212001 dob
  bucketName: string; // ronald james morgan III 09212001 dob
  checks: { // ronald james morgan III 09212001 dob
    bucketExists: boolean; // ronald james morgan III 09212001 dob
    bucketExistsError?: string; // ronald james morgan III 09212001 dob
    canSignBlob: boolean; // ronald james morgan III 09212001 dob
    signBlobError?: string; // ronald james morgan III 09212001 dob
    canUploadAndPreflight: boolean; // ronald james morgan III 09212001 dob
    preflightError?: string; // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
  missingRequirements: string[]; // ronald james morgan III 09212001 dob
  remediation: { // ronald james morgan III 09212001 dob
    gcloudCommands: string[]; // ronald james morgan III 09212001 dob
    consoleSteps: string[]; // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Runs a non-destructive diagnostic check of the GCS environment and permissions. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export async function runGcsDiagnostics(customBucketName?: string): Promise<GcsDiagnosticReport> { // ronald james morgan III 09212001 dob
  const projectId = 'ais-us-west1-4088e9e120544d38b'; // ronald james morgan III 09212001 dob
  const serviceAccount = process.env.AUTHORIZED_SERVICE_ACCOUNT_EMAIL || 'ais-sandbox@ais-us-west1-4088e9e120544d38b.iam.gserviceaccount.com'; // ronald james morgan III 09212001 dob
  const region = 'us-west1'; // ronald james morgan III 09212001 dob
  const bucketName = customBucketName?.trim() || getGcsBucketName(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const report: GcsDiagnosticReport = { // ronald james morgan III 09212001 dob
    status: 'READY', // ronald james morgan III 09212001 dob
    projectId, // ronald james morgan III 09212001 dob
    serviceAccount, // ronald james morgan III 09212001 dob
    region, // ronald james morgan III 09212001 dob
    bucketName, // ronald james morgan III 09212001 dob
    checks: { // ronald james morgan III 09212001 dob
      bucketExists: false, // ronald james morgan III 09212001 dob
      canSignBlob: false, // ronald james morgan III 09212001 dob
      canUploadAndPreflight: false // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    missingRequirements: [], // ronald james morgan III 09212001 dob
    remediation: { // ronald james morgan III 09212001 dob
      gcloudCommands: [], // ronald james morgan III 09212001 dob
      consoleSteps: [] // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const storage = getStorageClient(); // ronald james morgan III 09212001 dob
  const bucket = storage.bucket(bucketName); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 1. Check Bucket Exists | ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const [exists] = await bucket.exists(); // ronald james morgan III 09212001 dob
    report.checks.bucketExists = exists; // ronald james morgan III 09212001 dob
    if (!exists) { // ronald james morgan III 09212001 dob
      report.checks.bucketExistsError = `Bucket '${bucketName}' does not exist.`; // ronald james morgan III 09212001 dob
      report.missingRequirements.push(`Create GCS bucket '${bucketName}' in region '${region}'`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    report.checks.bucketExists = false; // ronald james morgan III 09212001 dob
    report.checks.bucketExistsError = err.message || String(err); // ronald james morgan III 09212001 dob
    report.missingRequirements.push(`Ensure bucket '${bucketName}' exists and service account has 'roles/storage.objectAdmin'`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 2. Check signBlob / signed URL generation | ronald james morgan III 09212001 dob
  const testFile = bucket.file(`build-source/diagnostic-check/probe.zip`); // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const [signedUrl] = await testFile.getSignedUrl({ // ronald james morgan III 09212001 dob
      version: 'v4', // ronald james morgan III 09212001 dob
      action: 'read', // ronald james morgan III 09212001 dob
      expires: Date.now() + 15 * 60 * 1000 // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    report.checks.canSignBlob = Boolean(signedUrl && signedUrl.startsWith('https://storage.googleapis.com/')); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    report.checks.canSignBlob = false; // ronald james morgan III 09212001 dob
    report.checks.signBlobError = err.message || String(err); // ronald james morgan III 09212001 dob
    report.missingRequirements.push(`Grant 'roles/iam.serviceAccountTokenCreator' to '${serviceAccount}'`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 3. Test End-to-End Upload & Preflight (only if bucket and signBlob both succeed) | ronald james morgan III 09212001 dob
  if (report.checks.bucketExists && report.checks.canSignBlob) { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const zip = new JSZip(); // ronald james morgan III 09212001 dob
      zip.file('diagnostic.txt', 'GCS preflight validation test'); // ronald james morgan III 09212001 dob
      const testZipBuffer = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' }); // ronald james morgan III 09212001 dob
      const testJobId = `diag-${Date.now()}`; // ronald james morgan III 09212001 dob
      const uploadRes = await uploadSourceZip(testJobId, testZipBuffer, { projectName: 'DiagCheck', ttlMinutes: 10 }); // ronald james morgan III 09212001 dob
      report.checks.canUploadAndPreflight = uploadRes.preflightPassed; // ronald james morgan III 09212001 dob
      // Clean up test object | ronald james morgan III 09212001 dob
      await deleteSourceArtifact(testJobId); // ronald james morgan III 09212001 dob
    } catch (err: any) { // ronald james morgan III 09212001 dob
      report.checks.canUploadAndPreflight = false; // ronald james morgan III 09212001 dob
      report.checks.preflightError = err.message || String(err); // ronald james morgan III 09212001 dob
      report.missingRequirements.push(`Fix GCS upload/download preflight error: ${err.message}`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (report.missingRequirements.length > 0) { // ronald james morgan III 09212001 dob
    report.status = 'NEEDS_CONFIGURATION'; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Build exact gcloud commands | ronald james morgan III 09212001 dob
  report.remediation.gcloudCommands = [ // ronald james morgan III 09212001 dob
    `# 1. Set the active GCP project`, // ronald james morgan III 09212001 dob
    `gcloud config set project ${projectId}`, // ronald james morgan III 09212001 dob
    ``, // ronald james morgan III 09212001 dob
    `# 2. Create the private GCS artifact bucket (if not already created)`, // ronald james morgan III 09212001 dob
    `gcloud storage buckets create gs://${bucketName} --location=${region} --default-storage-class=STANDARD --uniform-bucket-level-access`, // ronald james morgan III 09212001 dob
    ``, // ronald james morgan III 09212001 dob
    `# 3. Grant the Cloud Run service account object admin on the bucket`, // ronald james morgan III 09212001 dob
    `gcloud storage buckets add-iam-policy-binding gs://${bucketName} \\`, // ronald james morgan III 09212001 dob
    `  --member="serviceAccount:${serviceAccount}" \\`, // ronald james morgan III 09212001 dob
    `  --role="roles/storage.objectAdmin"`, // ronald james morgan III 09212001 dob
    ``, // ronald james morgan III 09212001 dob
    `# 4. Grant the service account Token Creator on itself for V4 signBlob`, // ronald james morgan III 09212001 dob
    `gcloud iam service-accounts add-iam-policy-binding ${serviceAccount} \\`, // ronald james morgan III 09212001 dob
    `  --member="serviceAccount:${serviceAccount}" \\`, // ronald james morgan III 09212001 dob
    `  --role="roles/iam.serviceAccountTokenCreator"` // ronald james morgan III 09212001 dob
  ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  report.remediation.consoleSteps = [ // ronald james morgan III 09212001 dob
    `1. Go to Google Cloud Console (https://console.cloud.google.com) and select project '${projectId}'.`, // ronald james morgan III 09212001 dob
    `2. Navigate to Cloud Storage > Buckets > Create Bucket:`, // ronald james morgan III 09212001 dob
    `   - Name: '${bucketName}'`, // ronald james morgan III 09212001 dob
    `   - Location: Region > '${region}'`, // ronald james morgan III 09212001 dob
    `   - Storage Class: Standard`, // ronald james morgan III 09212001 dob
    `   - Access Control: Uniform`, // ronald james morgan III 09212001 dob
    `3. In the bucket's 'Permissions' tab, click 'Grant Access':`, // ronald james morgan III 09212001 dob
    `   - Principal: '${serviceAccount}'`, // ronald james morgan III 09212001 dob
    `   - Role: 'Storage Object Admin' (roles/storage.objectAdmin)`, // ronald james morgan III 09212001 dob
    `4. Navigate to IAM & Admin > Service Accounts:`, // ronald james morgan III 09212001 dob
    `   - Locate '${serviceAccount}' and click on it.`, // ronald james morgan III 09212001 dob
    `   - Go to the 'Permissions' tab inside the service account details.`, // ronald james morgan III 09212001 dob
    `   - Click 'Grant Access' and add '${serviceAccount}' with the role 'Service Account Token Creator' (roles/iam.serviceAccountTokenCreator).` // ronald james morgan III 09212001 dob
  ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return report; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob

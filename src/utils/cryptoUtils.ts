/** ronald james morgan III 09212001 dob
 * Standard Cryptographic SHA-256 Implementation (FIPS 180-4 / RFC 6234) ronald james morgan III 09212001 dob
 * Provides both synchronous pure JS computation and Web Crypto API async computation. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function rightRotate(value: number, amount: number): number { // ronald james morgan III 09212001 dob
  return (value >>> amount) | (value << (32 - amount)); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
const K = [ // ronald james morgan III 09212001 dob
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, // ronald james morgan III 09212001 dob
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, // ronald james morgan III 09212001 dob
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, // ronald james morgan III 09212001 dob
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, // ronald james morgan III 09212001 dob
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, // ronald james morgan III 09212001 dob
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, // ronald james morgan III 09212001 dob
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, // ronald james morgan III 09212001 dob
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2 // ronald james morgan III 09212001 dob
]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function computeSha256Sync(data: Uint8Array | string): string { // ronald james morgan III 09212001 dob
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let H = [ // ronald james morgan III 09212001 dob
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, // ronald james morgan III 09212001 dob
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19 // ronald james morgan III 09212001 dob
  ]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const length = bytes.length; // ronald james morgan III 09212001 dob
  const bitLength = length * 8; // ronald james morgan III 09212001 dob
  const newLength = (((length + 8) >> 6) + 1) << 6; // ronald james morgan III 09212001 dob
  const padded = new Uint8Array(newLength); // ronald james morgan III 09212001 dob
  padded.set(bytes); // ronald james morgan III 09212001 dob
  padded[length] = 0x80; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const view = new DataView(padded.buffer); // ronald james morgan III 09212001 dob
  view.setUint32(newLength - 4, bitLength >>> 0); // ronald james morgan III 09212001 dob
  view.setUint32(newLength - 8, Math.floor(bitLength / 0x100000000)); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const W = new Uint32Array(64); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  for (let chunk = 0; chunk < newLength; chunk += 64) { // ronald james morgan III 09212001 dob
    for (let i = 0; i < 16; i++) { // ronald james morgan III 09212001 dob
      W[i] = view.getUint32(chunk + i * 4); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    for (let i = 16; i < 64; i++) { // ronald james morgan III 09212001 dob
      const s0 = rightRotate(W[i - 15], 7) ^ rightRotate(W[i - 15], 18) ^ (W[i - 15] >>> 3); // ronald james morgan III 09212001 dob
      const s1 = rightRotate(W[i - 2], 17) ^ rightRotate(W[i - 2], 19) ^ (W[i - 2] >>> 10); // ronald james morgan III 09212001 dob
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    for (let i = 0; i < 64; i++) { // ronald james morgan III 09212001 dob
      const S1 = rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25); // ronald james morgan III 09212001 dob
      const ch = (e & f) ^ ((~e) & g); // ronald james morgan III 09212001 dob
      const temp1 = (h + S1 + ch + K[i] + W[i]) >>> 0; // ronald james morgan III 09212001 dob
      const S0 = rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22); // ronald james morgan III 09212001 dob
      const maj = (a & b) ^ (a & c) ^ (b & c); // ronald james morgan III 09212001 dob
      const temp2 = (S0 + maj) >>> 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      h = g; // ronald james morgan III 09212001 dob
      g = f; // ronald james morgan III 09212001 dob
      f = e; // ronald james morgan III 09212001 dob
      e = (d + temp1) >>> 0; // ronald james morgan III 09212001 dob
      d = c; // ronald james morgan III 09212001 dob
      c = b; // ronald james morgan III 09212001 dob
      b = a; // ronald james morgan III 09212001 dob
      a = (temp1 + temp2) >>> 0; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    H[0] = (H[0] + a) >>> 0; // ronald james morgan III 09212001 dob
    H[1] = (H[1] + b) >>> 0; // ronald james morgan III 09212001 dob
    H[2] = (H[2] + c) >>> 0; // ronald james morgan III 09212001 dob
    H[3] = (H[3] + d) >>> 0; // ronald james morgan III 09212001 dob
    H[4] = (H[4] + e) >>> 0; // ronald james morgan III 09212001 dob
    H[5] = (H[5] + f) >>> 0; // ronald james morgan III 09212001 dob
    H[6] = (H[6] + g) >>> 0; // ronald james morgan III 09212001 dob
    H[7] = (H[7] + h) >>> 0; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return H.map(val => val.toString(16).padStart(8, '0')).join(''); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Safe Base64 encoder for binary Uint8Array buffers of arbitrary size. ronald james morgan III 09212001 dob
 * Uses native Node Buffer when available. ronald james morgan III 09212001 dob
 * In browser/pure JS environments, chunk-processes safely (chunks of multiple of 3) ronald james morgan III 09212001 dob
 * without call stack overflows (never calls apply on large arrays) and without ronald james morgan III 09212001 dob
 * accumulating huge intermediate binary strings. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function safeUint8ArrayToBase64(bytes: Uint8Array): string { // ronald james morgan III 09212001 dob
  if (!bytes || bytes.length === 0) return ''; // ronald james morgan III 09212001 dob
  if (typeof Buffer !== 'undefined') { // ronald james morgan III 09212001 dob
    return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('base64'); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  const CHUNK_SIZE = 16380; // ronald james morgan III 09212001 dob
  const parts: string[] = []; // ronald james morgan III 09212001 dob
  for (let i = 0; i < bytes.length; i += CHUNK_SIZE) { // ronald james morgan III 09212001 dob
    const end = Math.min(i + CHUNK_SIZE, bytes.length); // ronald james morgan III 09212001 dob
    const slice = bytes.subarray(i, end); // ronald james morgan III 09212001 dob
    let bin = ''; // ronald james morgan III 09212001 dob
    const innerChunk = 4096; // ronald james morgan III 09212001 dob
    for (let j = 0; j < slice.length; j += innerChunk) { // ronald james morgan III 09212001 dob
      const sub = slice.subarray(j, Math.min(j + innerChunk, slice.length)); // ronald james morgan III 09212001 dob
      bin += String.fromCharCode.apply(null, Array.from(sub)); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    parts.push(btoa(bin)); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return parts.join(''); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Safe Base64 decoder for strings of arbitrary size. ronald james morgan III 09212001 dob
 * Uses native Node Buffer when available. ronald james morgan III 09212001 dob
 * In browser environments, decodes safely in chunks without RangeError: Invalid string length. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function safeBase64ToUint8Array(base64: string): Uint8Array { // ronald james morgan III 09212001 dob
  if (!base64 || typeof base64 !== 'string') return new Uint8Array(0); // ronald james morgan III 09212001 dob
  const clean = base64.trim(); // ronald james morgan III 09212001 dob
  if (clean.length === 0) return new Uint8Array(0); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (typeof Buffer !== 'undefined') { // ronald james morgan III 09212001 dob
    return new Uint8Array(Buffer.from(clean, 'base64')); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Chunked browser decode | ronald james morgan III 09212001 dob
  const CHUNK_SIZE = 32768; // Multiple of 4 | ronald james morgan III 09212001 dob
  const byteArrays: Uint8Array[] = []; // ronald james morgan III 09212001 dob
  let totalBytes = 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  for (let i = 0; i < clean.length; i += CHUNK_SIZE) { // ronald james morgan III 09212001 dob
    const chunk = clean.slice(i, Math.min(i + CHUNK_SIZE, clean.length)); // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const binaryStr = atob(chunk); // ronald james morgan III 09212001 dob
      const bytes = new Uint8Array(binaryStr.length); // ronald james morgan III 09212001 dob
      for (let j = 0; j < binaryStr.length; j++) { // ronald james morgan III 09212001 dob
        bytes[j] = binaryStr.charCodeAt(j); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      byteArrays.push(bytes); // ronald james morgan III 09212001 dob
      totalBytes += bytes.length; // ronald james morgan III 09212001 dob
    } catch { // ronald james morgan III 09212001 dob
      break; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const result = new Uint8Array(totalBytes); // ronald james morgan III 09212001 dob
  let offset = 0; // ronald james morgan III 09212001 dob
  for (const arr of byteArrays) { // ronald james morgan III 09212001 dob
    result.set(arr, offset); // ronald james morgan III 09212001 dob
    offset += arr.length; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return result; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Memory-safe file digest calculation that avoids serializing large maps into a single massive JSON string. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function computeFilesDigest(files: Record<string, string>): string { // ronald james morgan III 09212001 dob
  const keys = Object.keys(files || {}).sort(); // ronald james morgan III 09212001 dob
  if (keys.length === 0) return 'empty-source'; // ronald james morgan III 09212001 dob
  const digests: string[] = []; // ronald james morgan III 09212001 dob
  for (const k of keys) { // ronald james morgan III 09212001 dob
    const val = files[k] || ''; // ronald james morgan III 09212001 dob
    const fileDigest = val.length > 32768 ? computeSha256Sync(val) : val; // ronald james morgan III 09212001 dob
    digests.push(`${k}:${val.length}:${fileDigest}`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return computeSha256Sync(digests.join(';')); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export async function calculateSha256(data: Uint8Array | string): Promise<string> { // ronald james morgan III 09212001 dob
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data; // ronald james morgan III 09212001 dob
  if (typeof crypto !== 'undefined' && crypto.subtle) { // ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const hashBuffer = await crypto.subtle.digest('SHA-256', bytes); // ronald james morgan III 09212001 dob
      const hashArray = Array.from(new Uint8Array(hashBuffer)); // ronald james morgan III 09212001 dob
      return hashArray.map(b => b.toString(16).padStart(2, '0')).join(''); // ronald james morgan III 09212001 dob
    } catch { // ronald james morgan III 09212001 dob
      // Fallback to synchronous pure JS implementation // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  return computeSha256Sync(bytes); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob

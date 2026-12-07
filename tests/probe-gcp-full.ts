import { Storage } from '@google-cloud/storage'; // ronald james morgan III 09212001 dob
import { GoogleAuth } from 'google-auth-library'; // ronald james morgan III 09212001 dob
import http from 'http'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
async function diagnoseGcpEnvironment() { // ronald james morgan III 09212001 dob
  console.log('================ GCP ENVIRONMENT DIAGNOSTICS ================'); // ronald james morgan III 09212001 dob
   // ronald james morgan III 09212001 dob
  // 1. Google Auth Details | ronald james morgan III 09212001 dob
  const auth = new GoogleAuth({ // ronald james morgan III 09212001 dob
    scopes: ['https://www.googleapis.com/auth/cloud-platform'] // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let projectId = ''; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    projectId = await auth.getProjectId(); // ronald james morgan III 09212001 dob
    console.log(`[AUTH] Discovered Project ID: ${projectId}`); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    console.log(`[AUTH] getProjectId failed: ${err.message}`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let clientEmail = ''; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const client = await auth.getClient(); // ronald james morgan III 09212001 dob
    clientEmail = (client as any).email || (client as any).client_email || 'ADC / Metadata-derived'; // ronald james morgan III 09212001 dob
    console.log(`[AUTH] Client Email / Credential Type: ${clientEmail}`); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    console.log(`[AUTH] getClient failed: ${err.message}`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 2. Query Cloud Run Metadata Server for exact runtime details | ronald james morgan III 09212001 dob
  const metadataHeaders = { 'Metadata-Flavor': 'Google' }; // ronald james morgan III 09212001 dob
   // ronald james morgan III 09212001 dob
  async function queryMetadata(path: string): Promise<string> { // ronald james morgan III 09212001 dob
    return new Promise((resolve) => { // ronald james morgan III 09212001 dob
      const req = http.request( // ronald james morgan III 09212001 dob
        { // ronald james morgan III 09212001 dob
          host: '169.254.169.254', // ronald james morgan III 09212001 dob
          path: `/computeMetadata/v1/${path}`, // ronald james morgan III 09212001 dob
          headers: metadataHeaders, // ronald james morgan III 09212001 dob
          timeout: 2000 // ronald james morgan III 09212001 dob
        }, // ronald james morgan III 09212001 dob
        (res) => { // ronald james morgan III 09212001 dob
          let data = ''; // ronald james morgan III 09212001 dob
          res.on('data', (chunk) => (data += chunk)); // ronald james morgan III 09212001 dob
          res.on('end', () => resolve(res.statusCode === 200 ? data.trim() : `HTTP ${res.statusCode}`)); // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      req.on('error', (err) => resolve(`Error: ${err.message}`)); // ronald james morgan III 09212001 dob
      req.on('timeout', () => { // ronald james morgan III 09212001 dob
        req.destroy(); // ronald james morgan III 09212001 dob
        resolve('Timeout'); // ronald james morgan III 09212001 dob
      }); // ronald james morgan III 09212001 dob
      req.end(); // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const saEmail = await queryMetadata('instance/service-accounts/default/email'); // ronald james morgan III 09212001 dob
  console.log(`[METADATA] Service Account Email: ${saEmail}`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const zone = await queryMetadata('instance/zone'); // ronald james morgan III 09212001 dob
  console.log(`[METADATA] Zone/Region: ${zone}`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const instanceId = await queryMetadata('instance/id'); // ronald james morgan III 09212001 dob
  console.log(`[METADATA] Instance ID: ${instanceId}`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 3. Environment Variables | ronald james morgan III 09212001 dob
  console.log('\n--- Environment Variables ---'); // ronald james morgan III 09212001 dob
  console.log(`GCS_BUCKET_NAME: ${process.env.GCS_BUCKET_NAME || 'Not set (defaults to universal-exe-builder-artifacts)'}`); // ronald james morgan III 09212001 dob
  console.log(`K_SERVICE (Cloud Run Service): ${process.env.K_SERVICE || 'Not set'}`); // ronald james morgan III 09212001 dob
  console.log(`K_REVISION (Cloud Run Revision): ${process.env.K_REVISION || 'Not set'}`); // ronald james morgan III 09212001 dob
  console.log(`PORT: ${process.env.PORT || '3000'}`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 4. Test GCS Bucket listing and access | ronald james morgan III 09212001 dob
  console.log('\n--- GCS Bucket Access Probe ---'); // ronald james morgan III 09212001 dob
  const storage = new Storage(); // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const [buckets] = await storage.getBuckets(); // ronald james morgan III 09212001 dob
    console.log(`[GCS] Successfully listed buckets (${buckets.length} found):`); // ronald james morgan III 09212001 dob
    buckets.forEach((b) => console.log(`  - ${b.name} (location: ${b.metadata.location}, storageClass: ${b.metadata.storageClass})`)); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    console.log(`[GCS] storage.getBuckets() failed: ${err.message} (Code: ${err.code})`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 5. Test specific bucket probe | ronald james morgan III 09212001 dob
  const testBucketName = process.env.GCS_BUCKET_NAME || `universal-exe-builder-artifacts-${projectId || 'default'}`; // ronald james morgan III 09212001 dob
  console.log(`\n--- Probing Candidate Bucket: ${testBucketName} ---`); // ronald james morgan III 09212001 dob
  const bucket = storage.bucket(testBucketName); // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const [exists] = await bucket.exists(); // ronald james morgan III 09212001 dob
    console.log(`[GCS] Bucket '${testBucketName}' exists: ${exists}`); // ronald james morgan III 09212001 dob
    if (exists) { // ronald james morgan III 09212001 dob
      const [metadata] = await bucket.getMetadata(); // ronald james morgan III 09212001 dob
      console.log(`[GCS] Location: ${metadata.location}, StorageClass: ${metadata.storageClass}`); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    console.log(`[GCS] bucket.exists() failed: ${err.message} (Code: ${err.code})`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 6. Test Bucket Creation Attempt (to verify if SA has storage.buckets.create) | ronald james morgan III 09212001 dob
  console.log(`\n--- Testing Bucket Creation Permissions for '${testBucketName}' ---`); // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    await storage.createBucket(testBucketName, { // ronald james morgan III 09212001 dob
      location: 'us-west1', // ronald james morgan III 09212001 dob
      standard: true // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    console.log(`[GCS] SUCCESS: Bucket '${testBucketName}' created!`); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    console.log(`[GCS] storage.createBucket failed: ${err.message} (Code: ${err.code})`); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.log('============================================================='); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
diagnoseGcpEnvironment().catch(console.error); // ronald james morgan III 09212001 dob

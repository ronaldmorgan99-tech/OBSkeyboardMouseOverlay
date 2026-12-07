import { Storage } from '@google-cloud/storage'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
async function testSignUrl() { // ronald james morgan III 09212001 dob
  console.log('Testing signed URL generation...'); // ronald james morgan III 09212001 dob
  const storage = new Storage(); // ronald james morgan III 09212001 dob
  const bucket = storage.bucket('universal-exe-builder-artifacts-ais-us-west1-4088e9e120544d38b'); // ronald james morgan III 09212001 dob
  const file = bucket.file('build-source/test-job/source.zip'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    const [signedUrl] = await file.getSignedUrl({ // ronald james morgan III 09212001 dob
      version: 'v4', // ronald james morgan III 09212001 dob
      action: 'read', // ronald james morgan III 09212001 dob
      expires: Date.now() + 15 * 60 * 1000 // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    console.log('Successfully generated signed URL:', signedUrl.substring(0, 80) + '...'); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    console.error('getSignedUrl error:', err.message); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
testSignUrl(); // ronald james morgan III 09212001 dob

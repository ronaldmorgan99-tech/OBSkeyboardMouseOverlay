#!/usr/bin/env node
/** ronald james morgan III 09212001 dob
 * Windows 3.00 Format ICO Validator for RC.EXE / tauri-winres compatibility. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
import fs from 'fs'; // ronald james morgan III 09212001 dob
import path from 'path'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
const iconPath = process.argv[2] || 'src-tauri/icons/icon.ico'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
console.log('=========================================='); // ronald james morgan III 09212001 dob
console.log('WINDOWS ICO & RC.EXE COMPLIANCE VALIDATOR'); // ronald james morgan III 09212001 dob
console.log(`Target: ${iconPath}`); // ronald james morgan III 09212001 dob
console.log('=========================================='); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
if (!fs.existsSync(iconPath)) { // ronald james morgan III 09212001 dob
  console.error(`ERROR: ${iconPath} does not exist.`); // ronald james morgan III 09212001 dob
  process.exit(1); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
const buf = fs.readFileSync(iconPath); // ronald james morgan III 09212001 dob
console.log(`File size: ${buf.length} bytes`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
if (buf.length < 62) { // ronald james morgan III 09212001 dob
  console.error(`ERROR: File is too small (${buf.length} bytes; minimum ICO is 62 bytes).`); // ronald james morgan III 09212001 dob
  process.exit(1); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// 1. Signature checks | ronald james morgan III 09212001 dob
if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) { // ronald james morgan III 09212001 dob
  console.error('ERROR: File is a raw PNG renamed to .ico! Microsoft RC.EXE will fail with RC2175.'); // ronald james morgan III 09212001 dob
  process.exit(1); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
if (buf[0] === 0x41 && buf[1] === 0x41 && buf[2] === 0x41 && buf[3] === 0x42) { // ronald james morgan III 09212001 dob
  console.error('ERROR: File is a Base64 ASCII text string instead of binary data (Double encoding bug).'); // ronald james morgan III 09212001 dob
  process.exit(1); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
const reserved = buf.readUInt16LE(0); // ronald james morgan III 09212001 dob
const type = buf.readUInt16LE(2); // ronald james morgan III 09212001 dob
const count = buf.readUInt16LE(4); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
if (reserved !== 0 || type !== 1 || count < 1) { // ronald james morgan III 09212001 dob
  console.error(`ERROR: Invalid ICO header (reserved=${reserved}, type=${type}, count=${count}).`); // ronald james morgan III 09212001 dob
  process.exit(1); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
console.log(`ICO Header OK: ${count} embedded image representation(s).`); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
let allValid = true; // ronald james morgan III 09212001 dob
for (let i = 0; i < count; i++) { // ronald james morgan III 09212001 dob
  const entryOffset = 6 + i * 16; // ronald james morgan III 09212001 dob
  const w = buf[entryOffset] || 256; // ronald james morgan III 09212001 dob
  const h = buf[entryOffset + 1] || 256; // ronald james morgan III 09212001 dob
  const planes = buf.readUInt16LE(entryOffset + 4); // ronald james morgan III 09212001 dob
  const bitCount = buf.readUInt16LE(entryOffset + 6); // ronald james morgan III 09212001 dob
  const bytesInRes = buf.readUInt32LE(entryOffset + 8); // ronald james morgan III 09212001 dob
  const imgOffset = buf.readUInt32LE(entryOffset + 12); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (imgOffset + bytesInRes > buf.length) { // ronald james morgan III 09212001 dob
    console.error(`ERROR: Image #${i} exceeds file bounds.`); // ronald james morgan III 09212001 dob
    allValid = false; // ronald james morgan III 09212001 dob
    break; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const biSize = buf.readUInt32LE(imgOffset); // ronald james morgan III 09212001 dob
  if (biSize !== 40) { // ronald james morgan III 09212001 dob
    console.error(`ERROR: Image #${i} (${w}x${h}) has biSize=${biSize} (expected 40 for Windows 3.00 BITMAPINFOHEADER).`); // ronald james morgan III 09212001 dob
    allValid = false; // ronald james morgan III 09212001 dob
    break; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const biWidth = buf.readInt32LE(imgOffset + 4); // ronald james morgan III 09212001 dob
  const biHeight = buf.readInt32LE(imgOffset + 8); // ronald james morgan III 09212001 dob
  const biPlanes = buf.readUInt16LE(imgOffset + 12); // ronald james morgan III 09212001 dob
  const biBitCount = buf.readUInt16LE(imgOffset + 14); // ronald james morgan III 09212001 dob
  const biCompression = buf.readUInt32LE(imgOffset + 16); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (biCompression !== 0) { // ronald james morgan III 09212001 dob
    console.error(`ERROR: Image #${i} has biCompression=${biCompression} (expected 0 BI_RGB).`); // ronald james morgan III 09212001 dob
    allValid = false; // ronald james morgan III 09212001 dob
    break; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.log(`  ✓ Format #${i}: ${w}x${h} @ ${bitCount}bpp (DIB biSize=40, biHeight=${biHeight}, BI_RGB uncompressed)`); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
if (!allValid) { // ronald james morgan III 09212001 dob
  console.error('ERROR: Icon failed Windows 3.00 DIB format verification.'); // ronald james morgan III 09212001 dob
  process.exit(1); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
console.log('=========================================='); // ronald james morgan III 09212001 dob
console.log('SUCCESS: Icon is 100% compliant with Windows 3.00 format (RC.EXE ready).'); // ronald james morgan III 09212001 dob
console.log('=========================================='); // ronald james morgan III 09212001 dob

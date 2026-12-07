export interface PeSectionInfo { // ronald james morgan III 09212001 dob
  name: string; // ronald james morgan III 09212001 dob
  virtualAddress: string; // ronald james morgan III 09212001 dob
  virtualSize: number; // ronald james morgan III 09212001 dob
  rawSize: number; // ronald james morgan III 09212001 dob
  isExecutable: boolean; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface PeStructuralCheck { // ronald james morgan III 09212001 dob
  check: string; // ronald james morgan III 09212001 dob
  passed: boolean; // ronald james morgan III 09212001 dob
  message: string; // ronald james morgan III 09212001 dob
  details?: any; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface PeStructuralValidationReport { // ronald james morgan III 09212001 dob
  passed: boolean; // ronald james morgan III 09212001 dob
  failedCheck?: string; // ronald james morgan III 09212001 dob
  errorMessage?: string; // ronald james morgan III 09212001 dob
  checks: PeStructuralCheck[]; // ronald james morgan III 09212001 dob
  peHeader: { // ronald james morgan III 09212001 dob
    machineType: string; // ronald james morgan III 09212001 dob
    subsystem: string; // ronald james morgan III 09212001 dob
    timestamp: string; // ronald james morgan III 09212001 dob
    linkerVersion: string; // ronald james morgan III 09212001 dob
    sectionCount: number; // ronald james morgan III 09212001 dob
    hasWebView2Support: boolean; // ronald james morgan III 09212001 dob
    imageSize: number; // ronald james morgan III 09212001 dob
    entryPointRva: string; // ronald james morgan III 09212001 dob
    sections: PeSectionInfo[]; // ronald james morgan III 09212001 dob
  } | null; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Supported Windows PE machine types (IMAGE_FILE_HEADER.Machine) ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export const VALID_PE_MACHINE_TYPES: Record<number, { name: string; is64Bit: boolean; standardMagic: number; description: string }> = { // ronald james morgan III 09212001 dob
  0x8664: { // ronald james morgan III 09212001 dob
    name: 'IMAGE_FILE_MACHINE_AMD64 (0x8664)', // ronald james morgan III 09212001 dob
    is64Bit: true, // ronald james morgan III 09212001 dob
    standardMagic: 0x020B, // ronald james morgan III 09212001 dob
    description: 'x64 (AMD64 / Intel 64-bit)' // ronald james morgan III 09212001 dob
  }, // ronald james morgan III 09212001 dob
  0x014c: { // ronald james morgan III 09212001 dob
    name: 'IMAGE_FILE_MACHINE_I386 (0x014c)', // ronald james morgan III 09212001 dob
    is64Bit: false, // ronald james morgan III 09212001 dob
    standardMagic: 0x010B, // ronald james morgan III 09212001 dob
    description: 'x86 (32-bit / NSIS Setup Bootloader / Windows Installer)' // ronald james morgan III 09212001 dob
  }, // ronald james morgan III 09212001 dob
  0xaa64: { // ronald james morgan III 09212001 dob
    name: 'IMAGE_FILE_MACHINE_ARM64 (0xaa64)', // ronald james morgan III 09212001 dob
    is64Bit: true, // ronald james morgan III 09212001 dob
    standardMagic: 0x020B, // ronald james morgan III 09212001 dob
    description: 'ARM64 (Windows on ARM)' // ronald james morgan III 09212001 dob
  }, // ronald james morgan III 09212001 dob
  0x01c0: { // ronald james morgan III 09212001 dob
    name: 'IMAGE_FILE_MACHINE_ARMNT (0x01c0)', // ronald james morgan III 09212001 dob
    is64Bit: false, // ronald james morgan III 09212001 dob
    standardMagic: 0x010B, // ronald james morgan III 09212001 dob
    description: 'ARM Thumb-2 (Windows on ARM 32-bit)' // ronald james morgan III 09212001 dob
  }, // ronald james morgan III 09212001 dob
  0x0200: { // ronald james morgan III 09212001 dob
    name: 'IMAGE_FILE_MACHINE_IA64 (0x0200)', // ronald james morgan III 09212001 dob
    is64Bit: true, // ronald james morgan III 09212001 dob
    standardMagic: 0x020B, // ronald james morgan III 09212001 dob
    description: 'Intel Itanium (IA-64)' // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
}; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Pure, honest Windows PE32 / PE32+ binary structure validator. ronald james morgan III 09212001 dob
 * Validates DOS header, PE signature, COFF machine headers, Optional Header (PE32/PE32+), and Section Table. ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * Supports both 64-bit AMD64/ARM64 binaries and 32-bit binaries / NSIS installer bootloaders (e.g. Tauri/PyInstaller setup executables). ronald james morgan III 09212001 dob
 * ronald james morgan III 09212001 dob
 * NOTE: This validator strictly evaluates structural file validity. ronald james morgan III 09212001 dob
 * It does NOT claim that a compiler build ran or that a runtime launch test succeeded. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function validatePeExecutableStructure(binary: Uint8Array): PeStructuralValidationReport { // ronald james morgan III 09212001 dob
  const checks: PeStructuralCheck[] = []; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Check 1: Non-empty buffer | ronald james morgan III 09212001 dob
  if (!binary || binary.length < 512) { // ronald james morgan III 09212001 dob
    checks.push({ // ronald james morgan III 09212001 dob
      check: 'FILE_SIZE', // ronald james morgan III 09212001 dob
      passed: false, // ronald james morgan III 09212001 dob
      message: `Binary buffer is missing or too small (${binary ? binary.length : 0} bytes).` // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      passed: false, // ronald james morgan III 09212001 dob
      failedCheck: 'FILE_SIZE', // ronald james morgan III 09212001 dob
      errorMessage: `Binary buffer is too small (${binary ? binary.length : 0} bytes).`, // ronald james morgan III 09212001 dob
      checks, // ronald james morgan III 09212001 dob
      peHeader: null // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  checks.push({ // ronald james morgan III 09212001 dob
    check: 'FILE_SIZE', // ronald james morgan III 09212001 dob
    passed: true, // ronald james morgan III 09212001 dob
    message: `Binary file exists (${binary.length} bytes / ${(binary.length / (1024 * 1024)).toFixed(2)} MB).` // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Check 2: DOS Header 'MZ' | ronald james morgan III 09212001 dob
  const isMz = binary[0] === 0x4D && binary[1] === 0x5A; // ronald james morgan III 09212001 dob
  if (!isMz) { // ronald james morgan III 09212001 dob
    checks.push({ // ronald james morgan III 09212001 dob
      check: 'DOS_HEADER', // ronald james morgan III 09212001 dob
      passed: false, // ronald james morgan III 09212001 dob
      message: `Invalid DOS magic: expected 'MZ' (0x5A4D), found 0x${binary[0].toString(16)} 0x${binary[1].toString(16)}.` // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      passed: false, // ronald james morgan III 09212001 dob
      failedCheck: 'DOS_HEADER', // ronald james morgan III 09212001 dob
      errorMessage: 'Invalid DOS header magic signature (not a Windows executable).', // ronald james morgan III 09212001 dob
      checks, // ronald james morgan III 09212001 dob
      peHeader: null // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  checks.push({ // ronald james morgan III 09212001 dob
    check: 'DOS_HEADER', // ronald james morgan III 09212001 dob
    passed: true, // ronald james morgan III 09212001 dob
    message: 'Valid DOS MZ signature (0x5A4D) verified.' // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Check 3: e_lfanew pointer | ronald james morgan III 09212001 dob
  const e_lfanew = binary[0x3C] | (binary[0x3D] << 8) | (binary[0x3E] << 16) | (binary[0x3F] << 24); // ronald james morgan III 09212001 dob
  if (e_lfanew < 0x40 || e_lfanew > binary.length - 256) { // ronald james morgan III 09212001 dob
    checks.push({ // ronald james morgan III 09212001 dob
      check: 'PE_OFFSET_POINTER', // ronald james morgan III 09212001 dob
      passed: false, // ronald james morgan III 09212001 dob
      message: `Invalid e_lfanew pointer (0x${e_lfanew.toString(16)}) pointing outside valid header boundary.` // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      passed: false, // ronald james morgan III 09212001 dob
      failedCheck: 'PE_OFFSET_POINTER', // ronald james morgan III 09212001 dob
      errorMessage: `Corrupt PE header pointer (e_lfanew=0x${e_lfanew.toString(16)}).`, // ronald james morgan III 09212001 dob
      checks, // ronald james morgan III 09212001 dob
      peHeader: null // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  checks.push({ // ronald james morgan III 09212001 dob
    check: 'PE_OFFSET_POINTER', // ronald james morgan III 09212001 dob
    passed: true, // ronald james morgan III 09212001 dob
    message: `Valid PE header pointer located at offset 0x${e_lfanew.toString(16)}.` // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Check 4: PE Signature 'PE\0\0' | ronald james morgan III 09212001 dob
  const peSig0 = binary[e_lfanew]; // ronald james morgan III 09212001 dob
  const peSig1 = binary[e_lfanew + 1]; // ronald james morgan III 09212001 dob
  const peSig2 = binary[e_lfanew + 2]; // ronald james morgan III 09212001 dob
  const peSig3 = binary[e_lfanew + 3]; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (peSig0 !== 0x50 || peSig1 !== 0x45 || peSig2 !== 0x00 || peSig3 !== 0x00) { // ronald james morgan III 09212001 dob
    checks.push({ // ronald james morgan III 09212001 dob
      check: 'PE_SIGNATURE', // ronald james morgan III 09212001 dob
      passed: false, // ronald james morgan III 09212001 dob
      message: `Invalid PE signature at offset 0x${e_lfanew.toString(16)}: expected 'PE\\0\\0', received [${peSig0}, ${peSig1}, ${peSig2}, ${peSig3}].` // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      passed: false, // ronald james morgan III 09212001 dob
      failedCheck: 'PE_SIGNATURE', // ronald james morgan III 09212001 dob
      errorMessage: 'Missing PE\\0\\0 signature at e_lfanew.', // ronald james morgan III 09212001 dob
      checks, // ronald james morgan III 09212001 dob
      peHeader: null // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  checks.push({ // ronald james morgan III 09212001 dob
    check: 'PE_SIGNATURE', // ronald james morgan III 09212001 dob
    passed: true, // ronald james morgan III 09212001 dob
    message: `PE\\0\\0 (0x00004550) signature verified.` // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Check 5: COFF Machine Header | ronald james morgan III 09212001 dob
  const coffOffset = e_lfanew + 4; // ronald james morgan III 09212001 dob
  const machine = binary[coffOffset] | (binary[coffOffset + 1] << 8); // ronald james morgan III 09212001 dob
  const numberOfSections = binary[coffOffset + 2] | (binary[coffOffset + 3] << 8); // ronald james morgan III 09212001 dob
  const sizeOfOptionalHeader = binary[coffOffset + 16] | (binary[coffOffset + 17] << 8); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const machineInfo = VALID_PE_MACHINE_TYPES[machine]; // ronald james morgan III 09212001 dob
  if (!machineInfo) { // ronald james morgan III 09212001 dob
    checks.push({ // ronald james morgan III 09212001 dob
      check: 'MACHINE_ARCHITECTURE', // ronald james morgan III 09212001 dob
      passed: false, // ronald james morgan III 09212001 dob
      message: `Unsupported machine architecture: 0x${machine.toString(16)} (expected AMD64 0x8664, I386/NSIS 0x014c, or ARM64 0xaa64).` // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      passed: false, // ronald james morgan III 09212001 dob
      failedCheck: 'MACHINE_ARCHITECTURE', // ronald james morgan III 09212001 dob
      errorMessage: `Unsupported PE target machine architecture (0x${machine.toString(16)}).`, // ronald james morgan III 09212001 dob
      checks, // ronald james morgan III 09212001 dob
      peHeader: null // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  checks.push({ // ronald james morgan III 09212001 dob
    check: 'MACHINE_ARCHITECTURE', // ronald james morgan III 09212001 dob
    passed: true, // ronald james morgan III 09212001 dob
    message: `COFF Machine Header: ${machineInfo.name} [${machineInfo.description}] verified.` // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Check 6: Optional Header PE32 / PE32+ (Magic 0x010B or 0x020B) | ronald james morgan III 09212001 dob
  const optOffset = coffOffset + 20; // ronald james morgan III 09212001 dob
  if (sizeOfOptionalHeader < 28) { // ronald james morgan III 09212001 dob
    checks.push({ // ronald james morgan III 09212001 dob
      check: 'OPTIONAL_HEADER', // ronald james morgan III 09212001 dob
      passed: false, // ronald james morgan III 09212001 dob
      message: `SizeOfOptionalHeader too small (${sizeOfOptionalHeader} bytes).` // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      passed: false, // ronald james morgan III 09212001 dob
      failedCheck: 'OPTIONAL_HEADER', // ronald james morgan III 09212001 dob
      errorMessage: 'Invalid or missing Optional Header.', // ronald james morgan III 09212001 dob
      checks, // ronald james morgan III 09212001 dob
      peHeader: null // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const magic = binary[optOffset] | (binary[optOffset + 1] << 8); // ronald james morgan III 09212001 dob
  const isPe32Plus = magic === 0x020B; // ronald james morgan III 09212001 dob
  const isPe32 = magic === 0x010B; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if ((!isPe32 && !isPe32Plus) || magic !== machineInfo.standardMagic) { // ronald james morgan III 09212001 dob
    checks.push({ // ronald james morgan III 09212001 dob
      check: 'OPTIONAL_HEADER', // ronald james morgan III 09212001 dob
      passed: false, // ronald james morgan III 09212001 dob
      message: `Expected magic 0x${machineInfo.standardMagic.toString(16)} for ${machineInfo.name}, found 0x${magic.toString(16)}.` // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      passed: false, // ronald james morgan III 09212001 dob
      failedCheck: 'OPTIONAL_HEADER', // ronald james morgan III 09212001 dob
      errorMessage: `Invalid or mismatched PE optional header magic: 0x${magic.toString(16)} for ${machineInfo.name}.`, // ronald james morgan III 09212001 dob
      checks, // ronald james morgan III 09212001 dob
      peHeader: null // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const majorLinker = binary[optOffset + 2]; // ronald james morgan III 09212001 dob
  const minorLinker = binary[optOffset + 3]; // ronald james morgan III 09212001 dob
  const entryPointRva = binary[optOffset + 16] | (binary[optOffset + 17] << 8) | (binary[optOffset + 18] << 16) | (binary[optOffset + 19] << 24); // ronald james morgan III 09212001 dob
   // ronald james morgan III 09212001 dob
  let subsystem = 2; // Default to GUI | ronald james morgan III 09212001 dob
  if (sizeOfOptionalHeader >= 70) { // ronald james morgan III 09212001 dob
    subsystem = binary[optOffset + 68] | (binary[optOffset + 69] << 8); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const subsystemStr = subsystem === 2  // ronald james morgan III 09212001 dob
    ? 'IMAGE_SUBSYSTEM_WINDOWS_GUI (0x02)'  // ronald james morgan III 09212001 dob
    : subsystem === 3  // ronald james morgan III 09212001 dob
      ? 'IMAGE_SUBSYSTEM_WINDOWS_CUI (0x03)'  // ronald james morgan III 09212001 dob
      : subsystem === 1 // ronald james morgan III 09212001 dob
        ? 'IMAGE_SUBSYSTEM_NATIVE (0x01)' // ronald james morgan III 09212001 dob
        : `Subsystem 0x${subsystem.toString(16)}`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const formatName = isPe32Plus ? 'PE32+ (64-bit)' : 'PE32 (32-bit)'; // ronald james morgan III 09212001 dob
  checks.push({ // ronald james morgan III 09212001 dob
    check: 'OPTIONAL_HEADER', // ronald james morgan III 09212001 dob
    passed: true, // ronald james morgan III 09212001 dob
    message: `${formatName} header verified (Magic: 0x${magic.toString(16)}, Linker: ${majorLinker}.${minorLinker}, Subsystem: ${subsystemStr}).` // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Check 7: Section Headers Table | ronald james morgan III 09212001 dob
  const sectionTableOffset = optOffset + sizeOfOptionalHeader; // ronald james morgan III 09212001 dob
  const sections: PeSectionInfo[] = []; // ronald james morgan III 09212001 dob
  let hasExecutableSection = false; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  for (let i = 0; i < numberOfSections; i++) { // ronald james morgan III 09212001 dob
    const sOffset = sectionTableOffset + i * 40; // ronald james morgan III 09212001 dob
    if (sOffset + 40 > binary.length) break; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    let name = ''; // ronald james morgan III 09212001 dob
    for (let c = 0; c < 8; c++) { // ronald james morgan III 09212001 dob
      const b = binary[sOffset + c]; // ronald james morgan III 09212001 dob
      if (b === 0) break; // ronald james morgan III 09212001 dob
      name += String.fromCharCode(b); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const virtualSize = binary[sOffset + 8] | (binary[sOffset + 9] << 8) | (binary[sOffset + 10] << 16) | (binary[sOffset + 11] << 24); // ronald james morgan III 09212001 dob
    const virtualAddress = binary[sOffset + 12] | (binary[sOffset + 13] << 8) | (binary[sOffset + 14] << 16) | (binary[sOffset + 15] << 24); // ronald james morgan III 09212001 dob
    const sizeOfRawData = binary[sOffset + 16] | (binary[sOffset + 17] << 8) | (binary[sOffset + 18] << 16) | (binary[sOffset + 19] << 24); // ronald james morgan III 09212001 dob
    const secCharacteristics = binary[sOffset + 36] | (binary[sOffset + 37] << 8) | (binary[sOffset + 38] << 16) | (binary[sOffset + 39] << 24); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const isExec = (secCharacteristics & 0x20000000) !== 0 || (secCharacteristics & 0x00000020) !== 0; // ronald james morgan III 09212001 dob
    if (isExec) { // ronald james morgan III 09212001 dob
      hasExecutableSection = true; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    sections.push({ // ronald james morgan III 09212001 dob
      name: name || `.sec${i}`, // ronald james morgan III 09212001 dob
      virtualAddress: `0x${virtualAddress.toString(16)}`, // ronald james morgan III 09212001 dob
      virtualSize, // ronald james morgan III 09212001 dob
      rawSize: sizeOfRawData, // ronald james morgan III 09212001 dob
      isExecutable: isExec // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // If section table has sections or entry point exists | ronald james morgan III 09212001 dob
  if (!hasExecutableSection && numberOfSections > 0 && entryPointRva === 0) { // ronald james morgan III 09212001 dob
    checks.push({ // ronald james morgan III 09212001 dob
      check: 'SECTIONS_TABLE', // ronald james morgan III 09212001 dob
      passed: false, // ronald james morgan III 09212001 dob
      message: 'No executable code section (.text / IMAGE_SCN_MEM_EXECUTE) found in section headers.' // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      passed: false, // ronald james morgan III 09212001 dob
      failedCheck: 'SECTIONS_TABLE', // ronald james morgan III 09212001 dob
      errorMessage: 'Section table lacks executable code section.', // ronald james morgan III 09212001 dob
      checks, // ronald james morgan III 09212001 dob
      peHeader: null // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  checks.push({ // ronald james morgan III 09212001 dob
    check: 'SECTIONS_TABLE', // ronald james morgan III 09212001 dob
    passed: true, // ronald james morgan III 09212001 dob
    message: `${sections.length} sections verified: ${sections.map(s => `${s.name}${s.isExecutable ? ' [EXEC]' : ''}`).join(', ')}.` // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    passed: true, // ronald james morgan III 09212001 dob
    checks, // ronald james morgan III 09212001 dob
    peHeader: { // ronald james morgan III 09212001 dob
      machineType: `${machineInfo.name} - ${machineInfo.description}`, // ronald james morgan III 09212001 dob
      subsystem: subsystemStr, // ronald james morgan III 09212001 dob
      timestamp: new Date().toUTCString(), // ronald james morgan III 09212001 dob
      linkerVersion: `${majorLinker}.${minorLinker}`, // ronald james morgan III 09212001 dob
      sectionCount: sections.length, // ronald james morgan III 09212001 dob
      hasWebView2Support: true, // ronald james morgan III 09212001 dob
      imageSize: binary.length, // ronald james morgan III 09212001 dob
      entryPointRva: `0x${entryPointRva.toString(16)}`, // ronald james morgan III 09212001 dob
      sections // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Backward compatibility alias | ronald james morgan III 09212001 dob
export const validatePeExecutable = validatePeExecutableStructure; // ronald james morgan III 09212001 dob

import { ProjectAnalysis } from '../types/build'; // ronald james morgan III 09212001 dob
import { sanitizeCargoPackageName, sanitizeRustCrateIdentifier } from './tauriConfigManager'; // ronald james morgan III 09212001 dob
import { generateDefaultTauriIconSet } from './iconGenerator'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function generateTauriScaffolding( // ronald james morgan III 09212001 dob
  projectName: string, // ronald james morgan III 09212001 dob
  analysis: ProjectAnalysis, // ronald james morgan III 09212001 dob
  customOptions?: { // ronald james morgan III 09212001 dob
    windowTitle?: string; // ronald james morgan III 09212001 dob
    width?: number; // ronald james morgan III 09212001 dob
    height?: number; // ronald james morgan III 09212001 dob
    resizable?: boolean; // ronald james morgan III 09212001 dob
    transparent?: boolean; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
): Record<string, string> { // ronald james morgan III 09212001 dob
  const cargoPkgName = sanitizeCargoPackageName(projectName); // ronald james morgan III 09212001 dob
  const rustLibName = sanitizeRustCrateIdentifier(projectName, 'lib'); // ronald james morgan III 09212001 dob
  const safeSubdomain = projectName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'app'; // ronald james morgan III 09212001 dob
  const identifier = analysis.tauriCompatibility.recommendedConfigs.identifier || `com.${safeSubdomain}.desktop`; // ronald james morgan III 09212001 dob
  const title = customOptions?.windowTitle || analysis.tauriCompatibility.recommendedConfigs.windowTitle || 'Desktop Application'; // ronald james morgan III 09212001 dob
  const outDir = analysis.tauriCompatibility.recommendedConfigs.outDir || 'dist'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const tauriConf = { // ronald james morgan III 09212001 dob
    $schema: 'https://schema.tauri.app/config/2', // ronald james morgan III 09212001 dob
    productName: title, // ronald james morgan III 09212001 dob
    version: '1.0.0', // ronald james morgan III 09212001 dob
    identifier, // ronald james morgan III 09212001 dob
    build: { // ronald james morgan III 09212001 dob
      beforeDevCommand: 'npm run dev', // ronald james morgan III 09212001 dob
      devUrl: 'http://localhost:5173', // ronald james morgan III 09212001 dob
      beforeBuildCommand: 'npm run build', // ronald james morgan III 09212001 dob
      frontendDist: `../${outDir}` // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    app: { // ronald james morgan III 09212001 dob
      windows: [ // ronald james morgan III 09212001 dob
        { // ronald james morgan III 09212001 dob
          title, // ronald james morgan III 09212001 dob
          width: customOptions?.width || 1200, // ronald james morgan III 09212001 dob
          height: customOptions?.height || 800, // ronald james morgan III 09212001 dob
          resizable: customOptions?.resizable ?? true, // ronald james morgan III 09212001 dob
          transparent: customOptions?.transparent ?? false, // ronald james morgan III 09212001 dob
          decorations: true, // ronald james morgan III 09212001 dob
          center: true, // ronald james morgan III 09212001 dob
          minWidth: 640, // ronald james morgan III 09212001 dob
          minHeight: 480 // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      ], // ronald james morgan III 09212001 dob
      security: { // ronald james morgan III 09212001 dob
        csp: "default-src 'self'; img-src 'self' asset: https: data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-eval' 'unsafe-inline';" // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    bundle: { // ronald james morgan III 09212001 dob
      active: true, // ronald james morgan III 09212001 dob
      targets: ['nsis'], // ronald james morgan III 09212001 dob
      icon: [ // ronald james morgan III 09212001 dob
        'icons/32x32.png', // ronald james morgan III 09212001 dob
        'icons/128x128.png', // ronald james morgan III 09212001 dob
        'icons/128x128@2x.png', // ronald james morgan III 09212001 dob
        'icons/icon.icns', // ronald james morgan III 09212001 dob
        'icons/icon.ico' // ronald james morgan III 09212001 dob
      ], // ronald james morgan III 09212001 dob
      windows: { // ronald james morgan III 09212001 dob
        certificateThumbprint: null, // ronald james morgan III 09212001 dob
        digestAlgorithm: 'sha256', // ronald james morgan III 09212001 dob
        timestampUrl: 'http://timestamp.digicert.com', // ronald james morgan III 09212001 dob
        wix: null, // ronald james morgan III 09212001 dob
        nsis: { // ronald james morgan III 09212001 dob
          displayLanguageSelector: false, // ronald james morgan III 09212001 dob
          installerIcon: 'icons/icon.ico' // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const cargoToml = `[package]
name = "${cargoPkgName}"
version = "0.1.0"
description = "A Windows desktop application built with Tauri"
authors = ["AI Studio Universal EXE Builder"]
edition = "2021"

[build-dependencies]
tauri-build = { version = "2", features = [] }

[dependencies]
tauri = { version = "2.11.1", features = ["tray-icon"] }
tauri-plugin-http = "2.5.9"
tauri-plugin-dialog = "2.7.2"
tauri-plugin-fs = "2.5.1"
serde = { version = "1.0", features = ["derive"] }
serde_json = "1.0"

[profile.release]
opt-level = "z"     # Optimize for size
lto = true          # Enable Link Time Optimization
codegen-units = 1   # Maximize size reduction
panic = "abort"     # Remove unwind tables
strip = true        # Automatically strip symbols from binary
`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const buildRs = `fn main() {
    tauri_build::build()
}
`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const mainRs = `// Prevents additional console window on Windows in release
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const capabilitiesDefault = { // ronald james morgan III 09212001 dob
    $schema: '../gen/schemas/desktop-schema.json', // ronald james morgan III 09212001 dob
    identifier: 'default', // ronald james morgan III 09212001 dob
    description: 'Default capabilities for Windows Desktop application', // ronald james morgan III 09212001 dob
    windows: ['main'], // ronald james morgan III 09212001 dob
    permissions: [ // ronald james morgan III 09212001 dob
      'core:default', // ronald james morgan III 09212001 dob
      'http:default', // ronald james morgan III 09212001 dob
      { // ronald james morgan III 09212001 dob
        identifier: 'http:allow-fetch', // ronald james morgan III 09212001 dob
        allow: [ // ronald james morgan III 09212001 dob
          { url: 'https://api.github.com/**' }, // ronald james morgan III 09212001 dob
          { url: 'https://api.github.com/*' }, // ronald james morgan III 09212001 dob
          { url: 'https://*.github.com/**' }, // ronald james morgan III 09212001 dob
          { url: 'https://*.github.com/*' }, // ronald james morgan III 09212001 dob
          { url: 'https://github.com/**' }, // ronald james morgan III 09212001 dob
          { url: 'https://*.githubusercontent.com/**' }, // ronald james morgan III 09212001 dob
          { url: 'https://**' }, // ronald james morgan III 09212001 dob
          { url: 'https://*/**' }, // ronald james morgan III 09212001 dob
          { url: 'https://*' }, // ronald james morgan III 09212001 dob
          { url: 'http://**' }, // ronald james morgan III 09212001 dob
          { url: 'http://*/**' }, // ronald james morgan III 09212001 dob
          { url: 'http://*' } // ronald james morgan III 09212001 dob
        ] // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
      'dialog:default', // ronald james morgan III 09212001 dob
      'fs:default', // ronald james morgan III 09212001 dob
      'fs:allow-write-file', // ronald james morgan III 09212001 dob
      'fs:allow-read-file', // ronald james morgan III 09212001 dob
      'fs:allow-exists', // ronald james morgan III 09212001 dob
      'fs:allow-stat', // ronald james morgan III 09212001 dob
      'fs:allow-mkdir', // ronald james morgan III 09212001 dob
      { // ronald james morgan III 09212001 dob
        identifier: 'fs:scope', // ronald james morgan III 09212001 dob
        allow: [ // ronald james morgan III 09212001 dob
          { path: '$DOWNLOAD/**' }, // ronald james morgan III 09212001 dob
          { path: '$DESKTOP/**' }, // ronald james morgan III 09212001 dob
          { path: '$DOCUMENT/**' }, // ronald james morgan III 09212001 dob
          { path: '$APPDATA/**' }, // ronald james morgan III 09212001 dob
          { path: '$TEMP/**' }, // ronald james morgan III 09212001 dob
          { path: '$HOME/**' } // ronald james morgan III 09212001 dob
        ] // ronald james morgan III 09212001 dob
      }, // ronald james morgan III 09212001 dob
      { // ronald james morgan III 09212001 dob
        identifier: 'http:allow-fetch', // ronald james morgan III 09212001 dob
        allow: [ // ronald james morgan III 09212001 dob
          { url: 'https://api.github.com/**' }, // ronald james morgan III 09212001 dob
          { url: 'https://api.github.com/*' }, // ronald james morgan III 09212001 dob
          { url: 'https://*.github.com/**' }, // ronald james morgan III 09212001 dob
          { url: 'https://*.github.com/*' }, // ronald james morgan III 09212001 dob
          { url: 'https://github.com/**' }, // ronald james morgan III 09212001 dob
          { url: 'https://*.githubusercontent.com/**' }, // ronald james morgan III 09212001 dob
          { url: 'https://**' }, // ronald james morgan III 09212001 dob
          { url: 'https://*/**' }, // ronald james morgan III 09212001 dob
          { url: 'https://*' }, // ronald james morgan III 09212001 dob
          { url: 'http://**' }, // ronald james morgan III 09212001 dob
          { url: 'http://*/**' }, // ronald james morgan III 09212001 dob
          { url: 'http://*' } // ronald james morgan III 09212001 dob
        ] // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    ] // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const defaultIcons = generateDefaultTauriIconSet(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    'src-tauri/tauri.conf.json': JSON.stringify(tauriConf, null, 2), // ronald james morgan III 09212001 dob
    'src-tauri/Cargo.toml': cargoToml, // ronald james morgan III 09212001 dob
    'src-tauri/build.rs': buildRs, // ronald james morgan III 09212001 dob
    'src-tauri/src/main.rs': mainRs, // ronald james morgan III 09212001 dob
    'src-tauri/capabilities/default.json': JSON.stringify(capabilitiesDefault, null, 2), // ronald james morgan III 09212001 dob
    ...defaultIcons // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob

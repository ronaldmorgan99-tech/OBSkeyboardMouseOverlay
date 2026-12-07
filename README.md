# Universal EXE Builder 🚀

[![CI](https://github.com/universal-exe-builder/universal-exe-builder/actions/workflows/ci.yml/badge.svg)](https://github.com/universal-exe-builder/universal-exe-builder/actions/workflows/ci.yml)
[![Tauri v2](https://img.shields.io/badge/Tauri-v2.11-blue.svg)](https://v2.tauri.app)
[![Node.js](https://img.shields.io/badge/Node.js-v20%2B-green.svg)](https://nodejs.org)
[![Platform](https://img.shields.io/badge/Platform-Windows%20x64-0078D6.svg)](https://microsoft.com/windows)
[![License](https://img.shields.io/badge/License-MIT-purple.svg)](LICENSE)

**Universal EXE Builder** is a modern desktop packaging platform that compiles web, React, and full-stack Node.js applications into production-ready, standalone Windows desktop executables (`.exe` and `.msi`) using Tauri v2.

---

## ✨ Features

- **Dual Execution Modes**: Operates identically within the web preview environment and as a compiled native Windows desktop application.
- **Full-Stack Node.js Sidecar**: Automatically identifies full-stack applications and scaffolds an isolated Node.js sidecar supervisor with dynamic loopback port allocation in Rust.
- **Safe Staging & Remote Invariant Protection**: Employs atomic Git tree operations and staging branch isolation (`build/job-<jobId>`), guaranteeing that worker infrastructure and canonical build workflows are never accidentally overwritten or destroyed.
- **Forensic Pre-Commit Analysis**: Built-in verification reports that inspect added, modified, deleted, and omitted files before remote synchronization.
- **Native HTTP Transport**: Packaged desktop builds utilize the Tauri HTTP plugin for secure, direct communication with GitHub and cloud storage, complete with credential scrubbing and network diagnostics.
- **Integrated Test Suite**: Over 1,000 automated assertions covering PE32+ validation, workflow YAML security, PowerShell parser compatibility, and branch preservation.

---

## 📁 Repository Structure

```
.
├── .github/
│   └── workflows/
│       ├── ci.yml                 # Automated CI tests, typechecks & linting
│       ├── release-tauri.yml      # Windows EXE & MSI packaging on release tags
│       └── windows-build.yml      # Canonical worker build workflow
├── src/                          # React 19 + Tailwind CSS frontend application
│   ├── components/               # UI components, builder modals, diagnostics
│   ├── engine/                   # Adapters, project intelligence & planning
│   ├── services/                 # Native HTTP transport & client GitHub APIs
│   └── utils/                    # Crypto, icon generators & workspace validators
├── src-tauri/                    # Tauri v2 native core configuration & Rust code
│   ├── capabilities/             # Application security permissions
│   ├── icons/                    # Multi-resolution ICO and PNG assets
│   ├── src/                      # Rust main entrypoint & sidecar supervisor
│   └── tauri.conf.json           # Tauri v2 application configuration
├── server/                       # Full-stack backend Express services & sync engine
│   ├── gitHubRepoSync.ts         # Safe GitHub repository staging & tree builder
│   ├── workerManager.ts          # Job queue, state persistence & disk store
│   └── workflowValidator.ts      # PowerShell & Actions YAML syntax auditing
├── tests/                        # Automated unit, integration & regression test suites
│   ├── run-all.ts                # Unified master test orchestrator
│   └── test-*.ts                 # Specialized safety, parser & integrity test suites
├── docs/
│   └── recovery/                 # Authoritative worker recovery archives
├── server.ts                     # Full-stack backend server entrypoint
└── vite.config.ts                # Vite build & development middleware configuration
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js**: v22 (required for Node-based scripts, `tsx`, and build tools)
- **Bun**: v1.2+ (`bun.lock` is the authoritative committed lockfile)
- **npm**: v10+
- **Rust**: Stable toolchain (`rustup default stable`)
- **Windows Build Tools** (for desktop packaging): Visual Studio 2022 C++ Build Tools

### Installation

```bash
git clone https://github.com/<your-username>/universal-exe-builder.git
cd universal-exe-builder
bun install --frozen-lockfile
```

### Local Development

Run the web application with integrated Express backend services:
```bash
npm run dev
```
The application will be accessible at `http://localhost:3000`.

To run inside the native Tauri desktop development shell:
```bash
npx @tauri-apps/cli dev
```

---

## 🧪 Testing & Quality Assurance

Run the comprehensive test suite (20 automated test suites via `tests/run-all.ts`):
```bash
npm test
```

Run the Phase 1 infrastructure & reliability verification suite (`scripts/test-phase1-infrastructure.ts`):
```bash
npm run test:phase1
```

Run specific test modules:
```bash
# Test Tauri root detection
npm run test:tauri-root

# Test packaged Tauri native HTTP transport
npm run test:native-http

# Test single suite via tsx
npx tsx tests/test-workflow-yaml.ts
```

Check TypeScript types and lint:
```bash
npm run lint
```

---

## 📦 Building for Production

### Web & Backend Bundle

```bash
npm run build
```

### Native Windows Desktop Application (`.exe` / `.msi`)

```bash
npx @tauri-apps/cli build
```
Compiled installers will be placed in `src-tauri/target/release/bundle/`.

---

## 🤖 Continuous Integration & Releases

1. **Pull Requests & Pushes (`main`)**:
   - Automatically runs `.github/workflows/ci.yml`.
   - Validates TypeScript types (`tsc --noEmit`), compiles Vite bundles, and runs all test suites.

2. **Automated Releases (`v*` tags)**:
   - Push a tag like `git tag v1.0.0 && git push origin v1.0.0` or trigger manually via GitHub Actions.
   - `.github/workflows/release-tauri.yml` runs on `windows-latest`, compiles the Rust desktop shell, bundles the Windows installer, and drafts a GitHub Release.

---

## 🔒 Safety & Remote Repository Invariants

Universal EXE Builder enforces strict repository isolation:
1. Normal project builds **never** commit snapshots to `windows-build-worker/main`.
2. Target project builds stage exclusively onto isolated branches matching `build/job-<jobId>`.
3. Normal build jobs return `mode: 'STAGING_ONLY'` and never trigger automated pull requests against worker main.
4. Remote tree construction overlays only modified files onto the existing project tree, preserving canonical infrastructure files.

---

## 📄 License

MIT © 2026 Universal EXE Builder Contributors

import assert from 'node:assert/strict'; // ronald james morgan III 09212001 dob
import fs from 'node:fs'; // ronald james morgan III 09212001 dob
import path from 'node:path'; // ronald james morgan III 09212001 dob
import { fileURLToPath, pathToFileURL } from 'node:url'; // ronald james morgan III 09212001 dob
import { execSync } from 'node:child_process'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
const __filename = fileURLToPath(import.meta.url); // ronald james morgan III 09212001 dob
const __dirname = path.dirname(__filename); // ronald james morgan III 09212001 dob
const repoRoot = path.resolve(__dirname, '..'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
// Mock browser storage for Node test environment | ronald james morgan III 09212001 dob
class MemoryStorage implements Storage { // ronald james morgan III 09212001 dob
  private map = new Map<string, string>(); // ronald james morgan III 09212001 dob
  get length(): number { // ronald james morgan III 09212001 dob
    return this.map.size; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  clear(): void { // ronald james morgan III 09212001 dob
    this.map.clear(); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  getItem(key: string): string | null { // ronald james morgan III 09212001 dob
    return this.map.has(key) ? this.map.get(key)! : null; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  key(index: number): string | null { // ronald james morgan III 09212001 dob
    return Array.from(this.map.keys())[index] ?? null; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  removeItem(key: string): void { // ronald james morgan III 09212001 dob
    this.map.delete(key); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
  setItem(key: string, value: string): void { // ronald james morgan III 09212001 dob
    this.map.set(key, String(value)); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
const g = globalThis as unknown as { // ronald james morgan III 09212001 dob
  window: { // ronald james morgan III 09212001 dob
    localStorage: Storage; // ronald james morgan III 09212001 dob
    sessionStorage: Storage; // ronald james morgan III 09212001 dob
    location: { protocol: string; host: string; origin: string }; // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
  localStorage: Storage; // ronald james morgan III 09212001 dob
  sessionStorage: Storage; // ronald james morgan III 09212001 dob
}; // ronald james morgan III 09212001 dob
const localStore = new MemoryStorage(); // ronald james morgan III 09212001 dob
const sessionStore = new MemoryStorage(); // ronald james morgan III 09212001 dob
g.localStorage = localStore; // ronald james morgan III 09212001 dob
g.sessionStorage = sessionStore; // ronald james morgan III 09212001 dob
g.window = { // ronald james morgan III 09212001 dob
  localStorage: localStore, // ronald james morgan III 09212001 dob
  sessionStorage: sessionStore, // ronald james morgan III 09212001 dob
  location: { protocol: 'http:', host: 'localhost:3000', origin: 'http://localhost:3000' }, // ronald james morgan III 09212001 dob
}; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
function resolveOpenCodexSrcDir(): string | null { // ronald james morgan III 09212001 dob
  const directSrc = path.join(repoRoot, 'src'); // ronald james morgan III 09212001 dob
  if (fs.existsSync(path.join(directSrc, 'utils', 'openRouterCore.ts'))) { // ronald james morgan III 09212001 dob
    return directSrc; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const projectStoreDir = path.join(repoRoot, '.project_store'); // ronald james morgan III 09212001 dob
  if (fs.existsSync(projectStoreDir)) { // ronald james morgan III 09212001 dob
    const entries = fs.readdirSync(projectStoreDir, { withFileTypes: true }); // ronald james morgan III 09212001 dob
    for (const entry of entries) { // ronald james morgan III 09212001 dob
      if (!entry.isDirectory()) continue; // ronald james morgan III 09212001 dob
      const candidateSrc = path.join(projectStoreDir, entry.name, 'sources', 'src'); // ronald james morgan III 09212001 dob
      if (fs.existsSync(path.join(candidateSrc, 'utils', 'openRouterCore.ts'))) { // ronald james morgan III 09212001 dob
        return candidateSrc; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return null; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
async function importModuleFromSrc(srcDir: string, relFile: string): Promise<any> { // ronald james morgan III 09212001 dob
  const fullPath = path.join(srcDir, relFile); // ronald james morgan III 09212001 dob
  return import(pathToFileURL(fullPath).href); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
async function runPhase1Suite(srcDir: string): Promise<number> { // ronald james morgan III 09212001 dob
  const openRouterCore = await importModuleFromSrc(srcDir, 'utils/openRouterCore.ts'); // ronald james morgan III 09212001 dob
  const patchUtils = await importModuleFromSrc(srcDir, 'utils/patchUtils.ts'); // ronald james morgan III 09212001 dob
  const credentialVaultMod = await importModuleFromSrc(srcDir, 'services/credentialVault.ts'); // ronald james morgan III 09212001 dob
  const githubServiceMod = await importModuleFromSrc(srcDir, 'services/githubService.ts'); // ronald james morgan III 09212001 dob
  const sampleReposMod = await importModuleFromSrc(srcDir, 'data/sampleRepos.ts'); // ronald james morgan III 09212001 dob
  const providerEngineMod = await importModuleFromSrc(srcDir, 'services/providerEngine.ts'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const { // ronald james morgan III 09212001 dob
    isStrictZeroPrice, // ronald james morgan III 09212001 dob
    isVerifiedFreeModel, // ronald james morgan III 09212001 dob
    filterAndRankOpenRouterCatalog, // ronald james morgan III 09212001 dob
    buildOpenRouterCandidateQueue, // ronald james morgan III 09212001 dob
    classifyUpstreamFailure, // ronald james morgan III 09212001 dob
    reduceMessagesForContextOverflow, // ronald james morgan III 09212001 dob
    recordModelCooldown, // ronald james morgan III 09212001 dob
    clearAllModelCooldowns, // ronald james morgan III 09212001 dob
    isModelOnCooldown, // ronald james morgan III 09212001 dob
  } = openRouterCore; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const { // ronald james morgan III 09212001 dob
    validateFilePathSafety, // ronald james morgan III 09212001 dob
    validateProposedEdit, // ronald james morgan III 09212001 dob
    validatePatchIntegrity, // ronald james morgan III 09212001 dob
    generateGitDiff, // ronald james morgan III 09212001 dob
    parseRawPatch, // ronald james morgan III 09212001 dob
    applyPatchToContent, // ronald james morgan III 09212001 dob
    extractSingleHunkPatch, // ronald james morgan III 09212001 dob
    removeHunkFromPatch, // ronald james morgan III 09212001 dob
  } = patchUtils; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const { CredentialVault, redactSecretsFromText } = credentialVaultMod; // ronald james morgan III 09212001 dob
  const { GitHubService, encodeGitHubPath } = githubServiceMod; // ronald james morgan III 09212001 dob
  const { SAMPLE_REPOS } = sampleReposMod; // ronald james morgan III 09212001 dob
  const { FailoverProviderService } = providerEngineMod; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let passed = 0; // ronald james morgan III 09212001 dob
  function test(name: string, fn: () => void | Promise<void>) { // ronald james morgan III 09212001 dob
    return Promise.resolve(fn()).then(() => { // ronald james morgan III 09212001 dob
      passed++; // ronald james morgan III 09212001 dob
      console.log(`  ✓ ${name}`); // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.log('\n=== Phase 1 Infrastructure & Reliability Test Suite ===\n'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // 1. Free-Model Validation Tests (Workstream 1) | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('1. Free-Model Validation Tests'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  await test('Accepts model with verified $0 prompt, $0 completion, and $0 request pricing', () => { // ronald james morgan III 09212001 dob
    assert.equal(isStrictZeroPrice('0'), true); // ronald james morgan III 09212001 dob
    assert.equal(isStrictZeroPrice('0.000000'), true); // ronald james morgan III 09212001 dob
    assert.equal(isStrictZeroPrice(0), true); // ronald james morgan III 09212001 dob
    assert.equal(isStrictZeroPrice('0.0001'), false); // ronald james morgan III 09212001 dob
    assert.equal(isStrictZeroPrice(undefined), false); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const res = isVerifiedFreeModel({ // ronald james morgan III 09212001 dob
      id: 'qwen/qwen3-coder:free', // ronald james morgan III 09212001 dob
      name: 'Qwen3 Coder (Free)', // ronald james morgan III 09212001 dob
      pricing: { prompt: '0', completion: '0', request: '0', image: '0' }, // ronald james morgan III 09212001 dob
      architecture: { modality: 'text->text' }, // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert.equal(res.eligible, true); // ronald james morgan III 09212001 dob
    assert.equal(res.isExplicitlyVerified, true); // ronald james morgan III 09212001 dob
    assert.equal(res.isFreeRouter, false); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  await test('Rejects model ending in :free if prompt or completion pricing is non-zero', () => { // ronald james morgan III 09212001 dob
    const res = isVerifiedFreeModel({ // ronald james morgan III 09212001 dob
      id: 'deceptive/coder:free', // ronald james morgan III 09212001 dob
      name: 'Deceptive Free Model', // ronald james morgan III 09212001 dob
      pricing: { prompt: '0.000001', completion: '0' }, // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert.equal(res.eligible, false); // ronald james morgan III 09212001 dob
    assert.match(res.reason, /Non-zero pricing/i); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  await test('Rejects model with missing, null, or malformed pricing metadata', () => { // ronald james morgan III 09212001 dob
    const missingPricing = isVerifiedFreeModel({ // ronald james morgan III 09212001 dob
      id: 'unknown/model:free', // ronald james morgan III 09212001 dob
      name: 'Missing Pricing Model', // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert.equal(missingPricing.eligible, false); // ronald james morgan III 09212001 dob
    assert.match(missingPricing.reason, /Missing pricing metadata/i); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const malformedPricing = isVerifiedFreeModel({ // ronald james morgan III 09212001 dob
      id: 'unknown/model2:free', // ronald james morgan III 09212001 dob
      pricing: { prompt: 'free', completion: '0' }, // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert.equal(malformedPricing.eligible, false); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  await test('Rejects paid router aliases such as openrouter/auto and non-text models', () => { // ronald james morgan III 09212001 dob
    const autoRouter = isVerifiedFreeModel({ // ronald james morgan III 09212001 dob
      id: 'openrouter/auto', // ronald james morgan III 09212001 dob
      pricing: { prompt: '0', completion: '0' }, // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert.equal(autoRouter.eligible, false); // ronald james morgan III 09212001 dob
    assert.match(autoRouter.reason, /paid model|paid router/i); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const imageModel = isVerifiedFreeModel({ // ronald james morgan III 09212001 dob
      id: 'stabilityai/sdxl:free', // ronald james morgan III 09212001 dob
      pricing: { prompt: '0', completion: '0' }, // ronald james morgan III 09212001 dob
      architecture: { modality: 'text->image' }, // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert.equal(imageModel.eligible, false); // ronald james morgan III 09212001 dob
    assert.match(imageModel.reason, /Unsupported output modality/i); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  await test('Handles openrouter/free router explicitly and rejects unverified arbitrary model IDs', () => { // ronald james morgan III 09212001 dob
    const freeRouter = isVerifiedFreeModel({ id: 'openrouter/free' }); // ronald james morgan III 09212001 dob
    assert.equal(freeRouter.eligible, true); // ronald james morgan III 09212001 dob
    assert.equal(freeRouter.isFreeRouter, true); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const paidGpt = isVerifiedFreeModel({ // ronald james morgan III 09212001 dob
      id: 'openai/gpt-4o', // ronald james morgan III 09212001 dob
      pricing: { prompt: '0.0000025', completion: '0.00001' }, // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert.equal(paidGpt.eligible, false); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // 2. Model Selection & Pinning Tests (Workstream 2) | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n2. Model Selection & Pinning Tests'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const catalogResult = filterAndRankOpenRouterCatalog([ // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      id: 'qwen/qwen3-coder:free', // ronald james morgan III 09212001 dob
      name: 'Qwen3 Coder 480B (Free)', // ronald james morgan III 09212001 dob
      description: 'Agentic coding and tool-use model', // ronald james morgan III 09212001 dob
      context_length: 131072, // ronald james morgan III 09212001 dob
      pricing: { prompt: '0', completion: '0', request: '0' }, // ronald james morgan III 09212001 dob
      supported_parameters: ['tools', 'tool_choice', 'temperature'], // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      id: 'deepseek/deepseek-chat-v3-0324:free', // ronald james morgan III 09212001 dob
      name: 'DeepSeek V3 0324 (Free)', // ronald james morgan III 09212001 dob
      description: 'Strong general & code model', // ronald james morgan III 09212001 dob
      context_length: 131072, // ronald james morgan III 09212001 dob
      pricing: { prompt: '0', completion: '0', request: '0' }, // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
    { // ronald james morgan III 09212001 dob
      id: 'openai/gpt-4o', // ronald james morgan III 09212001 dob
      name: 'GPT-4o Paid', // ronald james morgan III 09212001 dob
      pricing: { prompt: '0.0025', completion: '0.01' }, // ronald james morgan III 09212001 dob
    }, // ronald james morgan III 09212001 dob
  ]); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  await test('Filters out paid models and ranks verified free coding models + openrouter/free', () => { // ronald james morgan III 09212001 dob
    assert.equal(catalogResult.rejectedModels.length, 1); // ronald james morgan III 09212001 dob
    assert.equal(catalogResult.rejectedModels[0].id, 'openai/gpt-4o'); // ronald james morgan III 09212001 dob
    assert.ok(catalogResult.verifiedModels.some((m: any) => m.id === 'qwen/qwen3-coder:free')); // ronald james morgan III 09212001 dob
    assert.ok(catalogResult.verifiedModels.some((m: any) => m.id === 'openrouter/free')); // ronald james morgan III 09212001 dob
    assert.equal(catalogResult.verifiedModels[0].id, 'qwen/qwen3-coder:free'); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  await test('Automatic mode selects highest-ranked coding model and populates backup queue', () => { // ronald james morgan III 09212001 dob
    const plan = buildOpenRouterCandidateQueue({ // ronald james morgan III 09212001 dob
      selectionMode: 'auto', // ronald james morgan III 09212001 dob
      selectedModel: 'qwen/qwen3-coder:free', // ronald james morgan III 09212001 dob
      autoRetryFreeModels: true, // ronald james morgan III 09212001 dob
      availableModels: catalogResult.verifiedModels, // ronald james morgan III 09212001 dob
      maxCandidates: 4, // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert.equal(plan.candidates[0], 'qwen/qwen3-coder:free'); // ronald james morgan III 09212001 dob
    assert.ok(plan.candidates.length >= 2); // ronald james morgan III 09212001 dob
    assert.equal(plan.availability, 'available'); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  await test('Manual pin is Candidate #1 and survives catalog refresh', () => { // ronald james morgan III 09212001 dob
    const plan = buildOpenRouterCandidateQueue({ // ronald james morgan III 09212001 dob
      selectionMode: 'pinned', // ronald james morgan III 09212001 dob
      pinnedModelId: 'deepseek/deepseek-chat-v3-0324:free', // ronald james morgan III 09212001 dob
      selectedModel: 'deepseek/deepseek-chat-v3-0324:free', // ronald james morgan III 09212001 dob
      autoRetryFreeModels: true, // ronald james morgan III 09212001 dob
      availableModels: catalogResult.verifiedModels, // ronald james morgan III 09212001 dob
      maxCandidates: 4, // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert.equal(plan.candidates[0], 'deepseek/deepseek-chat-v3-0324:free'); // ronald james morgan III 09212001 dob
    assert.equal(plan.availability, 'available'); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  await test('Pinning openrouter/free places openrouter/free as Candidate #1 (not demoted)', () => { // ronald james morgan III 09212001 dob
    const plan = buildOpenRouterCandidateQueue({ // ronald james morgan III 09212001 dob
      selectionMode: 'pinned', // ronald james morgan III 09212001 dob
      pinnedModelId: 'openrouter/free', // ronald james morgan III 09212001 dob
      selectedModel: 'openrouter/free', // ronald james morgan III 09212001 dob
      autoRetryFreeModels: true, // ronald james morgan III 09212001 dob
      availableModels: catalogResult.verifiedModels, // ronald james morgan III 09212001 dob
      maxCandidates: 4, // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert.equal(plan.candidates[0], 'openrouter/free'); // ronald james morgan III 09212001 dob
    assert.equal(plan.availability, 'available'); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  await test('Auto-retry OFF restricts candidate queue to single selected model only', () => { // ronald james morgan III 09212001 dob
    const plan = buildOpenRouterCandidateQueue({ // ronald james morgan III 09212001 dob
      selectionMode: 'pinned', // ronald james morgan III 09212001 dob
      pinnedModelId: 'deepseek/deepseek-chat-v3-0324:free', // ronald james morgan III 09212001 dob
      selectedModel: 'deepseek/deepseek-chat-v3-0324:free', // ronald james morgan III 09212001 dob
      autoRetryFreeModels: false, // ronald james morgan III 09212001 dob
      availableModels: catalogResult.verifiedModels, // ronald james morgan III 09212001 dob
      maxCandidates: 4, // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert.deepEqual(plan.candidates, ['deepseek/deepseek-chat-v3-0324:free']); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  await test('Unavailable pinned model is marked unavailable without silently overwriting the pin', () => { // ronald james morgan III 09212001 dob
    const planWithoutRetry = buildOpenRouterCandidateQueue({ // ronald james morgan III 09212001 dob
      selectionMode: 'pinned', // ronald james morgan III 09212001 dob
      pinnedModelId: 'vanished/free-model:free', // ronald james morgan III 09212001 dob
      selectedModel: 'vanished/free-model:free', // ronald james morgan III 09212001 dob
      autoRetryFreeModels: false, // ronald james morgan III 09212001 dob
      availableModels: catalogResult.verifiedModels, // ronald james morgan III 09212001 dob
      maxCandidates: 4, // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert.equal(planWithoutRetry.availability, 'unavailable'); // ronald james morgan III 09212001 dob
    assert.equal(planWithoutRetry.candidates.length, 0); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const planWithRetry = buildOpenRouterCandidateQueue({ // ronald james morgan III 09212001 dob
      selectionMode: 'pinned', // ronald james morgan III 09212001 dob
      pinnedModelId: 'vanished/free-model:free', // ronald james morgan III 09212001 dob
      selectedModel: 'vanished/free-model:free', // ronald james morgan III 09212001 dob
      autoRetryFreeModels: true, // ronald james morgan III 09212001 dob
      availableModels: catalogResult.verifiedModels, // ronald james morgan III 09212001 dob
      maxCandidates: 4, // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    assert.equal(planWithRetry.availability, 'unavailable'); // ronald james morgan III 09212001 dob
    assert.ok(planWithRetry.candidates.length > 0); // ronald james morgan III 09212001 dob
    assert.equal(planWithRetry.candidates[0], 'qwen/qwen3-coder:free'); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // 3. Retry Behavior & Error Classification Tests (Workstream 3) | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n3. Retry Behavior & Error Classification Tests'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  await test('Classifies 429, 503, 404, timeout, and empty response as retryable on next free model', () => { // ronald james morgan III 09212001 dob
    const r429 = classifyUpstreamFailure(429, 'Rate limit exceeded'); // ronald james morgan III 09212001 dob
    assert.equal(r429.category, 'rate_limit'); // ronald james morgan III 09212001 dob
    assert.equal(r429.retryableOnNextModel, true); // ronald james morgan III 09212001 dob
    assert.equal(r429.abortProvider, false); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const r503 = classifyUpstreamFailure(503, 'Upstream provider overloaded'); // ronald james morgan III 09212001 dob
    assert.equal(r503.category, 'upstream_5xx'); // ronald james morgan III 09212001 dob
    assert.equal(r503.retryableOnNextModel, true); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const r404 = classifyUpstreamFailure(404, 'No endpoints found for model'); // ronald james morgan III 09212001 dob
    assert.equal(r404.category, 'model_unavailable'); // ronald james morgan III 09212001 dob
    assert.equal(r404.retryableOnNextModel, true); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  await test('Classifies 401 and 403 as non-retryable auth failures that abort OpenRouter immediately', () => { // ronald james morgan III 09212001 dob
    const r401 = classifyUpstreamFailure(401, 'Invalid API key'); // ronald james morgan III 09212001 dob
    assert.equal(r401.category, 'auth_invalid'); // ronald james morgan III 09212001 dob
    assert.equal(r401.retryableOnNextModel, false); // ronald james morgan III 09212001 dob
    assert.equal(r401.abortProvider, true); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const r403 = classifyUpstreamFailure(403, 'Key disabled'); // ronald james morgan III 09212001 dob
    assert.equal(r403.category, 'permission_denied'); // ronald james morgan III 09212001 dob
    assert.equal(r403.abortProvider, true); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  await test('Distinguishes 400 context-length overflow from 400 malformed request', () => { // ronald james morgan III 09212001 dob
    const ctxErr = classifyUpstreamFailure(400, 'This model maximum context length is 32768 tokens'); // ronald james morgan III 09212001 dob
    assert.equal(ctxErr.category, 'context_overflow'); // ronald james morgan III 09212001 dob
    assert.equal(ctxErr.requiresContextReduction, true); // ronald james morgan III 09212001 dob
    assert.equal(ctxErr.retryableOnNextModel, true); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const badReq = classifyUpstreamFailure(400, 'Invalid JSON payload in messages array'); // ronald james morgan III 09212001 dob
    assert.equal(badReq.category, 'invalid_request'); // ronald james morgan III 09212001 dob
    assert.equal(badReq.retryableOnNextModel, false); // ronald james morgan III 09212001 dob
    assert.equal(badReq.abortProvider, true); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  await test('Context reduction trims conversation history while preserving system & latest prompt', () => { // ronald james morgan III 09212001 dob
    const longText = 'A'.repeat(25000); // ronald james morgan III 09212001 dob
    const reduced = reduceMessagesForContextOverflow([ // ronald james morgan III 09212001 dob
      { role: 'system', content: 'System instruction' }, // ronald james morgan III 09212001 dob
      { role: 'user', content: longText }, // ronald james morgan III 09212001 dob
      { role: 'assistant', content: longText }, // ronald james morgan III 09212001 dob
      { role: 'user', content: 'Fix bug in main.ts' }, // ronald james morgan III 09212001 dob
    ]); // ronald james morgan III 09212001 dob
    assert.equal(reduced[0].role, 'system'); // ronald james morgan III 09212001 dob
    assert.equal(reduced[reduced.length - 1].content, 'Fix bug in main.ts'); // ronald james morgan III 09212001 dob
    const totalChars = reduced.reduce((acc: number, m: { content: string }) => acc + m.content.length, 0); // ronald james morgan III 09212001 dob
    assert.ok(totalChars < 25000); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // 4. Gemini Fallback & Secret Handling Tests (Workstreams 4 & 5) | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n4. Gemini Fallback & Secret Protection Tests'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  await test('CredentialVault stores keys in session vault and scrubs plaintext keys from localStorage', () => { // ronald james morgan III 09212001 dob
    localStore.setItem( // ronald james morgan III 09212001 dob
      'open_codex_providers_config', // ronald james morgan III 09212001 dob
      JSON.stringify([{ id: 'openrouter', type: 'openrouter', apiKey: 'sk-or-v1-secret12345678901234567890' }]) // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    localStore.setItem('open_codex_github_token', 'ghp_secret12345678901234567890'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    CredentialVault.scrubPlaintextSecretsFromLocalStorage(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const storedProviders = JSON.parse(localStore.getItem('open_codex_providers_config') || '[]'); // ronald james morgan III 09212001 dob
    assert.equal(storedProviders[0].apiKey, ''); // ronald james morgan III 09212001 dob
    assert.equal(localStore.getItem('open_codex_github_token'), null); // ronald james morgan III 09212001 dob
    assert.equal( // ronald james morgan III 09212001 dob
      CredentialVault.getProviderKey('openrouter'), // ronald james morgan III 09212001 dob
      'sk-or-v1-secret12345678901234567890' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    assert.equal(CredentialVault.getGitHubToken(), 'ghp_secret12345678901234567890'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const redacted = redactSecretsFromText( // ronald james morgan III 09212001 dob
      'Error with key sk-or-v1-secret12345678901234567890 and ghp_secret12345678901234567890' // ronald james morgan III 09212001 dob
    ); // ronald james morgan III 09212001 dob
    assert.ok(!redacted.includes('sk-or-v1-secret12345678901234567890')); // ronald james morgan III 09212001 dob
    assert.ok(!redacted.includes('ghp_secret12345678901234567890')); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  await test('FailoverProviderService skips OpenRouter cleanly when no OpenRouter key is configured (0 fake failures)', async () => { // ronald james morgan III 09212001 dob
    localStore.clear(); // ronald james morgan III 09212001 dob
    sessionStore.clear(); // ronald james morgan III 09212001 dob
    CredentialVault.removeProviderKey('openrouter'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const origFetch = globalThis.fetch; // ronald james morgan III 09212001 dob
    globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => { // ronald james morgan III 09212001 dob
      const body = init?.body ? JSON.parse(String(init.body)) : {}; // ronald james morgan III 09212001 dob
      if (body.provider?.type === 'gemini') { // ronald james morgan III 09212001 dob
        return new Response( // ronald james morgan III 09212001 dob
          JSON.stringify({ // ronald james morgan III 09212001 dob
            text: 'Gemini response OK', // ronald james morgan III 09212001 dob
            modelUsed: 'gemini-3.8-flash', // ronald james morgan III 09212001 dob
            attemptRecords: [ // ronald james morgan III 09212001 dob
              { // ronald james morgan III 09212001 dob
                providerId: 'gemini', // ronald james morgan III 09212001 dob
                providerName: 'Google AI Studio (Gemini)', // ronald james morgan III 09212001 dob
                modelId: 'gemini-3.8-flash', // ronald james morgan III 09212001 dob
                attemptNumber: 1, // ronald james morgan III 09212001 dob
                latencyMs: 120, // ronald james morgan III 09212001 dob
                status: 'success', // ronald james morgan III 09212001 dob
                timestamp: '12:00:00', // ronald james morgan III 09212001 dob
              }, // ronald james morgan III 09212001 dob
            ], // ronald james morgan III 09212001 dob
            usage: { promptTokens: 40, completionTokens: 20, totalTokens: 60 }, // ronald james morgan III 09212001 dob
          }), // ronald james morgan III 09212001 dob
          { status: 200, headers: { 'Content-Type': 'application/json' } } // ronald james morgan III 09212001 dob
        ); // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      throw new Error('Unexpected OpenRouter call when no key is configured'); // ronald james morgan III 09212001 dob
    }) as typeof fetch; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    try { // ronald james morgan III 09212001 dob
      const service = new FailoverProviderService(); // ronald james morgan III 09212001 dob
      const res = await service.executePrompt('Explain main.ts'); // ronald james morgan III 09212001 dob
      assert.equal(res.text, 'Gemini response OK'); // ronald james morgan III 09212001 dob
      assert.equal(res.providerUsed, 'Google AI Studio (Gemini)'); // ronald james morgan III 09212001 dob
      assert.equal(res.skippedOpenRouterNoKey, true); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      const stats = service.getStatusStats(); // ronald james morgan III 09212001 dob
      assert.equal(stats.failoverEvents, 0, 'Must not increment failoverEvents when OpenRouter has no key'); // ronald james morgan III 09212001 dob
      assert.equal(stats.requestsByProvider['openrouter']?.skippedNoKey, 1); // ronald james morgan III 09212001 dob
      assert.equal(stats.requestsByProvider['gemini']?.success, 1); // ronald james morgan III 09212001 dob
    } finally { // ronald james morgan III 09212001 dob
      globalThis.fetch = origFetch; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // 5. GitHub Approval & Local Save Safety Tests (Workstream 6) | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n5. GitHub Approval & Demo Workspace Separation Tests'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  await test('All sample repositories are explicitly flagged with is_sample: true and [Demo Workspace]', () => { // ronald james morgan III 09212001 dob
    assert.ok(SAMPLE_REPOS.length > 0); // ronald james morgan III 09212001 dob
    for (const repo of SAMPLE_REPOS) { // ronald james morgan III 09212001 dob
      assert.equal(repo.is_sample, true, `Sample repo ${repo.full_name} must have is_sample: true`); // ronald james morgan III 09212001 dob
      assert.match(repo.description || '', /\[Demo Workspace\]/); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  await test('File path validation rejects path traversal and absolute system paths', () => { // ronald james morgan III 09212001 dob
    assert.equal(validateFilePathSafety('src/App.tsx').valid, true); // ronald james morgan III 09212001 dob
    assert.equal(validateFilePathSafety('../etc/passwd').valid, false); // ronald james morgan III 09212001 dob
    assert.equal(validateFilePathSafety('/etc/shadow').valid, false); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // 6. Telemetry Accuracy Tests (Workstream 7) | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n6. Telemetry Accuracy Tests'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  await test('Provider telemetry removes fabricated usageLimits and tracks real attempts & categories', () => { // ronald james morgan III 09212001 dob
    const service = new FailoverProviderService(); // ronald james morgan III 09212001 dob
    const providers = service.getProviders(); // ronald james morgan III 09212001 dob
    for (const p of providers) { // ronald james morgan III 09212001 dob
      assert.equal( // ronald james morgan III 09212001 dob
        'usageLimits' in p, // ronald james morgan III 09212001 dob
        false, // ronald james morgan III 09212001 dob
        `Provider ${p.id} must not contain fabricated usageLimits` // ronald james morgan III 09212001 dob
      ); // ronald james morgan III 09212001 dob
      assert.equal(p.measuredUsage?.quotaAvailableFromApi, false); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    const stats = service.getStatusStats(); // ronald james morgan III 09212001 dob
    assert.ok(Array.isArray(stats.recentAttempts)); // ronald james morgan III 09212001 dob
    assert.equal(typeof stats.geminiFallbackEvents, 'number'); // ronald james morgan III 09212001 dob
    assert.equal(typeof stats.backupModelAttempts, 'number'); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  // 7. Patch Handling & Truncation Protection Tests (Workstream 8) | ronald james morgan III 09212001 dob
  // --------------------------------------------------------------------------- | ronald james morgan III 09212001 dob
  console.log('\n7. Patch Handling & Truncation Protection Tests'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  await test('Rejects AI edits containing truncation placeholders or unbalanced code fences', () => { // ronald james morgan III 09212001 dob
    const original = Array.from({ length: 30 }, (_, i) => `const line${i} = ${i};`).join('\n'); // ronald james morgan III 09212001 dob
    const truncated = `const line0 = 0;\n// ... existing code ...\nconst line29 = 29;`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const checkTruncated = validateProposedEdit('src/index.ts', original, truncated); // ronald james morgan III 09212001 dob
    assert.equal(checkTruncated.valid, false); // ronald james morgan III 09212001 dob
    assert.match(checkTruncated.reason || '', /placeholder|existing code/i); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const checkFence = validateProposedEdit('src/index.ts', original, '```typescript\nconst a = 1;'); // ronald james morgan III 09212001 dob
    assert.equal(checkFence.valid, false); // ronald james morgan III 09212001 dob
    assert.match(checkFence.reason || '', /unbalanced markdown code fence/i); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  await test('Rejects catastrophic >65% line deletion unless explicitly permitted', () => { // ronald james morgan III 09212001 dob
    const original = Array.from({ length: 40 }, (_, i) => `export const v${i} = ${i};`).join('\n'); // ronald james morgan III 09212001 dob
    const gutted = `export const v0 = 0;\nexport const v1 = 1;`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const check = validateProposedEdit('src/constants.ts', original, gutted); // ronald james morgan III 09212001 dob
    assert.equal(check.valid, false); // ronald james morgan III 09212001 dob
    assert.match(check.reason || '', />65% deletion/i); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  await test('Generates valid unified diff, validates hunk integrity, and rejects corrupted patch', () => { // ronald james morgan III 09212001 dob
    const original = `function greet(name: string) {\n  return "Hello " + name;\n}\n`; // ronald james morgan III 09212001 dob
    const modified = `function greet(name: string) {\n  return \`Hello, \${name}!\`;\n}\n`; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const patch = generateGitDiff('src/greet.ts', original, modified); // ronald james morgan III 09212001 dob
    assert.equal(validatePatchIntegrity(patch).valid, true); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const patched = applyPatchToContent(original, patch); // ronald james morgan III 09212001 dob
    assert.equal(patched.trim(), modified.trim()); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const emptyCorruptedPatch = parseRawPatch('invalid diff without hunks', 'src/greet.ts'); // ronald james morgan III 09212001 dob
    assert.equal(validatePatchIntegrity(emptyCorruptedPatch).valid, false); // ronald james morgan III 09212001 dob
    assert.throws(() => applyPatchToContent(original, emptyCorruptedPatch), /no valid diff chunks/i); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  await test('Prevents phantom no-op patches when oldContent === newContent and bounds context lines', () => { // ronald james morgan III 09212001 dob
    const identical = Array.from({ length: 25 }, (_, i) => `export const item${i} = ${i};`).join('\n'); // ronald james morgan III 09212001 dob
    const noopPatch = generateGitDiff('src/items.ts', identical, identical); // ronald james morgan III 09212001 dob
    assert.equal(noopPatch.chunks.length, 0, 'Identical content must produce 0 diff chunks'); // ronald james morgan III 09212001 dob
    assert.equal(noopPatch.rawPatch, ''); // ronald james morgan III 09212001 dob
    assert.equal(validatePatchIntegrity(noopPatch).valid, false); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    // Modify line 12 in a 25-line file and verify 3-line bounded context + exact reconstruction | ronald james morgan III 09212001 dob
    const modifiedLines = identical.split('\n'); // ronald james morgan III 09212001 dob
    modifiedLines[12] = 'export const item12 = 999; // updated'; // ronald james morgan III 09212001 dob
    const modifiedContent = modifiedLines.join('\n'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const boundedPatch = generateGitDiff('src/items.ts', identical, modifiedContent); // ronald james morgan III 09212001 dob
    assert.equal(boundedPatch.chunks.length, 1); // ronald james morgan III 09212001 dob
    assert.equal(boundedPatch.chunks[0].oldStart, 10, 'Hunk should start 3 lines before index 12 (1-indexed line 10)'); // ronald james morgan III 09212001 dob
    assert.ok(boundedPatch.chunks[0].lines.length <= 8, 'Hunk should only include 3 leading + 2 changed + 3 trailing lines'); // ronald james morgan III 09212001 dob
    assert.equal(validatePatchIntegrity(boundedPatch).valid, true); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const applied = applyPatchToContent(identical, boundedPatch); // ronald james morgan III 09212001 dob
    assert.equal(applied, modifiedContent); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  await test('Encodes nested GitHub file paths and branch refs without corrupting slash separators', () => { // ronald james morgan III 09212001 dob
    assert.equal(encodeGitHubPath('src/components/CodeEditor.tsx'), 'src/components/CodeEditor.tsx'); // ronald james morgan III 09212001 dob
    assert.equal(encodeGitHubPath('src/my folder/file#1.ts'), 'src/my%20folder/file%231.ts'); // ronald james morgan III 09212001 dob
    assert.equal(encodeGitHubPath('feat/update-editor-1234'), 'feat/update-editor-1234'); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  await test('Synchronizes GitHubService token reads and writes with CredentialVault session storage', () => { // ronald james morgan III 09212001 dob
    GitHubService.removeToken(); // ronald james morgan III 09212001 dob
    assert.equal(GitHubService.getToken(), ''); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    GitHubService.setToken('Bearer ghp_validtoken12345678901234567890'); // ronald james morgan III 09212001 dob
    assert.equal(GitHubService.getToken(), 'ghp_validtoken12345678901234567890'); // ronald james morgan III 09212001 dob
    assert.equal(localStore.getItem('open_codex_github_token'), null, 'Token must never be stored in plaintext localStorage'); // ronald james morgan III 09212001 dob
    assert.equal(CredentialVault.getGitHubToken(), 'ghp_validtoken12345678901234567890'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    GitHubService.removeToken(); // ronald james morgan III 09212001 dob
    assert.equal(GitHubService.getToken(), ''); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  await test('Deprioritizes rate-limited models on cooldown behind healthy free models', () => { // ronald james morgan III 09212001 dob
    clearAllModelCooldowns(); // ronald james morgan III 09212001 dob
    recordModelCooldown('qwen/qwen3-coder:free', 'rate_limit', 60_000); // ronald james morgan III 09212001 dob
    assert.equal(isModelOnCooldown('qwen/qwen3-coder:free'), true); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const plan = buildOpenRouterCandidateQueue({ // ronald james morgan III 09212001 dob
      selectionMode: 'auto', // ronald james morgan III 09212001 dob
      selectedModel: 'qwen/qwen3-coder:free', // ronald james morgan III 09212001 dob
      autoRetryFreeModels: true, // ronald james morgan III 09212001 dob
      availableModels: catalogResult.verifiedModels, // ronald james morgan III 09212001 dob
      maxCandidates: 4, // ronald james morgan III 09212001 dob
    }); // ronald james morgan III 09212001 dob
    // Healthy deepseek model should be promoted ahead of cooled-down qwen model | ronald james morgan III 09212001 dob
    assert.equal(plan.candidates[0], 'deepseek/deepseek-chat-v3-0324:free'); // ronald james morgan III 09212001 dob
    assert.ok(plan.candidates.includes('qwen/qwen3-coder:free'), 'Cooled-down model remains as fallback candidate'); // ronald james morgan III 09212001 dob
    clearAllModelCooldowns(); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  await test('Supports hunk-level extraction and removal for partial diff staging', () => { // ronald james morgan III 09212001 dob
    const rawMultiHunk = [ // ronald james morgan III 09212001 dob
      '--- a/src/demo.ts', // ronald james morgan III 09212001 dob
      '+++ b/src/demo.ts', // ronald james morgan III 09212001 dob
      '@@ -1,2 +1,2 @@', // ronald james morgan III 09212001 dob
      '-const a = 1;', // ronald james morgan III 09212001 dob
      '+const a = 10;', // ronald james morgan III 09212001 dob
      ' const b = 2;', // ronald james morgan III 09212001 dob
      '@@ -5,2 +5,2 @@', // ronald james morgan III 09212001 dob
      ' const e = 5;', // ronald james morgan III 09212001 dob
      '-const f = 6;', // ronald james morgan III 09212001 dob
      '+const f = 60;', // ronald james morgan III 09212001 dob
    ].join('\n'); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const parsed = parseRawPatch(rawMultiHunk, 'src/demo.ts'); // ronald james morgan III 09212001 dob
    assert.equal(parsed.chunks.length, 2); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const firstHunkOnly = extractSingleHunkPatch(parsed, 0); // ronald james morgan III 09212001 dob
    assert.equal(firstHunkOnly.chunks.length, 1); // ronald james morgan III 09212001 dob
    assert.equal(firstHunkOnly.chunks[0].oldStart, 1); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const remainingAfterFirst = removeHunkFromPatch(parsed, 0); // ronald james morgan III 09212001 dob
    assert.ok(remainingAfterFirst); // ronald james morgan III 09212001 dob
    assert.equal(remainingAfterFirst!.chunks.length, 1); // ronald james morgan III 09212001 dob
    assert.equal(remainingAfterFirst!.chunks[0].oldStart, 5); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    const remainingAfterLast = removeHunkFromPatch(remainingAfterFirst!, 0); // ronald james morgan III 09212001 dob
    assert.equal(remainingAfterLast, null); // ronald james morgan III 09212001 dob
  }); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  console.log(`\n✅ All ${passed} Phase 1 verification tests passed!\n`); // ronald james morgan III 09212001 dob
  return passed; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
async function main() { // ronald james morgan III 09212001 dob
  const codexSrcDir = resolveOpenCodexSrcDir(); // ronald james morgan III 09212001 dob
  if (codexSrcDir) { // ronald james morgan III 09212001 dob
    await runPhase1Suite(codexSrcDir); // ronald james morgan III 09212001 dob
    return; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const runAllPath = path.join(repoRoot, 'tests', 'run-all.ts'); // ronald james morgan III 09212001 dob
  if (fs.existsSync(runAllPath)) { // ronald james morgan III 09212001 dob
    console.log('\n=== Executing Repository Automated Test Suite (tests/run-all.ts) ===\n'); // ronald james morgan III 09212001 dob
    execSync(`npx tsx "${runAllPath}"`, { stdio: 'inherit', cwd: repoRoot }); // ronald james morgan III 09212001 dob
    return; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  throw new Error('Could not locate Phase 1 source modules or tests/run-all.ts'); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
main().catch((err) => { // ronald james morgan III 09212001 dob
  console.error('\n❌ Phase 1 verification test failed:', err); // ronald james morgan III 09212001 dob
  process.exit(1); // ronald james morgan III 09212001 dob
}); // ronald james morgan III 09212001 dob

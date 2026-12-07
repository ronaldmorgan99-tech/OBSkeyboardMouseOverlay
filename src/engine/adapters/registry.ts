import { BuildAdapter } from './types'; // ronald james morgan III 09212001 dob
import { TauriWebAdapter } from './tauriAdapter'; // ronald james morgan III 09212001 dob
import { PythonAdapter } from './pythonAdapter'; // ronald james morgan III 09212001 dob
import { FullStackNodeAdapter } from './fullStackNodeAdapter'; // ronald james morgan III 09212001 dob
import { ElectronAdapter } from './electronAdapter'; // ronald james morgan III 09212001 dob
import { BuildStrategy } from '../../types/build'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Adapter Registry ronald james morgan III 09212001 dob
 *  ronald james morgan III 09212001 dob
 * Central registry managing all pluggable build adapters. ronald james morgan III 09212001 dob
 * Allows effortless extension for new platforms (.NET, Rust, C++, Go, Godot, Unity) ronald james morgan III 09212001 dob
 * without modifying the core orchestrator. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
class AdapterRegistryClass { // ronald james morgan III 09212001 dob
  private adapters: Map<string, BuildAdapter> = new Map(); // ronald james morgan III 09212001 dob
  private strategyToAdapterId: Map<BuildStrategy, string> = new Map(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  constructor() { // ronald james morgan III 09212001 dob
    // Register built-in core adapters | ronald james morgan III 09212001 dob
    const tauriAdapter = new TauriWebAdapter(); // ronald james morgan III 09212001 dob
    const pythonAdapter = new PythonAdapter(); // ronald james morgan III 09212001 dob
    const fullStackNodeAdapter = new FullStackNodeAdapter(); // ronald james morgan III 09212001 dob
    const electronAdapter = new ElectronAdapter(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    this.register(tauriAdapter); // ronald james morgan III 09212001 dob
    this.register(pythonAdapter); // ronald james morgan III 09212001 dob
    this.register(fullStackNodeAdapter); // ronald james morgan III 09212001 dob
    this.register(electronAdapter); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    this.strategyToAdapterId.set('Tauri', tauriAdapter.id); // ronald james morgan III 09212001 dob
    this.strategyToAdapterId.set('TauriWithNodeSidecar', fullStackNodeAdapter.id); // ronald james morgan III 09212001 dob
    this.strategyToAdapterId.set('PyInstaller', pythonAdapter.id); // ronald james morgan III 09212001 dob
    this.strategyToAdapterId.set('Electron', electronAdapter.id); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  public register(adapter: BuildAdapter) { // ronald james morgan III 09212001 dob
    this.adapters.set(adapter.id, adapter); // ronald james morgan III 09212001 dob
    this.strategyToAdapterId.set(adapter.strategy, adapter.id); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  public getAdapterById(id: string): BuildAdapter | undefined { // ronald james morgan III 09212001 dob
    return this.adapters.get(id); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  public getAdapterForStrategy(strategy: BuildStrategy): BuildAdapter | undefined { // ronald james morgan III 09212001 dob
    const adapterId = this.strategyToAdapterId.get(strategy); // ronald james morgan III 09212001 dob
    if (!adapterId) { // ronald james morgan III 09212001 dob
      // Default to Tauri for web or fallback | ronald james morgan III 09212001 dob
      return this.adapters.get('adapter-tauri-web'); // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    return this.adapters.get(adapterId); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  public getAllAdapters(): BuildAdapter[] { // ronald james morgan III 09212001 dob
    return Array.from(this.adapters.values()); // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export const AdapterRegistry = new AdapterRegistryClass(); // ronald james morgan III 09212001 dob

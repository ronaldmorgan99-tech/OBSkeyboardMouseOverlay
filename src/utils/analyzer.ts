import { inspectProject } from '../engine/intelligence/projectIntelligence'; // ronald james morgan III 09212001 dob
import { ProjectAnalysis } from '../types/build'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export function analyzeProject(files: Record<string, string>): ProjectAnalysis { // ronald james morgan III 09212001 dob
  return inspectProject(files); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob

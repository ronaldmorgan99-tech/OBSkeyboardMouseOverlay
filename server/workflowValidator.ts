import YAML from 'yaml'; // ronald james morgan III 09212001 dob
import fs from 'fs'; // ronald james morgan III 09212001 dob
import path from 'path'; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface WorkflowValidationResult { // ronald james morgan III 09212001 dob
  valid: boolean; // ronald james morgan III 09212001 dob
  error?: string; // ronald james morgan III 09212001 dob
  line?: number; // ronald james morgan III 09212001 dob
  column?: number; // ronald james morgan III 09212001 dob
  parsedDoc?: any; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
export interface PowerShellSyntaxValidationResult { // ronald james morgan III 09212001 dob
  valid: boolean; // ronald james morgan III 09212001 dob
  error?: string; // ronald james morgan III 09212001 dob
  line?: number; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Validates PowerShell script blocks extracted from GitHub Actions workflow steps. ronald james morgan III 09212001 dob
 * Detects invalid syntax like '$if (', '$($if', unbalanced brackets/parentheses/quotes, and illegal constructs. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function validatePowerShellScript(script: string, stepName: string = 'unnamed'): PowerShellSyntaxValidationResult { // ronald james morgan III 09212001 dob
  if (!script || typeof script !== 'string') return { valid: true }; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 1. Check for invalid $if (, $foreach (, $switch (, $while (, $elseif (, $else ( | ronald james morgan III 09212001 dob
  const invalidKeywordVarMatch = script.match(/\$(?:if|elseif|else|foreach|while|switch)\s*\(/i); // ronald james morgan III 09212001 dob
  if (invalidKeywordVarMatch) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      error: `PowerShell syntax error in step "${stepName}": Invalid keyword construct "${invalidKeywordVarMatch[0]}". Keywords cannot be prefixed with '$' (e.g. evaluate into an intermediate variable '$val = if (...) { ... }' instead of '$($if (...))').` // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 2. Check for nested $($if or $(if | ronald james morgan III 09212001 dob
  const inlineIfSubexp = script.match(/\$\(\s*\$?if\b/i); // ronald james morgan III 09212001 dob
  if (inlineIfSubexp) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      error: `PowerShell syntax error in step "${stepName}": Invalid inline expression "${inlineIfSubexp[0]}". Control statements must be evaluated in separate variable assignments.` // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 3. Check for illegal -notmatch / -match patterns with unescaped trailing backslashes like "\.git\" | ronald james morgan III 09212001 dob
  const illegalRegexMatch = script.match(/-notmatch\s+["'](\\.git\\|\\raw_extracted\\)["']/); // ronald james morgan III 09212001 dob
  if (illegalRegexMatch) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      error: `PowerShell regex error in step "${stepName}": Illegal regex pattern ${illegalRegexMatch[0]} has trailing unescaped backslash.` // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 4. Check for invalid C-style comparison operators (==, !=, <=, >=) in conditions | ronald james morgan III 09212001 dob
  const cStyleOpMatch = script.match(/(?:if|while|elseif)\s*\([^)]*?(\$[a-zA-Z0-9_.]+\s*(?:==|!=|<=|>=)\s*[^)\r\n]+)/); // ronald james morgan III 09212001 dob
  if (cStyleOpMatch) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      error: `PowerShell syntax error in step "${stepName}": Invalid C-style comparison operator in "${cStyleOpMatch[1].trim()}". PowerShell requires -eq, -ne, -le, -ge, -lt, or -gt.` // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 5. Check for invalid angle comparison operators in conditions (e.g. $score > $bestScore or $score < 10) | ronald james morgan III 09212001 dob
  // In PowerShell, '>' is output redirection, which causes "Unexpected token '-and' in expression or statement" | ronald james morgan III 09212001 dob
  const angleComparisonMatch = script.match(/(?:if|while|elseif)\s*\([^)]*?(\$[a-zA-Z0-9_.]+\s*[<>]\s*(?:\$[a-zA-Z0-9_.]+|\d+)[^)\r\n]*)/); // ronald james morgan III 09212001 dob
  if (angleComparisonMatch) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      error: `PowerShell syntax error in step "${stepName}": Invalid comparison operator in "${angleComparisonMatch[1].trim()}". In PowerShell, '>' is output redirection. Use -gt or -lt for comparisons (e.g. '(($a -gt $b))').` // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 6. Check for invalid empty string arguments in .TrimStart() or .TrimEnd() | ronald james morgan III 09212001 dob
  // Passing "" or '' to TrimStart/TrimEnd in PowerShell results in: | ronald james morgan III 09212001 dob
  // Cannot convert argument "trimChars", with value: "", for "TrimStart" to type "System.Char" | ronald james morgan III 09212001 dob
  const trimMatches = script.matchAll(/\.(?:TrimStart|TrimEnd)\s*\(([^)]*)\)/gi); // ronald james morgan III 09212001 dob
  for (const m of trimMatches) { // ronald james morgan III 09212001 dob
    const rawArgs = m[1]; // ronald james morgan III 09212001 dob
    const args = rawArgs.split(',').map(a => a.trim()); // ronald james morgan III 09212001 dob
    for (const arg of args) { // ronald james morgan III 09212001 dob
      if (arg === "''" || arg === '""') { // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          valid: false, // ronald james morgan III 09212001 dob
          error: `PowerShell argument error in step "${stepName}": Invalid empty string passed to "${m[0]}". TrimStart and TrimEnd require non-empty character arguments (e.g. .TrimStart([char]'\\', [char]'/') or .TrimStart('\\', '/')). Passing an empty string causes "Cannot convert argument 'trimChars', with value: '', for 'TrimStart' to type 'System.Char'".` // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 7. Reject raw GitHub Actions ${{ ... }} template interpolation inside PowerShell scripts | ronald james morgan III 09212001 dob
  const rawTemplateMatch = script.match(/\$\{\{[\s\S]*?\}\}/); // ronald james morgan III 09212001 dob
  if (rawTemplateMatch) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      error: `PowerShell syntax/security error in step "${stepName}": Direct GitHub Actions template interpolation "${rawTemplateMatch[0]}" is forbidden inside PowerShell scripts (triggers OpenBraceNeedsToBeBackTickedInVariableName in PowerShell AST parser and risks script injection). Bind GitHub expressions via job/step env variables ($env:*) instead.` // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // 8. Token & delimiter balance check (ignoring strings and comments) | ronald james morgan III 09212001 dob
  const lines = script.split('\n'); // ronald james morgan III 09212001 dob
  let openParen = 0; // ronald james morgan III 09212001 dob
  let openBrace = 0; // ronald james morgan III 09212001 dob
  let openBracket = 0; // ronald james morgan III 09212001 dob
  let inDoubleQuote = false; // ronald james morgan III 09212001 dob
  let inSingleQuote = false; // ronald james morgan III 09212001 dob
  let inBlockComment = false; // ronald james morgan III 09212001 dob
  let doubleQuoteStartLine = 1; // ronald james morgan III 09212001 dob
  let singleQuoteStartLine = 1; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) { // ronald james morgan III 09212001 dob
    const line = lines[lineIdx]; // ronald james morgan III 09212001 dob
    const trimmedLine = line.trim(); // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (!inSingleQuote && !inDoubleQuote && !inBlockComment && !trimmedLine.startsWith('#')) { // ronald james morgan III 09212001 dob
      const codeBeforeComment = line.replace(/#.*$/, ''); // ronald james morgan III 09212001 dob
      if (/\b(?:Invoke-Expression|iex)\b/i.test(codeBeforeComment)) { // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          valid: false, // ronald james morgan III 09212001 dob
          line: lineIdx + 1, // ronald james morgan III 09212001 dob
          error: `PowerShell security error in step "${stepName}" at line ${lineIdx + 1}: Dynamic execution via Invoke-Expression / iex is forbidden. Use the call operator (&) with a splatted argument array instead.` // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      if (/\|\s+\|/.test(codeBeforeComment) || /^\|\s*\S/.test(trimmedLine)) { // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          valid: false, // ronald james morgan III 09212001 dob
          line: lineIdx + 1, // ronald james morgan III 09212001 dob
          error: `PowerShell syntax error in step "${stepName}" at line ${lineIdx + 1}: An empty pipe element is not allowed.` // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    let i = 0; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    while (i < line.length) { // ronald james morgan III 09212001 dob
      const ch = line[i]; // ronald james morgan III 09212001 dob
      const nextCh = i + 1 < line.length ? line[i + 1] : ''; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Block comments <# ... #> | ronald james morgan III 09212001 dob
      if (!inSingleQuote && !inDoubleQuote) { // ronald james morgan III 09212001 dob
        if (!inBlockComment && ch === '<' && nextCh === '#') { // ronald james morgan III 09212001 dob
          inBlockComment = true; // ronald james morgan III 09212001 dob
          i += 2; // ronald james morgan III 09212001 dob
          continue; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (inBlockComment && ch === '#' && nextCh === '>') { // ronald james morgan III 09212001 dob
          inBlockComment = false; // ronald james morgan III 09212001 dob
          i += 2; // ronald james morgan III 09212001 dob
          continue; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      if (inBlockComment) { // ronald james morgan III 09212001 dob
        i++; // ronald james morgan III 09212001 dob
        continue; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Line comment # (when not in quotes) | ronald james morgan III 09212001 dob
      if (!inSingleQuote && !inDoubleQuote && ch === '#') { // ronald james morgan III 09212001 dob
        break; // ignore rest of line | ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Double quote strings | ronald james morgan III 09212001 dob
      if (ch === '"' && !inSingleQuote) { // ronald james morgan III 09212001 dob
        if (inDoubleQuote && nextCh === '"') { // ronald james morgan III 09212001 dob
          i += 2; // ronald james morgan III 09212001 dob
          continue; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (inDoubleQuote && i > 0 && line[i - 1] === '`') { // ronald james morgan III 09212001 dob
          i++; // ronald james morgan III 09212001 dob
          continue; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (!inDoubleQuote) { // ronald james morgan III 09212001 dob
          doubleQuoteStartLine = lineIdx + 1; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        inDoubleQuote = !inDoubleQuote; // ronald james morgan III 09212001 dob
        i++; // ronald james morgan III 09212001 dob
        continue; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Single quote strings | ronald james morgan III 09212001 dob
      if (ch === "'" && !inDoubleQuote) { // ronald james morgan III 09212001 dob
        if (inSingleQuote && nextCh === "'") { // ronald james morgan III 09212001 dob
          i += 2; // ronald james morgan III 09212001 dob
          continue; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (!inSingleQuote) { // ronald james morgan III 09212001 dob
          singleQuoteStartLine = lineIdx + 1; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        inSingleQuote = !inSingleQuote; // ronald james morgan III 09212001 dob
        i++; // ronald james morgan III 09212001 dob
        continue; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      // Parentheses, braces, brackets balance check outside quotes | ronald james morgan III 09212001 dob
      if (!inSingleQuote && !inDoubleQuote) { // ronald james morgan III 09212001 dob
        if (ch === '(') openParen++; // ronald james morgan III 09212001 dob
        else if (ch === ')') { // ronald james morgan III 09212001 dob
          openParen--; // ronald james morgan III 09212001 dob
          if (openParen < 0) { // ronald james morgan III 09212001 dob
            return { // ronald james morgan III 09212001 dob
              valid: false, // ronald james morgan III 09212001 dob
              line: lineIdx + 1, // ronald james morgan III 09212001 dob
              error: `PowerShell syntax error in step "${stepName}" at line ${lineIdx + 1}: Unmatched closing parenthesis ')'.` // ronald james morgan III 09212001 dob
            }; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } else if (ch === '{') openBrace++; // ronald james morgan III 09212001 dob
        else if (ch === '}') { // ronald james morgan III 09212001 dob
          openBrace--; // ronald james morgan III 09212001 dob
          if (openBrace < 0) { // ronald james morgan III 09212001 dob
            return { // ronald james morgan III 09212001 dob
              valid: false, // ronald james morgan III 09212001 dob
              line: lineIdx + 1, // ronald james morgan III 09212001 dob
              error: `PowerShell syntax error in step "${stepName}" at line ${lineIdx + 1}: Unmatched closing brace '}'.` // ronald james morgan III 09212001 dob
            }; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } else if (ch === '[') openBracket++; // ronald james morgan III 09212001 dob
        else if (ch === ']') { // ronald james morgan III 09212001 dob
          openBracket--; // ronald james morgan III 09212001 dob
          if (openBracket < 0) { // ronald james morgan III 09212001 dob
            return { // ronald james morgan III 09212001 dob
              valid: false, // ronald james morgan III 09212001 dob
              line: lineIdx + 1, // ronald james morgan III 09212001 dob
              error: `PowerShell syntax error in step "${stepName}" at line ${lineIdx + 1}: Unmatched closing bracket ']'.` // ronald james morgan III 09212001 dob
            }; // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
      i++; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (inBlockComment) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      error: `PowerShell syntax error in step "${stepName}": Unterminated block comment '<#'.` // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (inDoubleQuote) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      line: doubleQuoteStartLine, // ronald james morgan III 09212001 dob
      error: `PowerShell syntax error in step "${stepName}" at line ${doubleQuoteStartLine}: Unterminated double-quoted string literal.` // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (inSingleQuote) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      line: singleQuoteStartLine, // ronald james morgan III 09212001 dob
      error: `PowerShell syntax error in step "${stepName}" at line ${singleQuoteStartLine}: Unterminated single-quoted string literal.` // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (openParen !== 0) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      error: `PowerShell syntax error in step "${stepName}": Unbalanced parentheses (${openParen > 0 ? `${openParen} unclosed '('` : 'excess )'}).` // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (openBrace !== 0) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      error: `PowerShell syntax error in step "${stepName}": Unbalanced braces (${openBrace > 0 ? `${openBrace} unclosed '{'` : 'excess }'}).` // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (openBracket !== 0) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      error: `PowerShell syntax error in step "${stepName}": Unbalanced brackets (${openBracket > 0 ? `${openBracket} unclosed '['` : 'excess ]'}).` // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { valid: true }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Validates any GitHub Actions workflow YAML string using standard YAML parsing & schema checks. ronald james morgan III 09212001 dob
 * Checks syntax validity, essential GitHub Actions workflow schema (name, on, jobs, steps), ronald james morgan III 09212001 dob
 * and validates extracted PowerShell script blocks. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function validateWorkflowYaml(yamlString: string): WorkflowValidationResult { // ronald james morgan III 09212001 dob
  if (!yamlString || typeof yamlString !== 'string' || yamlString.trim().length === 0) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      error: 'Workflow YAML content is empty.' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  let parsed: any; // ronald james morgan III 09212001 dob
  try { // ronald james morgan III 09212001 dob
    parsed = YAML.parse(yamlString, { prettyErrors: true }); // ronald james morgan III 09212001 dob
  } catch (err: any) { // ronald james morgan III 09212001 dob
    let line: number | undefined; // ronald james morgan III 09212001 dob
    let column: number | undefined; // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    if (err.linePos && Array.isArray(err.linePos) && err.linePos.length > 0) { // ronald james morgan III 09212001 dob
      line = err.linePos[0].line; // ronald james morgan III 09212001 dob
      column = err.linePos[0].col; // ronald james morgan III 09212001 dob
    } else if (err.pos && Array.isArray(err.pos) && err.pos.length >= 2) { // ronald james morgan III 09212001 dob
      line = err.pos[0]; // ronald james morgan III 09212001 dob
      column = err.pos[1]; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      error: err.message || String(err), // ronald james morgan III 09212001 dob
      line, // ronald james morgan III 09212001 dob
      column // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!parsed || typeof parsed !== 'object') { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      error: 'Workflow YAML must resolve to a valid mapping/object.' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!parsed.name || typeof parsed.name !== 'string') { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      error: 'Workflow YAML is missing top-level "name" property.' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!parsed.on && !parsed.True && !parsed['true']) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      error: 'Workflow YAML is missing top-level "on" trigger property.' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  if (!parsed.jobs || typeof parsed.jobs !== 'object' || Object.keys(parsed.jobs).length === 0) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      error: 'Workflow YAML is missing "jobs" definition.' // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  // Validate jobs and steps schema | ronald james morgan III 09212001 dob
  for (const [jobId, jobDef] of Object.entries(parsed.jobs)) { // ronald james morgan III 09212001 dob
    if (!jobDef || typeof jobDef !== 'object') { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        valid: false, // ronald james morgan III 09212001 dob
        error: `Job "${jobId}" must be an object definition.` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    const job = jobDef as Record<string, any>; // ronald james morgan III 09212001 dob
    if (!job['runs-on'] && !job.uses) { // ronald james morgan III 09212001 dob
      return { // ronald james morgan III 09212001 dob
        valid: false, // ronald james morgan III 09212001 dob
        error: `Job "${jobId}" is missing required "runs-on" or "uses" property.` // ronald james morgan III 09212001 dob
      }; // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
    if (job.steps) { // ronald james morgan III 09212001 dob
      if (!Array.isArray(job.steps) || job.steps.length === 0) { // ronald james morgan III 09212001 dob
        return { // ronald james morgan III 09212001 dob
          valid: false, // ronald james morgan III 09212001 dob
          error: `Job "${jobId}" steps must be a non-empty list.` // ronald james morgan III 09212001 dob
        }; // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
      for (let i = 0; i < job.steps.length; i++) { // ronald james morgan III 09212001 dob
        const step = job.steps[i]; // ronald james morgan III 09212001 dob
        if (!step || typeof step !== 'object') { // ronald james morgan III 09212001 dob
          return { // ronald james morgan III 09212001 dob
            valid: false, // ronald james morgan III 09212001 dob
            error: `Job "${jobId}" step [${i}] must be an object.` // ronald james morgan III 09212001 dob
          }; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
        if (!step.run && !step.uses) { // ronald james morgan III 09212001 dob
          return { // ronald james morgan III 09212001 dob
            valid: false, // ronald james morgan III 09212001 dob
            error: `Job "${jobId}" step [${i}] (${step.name || 'unnamed'}) must specify either "run" or "uses".` // ronald james morgan III 09212001 dob
          }; // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
        // Validate PowerShell scripts if shell is pwsh/powershell or runs-on is windows | ronald james morgan III 09212001 dob
        if (step.run && typeof step.run === 'string') { // ronald james morgan III 09212001 dob
          const isPwsh = step.shell === 'pwsh' || step.shell === 'powershell' || (job['runs-on'] && String(job['runs-on']).includes('windows')); // ronald james morgan III 09212001 dob
          if (isPwsh) { // ronald james morgan III 09212001 dob
            const pwshRes = validatePowerShellScript(step.run, step.name || `step-${i}`); // ronald james morgan III 09212001 dob
            if (!pwshRes.valid) { // ronald james morgan III 09212001 dob
              return { // ronald james morgan III 09212001 dob
                valid: false, // ronald james morgan III 09212001 dob
                error: pwshRes.error, // ronald james morgan III 09212001 dob
                line: pwshRes.line // ronald james morgan III 09212001 dob
              }; // ronald james morgan III 09212001 dob
            } // ronald james morgan III 09212001 dob
          } // ronald james morgan III 09212001 dob
        } // ronald james morgan III 09212001 dob
      } // ronald james morgan III 09212001 dob
    } // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    valid: true, // ronald james morgan III 09212001 dob
    parsedDoc: parsed // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
/** ronald james morgan III 09212001 dob
 * Validates the local repository's .github/workflows/windows-build.yml file. ronald james morgan III 09212001 dob
 */ // ronald james morgan III 09212001 dob
export function validateLocalWorkflowFile(): { valid: boolean; content: string; error?: string; line?: number; column?: number } { // ronald james morgan III 09212001 dob
  const workflowPath = path.join(process.cwd(), '.github', 'workflows', 'windows-build.yml'); // ronald james morgan III 09212001 dob
  if (!fs.existsSync(workflowPath)) { // ronald james morgan III 09212001 dob
    return { // ronald james morgan III 09212001 dob
      valid: false, // ronald james morgan III 09212001 dob
      content: '', // ronald james morgan III 09212001 dob
      error: `Workflow file does not exist at ${workflowPath}` // ronald james morgan III 09212001 dob
    }; // ronald james morgan III 09212001 dob
  } // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
  const content = fs.readFileSync(workflowPath, 'utf-8'); // ronald james morgan III 09212001 dob
  const res = validateWorkflowYaml(content); // ronald james morgan III 09212001 dob
  return { // ronald james morgan III 09212001 dob
    valid: res.valid, // ronald james morgan III 09212001 dob
    content, // ronald james morgan III 09212001 dob
    error: res.error, // ronald james morgan III 09212001 dob
    line: res.line, // ronald james morgan III 09212001 dob
    column: res.column // ronald james morgan III 09212001 dob
  }; // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob

import { unifiedDiff } from "./diff";
import { extensionFor } from "./languages";
import { RULE_CODES, type Severity } from "./rule-catalog";

export type FindingDraft = {
  ruleCode: string;
  severity: Severity;
  lineStart: number;
  message: string;
  suggestion: string;
};

export type EngineResult = {
  findings: FindingDraft[];
  suggestedText: string;
  diffText: string;
  summary: string;
};

type LongFn = { line: number; length: number; indent: string };

type NullPlan = {
  namesByLine: Map<number, string[]>;
  findChainLines: Set<number>;
  assertionLines: Set<number>;
  findings: FindingDraft[];
};

const RESERVED = new Set([
  "if",
  "for",
  "while",
  "switch",
  "catch",
  "else",
  "do",
  "return",
  "function",
  "try",
  "foreach",
]);

function clampThreshold(value: number) {
  if (!Number.isFinite(value)) return 30;
  return Math.min(500, Math.max(10, Math.round(value)));
}

function escapeReg(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isIgnorableComment(line: string) {
  const trimmed = line.trim();
  return (
    trimmed.startsWith("//") ||
    trimmed.startsWith("#") ||
    trimmed.startsWith("*") ||
    trimmed.startsWith("/*") ||
    trimmed.startsWith("<!--")
  );
}

function lineNumberAt(source: string, index: number) {
  let line = 1;
  for (let cursor = 0; cursor < index; cursor += 1) {
    if (source[cursor] === "\n") line += 1;
  }
  return line;
}

function matchParen(source: string, openIndex: number) {
  let depth = 0;
  for (let index = openIndex; index < source.length; index += 1) {
    const char = source[index];
    if (char === "(") depth += 1;
    else if (char === ")") {
      depth -= 1;
      if (depth === 0) return index;
    }
  }
  return -1;
}

function matchBrace(source: string, openIndex: number) {
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;
  let inLine = false;
  let inBlock = false;
  let escape = false;
  for (let index = openIndex; index < source.length; index += 1) {
    const char = source[index];
    const next = source[index + 1];
    if (inLine) {
      if (char === "\n") inLine = false;
      continue;
    }
    if (inBlock) {
      if (char === "*" && next === "/") {
        inBlock = false;
        index += 1;
      }
      continue;
    }
    if (inSingle || inDouble || inTemplate) {
      if (escape) {
        escape = false;
        continue;
      }
      if (char === "\\") {
        escape = true;
        continue;
      }
      if (inSingle && char === "'") inSingle = false;
      else if (inDouble && char === '"') inDouble = false;
      else if (inTemplate && char === "`") inTemplate = false;
      continue;
    }
    if (char === "/" && next === "/") {
      inLine = true;
      index += 1;
      continue;
    }
    if (char === "/" && next === "*") {
      inBlock = true;
      index += 1;
      continue;
    }
    if (char === "'") {
      inSingle = true;
      continue;
    }
    if (char === '"') {
      inDouble = true;
      continue;
    }
    if (char === "`") {
      inTemplate = true;
      continue;
    }
    if (char === "{") depth += 1;
    else if (char === "}") {
      depth -= 1;
      if (depth === 0) return index;
    }
  }
  return -1;
}

function openingBraceAfter(source: string, from: number) {
  const end = Math.min(source.length, from + 400);
  let inLine = false;
  let inBlock = false;
  for (let index = from; index < end; index += 1) {
    const char = source[index];
    const next = source[index + 1];
    if (inLine) {
      if (char === "\n") inLine = false;
      continue;
    }
    if (inBlock) {
      if (char === "*" && next === "/") {
        inBlock = false;
        index += 1;
      }
      continue;
    }
    if (char === "/" && next === "/") {
      inLine = true;
      index += 1;
      continue;
    }
    if (char === "/" && next === "*") {
      inBlock = true;
      index += 1;
      continue;
    }
    if (char === "{") return index;
    if (char === ";" && index > from) return -1;
  }
  return -1;
}

function secretMessage(line: string): FindingDraft | null {
  const token =
    /\bAKIA[0-9A-Z]{16}\b/.test(line) ||
    /\bsk_(?:live|test)_[0-9a-zA-Z]{8,}\b/.test(line) ||
    /\bghp_[0-9a-zA-Z]{20,}\b/.test(line) ||
    /\bxox[baprs]-[0-9a-zA-Z-]{10,}\b/.test(line) ||
    /-----BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY-----/.test(line);
  const assigned =
    /(?:api[_-]?key|apikey|secret|password|passwd|token|access[_-]?key|private[_-]?key)\s*[:=]\s*['"`][^'"`\n]{6,}['"`]/i.test(
      line,
    );
  if (!token && !assigned) return null;
  return {
    ruleCode: RULE_CODES.secret,
    severity: "error",
    lineStart: 0,
    message: "Hardcoded credential on this line. Rotate it and read the value from the environment.",
    suggestion:
      "Replace the literal with an environment variable and rotate the exposed value. The draft patch redacts the literal.",
  };
}

function hasAny(line: string) {
  return /(?::|=|\||&)\s*any\b|\bas\s+any\b|<[^>\n]*\bany\b[^>\n]*>|\bany\[\]/.test(line);
}

function hasConsole(line: string) {
  const token = "console.log";
  let from = 0;
  while (from < line.length) {
    const at = line.indexOf(token, from);
    if (at === -1) return false;
    const prev = at === 0 ? "" : line[at - 1];
    const after = line[at + token.length] ?? "";
    if (!/[\w$]/.test(prev) && (after === "(" || after === " " || after === "\t")) return true;
    from = at + token.length;
  }
  return false;
}

function hasTodo(line: string) {
  const withoutStrings = line.replace(/(['"`])(?:\\.|(?!\1).)*\1/g, '""');
  return /\/\/[^\n]*\bTODO\b|#\s*TODO\b|\/\*[\s\S]*?\bTODO\b|\*\s+TODO\b/.test(withoutStrings);
}

function bindingName(raw: string | undefined) {
  if (!raw) return "error";
  const ids = [...raw.matchAll(/[A-Za-z_][\w$]*/g)].map((match) => match[0]);
  const filtered = ids.filter(
    (id) => id !== "any" && id !== "unknown" && id !== "final" && !id.endsWith("Exception") && !id.endsWith("Error"),
  );
  return filtered[filtered.length - 1] || ids[ids.length - 1] || "error";
}

function emptyCatchFindings(source: string, language: string): FindingDraft[] {
  const found: FindingDraft[] = [];
  if (language !== "python") {
    const re = /catch\s*(\(([^)]*)\))?\s*\{([^{}]*)\}/g;
    let match: RegExpExecArray | null;
    while ((match = re.exec(source))) {
      const body = match[3].replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "").trim();
      if (body) continue;
      found.push({
        ruleCode: RULE_CODES.empty,
        severity: "error",
        lineStart: lineNumberAt(source, match.index),
        message: "This catch swallows the error. Callers cannot tell the operation failed.",
        suggestion: "Rethrow, or record the error with enough context to act on it.",
      });
    }
  }
  if (language === "python") {
    const lines = source.split("\n");
    for (let index = 0; index < lines.length; index += 1) {
      if (!/^\s*except\b.*:\s*(#.*)?$/.test(lines[index])) continue;
      const indent = lines[index].match(/^(\s*)/)?.[1] ?? "";
      const body: string[] = [];
      for (let cursor = index + 1; cursor < lines.length; cursor += 1) {
        if (lines[cursor].trim() === "") continue;
        const current = lines[cursor].match(/^(\s*)/)?.[1] ?? "";
        if (current.length <= indent.length) break;
        body.push(lines[cursor].trim());
      }
      const code = body.filter((item) => !item.startsWith("#"));
      if (code.length === 0 || code.every((item) => item === "pass" || item === "..." || item === "pass;")) {
        found.push({
          ruleCode: RULE_CODES.empty,
          severity: "error",
          lineStart: index + 1,
          message: "This except block swallows the error. Callers cannot tell the operation failed.",
          suggestion: "Raise again, or record the error with enough context to act on it.",
        });
      }
    }
  }
  return found;
}

function repairJsCatch(source: string) {
  return source.replace(/catch\s*(\(([^)]*)\))?\s*\{([^{}]*)\}/g, (full, _paren, bindingRaw: string | undefined, body: string) => {
    const stripped = body.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "").trim();
    if (stripped) return full;
    const name = bindingName(bindingRaw);
    const paren = bindingRaw ? `(${bindingRaw.trim()})` : `(${name})`;
    return `catch ${paren} {\n  throw ${name};\n}`;
  });
}

function repairPythonExcept(source: string) {
  const lines = source.split("\n");
  const out: string[] = [];
  for (let index = 0; index < lines.length; index += 1) {
    out.push(lines[index]);
    if (!/^\s*except\b.*:\s*(#.*)?$/.test(lines[index])) continue;
    const indent = lines[index].match(/^(\s*)/)?.[1] ?? "";
    const bodyIndent = `${indent}    `;
    let cursor = index + 1;
    const kept: string[] = [];
    const meaningful: string[] = [];
    while (cursor < lines.length) {
      const line = lines[cursor];
      if (line.trim() === "") {
        kept.push(line);
        cursor += 1;
        continue;
      }
      const current = line.match(/^(\s*)/)?.[1] ?? "";
      if (current.length <= indent.length) break;
      kept.push(line);
      if (!line.trim().startsWith("#")) meaningful.push(line.trim());
      cursor += 1;
    }
    if (meaningful.length === 0 || meaningful.every((item) => item === "pass" || item === "..." || item === "pass;")) {
      out.push(`${bodyIndent}raise`);
      index = cursor - 1;
    }
  }
  return out.join("\n");
}

function findLongFunctions(source: string, language: string, threshold: number): LongFn[] {
  const lines = source.split("\n");
  const found: LongFn[] = [];
  const seen = new Set<number>();

  if (language === "python" || language === "ruby") {
    lines.forEach((line, index) => {
      const match =
        language === "ruby"
          ? line.match(/^(\s*)def\s+[A-Za-z_][\w?!]*\b/)
          : line.match(/^(\s*)(?:async\s+)?def\s+[A-Za-z_][\w]*\b/);
      if (!match) return;
      const indent = match[1];
      let end = index + 1;
      while (end < lines.length) {
        if (lines[end].trim() === "") {
          end += 1;
          continue;
        }
        const current = lines[end].match(/^(\s*)/)?.[1] ?? "";
        if (current.length <= indent.length) break;
        end += 1;
      }
      const length = end - index;
      if (length >= threshold) {
        found.push({ line: index + 1, length, indent: `${indent}    ` });
      }
    });
    return found;
  }

  const offsets: number[] = [0];
  for (let index = 0; index < source.length; index += 1) {
    if (source[index] === "\n") offsets.push(index + 1);
  }

  lines.forEach((line, index) => {
    const trimmed = line.trim();
    if (!trimmed || isIgnorableComment(line)) return;
    const method = line.match(
      /^\s*(?:export\s+)?(?:async\s+)?(?:public\s+|private\s+|protected\s+|static\s+|pub\s+)?([A-Za-z_$][\w$]*)\s*\([^;]*\)\s*(?::\s*[^ {]+)?\s*\{?\s*$/,
    );
    const isHeader =
      /\bfunction\b/.test(line) ||
      /=>\s*\{/.test(line) ||
      /=>\s*$/.test(line) ||
      (language === "go" && /^\s*func\b/.test(line)) ||
      Boolean(method && !RESERVED.has(method[1]));
    if (!isHeader || seen.has(index + 1)) return;
    const open = openingBraceAfter(source, offsets[index]);
    if (open === -1) return;
    const close = matchBrace(source, open);
    if (close === -1) return;
    const closeLine = lineNumberAt(source, close);
    const length = closeLine - (index + 1) + 1;
    if (length < threshold) return;
    seen.add(index + 1);
    const indent = `${line.match(/^(\s*)/)?.[1] ?? ""}  `;
    found.push({ line: index + 1, length, indent });
  });
  return found;
}

function rhsIsNullable(rhs: string) {
  const text = rhs.trim().replace(/;$/, "");
  if (/^(null|undefined|None|nil)\b/.test(text)) return true;
  if (/\.(find|findLast|querySelector|getElementById)\s*\(/.test(text)) return true;
  return false;
}

function rhsClearsNull(rhs: string) {
  const text = rhs.trim().replace(/;$/, "");
  if (/^['"`]/.test(text)) return true;
  if (/^-?\d+(\.\d+)?$/.test(text)) return true;
  if (/^(true|false|True|False)$/.test(text)) return true;
  if (/^(\[\]|\{\}|\[|\{)/.test(text)) return true;
  if (/^new\s+/.test(text)) return true;
  return false;
}

function assignmentOf(line: string) {
  const trimmed = line.trim();
  const declared = trimmed.match(/^(?:export\s+)?(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(.+)$/);
  if (declared) return { name: declared[1], rhs: declared[2] };
  const plain = trimmed.match(/^([A-Za-z_$][\w$]*)\s*(:=|=(?!=))\s*(.+)$/);
  if (plain) return { name: plain[1], rhs: plain[3] };
  return null;
}

function precededByIdentChar(line: string, index: number) {
  if (index <= 0) return false;
  return /[\w$?.]/.test(line[index - 1]);
}

function lineUsesName(line: string, name: string) {
  const dot = `${name}.`;
  const bracket = `${name}[`;
  let uses = false;
  let from = 0;
  while (from < line.length) {
    const dotAt = line.indexOf(dot, from);
    const bracketAt = line.indexOf(bracket, from);
    const candidates = [dotAt, bracketAt].filter((value) => value >= 0);
    if (candidates.length === 0) break;
    const at = Math.min(...candidates);
    const isDot = at === dotAt;
    if (!precededByIdentChar(line, at) && !(isDot && line[at + dot.length] === ".")) {
      uses = true;
      break;
    }
    from = at + name.length + 1;
  }
  if (!uses) return false;
  if (new RegExp(`\\bif\\s*\\(\\s*!?${escapeReg(name)}\\b`).test(line)) return false;
  if (
    line.includes(`${name} != null`) ||
    line.includes(`${name} !== null`) ||
    line.includes(`${name} == null`) ||
    line.includes(`${name} === null`) ||
    line.includes(`${name} is not None`) ||
    line.includes(`${name} is None`)
  ) {
    return false;
  }
  if (new RegExp(`\\b${escapeReg(name)}\\s*&&`).test(line)) return false;
  return true;
}

function hasFindChain(line: string) {
  const re = /\.(find|findLast|querySelector|getElementById)\s*\(/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(line))) {
    const paren = line.indexOf("(", match.index);
    const end = matchParen(line, paren);
    if (end === -1) continue;
    const rest = line.slice(end + 1).trimStart();
    if (rest.startsWith(".") && !rest.startsWith("...")) return true;
  }
  return false;
}

function findNullIssues(lines: string[], language: string): NullPlan {
  const nullable = new Set<string>();
  const namesByLine = new Map<number, string[]>();
  const findChainLines = new Set<number>();
  const assertionLines = new Set<number>();
  const findings: FindingDraft[] = [];

  lines.forEach((line, index) => {
    const lineNo = index + 1;
    if (isIgnorableComment(line)) return;
    const used = [...nullable].filter((name) => lineUsesName(line, name));
    const chain = hasFindChain(line);
    const assertion = hasNonNullAssertion(line);
    if (chain) {
      findChainLines.add(lineNo);
      findings.push({
        ruleCode: RULE_CODES.null,
        severity: "error",
        lineStart: lineNo,
        message: "The result of find or a DOM query is used immediately. That call can return nothing.",
        suggestion: "Check the result, or use optional chaining, before reading a property.",
      });
    }
    if (used.length > 0) {
      namesByLine.set(lineNo, used);
      if (!chain) {
        findings.push({
          ruleCode: RULE_CODES.null,
          severity: "warn",
          lineStart: lineNo,
          message: `${used.join(", ")} may be null here, and this line reads it without a check.`,
          suggestion: "Guard with a conditional or optional chaining before reading properties.",
        });
      }
    }
    if (assertion) {
      assertionLines.add(lineNo);
      findings.push({
        ruleCode: RULE_CODES.null,
        severity: "warn",
        lineStart: lineNo,
        message: "A non-null assertion skips the check instead of handling the missing case.",
        suggestion: "Test for null, or use optional chaining, and delete the assertion.",
      });
    }

    const assignment = assignmentOf(line);
    if (!assignment) return;
    const mentionsNullable = [...nullable].some(
      (name) => assignment.rhs.includes(`${name}.`) || assignment.rhs.includes(`${name}[`) || assignment.rhs.includes(`${name}?.`),
    );
    if (rhsIsNullable(assignment.rhs) || mentionsNullable) nullable.add(assignment.name);
    else if (rhsClearsNull(assignment.rhs)) nullable.delete(assignment.name);
    else if (language === "go" && /\bnil\b/.test(assignment.rhs)) nullable.add(assignment.name);
  });

  return { namesByLine, findChainLines, assertionLines, findings };
}

function hasNonNullAssertion(line: string) {
  for (let index = 0; index < line.length - 1; index += 1) {
    if (line[index] !== "!") continue;
    const prev = index === 0 ? "" : line[index - 1];
    const next = line[index + 1];
    if (prev && "=!<>".includes(prev)) continue;
    if (next === "." && line[index + 2] !== ".") return true;
    if (next === "[") return true;
  }
  return false;
}

function redactLine(line: string) {
  let next = line;
  next = next.replace(/\bAKIA[0-9A-Z]{16}\b/g, "***REDACTED***");
  next = next.replace(/\bsk_(?:live|test)_[0-9a-zA-Z]{8,}\b/g, "***REDACTED***");
  next = next.replace(/\bghp_[0-9a-zA-Z]{20,}\b/g, "***REDACTED***");
  next = next.replace(/\bxox[baprs]-[0-9a-zA-Z-]{10,}\b/g, "***REDACTED***");
  next = next.replace(
    /((?:api[_-]?key|apikey|secret|password|passwd|token|access[_-]?key|private[_-]?key)\s*[:=]\s*)(['"`])[^'"`\n]{6,}\2/gi,
    "$1$2***REDACTED***$2",
  );
  if (next.includes("PRIVATE KEY-----")) {
    next = next.replace(/-----BEGIN [^-]+-----/g, "-----BEGIN REDACTED-----");
  }
  return next;
}

function fixAny(line: string) {
  if (isIgnorableComment(line)) return line;
  return line
    .replace(/(:|=|\||&)\s*any\b/g, (_match, operator: string) => `${operator} unknown`)
    .replace(/\bas\s+any\b/g, "as unknown")
    .replace(/<([^>\n]*?)\bany\b([^>\n]*?)>/g, (_match, left: string, right: string) => `<${left}unknown${right}>`);
}

function annotateTodo(line: string, language: string) {
  if (!hasTodo(line) || line.includes("reviewer: resolve before merge")) return line;
  const hash = language === "python" || language === "ruby" || /^\s*#/.test(line);
  return `${line} ${hash ? "#" : "//"} reviewer: resolve before merge`;
}

function replaceIdentAccess(line: string, name: string, suffix: "." | "[", replacement: string) {
  const needle = `${name}${suffix}`;
  let from = 0;
  while (from < line.length) {
    const at = line.indexOf(needle, from);
    if (at === -1) return line;
    const spread = suffix === "." && line[at + needle.length] === ".";
    if (!precededByIdentChar(line, at) && !spread) {
      return line.slice(0, at) + replacement + line.slice(at + needle.length);
    }
    from = at + needle.length;
  }
  return line;
}

function optionalize(line: string, name: string) {
  let next = replaceIdentAccess(line, name, ".", `${name}?.`);
  next = replaceIdentAccess(next, name, "[", `${name}?.[`);
  for (let pass = 0; pass < 6; pass += 1) {
    const updated = next.replace(/\?\.([A-Za-z_$][\w$]*)\.(?!\.)/g, "?.$1?.");
    if (updated === next) break;
    next = updated;
  }
  return next;
}

function fixFindChains(line: string) {
  const re = /\.(find|findLast|querySelector|getElementById)\s*\(/g;
  let cursor = 0;
  let out = "";
  let match: RegExpExecArray | null;
  while ((match = re.exec(line))) {
    const paren = line.indexOf("(", match.index);
    const end = matchParen(line, paren);
    if (end === -1) break;
    const after = line.slice(end + 1);
    const whitespace = after.match(/^\s*/)?.[0] ?? "";
    const rest = after.slice(whitespace.length);
    if (rest.startsWith(".") && !rest.startsWith("...")) {
      out += line.slice(cursor, end + 1) + whitespace + "?.";
      cursor = end + 1 + whitespace.length + 1;
      re.lastIndex = cursor;
    }
  }
  out += line.slice(cursor);
  return out;
}

function isWholeConsole(line: string) {
  return /^\s*console\.log\s*\([\s\S]*\)\s*;?\s*$/.test(line);
}

function stripInlineConsole(line: string) {
  const token = "console.log";
  let result = "";
  let index = 0;
  while (index < line.length) {
    const at = line.indexOf(token, index);
    if (at === -1) {
      result += line.slice(index);
      break;
    }
    let paren = at + token.length;
    while (line[paren] === " ") paren += 1;
    if (line[paren] !== "(") {
      result += line.slice(index, at + token.length);
      index = at + token.length;
      continue;
    }
    const end = matchParen(line, paren);
    if (end === -1) {
      result += line.slice(index);
      break;
    }
    result += `${line.slice(index, at)}/* log removed */`;
    index = end + 1;
  }
  return result;
}

function supportsOptional(language: string) {
  return language === "typescript" || language === "javascript" || language === "csharp";
}

function commentMark(language: string) {
  return language === "python" || language === "ruby" ? "# reviewer: check null before use" : "// reviewer: check null before use";
}

function buildSuggestion(source: string, language: string, longFns: LongFn[], nullPlan: NullPlan) {
  const lines = source.split("\n");
  const longByLine = new Map(longFns.map((item) => [item.line, item]));
  const hashComment = language === "python" || language === "ruby";
  const out: string[] = [];
  lines.forEach((original, index) => {
    const lineNo = index + 1;
    let next = redactLine(original);
    next = fixAny(next);
    next = annotateTodo(next, language);
    if (nullPlan.findChainLines.has(lineNo)) next = fixFindChains(next);
    const names = nullPlan.namesByLine.get(lineNo) ?? [];
    if (supportsOptional(language)) {
      for (const name of names) next = optionalize(next, name);
      if (nullPlan.assertionLines.has(lineNo)) {
        next = next.replace(/([A-Za-z_$][\w$]*)!\.(?!\.)/g, "$1?.");
        next = next.replace(/([A-Za-z_$][\w$]*)!\[/g, "$1?[");
      }
    } else if ((names.length > 0 || nullPlan.assertionLines.has(lineNo) || nullPlan.findChainLines.has(lineNo)) && !next.includes("reviewer: check null")) {
      next = `${next} ${commentMark(language)}`;
    }
    const long = longByLine.get(lineNo);
    if (isIgnorableComment(original)) {
      out.push(next);
    } else if (isWholeConsole(next)) {
      if (long) {
        const mark = hashComment ? "#" : "//";
        out.push(`${long.indent}${mark} reviewer: this function is ${long.length} lines. Split it before adding more branches.`);
      }
      return;
    } else {
      next = stripInlineConsole(next);
      out.push(next);
    }
    if (long && !isWholeConsole(original)) {
      const mark = hashComment ? "#" : "//";
      out.push(`${long.indent}${mark} reviewer: this function is ${long.length} lines. Split it before adding more branches.`);
    }
  });
  let suggested = out.join("\n");
  suggested = language === "python" ? repairPythonExcept(suggested) : repairJsCatch(suggested);
  return suggested;
}

function dedupe(findings: FindingDraft[]) {
  const seen = new Set<string>();
  const severityRank: Record<Severity, number> = { error: 0, warn: 1, info: 2 };
  return findings
    .filter((finding) => {
      const key = `${finding.ruleCode}:${finding.lineStart}:${finding.message}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((left, right) => left.lineStart - right.lineStart || severityRank[left.severity] - severityRank[right.severity])
    .slice(0, 200);
}

function summarize(source: string, findings: FindingDraft[]) {
  const lines = source.split("\n").length;
  const errors = findings.filter((finding) => finding.severity === "error").length;
  const warnings = findings.filter((finding) => finding.severity === "warn").length;
  const infos = findings.filter((finding) => finding.severity === "info").length;
  if (findings.length === 0) {
    return `Reviewed ${lines} lines. No rule hits. A draft patch was still recorded.`;
  }
  return `Reviewed ${lines} lines with ${errors} ${errors === 1 ? "error" : "errors"}, ${warnings} ${warnings === 1 ? "warning" : "warnings"}, and ${infos} info ${infos === 1 ? "finding" : "findings"}. The draft patch is text only and has not been applied.`;
}

export function reviewSource(source: string, language: string, options?: { longFunctionLines?: number }): EngineResult {
  const normalized = source.replace(/\r\n/g, "\n");
  const threshold = clampThreshold(options?.longFunctionLines ?? 30);
  const lines = normalized.split("\n");
  const findings: FindingDraft[] = [];

  lines.forEach((line, index) => {
    const lineNo = index + 1;
    const secret = secretMessage(line);
    if (secret) findings.push({ ...secret, lineStart: lineNo });
    if (!isIgnorableComment(line)) {
      if (hasConsole(line)) {
        findings.push({
          ruleCode: RULE_CODES.console,
          severity: "warn",
          lineStart: lineNo,
          message: "console.log left in the snippet. It will leak data and noise in production.",
          suggestion: "Remove the call or send it through a logger that stays quiet in production.",
        });
      }
      if (hasAny(line)) {
        findings.push({
          ruleCode: RULE_CODES.any,
          severity: "warn",
          lineStart: lineNo,
          message: "Explicit any turns off checking for this value.",
          suggestion: "Use unknown, then narrow with a type guard before you read fields.",
        });
      }
    }
    if (hasTodo(line)) {
      findings.push({
        ruleCode: RULE_CODES.todo,
        severity: "info",
        lineStart: lineNo,
        message: "A TODO is still in the code. It will ship if nobody owns it.",
        suggestion: "Resolve the note or move it to the tracker before merge.",
      });
    }
  });

  findings.push(...emptyCatchFindings(normalized, language));
  const longFns = findLongFunctions(normalized, language, threshold);
  for (const fn of longFns) {
    findings.push({
      ruleCode: RULE_CODES.long,
      severity: "warn",
      lineStart: fn.line,
      message: `This function is ${fn.length} lines. The desk limit is ${threshold}.`,
      suggestion: "Split the steps into named functions so each change stays reviewable.",
    });
  }
  const nullPlan = findNullIssues(lines, language);
  findings.push(...nullPlan.findings);

  const deduped = dedupe(findings);
  const suggestedText = buildSuggestion(normalized, language, longFns, nullPlan);
  const diffText = unifiedDiff(normalized, suggestedText, `snippet.${extensionFor(language)}`);
  return {
    findings: deduped,
    suggestedText,
    diffText,
    summary: summarize(normalized, deduped),
  };
}

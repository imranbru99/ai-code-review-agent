type Op = { type: "equal" | "del" | "ins"; line: string };

function splitLines(value: string) {
  const text = value.replace(/\r\n/g, "\n");
  const lines = text.split("\n");
  if (text.endsWith("\n") && lines[lines.length - 1] === "") lines.pop();
  return lines;
}

function diffLines(a: string[], b: string[]): Op[] {
  if (a.length * b.length > 200_000) {
    let start = 0;
    while (start < a.length && start < b.length && a[start] === b[start]) start += 1;
    let endA = a.length - 1;
    let endB = b.length - 1;
    while (endA >= start && endB >= start && a[endA] === b[endB]) {
      endA -= 1;
      endB -= 1;
    }
    const ops: Op[] = [];
    for (let i = 0; i < start; i += 1) ops.push({ type: "equal", line: a[i] });
    for (let i = start; i <= endA; i += 1) ops.push({ type: "del", line: a[i] });
    for (let i = start; i <= endB; i += 1) ops.push({ type: "ins", line: b[i] });
    for (let i = endA + 1; i < a.length; i += 1) ops.push({ type: "equal", line: a[i] });
    return ops;
  }

  const n = a.length;
  const m = b.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const ops: Op[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      ops.push({ type: "equal", line: a[i] });
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      ops.push({ type: "del", line: a[i] });
      i += 1;
    } else {
      ops.push({ type: "ins", line: b[j] });
      j += 1;
    }
  }
  while (i < n) {
    ops.push({ type: "del", line: a[i] });
    i += 1;
  }
  while (j < m) {
    ops.push({ type: "ins", line: b[j] });
    j += 1;
  }
  return ops;
}

export function unifiedDiff(original: string, revised: string, filename: string) {
  const a = splitLines(original);
  const b = splitLines(revised);
  const ops = diffLines(a, b);
  const header = `--- a/${filename}\n+++ b/${filename}\n`;
  if (ops.every((op) => op.type === "equal")) {
    return `${header}# No mechanical edits. Findings, if any, need a hand edit.\n`;
  }

  const context = 3;
  const include = Array(ops.length).fill(false);
  for (let index = 0; index < ops.length; index += 1) {
    if (ops[index].type === "equal") continue;
    include[index] = true;
    let back = 0;
    for (let cursor = index - 1; cursor >= 0 && back < context; cursor -= 1) {
      include[cursor] = true;
      if (ops[cursor].type === "equal") back += 1;
    }
    let forward = 0;
    for (let cursor = index + 1; cursor < ops.length && forward < context; cursor += 1) {
      include[cursor] = true;
      if (ops[cursor].type === "equal") forward += 1;
    }
  }

  let aLine = 1;
  let bLine = 1;
  let index = 0;
  const chunks = [header.trimEnd()];
  while (index < ops.length) {
    if (!include[index]) {
      if (ops[index].type !== "ins") aLine += 1;
      if (ops[index].type !== "del") bLine += 1;
      index += 1;
      continue;
    }
    const startA = aLine;
    const startB = bLine;
    const body: string[] = [];
    let countA = 0;
    let countB = 0;
    while (index < ops.length && include[index]) {
      const op = ops[index];
      if (op.type === "equal") {
        body.push(` ${op.line}`);
        aLine += 1;
        bLine += 1;
        countA += 1;
        countB += 1;
      } else if (op.type === "del") {
        body.push(`-${op.line}`);
        aLine += 1;
        countA += 1;
      } else {
        body.push(`+${op.line}`);
        bLine += 1;
        countB += 1;
      }
      index += 1;
    }
    chunks.push(`@@ -${startA},${countA} +${startB},${countB} @@`);
    chunks.push(...body);
  }
  return `${chunks.join("\n")}\n`;
}

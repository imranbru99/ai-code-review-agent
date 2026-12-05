import { RULE_CODES } from "../src/lib/rule-catalog";
import { reviewSource } from "../src/lib/rules";
import { billingWebhookSource, goExportSource, pythonQuietSource } from "../src/lib/samples";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

const billing = reviewSource(billingWebhookSource(), "typescript");
const billingCodes = new Set(billing.findings.map((finding) => finding.ruleCode));
for (const code of Object.values(RULE_CODES)) {
  assert(billingCodes.has(code), `billing sample missed ${code}`);
}
assert(!billing.suggestedText.includes("sk_live_demo"), "stripe literal was not redacted");
assert(billing.diffText.startsWith("--- a/snippet.ts"), "diff header missing");
assert(billing.diffText.includes("***REDACTED***") || billing.suggestedText.includes("***REDACTED***"), "redaction missing");

const python = reviewSource(pythonQuietSource, "python");
const pythonCodes = new Set(python.findings.map((finding) => finding.ruleCode));
for (const code of [RULE_CODES.secret, RULE_CODES.todo, RULE_CODES.empty, RULE_CODES.null]) {
  assert(pythonCodes.has(code), `python sample missed ${code}`);
}
assert(python.suggestedText.includes("raise"), "python except was not repaired");

const go = reviewSource(goExportSource(), "go");
const goCodes = new Set(go.findings.map((finding) => finding.ruleCode));
for (const code of [RULE_CODES.secret, RULE_CODES.todo, RULE_CODES.long]) {
  assert(goCodes.has(code), `go sample missed ${code}`);
}

const chain = reviewSource("const name = users.find(u => u.id === id).email;\n", "typescript");
assert(
  chain.findings.some((finding) => finding.ruleCode === RULE_CODES.null),
  "find chain was not flagged",
);

console.log(`billing ${billing.findings.length} findings`);
console.log(billing.summary);
console.log(`python ${python.findings.length} findings`);
console.log(`go ${go.findings.length} findings`);
console.log("rule engine ok");

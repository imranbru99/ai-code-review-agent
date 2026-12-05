export const RULE_CODES = {
  secret: "HARDCODED_SECRET",
  console: "CONSOLE_LOG",
  any: "ANY_TYPE",
  empty: "EMPTY_CATCH",
  todo: "TODO_LEFT",
  long: "LONG_FUNCTION",
  null: "MISSING_NULL_CHECK",
} as const;

export type Severity = "info" | "warn" | "error";

export const RULE_CATALOG: Array<{
  code: string;
  severity: Severity;
  title: string;
  detail: string;
}> = [
  {
    code: RULE_CODES.secret,
    severity: "error",
    title: "Hardcoded secrets",
    detail:
      "Flags assigned passwords, API keys, private-key headers, and known token shapes such as sk_live, ghp_, and AKIA keys.",
  },
  {
    code: RULE_CODES.console,
    severity: "warn",
    title: "console.log",
    detail: "Flags console.log calls left in the snippet. The draft patch drops whole-line calls.",
  },
  {
    code: RULE_CODES.any,
    severity: "warn",
    title: "Explicit any",
    detail: "Flags TypeScript any in annotations, assertions, and simple generics. The draft patch rewrites them to unknown.",
  },
  {
    code: RULE_CODES.empty,
    severity: "error",
    title: "Empty catch",
    detail:
      "Flags a catch block whose body is empty or only comments, and a Python except block that only passes. The draft patch rethrows.",
  },
  {
    code: RULE_CODES.todo,
    severity: "info",
    title: "TODO left in code",
    detail: "Flags TODO notes in comments so they do not ship as someone else's memory.",
  },
  {
    code: RULE_CODES.long,
    severity: "warn",
    title: "Long functions",
    detail: "Flags functions longer than the desk limit (30 lines unless settings change it).",
  },
  {
    code: RULE_CODES.null,
    severity: "warn",
    title: "Missing null checks",
    detail:
      "Flags property access on values assigned null, None, or nil, immediate use of find or querySelector, and non-null assertions.",
  },
];

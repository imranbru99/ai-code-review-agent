export const LANGUAGES = [
  ["typescript", "TypeScript"],
  ["javascript", "JavaScript"],
  ["python", "Python"],
  ["go", "Go"],
  ["java", "Java"],
  ["csharp", "C#"],
  ["ruby", "Ruby"],
  ["other", "Other"],
] as const;

export type LanguageCode = (typeof LANGUAGES)[number][0];

export function isLanguage(value: string): value is LanguageCode {
  return LANGUAGES.some(([code]) => code === value);
}

export function extensionFor(language: string) {
  switch (language) {
    case "typescript":
      return "ts";
    case "javascript":
      return "js";
    case "python":
      return "py";
    case "go":
      return "go";
    case "java":
      return "java";
    case "csharp":
      return "cs";
    case "ruby":
      return "rb";
    default:
      return "txt";
  }
}

export function languageFromFilename(filename: string) {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".tsx") || lower.endsWith(".ts")) return "typescript";
  if (lower.endsWith(".jsx") || lower.endsWith(".js") || lower.endsWith(".mjs")) return "javascript";
  if (lower.endsWith(".py")) return "python";
  if (lower.endsWith(".go")) return "go";
  if (lower.endsWith(".java")) return "java";
  if (lower.endsWith(".cs")) return "csharp";
  if (lower.endsWith(".rb")) return "ruby";
  return "other";
}

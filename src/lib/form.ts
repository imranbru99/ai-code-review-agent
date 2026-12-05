export function field(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

export function confirmed(formData: FormData) {
  return field(formData, "confirm") === "yes";
}

export function safeNextPath(value: string) {
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return "/dashboard";
  }
  return value;
}

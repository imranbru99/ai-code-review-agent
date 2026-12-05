export function csvCell(value: string | number) {
  const raw = String(value ?? "");
  const guarded = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(guarded)) return `"${guarded.replace(/"/g, '""')}"`;
  return guarded;
}

export function csvRow(values: Array<string | number>) {
  return values.map(csvCell).join(",");
}

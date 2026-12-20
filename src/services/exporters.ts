/**
 * Pure client-side CSV and JSON file exporters (Blob downloads).
 * Works entirely offline / on GitHub Pages with no server endpoints.
 */

function escapeCsv(value: unknown): string {
  if (value === null || value === undefined) return "";
  const s = typeof value === "object" ? JSON.stringify(value) : String(value);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function triggerDownload(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 500);
}

export function downloadCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<unknown>>
): void {
  const lines = [
    headers.map(escapeCsv).join(","),
    ...rows.map((r) => r.map(escapeCsv).join(",")),
  ];
  triggerDownload(filename, `\uFEFF${lines.join("\r\n")}`, "text/csv;charset=utf-8");
}

export function downloadJson(filename: string, payload: unknown): void {
  triggerDownload(filename, JSON.stringify(payload, null, 2), "application/json;charset=utf-8");
}

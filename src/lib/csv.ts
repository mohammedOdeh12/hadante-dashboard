// Builds a CSV file in the browser and downloads it (opens fine in Excel, Arabic included).

function escapeCell(value: string | number) {
  const text = String(value);
  // Wrap in quotes when the text has a comma, quote or new line
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function downloadCsv(fileName: string, rows: (string | number)[][]) {
  const csv = rows.map((row) => row.map(escapeCell).join(",")).join("\r\n");
  // "﻿" tells Excel the file is UTF-8, otherwise Arabic shows as strange symbols
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName.endsWith(".csv") ? fileName : `${fileName}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Free the memory a moment later (revoking right away can cancel the download)
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
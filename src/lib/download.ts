// Saves a file from the browser (used for the backup).
export function downloadBlob(fileName: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Free the memory a moment later (revoking right away can cancel the download)
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
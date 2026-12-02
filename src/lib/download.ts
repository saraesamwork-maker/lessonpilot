export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
export const saveText = (text: string, filename: string, type = 'text/plain') =>
  saveBlob(new Blob(['﻿', text], { type: `${type};charset=utf-8` }), filename);
export const safeName = (s: string) => (s || 'file').replace(/[\\/:*?"<>|\s]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'file';

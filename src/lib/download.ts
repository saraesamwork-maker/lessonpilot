export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
/** A BOM is added for text and CSV so Excel and Notepad read Arabic correctly; JSON stays clean. */
export const saveText = (text: string, filename: string, type = 'text/plain') =>
  saveBlob(new Blob([type === 'application/json' ? '' : '\ufeff', text], { type: `${type};charset=utf-8` }), filename);
export const safeName = (s: string) => (s || 'file').replace(/[\\/:*?"<>|\s]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'file';

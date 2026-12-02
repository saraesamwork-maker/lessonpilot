import { useStored } from './storage';

export interface School { name: string; teacher: string; logo: string; accent: string; principal: string }
export const EMPTY_SCHOOL: School = { name: '', teacher: '', logo: '', accent: '#0B3048', principal: '' };
export const useSchool = () => useStored<School>('lp.school', EMPTY_SCHOOL, (v) => ({ ...EMPTY_SCHOOL, ...v }));

/** Downscale an uploaded logo so it stays small in localStorage and in exported files. Returns a PNG data URL. */
export function fileToLogo(file: File, max = 360): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!/^image\/(png|jpe?g|webp|gif)$/.test(file.type)) return reject(new Error('type'));
    if (file.size > 6 * 1024 * 1024) return reject(new Error('size'));
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/png'));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('type')); };
    img.src = url;
  });
}

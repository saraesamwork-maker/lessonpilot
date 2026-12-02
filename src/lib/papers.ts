import { useStored } from './storage';
import { normalizePaper, type Paper } from './quiz';

export const usePapers = () => useStored<Paper[]>('lp.papers', [], (v) => (Array.isArray(v) ? v.map(normalizePaper) : []));

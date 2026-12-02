import { useStored } from './storage';
import type { Paper } from './quiz';

export const usePapers = () => useStored<Paper[]>('lp.papers', []);

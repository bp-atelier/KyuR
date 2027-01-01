import { en, type Dict } from './en';
import { hi } from './hi';
import type { Language } from '../types/kyur';

export const dicts: Record<Language, Dict> = { en, hi };

export function getDict(lang: Language): Dict {
  return dicts[lang] ?? en;
}

export type { Dict };

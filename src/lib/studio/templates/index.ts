import type { Template } from '../types';
import { insight } from './insight';
import { breaking } from './breaking';
import { announce, offer, agenda, speaker } from './duotone';
import { statement, promo, checklist } from './brand';
import { newsmedia, bubble, campus } from './news2';
import { quotecard, hiring } from './social2';
import { greeting, esports, leader } from './poster';

export const TEMPLATES: Template[] = [
  breaking, insight, announce, offer, agenda, speaker, statement, promo, checklist,
  newsmedia, bubble, campus, quotecard, hiring, greeting, esports, leader,
];
export const templateById = (id: string): Template => TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];

/** Default values from a template's field list. */
export function defaultValues(t: Template): Record<string, any> {
  const out: Record<string, any> = {};
  for (const f of t.fields) out[f.key] = f.type === 'image' ? null : f.default ?? (f.type === 'toggle' ? false : '');
  return out;
}

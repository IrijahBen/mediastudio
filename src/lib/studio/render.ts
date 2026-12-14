import type { Brand, Ctx, ImageValue, ResolvedImage, Shape, Values } from './types';
import { templateById } from './templates';
import { applyOverrides, themeById, type Overrides } from './themes';
import { formatById } from './formats';
import { Scene } from './scene';
import type { FontKey, FontSet } from './fonts';

export interface RenderInput {
  templateId: string;
  formatId: string;
  values: Values;
  themeId?: string;
  overrides?: Overrides | null;
  brand: Brand;
  fonts: FontSet;
  /** Image field key (or "brand.logo") → resolved picture. */
  images: Record<string, ResolvedImage>;
}

export interface Rendered { svg: string; width: number; height: number; warnings: string[] }

export function shapeOf(w: number, h: number): Shape {
  if (w / h >= 1.3) return 'wide';
  if (h / w >= 1.6) return 'tall';
  return 'std';
}

export function renderDesign(input: RenderInput): Rendered {
  const tpl = templateById(input.templateId);
  const fmt = formatById(input.formatId);
  const themeId = !input.themeId || input.themeId === 'auto' ? tpl.themes[0] : input.themeId;
  const theme = applyOverrides(themeById(themeId), input.overrides);
  const s = new Scene();
  const ctx: Ctx = {
    s, w: fmt.w, h: fmt.h, k: Math.min(fmt.w, fmt.h) / 1080, shape: shapeOf(fmt.w, fmt.h),
    v: input.values, t: theme, brand: input.brand, fonts: input.fonts,
    img: (key) => input.images[key] ?? null,
  };
  tpl.render(ctx);

  // Tell the user about characters the fonts cannot draw (e.g. Arabic, Chinese, emoji).
  const probe: FontKey = 'inter-700';
  const text = tpl.fields.filter((f) => f.type === 'text' || f.type === 'textarea').map((f) => String(input.values[f.key] ?? '')).join(' ');
  const missing = input.fonts.missing(probe, text.replace(/\*/g, ''));
  if (missing.length) s.warn(`These characters can't be drawn in the template fonts: ${missing.join(' ')}`);

  return { svg: s.svg(fmt.w, fmt.h), width: fmt.w, height: fmt.h, warnings: s.warnings };
}

export function imageKeys(templateId: string): string[] {
  return templateById(templateId).fields.filter((f) => f.type === 'image').map((f) => f.key);
}

export type { ImageValue };

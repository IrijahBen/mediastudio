import type { FontSet } from './fonts';
import type { Scene } from './scene';

export interface ImageValue {
  /** URL under /uploads (or any same-origin URL). */
  src: string;
  /** Focal point 0..1 used when the picture is cropped to fit. Default 0.5. */
  fx?: number;
  fy?: number;
}

export type Values = Record<string, any>;

export type FieldType = 'text' | 'textarea' | 'image' | 'select' | 'toggle';

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  default?: string | boolean | null;
  max?: number;
  help?: string;
  options?: { value: string; label: string }[];
  /** Hidden unless the template is in this variant: { key: 'layout', is: 'solid' }. */
  showIf?: { key: string; is: string };
}

export interface Theme {
  id: string;
  name: string;
  bg: string;
  bg2: string;
  ink: string;
  muted: string;
  accent: string;
  accent2: string;
  onAccent: string;
}

export interface Brand {
  name: string;
  handle: string;
  url: string;
  tagline: string;
  logo: ImageValue | null;
}

export interface ResolvedImage {
  /** data: URL, so exported SVG/PNG never depends on the network. */
  href: string;
  w: number;
  h: number;
  fx: number;
  fy: number;
}

export type Shape = 'std' | 'tall' | 'wide';

export interface Ctx {
  s: Scene;
  w: number;
  h: number;
  /** Scale: 1 at 1080 on the short edge. */
  k: number;
  shape: Shape;
  v: Values;
  t: Theme;
  brand: Brand;
  fonts: FontSet;
  img(key: string): ResolvedImage | null;
}

export interface Template {
  id: string;
  name: string;
  category: 'News' | 'Marketing' | 'Events' | 'Social';
  description: string;
  fields: FieldDef[];
  /** Theme ids, best first. The first is the default. */
  themes: string[];
  render(c: Ctx): void;
}

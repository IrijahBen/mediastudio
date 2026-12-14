import { isObj, str } from '@/lib/http';
import { FORMATS } from '@/lib/studio/formats';
import { TEMPLATES } from '@/lib/studio/templates';

export function parseDesign(b: unknown) {
  if (!isObj(b)) return { error: 'Invalid body' };
  const templateId = str(b.templateId, 40);
  if (!TEMPLATES.some((t) => t.id === templateId)) return { error: 'Unknown template' };
  const formatId = str(b.formatId, 20) || 'portrait';
  if (!FORMATS.some((f) => f.id === formatId)) return { error: 'Unknown format' };
  if (!isObj(b.values)) return { error: 'values must be an object' };
  return {
    data: {
      title: str(b.title, 120) || 'Untitled design',
      templateId, formatId, values: b.values as any,
      themeId: str(b.themeId, 30) || 'auto',
      overrides: isObj(b.overrides) ? (b.overrides as any) : undefined,
      brandId: typeof b.brandId === 'string' && b.brandId ? b.brandId : null,
    },
  };
}

export function parseBrand(b: unknown) {
  if (!isObj(b)) return null;
  const hex = (v: unknown) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : null);
  return {
    name: str(b.name, 80) || 'My brand',
    handle: str(b.handle, 60), url: str(b.url, 120), tagline: str(b.tagline, 140),
    logoId: typeof b.logoId === 'string' && b.logoId ? b.logoId : null,
    accent: hex(b.accent), bg: hex(b.bg), isDefault: !!b.isDefault,
  };
}

export function parsePatch(b: unknown) {
  if (!isObj(b)) return null;
  const kind = str(b.sourceKind, 10);
  return {
    title: str(b.title, 120) || 'Untitled patch',
    sourceKind: ['image', 'svg', 'sample'].includes(kind) ? kind : 'image',
    sourceId: typeof b.sourceId === 'string' && b.sourceId ? b.sourceId : null,
    sampleFile: b.sampleFile ? str(b.sampleFile, 80).replace(/[^a-z0-9._-]/gi, '') : null,
    details: (isObj(b.details) ? b.details : {}) as any,
    params: (isObj(b.params) ? b.params : {}) as any,
  };
}


export function parseBatch(b: unknown) {
  if (!isObj(b)) return { error: 'Invalid body' };
  const templateId = str(b.templateId, 40);
  if (!TEMPLATES.some((t) => t.id === templateId)) return { error: 'Unknown template' };
  const formatIds = (Array.isArray(b.formatIds) ? b.formatIds : []).filter((x): x is string => typeof x === 'string' && FORMATS.some((f) => f.id === x));
  if (!formatIds.length) return { error: 'Pick at least one size' };
  if (!Array.isArray(b.items) || b.items.length > 200 || !b.items.every(isObj)) return { error: 'items must be a list of up to 200 designs' };
  return {
    data: {
      title: str(b.title, 120) || 'Untitled batch',
      templateId, formatIds: formatIds as any,
      themeId: str(b.themeId, 30) || 'auto',
      overrides: isObj(b.overrides) ? (b.overrides as any) : undefined,
      brandId: typeof b.brandId === 'string' && b.brandId ? b.brandId : null,
      shared: (isObj(b.shared) ? b.shared : {}) as any,
      varying: (Array.isArray(b.varying) ? b.varying.filter((x): x is string => typeof x === 'string').slice(0, 40) : []) as any,
      items: b.items as any,
    },
  };
}

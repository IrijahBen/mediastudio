// Batch helpers (pure, no DOM): parse pasted spreadsheet text and turn rows into design values.
import type { FieldDef, Template, Values } from './types';
import { defaultValues } from './templates';

export const MAX_BATCH = 200;

/** Parse CSV or tab-separated text (what you get when you copy cells from Excel / Google Sheets). Handles quotes. */
export function parseTable(text: string): string[][] {
  const src = (text || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  if (!src.trim()) return [];
  const first = src.split('\n', 1)[0];
  const delim = first.includes('\t') ? '\t' : first.split(';').length > first.split(',').length ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [], cell = '', q = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (q) {
      if (ch === '"') { if (src[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += ch;
    } else if (ch === '"' && cell === '') q = true;
    else if (ch === delim) { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  row.push(cell); rows.push(row);
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');

/** Match header cells to template fields by key or label. Returns the field key (or null) per column. */
export function matchColumns(t: Template, header: string[]): (string | null)[] {
  const fields = t.fields.filter((f) => f.type !== 'image');
  return header.map((h) => {
    const n = norm(h);
    if (!n) return null;
    return fields.find((f) => norm(f.key) === n || norm(f.label) === n)?.key ?? null;
  });
}

/** Rows (with a header row) → item values. Unknown columns are reported, not silently dropped. */
export function itemsFromTable(t: Template, table: string[][]): { items: Values[]; matched: string[]; ignored: string[] } {
  if (table.length < 2) return { items: [], matched: [], ignored: [] };
  const header = table[0];
  const cols = matchColumns(t, header);
  const items = table.slice(1, MAX_BATCH + 1).map((r) => {
    const v: Values = {};
    cols.forEach((key, i) => { if (key && r[i] != null) v[key] = r[i].replace(/\\n/g, '\n'); });
    return v;
  });
  return {
    items,
    matched: cols.filter((c): c is string => !!c),
    ignored: header.filter((h, i) => h.trim() && !cols[i]),
  };
}

/** Sample sheet for the "download a CSV to fill in" button. */
export function sampleCsv(t: Template): string {
  const fields = t.fields.filter((f) => f.type === 'text' || f.type === 'textarea');
  const d = defaultValues(t);
  const esc = (s: unknown) => `"${String(s ?? '').replace(/\n/g, '\\n').replace(/"/g, '""')}"`;
  return [fields.map((f) => esc(f.key)).join(','), fields.map((f) => esc(d[f.key])).join(',')].join('\n');
}

/** Values for one item: shared values, then the item's own for the fields that vary. */
export function resolveItem(t: Template, shared: Values, item: Values, varying: string[]): Values {
  const out: Values = { ...defaultValues(t), ...shared };
  for (const key of varying) if (item[key] !== undefined) out[key] = item[key];
  return out;
}

/** Fields that usually differ per post: pictures plus the first two text fields. */
export function defaultVarying(t: Template): string[] {
  const keys: string[] = [];
  let text = 0;
  for (const f of t.fields) {
    if (f.type === 'image') keys.push(f.key);
    else if ((f.type === 'text' || f.type === 'textarea') && text < 2) { keys.push(f.key); text++; }
  }
  return keys;
}


/** File name for an item: 01-first-words-of-its-text. */
export function itemName(t: Template, values: Values, index: number, slug: (s: string) => string): string {
  const filled = (x: { key: string; type: string }) => (x.type === 'text' || x.type === 'textarea') && String(values[x.key] ?? '').trim();
  const f = t.fields.find((x) => ['headline', 'title', 'name', 'text'].includes(x.key) && filled(x)) ?? t.fields.find(filled);
  const label = f ? String(values[f.key]).replace(/\*/g, '') : '';
  return `${String(index + 1).padStart(2, '0')}-${slug(label).slice(0, 32) || 'design'}`;
}

export interface FormatDef {
  id: string;
  label: string;
  w: number;
  h: number;
  orient: 'portrait' | 'square' | 'landscape';
  where: string;
}

/** Output sizes. Portrait and landscape are both first-class: every template lays itself out for each. */
export const FORMATS: FormatDef[] = [
  { id: 'portrait', label: 'Portrait 4:5', w: 1080, h: 1350, orient: 'portrait', where: 'Instagram feed, Facebook, Threads' },
  { id: 'square', label: 'Square 1:1', w: 1080, h: 1080, orient: 'square', where: 'Instagram, WhatsApp status, carousels' },
  { id: 'story', label: 'Story 9:16', w: 1080, h: 1920, orient: 'portrait', where: 'Stories, Reels covers, TikTok' },
  { id: 'landscape', label: 'Landscape 16:9', w: 1920, h: 1080, orient: 'landscape', where: 'X / Twitter, YouTube, LinkedIn, slides' },
  { id: 'wide', label: 'Wide 1.91:1', w: 1200, h: 630, orient: 'landscape', where: 'Link previews, Facebook, LinkedIn posts' },
];

export const formatById = (id: string): FormatDef => FORMATS.find((f) => f.id === id) ?? FORMATS[0];

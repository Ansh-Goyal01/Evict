const LETTERS: Record<string, string> = { ß: 'ss', ø: 'o', đ: 'd', ł: 'l', æ: 'ae', œ: 'oe', '&': 'and', '%': 'percent', '$': 'dollar', '£': 'pound', '€': 'euro' };

/** Lower-case, strict slug. */
export default function slugify(text: string): string {
  return [...text.normalize('NFC')]
    .map((c) => LETTERS[c.toLowerCase()] ?? c.normalize('NFD').replace(/[\u0300-\u036f]/g, ''))
    .join('').replace(/[^A-Za-z0-9\s]/g, '').trim().replace(/\s+/g, '-').toLowerCase();
}
